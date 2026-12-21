/* Samovy minihry 0.12.0 — testovací etapa A2/D (proti dist/):
   záloha/obnova (P0), PIN/rodiče, vypínání her. Adversarial, jsdom.
   Spuštění: node tests/etapa-zaloha-pin.js
   Jen čte dist/index.html; nic v aplikaci nemění. Výsledek PASS/FAIL/INFO,
   exit 1 při FAIL (nalezené chyby pro integrační krok), 2 při pádu harnessu.
   INFO = poctivě zdokumentovaná hranice klientské ochrany (konzole /
   vlastník zařízení), ne chyba UI brány pro dítě. */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { JSDOM, VirtualConsole } = require("jsdom");

const HTML = fs.readFileSync(path.join(__dirname, "..", "dist", "index.html"), "utf8");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const windows = [];

function record(id, name, status, evidence) {
  results.push({ id, name, status, evidence: String(evidence || "") });
  console.log(status.padEnd(4) + " " + id + " " + name +
    (evidence ? " — " + evidence : ""));
}
function check(id, name, cond, evidence) {
  record(id, name, cond ? "PASS" : "FAIL", evidence);
  return !!cond;
}
function info(id, name, evidence) { record(id, name, "INFO", evidence); }

function loadApp(search, seed) {
  const dom = new JSDOM(HTML, {
    url: "https://example.test/index.html" + (search || ""),
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(window) {
      window.setTimeout = fn => { fn(); return 1; };
      window.clearTimeout = () => {};
      window.scrollTo = () => {};
      /* jsdom nemá crypto.subtle; prohlížeč na https ano. Bez něj by
         PIN (PBKDF2) běžel pomalou záložní cestou — ta se testuje
         zvlášť v 0.12.0 sekci run-tests.js. */
      Object.defineProperty(window, "crypto",
        { value: require("crypto").webcrypto, configurable: true });
      if (seed) for (const [k, v] of Object.entries(seed))
        window.localStorage.setItem(k,
          typeof v === "string" ? v : JSON.stringify(v));
    }
  });
  windows.push(dom.window);
  return dom.window;
}
const $ = (w, id) => w.document.getElementById(id);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (w, id) => !$(w, id).classList.contains("hidden");
async function waitFor(fn, ms) {
  const end = Date.now() + (ms || 2000);
  while (Date.now() < end) { if (fn()) return true; await sleep(10); }
  return fn();
}
/* Snímek celého localStorage, klíče seřazené — porovnání bajt po bajtu. */
function snap(w) {
  const o = {};
  for (let i = 0; i < w.localStorage.length; i++) {
    const k = w.localStorage.key(i);
    o[k] = w.localStorage.getItem(k);
  }
  return JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
}
function lsObj(w, key) {
  const v = w.localStorage.getItem(key);
  return v === null ? null : JSON.parse(v);
}
async function enterPin(w, pin) {
  const locked = w.document.querySelector(".pmi-locked");
  const openedGate = !!(locked && w.document.getElementById("screen-pin").classList.contains("hidden"));
  if (openedGate) locked.click();
  for (const d of pin) {
    const key = $$(w, "#keypad .key").find(k => k.textContent === d);
    if (key) key.click();
  }
  for (let i = 0; i < 40; i++) {
    await sleep(50);
    const par = w.document.getElementById("screen-parent");
    const msg = w.document.getElementById("pin-msg");
    const live = w.document.getElementById("pin-live");
    if (par && !par.classList.contains("hidden")) {
      const pmb = w.document.getElementById("pmb");
      if (openedGate && pmb && !pmb.classList.contains("hidden")) pmb.click();
      return;
    }
    if (msg && msg.textContent.length > 0) return;
    if (live && /0/.test(live.textContent) &&
        w.document.getElementById("pin-title").textContent !== "Zadej PIN")
      return;
  }
}
async function openParent(w, pin) {
  $(w, "parent-btn").click();
  await enterPin(w, pin);
  return visible(w, "screen-parent");
}
async function importFile(w, text, name) {
  const input = $(w, "backup-file");
  $(w, "parent-note").textContent = "";
  const file = new w.File([text], name || "zaloha.json",
    { type: "application/json" });
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  await waitFor(() => visible(w, "backup-import-box") ||
    $(w, "parent-note").textContent.length > 0, 3000);
  await sleep(10);
}
function captureExport(w) {
  const box = { blob: null, name: null };
  w.URL.createObjectURL = b => { box.blob = b; return "blob:test"; };
  w.URL.revokeObjectURL = () => {};
  const origClick = w.HTMLAnchorElement.prototype.click;
  w.HTMLAnchorElement.prototype.click = function () { box.name = this.download; };
  box.restore = () => { w.HTMLAnchorElement.prototype.click = origClick; };
  return box;
}
function solveChoices(w) {
  for (let guard = 0; guard < 200 && !visible(w, "screen-done"); guard++) {
    const cs = $$(w, "#game-body .choice");
    if (!cs.length) break;
    cs.forEach(c => c.click());
  }
  return visible(w, "screen-done");
}
const clone = o => JSON.parse(JSON.stringify(o));

/* PIN fixture: stejný algoritmus jako aplikace (SHA-256 sůl:PIN). */
const PIN = "7391";
const PIN_SALT = "00112233445566778899aabbccddeeff";
const PIN_HASH = crypto.createHash("sha256")
  .update(PIN_SALT + ":" + PIN).digest("hex");
const PIN_REC = { salt: PIN_SALT, hash: PIN_HASH };
const FAM = "SYN-MINIHY-FAMILY-11111111-2222-4333-8444-555555555555";
const DEV = "SYN-MINIHY-DEVICE-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";

