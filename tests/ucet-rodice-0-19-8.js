/* Samovy minihry 0.19.8 — kontrakt Účtu rodiče (Synthesis ID)
   18. 12. 2026: zapomenuté heslo, ověření e-mailu znovu,
   obnova PINu čerstvým heslem, export bez údajů Sama,
   smazání celého účtu přes v1, odhlásit všude, e-mail bez
   PINu neukazovat, věta o registraci podle přepínače.
   jsdom + mock server podle backendu 1.20.19 a doplnění
   kontraktu (v1 delete). */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const HTML = fs.readFileSync(
  path.join(__dirname, "..", "dist", "index.html"), "utf8");
let checks = 0, failures = 0;
function check(name, cond) {
  checks++;
  console.log((cond ? "  OK   " : "  FAIL ") + name);
  if (!cond) failures++;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const calls = [];
let registration = false;
let deleteOrgWarned = false;
function resp(status, body) {
  return Promise.resolve({ ok: status < 300, status,
    json: () => Promise.resolve(body) });
}
function mockFetch(url, options) {
  const method = (options && options.method) || "GET";
  const body = options && options.body
    ? JSON.parse(options.body) : null;
  calls.push({ url, method, body,
    auth: options && options.headers &&
      options.headers.Authorization });
  if (url.endsWith("/api/features"))
    return resp(200, { ok: true,
      flags: { registration, synthesisId: true } });
  if (url.endsWith("/api/auth/reset-request"))
    return resp(200, { ok: true });
  if (url.endsWith("/api/auth/resend-verification"))
    return resp(200, { ok: true });
  if (url.endsWith("/api/v1/id/login")) {
    if (body.email === "zamceny@example.cz")
      return resp(423, { ok: false, code: "account_locked",
        retryAfterSeconds: 42 });
    if (body.clientApp !== "samovy-minihry" ||
        body.password !== "spravne-heslo-123")
      return resp(401, { ok: false, code: "unauthorized" });
    return resp(200, { ok: true, token: "id-token-novy",
      expiresAt: "2999-01-01T00:00:00.000Z",
      account: { id: "u1", email: body.email,
        emailVerified: false }, familyId: "SYN-ID-FAMILY-x" });
  }
  if (url.endsWith("/api/v1/id/me"))
    return resp(200, { ok: true,
      account: { email: "rodic@example.cz",
        emailVerified: false },
      familyId: "SYN-ID-FAMILY-x", clientApp: "samovy-minihry",
      consents: { sharedProfiles: { granted: false },
        crossAppUnlock: { granted: false },
        projects: { "samovy-minihry": { sync: false } } },
      projectFlags: { synthesisId: true } });
  if (url.endsWith("/api/v1/id/sessions/revoke-others"))
    return body.password === "spravne-heslo-123"
      ? resp(200, { ok: true, revoked: 2 })
      : resp(403, { ok: false, code: "reauth_required" });
  if (url.endsWith("/api/v1/id/logout"))
    return resp(200, { ok: true });
  if (url.endsWith("/api/v1/id/account/export")) {
    if (body.password !== "spravne-heslo-123")
      return resp(403, { ok: false, code: "reauth_required" });
    return resp(200, { ok: true,
      account: { email: "rodic@example.cz" },
      excludedScopes: ["bezpecne-se-samem"],
      documents: [{ scope: "samovy-minihry",
        docKey: "progress", payload: {} }] });
  }
  if (url.endsWith("/api/v1/id/account/delete")) {
    if (body.confirmEmail !== "rodic@example.cz")
      return resp(400, { ok: false,
        code: "confirm_email_required" });
    if (body.password !== "spravne-heslo-123")
      return resp(403, { ok: false, code: "reauth_required" });
    if (!body.confirmOrganizationWithoutAdmin &&
        !deleteOrgWarned) {
      deleteOrgWarned = true;
      return resp(409, { ok: false,
        code: "organization_admin_last",
        organizations: [{ id: 1, name: "Škola" }] });
    }
    return resp(200, { ok: true, deleted: true });
  }
  return resp(404, { ok: false, code: "not_found" });
}
function loadApp(seed) {
  const dom = new JSDOM(HTML, {
    url: "https://example.test/index.html",
    runScripts: "dangerously", pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      window.scrollTo = () => {};
      Object.defineProperty(window, "crypto",
        { value: require("crypto").webcrypto,
          configurable: true });
      window.fetch = mockFetch;
      Object.keys(seed || {}).forEach(k =>
        window.localStorage.setItem(k,
          typeof seed[k] === "string" ? seed[k]
            : JSON.stringify(seed[k])));
    }
  });
  return dom.window;
}
const $ = (w, id) => w.document.getElementById(id);
const visible = (w, id) =>
  !$(w, id).classList.contains("hidden");
