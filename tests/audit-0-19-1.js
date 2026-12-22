/* Samovy minihry 0.19.3 — auditní sada serveru a Controlu (lokálně).
   Rodičovský průvodce, výkonnostní rozpočet, offline SW simulace,
   migrace dat 0.11/0.13/0.15, záloha tam/zpět, i18n placeholdery,
   klávesnicový průchod všech her, kontrast a dotykové cíle z CSS,
   simulované průchody všech 582 variací × 3 seedy a profily.
   Spuštění: npm run test:audit (build + tahle sada). */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
let checks = 0, failures = 0;
function check(name, cond, extra) {
  checks++;
  if (cond) console.log("  OK   " + name + (extra ? " (" + extra + ")" : ""));
  else { failures++; console.log("  FAIL " + name + (extra ? " (" + extra + ")" : "")); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadApp(search, seed) {
  const vc = new VirtualConsole();
  const dom = new JSDOM(HTML, {
    url: "https://example.test/index.html" + (search || ""),
    runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(window) {
      window.setTimeout = fn => { fn(); return 1; };
      window.clearTimeout = () => {};
      window.scrollTo = () => {};
      Object.defineProperty(window, "crypto",
        { value: require("crypto").webcrypto, configurable: true });
      if (seed) for (const [k, v] of Object.entries(seed))
        window.localStorage.setItem(k,
          typeof v === "string" ? v : JSON.stringify(v));
    }
  });
  return dom.window;
}
const $ = (w, id) => w.document.getElementById(id);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (w, id) => !$(w, id).classList.contains("hidden");

/* PIN záznam pro 1234 stejným postupem jako run-tests.js. */
async function pinRecord() {
  const w = loadApp("");
  const salt = "0123456789abcdef0123456789abcdef";
  /* hashPinPbkdf2 není v háčcích; záznam vyrobíme přes UI nastavení PINu
     v prázdné aplikaci (první vstup do rodičů PIN zakládá). */
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  for (const d of "1234")
    $$(w, "#keypad .key").find(k => k.textContent === d).click();
  await sleep(300);
  for (const d of "1234")
    $$(w, "#keypad .key").find(k => k.textContent === d).click();
  await sleep(300);
  const rec = w.localStorage.getItem("samovy-minihry-pin");
  if (!rec) throw new Error("PIN záznam se nepodařilo vyrobit");
  return JSON.parse(rec);
}
async function enterPin(w, pin) {
  const locked = w.document.querySelector(".pmi-locked");
  if (locked && $(w, "screen-pin").classList.contains("hidden")) locked.click();
  for (const d of pin)
    $$(w, "#keypad .key").find(k => k.textContent === d).click();
  await sleep(300);
}

(async () => {
  const pinRec = await pinRecord();
  const pinSeed = { "samovy-minihry-pin": pinRec };

  /* ---------- A: rodičovský průvodce ---------- */
  console.log("A průvodce pro rodiče:");
  let w = loadApp("", pinSeed);
  check("A1 před PINem je průvodce prázdný a rodiče skrytí",
    $(w, "parent-guide").children.length === 0 &&
    !visible(w, "screen-parent"));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  const secs = $$(w, "#parent-guide details.guide-sec");
  check("A2 po PINu 10 sekcí průvodce vč. profilů", visible(w, "screen-parent") &&
    secs.length === 10, secs.length + " sekcí");
  const guideText = $(w, "parent-guide").textContent;
  check("A3 sekce: jak hrát/věk/přístupnost/PIN/oblíbené/čas/tisk/záloha/soukromí",
    ["Jak se hraje", "Věk dítěte", "Dětské profily", "Přístupnost a zvuk",
     "PIN a rodičovská část", "Oblíbené, nedávné a hledání",
     "Čas hraní", "Omalovánky k tisku", "Záloha a obnova",
     "Soukromí, bezpečí a offline"]
      .every(t => guideText.includes(t)));
  check("A4 soukromí poctivě: žádná data ven, bez reklam/chatu/AI/mikrofonu",
    guideText.includes("Žádná data se nikam neposílají") &&
    guideText.includes("nemá reklamy, chat") &&
    guideText.includes("nepoužívá mikrofon") &&
    guideText.includes("bez připojení k internetu"));
  check("A5 označeno jako návrh k revizi, ne právní tvrzení",
    $(w, "p-guide-draft").textContent.includes("není odborně ani právně ověřený"));
  check("A6 první sekce otevřená, ostatní sbalené, summary ovladatelné",
    secs[0].open && secs.slice(1).every(s => !s.open) &&
    secs.every(s => s.querySelector("summary")));
  secs[9].querySelector("summary").click();
  check("A7 sekci jde rozbalit ťuknutím/klávesnicí (summary)",
    secs[9].open === true);
  /* Přepnutí jazyka v rodičích překreslí průvodce slovensky. */
  $$(w, "#lang-seg button").find(b => b.dataset.lang === "sk").click();
  const skText = $(w, "parent-guide").textContent;
  check("A8 průvodce SK po přepnutí jazyka, bez českých zbytků",
    skText.includes("Sprievodca") === false &&
    skText.includes("Ako sa hrá") &&
    skText.includes("Súkromie, bezpečie a offline") &&
    !/[řěůŘĚŮ]/.test(skText) &&
    $(w, "p-guide-title").textContent === "Sprievodca pre rodičov");
  check("A9 changelog 0.19.7 CZ+SK",
    $(w, "p-changelog").textContent.includes("0.19.8"));

  /* ---------- B: výkonnostní rozpočet ---------- */
  console.log("B výkonnostní rozpočet:");
  const dist = path.join(ROOT, "dist");
  const size = f => fs.statSync(path.join(dist, f)).size;
  const indexBytes = size("index.html");
  check("B1 dist/index.html ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče)", indexBytes <= 720 * 1024,
    indexBytes + " B");
  const assetFiles = fs.readdirSync(path.join(dist, "assets"));
  const iconFiles = fs.readdirSync(path.join(dist, "icons"));
  const assetsBytes = assetFiles.reduce((s, f) => s + size("assets/" + f), 0);
  const iconsBytes = iconFiles.reduce((s, f) => s + size("icons/" + f), 0);
  check("B2 assety ≤ 540 souborů a ≤ 19 MiB",
    assetFiles.length <= 540 && assetsBytes <= 19 * 1024 * 1024,
    assetFiles.length + " souborů, " + assetsBytes + " B");
  const largest = assetFiles.map(f => [f, size("assets/" + f)])
    .sort((a, b) => b[1] - a[1])[0];
  check("B3 největší asset ≤ 256 KiB", largest[1] <= 256 * 1024,
    largest[0] + " " + largest[1] + " B");
  const swText = fs.readFileSync(path.join(dist, "sw.js"), "utf8");
  const precache = JSON.parse(swText.match(/var APP_SHELL = (\[[\s\S]*?\]);/)[1]);
  check("B4 precache = assety+ikony+3 a ≤ 545 položek",
    precache.length === assetFiles.length + iconFiles.length + 3 &&
    precache.length <= 545, precache.length + " položek");
  const precacheBytes = precache.reduce((s, u) => {
    const p = path.join(dist, u.replace(/^\.\//, "") || "index.html");
    return s + (fs.existsSync(p) && fs.statSync(p).isFile()
      ? fs.statSync(p).size : 0);
  }, 0);
  check("B5 precache celkem ≤ 20 MiB", precacheBytes <= 20 * 1024 * 1024,
    precacheBytes + " B");
  check("B6 offline jedno-soubor ≤ 11,5 MiB",
    size("samovy-minihry-offline.html") <= 11.5 * 1024 * 1024,
    size("samovy-minihry-offline.html") + " B");
  const distBytes = ["index.html", "sw.js", "manifest.webmanifest",
    "catalog.json", "samovy-minihry-offline.html"]
    .reduce((s, f) => s + size(f), 0) + assetsBytes + iconsBytes;
  check("B7 celý dist ≤ 32 MiB", distBytes <= 32 * 1024 * 1024,
    distBytes + " B");
  w = loadApp("");
  const cardImgs = $$(w, ".game-card img");
  const eager = cardImgs.filter(i => i.getAttribute("loading") === "eager");
  const lazy = cardImgs.filter(i => i.getAttribute("loading") === "lazy");
  check("B8 Domů: nejvýš 6 eager karet, zbytek lazy",
    cardImgs.length > 6 && eager.length <= 6 && lazy.length > 0,
    "eager " + eager.length + ", lazy " + lazy.length +
    " z " + cardImgs.length);
  w = loadApp("?hra=omalovanky");
  const varImgs = $$(w, ".var-card img");
  check("B9 obrázky témat lazy + async decoding",
    varImgs.length > 0 &&
    varImgs.every(i => i.getAttribute("loading") === "lazy" &&
      i.getAttribute("decoding") === "async"), varImgs.length + " témat");
  /* APK assety: stejný rozpočet jako dist assety + index. */
  const apkAssets = path.join(ROOT, "android/app/src/main/assets/app");
  if (fs.existsSync(apkAssets)) {
    let apkBytes = 0, apkCount = 0;
    (function walk(d) {
      for (const f of fs.readdirSync(d)) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) walk(p);
        else { apkBytes += fs.statSync(p).size; apkCount++; }
      }
    })(apkAssets);
    check("B10 APK assety ≤ 20 MiB (index + obrázky)",
      apkBytes <= 20 * 1024 * 1024, apkCount + " souborů, " + apkBytes + " B");
  } else check("B10 APK assety existují", false, "chybí android assets");

  /* ---------- C: offline SW simulace ---------- */
  console.log("C service worker simulace:");
  await swSimulation(swText, precache);

  /* ---------- D: migrace dat ze starších verzí ---------- */
  console.log("D migrace dat 0.11/0.13/0.15:");
  await migrationTests(pinSeed);

  /* ---------- E: záloha tam/zpět ---------- */
  console.log("E záloha kompatibilita:");
  await backupTests(pinSeed);

  /* ---------- F: i18n placeholdery a parita ---------- */
  console.log("F i18n:");
  i18nTests();

  /* ---------- G: klávesnicový průchod všech her ---------- */
  console.log("G klávesnice — všechny hry:");
  await keyboardTests();

  /* ---------- H: kontrast a dotykové cíle z CSS ---------- */
  console.log("H kontrast a dotykové cíle:");
  cssTests();

  console.log("I 582 variací × 3 seedy:");
  variationSeedTests();

  console.log("J profily klávesnice/kontrast/cíle:");
  await profileAuditTests(pinSeed);

  console.log("K výtvory per profil: kvóta/fuzz/galerie/výkon:");
  await creationsAuditTests(pinSeed);

  console.log("L tisk výtvoru a smazání všech dat:");
  await erasePrintAuditTests(pinSeed);

  console.log("M zámek přepnutí profilu:");
  await profileLockAuditTests(pinSeed);

  console.log("N výkon a přístupnost 0.16.8:");
  await perfAccessAuditTests(pinSeed);

  console.log("O nové variace 0.16.9:");
  await newVariationsAuditTests(pinSeed);

  console.log("P profil do souboru a přístupnost 0.16.10:");
  await profileExportAuditTests(pinSeed);

  console.log("Q nová témata 0.16.11:");
  await newTopics1611Tests();

  console.log("R nová témata 0.16.12:");
  await newTopics1612Tests();

  console.log("S nová témata 0.16.13:");
  await newTopics1613Tests();

  console.log("T minifikace 0.16.14:");
  minify1614Tests();

  console.log("U nová témata 0.16.15:");
  newTopics1615Tests();

  console.log("V nová témata 0.16.16:");
  newTopics1616Tests();

  console.log("W nová témata 0.16.17:");
  newTopics1617Tests();

  console.log("X nová témata 0.16.18:");
  newTopics1618Tests();

  console.log("Y nová témata 0.16.19:");
  newTopics1619Tests();

  console.log("Z nová témata 0.16.20:");
  newTopics1620Tests();

  console.log("AA minifikace JS 0.16.21:");
  minify1621Tests();

  console.log("AB nová témata 0.16.22:");
  newTopics1622Tests();

  console.log("AC nová témata 0.16.23:");
  newTopics1623Tests();

  console.log("AD minifikace JS 0.16.24:");
  minify1624Tests();

  console.log("AE minifikace JS 0.16.25:");
  minify1625Tests();

  console.log("AF nová témata 0.16.26:");
  newTopics1626Tests();

  console.log("AG nová témata 0.16.27:");
  newTopics1627Tests();

  console.log("AH nová témata 0.16.28:");
  newTopics1628Tests();

  console.log("AI finální ověření 0.19.3:");
  final1629Tests();
  balikTests();

  console.log("\n" + (checks - failures) + "/" + checks + " kontrol OK" +
    (failures ? ", " + failures + " FAIL" : ""));
  process.exit(failures ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });

/* ---------- C: SW simulace v Node vm ---------- */
async function swSimulation(swText, precache) {
  const handlers = {};
  const stores = new Map(); /* cacheName -> Map(url -> response) */
  let fetchMode = "online"; /* online | notfound | offline */
  let fetchCalls = [];
  let inflight = 0, maxInflight = 0;
  function makeResponse(url, ok) {
    return { url, ok, status: ok ? 200 : 404,
      clone() { return makeResponse(url, ok); } };
  }
  async function mockFetch(req) {
    const url = typeof req === "string" ? req : req.url;
    fetchCalls.push(url);
    inflight++; maxInflight = Math.max(maxInflight, inflight);
    await sleep(1);
    inflight--;
    if (fetchMode === "offline") throw new Error("offline");
    return makeResponse(url, fetchMode !== "notfound");
  }
  function cacheApi(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      match: async req => store.get(typeof req === "string" ? req : req.url),
      put: async (req, res) => { store.set(
        typeof req === "string" ? req : req.url, res); },
      add: async url => {
        const res = await mockFetch(url);
        if (!res.ok) throw new Error("add " + url);
        store.set(url, res);
      }
    };
  }
  const sandbox = {
    console, URL, Promise,
    fetch: mockFetch,
    caches: {
      open: async name => cacheApi(name),
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name),
      match: async req => {
        for (const store of stores.values()) {
          const hit = store.get(typeof req === "string" ? req : req.url);
          if (hit) return hit;
        }
        return undefined;
      }
    },
    self: null
  };
  sandbox.self = {
    addEventListener: (type, fn) => { handlers[type] = fn; },
    location: { origin: "https://example.test" },
    skipWaiting: async () => { sandbox.__skipped = true; },
    clients: { claim: async () => { sandbox.__claimed = true; } }
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(swText, sandbox);
  check("C1 SW registruje install/activate/fetch",
    !!(handlers.install && handlers.activate && handlers.fetch));

  let waited = null;
  handlers.install({ waitUntil: p => { waited = p; } });
  await waited;
  const names = [...stores.keys()];
  const totalCached = [...stores.values()]
    .reduce((s, m) => s + m.size, 0);
  check("C2 install: 2 cache (text + assety), precache kompletní",
    names.length === 2 && totalCached === precache.length &&
    sandbox.__skipped === true,
    names.join(", ") + "; " + totalCached + "/" + precache.length);
  check("C3 precache souběžnost ≤ 5 (×2 cache ≤ 10)",
    maxInflight <= 10, "max " + maxInflight);

  stores.set("samovy-minihry-0.15.0", new Map([["./index.html", {}]]));
  handlers.activate({ waitUntil: p => { waited = p; } });
  await waited;
  check("C4 activate smaže starou cache, současné nechá, claim",
    !stores.has("samovy-minihry-0.15.0") && stores.size === 2 &&
    sandbox.__claimed === true);

  async function fireFetch(request) {
    let responded = null;
    handlers.fetch({ request, respondWith: p => { responded = p; } });
    return responded ? await responded : null;
  }
  const nav = url => ({ method: "GET", mode: "navigate", url });
  fetchMode = "online";
  let res = await fireFetch(nav("https://example.test/"));
  check("C5 navigace online: síťová odpověď + uložení indexu",
    res && res.ok && [...stores.values()]
      .some(m => m.has("./index.html")));
  const textCache = [...stores.entries()]
    .find(([n]) => !n.includes("assets"))[1];
  const before404 = textCache.get("./index.html");
  fetchMode = "notfound";
  res = await fireFetch(nav("https://example.test/neexistuje"));
  check("C6 navigace 404: odpověď se vrátí, cache index se nepřepíše",
    res && res.status === 404 &&
    textCache.get("./index.html") === before404);
  fetchMode = "offline";
  res = await fireFetch(nav("https://example.test/"));
  check("C7 navigace offline: fallback na cachovaný index",
    res === before404);
  fetchMode = "online"; fetchCalls = [];
  const assetUrl = "https://example.test/assets/hra-tukni.webp";
  textCache.set(assetUrl, makeResponse(assetUrl, true));
  const assetCache = [...stores.entries()]
    .find(([n]) => n.includes("assets"))[1];
  assetCache.set(assetUrl, makeResponse(assetUrl, true));
  res = await fireFetch({ method: "GET", mode: "cors", url: assetUrl });
  check("C8 asset z cache bez sítě (cache-first)",
    res && res.ok && fetchCalls.length === 0);
  const missUrl = "https://example.test/assets/novy.webp";
  res = await fireFetch({ method: "GET", mode: "cors", url: missUrl });
  check("C9 asset mimo cache: síť + docachování",
    res && res.ok && assetCache.has(missUrl));
  fetchMode = "offline";
  res = await fireFetch({ method: "GET", mode: "cors", url: missUrl });
  check("C10 asset offline z docachované kopie", res && res.ok);
  let responded = "unset";
  handlers.fetch({ request: { method: "GET", mode: "cors",
    url: "https://jiny.example/x.js" },
    respondWith: () => { responded = "yes"; } });
  check("C11 cizí origin: SW nezasahuje", responded === "unset");
  responded = "unset";
  handlers.fetch({ request: { method: "POST", mode: "cors",
    url: "https://example.test/api" },
    respondWith: () => { responded = "yes"; } });
  check("C12 POST: SW nezasahuje", responded === "unset");
}

/* ---------- D: migrace dat ---------- */
async function migrationTests(pinSeed) {
  /* 0.11: bez oblíbených/nedávných/času/Controlu; nastavení částečné. */
  let w = loadApp("", { ...pinSeed,
    "samovy-minihry-lang": '"sk"',
    "samovy-minihry-vek": "2-4",
    "samovy-minihry-hry": { pexeso: false },
    "samovy-minihry-pokrok": { tukni: 7, pexeso: 3 },
    "samovy-minihry-pokrok-variace":
      { tukni: { "SYN-MINIHY-GAME-TUKNI-ZVIRATKA": 2 } },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-ZVIRATKA" },
    "samovy-minihry-nastaveni": { sound: false, calm: true },
    "samovy-minihry-kola": { tukni: { level: 1, last: [true, true] } }
  });
  check("D1 data 0.11: Domů naběhne SK, věk 2–4, karty vidět",
    visible(w, "screen-home") &&
    w.document.documentElement.lang === "sk" &&
    $$(w, ".game-card").length > 0);
  check("D2 data 0.11: vypnuté pexeso na Domů není, pokrok drží",
    !$$(w, ".game-card").some(c => c.dataset.game === "pexeso") &&
    w.SAMOVY_MINIHY.backup.make().data.progress.tukni === 7);
  check("D3 data 0.11: chybějící nastavení doplněná výchozími",
    w.SAMOVY_MINIHY.getSettings().sound === false &&
    w.SAMOVY_MINIHY.getSettings().saveCreations === false &&
    w.SAMOVY_MINIHY.getSettings().adapt === true);

  /* 0.13: ID + výtvory + PIN; bez oblíbených/času. */
  const creation = { id: "SYN-MINIHY-CREATION-test1", game: "mozaika",
    variation: null, at: Date.now(),
    data: { cols: 2, fills: ["#FF0000", null, null, "#00FF00"] } };
  w = loadApp("", { ...pinSeed,
    "samovy-minihry-family-id":
      '"SYN-MINIHY-FAMILY-123e4567-e89b-12d3-a456-426614174000"',
    "samovy-minihry-device-id":
      '"SYN-MINIHY-DEVICE-123e4567-e89b-12d3-a456-426614174001"', 
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-vytvory": [creation],
    "samovy-minihry-pokrok": { mozaika: 1 }
  });
  check("D4 data 0.13: výtvor přežije, ID v záloze, PIN funguje",
    w.SAMOVY_MINIHY.phase4.getCreations().length === 1 &&
    w.SAMOVY_MINIHY.backup.make().data.familyId
      .startsWith("SYN-MINIHY-FAMILY-"));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("D5 data 0.13: vstup do rodičů + průvodce",
    visible(w, "screen-parent") &&
    $$(w, "#parent-guide details").length === 10);

  /* 0.15: oblíbené/nedávné/čas/Control náhled. */
  const today = new Date();
  const day = today.getFullYear() + "-" +
    String(today.getMonth() + 1).padStart(2, "0") + "-" +
    String(today.getDate()).padStart(2, "0");
  w = loadApp("", { ...pinSeed,
    "samovy-minihry-oblibene": ["tukni", "neexistuje", "tukni"],
    "samovy-minihry-nedavne": ["pexeso", "tukni"],
    "samovy-minihry-cas": { day, sec: 900 },
    "samovy-minihry-control-nahled": { games: { sifry: false } },
    "samovy-minihry-pokrok": { tukni: 2 }
  });
  check("D6 data 0.15: oblíbené očištěné (duplicita/neznámá pryč)",
    JSON.stringify(w.SAMOVY_MINIHY.backup.make().data.favoriteGames) ===
      '["tukni"]');
  check("D7 data 0.15: Control vypnutá hra na Domů není",
    !$$(w, ".game-card").some(c => c.dataset.game === "sifry"));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("D8 data 0.15: čas hraní 15 min v rodičích",
    $(w, "p-play-today").textContent.includes("15"));

  /* Poškozené typy napříč verzemi nesmí shodit start. */
  w = loadApp("", {
    "samovy-minihry-lang": 42, "samovy-minihry-vek": "99",
    "samovy-minihry-hry": [1, 2], "samovy-minihry-pokrok": "x",
    "samovy-minihry-nastaveni": null, "samovy-minihry-oblibene": {},
    "samovy-minihry-cas": { day: 1, sec: "moc" }
  });
  check("D9 poškozená data: bezpečný výchozí stav, Domů naběhne",
    visible(w, "screen-home") && $$(w, ".game-card").length > 0);
}

/* ---------- E: záloha tam/zpět ---------- */
async function backupTests(pinSeed) {
  let w = loadApp("", { ...pinSeed,
    "samovy-minihry-lang": '"sk"', "samovy-minihry-vek": "6-9",
    "samovy-minihry-hry": { pexeso: false },
    "samovy-minihry-pokrok": { tukni: 5 },
    "samovy-minihry-oblibene": ["tukni"],
    "samovy-minihry-nedavne": ["pexeso", "tukni"],
    "samovy-minihry-nastaveni": { bigText: true, sound: false }
  });
  const backup = w.SAMOVY_MINIHY.backup.make();
  check("E1 export 0.19.7: verze, profily, bez PINu/tajemství",
    backup.appVersion === "0.19.8" && !!backup.data.profiles &&
    !/pin|hash|salt|token/i.test(JSON.stringify(Object.keys(backup.data))));

  /* Obnova do čerstvé aplikace (jiné zařízení, jiný PIN). */
  let w2 = loadApp("", pinSeed);
  $(w2, "parent-btn").click();
  await enterPin(w2, "1234");
  const parsed = w2.SAMOVY_MINIHY.backup.validate(
    JSON.parse(JSON.stringify(backup)));
  check("E2 záloha projde validací na jiném zařízení", !!parsed);
  check("E3 obnova použije jazyk/věk/pokrok/oblíbené/nastavení",
    w2.SAMOVY_MINIHY.backup.apply(parsed) &&
    w2.localStorage.getItem("samovy-minihry-vek") === "6-9" &&
    JSON.parse(w2.localStorage.getItem("samovy-minihry-pokrok")).tukni === 5 &&
    JSON.parse(w2.localStorage.getItem("samovy-minihry-oblibene"))
      .includes("tukni") &&
    JSON.parse(w2.localStorage.getItem("samovy-minihry-nastaveni"))
      .bigText === true);
  check("E4 PIN zařízení po obnově beze změny",
    w2.localStorage.getItem("samovy-minihry-pin") ===
      JSON.stringify(pinSeed["samovy-minihry-pin"]));

  /* Staré zálohy 0.11/0.13/0.15 (bez nových polí) musí projít. */
  for (const ver of ["0.11.1", "0.13.0", "0.15.0", "0.15.2"]) {
    const old = JSON.parse(JSON.stringify(backup));
    old.appVersion = ver;
    delete old.data.favoriteGames;
    delete old.data.recentGames;
    delete old.data.creations;
    const p = w2.SAMOVY_MINIHY.backup.validate(old);
    check("E5 záloha " + ver + " bez oblíbených projde a nechá je být",
      !!p && w2.SAMOVY_MINIHY.backup.apply(p) &&
      JSON.parse(w2.localStorage.getItem("samovy-minihry-oblibene"))
        .includes("tukni"));
  }
  /* Novější záloha se odmítne (dopředná nekompatibilita poctivě). */
  const future = JSON.parse(JSON.stringify(backup));
  future.appVersion = "0.19.9";
  check("E6 záloha z novější verze 0.19.9 odmítnutá",
    !w2.SAMOVY_MINIHY.backup.validate(future));
  /* Zpětně: export po obnově staré zálohy je znovu importovatelný. */
  const again = w2.SAMOVY_MINIHY.backup.make();
  check("E7 re-export po obnově staré zálohy je validní",
    !!w2.SAMOVY_MINIHY.backup.validate(
      JSON.parse(JSON.stringify(again))));
}

/* ---------- F: i18n ---------- */
function i18nTests() {
  const w = loadApp("");
  const STR = w.SAMOVY_MINIHY.strings;
  const csKeys = Object.keys(STR.cs).sort();
  const skKeys = Object.keys(STR.sk).sort();
  check("F1 i18n parita klíčů CZ=SK",
    JSON.stringify(csKeys) === JSON.stringify(skKeys),
    csKeys.length + " klíčů");
  const ph = s => (String(s).match(/\{[a-zA-Z]+\}/g) || []).sort().join(",");
  const badPh = csKeys.filter(k => ph(STR.cs[k]) !== ph(STR.sk[k]));
  check("F2 placeholdery {…} sedí CZ vs SK u všech klíčů",
    badPh.length === 0, badPh.join(",") || "vše sedí");
  const empty = csKeys.filter(k =>
    !String(STR.cs[k]).trim() || !String(STR.sk[k]).trim());
  check("F3 žádný prázdný text CZ/SK", empty.length === 0,
    empty.join(",") || "žádný");
  const czInSk = skKeys.filter(k => /[řěůŘĚŮ]/.test(String(STR.sk[k])));
  check("F4 v SK textech žádné české ř/ě/ů", czInSk.length === 0,
    czInSk.join(",") || "čisté");
  const guideKeys = csKeys.filter(k => k.startsWith("pGuide"));
  const guideBodies = guideKeys.filter(k => !k.endsWith("Title") &&
    k !== "pGuideIntro" && k !== "pGuideDraft");
  check("F5 průvodce: 23 klíčů CZ+SK, těla 10 sekcí plná (>200 znaků)",
    guideKeys.length === 23 && guideBodies.length === 10 &&
    guideBodies.every(k => String(STR.cs[k]).length > 200 &&
      String(STR.sk[k]).length > 200), guideKeys.length + " klíčů");
  /* Každý klíč použitý přes t("…") ve zdrojích existuje v obou jazycích. */
  const srcDir = path.join(ROOT, "src", "js");
  const used = new Set();
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (f.endsWith(".js")) {
        const s = fs.readFileSync(p, "utf8");
        for (const m of s.matchAll(/\bt\("([A-Za-z0-9]+)"\)/g)) used.add(m[1]);
        for (const m of s.matchAll(/\btf\("([A-Za-z0-9]+)"/g)) used.add(m[1]);
      }
    }
  })(srcDir);
  const missing = [...used].filter(k => !(k in STR.cs) || !(k in STR.sk));
  check("F6 všechny t()/tf() klíče ze zdrojů existují CZ+SK",
    missing.length === 0,
    used.size + " použitých, chybí: " + (missing.join(",") || "žádný"));
}