(async function main() {
  /* ================= PIN: první nastavení ================= */
  let w = loadApp("");
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  const setupTitle = $(w, "pin-title").textContent;
  /* backspace + tečky */
  await enterPin(w, "73");
  const dots2 = $$(w, "#pin-dots .pin-dot.full").length;
  $$(w, "#keypad .key").find(k => k.textContent === "⌫").click();
  const dots1 = $$(w, "#pin-dots .pin-dot.full").length;
  $(w, "pin-back").click();
  $(w, "parent-btn").click();
  await enterPin(w, PIN);
  const confirmTitle = $(w, "pin-title").textContent;
  await enterPin(w, PIN);
  const pinRec = lsObj(w, "samovy-minihry-pin");
  const allLs = snap(w);
  check("A2-P01", "PIN první nastavení + potvrzení + vstup do rodičů",
    setupTitle.includes("Nastav PIN") && dots2 === 2 && dots1 === 1 &&
    confirmTitle.includes("ještě jednou") && visible(w, "screen-parent") &&
    pinRec && /^[0-9a-f]{32}$/.test(pinRec.salt) &&
    /^[0-9a-f]{64}$/.test(pinRec.hash) &&
    !allLs.includes('"' + PIN + '"') &&
    !allLs.includes(Buffer.from(PIN).toString("base64")) &&
    !allLs.includes(Buffer.from(PIN).toString("hex")),
    "sůl 32 hex, hash 64 hex, PIN čitelně/base64/hex nikde v localStorage");

  /* nesouhlas potvrzení + opuštění nastavení */
  w = loadApp("");
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  await enterPin(w, "1111");
  await enterPin(w, "2222");
  const mismatch = $(w, "pin-msg").textContent;
  const noPinAfterMismatch = w.localStorage.getItem("samovy-minihry-pin") === null;
  await enterPin(w, "3333"); /* znovu setup */
  $(w, "pin-back").click();   /* opuštění v confirm */
  const noPinAfterAbandon = w.localStorage.getItem("samovy-minihry-pin") === null;
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  const setupAgain = $(w, "pin-title").textContent.includes("Nastav PIN");
  await enterPin(w, "3333"); await enterPin(w, "3333");
  check("A2-P02", "PIN nesouhlas potvrzení a opuštění nastavení nic neuloží",
    mismatch.includes("neshodují") && noPinAfterMismatch &&
    noPinAfterAbandon && setupAgain && visible(w, "screen-parent"),
    "hláška „" + mismatch + "“, PIN uložen až po shodném potvrzení");

  /* ================= Záloha: export ================= */
  /* prázdný profil */
  w = loadApp("");
  const empty = w.SAMOVY_MINIHY.backup.make();
  check("A2-Z01", "export prázdného profilu",
    empty.format === "samovy-minihry-zaloha" && empty.formatVersion === 1 &&
    empty.app === "samovy-minihry" && empty.appVersion === "0.19.8" &&
    !isNaN(Date.parse(empty.exportedAt)) &&
    empty.data.lang === "cs" && empty.data.age === "4-6" &&
    Object.keys(empty.data.enabledGames).length === 39 &&
    Object.values(empty.data.enabledGames).every(v => v === true) &&
    Object.values(empty.data.progress).every(v => v === 0) &&
    empty.data.settings.saveCreations === false &&
    !("creations" in empty.data) &&
    empty.data.familyId === null && empty.data.deviceId === null &&
    !!w.SAMOVY_MINIHY.backup.parseText(JSON.stringify(empty)),
    "36 her zapnutých, pokrok 0, výchozí nastavení, vlastní export jde importovat");

  /* bohatý profil */
  const varTukni = w.SAMOVY_MINIHY.variations.tukni[0].id;
  const kresleniVarIds = w.SAMOVY_MINIHY.variations.kresleni.map(v => v.id);
  const varOtherGame = w.SAMOVY_MINIHY.variations.tukni
    .map(v => v.id).find(id => !kresleniVarIds.includes(id));
  const varCat = w.SAMOVY_MINIHY.variationCatalogId("tukni", varTukni);
  const creation = {
    id: "SYN-MINIHY-CREATION-a2-test-1", game: "kresleni",
    variation: w.SAMOVY_MINIHY.variations.kresleni[0].id,
    at: 1765000000000,
    data: { bg: "#FFFFFF", strokes: [
      { color: "#FF0000", width: 18, points: [[0.1, 0.2], [0.5, 0.5]] }] }
  };
  const richSeed = {
    "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-lang": '"cs"',
    "samovy-minihry-vek": "6-9",
    "samovy-minihry-nastaveni": { sound: false, autoRead: true, calm: true,
      bigText: true, reduceMotion: false, fewerObjects: true, adapt: false,
      saveCreations: true },
    "samovy-minihry-hry": { pexeso: false, sifry: false },
    "samovy-minihry-pokrok": { tukni: 5, pexeso: 2 },
    "samovy-minihry-pokrok-variace": { tukni: { [varCat]: 3 } },
    "samovy-minihry-posledni-variace": { tukni: varCat },
    "samovy-minihry-kola": { tukni: { correct: 9, wrong: 1, hints: 2,
      sessions: 4, level: 1, last: [true, true, false] } },
    "samovy-minihry-vytvory": [creation],
    "samovy-minihry-family-id": JSON.stringify(FAM),
    "samovy-minihry-device-id": JSON.stringify(DEV),
    "samovy-minihry-pin-lock": { fails: 2, until: 1765999999999 },
    "samovy-minihry-session": "tajna-session-hodnota-a2"
  };
  w = loadApp("", richSeed);
  w.sessionStorage.setItem("session", "tajna-session-hodnota-a2");
  const rich = w.SAMOVY_MINIHY.backup.make();
  const richText = JSON.stringify(rich);
  check("A2-Z02", "export s pokrokem, nastavením, vypnutými hrami a ID",
    rich.data.age === "6-9" && rich.data.settings.sound === false &&
    rich.data.settings.bigText === true &&
    rich.data.enabledGames.pexeso === false &&
    rich.data.enabledGames.sifry === false &&
    rich.data.enabledGames.tukni === true &&
    rich.data.progress.tukni === 5 && rich.data.progress.pexeso === 2 &&
    rich.data.progressByVar.tukni[varCat] === 3 &&
    rich.data.lastVariation.tukni === varCat &&
    rich.data.roundResults.tukni.level === 1 &&
    rich.data.familyId === FAM && rich.data.deviceId === DEV,
    "vč. pokroku variací, záznamu kol a rodinného/zařízení ID (soubor jen pro rodiče)");

  /* SK + věk */
  const wSk = loadApp("", { ...richSeed,
    "samovy-minihry-lang": '"sk"', "samovy-minihry-vek": "2-4" });
  const skBackup = wSk.SAMOVY_MINIHY.backup.make();
  check("A2-Z03", "export SK a věku 2–4",
    skBackup.data.lang === "sk" && skBackup.data.age === "2-4" &&
    !!wSk.SAMOVY_MINIHY.backup.parseText(JSON.stringify(skBackup)),
    "lang=sk, age=2-4, importovatelný");

  check("A2-Z04", "výtvory v exportu jen se souhlasem (zapnuto)",
    Array.isArray(rich.data.creations) && rich.data.creations.length === 1 &&
    rich.data.creations[0].id === creation.id &&
    rich.data.creations[0].data.strokes[0].color === "#FF0000",
    "1 výtvor kreslení vč. dat");
  const wNoConsent = loadApp("", { ...richSeed,
    "samovy-minihry-nastaveni": { ...richSeed["samovy-minihry-nastaveni"],
      saveCreations: false } });
  const noConsent = wNoConsent.SAMOVY_MINIHY.backup.make();
  check("A2-Z05", "výtvory bez souhlasu v exportu nejsou",
    !("creations" in noConsent.data) &&
    !JSON.stringify(noConsent).includes(creation.id),
    "pole creations úplně chybí, ačkoli v zařízení výtvor je");

  /* PIN/hash/sůl/session nikdy v exportu, ani zakódovaně */
  const forbiddenKeys = [];
  (function scanKeys(v) {
    if (!v || typeof v !== "object") return;
    for (const [k, val] of Object.entries(v)) {
      if (/^(pin|pinhash|pinlock|hash|salt|session|token|password|secret|credential|apikey)$/i
          .test(k.replace(/[-_]/g, ""))) forbiddenKeys.push(k);
      scanKeys(val);
    }
  })(rich);
  const encodings = [PIN, PIN_HASH, PIN_SALT,
    Buffer.from(PIN).toString("base64"),
    Buffer.from(PIN_HASH).toString("base64"),
    Buffer.from(PIN_SALT).toString("base64"),
    Buffer.from(PIN).toString("hex"),
    PIN_HASH.split("").reverse().join(""),
    PIN_SALT.split("").reverse().join(""),
    encodeURIComponent(PIN_HASH), "1765999999999",
    "tajna-session-hodnota-a2"];
  const leaked = encodings.filter(s => richText.includes(s));
  check("A2-Z06", "PIN/hash/sůl/pauza/session nikdy v exportu (i zakódované tvary)",
    forbiddenKeys.length === 0 && leaked.length === 0,
    "hledáno: PIN, hash, sůl, base64/hex/reverse/URI tvary, konec pauzy, session hodnota z LS i sessionStorage; nálezů 0");

  /* export přes UI: blob, název, LS beze změny */
  w = loadApp("", richSeed);
  await openParent(w, PIN);
  const cap = captureExport(w);
  const beforeExport = snap(w);
  $(w, "backup-export").click();
  await sleep(20);
  const blobText = cap.blob ? await cap.blob.text() : "";
  cap.restore();
  check("A2-Z07", "export přes UI za PINem: soubor, název, stav beze změny",
    /^samovy-minihry-zaloha-\d{4}-\d{2}-\d{2}\.json$/.test(cap.name || "") &&
    JSON.parse(blobText).format === "samovy-minihry-zaloha" &&
    snap(w) === beforeExport &&
    $(w, "parent-note").textContent.includes("uložená"),
    "název " + cap.name + ", localStorage bajt po bajtu stejné");

  /* ================= Záloha: platný import, zrušení, PIN ================= */
  const dirtySeed = {
    "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-lang": '"cs"', "samovy-minihry-vek": "2-4",
    "samovy-minihry-nastaveni": { sound: true, saveCreations: true },
    "samovy-minihry-hry": { tukni: false },
    "samovy-minihry-pokrok": { tukni: 99 },
    "samovy-minihry-vytvory": [{ ...creation,
      id: "SYN-MINIHY-CREATION-stary-9" }],
    "samovy-minihry-family-id": JSON.stringify(
      "SYN-MINIHY-FAMILY-99999999-8888-4777-8666-555555555555")
  };
  w = loadApp("", dirtySeed);
  await openParent(w, PIN);
  const pinBefore = w.localStorage.getItem("samovy-minihry-pin");
  let before = snap(w);
  await importFile(w, richText);
  const boxShown = visible(w, "backup-import-box");
  const confirmText = $(w, "backup-import-text").textContent;
  check("A2-Z08", "platný import: před potvrzením se nic nepřepíše",
    boxShown && snap(w) === before &&
    confirmText.includes("PIN zůstane stejný") &&
    confirmText.includes("Nejde to vrátit"),
    "potvrzovací text: „" + confirmText + "“");
  $(w, "backup-import-no").click();
  $(w, "backup-import-yes").click(); /* yes po zrušení musí být no-op */
  check("A2-Z09", "zrušení importu: stav bajt po bajtu stejný, následné Ano nic nedělá",
    !visible(w, "backup-import-box") && snap(w) === before,
    "pendingBackup po zrušení vyčištěný");
  /* jiná záložka mezitím 2× špatný PIN -> pauza v LS */
  w.localStorage.setItem("samovy-minihry-pin-lock",
    JSON.stringify({ fails: 2, until: 0 }));
  const lockBefore = w.localStorage.getItem("samovy-minihry-pin-lock");
  await importFile(w, richText);
  $(w, "backup-import-yes").click();
  await sleep(20);
  const d = rich.data;
  const restoredOk =
    lsObj(w, "samovy-minihry-lang") === d.lang &&
    w.localStorage.getItem("samovy-minihry-vek") === d.age &&
    JSON.stringify(lsObj(w, "samovy-minihry-nastaveni")) ===
      JSON.stringify(d.settings) &&
    JSON.stringify(lsObj(w, "samovy-minihry-hry")) ===
      JSON.stringify(d.enabledGames) &&
    JSON.stringify(lsObj(w, "samovy-minihry-pokrok")) ===
      JSON.stringify(d.progress) &&
    JSON.stringify(lsObj(w, "samovy-minihry-pokrok-variace")) ===
      JSON.stringify(d.progressByVar) &&
    JSON.stringify(lsObj(w, "samovy-minihry-posledni-variace")) ===
      JSON.stringify(d.lastVariation) &&
    JSON.stringify(lsObj(w, "samovy-minihry-kola")) ===
      JSON.stringify(d.roundResults) &&
    JSON.stringify(lsObj(w, "samovy-minihry-vytvory")) ===
      JSON.stringify(d.creations) &&
    lsObj(w, "samovy-minihry-family-id") === d.familyId &&
    lsObj(w, "samovy-minihry-device-id") === d.deviceId;
  check("A2-Z10", "platný import: úplná obnova všech polí",
    restoredOk && $(w, "parent-note").textContent.includes("obnovená") &&
    $$(w, ".game-card").length === 37,
    "jazyk/věk/nastavení/hry/pokrok/variace/kola/výtvory/ID shodné se zálohou, Domů 37 karet (2 vypnuté)");
  check("A2-Z11", "PIN a pauza PINu po obnově nezměněné",
    w.localStorage.getItem("samovy-minihry-pin") === pinBefore &&
    w.localStorage.getItem("samovy-minihry-pin-lock") === lockBefore,
    "pin i pin-lock bajt po bajtu stejné (pauza simulována z jiné záložky)");

  /* export -> nové zařízení (jen PIN) -> import -> porovnání */
  const wNew = loadApp("", { "samovy-minihry-pin": PIN_REC });
  await openParent(wNew, PIN);
  await importFile(wNew, richText);
  $(wNew, "backup-import-yes").click();
  await sleep(20);
  const keysCmp = ["samovy-minihry-lang", "samovy-minihry-vek",
    "samovy-minihry-nastaveni", "samovy-minihry-hry",
    "samovy-minihry-pokrok", "samovy-minihry-pokrok-variace",
    "samovy-minihry-posledni-variace", "samovy-minihry-kola",
    "samovy-minihry-vytvory", "samovy-minihry-family-id",
    "samovy-minihry-device-id"];
  check("A2-Z12", "export → reset (nové zařízení) → import → stejný stav",
    keysCmp.every(k => wNew.localStorage.getItem(k) ===
      w.localStorage.getItem(k)) &&
    JSON.parse(wNew.localStorage.getItem("samovy-minihry-pin")).v === 2,
    "11 klíčů stavu shodných se zdrojovým zařízením, PIN cíle zachovaný (migrovaný na PBKDF2 v2)");
  /* PIN zdroje (1111) nefunguje, PIN cíle ano */
  const seedAfter = {};
  for (let i = 0; i < wNew.localStorage.length; i++) {
    const k = wNew.localStorage.key(i);
    seedAfter[k] = wNew.localStorage.getItem(k);
  }
  delete seedAfter["samovy-minihry-pin-lock"];
  const wReload = loadApp("", seedAfter);
  $(wReload, "parent-btn").click();
  await enterPin(wReload, "1111");
  const sourcePinFails = visible(wReload, "screen-pin");
  await enterPin(wReload, PIN);
  check("A2-Z13", "po obnově platí PIN cílového zařízení, ne zdroje",
    sourcePinFails && visible(wReload, "screen-parent"),
    "1111 odmítnut, cílový PIN po reloadu funguje");

  /* import bez creations/ID maže cílové výtvory a ID */
  w = loadApp("", dirtySeed);
  await openParent(w, PIN);
  const noConsentNoIds = clone(noConsent);
  delete noConsentNoIds.data.familyId;
  delete noConsentNoIds.data.deviceId;
  await importFile(w, JSON.stringify(noConsentNoIds));
  $(w, "backup-import-yes").click();
  await sleep(20);
  info("A2-Z14", "záloha bez výtvorů/ID při obnově smaže cílové výtvory i ID",
    "vytvory=" + w.localStorage.getItem("samovy-minihry-vytvory") +
    ", family-id=" + w.localStorage.getItem("samovy-minihry-family-id") +
    " (záloha bez creations/familyId/deviceId; potvrzovací text přepis výtvorů oznamuje, ID ne — rodič musí vědět, že to není částečná obnova. Záloha bez souhlasu s výtvory ID naopak nese a obnoví)");

  /* hranice platných hodnot + tolerantní chybějící volitelná pole */
  w = loadApp("", richSeed);
  const validate = o => w.SAMOVY_MINIHY.backup.validate(clone(o));
  const parseText = t => w.SAMOVY_MINIHY.backup.parseText(t);
  const boundary = [];
  const mut = fn => { const c = clone(rich); fn(c); return c; };
  /* 0.16.5: creations musí sedět s creationsByProfile aktivního
     profilu, mutace platných záloh drží obě pole konzistentní. */
  const setCreations = (c, list) => {
    c.data.creations = list;
    if (c.data.creationsByProfile && c.data.profiles)
      c.data.creationsByProfile[c.data.profiles.activeId] = clone(list);
  };
  boundary.push(["pokrok 1000000", !!validate(mut(c => {
    c.data.progress.tukni = 1000000;
    if (c.data.profiles) c.data.profiles.profiles.forEach(p => {
      if (p.id === c.data.profiles.activeId)
        p.data.progress.tukni = 1000000;
    });
  }))]);
  boundary.push(["právě jedna hra zapnutá", !!validate(mut(c => {
    Object.keys(c.data.enabledGames).forEach(k =>
      c.data.enabledGames[k] = k === "tukni"); }))]);
  boundary.push(["appVersion 0.10.9 / 0.11 / 0.11.1 / 0.11.2 / 0.12.0",
    ["0.10.9", "0.11", "0.11.1", "0.11.2", "0.12.0"].every(v =>
      !!validate(mut(c => c.appVersion = v)))]);
  boundary.push(["12 výtvorů", !!validate(mut(c => {
    setCreations(c, Array.from({ length: 12 }, (_, i) =>
      ({ ...clone(creation), id: "SYN-MINIHY-CREATION-a2-" + i }))); }))]);
  const missingOpt = validate(mut(c => {
    delete c.data.familyId; delete c.data.deviceId; delete c.data.creations; delete c.data.creationsByProfile;
  }));
  boundary.push(["chybějící familyId/deviceId/creations = null",
    !!missingOpt && missingOpt.data.familyId === null &&
    missingOpt.data.creations === null]);
  const missingKeys = validate(mut(c => {
    delete c.data.profiles; /* starší záloha bez profilů */
    delete c.data.creationsByProfile;
    c.data.enabledGames = { pexeso: false };
    c.data.progress = { tukni: 7 };
    c.data.settings = { sound: false, saveCreations: true };
    c.data.roundResults = { tukni: { correct: 3 } };
  }));
  boundary.push(["chybějící jednotlivé klíče = výchozí hodnoty",
    !!missingKeys && missingKeys.data.enabledGames.tukni === true &&
    missingKeys.data.progress.pexeso === 0 &&
    missingKeys.data.settings.calm === true &&
    missingKeys.data.roundResults.tukni.level === 0 &&
    missingKeys.data.roundResults.tukni.correct === 3]);
  const padded = richText + " ".repeat(2000000 - richText.length);
  boundary.push(["soubor přesně 2000000 znaků (mezery na konci)",
    padded.length === 2000000 && !!parseText(padded)]);
  check("A2-Z15", "platné hranice a tolerantní chybějící volitelná pole",
    boundary.every(([, ok]) => ok),
    boundary.map(([n, ok]) => n + "=" + (ok ? "ok" : "CHYBA")).join("; "));

  /* ================= Záloha: neplatné importy přes UI =================
     Každý případ: import přes soubor, očekává se odmítnutí, skrytý
     potvrzovací box a localStorage bajt po bajtu beze změny. */
  w = loadApp("", richSeed);
  await openParent(w, PIN);
  async function invalidGroup(id, name, cases) {
    const bad = [];
    for (const [caseName, text] of cases) {
      const snapBefore = snap(w);
      await importFile(w, text);
      const note = $(w, "parent-note").textContent;
      if (visible(w, "backup-import-box") || snap(w) !== snapBefore ||
          !/není platná|moc velký/.test(note))
        bad.push(caseName + " (box=" + visible(w, "backup-import-box") +
          ", LS stejné=" + (snap(w) === snapBefore) +
          ", hláška=„" + note + "“)");
      if (visible(w, "backup-import-box")) $(w, "backup-import-no").click();
    }
    check(id, name, bad.length === 0,
      cases.length + " případů přes UI, každý LS bajt po bajtu beze změny" +
      (bad.length ? "; SELHALO: " + bad.join(" | ") : ""));
  }
  const J = o => JSON.stringify(o);
  await invalidGroup("A2-Z16", "neplatný text/formát/verze/datum/chybějící povinná pole", [
    ["poškozený JSON", "{tohle neni zaloha"],
    ["prázdný soubor", ""],
    ["jen mezery", "   \n  "],
    ["null", "null"], ["pole", "[]"], ["číslo", "123"], ["řetězec", '"x"'],
    ["cizí format", J(mut(c => c.format = "jina-zaloha"))],
    ["cizí app", J(mut(c => c.app = "bezpecne-se-samem"))],
    ["formatVersion 2", J(mut(c => c.formatVersion = 2))],
    ["formatVersion 0", J(mut(c => c.formatVersion = 0))],
    ["formatVersion řetězec", J(mut(c => c.formatVersion = "1"))],
    ["formatVersion chybí", J(mut(c => delete c.formatVersion))],
    ["appVersion novější 0.19.9", J(mut(c => c.appVersion = "0.19.9"))],
    ["appVersion novější 0.20.0", J(mut(c => c.appVersion = "0.20.0"))],
    ["appVersion novější 1.0.0", J(mut(c => c.appVersion = "1.0.0"))],
    ["appVersion neplatná", J(mut(c => c.appVersion = "0.11.1<script>"))],
    ["appVersion číslo", J(mut(c => c.appVersion = 11))],
    ["exportedAt neplatné", J(mut(c => c.exportedAt = "<script>alert(1)</script>"))],
    ["exportedAt chybí", J(mut(c => delete c.exportedAt))],
    ["exportedAt obří řetězec", J(mut(c =>
      c.exportedAt = "2026-01-01" + "x".repeat(100000)))],
    ["chybí data", J(mut(c => delete c.data))],
    ["data null", J(mut(c => c.data = null))],
    ["data pole", J(mut(c => c.data = []))],
    ["chybí lang", J(mut(c => delete c.data.lang))],
    ["chybí age", J(mut(c => delete c.data.age))],
    ["chybí settings", J(mut(c => delete c.data.settings))],
    ["chybí enabledGames", J(mut(c => delete c.data.enabledGames))],
    ["chybí progress", J(mut(c => delete c.data.progress))],
    ["chybí progressByVar", J(mut(c => delete c.data.progressByVar))],
    ["chybí lastVariation", J(mut(c => delete c.data.lastVariation))],
    ["chybí roundResults", J(mut(c => delete c.data.roundResults))]
  ]);
  await invalidGroup("A2-Z17", "neznámá/tajná pole vč. __proto__ a prototype pollution pokusů", [
    ["extra top pole", J(mut(c => c.evil = 1))],
    ["extra data pole", J(mut(c => c.data.evil = 1))],
    ["top pin", J(mut(c => c.pin = PIN))],
    ["data.pinHash", J(mut(c => c.data.pinHash = PIN_HASH))],
    ["settings.salt", J(mut(c => c.data.settings.salt = PIN_SALT))],
    ["creations[0].session", J(mut(c => c.data.creations[0].session = "x"))],
    ["roundResults token", J(mut(c => c.data.roundResults.tukni.token = "x"))],
    ["stroke password", J(mut(c =>
      c.data.creations[0].data.strokes[0].password = "x"))],
    ["api_key", J(mut(c => c.api_key = "x"))],
    ["parentPin extra", J(mut(c => c.data.parentPin = PIN))],
    ["__proto__ top", richText.replace('{"format"',
      '{"__proto__":{"polluted":"a2"},"format"')],
    ["__proto__ v data", J(mut(c => { c.data = JSON.parse(
      '{"__proto__":{"polluted":"a2"},' +
      JSON.stringify(c.data).slice(1)); }))],
    ["__proto__ v settings", J(mut(c => { c.data.settings = JSON.parse(
      '{"__proto__":{"polluted":"a2"},' +
      JSON.stringify(c.data.settings).slice(1)); }))],
    ["__proto__ v enabledGames", J(mut(c => { c.data.enabledGames = JSON.parse(
      '{"__proto__":false,' +
      JSON.stringify(c.data.enabledGames).slice(1)); }))],
    ["__proto__ v progressByVar.tukni", J(mut(c => {
      c.data.progressByVar.tukni = JSON.parse('{"__proto__":5}'); }))],
    ["constructor.prototype v data", J(mut(c =>
      c.data.constructor = { prototype: { polluted: "a2" } }))],
    ["extra pole výtvoru", J(mut(c => c.data.creations[0].evil = 1))],
    ["extra pole dat výtvoru", J(mut(c => c.data.creations[0].data.evil = 1))]
  ]);
  check("A2-Z18", "žádná prototype pollution po škodlivých importech",
    w.eval("({}).polluted") === undefined &&
    w.eval("Object.prototype.polluted") === undefined &&
    ({}).polluted === undefined,
    "({}).polluted undefined v okně aplikace i v Node");
  await invalidGroup("A2-Z19", "škodlivý jazyk/věk/nastavení/hry/pokrok (typy, rozsahy, HTML)", [
    ["lang de", J(mut(c => c.data.lang = "de"))],
    ["lang script", J(mut(c => c.data.lang = "<script>alert(1)</script>"))],
    ["lang obří", J(mut(c => c.data.lang = "cs" + "x".repeat(100000)))],
    ["age 9-12", J(mut(c => c.data.age = "9-12"))],
    ["age číslo", J(mut(c => c.data.age = 6))],
    ["age null", J(mut(c => c.data.age = null))],
    ["settings hodnota řetězec", J(mut(c => c.data.settings.sound = "false"))],
    ["settings extra klíč", J(mut(c => c.data.settings.evil = true))],
    ["settings pole", J(mut(c => c.data.settings = []))],
    ["enabledGames neznámá hra", J(mut(c => c.data.enabledGames.evil = true))],
    ["enabledGames hodnota řetězec", J(mut(c =>
      c.data.enabledGames.pexeso = "false"))],
    ["enabledGames všechny vypnuté", J(mut(c =>
      Object.keys(c.data.enabledGames).forEach(k =>
        c.data.enabledGames[k] = false)))],
    ["progress záporný", J(mut(c => c.data.progress.tukni = -1))],
    ["progress obří 1000001", J(mut(c => c.data.progress.tukni = 1000001))],
    ["progress float", J(mut(c => c.data.progress.tukni = 1.5))],
    ["progress řetězec", J(mut(c => c.data.progress.tukni = "5"))],
    ["progress bool", J(mut(c => c.data.progress.tukni = true))],
    ["progress null", J(mut(c => c.data.progress.tukni = null))],
    ["progress neznámá hra", J(mut(c => c.data.progress.evil = 1))],
    ["progress HTML řetězec", J(mut(c =>
      c.data.progress.tukni = "<img src=x onerror=alert(1)>"))]
  ]);
  await invalidGroup("A2-Z20", "škodlivý pokrok variací / poslední variace / záznam kol", [
    ["progressByVar neznámá variace", J(mut(c =>
      c.data.progressByVar.tukni = { "SYN-MINIHY-GAME-TUKNI-STARA": 3 }))],
    ["progressByVar klíč bez prefixu", J(mut(c =>
      c.data.progressByVar.tukni = { [varTukni]: 3 }))],
    ["progressByVar záporná hodnota", J(mut(c =>
      c.data.progressByVar.tukni[varCat] = -3))],
    ["progressByVar neznámá hra", J(mut(c =>
      c.data.progressByVar.evil = {}))],
    ["progressByVar hodnota číslo místo objektu", J(mut(c =>
      c.data.progressByVar.tukni = 3))],
    ["lastVariation neplatná", J(mut(c =>
      c.data.lastVariation.tukni = "SYN-MINIHY-GAME-TUKNI-STARA"))],
    ["lastVariation číslo", J(mut(c => c.data.lastVariation.tukni = 42))],
    ["roundResults level 2", J(mut(c => c.data.roundResults.tukni.level = 2))],
    ["roundResults level float", J(mut(c =>
      c.data.roundResults.tukni.level = 0.5))],
    ["roundResults last 13 položek", J(mut(c =>
      c.data.roundResults.tukni.last = Array(13).fill(true)))],
    ["roundResults last ne-bool", J(mut(c =>
      c.data.roundResults.tukni.last = [true, "ano"]))],
    ["roundResults correct obří", J(mut(c =>
      c.data.roundResults.tukni.correct = 1000001))],
    ["roundResults extra pole", J(mut(c =>
      c.data.roundResults.tukni.evil = 1))],
    ["roundResults neznámá hra", J(mut(c =>
      c.data.roundResults.evil = { correct: 1 }))]
  ]);
  const stickerCreation = stickers => ({
    id: "SYN-MINIHY-CREATION-a2-sticker", game: "nalepky",
    variation: null, at: 1765000000000, data: { stickers } });
  await invalidGroup("A2-Z21", "škodlivá ID a výtvory (HTML/skript, rozsahy, obří řetězce)", [
    ["familyId neplatné", J(mut(c => c.data.familyId = "<img onerror=alert(1)>"))],
    ["deviceId cizí prefix", J(mut(c => c.data.deviceId = FAM))],
    ["familyId číslo", J(mut(c => c.data.familyId = 42))],
    ["creations není pole", J(mut(c => c.data.creations = {}))],
    ["creations 13 kusů", J(mut(c => {
      c.data.creations = Array.from({ length: 13 }, (_, i) =>
        ({ ...clone(creation), id: "SYN-MINIHY-CREATION-a2-" + i })); }))],
    ["creations bez souhlasu", J(mut(c =>
      c.data.settings.saveCreations = false))],
    ["výtvor null", J(mut(c => c.data.creations = [null]))],
    ["výtvor špatné id", J(mut(c =>
      c.data.creations[0].id = "<script>alert(1)</script>"))],
    ["výtvor neznámá hra", J(mut(c => c.data.creations[0].game = "evil"))],
    ["výtvor variace jiné hry", J(mut(c =>
      c.data.creations[0].variation = varOtherGame))],
    ["výtvor at záporné", J(mut(c => c.data.creations[0].at = -1))],
    ["výtvor at řetězec", J(mut(c => c.data.creations[0].at = "dnes"))],
    ["kreslení bg není hex", J(mut(c =>
      c.data.creations[0].data.bg = "red;}<script>"))],
    ["kreslení barva skript", J(mut(c =>
      c.data.creations[0].data.strokes[0].color = '"><svg onload=alert(1)>'))],
    ["kreslení width 0", J(mut(c =>
      c.data.creations[0].data.strokes[0].width = 0))],
    ["kreslení width 81", J(mut(c =>
      c.data.creations[0].data.strokes[0].width = 81))],
    ["kreslení bod mimo 0..1", J(mut(c =>
      c.data.creations[0].data.strokes[0].points = [[2, 0]]))],
    ["kreslení 81 tahů", J(mut(c => {
      c.data.creations[0].data.strokes = Array.from({ length: 81 }, () =>
        clone(creation.data.strokes[0])); }))],
    ["nálepky 25 kusů", J(mut(c => {
      c.data.creations = [stickerCreation(Array.from({ length: 25 },
        () => ({ e: "⭐", x: 1, y: 2 })))]; }))],
    ["nálepka x mimo", J(mut(c => {
      c.data.creations = [stickerCreation([{ e: "⭐", x: 101, y: 2 }])]; }))],
    ["nálepka obří řetězec", J(mut(c => {
      c.data.creations = [stickerCreation(
        [{ e: "x".repeat(100000), x: 1, y: 2 }])]; }))],
    ["omalovánky svg data URI", J(mut(c => {
      c.data.creations = [{ id: "SYN-MINIHY-CREATION-a2-oma",
        game: "omalovanky", variation: null, at: 1765000000000,
        data: { img: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=" } }]; }))],
    ["omalovánky javascript URI", J(mut(c => {
      c.data.creations = [{ id: "SYN-MINIHY-CREATION-a2-oma",
        game: "omalovanky", variation: null, at: 1765000000000,
        data: { img: "javascript:alert(1)" } }]; }))],
    ["omalovánky obří img", J(mut(c => {
      c.data.creations = [{ id: "SYN-MINIHY-CREATION-a2-oma",
        game: "omalovanky", variation: null, at: 1765000000000,
        data: { img: "data:image/png;base64," + "A".repeat(100000) } }]; }))],
    ["mozaika cols 13", J(mut(c => {
      c.data.creations = [{ id: "SYN-MINIHY-CREATION-a2-moz",
        game: "mozaika", variation: null, at: 1765000000000,
        data: { cols: 13, fills: [] } }]; }))],
    ["mozaika fill není hex", J(mut(c => {
      c.data.creations = [{ id: "SYN-MINIHY-CREATION-a2-moz",
        game: "mozaika", variation: null, at: 1765000000000,
        data: { cols: 4, fills: ["red"] } }]; }))]
  ]);

  /* extrémně velký soubor */
  const bigText = richText + " ".repeat(2000001 - richText.length);
  const snapBeforeBig = snap(w);
  await importFile(w, bigText);
  check("A2-Z22", "extrémně velký soubor (>2 000 000 znaků) odmítnut beze změny",
    !visible(w, "backup-import-box") && snap(w) === snapBeforeBig &&
    $(w, "parent-note").textContent.includes("moc velký") &&
    parseText(bigText) && parseText(bigText).error === "big",
    "UI kontrola file.size i parseText délky, hláška „" +
    $(w, "parent-note").textContent + "“");

  /* druhý (neplatný) soubor po platném zruší pending */
  before = snap(w);
  await importFile(w, richText);
  const pendingShown = visible(w, "backup-import-box");
  await importFile(w, "{poskozeny");
  $(w, "backup-import-yes").click();
  check("A2-Z23", "neplatný soubor po platném zruší čekající obnovu",
    pendingShown && !visible(w, "backup-import-box") && snap(w) === before,
    "Ano po neplatném souboru je no-op, LS beze změny");

  /* nálepka s HTML: přijata, ale vykreslena jako text (žádné XSS) */
  const htmlSticker = mut(c => {
    setCreations(c, [stickerCreation(
      [{ e: "<b>x</b>", x: 10, y: 10, authToken: "x", pinCode: PIN }])]);
  });
  const parsedSticker = validate(htmlSticker);
  const wXss = loadApp("", { ...richSeed,
    "samovy-minihry-vytvory": parsedSticker ? parsedSticker.data.creations : [] });
  await openParent(wXss, PIN);
  const stickerEl = wXss.document.querySelector(".mini-sticker");
  check("A2-Z24", "HTML v nálepce se nevykoná; extra pole tahu/nálepky se zahodí",
    !!parsedSticker && stickerEl &&
    stickerEl.textContent === "<b>x</b>" &&
    !wXss.document.querySelector(".mini-sticker b") &&
    !JSON.stringify(parsedSticker).includes("authToken") &&
    !JSON.stringify(parsedSticker).includes("pinCode"),
    "textContent vykreslení, sanitizace extra polí (authToken/pinCode nejsou v zakázaném seznamu, ale do stavu se nedostanou)");

  /* duplicitní klíče v JSON textu */
  const dupKeyValidLast = parseText(
    richText.replace('"formatVersion":1', '"formatVersion":2,"formatVersion":1'));
  const dupKeyInvalidLast = parseText(
    richText.replace('"formatVersion":1', '"formatVersion":1,"formatVersion":2'));
  info("A2-Z25", "duplicitní klíče v JSON: rozhoduje poslední (JSON.parse)",
    "formatVersion 2→1 přijato=" + !!dupKeyValidLast +
    ", 1→2 odmítnuto=" + !dupKeyInvalidLast +
    "; duplicitní ID her tak vzniknout nemohou, jen přepsání hodnoty");

  /* --- nalezené chyby zálohy --- */
  const protoAges = ["__proto__", "constructor", "toString",
    "hasOwnProperty", ["4-6"]];
  const protoAccepted = protoAges.filter(a =>
    !!validate(mut(c => c.data.age = a)));
  const wProto = loadApp("", richSeed);
  await openParent(wProto, PIN);
  await importFile(wProto, J(mut(c => c.data.age = "__proto__")));
  const protoBox = visible(wProto, "backup-import-box");
  if (protoBox) $(wProto, "backup-import-yes").click();
  await sleep(20);
  const protoPersisted =
    wProto.localStorage.getItem("samovy-minihry-vek") === "__proto__";
  const heroSrc = $(wProto, "hero-sam").getAttribute("src") || "";
  const ageOn = $$(wProto, ".age-btn.on").length;
  check("A2-Z26", "CHYBA: věk __proto__/constructor/toString/pole záloha přijme a uloží",
    protoAccepted.length === 0 && !protoBox && !protoPersisted,
    "reprodukce: validate(age) přijalo " +
    protoAccepted.map(a => JSON.stringify(a)).join(", ") +
    " (SAM_BY_AGE[d.age] je pravdivé pro zděděné vlastnosti); import age=__proto__ přes UI prošel=" +
    protoBox + ", LS vek=" +
    wProto.localStorage.getItem("samovy-minihry-vek") +
    ", hero src začíná „" + heroSrc.slice(0, 30) +
    "“, aktivní věková tlačítka=" + ageOn +
    " — neplatná záloha má být odmítnuta beze změny");

  const dupCreations = mut(c => {
    c.data.creations = [clone(creation), clone(creation)]; });
  const dupParsed = validate(dupCreations);
  const wDup = loadApp("", { ...richSeed,
    "samovy-minihry-vytvory": dupParsed ? dupParsed.data.creations : [] });
  await openParent(wDup, PIN);
  const dupCards = $$(wDup, "#parent-gallery .creation").length;
  const delBtn = wDup.document.querySelector(
    "#parent-gallery .creation .btn.danger");
  if (delBtn) delBtn.click();
  await sleep(20);
  check("A2-Z27", "CHYBA: duplicitní ID výtvorů import přijme, smazání smaže oba",
    !dupParsed,
    "reprodukce: 2 výtvory se stejným id " + creation.id +
    " přijaty, galerie karet=" + dupCards +
    ", po smazání jednoho zbývá v LS " +
    (lsObj(wDup, "samovy-minihry-vytvory") || []).length +
    " (deleteCreation filtruje podle id)");

  const hugeAt = validate(mut(c => c.data.creations[0].at = 1e20));
  const wAt = loadApp("", { ...richSeed,
    "samovy-minihry-vytvory": hugeAt ? hugeAt.data.creations : [] });
  await openParent(wAt, PIN);
  const metaText = (wAt.document.querySelector(".creation-meta") || {})
    .textContent || "";
  check("A2-Z28", "CHYBA: výtvor s at=1e20 přijat, galerie ukazuje Invalid Date",
    !hugeAt,
    "reprodukce: sanitizeCreation kontroluje jen at>0; meta=„" +
    metaText + "“");

  const snapBeforeBom = snap(w);
  await importFile(w, "\uFEFF" + richText);
  check("A2-Z29", "záloha s BOM (editor ve Windows) přes UI přijata",
    visible(w, "backup-import-box") && snap(w) === snapBeforeBom,
    "FileReader BOM při dekódování odstraní, potvrzovací box se ukáže; " +
    "samotný parseText s BOM vrací " +
    JSON.stringify(parseText("\uFEFF" + richText)) +
    " (kdyby se text četl jinak než přes FileReader)");
  if (visible(w, "backup-import-box")) $(w, "backup-import-no").click();

  /* vlastní export z poškozeného/stale stavu nejde importovat + únik */
  const rawCases = [
    ["progressByVar stale variace + neznámá hra",
      { "samovy-minihry-pokrok-variace":
        { tukni: { "SYN-MINIHY-GAME-TUKNI-STARA": 3 }, neznama: { x: 1 } } }],
    ["lastVariation stale variace",
      { "samovy-minihry-posledni-variace":
        { tukni: "SYN-MINIHY-GAME-TUKNI-STARA" } }],
    ["roundResults level 5 + extra pole pin",
      { "samovy-minihry-kola": { tukni: { correct: 1, wrong: 0, hints: 0,
        sessions: 1, level: 5, last: [true], pin: PIN } } }]
  ];
  const rawResults = [];
  for (const [caseName, seed] of rawCases) {
    const wx = loadApp("", { ...richSeed, ...seed });
    const exp = wx.SAMOVY_MINIHY.backup.make();
    const expText = JSON.stringify(exp);
    rawResults.push(caseName + ": vlastní export importovatelný=" +
      !!wx.SAMOVY_MINIHY.backup.parseText(expText) +
      (expText.includes(PIN) ? ", OBSAHUJE PIN " + PIN : ""));
  }
  check("A2-Z30", "CHYBA: makeBackup kopíruje progressByVar/lastVariation/roundResults bez sanitizace",
    rawResults.every(r => r.includes("importovatelný=true")),
    "reprodukce (stale/poškozený localStorage, např. po upgradu): " +
    rawResults.join(" | ") +
    " — export má čistit stejně jako import (validate), jinak záloha nejde obnovit a cizí pole vč. pin projdou do souboru");

  /* ================= PIN: špatný, pauza, změna, reset ================= */
  w = loadApp("", { "samovy-minihry-pin": PIN_REC });
  $(w, "parent-btn").click();
  await enterPin(w, "0000");
  const wrongMsg = $(w, "pin-msg").textContent;
  const fails1 = lsObj(w, "samovy-minihry-pin-lock");
  await enterPin(w, PIN);
  check("A2-P03", "špatný PIN odmítnut s hláškou, správný pak projde a pauza se vyčistí",
    wrongMsg.includes("nesedí") && fails1 && fails1.fails === 1 &&
    visible(w, "screen-parent") &&
    w.localStorage.getItem("samovy-minihry-pin-lock") === null,
    "hláška „" + wrongMsg + "“, fails uloženo, po úspěchu pin-lock smazán");

  w = loadApp("", { "samovy-minihry-pin": PIN_REC });
  $(w, "parent-btn").click();
  await enterPin(w, "0000"); await enterPin(w, "1111"); await enterPin(w, "2222");
  const lockRec = lsObj(w, "samovy-minihry-pin-lock");
  const keypadDisabled = $$(w, "#keypad .key")
    .filter(k => k.textContent).every(k => k.disabled);
  const lockMsg = $(w, "pin-msg").textContent;
  await enterPin(w, PIN); /* správný během pauzy */
  check("A2-P04", "pauza po 3 špatných PINech, správný PIN během pauzy neprojde",
    lockRec && lockRec.until > Date.now() && keypadDisabled &&
    visible(w, "screen-pin"),
    "hláška „" + lockMsg + "“, zámek do +" +
    Math.round((lockRec.until - Date.now()) / 1000) + " s, klávesnice disabled");
  /* pauza po reloadu + expirace */
  const wLock = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-pin-lock": lockRec });
  $(wLock, "parent-btn").click();
  const lockedAfterReload = $$(wLock, "#keypad .key")
    .filter(k => k.textContent).every(k => k.disabled);
  await enterPin(wLock, PIN);
  const stillLocked = visible(wLock, "screen-pin");
  const wExpired = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-pin-lock": { fails: 0, until: Date.now() - 1000 } });
  const expiredOk = await openParent(wExpired, PIN);
  check("A2-P05", "pauza drží po reloadu, po expiraci správný PIN projde",
    lockedAfterReload && stillLocked && expiredOk,
    "reload se stejným pin-lock; until v minulosti = odemčeno");
  /* 2 chyby + reload + 1 chyba = pauza */
  w = loadApp("", { "samovy-minihry-pin": PIN_REC });
  $(w, "parent-btn").click();
  await enterPin(w, "0000"); await enterPin(w, "1111");
  const fails2 = lsObj(w, "samovy-minihry-pin-lock");
  const wFails = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-pin-lock": fails2 });
  $(wFails, "parent-btn").click();
  await enterPin(wFails, "2222");
  const lockAfterReloadFail = lsObj(wFails, "samovy-minihry-pin-lock");
  check("A2-P06", "počet chyb přežije reload (2 + reload + 1 = pauza)",
    fails2 && fails2.fails === 2 && lockAfterReloadFail &&
    lockAfterReloadFail.until > Date.now(),
    "fails se ukládá lokálně, samotný PIN ne");

  /* změna PINu */
  w = loadApp("", { "samovy-minihry-pin": PIN_REC });
  await openParent(w, PIN);
  $(w, "pin-change").click();
  await enterPin(w, "5555");
  await enterPin(w, "6666"); /* mismatch */
  const changeMismatch = $(w, "pin-msg").textContent;
  $(w, "pin-back").click();  /* opuštění změny */
  const oldStillWorks1 = await openParent(w, PIN);
  $(w, "pin-change").click();
  await enterPin(w, "5555"); await enterPin(w, "5555");
  const changedNote = $(w, "parent-note").textContent;
  $(w, "parent-back").click();
  $(w, "parent-btn").click();
  await enterPin(w, PIN);
  const oldRejected = visible(w, "screen-pin");
  await enterPin(w, "5555");
  check("A2-P07", "změna PINu: mismatch/opuštění nechá starý, shoda nastaví nový",
    changeMismatch.includes("neshodují") && oldStillWorks1 &&
    changedNote.includes("změněný") && oldRejected &&
    visible(w, "screen-parent"),
    "starý PIN po změně odmítnut, nový funguje");

  /* reset zapomenutého PINu */
  const resetSeed = { ...richSeed,
    "samovy-minihry-lang": '"sk"', "samovy-minihry-vek": "6-9" };
  w = loadApp("", resetSeed);
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  $(w, "pin-forgot").click();
  $(w, "pin-wipe-btn").click();
  const resetText = $(w, "pin-reset-text").textContent;
  const snapBeforeCancel = snap(w);
  $(w, "pin-reset-no").click();
  const cancelOk = snap(w) === snapBeforeCancel &&
    !visible(w, "pin-reset-box");
  $(w, "pin-forgot").click();
  $(w, "pin-wipe-btn").click();
  $(w, "pin-reset-yes").click();
  $(w, "pin-reset-yes").click();
  await sleep(20);
  const goneKeys = ["samovy-minihry-pin", "samovy-minihry-pin-lock",
    "samovy-minihry-hry", "samovy-minihry-pokrok",
    "samovy-minihry-pokrok-variace", "samovy-minihry-posledni-variace",
    "samovy-minihry-kola", "samovy-minihry-vytvory"];
  const settingsAfter = lsObj(w, "samovy-minihry-nastaveni");
  check("A2-P08", "reset zapomenutého PINu: zrušení nic nemaže, potvrzení smaže slíbené",
    cancelOk && /smaže se PIN|zmaže sa PIN/.test(resetText) &&
    goneKeys.every(k => w.localStorage.getItem(k) === null) &&
    settingsAfter.saveCreations === false &&
    visible(w, "screen-home") && $$(w, ".game-card").length === 39,
    "smazáno: PIN, pauza, hry, pokrok, variace, kola, výtvory; ukládání výtvorů vypnuto; Domů 36");
  info("A2-P09", "reset PINu nechává jazyk, věk, ostatní nastavení a family/device ID",
    "lang=" + w.localStorage.getItem("samovy-minihry-lang") +
    ", vek=" + w.localStorage.getItem("samovy-minihry-vek") +
    ", sound=" + settingsAfter.sound +
    ", family-id zachováno=" +
    (lsObj(w, "samovy-minihry-family-id") === FAM) +
    " (text resetu slibuje jen vyjmenované; ID pro párování zůstává)");
  $(w, "parent-btn").click();
  w.document.querySelector(".pmi-locked").click();
  check("A2-P10", "po resetu PINu další vstup = nové nastavení PINu",
    visible(w, "screen-pin") &&
    $(w, "pin-title").textContent.includes("Nastav") ||
    $(w, "pin-title").textContent.includes("Nastav PIN"),
    "titulek „" + $(w, "pin-title").textContent + "“ (SK)");

  /* ochrana UI: galerie/nastavení/export/import, reload, zpět */
  w = loadApp("", richSeed);
  const parentHiddenAtHome = !visible(w, "screen-parent") &&
    visible(w, "screen-home");
  const wRodice = loadApp("?rodice=1", richSeed);
  const rodiceGate = visible(wRodice, "screen-parent") &&
    !visible(wRodice, "screen-pin") &&
    !!wRodice.document.querySelector(".pmi-locked") &&
    wRodice.document.getElementById("parent-progress").children.length === 0;
  await openParent(w, PIN);
  $(w, "parent-back").click();
  $(w, "parent-btn").click();
  const reGate = visible(w, "screen-parent") && !visible(w, "screen-pin") &&
    !!w.document.querySelector(".pmi-locked");
  const wReloadParent = loadApp("", richSeed); /* reload z rodičů = Domů */
  check("A2-P11", "0.19.7 běžní rodiče bez PINu, citlivé za PINem; žádná session",
    parentHiddenAtHome && rodiceGate && reGate &&
    visible(wReloadParent, "screen-home") &&
    !visible(wReloadParent, "screen-parent"),
    "?rodice=1 otevře běžná témata se zámky a bez citlivých dat; home=" + parentHiddenAtHome + " rodice=" + rodiceGate + " reGate=" + reGate + " reloadHome=" + visible(wReloadParent, "screen-home"));

  /* URL obcházení */
  const urlCases = [];
  for (const q of ["?rodice=0", "?rodice=true", "?pin=" + PIN,
                   "?parent=1", "?screen=parent", "?rodice=1&pin=" + PIN]) {
    const wx = loadApp(q, richSeed);
    urlCases.push(q + "→rodiče=" + visible(wx, "screen-parent") +
      "/brána=" + visible(wx, "screen-pin"));
  }
  const wCombo = loadApp("?rodice=1&hra=tukni", richSeed);
  const comboGame = visible(wCombo, "screen-game") &&
    !visible(wCombo, "screen-parent");
  $(wCombo, "exit-btn").click();
  $(wCombo, "parent-btn").click();
  const comboGateAfter = visible(wCombo, "screen-parent") &&
    !!wCombo.document.querySelector(".pmi-locked");
  const wLangUrl = loadApp("?lang=sk&vek=2-4", richSeed);
  const langUrlNotPersisted =
    lsObj(wLangUrl, "samovy-minihry-lang") === "cs" &&
    wLangUrl.localStorage.getItem("samovy-minihry-vek") === "6-9" &&
    wLangUrl.document.documentElement.lang === "sk";
  check("A2-P12", "URL parametry rodiče neobejdou; lang/vek jen náhled bez uložení",
    urlCases.slice(0,5).every(s => s.includes("rodiče=false")) && urlCases[5].includes("rodiče=true/brána=false") && comboGame &&
    comboGateAfter && langUrlNotPersisted,
    urlCases.join("; ") +
    "; ?rodice=1&hra=tukni spustí hru, ne rodiče; ?lang/?vek nemění localStorage");
  const wVekProto = loadApp("?vek=__proto__", richSeed);
  check("A2-P13", "CHYBA: ?vek=__proto__ degraduje Domů (stejná příčina jako A2-Z26)",
    $(wVekProto, "hero-sam").getAttribute("src").startsWith("assets/") &&
    $$(wVekProto, ".age-btn.on").length === 1,
    "reprodukce: age=__proto__ přijato přes SAM_BY_AGE[v], hero src „" +
    ($(wVekProto, "hero-sam").getAttribute("src") || "").slice(0, 30) +
    "“, aktivní věk=" + $$(wVekProto, ".age-btn.on").length +
    ", karet=" + $$(wVekProto, ".game-card").length +
    " (vše ve skupině „další“); LS se nemění, reload bez parametru to spraví");

  /* poškozený PIN záznam */
  w = loadApp("", { "samovy-minihry-pin": "{poskozeny-json",
    "samovy-minihry-pokrok": { tukni: 7 },
    "samovy-minihry-hry": { pexeso: false } });
  $(w, "parent-btn").click();
  const corruptSetup = $(w, "pin-title").textContent.includes("Nastav PIN");
  await enterPin(w, "1111"); await enterPin(w, "1111");
  check("A2-P14", "CHYBA: poškozený PIN záznam = nové nastavení bez smazání dat",
    !corruptSetup,
    "reprodukce: LS pin='{poskozeny-json' → brána nabídne nastavení nového PINu, po nastavení rodiče=" +
    visible(w, "screen-parent") + ", pokrok tukni zachován=" +
    (lsObj(w, "samovy-minihry-pokrok") || {}).tukni +
    ", pexeso dál vypnuté=" +
    (lsObj(w, "samovy-minihry-hry") || {}).pexeso +
    " — zapomenutý PIN má jít jen přes reset se smazáním (A2-P08); platný JSON null/false/0 se chová stejně");
  w = loadApp("", { "samovy-minihry-pin": { salt: 123, hash: null } });
  $(w, "parent-btn").click();
  await enterPin(w, PIN);
  check("A2-P15", "PIN záznam špatného tvaru (objekt) nespadne, reset cesta dostupná",
    visible(w, "screen-pin") && visible(w, "pin-forgot") &&
    $(w, "pin-msg").textContent.includes("nesedí"),
    "enter režim, špatný PIN hláška, Zapomněl jsem PIN viditelné");

  /* zámek do daleké budoucnosti + zámek bez PINu */
  w = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-pin-lock": { fails: 0, until: Date.now() + 10 * 365 * 864e5 } });
  $(w, "parent-btn").click();
  const farLocked = $$(w, "#keypad .key")
    .filter(k => k.textContent).every(k => k.disabled);
  $(w, "pin-forgot").click();
  $(w, "pin-wipe-btn").click();
  $(w, "pin-reset-yes").click();
  $(w, "pin-reset-yes").click();
  check("A2-P16", "zámek do daleké budoucnosti: únik přes reset zapomenutého PINu",
    farLocked && visible(w, "screen-home") &&
    w.localStorage.getItem("samovy-minihry-pin") === null,
    "klávesnice zamčená, reset dostupný i během pauzy");
  w = loadApp("", { "samovy-minihry-pin-lock":
    { fails: 0, until: Date.now() + 60000 } });
  $(w, "parent-btn").click();
  info("A2-P17", "pauza bez existujícího PINu blokuje i první nastavení",
    "titulek „" + $(w, "pin-title").textContent +
    "“, klávesnice disabled=" +
    $$(w, "#keypad .key").filter(k => k.textContent).every(k => k.disabled) +
    ", Zapomněl jsem PIN skryté=" + !visible(w, "pin-forgot") +
    " (dosažitelné jen poškozením LS / smazáním PINu v jiné záložce během pauzy)");

  /* skrytá DOM tlačítka bez PINu */
  w = loadApp("", richSeed);
  const capHidden = captureExport(w);
  $(w, "backup-export").click();
  await sleep(20);
  const hiddenExport = !!capHidden.blob;
  capHidden.restore();
  const gameIdx = w.SAMOVY_MINIHY.games.findIndex(g => g.id === "tukni");
  /* 0.16.0 odložený render rodičů: skrytý přepínač nemusí existovat */
  const hiddenGameBtn = $$(w, "#parent-games .toggle")[gameIdx];
  if (hiddenGameBtn) hiddenGameBtn.click();
  const hiddenGameToggle =
    (lsObj(w, "samovy-minihry-hry") || {}).tukni === false;
  const soundToggle = w.document.querySelector(
    '#parent-sound-settings .toggle[data-setting="sound"]');
  const soundBefore = lsObj(w, "samovy-minihry-nastaveni").sound;
  if (soundToggle) soundToggle.click();
  const hiddenSettingToggle =
    lsObj(w, "samovy-minihry-nastaveni").sound !== soundBefore;
  $(w, "creations-delete-all").click();
  $(w, "creations-delete-yes").click();
  const hiddenCreationsDelete =
    w.localStorage.getItem("samovy-minihry-vytvory") === null;
  $(w, "pin-change").click();
  const hiddenPinChange = visible(w, "screen-pin") &&
    $(w, "pin-title").textContent.includes("nový PIN");
  check("A2-P18", "CHYBA: skrytá rodičovská tlačítka jdou aktivovat bez PINu (DOM click)",
    !hiddenExport && !hiddenGameToggle && !hiddenSettingToggle &&
    !hiddenCreationsDelete && !hiddenPinChange,
    "reprodukce bez zadání PINu, rodičovská obrazovka hidden: export blob=" +
    hiddenExport + ", vypnutí hry=" + hiddenGameToggle +
    ", přepnutí nastavení=" + hiddenSettingToggle +
    ", smazání výtvorů=" + hiddenCreationsDelete +
    ", změna PINu otevřena=" + hiddenPinChange +
    " — handlery nekontrolují autorizaci; dítě ťukáním se tam nedostane (display:none), ale chybí auth příznak v handlerech jako obrana do hloubky");

  /* otevřená rodičovská relace vs jiná záložka */
  w = loadApp("", richSeed);
  await openParent(w, PIN);
  w.localStorage.removeItem("samovy-minihry-pin"); /* reset v jiné záložce */
  const capStale = captureExport(w);
  $(w, "backup-export").click();
  await sleep(20);
  const staleExport = !!capStale.blob;
  capStale.restore();
  check("A2-P19", "CHYBA (nízká): otevření rodiče nemají timeout ani revalidaci PINu",
    !staleExport,
    "reprodukce: po smazání PINu v jiné záložce otevřená rodičovská obrazovka dál exportuje (blob=" +
    staleExport + "); reload/Zpět bránu obnoví (A2-P11)");

  /* konzole / vlastník zařízení — poctivá hranice */
  w = loadApp("", richSeed);
  const consoleShow = (w.show("parent"), visible(w, "screen-parent"));
  const consoleMake = !!w.SAMOVY_MINIHY.backup.make();
  w.openPin("change");
  const consoleChange = $(w, "pin-title").textContent.includes("nový PIN");
  w.localStorage.removeItem("samovy-minihry-pin");
  w.openParentGate();
  const consoleSetup = $(w, "pin-title").textContent.includes("Nastav PIN");
  const bruteStart = Date.now();
  let bruteFound = null;
  for (let i = 0; i < 10000; i++) {
    const p = String(i).padStart(4, "0");
    if (crypto.createHash("sha256").update(PIN_SALT + ":" + p)
        .digest("hex") === PIN_HASH) { bruteFound = p; break; }
  }
  info("A2-P20", "konzole/devtools: klientská ochrana není serverová (co jde a co nejde)",
    "jde: show('parent')=" + consoleShow +
    ", SAMOVY_MINIHY.backup.make()=" + consoleMake +
    ", openPin('change')=" + consoleChange +
    ", smazat pin z localStorage → setup=" + consoleSetup +
    ", offline brute-force hashe našel PIN " + bruteFound + " za " +
    (Date.now() - bruteStart) + " ms (4 číslice, rychlý SHA-256, sůl v LS)" +
    "; nejde bez zásahu do stavu: startGame vypnuté hry (A2-V04), " +
    "import neplatné zálohy (A2-Z16..Z21), PIN v exportu (A2-Z06). " +
    "PIN je bariéra pro dítě v UI, ne šifrování ani ochrana před vlastníkem zařízení");

  /* ================= Vypínání her ================= */
  w = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-pokrok": { pexeso: 4 } });
  await openParent(w, PIN);
  const pexIdx = w.SAMOVY_MINIHY.games.findIndex(g => g.id === "pexeso");
  $$(w, "#parent-games .toggle")[pexIdx].click();
  const savedOff = (lsObj(w, "samovy-minihry-hry") || {}).pexeso === false;
  $(w, "parent-back").click();
  const homeWithout = $$(w, ".game-card").length === 38 &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-PEXESO"]');
  const seedOff = {};
  for (let i = 0; i < w.localStorage.length; i++) {
    const k = w.localStorage.key(i); seedOff[k] = w.localStorage.getItem(k);
  }
  const wOffReload = loadApp("", seedOff);
  check("A2-V01", "vypnutí hry: zmizí z Domů, uloží se, drží po reloadu",
    savedOff && homeWithout &&
    $$(wOffReload, ".game-card").length === 38,
    "38 karet, Pexeso chybí i po reloadu");
  const varPexeso = w.SAMOVY_MINIHY.variations.pexeso[0].id;
  const tukniVarIds = w.SAMOVY_MINIHY.variations.tukni.map(v => v.id);
  const varForeign = w.SAMOVY_MINIHY.variations.pexeso
    .map(v => v.id).find(id => !tukniVarIds.includes(id));
  const urlOff1 = loadApp("?hra=pexeso", seedOff);
  const urlOff2 = loadApp("?hra=pexeso&variace=" + varPexeso, seedOff);
  const urlOn = loadApp("?hra=tukni&variace=" + varTukni, seedOff);
  const urlBadVar = loadApp("?hra=tukni&variace=neexistuje", seedOff);
  const urlOtherVar = loadApp("?hra=tukni&variace=" + varForeign, seedOff);
  check("A2-V02", "přímé URL/uložený odkaz na vypnutou hru i variaci zablokován",
    visible(urlOff1, "screen-home") && !visible(urlOff1, "screen-game") &&
    visible(urlOff2, "screen-home") && !visible(urlOff2, "screen-game") &&
    visible(urlOn, "screen-game") &&
    visible(urlBadVar, "screen-game") &&
    $$(urlBadVar, ".var-card[data-variation]").length === 22 &&
    $$(urlOtherVar, ".var-card[data-variation]").length === 22,
    "?hra=pexeso i s variací → Domů; zapnutá hra s variací běží; neplatná/cizí variace → výběr 22 variací");
  check("A2-V03", "výběr variací vypnuté hry z Domů nedostupný",
    !$$(wOffReload, ".game-card").some(c =>
      c.dataset.catalog === "SYN-MINIHY-GAME-PEXESO"),
    "karta chybí, není co ťuknout (přímé URL kryje A2-V02)");

  /* Hrát znovu po vypnutí v téže relaci */
  w = loadApp("?hra=tukni&variace=" + varTukni,
    { "samovy-minihry-pin": PIN_REC });
  const finished1 = solveChoices(w);
  $(w, "home-btn").click();
  await openParent(w, PIN);
  const tukIdx = w.SAMOVY_MINIHY.games.findIndex(g => g.id === "tukni");
  $$(w, "#parent-games .toggle")[tukIdx].click();
  $(w, "parent-back").click();
  $(w, "again-btn").click(); /* skryté tlačítko z obrazovky Hotovo */
  const againBlocked = !visible(w, "screen-game") &&
    visible(w, "screen-home");
  w.startGame("tukni", varTukni); /* přímé volání funkce */
  const directBlocked = !visible(w, "screen-game");
  check("A2-V04", "Hrát znovu i přímé startGame po vypnutí v téže relaci zablokováno",
    finished1 && againBlocked && directBlocked,
    "startGame kontroluje enabledGames, ne jen schovanou kartu");

  /* stale relace: jiná záložka vypne, tahle dál hraje */
  w = loadApp("?hra=tukni&variace=" + varTukni,
    { "samovy-minihry-pin": PIN_REC });
  solveChoices(w);
  const hryStale = lsObj(w, "samovy-minihry-hry") || {};
  hryStale.tukni = false;
  w.localStorage.setItem("samovy-minihry-hry", JSON.stringify(hryStale));
  w.dispatchEvent(new w.StorageEvent("storage",
    { key: "samovy-minihry-hry", newValue: JSON.stringify(hryStale) }));
  $(w, "again-btn").click();
  const staleAgain = visible(w, "screen-game");
  const progressBeforeStale =
    (lsObj(w, "samovy-minihry-pokrok") || {}).tukni || 0;
  const staleFinished = solveChoices(w);
  const progressAfterStale =
    (lsObj(w, "samovy-minihry-pokrok") || {}).tukni || 0;
  check("A2-V05", "CHYBA: stará relace — Hrát znovu po vypnutí v jiné záložce běží a započítá pokrok",
    !staleAgain,
    "reprodukce: LS hry.tukni=false + storage event, again-btn přesto spustil hru=" +
    staleAgain + ", dohráno=" + staleFinished + ", pokrok " +
    progressBeforeStale + "→" + progressAfterStale +
    " — chybí storage listener / znovunačtení enabledGames ve startGame");
  const wStaleHome = loadApp("", { "samovy-minihry-pin": PIN_REC });
  const hry2 = {}; hry2.pexeso = false;
  wStaleHome.localStorage.setItem("samovy-minihry-hry", JSON.stringify(hry2));
  wStaleHome.document.querySelector(
    '[data-catalog="SYN-MINIHY-GAME-PEXESO"]').click();
  const staleCard = visible(wStaleHome, "screen-game");
  const wStalePicker = loadApp("?hra=pexeso",
    { "samovy-minihry-pin": PIN_REC });
  wStalePicker.localStorage.setItem("samovy-minihry-hry",
    JSON.stringify(hry2));
  const varCard = wStalePicker.document.querySelector(
    ".var-card[data-variation]");
  if (varCard) varCard.click();
  const stalePicker = visible(wStalePicker, "screen-game") &&
    !wStalePicker.document.querySelector(".var-card[data-variation]");
  const wDuring = loadApp("?hra=tukni&variace=" + varTukni,
    { "samovy-minihry-pin": PIN_REC });
  wDuring.localStorage.setItem("samovy-minihry-hry",
    JSON.stringify({ tukni: false }));
  const duringFinished = solveChoices(wDuring);
  check("A2-V06", "CHYBA: stale karta Domů / výběr variace / vypnutí během hraní",
    !staleCard && !stalePicker && !duringFinished,
    "reprodukce: karta po LS vypnutí otevřela hru=" + staleCard +
    ", variace ze stale pickeru spustila hru=" + stalePicker +
    ", rozehraná hra po vypnutí dohrána a započítána=" + duringFinished +
    " (v téže relaci rodič hru během hraní vypnout nemůže — rodiče jsou jen z Domů, exit hru ukončí)");

  /* reload ve hře */
  const wReloadGame = loadApp("?hra=pexeso", seedOff);
  const wReloadNoParam = loadApp("", seedOff);
  check("A2-V07", "reload ve hře: odkaz na vypnutou hru → Domů, bez parametru žádná obnova relace",
    visible(wReloadGame, "screen-home") &&
    visible(wReloadNoParam, "screen-home") &&
    !visible(wReloadNoParam, "screen-game"),
    "žádný uložený stav rozehrané hry se neobnovuje");

  /* poslední zapnutá hra */
  const onlyTukni = {};
  loadApp("").SAMOVY_MINIHY.games.forEach(g =>
    onlyTukni[g.id] = g.id === "tukni");
  w = loadApp("", { "samovy-minihry-pin": PIN_REC,
    "samovy-minihry-hry": onlyTukni });
  await openParent(w, PIN);
  const snapLast = snap(w);
  $$(w, "#parent-games .toggle")[tukIdx].click();
  const lastNote = $(w, "parent-note").textContent;
  const lastKept = snap(w) === snapLast &&
    $$(w, "#parent-games .toggle")[tukIdx].getAttribute("aria-pressed") === "true";
  $$(w, "#parent-games .toggle")[pexIdx].click(); /* zapnout Pexeso */
  $$(w, "#parent-games .toggle")[tukIdx].click(); /* teď Tukni vypnout jde */
  const nowOff = (lsObj(w, "samovy-minihry-hry") || {}).tukni === false;
  check("A2-V08", "aspoň jedna hra zapnutá: vypnutí poslední odmítnuto",
    lastKept && lastNote.length > 0 && nowOff,
    "hláška „" + lastNote + "“, LS beze změny; po zapnutí jiné hry vypnutí projde");

  /* pokrok a galerie vypnuté hry */
  w = loadApp("", { ...richSeed });
  await openParent(w, PIN);
  const galleryCards = $$(w, "#parent-gallery .creation").length;
  check("A2-V09", "pokrok vypnuté hry zachován, výtvory vypnuté creative hry v galerii",
    rich.data.progress.pexeso === 2 && galleryCards === 1,
    "pexeso vypnuté s pokrokem 2 v záloze; kreslení v galerii rodičů (vypnutí hry nemaže data)");

  /* všechny vypnuté / poškozený stav v LS */
  const allFalse = {};
  w.SAMOVY_MINIHY.games.forEach(g => allFalse[g.id] = false);
  const wAllFalse = loadApp("", { "samovy-minihry-hry": allFalse });
  const allFalseCards = $$(wAllFalse, ".game-card").length;
  const allFalseExportParse = !!wAllFalse.SAMOVY_MINIHY.backup
    .parseText(JSON.stringify(wAllFalse.SAMOVY_MINIHY.backup.make()));
  check("A2-V10", "CHYBA: všechny hry vypnuté v localStorage → prázdné Domů, vlastní export nejde importovat",
    allFalseCards > 0 && allFalseExportParse,
    "reprodukce: LS hry všechny false → karet=" + allFalseCards +
    ", export parse=" + allFalseExportParse +
    " — invariant „aspoň jedna“ platí v přepínači a importu, ne při načtení stavu");
  const corruptCases = [
    ["hry=null", { "samovy-minihry-hry": "null" }],
    ["hry=\"abc\"", { "samovy-minihry-hry": '"abc"' }],
    ["pokrok=null", { "samovy-minihry-pokrok": "null" }],
    ["nastaveni=null", { "samovy-minihry-nastaveni": "null" }]
  ];
  const corruptResults = corruptCases.map(([caseName, seed]) => {
    const wx = loadApp("", seed);
    return caseName + ": hook=" + !!wx.SAMOVY_MINIHY +
      ", karet=" + $$(wx, ".game-card").length;
  });
  check("A2-V11", "CHYBA: poškozené typy stavu v localStorage zabijí celou aplikaci",
    corruptResults.every(r => r.includes("hook=true")),
    "reprodukce: " + corruptResults.join(" | ") +
    " — storeGet vrací cokoli z JSON, kód pak přiřazuje/čte vlastnosti null/řetězce a script spadne před vykreslením");
  const wWeirdEnabled = loadApp("", { "samovy-minihry-hry":
    { pexeso: "false", tukni: 0, sifry: null } });
  info("A2-V12", "vypíná jen přesné false; chybějící klíče = zapnuto",
    "hry {pexeso:\"false\",tukni:0,sifry:null} → karet=" +
    $$(wWeirdEnabled, ".game-card").length +
    " (36 = vše zapnuté; import zálohy je přísnější a ne-bool odmítne, A2-Z19)");

  /* ================= souhrn ================= */
  const pass = results.filter(r => r.status === "PASS").length;
  const fail = results.filter(r => r.status === "FAIL");
  const infos = results.filter(r => r.status === "INFO").length;
  console.log("\nSOUHRN A2: PASS " + pass + " / FAIL " + fail.length +
    " / INFO " + infos + " / celkem " + results.length);
  if (fail.length)
    console.log("FAIL: " + fail.map(r => r.id).join(", "));
  windows.forEach(win => { try { win.close(); } catch (e) {} });
  process.exit(fail.length ? 1 : 0);
})().catch(err => {
  console.error("HARNESS CHYBA:", err && err.stack || err);
  process.exit(2);
});