async function enterPin(w, pin) {
  for (const d of pin)
    [...w.document.querySelectorAll("#keypad .key")]
      .find(k => k.textContent === d).click();
  await sleep(450);
}
async function openAccountZaPinem(w, pin) {
  $(w, "parent-btn").click();
  [...w.document.querySelectorAll(".pmi")]
    .find(b => b.textContent
      .startsWith("Účet rodiče (Synthesis ID)")).click();
  if (visible(w, "screen-pin")) await enterPin(w, pin);
}
(async () => {
  /* PIN záznam z prvního nastavení, pak seed pro další běhy. */
  let w = loadApp({});
  check("verze 0.19.8", w.SAMOVY_MINIHY.version === "0.19.8");
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  await enterPin(w, "1234");
  await enterPin(w, "1234");
  const pinRec = JSON.parse(
    w.localStorage.getItem("samovy-minihry-pin"));
  check("PIN nastavený pro další scénáře", !!pinRec.hash);

  /* Registrace zavřená + zapomenuté heslo/ověření bez PINu. */
  registration = false; calls.length = 0;
  w = loadApp({ "samovy-minihry-pin": pinRec });
  $(w, "id-home-btn").click();
  await sleep(30);
  check("věta o registraci: zavřená podle přepínače",
    $(w, "id-registration").textContent ===
      "Registrace zatím není otevřená." &&
    calls.some(c => c.url.endsWith("/api/features") && !c.auth));
  $(w, "id-forgot").click();
  check("zapomenuté heslo bez e-mailu prosí o e-mail",
    $(w, "id-note").textContent.includes("vyplňte e-mail"));
  $(w, "id-email").value = "rodic@example.cz";
  $(w, "id-forgot").click();
  await sleep(30);
  check("zapomenuté heslo bez PINu, neutrální hláška",
    calls.some(c => c.url.endsWith("/api/auth/reset-request") &&
      c.body.email === "rodic@example.cz" && !c.auth) &&
    $(w, "id-note").textContent.includes("Pokud účet"));
  $(w, "id-resend").click();
  await sleep(30);
  check("ověření e-mailu znovu bez PINu",
    calls.some(c =>
      c.url.endsWith("/api/auth/resend-verification") &&
      c.body.email === "rodic@example.cz" && !c.auth));

  /* Přihlášení: e-mail bez PINu nikde, za PINem ano. */
  $(w, "id-password").value = "spravne-heslo-123";
  $(w, "id-login").click();
  await sleep(50);
  check("po přihlášení e-mail bez PINu neukazovat",
    $(w, "id-state").textContent === "Přihlášeno." &&
    !$(w, "screen-id").textContent.includes("rodic@example.cz") &&
    !$(w, "id-home-state").textContent
      .includes("rodic@example.cz") &&
    w.SAMOVY_MINIHY.synthesisId.state().emailVerified === false);
  await openAccountZaPinem(w, "1234");
  check("za PINem e-mail, neověřený a tlačítko znovu",
    $(w, "id-account-state").textContent
      .includes("rodic@example.cz") &&
    $(w, "id-account-state").textContent
      .includes("zatím není ověřený") &&
    visible(w, "id-resend-account"));

  /* Export bez údajů Sama. */
  let blob = null;
  w.URL.createObjectURL = b => { blob = b; return "blob:x"; };
  w.URL.revokeObjectURL = () => {};
  check("export má pravdivý název bez údajů Sama",
    $(w, "id-export").textContent ===
      "Stáhnout export účtu bez údajů Bezpečně se Samem (JSON)" &&
    $(w, "id-export-note").textContent
      .includes("Úplný export celého účtu je v aplikaci"));
  $(w, "id-data-password").value = "spravne-heslo-123";
  $(w, "id-export").click();
  await sleep(50);
  const exportText = blob ? await blob.text() : "";
  check("export přes v1 stažený, scope Sama vyloučený",
    calls.some(c =>
      c.url.endsWith("/api/v1/id/account/export")) &&
    exportText.includes("bezpecne-se-samem") &&
    exportText.includes("excludedScopes") &&
    !exportText.includes("krizova"));

  /* Odhlásit všude: revoke-others před logoutem. */
  calls.length = 0;
  $(w, "id-password2").value = "spravne-heslo-123";
  $(w, "id-logout-all").click();
  await sleep(50);
  const order = calls.map(c => c.url.split("/").pop());
  check("odhlásit všude vč. tohoto zařízení, v pořadí",
    order.indexOf("revoke-others") >= 0 &&
    order.indexOf("revoke-others") < order.indexOf("logout") &&
    !w.SAMOVY_MINIHY.synthesisId.state().loggedIn &&
    $(w, "parent-note").textContent.includes("Odhlášeno všude"));

  /* Smazání celého účtu přes v1 vč. 409 organizace. */
  await w.SAMOVY_MINIHY.synthesisId
    .login("rodic@example.cz", "spravne-heslo-123");
  w.SAMOVY_MINIHY.synthesisId.state();
  $(w, "parent-btn").click();
  await sleep(20);
  /* účet je v rozcestníku; karta se překreslí renderem */
  w.document.querySelectorAll(".pmi").forEach(b => {
    if (b.textContent.startsWith("Účet rodiče")) b.click();
  });
  await sleep(20);
  calls.length = 0; deleteOrgWarned = false;
  $(w, "id-data-password").value = "spravne-heslo-123";
  $(w, "id-delete-email").value = "jiny@example.cz";
  $(w, "id-delete-account").click();
  check("smazání: opsaný e-mail musí sedět, nic se neposílá",
    $(w, "parent-note").textContent.includes("nesedí") &&
    !calls.some(c => c.url.endsWith("/account/delete")));
  $(w, "id-delete-email").value = "rodic@example.cz";
  $(w, "id-delete-account").click();
  check("smazání: potvrzení celého účtu ve všech aplikacích",
    visible(w, "id-delete-box") &&
    $(w, "id-delete-text").textContent
      .includes("ve všech aplikacích Synthesis"));
  $(w, "id-delete-yes").click();
  await sleep(50);
  check("smazání: 409 jediný správce chce druhé potvrzení",
    visible(w, "id-delete-box") &&
    $(w, "id-delete-text").textContent
      .includes("jediný správce organizace") &&
    w.SAMOVY_MINIHY.synthesisId.state().loggedIn);
  $(w, "id-delete-yes").click();
  await sleep(50);
  check("smazání celého účtu přes v1, session pryč",
    calls.filter(c => c.url.endsWith("/api/v1/id/account/delete"))
      .length === 2 &&
    calls.some(c => c.body &&
      c.body.confirmOrganizationWithoutAdmin === true &&
      c.body.confirmEmail === "rodic@example.cz") &&
    !w.SAMOVY_MINIHY.synthesisId.state().loggedIn &&
    $(w, "parent-note").textContent.includes("Účet je smazaný"));

  /* Registrace otevřená podle přepínače (čerstvý běh). */
  registration = true;
  w = loadApp({ "samovy-minihry-pin": pinRec });
  $(w, "id-home-btn").click();
  await sleep(30);
  check("věta o registraci: otevřená podle přepínače",
    $(w, "id-registration").textContent ===
      "Registrace je otevřená v aplikaci Bezpečně se Samem.");
  registration = false;

  /* Zámek účtu ukazuje dobu čekání. */
  const lockedNote = w.SAMOVY_MINIHY.synthesisId.noteForError(
    { code: "account_locked", body: { retryAfterSeconds: 42 } });
  check("zámek účtu hlásí retryAfterSeconds",
    lockedNote.includes("42 s"));

  /* Obnova PINu přes účet čerstvým heslem, data zůstanou. */
  calls.length = 0;
  w = loadApp({ "samovy-minihry-pin": pinRec,
    "samovy-minihry-pokrok": { tukni: 3 },
    "samovy-minihry-synthesis-id": {
      token: "stara-session",
      expiresAt: "2999-01-01T00:00:00.000Z",
      email: "rodic@example.cz", emailVerified: true } });
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  $(w, "pin-forgot").click();
  check("zapomenutý PIN nabízí obnovu přes účet",
    visible(w, "pin-recover-box") &&
    $(w, "pin-recover-text").textContent
      .includes("Data v zařízení zůstanou"));
  $(w, "pin-recover-email").value = "rodic@example.cz";
  $(w, "pin-recover-password").value = "spatne";
  $(w, "pin-recover-btn").click();
  await sleep(50);
  check("obnova PINu špatným heslem PIN nemění",
    $(w, "pin-recover-msg").textContent.includes("nesedí") &&
    visible(w, "screen-pin"));
  $(w, "pin-recover-password").value = "spravne-heslo-123";
  $(w, "pin-recover-btn").click();
  await sleep(80);
  check("obnova PINu čerstvým heslem, stará session odhlášená",
    calls.some(c => c.url.endsWith("/api/v1/id/login")) &&
    calls.some(c => c.url.endsWith("/api/v1/id/logout") &&
      c.auth === "Bearer stara-session") &&
    $(w, "pin-title").textContent.includes("nový PIN"));
  await enterPin(w, "5678");
  await enterPin(w, "5678");
  check("nový PIN nastavený, data i přihlášení zůstávají",
    visible(w, "screen-parent") &&
    JSON.parse(w.localStorage
      .getItem("samovy-minihry-pokrok")).tukni === 3 &&
    w.SAMOVY_MINIHY.synthesisId.state().loggedIn &&
    $(w, "parent-note").textContent
      .includes("Nový PIN je nastavený"));
  $(w, "parent-back").click();
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  await enterPin(w, "1234");
  check("starý PIN po obnově neplatí", visible(w, "screen-pin"));
  await enterPin(w, "5678");
  check("nový PIN po obnově platí", visible(w, "screen-parent"));

  /* Bez účtu jen smazání dat s dvojím potvrzením. */
  w = loadApp({ "samovy-minihry-pin": pinRec,
    "samovy-minihry-pokrok": { tukni: 3 },
    "samovy-minihry-synthesis-id": {
      token: "tok", expiresAt: "2999-01-01T00:00:00.000Z",
      email: "rodic@example.cz", emailVerified: true } });
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  $(w, "pin-forgot").click();
  $(w, "pin-wipe-btn").click();
  $(w, "pin-reset-yes").click();
  check("smazání bez účtu: první potvrzení ještě nemaže",
    w.localStorage.getItem("samovy-minihry-pin") !== null &&
    $(w, "pin-reset-text").textContent.includes("Opravdu smazat"));
  $(w, "pin-reset-no").click();
  check("smazání bez účtu: zrušení nic nemaže",
    w.localStorage.getItem("samovy-minihry-pin") !== null &&
    !visible(w, "pin-reset-box"));
  $(w, "pin-forgot").click();
  $(w, "pin-wipe-btn").click();
  $(w, "pin-reset-yes").click();
  $(w, "pin-reset-yes").click();
  check("smazání bez účtu: dvojí potvrzení smaže i session",
    visible(w, "screen-home") &&
    w.localStorage.getItem("samovy-minihry-pin") === null &&
    w.localStorage.getItem("samovy-minihry-pokrok") === null &&
    w.localStorage.getItem("samovy-minihry-synthesis-id") ===
      null);

  console.log("\nPASS " + (checks - failures) +
    " / FAIL " + failures);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