/* ---------- G: klávesnice, všechny hry ---------- */
async function keyboardTests() {
  const w0 = loadApp("");
  const gameIds = w0.SAMOVY_MINIHY.games.map(g => g.id);
  check("G0 katalog 39 her", gameIds.length === 39);
  const problems = [];
  for (const id of gameIds) {
    try {
      const w = loadApp("?hra=" + id);
      /* Výběr témat: karty jsou tlačítka, jdou fokusovat. */
      const varCards = $$(w, ".var-card:not(.surprise):not(.favorite-toggle)");
      if (!varCards.length) { problems.push(id + ": žádná témata"); continue; }
      if (!varCards.every(c => c.tagName === "BUTTON" && !c.disabled &&
          c.tabIndex >= 0)) {
        problems.push(id + ": téma není fokusovatelné tlačítko"); continue;
      }
      varCards[0].focus();
      if (w.document.activeElement !== varCards[0]) {
        problems.push(id + ": fokus na téma selhal"); continue;
      }
      varCards[0].click(); /* Enter/Space na tlačítku = click */
      if (!visible(w, "screen-game")) {
        problems.push(id + ": hra se nespustila"); continue;
      }
      /* Ve hře: aspoň jeden fokusovatelný prvek v těle hry nebo canvas
         s tabindex; ovládací tlačítka (ukončit/nápověda/pauza) fokus. */
      const bodyFocus = $$(w, "#game-body button, #game-body [tabindex], " +
        "#game-body canvas, #game-body input, #game-body summary")
        .filter(el => !el.disabled && el.tabIndex >= 0);
      if (!bodyFocus.length) {
        problems.push(id + ": žádný fokusovatelný prvek ve hře"); continue;
      }
      bodyFocus[0].focus();
      if (w.document.activeElement !== bodyFocus[0]) {
        problems.push(id + ": fokus ve hře selhal"); continue;
      }
      /* Šipky/Enter nesmí hru shodit (canvas klávesnice i tlačítka). */
      for (const key of ["ArrowRight", "ArrowDown", "Enter", " "]) {
        bodyFocus[0].dispatchEvent(new w.KeyboardEvent("keydown",
          { key, bubbles: true, cancelable: true }));
      }
      const exit = $(w, "exit-btn");
      exit.focus();
      if (w.document.activeElement !== exit) {
        problems.push(id + ": fokus na Ukončit selhal"); continue;
      }
      exit.click();
      if (!visible(w, "screen-home"))
        problems.push(id + ": Ukončit nevede Domů");
    } catch (e) {
      problems.push(id + ": výjimka " + e.message);
    }
  }
  check("G1 všech 36 her: téma→hra→fokus→klávesy→Ukončit→Domů",
    problems.length === 0, problems.join("; ") || "36/36");
  /* PIN klávesnicí: číslice fyzickou klávesnicí (regrese 0.16.0). */
  const w = loadApp("");
  $(w, "parent-btn").click();
  for (const d of "1234")
    w.document.dispatchEvent(new w.KeyboardEvent("keydown",
      { key: d, bubbles: true }));
  await sleep(300);
  check("G2 PIN jde zadat fyzickou klávesnicí",
    visible(w, "screen-pin") || visible(w, "screen-parent"));
}

