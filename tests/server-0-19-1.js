"use strict";
/* Testy serverové části Samových miniher 0.19.2.
   Spuštění: node tests/server-0-18.js
   Vlastní dočasná data, MINIHY_ACTIVE=1 jen uvnitř testovacích
   instancí, žádný zásah do produkce ani do existujících dat. */
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { createServer } = require("../server/src/app");
const auth = require("../server/src/auth");
const { buildRegistration } = require("../server/scripts/generuj-registraci");

let pass = 0;
let fail = 0;
const failures = [];

function check(name, condition, detail) {
  if (condition) {
    pass += 1;
    console.log("PASS " + name);
  } else {
    fail += 1;
    failures.push(name + (detail ? " — " + detail : ""));
    console.log("FAIL " + name + (detail ? " — " + detail : ""));
  }
}

function deviceId() {
  return "SYN-MINIHY-DEVICE-" + crypto.randomUUID();
}

async function startServer(options) {
  const server = createServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = "http://127.0.0.1:" + server.address().port;
  return { server, base };
}

async function stopServer(server) {
  if (typeof server.closeAllConnections === "function") server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}

async function req(base, method, urlPath, opts) {
  const o = opts || {};
  const headers = Object.assign({}, o.headers || {});
  let body;
  if (o.rawBody !== undefined) {
    body = o.rawBody;
    if (o.contentType) headers["Content-Type"] = o.contentType;
  } else if (o.body !== undefined) {
    body = JSON.stringify(o.body);
    headers["Content-Type"] = "application/json";
  }
  if (o.token) headers.Authorization = "Bearer " + o.token;
  const res = await fetch(base + urlPath, { method, headers, body });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (err) {
    /* necháme null */
  }
  return { status: res.status, json, text, headers: res.headers };
}

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "minihy-server-0-18-"));
  const servers = [];
  let nowMs = Date.parse("2026-12-17T10:00:00.000Z");
  const now = () => nowMs;

  try {
    // ---------- statické soubory: registrace + výchozí control ----------
    const catalog = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "catalog.json"), "utf8")
    );
    const registration = JSON.parse(
      fs.readFileSync(
        path.join(__dirname, "..", "server", "control-registration.json"),
        "utf8"
      )
    );
    check("registrace: 45 přepínačů vč. tabulky", registration.switchCount === 45 && registration.switches.length === 45);
    check(
      "registrace: projekt/status/catalogId",
      registration.project === "samovy-minihry" &&
        registration.status === "prepared" &&
        registration.catalogId === "SYN-MINIHY"
    );
    check(
      "registrace: 39 her + 3 věky zapnuté",
      registration.switches.filter((s) => s.type === "game" && s.enabled).length === 39 &&
        registration.switches.filter((s) => s.type === "age" && s.enabled).length === 3
    );
    check(
      "registrace: sync/stats výchozí vypnuté",
      registration.switches
        .filter((s) => s.key === "sync" || s.key === "stats")
        .every((s) => s.enabled === false && s.defaultEnabled === false)
    );
    check(
      "registrace: soubor odpovídá generátoru z catalog.json",
      JSON.stringify(buildRegistration(catalog)) === JSON.stringify(registration)
    );
    const defaultControl = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "server", "control.json"), "utf8")
    );
    check(
      "control.json: sync/stats vypnuté, hry/věky zapnuté",
      defaultControl.sync === false &&
        defaultControl.stats === false &&
        Object.keys(defaultControl.games).length === 39 &&
        Object.values(defaultControl.games).every((v) => v === true) &&
        Object.values(defaultControl.ages).every((v) => v === true)
    );

    // ---------- neaktivní server ----------
    const inactiveControl = path.join(tmp, "control-inactive.json");
    fs.writeFileSync(inactiveControl, JSON.stringify({ sync: true, stats: true }));
    const inactive = await startServer({
      active: false,
      dataFile: path.join(tmp, "inactive.json"),
      controlFile: inactiveControl,
      now,
    });
    servers.push(inactive.server);
    let r = await req(inactive.base, "GET", "/healthz");
    check(
      "inactive: healthz ok, active=false, verze 0.19.2",
      r.status === 200 && r.json.ok === true && r.json.active === false && r.json.version === "0.19.2",
      JSON.stringify(r.json)
    );
    r = await req(inactive.base, "GET", "/v1/control");
    check("inactive: GET /v1/control 404", r.status === 404);
    r = await req(inactive.base, "POST", "/v1/families", {
      body: { deviceId: deviceId(), consentSync: true, consentStats: false },
    });
    check("inactive: POST /v1/families 404", r.status === 404);
    r = await req(inactive.base, "GET", "/v1/stats");
    check("inactive: GET /v1/stats 404", r.status === 404);
    check(
      "inactive: security hlavičky + žádný CORS wildcard",
      r.headers.get("x-content-type-options") === "nosniff" &&
        r.headers.get("access-control-allow-origin") === null
    );
    await stopServer(inactive.server);
    servers.pop();

    // ---------- aktivní server (dočasný control: sync+stats zapnuté) ----------
    const controlFile = path.join(tmp, "control.json");
    const writeControl = (patch) =>
      fs.writeFileSync(
        controlFile,
        JSON.stringify(Object.assign({ sync: true, stats: true }, patch || {}))
      );
    writeControl();
    const dataFile = path.join(tmp, "data.json");
    const adminToken = "test-admin-" + crypto.randomUUID();
    const main1 = await startServer({
      active: true,
      dataFile,
      controlFile,
      adminToken,
      rateLimit: 1000,
      pairRateLimit: 100,
      now,
    });
    servers.push(main1.server);
    const base = main1.base;

    r = await req(base, "GET", "/healthz");
    check("healthz: active=true", r.status === 200 && r.json.active === true);
    r = await req(base, "GET", "/v1/control");
    check(
      "control: 39 her, 582 variací, 3 věky, sync/stats dle souboru",
      r.status === 200 &&
        Object.keys(r.json.games).length === 39 &&
        Object.keys(r.json.variations).length === 582 &&
        Object.keys(r.json.ages).length === 3 &&
        r.json.sync === true &&
        r.json.stats === true &&
        r.json.games.tukni === true
    );

    // ---------- vytvoření rodiny ----------
    const dev1 = deviceId();
    r = await req(base, "POST", "/v1/families", {
      body: { deviceId: "spatne-id", consentSync: true, consentStats: true },
    });
    check("families: špatné deviceId 422", r.status === 422);
    r = await req(base, "POST", "/v1/families", {
      body: { deviceId: dev1, consentSync: false, consentStats: true },
    });
    check("families: bez souhlasu sync 422", r.status === 422);
    r = await req(base, "POST", "/v1/families", {
      body: { deviceId: dev1, consentSync: true, consentStats: true },
    });
    check("families: 201 + familyId + deviceToken jednou", r.status === 201 && /^SYN-MINIHY-FAMILY-/.test(r.json.familyId) && typeof r.json.deviceToken === "string" && r.json.deviceToken.length >= 32, JSON.stringify(r.json));
    const familyId = r.json.familyId;
    const token1 = r.json.deviceToken;
    r = await req(base, "POST", "/v1/families", {
      body: { deviceId: dev1, consentSync: true, consentStats: false },
    });
    check("families: duplicitní zařízení 409", r.status === 409);

    const devOther = deviceId();
    r = await req(base, "POST", "/v1/families", {
      body: { deviceId: devOther, consentSync: true, consentStats: false },
    });
    const otherFamilyId = r.json.familyId;
    const otherToken = r.json.deviceToken;
    check("families: druhá rodina vznikla", r.status === 201 && otherFamilyId !== familyId);

    // ---------- autorizace ----------
    r = await req(base, "GET", "/v1/sync");
    check("auth: bez tokenu 401", r.status === 401);
    r = await req(base, "GET", "/v1/sync", { token: "minihy_neplatny" });
    check("auth: neplatný token 401", r.status === 401);
    r = await req(base, "GET", "/v1/sync", { token: token1 });
    check("sync GET: prázdný dokument null", r.status === 200 && r.json.document === null);

    // ---------- párování ----------
    r = await req(base, "POST", "/v1/pairing-codes", { token: token1 });
    check(
      "pairing-codes: formát XXXX-XXXX-C + platnost 10 min",
      r.status === 201 &&
        /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]$/.test(r.json.code) &&
        r.json.expiresInSeconds === 600,
      JSON.stringify(r.json)
    );
    const pairCode = r.json.code;
    const dev2 = deviceId();
    r = await req(base, "POST", "/v1/pair", { body: { code: "AAAA-AAAA-A", deviceId: dev2 } });
    check("pair: špatný kontrolní znak 401", r.status === 401);
    const unknownValidCode = auth.makePairingCode();
    r = await req(base, "POST", "/v1/pair", { body: { code: unknownValidCode, deviceId: dev2 } });
    check("pair: neznámý (formálně platný) kód 401", r.status === 401);
    r = await req(base, "POST", "/v1/pair", { body: { code: pairCode.toLowerCase(), deviceId: dev2 } });
    check(
      "pair: správný kód připojí zařízení do stejné rodiny",
      r.status === 200 && r.json.familyId === familyId && typeof r.json.deviceToken === "string"
    );
    const token2 = r.json.deviceToken;
    r = await req(base, "POST", "/v1/pair", { body: { code: pairCode, deviceId: deviceId() } });
    check("pair: použitý kód znovu 401", r.status === 401);
    r = await req(base, "POST", "/v1/pair", { body: { code: pairCode, deviceId: devOther } });
    check("pair: použitý kód ani pro cizí zařízení 401", r.status === 401);

    // expirovaný kód
    r = await req(base, "POST", "/v1/pairing-codes", { token: token1 });
    const expiringCode = r.json.code;
    nowMs += 11 * 60 * 1000;
    r = await req(base, "POST", "/v1/pair", { body: { code: expiringCode, deviceId: deviceId() } });
    check("pair: expirovaný kód 401", r.status === 401);
    nowMs -= 11 * 60 * 1000;

    // zařízení z jiné rodiny se kódem nepřetáhne
    r = await req(base, "POST", "/v1/pairing-codes", { token: token1 });
    const codeForConflict = r.json.code;
    r = await req(base, "POST", "/v1/pair", { body: { code: codeForConflict, deviceId: devOther } });
    check("pair: zařízení jiné rodiny 409", r.status === 409);

    // ---------- start hry + přepínače ----------
    const startBody = {
      gameId: "tukni",
      variationCatalogId: "SYN-MINIHY-GAME-TUKNI-ZVIRATA",
      age: "4-6",
    };
    r = await req(base, "POST", "/v1/games/start", { token: token1, body: startBody });
    check("start: povolená hra/variace/věk 200 allowed", r.status === 200 && r.json.allowed === true);
    r = await req(base, "POST", "/v1/games/start", {
      token: token1,
      body: { gameId: "neexistuje", age: "4-6" },
    });
    check("start: neznámá hra 404", r.status === 404);
    r = await req(base, "POST", "/v1/games/start", {
      token: token1,
      body: { gameId: "tukni", variationCatalogId: "SYN-MINIHY-GAME-PEXESO-ZVIRATA", age: "4-6" },
    });
    check("start: variace jiné hry 422", r.status === 422);
    r = await req(base, "POST", "/v1/games/start", {
      token: token1,
      body: { gameId: "tukni", age: "10-12" },
    });
    check("start: neplatný věk 422", r.status === 422);

    writeControl({ games: { tukni: false } });
    r = await req(base, "POST", "/v1/games/start", { token: token1, body: startBody });
    check("start: vypnutá hra 403", r.status === 403 && r.json.error === "game_disabled");
    writeControl({ variations: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": false } });
    r = await req(base, "POST", "/v1/games/start", { token: token1, body: startBody });
    check("start: vypnutá variace 403", r.status === 403 && r.json.error === "variation_disabled");
    writeControl({ ages: { "4-6": false } });
    r = await req(base, "POST", "/v1/games/start", { token: token1, body: startBody });
    check("start: vypnutý věk 403", r.status === 403 && r.json.error === "age_disabled");
    writeControl({ sync: false });
    r = await req(base, "POST", "/v1/games/start", { token: token1, body: startBody });
    check("start: vypnutý sync 403", r.status === 403 && r.json.error === "sync_disabled");
    r = await req(base, "GET", "/v1/sync", { token: token1 });
    check("sync GET: vypnutý sync v Controlu 403", r.status === 403);
    writeControl();

    // ---------- sync PUT/GET, monotónní merge, tombstone ----------
    const doc1 = {
      schema: 1,
      language: "cs",
      defaultAge: "4-6",
      enabledGames: ["tukni", "pexeso"],
      progress: {
        tukni: {
          done: 5,
          variations: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 },
          updatedAt: "2026-12-17T10:01:00.000Z",
        },
      },
      tombstones: [],
      updatedAt: "2026-12-17T10:01:00.000Z",
    };
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: doc1 } });
    check("sync PUT: uloženo", r.status === 200 && r.json.document.progress.tukni.done === 5);
    r = await req(base, "GET", "/v1/sync", { token: token2 });
    check(
      "sync GET: druhé zařízení vidí stejný dokument",
      r.status === 200 && r.json.document.progress.tukni.done === 5
    );
    r = await req(base, "GET", "/v1/sync", { token: otherToken });
    check(
      "auth: cizí rodina nedostane cizí dokument",
      r.status === 200 && r.json.document === null
    );

    const docSmaller = JSON.parse(JSON.stringify(doc1));
    docSmaller.progress.tukni.done = 2;
    docSmaller.progress.tukni.variations["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] = 1;
    docSmaller.progress.tukni.updatedAt = "2026-12-17T10:02:00.000Z";
    docSmaller.updatedAt = "2026-12-17T10:02:00.000Z";
    r = await req(base, "PUT", "/v1/sync", { token: token2, body: { document: docSmaller } });
    check(
      "sync merge: done monotónně drží max (5/3)",
      r.status === 200 &&
        r.json.document.progress.tukni.done === 5 &&
        r.json.document.progress.tukni.variations["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3
    );

    const docBigger = JSON.parse(JSON.stringify(doc1));
    docBigger.progress.tukni.done = 7;
    docBigger.progress.tukni.updatedAt = "2026-12-17T10:03:00.000Z";
    docBigger.updatedAt = "2026-12-17T10:03:00.000Z";
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docBigger } });
    check("sync merge: větší done se propíše (7)", r.status === 200 && r.json.document.progress.tukni.done === 7);

    const docTombstone = {
      schema: 1,
      language: "cs",
      defaultAge: "4-6",
      enabledGames: ["pexeso"],
      progress: {},
      tombstones: [{ gameId: "tukni", updatedAt: "2026-12-17T10:04:00.000Z" }],
      updatedAt: "2026-12-17T10:04:00.000Z",
    };
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docTombstone } });
    check(
      "tombstone: maže progress hry",
      r.status === 200 && r.json.document.progress.tukni === undefined
    );
    const docStale = JSON.parse(JSON.stringify(doc1));
    docStale.progress.tukni.done = 99;
    docStale.progress.tukni.updatedAt = "2026-12-17T10:03:30.000Z";
    docStale.updatedAt = "2026-12-17T10:03:30.000Z";
    r = await req(base, "PUT", "/v1/sync", { token: token2, body: { document: docStale } });
    check(
      "tombstone: starší zápis hru nevzkřísí",
      r.status === 200 && r.json.document.progress.tukni === undefined
    );
    const docRevive = JSON.parse(JSON.stringify(doc1));
    docRevive.progress.tukni.done = 1;
    docRevive.progress.tukni.updatedAt = "2026-12-17T10:05:00.000Z";
    docRevive.updatedAt = "2026-12-17T10:05:00.000Z";
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docRevive } });
    check(
      "tombstone: novější hraní po smazání hru vrací (done 1, ne starých 7)",
      r.status === 200 && r.json.document.progress.tukni.done === 1
    );

    // ---------- zakázaná pole + validace ----------
    const docPin = JSON.parse(JSON.stringify(doc1));
    docPin.progress.tukni.pin = "1234";
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docPin } });
    check("validace: zakázané pole pin vnořené 422", r.status === 422);
    r = await req(base, "PUT", "/v1/sync", {
      token: token1,
      body: { document: doc1, token: "x" },
    });
    check("validace: zakázané pole token 422", r.status === 422);
    r = await req(base, "POST", "/v1/consent", {
      token: token1,
      body: { consentSync: true, consentStats: true, apiKey: "x" },
    });
    check("validace: zakázané pole apiKey 422", r.status === 422);
    const docBadLang = Object.assign({}, doc1, { language: "de" });
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docBadLang } });
    check("validace: language mimo cs/sk 422", r.status === 422);
    const docBadSchema = Object.assign({}, doc1, { schema: 2 });
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docBadSchema } });
    check("validace: schema != 1 422", r.status === 422);
    const docUnknownGame = JSON.parse(JSON.stringify(doc1));
    docUnknownGame.progress = { neexistuje: { done: 1, variations: {} } };
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docUnknownGame } });
    check("validace: progress neznámé hry 422", r.status === 422);
    const docBadDone = JSON.parse(JSON.stringify(doc1));
    docBadDone.progress.tukni.done = -1;
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docBadDone } });
    check("validace: záporné done 422", r.status === 422);
    const docExtra = Object.assign({}, doc1, { poznamka: "x" });
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: docExtra } });
    check("validace: neznámé pole dokumentu 422", r.status === 422);
    writeControl({ games: { tukni: false } });
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: doc1 } });
    check("validace: progress vypnuté hry 403", r.status === 403);
    writeControl({ variations: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": false } });
    r = await req(base, "PUT", "/v1/sync", { token: token1, body: { document: doc1 } });
    check("validace: progress vypnuté variace 403", r.status === 403);
    writeControl();

    r = await req(base, "POST", "/v1/families", {
      rawBody: "{neplatny json",
      contentType: "application/json",
    });
    check("validace: neplatný JSON 400", r.status === 400);
    r = await req(base, "POST", "/v1/stats", {
      rawBody: JSON.stringify({ gameId: "tukni", event: "completed", pad: "x".repeat(300 * 1024) }),
      contentType: "application/json",
    });
    check("validace: tělo přes 256 KiB 413", r.status === 413);

    // ---------- statistiky ----------
    r = await req(base, "POST", "/v1/stats", { body: { gameId: "tukni", event: "completed" } });
    check("stats: anonymní completed 200", r.status === 200 && r.json.ok === true);
    r = await req(base, "POST", "/v1/stats", { body: { gameId: "tukni", event: "completed" } });
    check("stats: druhé completed 200", r.status === 200);
    r = await req(base, "POST", "/v1/stats", {
      body: { gameId: "tukni", event: "completed", deviceId: dev1 },
    });
    check("stats: ID zařízení v těle 422", r.status === 422);
    r = await req(base, "POST", "/v1/stats", {
      body: { gameId: "tukni", event: "completed", familyId },
    });
    check("stats: ID rodiny v těle 422", r.status === 422);
    r = await req(base, "POST", "/v1/stats", { body: { gameId: "neexistuje", event: "completed" } });
    check("stats: neznámá hra 422", r.status === 422);
    r = await req(base, "POST", "/v1/stats", { body: { gameId: "tukni", event: "started" } });
    check("stats: jiný event 422", r.status === 422);
    r = await req(base, "GET", "/v1/stats");
    check("stats GET: bez admin tokenu 401", r.status === 401);
    r = await req(base, "GET", "/v1/stats", { token: token1 });
    check("stats GET: device token nestačí 401", r.status === 401);
    r = await req(base, "GET", "/v1/stats", { token: adminToken });
    check(
      "stats GET: admin vidí souhrnné počty bez ID",
      r.status === 200 &&
        r.json.games.tukni.completed === 2 &&
        r.json.totalCompleted === 2 &&
        !r.text.includes(dev1) &&
        !r.text.includes(familyId)
    );
    writeControl({ stats: false });
    r = await req(base, "POST", "/v1/stats", { body: { gameId: "tukni", event: "completed" } });
    check("stats: vypnuté v Controlu 403", r.status === 403);
    writeControl();

    // ---------- export bez hashů + uložené jen hashe ----------
    r = await req(base, "GET", "/v1/export", { token: token1 });
    check(
      "export: data rodiny bez hashů tokenů/kódů a bez plaintext tokenu",
      r.status === 200 &&
        r.json.familyId === familyId &&
        r.json.devices.length === 2 &&
        r.json.document !== null &&
        !r.text.includes("tokenHash") &&
        !r.text.includes(token1) &&
        !r.text.includes(token2) &&
        !r.text.includes(pairCode)
    );
    const onDisk = fs.readFileSync(dataFile, "utf8");
    check(
      "store: na disku nejsou plaintext tokeny ani párovací kódy",
      !onDisk.includes(token1) &&
        !onDisk.includes(token2) &&
        !onDisk.includes(pairCode) &&
        !onDisk.includes(codeForConflict) &&
        onDisk.includes(auth.sha256Hex(token1))
    );

    // ---------- odvolání souhlasu maže dokument ----------
    r = await req(base, "POST", "/v1/consent", {
      token: token1,
      body: { consentSync: false, consentStats: false },
    });
    check("consent: odvolání 200", r.status === 200 && r.json.consentSync === false);
    r = await req(base, "GET", "/v1/export", { token: token1 });
    check("consent: po odvolání je dokument smazaný", r.status === 200 && r.json.document === null);
    r = await req(base, "GET", "/v1/sync", { token: token1 });
    check("consent: sync bez souhlasu 403", r.status === 403);
    r = await req(base, "POST", "/v1/consent", {
      token: token1,
      body: { consentSync: true, consentStats: true },
    });
    check("consent: znovu udělení 200", r.status === 200);
    r = await req(base, "GET", "/v1/sync", { token: token1 });
    check("consent: dokument se po znovuudělení nevrací", r.status === 200 && r.json.document === null);

    // ---------- DELETE family ----------
    r = await req(base, "DELETE", "/v1/family", { token: token1 });
    check("delete: rodina smazaná 200", r.status === 200 && r.json.deleted === true);
    r = await req(base, "GET", "/v1/export", { token: token1 });
    check("delete: token po smazání 401", r.status === 401);
    r = await req(base, "GET", "/v1/export", { token: token2 });
    check("delete: i druhé zařízení rodiny 401", r.status === 401);
    r = await req(base, "GET", "/v1/export", { token: otherToken });
    check("delete: cizí rodina nedotčená", r.status === 200 && r.json.familyId === otherFamilyId);
    await stopServer(main1.server);
    servers.pop();

    // ---------- rate limit + CORS + admin bez tokenu v env ----------
    const limitedControl = path.join(tmp, "control-limited.json");
    fs.writeFileSync(limitedControl, JSON.stringify({ sync: true, stats: true }));
    const limited = await startServer({
      active: true,
      dataFile: path.join(tmp, "limited.json"),
      controlFile: limitedControl,
      rateLimit: 3,
      rateWindowMs: 60000,
      pairRateLimit: 2,
      corsOrigin: "https://hry.example.cz",
      now,
    });
    servers.push(limited.server);
    for (let i = 1; i <= 3; i++) {
      r = await req(limited.base, "GET", "/v1/control");
      check("rate limit: požadavek " + i + " v limitu 200", r.status === 200);
    }
    r = await req(limited.base, "GET", "/v1/control");
    check(
      "rate limit: 4. požadavek 429 + Retry-After",
      r.status === 429 && Number(r.headers.get("retry-after")) >= 1
    );
    r = await req(limited.base, "GET", "/healthz");
    check("rate limit: healthz se nelimituje", r.status === 200);
    await stopServer(limited.server);
    servers.pop();

    const cors = await startServer({
      active: true,
      dataFile: path.join(tmp, "cors.json"),
      controlFile: limitedControl,
      corsOrigin: "https://hry.example.cz",
      now,
    });
    servers.push(cors.server);
    r = await req(cors.base, "GET", "/v1/control", {
      headers: { Origin: "https://hry.example.cz" },
    });
    check(
      "CORS: povolený origin dostane přesnou hlavičku",
      r.headers.get("access-control-allow-origin") === "https://hry.example.cz"
    );
    r = await req(cors.base, "GET", "/v1/control", {
      headers: { Origin: "https://zly.example.cz" },
    });
    check(
      "CORS: cizí origin bez hlavičky, nikdy wildcard",
      r.headers.get("access-control-allow-origin") === null
    );
    r = await req(cors.base, "GET", "/v1/stats");
    check("stats GET: bez nastaveného admin tokenu 404", r.status === 404);
    await stopServer(cors.server);
    servers.pop();
  } catch (err) {
    fail += 1;
    failures.push("výjimka: " + (err && err.stack ? err.stack : err));
    console.log("FAIL výjimka — " + (err && err.stack ? err.stack : err));
  } finally {
    for (const server of servers) {
      try {
        await stopServer(server);
      } catch (err) {
        /* už zavřený */
      }
    }
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  console.log("");
  console.log("PASS " + pass + " / FAIL " + fail);
  if (failures.length) {
    console.log("Selhalo:");
    for (const f of failures) console.log("- " + f);
  }
  process.exit(fail === 0 ? 0 : 1);
}

main();