/* ---------- H: kontrast + dotykové cíle z CSS ---------- */
function cssTests() {
  const cssDir = path.join(ROOT, "src", "styles");
  const css = fs.readdirSync(cssDir).filter(f => f.endsWith(".css"))
    .map(f => fs.readFileSync(path.join(cssDir, f), "utf8")).join("\n");
  const vars = {};
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\b/g))
    if (!(m[1] in vars)) vars[m[1]] = m[2];
  function lum(hex) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function ratio(a, b) {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  }
  const pairs = [
    ["--ink", "--bg"], ["--ink", "--surface"], ["--muted", "--surface"],
    ["--muted", "--bg"], ["--blue-dark", "--surface"],
    ["--blue-dark", "--bg"], ["--danger", "--surface"]
  ].filter(([a, b]) => vars[a] && vars[b]);
  const bad = pairs.map(([a, b]) => [a + " na " + b, ratio(vars[a], vars[b])])
    .filter(([, r]) => r < 4.5);
  check("H1 kontrast textových dvojic z CSS proměnných ≥ 4,5:1",
    pairs.length >= 5 && bad.length === 0,
    pairs.map(([a, b]) => a + "/" + b + " " +
      ratio(vars[a], vars[b]).toFixed(2)).join(", "));
  check("H2 bílá na --blue (tlačítka) ≥ 4,5:1",
    !vars["--blue"] || ratio("#FFFFFF", vars["--blue"]) >= 4.5,
    vars["--blue"] ? ratio("#FFFFFF", vars["--blue"]).toFixed(2) : "chybí");
  /* Dotykové cíle: klíčové selektory musí mít min-height ≥ 48 px
     (nebo height/min-width obdobně) přímo v CSS. */
  const rules = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
    rules.push([m[1].trim(), m[2]]);
  function minHeightFor(selectorPart) {
    let best = 0;
    for (const [sel, body] of rules) {
      if (!sel.split(",").some(s => s.trim() === selectorPart)) continue;
      const mh = body.match(/min-height\s*:\s*(\d+)px/);
      const h = body.match(/(?:^|;)\s*height\s*:\s*(\d+)px/);
      best = Math.max(best, mh ? +mh[1] : 0, h ? +h[1] : 0);
    }
    return best;
  }
  const targets = [".key", ".seg button", ".toggle", ".exit-btn",
    ".guide-sec summary", ".link-btn", ".profile-card",
    ".profile-pick", ".profile-row-btn"];
  const small = targets.map(t => [t, minHeightFor(t)])
    .filter(([, h]) => h < 48);
  check("H3 dotykové cíle klíčových prvků ≥ 48 px v CSS",
    small.length === 0,
    targets.map(t => t + " " + minHeightFor(t) + "px").join(", "));
  /* Žádný interaktivní selektor s explicitní malou výškou < 40 px. */
  const tiny = rules.filter(([sel, body]) => {
    if (!/(button|\.btn|\.key|\.toggle|\.choice|\.card|summary)/.test(sel))
      return false;
    const mh = body.match(/min-height\s*:\s*(\d+)px/);
    return mh && +mh[1] < 40;
  }).map(([sel]) => sel);
  check("H4 žádný interaktivní prvek s min-height < 40 px",
    tiny.length === 0, tiny.join("; ") || "žádný");
}

/* ---------- I: 582 variací × 3 seedy (simulované průchody) ---------- */
function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function variationSeedTests() {
  const w = loadApp("");
  const hook = w.SAMOVY_MINIHY;
  const seeds = [1, 42, 2026];
  const signatures = {};
  let starts = 0;
  const problems = [];
  for (const seed of seeds) {
    signatures[seed] = {};
    for (const g of hook.games) {
      for (const v of hook.variations[g.id]) {
        /* Deterministický seed pro každou variaci zvlášť:
           stejný průchod jde zopakovat a porovnat mezi seedy. */
        w.Math.random = seededRandom(seed * 100000 + starts);
        try {
          const card = w.document.querySelector(
            '.game-card[data-game-id="' + g.id + '"]');
          if (!card) { problems.push(g.id + ": chybí karta"); continue; }
          card.click();
          const vc = w.document.querySelector(
            '.var-card[data-variation="' +
            hook.variationCatalogId(g.id, v.id) + '"]');
          if (!vc) {
            problems.push(g.id + "/" + v.id + ": chybí téma");
            $(w, "exit-btn").click();
            continue;
          }
          vc.click();
          if (!visible(w, "screen-game"))
            problems.push(g.id + "/" + v.id + " seed " + seed +
              ": hra se neukázala");
          const task = $(w, "task-text").textContent.trim();
          if (!task)
            problems.push(g.id + "/" + v.id + " seed " + seed +
              ": prázdné zadání");
          if (!$(w, "game-body").children.length)
            problems.push(g.id + "/" + v.id + " seed " + seed +
              ": prázdné tělo hry");
          signatures[seed][g.id + "/" + v.id] =
            task + "|" + $(w, "game-body").textContent.trim().slice(0, 200);
          $(w, "hint-btn").click();
          if ($(w, "hint-box").classList.contains("hidden"))
            problems.push(g.id + "/" + v.id + " seed " + seed +
              ": nápověda se neukázala");
          $(w, "exit-btn").click();
          if (!visible(w, "screen-home"))
            problems.push(g.id + "/" + v.id + " seed " + seed +
              ": Ukončit nevede Domů");
          starts++;
        } catch (e) {
          problems.push(g.id + "/" + v.id + " seed " + seed +
            ": výjimka " + e.message);
          try { $(w, "exit-btn").click(); } catch (e2) {}
        }
      }
    }
  }
  check("I1 všech 582 variací × 3 seedy: start/zadání/nápověda/ukončení",
    starts === 1746 && problems.length === 0,
    starts + " startů" +
    (problems.length ? ", chyby: " + problems.slice(0, 6).join(" | ") : ""));
  /* Různé seedy mají dávat různá zadání aspoň u části variací
     (generátory opravdu používají náhodu, ne pevné zadání). */
  let differ = 0, total = 0;
  for (const key of Object.keys(signatures[seeds[0]])) {
    total++;
    const vals = new Set(seeds.map(s => signatures[s][key]));
    if (vals.size > 1) differ++;
  }
  check("I2 seedy mění zadání (generátory nejsou pevné)",
    differ >= 100, differ + "/" + total + " variací se liší mezi seedy");
  /* Profilový pokrok se simulací nesmí rozbít. */
  const st = hook.profiles.state();
  check("I3 po 1746 startech profil konzistentní (nedávné/poslední variace)",
    st.profiles.length === 1 &&
    st.profiles[0].data.recentGames.length === 4 &&
    Object.keys(st.profiles[0].data.lastVariation).length === 39);
}

/* ---------- J: profily klávesnicí, kontrast barev, cíle ---------- */
async function profileAuditTests(pinSeed) {
  const pid = n => "SYN-MINIHY-PROFILE-00000000-0000-4000-8000-" +
    String(n).padStart(12, "0");
  const data = { progress: {}, progressByVar: {}, lastVariation: {},
    roundResults: {}, favoriteGames: [], recentGames: [],
    playTime: null };
  const mk = (n, name, color) => ({ id: pid(n), name, age: "4-6",
    avatar: "skolni", color, data: JSON.parse(JSON.stringify(data)) });
  const w = loadApp("", { ...pinSeed,
    "samovy-minihry-profily": { schema: 1, activeId: pid(1),
      profiles: [mk(1, "A", "zelena"), mk(2, "B", "fialova"),
        mk(3, "C", "zluta")] } });
  const cards = $$(w, ".profile-card");
  cards[1].focus();
  const focused = w.document.activeElement === cards[1];
  cards[1].click(); /* Enter/Space na tlačítku = click */
  check("J1 karty profilů klávesnicí: fokus, přepnutí, aria-pressed",
    cards.length === 3 && focused &&
    w.SAMOVY_MINIHY.profiles.active().name === "B" &&
    $$(w, ".profile-card")
      .filter(b => b.getAttribute("aria-pressed") === "true").length === 1 &&
    cards.every(b => b.getAttribute("aria-label").includes("Hrát jako")));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  const profBtn = $$ (w, ".pmi")
    .find(b => b.textContent.includes("profily"));
  if (profBtn) profBtn.click();
  $(w, "profile-add").click();
  const nameInput = $(w, "profile-name");
  check("J2 formulář profilu: fokus na jméno, popisek, výběry fokusovatelné",
    w.document.activeElement === nameInput &&
    !!w.document.querySelector('label[for="profile-name"]') &&
    $$(w, ".profile-pick").every(b => b.tagName === "BUTTON" &&
      b.tabIndex >= 0 && b.getAttribute("aria-pressed") !== null));
  /* Kontrast textu na všech barvách karet profilů z CSS. */
  const css = fs.readFileSync(
    path.join(ROOT, "src", "styles", "profily.css"), "utf8");
  const zaklad = fs.readFileSync(
    path.join(ROOT, "src", "styles", "zaklad.css"), "utf8");
  const ink = zaklad.match(/--ink:\s*(#[0-9A-Fa-f]{6})/)[1];
  const blueDark = zaklad.match(/--blue-dark:\s*(#[0-9A-Fa-f]{6})/)[1];
  function lum(hex) {
    const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(v => v <= 0.03928 ? v / 12.92
        : Math.pow((v + 0.055) / 1.055, 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const bgs = [...css.matchAll(/\.prof-color-[a-z]+\{background:(#[0-9A-Fa-f]{6})\}/g)]
    .map(m => m[1]);
  check("J3 kontrast jména i popisku na 6 barvách profilů ≥ 4,5:1",
    bgs.length === 6 &&
    bgs.every(bg => ratio(ink, bg) >= 4.5 && ratio(blueDark, bg) >= 4.5),
    bgs.map(bg => ratio(blueDark, bg).toFixed(2)).join(", "));
  check("J4 dotykové cíle profilů ≥ 52 px v CSS (karta 104 px)",
    /\.profile-card\{[^}]*min-height:104px/.test(css) &&
    /\.profile-row-btn\{min-height:52px\}/.test(css) &&
    /\.profile-pick\{[^}]*min-height:64px/.test(css));
}

/* ---------- K: výtvory per profil — kvóta, fuzz, výkon ---------- */
async function creationsAuditTests(pinSeed) {
  const pid = n => "SYN-MINIHY-PROFILE-00000000-0000-4000-8000-" +
    String(n).padStart(12, "0");
  const data = () => ({ progress: {}, progressByVar: {},
    lastVariation: {}, roundResults: {}, favoriteGames: [],
    recentGames: [], playTime: null, playDays: [] });
  const mk = (n, name) => ({ id: pid(n), name, age: "4-6",
    avatar: "skolni", color: "zelena", data: data() });
  const cr = (n, chars) => ({ id: "SYN-MINIHY-CREATION-audit-" + n,
    game: chars ? "omalovanky" : "kresleni",
    variation: chars ? "SAM-MICEK" : "ZAHRADA",
    at: Date.now() - 864e5 + n * 1000,
    data: chars
      ? { img: "data:image/jpeg;base64," + "A".repeat(chars) }
      : { bg: "#FFFFFF", strokes: [{ color: "#FF0000", width: 10,
          points: [[0.1, 0.1], [0.9, 0.9]] }] } });
  const seed = (profiles, active, byProfile) => ({ ...pinSeed,
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-profily": { schema: 1, activeId: pid(active),
      profiles },
    ...(byProfile ? { "samovy-minihry-vytvory-profily":
      { schema: 1, byProfile } } : {}) });

  /* K1/K2: kvóta při ukládání i mazání výtvoru = poctivé false,
     původní výtvory v paměti i úložišti bez změny. */
  let w = loadApp("", seed([mk(1, "A"), mk(2, "B")], 1,
    { [pid(1)]: [cr(1)], [pid(2)]: [cr(2)] }));
  const proto = w.Storage.prototype;
  const origSet = proto.setItem;
  proto.setItem = function (k, v) {
    if (k === "samovy-minihry-vytvory-profily") {
      const e = new Error("quota"); e.name = "QuotaExceededError";
      throw e;
    }
    return origSet.call(this, k, v);
  };
  const quotaSave = w.SAMOVY_MINIHY.phase4.saveCreation(
    "kresleni", "ZAHRADA", { bg: "#FFFFFF", strokes: [] });
  const quotaDelete = w.SAMOVY_MINIHY.phase4.deleteCreation(
    "SYN-MINIHY-CREATION-audit-1", pid(1));
  proto.setItem = origSet;
  check("K1 kvóta úložiště: uložení výtvoru selže poctivě, nic se neztratí",
    quotaSave === false &&
    w.SAMOVY_MINIHY.phase4.getCreations(pid(1)).length === 1 &&
    w.SAMOVY_MINIHY.phase4.getCreations(pid(2)).length === 1 &&
    JSON.parse(w.localStorage
      .getItem("samovy-minihry-vytvory-profily"))
      .byProfile[pid(1)].length === 1);
  check("K2 kvóta úložiště: smazání výtvoru selže poctivě, výtvor zůstává",
    quotaDelete === false &&
    w.SAMOVY_MINIHY.phase4.getCreations(pid(1)).length === 1 &&
    w.SAMOVY_MINIHY.phase4.deleteCreation(
      "SYN-MINIHY-CREATION-audit-1", pid(1)) === true &&
    w.SAMOVY_MINIHY.phase4.getCreations(pid(1)).length === 0);

  /* K3: kvóta při uložení profilu = hláška a rollback formuláře. */
  w = loadApp("", seed([mk(1, "A")], 1, null));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  const proto3 = w.Storage.prototype;
  proto3.setItem = function (k, v) {
    if (k === "samovy-minihry-profily") {
      const e = new Error("quota"); e.name = "QuotaExceededError";
      throw e;
    }
    return origSet.call(this, k, v);
  };
  $(w, "profile-add").click();
  $(w, "profile-name").value = "Nový";
  $(w, "profile-save").click();
  proto3.setItem = origSet;
  check("K3 kvóta úložiště: profil se neuloží a rodič to vidí",
    w.SAMOVY_MINIHY.profiles.state().profiles.length === 1 &&
    $(w, "parent-note").textContent.includes("nepodařilo uložit"));

  /* K4/K5: velká záloha na hranici rozpočtu projde, nad limity ne. */
  const many = (from, n, chars) => Array.from({ length: n },
    (_, i) => cr(from + i, chars));
  w = loadApp("", seed([mk(1, "A"), mk(2, "B")], 1,
    { [pid(1)]: many(100, 12, 29000), [pid(2)]: many(200, 12, 29000) }));
  const bigBackup = w.SAMOVY_MINIHY.backup.make();
  const bigText = JSON.stringify(bigBackup);
  check("K4 velká záloha 24 výtvorů u rozpočtu projde validací",
    bigText.length < 2000000 &&
    !!w.SAMOVY_MINIHY.backup.parseText(bigText),
    bigText.length + " znaků");
  const overChars = JSON.parse(JSON.stringify(bigBackup));
  overChars.data.creationsByProfile[pid(1)] = many(300, 12, 31000);
  overChars.data.creations = overChars.data.creationsByProfile[pid(1)];
  check("K5 záloha nad celkovým rozpočtem výtvorů odmítnutá",
    w.SAMOVY_MINIHY.backup.validate(overChars) === null &&
    w.SAMOVY_MINIHY.backup.parseText(
      " ".repeat(2000001)).error === "big");

  /* K6: fuzz poškozených profilů + výtvorů (deterministický).
     Aplikace musí naběhnout, profily 1–6, výtvorů ≤ 24 celkem. */
  let rngState = 20261217;
  const rnd = () => (rngState =
    (rngState * 1103515245 + 12345) % 2147483648) / 2147483648;
  const evil = [null, 0, -1, 1e20, "evil", "<script>alert(1)</script>",
    [], {}, [null], { x: 1 }, true, 3.5, "2026-13-45"];
  const pickEvil = () => evil[Math.floor(rnd() * evil.length)];
  let fuzzBad = 0;
  for (let i = 0; i < 120; i++) {
    const profiles = [mk(1, "A"), mk(2, "B")];
    const byProfile = { [pid(1)]: [cr(1), cr(2)], [pid(2)]: [cr(3)] };
    for (let m = 0; m < 4; m++) {
      const target = rnd();
      if (target < 0.35) {
        const p = profiles[Math.floor(rnd() * 2)];
        p[["name", "avatar", "color", "age", "id"]
          [Math.floor(rnd() * 5)]] = pickEvil();
      } else if (target < 0.65) {
        const p = profiles[Math.floor(rnd() * 2)];
        p.data[["progress", "progressByVar", "favoriteGames",
          "playTime", "playDays", "roundResults"]
          [Math.floor(rnd() * 6)]] = pickEvil();
      } else {
        const list = byProfile[pid(1 + Math.floor(rnd() * 2))];
        if (list.length) {
          const c = list[Math.floor(rnd() * list.length)];
          c[["id", "game", "variation", "at", "data"]
            [Math.floor(rnd() * 5)]] = pickEvil();
        }
      }
    }
    try {
      const fw = loadApp("", seed(profiles, 1, byProfile));
      const st = fw.SAMOVY_MINIHY.profiles.state();
      const all = fw.SAMOVY_MINIHY.phase4.getAllCreations();
      const total = Object.values(all)
        .reduce((n, l) => n + l.length, 0);
      if (!visible(fw, "screen-home") ||
          st.profiles.length < 1 || st.profiles.length > 6 ||
          total > 24 ||
          fw.document.querySelector("script:not([src])") &&
          fw.document.body.innerHTML.includes("alert(1)</script>"))
        fuzzBad++;
    } catch (e) { fuzzBad++; }
  }
  check("K6 fuzz 120× poškozené profily+výtvory: aplikace běží, limity drží",
    fuzzBad === 0, fuzzBad + " špatných");

  /* K7: přístupnost galerie a přehledu (cíle, popisy, fokus). */
  w = loadApp("", seed([mk(1, "Anička"), mk(2, "Péťa")], 1,
    { [pid(1)]: [cr(1), cr(2)], [pid(2)]: [cr(3)] }));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  for (let i = 0; i < 30 && !visible(w, "screen-parent"); i++)
    await sleep(200);
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  const galCard = $$ (w, "#screen-parent .parent-card")
    .findIndex(c => c.querySelector("#gallery-profiles"));
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  w.document.querySelector('[data-parent-page="' + galCard + '"]').click();
  const css = fs.readFileSync(path.join(ROOT, "src", "styles",
    "vytvory-prehled.css"), "utf8");
  const pickerBtns = $$(w, "#gallery-profiles .gallery-profile-btn");
  pickerBtns[1].focus();
  check("K7 galerie přístupnost: fokus, aria-pressed, cíle ≥ 48 px v CSS",
    w.document.activeElement === pickerBtns[1] &&
    pickerBtns.every(b => b.tagName === "BUTTON" &&
      b.getAttribute("aria-pressed") !== null) &&
    /\.gallery-profile-btn\{[^}]*min-height:52px/.test(css) &&
    /\.creation-actions \.btn\{[^}]*min-height:52px/.test(css) &&
    /\.overview-profile summary\{[^}]*min-height:48px/.test(css) &&
    $$(w, "#parent-overview .overview-profile").length === 2);

  /* K8: výkon — rodiče s 6 profily, 24 výtvory a přehledem. */
  const six = [1, 2, 3, 4, 5, 6].map(n => mk(n, "Dítě " + n));
  six.forEach(p => {
    p.data.progress = { tukni: 5, pexeso: 3 };
    p.data.progressByVar = { tukni: {
      "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 2 } };
    p.data.playDays = [{ day: "2026-12-17", sec: 600 }];
  });
  w = loadApp("", seed(six, 1,
    { [pid(1)]: many(400, 12), [pid(2)]: many(500, 12) }));
  const t0 = Date.now();
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  for (let i = 0; i < 30 && !visible(w, "screen-parent"); i++)
    await sleep(200);
  const galCard2 = $$ (w, "#screen-parent .parent-card")
    .findIndex(c => c.querySelector("#gallery-profiles"));
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  w.document.querySelector('[data-parent-page="' + galCard2 + '"]').click();
  const openMs = Date.now() - t0;
  const t1 = Date.now();
  for (let i = 0; i < 6; i++)
    $$(w, "#gallery-profiles .gallery-profile-btn")[i % 6].click();
  const galleryMs = Date.now() - t1;
  const t2 = Date.now();
  const summary = w.SAMOVY_MINIHY.profiles.summaryText();
  const summaryMs = Date.now() - t2;
  check("K8 výkon rodičů (6 profilů, 24 výtvorů, přehled) v rozpočtu",
    openMs < 3000 && galleryMs < 1000 && summaryMs < 200 &&
    summary.includes("Dítě 6"),
    "otevření " + openMs + " ms, galerie 6× " + galleryMs +
    " ms, přehled " + summaryMs + " ms");
}

/* ---------- L: tisk výtvoru a smazání všech dat (0.16.6) ---------- */
async function erasePrintAuditTests(pinSeed) {
  const pid = n => "SYN-MINIHY-PROFILE-00000000-0000-4000-8000-" +
    String(n).padStart(12, "0");
  const data = () => ({ progress: {}, progressByVar: {},
    lastVariation: {}, roundResults: {}, favoriteGames: [],
    recentGames: [], playTime: null, playDays: [] });
  const mk = (n, name) => ({ id: pid(n), name, age: "4-6",
    avatar: "skolni", color: "zelena", data: data() });
  const sticker = { id: "SYN-MINIHY-CREATION-audit-l1",
    game: "nalepky", variation: "ZAHRADA", at: Date.now() - 864e5,
    data: { stickers: [{ e: "<script>", x: 50, y: 50 }] } };
  const seedL = { ...pinSeed,
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-profily": { schema: 1, activeId: pid(1),
      profiles: [mk(1, "A")] },
    "samovy-minihry-vytvory": [sticker] };

  /* L1: bez PINu nejde smazat data ani tisknout (klik na skryté
     rodičovské tlačítko nic neudělá). */
  let w = loadApp("", seedL);
  let prints = 0; w.print = () => { prints++; };
  $(w, "erase-all").click();
  $(w, "erase-all-yes").click();
  check("L1 bez PINu smazání dat neproběhne",
    !!w.localStorage.getItem("samovy-minihry-pin") &&
    !!w.localStorage.getItem("samovy-minihry-profily") &&
    $(w, "erase-all-box").classList.contains("hidden") &&
    prints === 0);

  /* L2: tisk nálepkového výtvoru za PINem — XSS text escapovaný,
     žádný script element v tiskové oblasti. */
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  for (let i = 0; i < 30 && !visible(w, "screen-parent"); i++)
    await sleep(200);
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  const galCard = $$ (w, "#screen-parent .parent-card")
    .findIndex(c => c.querySelector("#gallery-profiles"));
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  w.document.querySelector('[data-parent-page="' + galCard + '"]').click();
  const prn = $$(w, "[data-creation-print]")[0];
  if (prn) prn.click();
  check("L2 tisk výtvoru za PINem: XSS escapované, jedna stránka",
    prints === 1 && !!prn &&
    $$(w, "#print-area .print-page").length === 1 &&
    $$(w, "#print-area script").length === 0 &&
    $(w, "print-area").innerHTML.includes("&lt;script&gt;"));

  /* L3: smazání s poškozenými daty ve všech klíčích — aplikace
     naběhne a smazání nechá jen jazyk. */
  const broken = { ...pinSeed };
  ["profily", "vytvory", "vytvory-profily", "nastaveni", "pokrok",
   "hry", "cas", "oblibene", "parovani", "family-id"].forEach(k => {
    broken["samovy-minihry-" + k] = "{poškozené";
  });
  broken["samovy-minihry-lang"] = JSON.stringify("sk");
  w = loadApp("", broken);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  for (let i = 0; i < 30 && !visible(w, "screen-parent"); i++)
    await sleep(200);
  const galCard3 = $$ (w, "#screen-parent .parent-card")
    .findIndex(c => c.querySelector("#gallery-profiles"));
  if (!$(w, "pmb").classList.contains("hidden")) $(w, "pmb").click();
  w.document.querySelector('[data-parent-page="' + galCard3 + '"]').click();
  $(w, "erase-all").click();
  $(w, "erase-all-yes").click();
  const keys = [];
  for (let i = 0; i < w.localStorage.length; i++)
    keys.push(w.localStorage.key(i));
  check("L3 smazání poškozených dat: zůstane jen jazyk (+ čerstvá přezdívka tabulky), Domů běží",
    keys.every(k => k === "samovy-minihry-lang" || k === "samovy-minihry-tabulka") &&
    visible(w, "screen-home") &&
    $$(w, ".game-card, .profile-card").length > 0,
    keys.join(","));

  /* L4: po smazání jde znovu nastavit PIN a rodiče fungují. */
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  for (const d of "4321")
    $$(w, "#keypad .key").find(k => k.textContent === d).click();
  await sleep(300);
  for (const d of "4321")
    $$(w, "#keypad .key").find(k => k.textContent === d).click();
  await sleep(300);
  check("L4 po smazání nový PIN a rodiče se otevřou",
    !!w.localStorage.getItem("samovy-minihry-pin") &&
    visible(w, "screen-parent"));
}

/* ---------- M: zámek přepnutí profilu (0.16.7) ---------- */
async function profileLockAuditTests(pinSeed) {
  const pid = n => "SYN-MINIHY-PROFILE-00000000-0000-4000-8000-" +
    String(n).padStart(12, "0");
  const data = () => ({ progress: {}, progressByVar: {},
    lastVariation: {}, roundResults: {}, favoriteGames: [],
    recentGames: [], playTime: null, playDays: [] });
  const mk = (n, name) => ({ id: pid(n), name, age: "4-6",
    avatar: "skolni", color: "zelena", data: data() });
  const seedM = lock => ({ ...pinSeed,
    "samovy-minihry-nastaveni": { profileLock: lock },
    "samovy-minihry-profily": { schema: 1, activeId: pid(1),
      profiles: [mk(1, "A"), mk(2, "B")] } });

  /* M1: tři špatné PINy při přepnutí = pauza jako u rodičů. */
  let w = loadApp("", seedM(true));
  $$(w, ".profile-card")[1].click();
  await enterPin(w, "9999");
  await enterPin(w, "9999");
  await enterPin(w, "9999");
  check("M1 zámek: 3 špatné PINy = pauza, profil beze změny",
    visible(w, "screen-pin") &&
    w.SAMOVY_MINIHY.profiles.active().name === "A" &&
    $$(w, "#keypad .key").some(k => k.disabled));

  /* M2: po správném PINu přepnutí neotevře rodiče ani relaci:
     rodiče dál chtějí PIN. */
  w = loadApp("", seedM(true));
  $$(w, ".profile-card")[1].click();
  await enterPin(w, "1234");
  const switched = w.SAMOVY_MINIHY.profiles.active().name === "B";
  $(w, "parent-btn").click();
  check("M2 zámek: přepnutí neotevře rodičovskou relaci",
    switched && visible(w, "screen-parent") &&
    !!w.document.querySelector(".pmi-locked"));

  /* M3: zámek bez PINu v zařízení neblokuje (není co ověřit),
     přepnutí funguje a rodiče nabídnou nastavení PINu. */
  const noPin = seedM(true); delete noPin["samovy-minihry-pin"];
  w = loadApp("", noPin);
  $$(w, ".profile-card")[1].click();
  check("M3 zámek bez PINu přepnutí neblokuje",
    visible(w, "screen-home") &&
    w.SAMOVY_MINIHY.profiles.active().name === "B");
}

/* ---------- N: výkon a přístupnost (0.16.8) ---------- */
async function perfAccessAuditTests(pinSeed) {
  const dist = path.join(ROOT, "dist");
  const indexBytes = fs.statSync(path.join(dist, "index.html")).size;
  check("N1 index po minifikaci ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče) (rozpočet 0.19.3)",
    indexBytes <= 720 * 1024, indexBytes + " B");
  check("N2 dist bez celých řádků komentářů, zdroj komentáře má",
    !HTML.includes("\n/*") &&
    fs.readFileSync(path.join(ROOT, "src/js/core/verze.js"), "utf8")
      .includes("/*"));
  const w = loadApp("?hra=stin&variace=TVARY");
  check("N3 stín TVARY běží a silueta oválu je v dist",
    visible(w, "screen-game") &&
    fs.existsSync(path.join(dist, "assets/pol-stin-2b2d.webp")));
  const shadowFiles = fs.readdirSync(path.join(dist, "assets"))
    .filter(f => f.startsWith("pol-stin-"));
  check("N4 siluet v dist aspoň 70", shadowFiles.length >= 70,
    shadowFiles.length + " souborů");
  check("N5 forced-colors + skip link styly v buildu",
    HTML.includes("@media (forced-colors:active)") &&
    HTML.includes(".skip-link:focus") &&
    HTML.includes("outline:3px solid Highlight"));
  let bad = [];
  const auditNames = (win, sel) => {
    $$(win, sel).forEach(b => {
      const label = b.getAttribute("aria-label");
      if (!label) return;
      const nameEl = b.querySelector(
        ".gc-name,.profile-name,.age-main") ||
        b.querySelectorAll("span")[1];
      const visibleText = (nameEl ? nameEl.textContent : b.textContent)
        .replace(/\s+/g, " ").trim();
      if (visibleText && !label.startsWith(visibleText.split(" ")[0]))
        bad.push(sel + ": " + label + " / " + visibleText);
    });
  };
  let w2 = loadApp("");
  auditNames(w2, ".game-card, .profile-card, .age-btn");
  w2 = loadApp("?hra=pexeso");
  auditNames(w2, ".var-card");
  w2 = loadApp("", pinSeed);
  $(w2, "parent-btn").click();
  await enterPin(w2, "1234");
  auditNames(w2, "#parent-games .toggle, [data-setting]");
  check("N6 label-in-name: názvy začínají viditelným textem (vzorek)",
    bad.length === 0, bad.slice(0, 3).join(" | "));
  check("N7 mezery cílů: karty 16, témata 14, klávesnice 14",
    HTML.includes("gap:16px;margin-top:18px") &&
    HTML.includes(".var-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}") &&
    HTML.includes("gap:14px;max-width:340px"));
}

/* ---------- O: nové variace 0.16.9 ---------- */
async function newVariationsAuditTests(pinSeed) {
  const w = loadApp("");
  const cat = w.SAMOVY_MINIHY.catalog;
  const twelve = cat.filter(g => g.variations.length === 12)
    .map(g => g.id).sort();
  check("O1 39 kategorií, celkem 582 variací",
    JSON.stringify(twelve) ===
      JSON.stringify(["bubliny", "codela", "hodiny",
        "kamtopatri", "mozaika", "mujden", "nalepky",
        "nastroj", "obchudek", "omalovanky", "opak",
        "patri", "pocasi", "pribeh",
        "puzzle", "rozdil", "rytmus", "schoval", "sifry", "slova",
        "slysim", "tecky", "tvarovy",
        "xylofon", "zviratka"]) &&
    cat.reduce((n, g) => n + g.variations.length, 0) === 582);
  const newIds = ["SYN-MINIHY-GAME-BLUDISTE-JARO",
    "SYN-MINIHY-GAME-BLUDISTE-MORE", "SYN-MINIHY-GAME-BUBLINY-ZELENINA",
    "SYN-MINIHY-GAME-BUBLINY-POCASI", "SYN-MINIHY-GAME-HODINY-CTVRT",
    "SYN-MINIHY-GAME-HODINY-TRI-CTVRT",
    "SYN-MINIHY-GAME-RYTMUS-DRIVKA-TAMBURINA",
    "SYN-MINIHY-GAME-RYTMUS-MARACAS-DJEMBE"];
  const allIds = cat.flatMap(g => g.variations.map(v => v.catalogId));
  check("O2 nová stabilní ID existují a jsou jedinečná",
    newIds.every(id => allIds.includes(id)) &&
    new Set(allIds).size === allIds.length);
  /* Nová témata jdou spustit adresou a pokrok se ukládá pod ID. */
  for (const [game, varId] of [["bludiste", "JARO"], ["bubliny", "ZELENINA"],
      ["hodiny", "CTVRT"], ["rytmus", "MARACAS-DJEMBE"]]) {
    const gw = loadApp("?hra=" + game + "&variace=" + varId);
    check("O3 nové téma běží: " + game + "/" + varId,
      visible(gw, "screen-game") &&
      $(gw, "task-text").textContent.length > 0);
  }
  /* Hodiny: čtvrt jen :15, tři čtvrtě jen :45 (i rušivé odpovědi). */
  const hw = loadApp("?hra=hodiny&variace=CTVRT&vek=6-9");
  const labels = $$(hw, ".choice").map(b => b.textContent);
  check("O4 hodiny Čtvrt: všechny odpovědi :15",
    labels.length > 0 && labels.every(x => x.endsWith(":15")), labels.join(","));
  const hw2 = loadApp("?hra=hodiny&variace=TRI-CTVRT&vek=6-9");
  const labels2 = $$(hw2, ".choice").map(b => b.textContent);
  check("O5 hodiny Tři čtvrtě: všechny odpovědi :45",
    labels2.length > 0 && labels2.every(x => x.endsWith(":45")), labels2.join(","));
  /* Control přepínač nové variace vypnutý = téma nedostupné. */
  const cw = loadApp("", { ...pinSeed,
    "samovy-minihry-control-nahled": { variations:
      { "SYN-MINIHY-GAME-BUBLINY-ZELENINA": false } } });
  cw.document.querySelector(
    '.game-card[data-catalog="SYN-MINIHY-GAME-BUBLINY"]').click();
  check("O6 vypnuté nové téma v Controlu se nenabízí, ostatní ano",
    !$$(cw, ".var-card[data-variation]").some(b =>
      b.dataset.variation === "SYN-MINIHY-GAME-BUBLINY-ZELENINA") &&
    $$(cw, ".var-card[data-variation]").length === 11);
}

/* ---------- P: export/import profilu + přístupnost (0.16.10) ---------- */
async function profileExportAuditTests(pinSeed) {
  const pid = n => "SYN-MINIHY-PROFILE-00000000-0000-4000-8000-" +
    String(n).padStart(12, "0");
  const data = access => ({ progress: { tukni: 2 }, progressByVar: {},
    lastVariation: {}, roundResults: {}, favoriteGames: ["tukni"],
    recentGames: [], playTime: null, playDays: [],
    access: access || { calm: true, bigText: true,
      reduceMotion: false, fewerObjects: true } });
  const mk = (n, name, access) => ({ id: pid(n), name, age: "4-6",
    avatar: "skolni", color: "zelena", data: data(access) });
  const seed = { ...pinSeed,
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-profily": { schema: 1, activeId: pid(1),
      profiles: [mk(1, "A"), mk(2, "B",
        { calm: true, bigText: false, reduceMotion: true,
          fewerObjects: false })] } };
  let w = loadApp("", seed);
  check("P1 přístupnost aktivního profilu použitá při startu",
    w.SAMOVY_MINIHY.getSettings().bigText === true &&
    w.SAMOVY_MINIHY.getSettings().fewerObjects === true);
  $$(w, ".profile-card")[1].click();
  check("P2 přepnutí profilu přepne přístupnost sourozence",
    w.SAMOVY_MINIHY.getSettings().bigText === false &&
    w.SAMOVY_MINIHY.getSettings().reduceMotion === true);
  /* Export bez PINu nejde (tlačítka jsou v rodičích, hook vyžaduje relaci). */
  w = loadApp("", seed);
  const prof = w.SAMOVY_MINIHY.profiles.state().profiles[0];
  const exp = w.SAMOVY_MINIHY.profiles.exportOne(prof);
  check("P3 export obsahuje přístupnost profilu, ne sourozence",
    exp.profile.data.access.bigText === true &&
    !JSON.stringify(exp).includes('"name":"B"'));
  check("P4 import bez rodičovské relace odmítnutý",
    w.SAMOVY_MINIHY.profiles.applyImport(
      w.SAMOVY_MINIHY.profiles.validateExport(exp)) === false &&
    w.SAMOVY_MINIHY.profiles.state().profiles.length === 2);
  /* Fuzz validace: mutace exportu nesmí projít ani shodit. */
  let fuzzBad = 0;
  const mutations = [
    e => { e.profile.data.access.bigText = "ano"; },
    e => { e.profile.data.access.extra = true; },
    e => { e.profile.id = "x"; },
    e => { e.creations = [{ id: "x" }]; },
    e => { e.profile.data.progress.tukni = -1; },
    e => { delete e.profile; },
    e => { e.pin = "1234"; }
  ];
  mutations.forEach(mut => {
    const copy = JSON.parse(JSON.stringify(exp));
    mut(copy);
    if (w.SAMOVY_MINIHY.profiles.validateExport(copy) !== null)
      fuzzBad++;
  });
  check("P5 fuzz exportu profilu: 7 mutací odmítnuto", fuzzBad === 0);
  /* Starší záloha bez access: profily dostanou kopii ze zálohy. */
  w = loadApp("", pinSeed);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  const backup = w.SAMOVY_MINIHY.backup.make();
  backup.data.settings.bigText = true;
  backup.data.profiles.profiles.forEach(p => delete p.data.access);
  const clean = w.SAMOVY_MINIHY.backup.validate(
    JSON.parse(JSON.stringify(backup)));
  check("P6 starší záloha bez access projde validací", !!clean);
  check("P7 obnova starší zálohy doplní přístupnost ze zálohy",
    w.SAMOVY_MINIHY.backup.apply(clean) === true &&
    w.SAMOVY_MINIHY.profiles.active().data.access.bigText === true &&
    w.SAMOVY_MINIHY.getSettings().bigText === true);
}

/* ---------- Q: nová témata 0.16.11 ---------- */
async function newTopics1611Tests() {
  const w = loadApp("");
  const games = w.SAMOVY_MINIHY.games;
  const byId = {};
  games.forEach(g => { byId[g.id] = g; });
  check("Q1 39 kategorií, celkem 582 variací",
    games.filter(g => g.variations.length === 12).length === 25 &&
    games.reduce((n, g) => n + g.variations.length, 0) === 582);
  check("Q2 stabilní ID nových témat",
    ["vzory", "pocitej", "tecky", "mozaika"].every(id =>
      byId[id].variations.slice(-2).every(v =>
        w.SAMOVY_MINIHY.variationCatalogId(id, v.id)
          .startsWith("SYN-MINIHY-GAME-"))));
  const tecky = w.SAMOVY_MINIHY.phase7.teckyShapes;
  check("Q3 tvary Raketa/Jablko mají body v ploše 100x80",
    ["RAKETA", "JABLKO"].every(id => tecky[id] &&
      tecky[id].points.length >= 9 &&
      tecky[id].points.every(p =>
        p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 80)));
  const mosaic = w.SAMOVY_MINIHY.phase4;
  check("Q4 mozaika Loďka/Raketa startuje přes URL",
    loadApp("?hra=mozaika&variace=RAKETA")
      .document.body.dataset.screen === "game");
}

/* ---------- R: nová témata 0.16.12 ---------- */
async function newTopics1612Tests() {
  const w = loadApp("");
  const games = w.SAMOVY_MINIHY.games;
  const byId = {};
  games.forEach(g => { byId[g.id] = g; });
  check("R1 Ťukni/Pexeso/Třídění/Stín po 22 tématech (12+balík)",
    ["tukni", "pexeso", "trideni", "stin"].every(id =>
      byId[id].variations.length === 22));
  const shadow = w.SAMOVY_MINIHY.phase3.shadow;
  check("R2 siluety nových témat stínu existují v dist",
    ["ZELENINA", "SPORT"].every(id => shadow[id].every(item => {
      const code = [...item[0]].map(ch =>
        ch.codePointAt(0).toString(16)).filter(c => c !== "fe0f")
        .join("-");
      return fs.existsSync(path.join(ROOT, "dist", "assets",
        "pol-stin-" + code + ".webp"));
    })));
  check("R3 nová témata startují přes URL",
    ["?hra=tukni&variace=ZELENINA", "?hra=pexeso&variace=SPORT",
     "?hra=trideni&variace=SKOLA-HRISTE", "?hra=stin&variace=ZELENINA"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- S: nová témata 0.16.13 ---------- */
async function newTopics1613Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("S1 Patri/Schoval/Rozdil 12, Nepatri 22 témat (balík)",
    ["patri", "schoval", "rozdil"].every(id =>
      byId[id].variations.length === 12) &&
    byId.nepatri.variations.length === 22);
  check("S2 nová témata startují přes URL",
    ["?hra=patri&variace=ZELENINA", "?hra=nepatri&variace=ZELENINA",
     "?hra=schoval&variace=PODZIM", "?hra=rozdil&variace=MORE"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
  const pairs = w.SAMOVY_MINIHY.phase3.pairs;
  check("S3 dvojice nových témat bez duplicitních odpovědí",
    ["ZELENINA", "SPORT"].every(id => {
      const bs = pairs[id].map(p => p.b[0]);
      return new Set(bs).size === bs.length;
    }));
}

/* ---------- T: spojování řádků minifikace 0.16.14 ---------- */
function minify1614Tests() {
  const bytes = fs.statSync(path.join(ROOT, "dist", "index.html")).size;
  check("T1 index po spojování řádků ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče)",
    bytes <= 720 * 1024, bytes + " B");
  const w = loadApp("?hra=patri&variace=SPORT");
  check("T2 aplikace po minifikaci startuje a hra běží",
    w.document.body.dataset.screen === "game" &&
    w.document.querySelectorAll(".choice").length >= 2);
}

/* ---------- U: nová témata 0.16.15 ---------- */
function newTopics1615Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("U1 Velký a malý 22, Najdi opak 12 témat (balík)",
    byId.velkymaly.variations.length === 22 &&
    byId.opak.variations.length === 12);
  check("U2 nová témata startují přes URL",
    ["?hra=velkymaly&variace=ZELENINA", "?hra=opak&variace=VYSOKY-NIZKY"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- V: nová témata 0.16.16 ---------- */
function newTopics1616Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("V1 Tvarový kouzelník a Co právě dělá po 12 tématech",
    ["tvarovy", "codela"].every(id =>
      byId[id].variations.length === 12));
  check("V2 nová témata startují přes URL",
    ["?hra=tvarovy&variace=JABLKO", "?hra=codela&variace=LETO"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- W: nová témata 0.16.17 ---------- */
function newTopics1617Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("W1 Nálepky a Puzzle po 12 tématech",
    ["nalepky", "puzzle"].every(id =>
      byId[id].variations.length === 12));
  check("W2 nová témata startují přes URL",
    ["?hra=nalepky&variace=KUCHYN", "?hra=puzzle&variace=SAMUV-DEN"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- X: nová témata 0.16.18 ---------- */
function newTopics1618Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("X1 Xylofon a Nástroj po 12 tématech",
    ["xylofon", "nastroj"].every(id =>
      byId[id].variations.length === 12));
  check("X2 nová témata startují přes URL",
    ["?hra=xylofon&variace=MORE", "?hra=nastroj&variace=MALY-KONCERT"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- Y: nová témata 0.16.19 ---------- */
function newTopics1619Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("Y1 Slyším 12, Kreslení 22 témat (balík)",
    byId.slysim.variations.length === 12 &&
    byId.kresleni.variations.length === 22);
  check("Y2 nová témata startují přes URL",
    ["?hra=slysim&variace=FARMA", "?hra=kresleni&variace=PODZIM"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- Z: nová témata 0.16.20 ---------- */
function newTopics1620Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("Z1 Písmena 22, Slova 12 témat (balík)",
    byId.pismena.variations.length === 22 &&
    byId.slova.variations.length === 12);
  check("Z2 nová témata startují přes URL",
    ["?hra=pismena&variace=SPORT", "?hra=slova&variace=ZELENINA"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AA: JS minifikace 0.16.21 ---------- */
function minify1621Tests() {
  const bytes = fs.statSync(path.join(ROOT, "dist", "index.html")).size;
  check("AA1 index po JS minifikaci ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče)",
    bytes <= 720 * 1024, bytes + " B");
  const w = loadApp("?hra=slova&variace=SPORT");
  check("AA2 hra po minifikaci běží",
    w.document.body.dataset.screen === "game");
}

/* ---------- AB: nová témata 0.16.22 ---------- */
function newTopics1622Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("AB1 Šifry a Obchůdek po 12 tématech",
    ["sifry", "obchudek"].every(id =>
      byId[id].variations.length === 12));
  check("AB2 nová témata startují přes URL",
    ["?hra=sifry&variace=SPORT-PISMENA", "?hra=obchudek&variace=ZVIRATA"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AC: nová témata 0.16.23 ---------- */
function newTopics1623Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("AC1 Příběh a Omalovánky po 12 tématech",
    ["pribeh", "omalovanky"].every(id =>
      byId[id].variations.length === 12));
  check("AC2 nová témata startují přes URL",
    ["?hra=pribeh&variace=SPORT", "?hra=omalovanky&variace=JABLKO"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AD: JS minifikace 0.16.24 ---------- */
function minify1624Tests() {
  const bytes = fs.statSync(path.join(ROOT, "dist", "index.html")).size;
  check("AD1 index ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče)", bytes <= 720 * 1024, bytes + " B");
  const w = loadApp("?hra=omalovanky&variace=JABLKO");
  check("AD2 hra po minifikaci běží",
    w.document.body.dataset.screen === "game");
}

/* ---------- AE: JS minifikace 0.16.25 ---------- */
function minify1625Tests() {
  const bytes = fs.statSync(path.join(ROOT, "dist", "index.html")).size;
  check("AE1 index ≤ 720 KiB (rozpočet 0.19.8 kontrakt Účtu rodiče)", bytes <= 720 * 1024, bytes + " B");
  const w = loadApp("?hra=obchudek&variace=ZVIRATA");
  check("AE2 hra po minifikaci běží",
    w.document.body.dataset.screen === "game");
}

/* ---------- AF: nová témata 0.16.26 ---------- */
function newTopics1626Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("AF1 Počasí a Zvířátka po 12 tématech",
    ["pocasi", "zviratka"].every(id =>
      byId[id].variations.length === 12));
  check("AF2 nová témata startují přes URL",
    ["?hra=pocasi&variace=MORE", "?hra=zviratka&variace=POLARNI"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AG: nová témata 0.16.27 ---------- */
function newTopics1627Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("AG1 Můj den po 12 tématech",
    byId.mujden.variations.length === 12);
  check("AG2 nová témata startují přes URL",
    ["?hra=mujden&variace=SKOLA", "?hra=mujden&variace=SPORT"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AH: nová témata 0.16.28 ---------- */
function newTopics1628Tests() {
  const w = loadApp("");
  const byId = {};
  w.SAMOVY_MINIHY.games.forEach(g => { byId[g.id] = g; });
  check("AH1 Kam to patří 12, celkem 39 kategorií / 582 variací",
    byId.kamtopatri.variations.length === 12 &&
    w.SAMOVY_MINIHY.games.length === 39 &&
    w.SAMOVY_MINIHY.games.reduce((n, g) =>
      n + g.variations.length, 0) === 582);
  check("AH2 nová témata startují přes URL",
    ["?hra=kamtopatri&variace=SKLEP", "?hra=kamtopatri&variace=AUTO"]
      .every(url => loadApp(url).document.body.dataset.screen ===
        "game"));
}

/* ---------- AI: finální ověření 0.16.29 ---------- */
function final1629Tests() {
  const fs = require("fs"), path = require("path"),
    crypto = require("crypto");
  const cleaned = {
      "pol-1f331.webp": "c1db4a96bd8482bd204b96b07ef57ddeaa636a87c30db252a3c13506d2e7c282",
      "pol-1f339.webp": "bfad92304c98e4811df4ec8c377d6d27865ae415e1ec878bf8fef0b901ed8953",
      "pol-1f33e.webp": "d2ca2553eddcfd07bc2f2208255d56a747f847639cbf822b42e1a047af5764e5",
      "pol-1f35d.webp": "4976ad9d573dc7b762efa4875b2fe56543b1933432fd859d0ec3d6fbe671614e",
      "pol-1f36f.webp": "5fe91f2df9401e1080ae473f39f7050bfd9ca71eaa174708ed9c4a969a458edd",
      "pol-1f372.webp": "3a9719def6fb92fc00f2877b3d0a8ed95b364cb54794bc778b6d136078a45e98",
      "pol-1f375.webp": "8e47e276176479c31c3103f7b139f4f117ee4d23a02938a1ada8fe73634692ec",
      "pol-1f3a3.webp": "1198db693fa0617a18f3a89a9997720fd9ddf603352ce4d95d5c9f979c4b74f8",
      "pol-1f437.webp": "d0a22ce4c42e299ada007291187dc1f80b57b9d622040a635b924a6663a56452",
      "pol-1f4e6.webp": "b4feef407e851e8c2c8a9281a2bf9150bf776f86e5b21e9dfb1c3ca6393de5ce",
      "pol-1f528.webp": "510d1140035fff563a53a7d6d03a3f1c89c7e62442c8b6f72842dd97a32e7f46",
      "pol-1f590.webp": "4dd41643946217f56b6faf66b12e178b23fa3d06f64e683fd77c979635b7edf3",
      "pol-1f6cb.webp": "1a7a6343f8515cb3cf3ac648e4679b59f8a3dbb1f60135ab590fff37164cef30",
      "pol-1f96a.webp": "5bd91554b30e03fcb27ea7c8077398304084f22146af9399e8d11e39d8c16e3d",
      "pol-stin-1f437.webp": "95694d966fbd35f60f5b1d421fb515e9f8942332cd292f05b3717bd29ec26ca9",
      "pol-stin-1f941.webp": "81120dd9e343cfdac79f4f02aedca50ecd9ec04b1a9400a9ddb0f8bd56b577b4"
    };
  check("AI1 obrázky bez horních sliverů (otisky 16 souborů)",
    Object.entries(cleaned).every(([name, hash]) =>
      crypto.createHash("sha256").update(fs.readFileSync(
        path.join(__dirname, "..", "assets", name))).digest("hex") === hash));
  const readme = fs.readFileSync(
    path.join(__dirname, "..", "README.md"), "utf8");
  check("AI2 README aktuální (582 variací, sekce do 0.19.3)",
    readme.includes("582 pojmenovaných variací") &&
    readme.includes("## 0.19.3 (lokální)") &&
    !readme.includes("400 pojmenovaných variací"));
}

/* ---------- AJ: balík 150 her 0.17.0 ---------- */
function balikTests() {
  console.log("AJ balík 150 her 0.17.0:");
  const w = loadApp("");
  const hook = w.SAMOVY_MINIHY;
  const balik = [];
  hook.games.forEach(g => hook.variations[g.id].forEach(v => {
    if (v.id.startsWith("BALIK-")) balik.push([g.id, v.id]);
  }));
  check("AJ1 přesně 150 variací balíku ve 14 kategoriích",
    balik.length === 150 &&
    new Set(balik.map(b => b[0])).size === 14,
    balik.length + " variací");
  check("AJ2 3 nové kategorie po 10 tématech balíku",
    ["pocitani", "poradi", "pravda"].every(id =>
      hook.variations[id].length === 10 &&
      hook.variations[id].every(v => v.id.startsWith("BALIK-"))));
  check("AJ3 nové obrázky balíku v dist (8 položek + 3 karty)",
    ["pol-1f695.webp", "pol-1fab8.webp", "pol-2604.webp",
     "pol-23f0.webp", "pol-1f52d.webp", "pol-1f6f0.webp",
     "pol-1f9d1-200d-1f680.webp", "pol-1fa90.webp",
     "hra-pocitani.webp", "hra-poradi.webp", "hra-pravda.webp"]
      .every(f => fs.existsSync(path.join(ROOT, "dist", "assets", f))));
}
