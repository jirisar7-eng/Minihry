/* Samovy minihry 0.12.0 — testovací etapa A3 (proti dist/):
   lokalizace CZ/SK, přístupnost, zvuk, offline/síť, zátěž.
   Spuštění: node tests/etapa-lokalizace-pristupnost.js
   (jednou předtím: npm install — používá jen jsdom z devDependencies;
   měření v headless Chromium běží, jen když se najde binárka prohlížeče,
   jinak se hlásí NOT TESTED.)
   Hry se ovládají přes DOM jako dítě/rodič. Jediné háčky jsou
   window.SAMOVY_MINIHY (katalog, texty, nastavení, speak, záloha, galerie).
   Návratový kód 1 = aspoň jeden FAIL (chyby se neopravují tady,
   opraví je integrační krok; baseline je tests/run-tests.js). */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
const SW = fs.readFileSync(path.join(ROOT, "dist", "sw.js"), "utf8");
const MANIFEST = JSON.parse(
  fs.readFileSync(path.join(ROOT, "dist", "manifest.webmanifest"), "utf8"));
/* Bez inline obrázků: statická analýza nesmí chytat falešné shody v base64. */
const HTML_NODATA = HTML.replace(/data:image\/[^"']+/g, "data:");

const results = [];
function record(id, name, status, detail) {
  results.push({ id, name, status, detail: detail || "" });
  console.log(status.padEnd(11) + id + " " + name +
    (detail ? " — " + detail : ""));
}
function check(id, name, cond, detail) {
  record(id, name, cond ? "PASS" : "FAIL", detail);
  return !!cond;
}
function info(text) { console.log("  INFO     " + text); }
function notTested(id, name, detail) { record(id, name, "NOT TESTED", detail); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = (w, id) => w.document.getElementById(id);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (w, id) => !$(w, id).classList.contains("hidden");

function loadApp(search, seed, setup, opts) {
  opts = opts || {};
  const vc = new VirtualConsole();
  const errors = [];
  vc.on("jsdomError", e =>
    errors.push(String((e.detail && e.detail.message) || e.message || e)));
  const dom = new JSDOM(HTML, {
    url: "https://example.test/index.html" + (search || ""),
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (!opts.realTimers) {
        /* Časovače běží hned: pochvaly a přechody kol nečekají 950 ms. */
        window.setTimeout = fn => { fn(); return 1; };
        window.clearTimeout = () => {};
      }
      window.scrollTo = () => {};
      /* jsdom nemá crypto.subtle; prohlížeč na https ano. Bez něj by
         PIN (PBKDF2) běžel pomalou záložní cestou — ta se testuje
         zvlášť v 0.12.0 sekci run-tests.js. */
      Object.defineProperty(window, "crypto",
        { value: require("crypto").webcrypto, configurable: true });
      if (seed) for (const [k, v] of Object.entries(seed))
        window.localStorage.setItem(k,
          typeof v === "string" ? v : JSON.stringify(v));
      if (setup) setup(window);
    }
  });
  dom.window.__errors = errors;
  return dom.window;
}
function mockSpeech(window, voices) {
  window.__spoken = [];
  window.__speechCancels = 0;
  window.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  window.speechSynthesis = {
    speak(u) {
      window.__spoken.push({
        text: u.text, lang: u.lang,
        voiceLang: u.voice ? u.voice.lang : null });
    },
    cancel() { window.__speechCancels++; },
    getVoices() {
      return voices || [{ lang: "cs-CZ" }, { lang: "sk-SK" }];
    }
  };
}
function mockAudio(window) {
  window.__audio = { contexts: 0, osc: [], noise: 0, gainPeaks: [],
                     explicitStops: 0, scheduledStops: 0 };
  class Param {
    constructor(v, isGain) { this.value = v || 0; this.isGain = !!isGain; }
    setValueAtTime(v) { this.value = v; }
    exponentialRampToValueAtTime(v) {
      this.value = v;
      if (this.isGain && v > 0.001) window.__audio.gainPeaks.push(v);
    }
  }
  class Node { connect() {} disconnect() {} }
  class Osc extends Node {
    constructor() {
      super(); this.type = "sine"; this.frequency = new Param(440);
    }
    start() {
      window.__audio.osc.push(
        { type: this.type, freq: this.frequency.value });
    }
    /* stop(budoucí čas) je naplánovaný konec tónu, ne okamžité zastavení;
       onended smí přijít až tehdy. stop() bez času = stopSounds(). */
    stop(when) {
      if (when === undefined) {
        window.__audio.explicitStops++;
        if (this.onended) this.onended();
      } else window.__audio.scheduledStops++;
    }
  }
  class BufSrc extends Node {
    start() { window.__audio.noise++; }
    stop(when) {
      if (when === undefined) {
        window.__audio.explicitStops++;
        if (this.onended) this.onended();
      } else window.__audio.scheduledStops++;
    }
  }
  window.AudioContext = class {
    constructor() {
      window.__audio.contexts++;
      this.currentTime = 0; this.sampleRate = 44100;
      this.state = "running"; this.destination = new Node();
    }
    createGain() {
      const n = new Node(); n.gain = new Param(1, true); return n;
    }
    createOscillator() { return new Osc(); }
    createBuffer(ch, len) {
      return { getChannelData: () => new Float32Array(len) };
    }
    createBufferSource() { return new BufSrc(); }
    createBiquadFilter() {
      const n = new Node();
      n.type = "lowpass"; n.frequency = new Param(800);
      n.Q = new Param(1); return n;
    }
    createDynamicsCompressor() { return new Node(); }
    resume() {}
  };
}
async function enterPin(w, pin) {
  if ($(w, "screen-pin").classList.contains("hidden")) {
    const locked = w.document.querySelector(".pmi-locked");
    if (locked) locked.click();
  }
  for (const d of pin) {
    const key = $$(w, "#keypad .key").find(k => k.textContent === d);
    if (key) key.click();
  }
  for (let i = 0; i < 40; i++) {
    await sleep(50);
    const par = w.document.getElementById("screen-parent");
    const msg = w.document.getElementById("pin-msg");
    const live = w.document.getElementById("pin-live");
    if (par && !par.classList.contains("hidden") &&
        w.document.getElementById("screen-pin").classList.contains("hidden")) return;
    if (msg && msg.textContent.length > 0) return;
    if (live && /0/.test(live.textContent) &&
        w.document.getElementById("pin-title").textContent !== "Zadej PIN")
      return;
  }
}
function visibleText(w, root) {
  const out = [];
  const walker = w.document.createTreeWalker(
    root, w.NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    let el = n.parentElement, hidden = false;
    while (el && el !== root.parentElement) {
      if (el.classList && el.classList.contains("hidden")) {
        hidden = true; break;
      }
      el = el.parentElement;
    }
    if (!hidden && n.textContent.trim()) out.push(n.textContent.trim());
  }
  root.querySelectorAll("[aria-label]").forEach(el => {
    if (!el.closest(".hidden"))
      out.push(el.getAttribute("aria-label"));
  });
  return out.join(" ");
}
/* Jednoznačná slova druhého jazyka (sdílená slova typu obrázky/košík/
   záloha/nahlas/vyber si sem záměrně nepatří — jsou v obou jazycích). */
const CS_MARKERS = ["který", "která", "které", "kterou", "kteří", "najdi",
  "obrázek", "správně", "správný", "správná", "správné", "správnou",
  "špatně", "špatný", "špatná", "znovu", "domů", "rodiče", "rodičů",
  "děti", "dítě", "zahrajeme", "žádný", "žádná", "spěch", "kolik",
  "dospělým", "dospělý", "první", "větší", "reklam", "ukončit", "zpět",
  "zvládl", "přesně", "výborně", "skvělé", "skvělý", "zkus", "patří",
  "nepatří", "počítej", "spočítej", "další", "vlevo", "nahoru", "dolů",
  "nápověda", "nápovědy", "odpočiň", "pokračovat", "odpověď", "příběh",
  "zvířátka", "zvířátko", "počasí", "obchůdek", "kouzelník", "velký",
  "porovnávej", "velikost", "množství", "dělá", "právě", "poskládej",
  "dílků", "dílky", "rozlušti", "mincemi", "písmena", "věci", "poledne",
  "třídění", "vybarvi", "rozdíly", "druhém", "stín", "začíná", "tohle",
  "seřaď", "jedničky", "tlačítko", "nastavení", "přístupnost",
  "obtížnost", "uložit", "obnovit", "souboru", "ještě", "jednou",
  "zapomněl", "změnit", "předčítání", "zvětšený", "méně", "více",
  "můžeš", "musíš", "líbí", "dobře", "pomalu", "slyšíš", "poslouchej",
  "podívej", "řekni", "najdeš", "témata", "známá", "překvap", "hraje",
  "hrajeme", "písmenka", "barva", "barvy", "barevná", "žlutá", "žlutý",
  "hnědá", "růžová", "ťukej"];
const SK_MARKERS = ["ktorý", "ktorá", "ktoré", "ktorú", "nájdi",
  "obrázok", "správne", "správny", "správna", "správnu", "znova",
  "rodičia", "rodičov", "deti", "dieťa", "zahráme", "žiadny", "žiadna",
  "zhon", "koľko", "dospelým", "dospelý", "prvé", "prvý", "väčší",
  "väčšia", "reklám", "ukončiť", "späť", "zvládol", "presne", "výborne",
  "skvelé", "skvelý", "skús", "patrí", "nepatrí", "počítaj", "spočítaj",
  "ďalší", "ďalšia", "ďalšie", "vľavo", "nápoveda", "nápovedy",
  "oddýchni", "pokračovať", "odpoveď", "príbeh", "zvieratká",
  "zvieratko", "počasie", "obchodík", "kúzelník", "veľký",
  "porovnávaj", "veľkosť", "množstvo", "robí", "práve", "poskladaj",
  "dielikov", "dieliky", "rozlúšti", "mincami", "písmená", "veci",
  "poludnie", "triedenie", "vyfarbi", "rozdiely", "druhom", "tieň",
  "začína", "zoraď", "jednotky", "tlačidlo", "nastavenia",
  "prístupnosť", "uložiť", "obnoviť", "súboru", "ešte", "zabudol",
  "zmeniť", "predčítanie", "zväčšený", "menej", "viac", "môžeš",
  "musíš", "páči", "dobre", "pomaly", "rýchlo", "počuješ", "počúvaj",
  "pozri", "povedz", "nájdeš", "témy", "známe", "prekvap", "hrá",
  "hráme", "písmenká", "farba", "farby", "farebná", "žltá", "žltý",
  "hnedá", "ružová", "ťukaj", "áno", "podľa"];
function markerHits(text, markers) {
  return markers.filter(word => new RegExp(
    "(^|[^\\p{L}])" + word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
    "([^\\p{L}]|$)", "iu").test(text));
}
function flatStrings(obj, prefix, out) {
  out = out || {}; prefix = prefix || "";
  for (const [k, v] of Object.entries(obj)) {
    const q = prefix ? prefix + "." + k : k;
    if (v && typeof v === "object" && !Array.isArray(v))
      flatStrings(v, q, out);
    else if (Array.isArray(v))
      v.forEach((x, i) => { out[q + "[" + i + "]"] = x; });
    else out[q] = v;
  }
  return out;
}
function startViaHome(w, game) {
  const card = w.document.querySelector(
    '.game-card[data-catalog="SYN-MINIHY-GAME-' +
    game.id.toUpperCase() + '"]');
  if (!card) return false;
  card.click();
  return visible(w, "screen-game");
}

/* ================= Offline / síť (staticky) ================= */
function staticOffline() {
  console.log("\nOffline / síť (statická analýza):");
  const urls = HTML_NODATA.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  const external = urls.filter(u =>
    u !== "https://zachranar.tatovacesta.cz/" &&
    u !== "https://zachranar.tatovacesta.cz" &&
    u !== "http://www.w3.org/2000/svg" &&
    u !== "https://…" && u !== "http://localhost" &&
    u !== "https://soubory.tatovacesta.cz/samovy-minihry/metadata.json" &&
    u !== "https://soubory.tatovacesta.cz/samovy-minihry/");
  check("A3-O01",
    "externí URL jen odkaz v rodičích (+ xmlns SVG, není síť)",
    external.length === 0 &&
      urls.filter(u => u === "https://zachranar.tatovacesta.cz/")
        .length === 1 &&
      /id="p-sam-link"[^>]*target="_blank"[^>]*rel="noopener"/
        .test(HTML_NODATA),
    "URL v dist/index.html: " + [...new Set(urls)].join(", "));
  const netApis = ["XMLHttpRequest", "WebSocket",
    "EventSource", "sendBeacon", "new\\s+RTCPeerConnection"];
  const netHits = netApis.filter(p =>
    new RegExp(p).test(HTML_NODATA));
  const fetchCount = (HTML_NODATA.match(/fetch\s*\(/g) || []).length;
  check("A3-O02", "dist/index.html: fetch jen třikrát (syncFetch/idFetch za PINem, updater bez PINu, 0.19.7), žádný XHR/WebSocket/SSE/beacon",
    netHits.length === 0 && fetchCount === 3 &&
    HTML_NODATA.includes("function syncFetch") &&
    HTML_NODATA.includes("function idFetch"),
    netHits.join(", ") || "fetch=" + fetchCount);
  const sensorApis = ["getUserMedia", "mediaDevices", "geolocation",
    "google-analytics", "adsbygoogle", "\\bgtag\\b", "<iframe",
    "<script[^>]+src\\s*=", "@import"];
  const sensorHits = sensorApis.filter(p =>
    new RegExp(p, "i").test(HTML_NODATA));
  check("A3-O03",
    "žádný mikrofon/kamera/poloha, analytika, reklamy ani externí skripty",
    sensorHits.length === 0, sensorHits.join(", ") || "0 výskytů");
  const shell = (SW.match(/APP_SHELL = \[([\s\S]*?)\]/) || [])[1] || "";
  const shellItems = [...shell.matchAll(/"([^"]+)"/g)].map(m => m[1]);
  check("A3-O04",
    "sw.js: precache jen vlastní shell, fetch jen GET a stejný origin",
    shellItems.length > 0 &&
      shellItems.every(i => i.startsWith("./")) &&
      /request\.method !== "GET"/.test(SW) &&
      /url\.origin !== self\.location\.origin/.test(SW) &&
      /caches\.match\("\.\/index\.html"/.test(SW),
    "APP_SHELL: " + shellItems.join(", "));
  const manifestUrls = JSON.stringify(MANIFEST)
    .match(/https?:\/\//g) || [];
  check("A3-O05", "manifest: jen lokální start/scope/ikony",
    manifestUrls.length === 0 &&
      MANIFEST.start_url === "./index.html" &&
      MANIFEST.icons.every(i => !/https?:/.test(i.src)),
    "lang=" + MANIFEST.lang + " name=" + MANIFEST.name +
      " (manifest je staticky jen CS — viz evidence)");
  const lsKeys = [...new Set(
    HTML_NODATA.match(/samovy-minihry-(?:lang|vek|hry|pokrok-variace|pokrok|posledni-variace|nastaveni|kola|vytvory|pin-lock|pin|family-id|device-id)/g) || [])].sort();
  check("A3-O06",
    "PIN nikam neodchází; síť jen sync a účet rodiče za PINem, updater bez PINu (0.19.7)",
    netHits.length === 0 && fetchCount === 3 &&
    HTML_NODATA.includes("tombstones:[]") &&
      /new Blob\(\[text\]/.test(HTML_NODATA) &&
      (HTML_NODATA.match(/clipboard\.writeText/g) || []).length >= 1,
    "localStorage klíče: " + lsKeys.join(", ") +
      "; clipboard jen kopírování sync ID na ťuknutí rodiče");
}

/* ================= Přístupnost: CSS staticky ================= */
function cssRules() {
  const css = (HTML.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || "";
  const rules = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/\s+/g, " ").trim()
      .replace(/^.*\/\*.*?\*\/\s*/, "");
    if (sel.startsWith("@")) continue;
    rules.push({ sel, body: m[2] });
  }
  return { css, rules };
}
function staticCss() {
  console.log("\nPřístupnost (CSS staticky):");
  const { css, rules } = cssRules();
  const fontRules = [];
  for (const r of rules) {
    const m = r.body.match(/font-size:([\d.]+)px/);
    if (m) fontRules.push({ sel: r.sel, px: parseFloat(m[1]) });
  }
  const under15 = fontRules.filter(r => r.px < 15);
  const secondary = fontRules.filter(r => r.px >= 15 && r.px < 17);
  check("A3-P01", "žádné písmo pod 15 px v celém CSS",
    under15.length === 0,
    under15.map(r => r.sel + "=" + r.px).join("; ") ||
      fontRules.length + " pravidel s font-size");
  info("vedlejší text 15–16 px (výjimky z dětských 17 px): " +
    secondary.map(r => r.sel + " " + r.px + "px").join("; "));
  const primary = {
    "body": 17, ".hero p": 17, ".age-btn": 18,
    ".game-card .gc-name": 18, ".game-title": 23, ".exit-btn": 17,
    ".task-text": 21, ".feedback": 19, ".choice .choice-label": 19,
    ".var-card": 18, ".done-card p": 18, ".sound-note": 18,
    ".clue-box": 20, ".world-why": 19, ".bubble .bubble-label": 17,
    ".rhythm-status": 19, ".help-btn": 17
  };
  const primaryBad = [];
  for (const [sel, min] of Object.entries(primary)) {
    const rule = fontRules.filter(r =>
      r.sel.split(",").map(s => s.trim()).includes(sel));
    const px = rule.length ? Math.min(...rule.map(r => r.px)) : null;
    if (px === null || px < min)
      primaryBad.push(sel + "=" + px + " (čekáno ≥" + min + ")");
  }
  check("A3-P02", "dětský primární text ≥17 px (zadání, odpovědi, ovládání)",
    primaryBad.length === 0, primaryBad.join("; ") ||
      Object.keys(primary).length + " selektorů ověřeno");
  const animations = [...css.matchAll(/animation:([^;}]+)/g)]
    .map(m => m[1].trim());
  check("A3-P08a",
    "animace jen pomalé vznášení bublin; klidný/omezený pohyb ji vypne",
    animations.every(a => a === "none !important" ||
        /^bubbleFloat 7s/.test(a) || a === "none") &&
      /body\.calm \*\{transition:none !important;animation:none !important\}/
        .test(css) &&
      /body\.reduce-motion \*\{transition:none !important;animation:none !important\}/
        .test(css) &&
      /@media \(prefers-reduced-motion:reduce\)/.test(css),
    "animation: " + [...new Set(animations)].join(" | "));
  check("A3-P12a", "viditelný focus (button:focus-visible outline)",
    /button:focus-visible\{outline:3px solid/.test(css));
  const smallCss = rules.filter(r => {
    const m = r.body.match(/min-height:([\d.]+)px/);
    return m && parseFloat(m[1]) < 48 &&
      /cell|btn|choice|card|toggle|key|swatch|tile|pad|stone|coin/.test(r.sel);
  }).map(r => r.sel + " " +
    r.body.match(/min-height:([\d.]+)px/)[1] + "px");
  info("CSS min-height pod 48 px u interaktivních prvků: " +
    (smallCss.join("; ") || "žádné") +
    " (skutečnou velikost měří Chromium A3-P04/P05)");
}

/* ============ Průchod všech her v jednom jazyce (DOM) ============ */
function traverse(w, lang) {
  const hook = w.SAMOVY_MINIHY;
  const data = { texts: [], pickerMissing: [], maxChoice: 0,
    choiceSolved: [], choiceFailed: [], exitBad: [], unnamed: [],
    taskBad: [], feedbacks: [], doneTexts: [], placeholderWhere: [] };
  data.texts.push(["home", visibleText(w, $(w, "screen-home"))]);
  for (const game of hook.games) {
    if (!startViaHome(w, game)) {
      data.exitBad.push(game.id + ": start"); continue;
    }
    const pickerText = visibleText(w, $(w, "screen-game"));
    data.texts.push([game.id + "/picker", pickerText]);
    for (const v of game.variations)
      if (!pickerText.includes(v.name[lang]))
        data.pickerMissing.push(game.id + "/" + v.id + "=" + v.name[lang]);
    const firstVar = $$ (w, ".var-card[data-variation]")[0];
    firstVar.click();
    const task = $(w, "task-text").textContent.trim();
    if (!task || $$(w, "#screen-game .task-text").length !== 1)
      data.taskBad.push(game.id);
    const exitBtn = $(w, "exit-btn");
    if (!visible(w, "screen-game") || exitBtn.closest(".hidden") ||
        !/Ukončit|Ukončiť/.test(exitBtn.textContent) ||
        $(w, "pause-btn").closest(".hidden") ||
        $(w, "hint-btn").closest(".hidden"))
      data.exitBad.push(game.id);
    $(w, "hint-btn").click();
    /* Vizuální nápověda zvukových her (👀) patří do sběru textů. */
    const clueBtn = $$(w, "#game-body .tool-btn")
      .find(b => b.textContent.includes("👀"));
    if (clueBtn) clueBtn.click();
    data.texts.push([game.id, visibleText(w, $(w, "screen-game"))]);
    const unnamed = $$(w, "#screen-game button")
      .filter(b => !b.closest(".hidden") &&
        !(b.textContent || "").trim() && !b.getAttribute("aria-label"));
    if (unnamed.length)
      data.unnamed.push(game.id + ":" +
        unnamed.map(b => b.className).join(","));
    if ($$(w, "#game-body .choice").length) {
      /* Výběrová hra: dohrát ťukáním, sbírat zadání/odpovědi/pochvaly/why. */
      const tried = new Set();
      for (let guard = 0; guard < 400 && !visible(w, "screen-done");
           guard++) {
        const nextBtn = w.document.querySelector(".world-next");
        if (nextBtn) {
          data.texts.push([game.id + "/why",
            visibleText(w, $(w, "screen-game"))]);
          nextBtn.click(); tried.clear(); continue;
        }
        const choices = $$(w, "#game-body .choice");
        if (choices.length > data.maxChoice) {
          data.maxChoice = choices.length;
          data.maxChoiceGame = game.id;
        }
        data.texts.push([game.id + "/round",
          $(w, "task-text").textContent + " | " +
          choices.map(c => c.getAttribute("aria-label")).join(", ")]);
        const fresh = choices.filter(c => !tried.has(c));
        if (!fresh.length) { tried.clear(); continue; }
        tried.add(fresh[0]); fresh[0].click();
        const fb = $(w, "feedback").textContent.trim();
        if (fb) data.feedbacks.push(fb);
        const why = w.document.querySelector(".world-why");
        if (why) data.texts.push([game.id + "/why", why.textContent]);
      }
      if (visible(w, "screen-done")) {
        data.choiceSolved.push(game.id);
        data.doneTexts.push($(w, "done-text").textContent);
        data.texts.push([game.id + "/done",
          visibleText(w, $(w, "screen-done"))]);
        $(w, "home-btn").click();
      } else {
        data.choiceFailed.push(game.id);
        $(w, "exit-btn").click();
      }
    } else {
      $(w, "exit-btn").click();
    }
    if (!visible(w, "screen-home"))
      data.exitBad.push(game.id + ": návrat domů");
  }
  for (const [where, text] of data.texts)
    if (/\{[^}]+\}/.test(text)) data.placeholderWhere.push(where);
  return data;
}

/* ================= Lokalizace ================= */
async function localization() {
  console.log("\nLokalizace CZ/SK:");
  const w0 = loadApp("");
  const hook = w0.SAMOVY_MINIHY, S = hook.strings;
  const ck = Object.keys(S.cs), sk = Object.keys(S.sk);
  check("A3-L01", "klíče STR cs/sk ve shodě (chybějící/přebývající)",
    ck.length === sk.length &&
      ck.every(k => k in S.sk) && sk.every(k => k in S.cs),
    "cs=" + ck.length + " sk=" + sk.length +
      " csOnly=" + ck.filter(k => !(k in S.sk)).join(",") +
      " skOnly=" + sk.filter(k => !(k in S.cs)).join(","));
  const cf = flatStrings(S.cs), sf = flatStrings(S.sk);
  const flatBad = [
    ...Object.keys(cf).filter(k => !(k in sf)),
    ...Object.keys(sf).filter(k => !(k in cf)),
    ...Object.keys(cf).filter(k => typeof cf[k] !== typeof sf[k]),
    ...Object.entries(cf).filter(([, v]) =>
      typeof v === "string" && !v.trim()).map(([k]) => "cs prázdné " + k),
    ...Object.entries(sf).filter(([, v]) =>
      typeof v === "string" && !v.trim()).map(([k]) => "sk prázdné " + k)
  ];
  check("A3-L02",
    "vnořené texty/pole ve shodě, typy stejné, nic prázdného",
    flatBad.length === 0,
    "plochých hodnot cs=" + Object.keys(cf).length +
      " sk=" + Object.keys(sf).length + " " + flatBad.join("; "));
  const nameBad = [];
  let varTotal = 0;
  for (const g of hook.games) {
    for (const field of ["name", "desc", "age"])
      for (const lang of ["cs", "sk"])
        if (!g[field][lang] || !g[field][lang].trim())
          nameBad.push(g.id + "." + field + "." + lang);
    varTotal += g.variations.length;
    for (const v of g.variations)
      for (const lang of ["cs", "sk"])
        if (!v.name[lang] || !v.name[lang].trim())
          nameBad.push(g.id + "/" + v.id + "." + lang);
  }
  check("A3-L03a", "názvy/popisy/věk 39 her a 582 variací v obou jazycích",
    hook.games.length === 39 && varTotal === 582 && nameBad.length === 0,
    "her=" + hook.games.length + " variací=" + varTotal + " " +
      nameBad.join("; "));
  const phBad = [];
  let phKeys = 0;
  for (const k of Object.keys(cf)) {
    const a = typeof cf[k] === "string"
      ? (cf[k].match(/\{[^}]+\}/g) || []).sort().join(",") : "";
    const b = typeof sf[k] === "string"
      ? (sf[k].match(/\{[^}]+\}/g) || []).sort().join(",") : "";
    if (a) phKeys++;
    if (a !== b) phBad.push(k + ": cs[" + a + "] sk[" + b + "]");
  }
  check("A3-L04", "zástupné proměnné {x} stejné v cs i sk pro každý klíč",
    phBad.length === 0,
    phKeys + " klíčů s placeholdery " + phBad.join("; "));
  const skCzechChars = Object.entries(sf)
    .filter(([, v]) => typeof v === "string" && /[řěůŘĚŮ]/.test(v))
    .map(([k]) => k);
  const csSlovakChars = Object.entries(cf)
    .filter(([, v]) => typeof v === "string" && /[ľäôŕĺĽÄÔŔĹ]/.test(v))
    .map(([k]) => k);
  const nameCharsBad = [];
  for (const g of hook.games) {
    const skTexts = [g.name.sk, g.desc.sk,
      ...g.variations.map(v => v.name.sk)];
    const csTexts = [g.name.cs, g.desc.cs,
      ...g.variations.map(v => v.name.cs)];
    if (skTexts.some(t => /[řěůŘĚŮ]/.test(t))) nameCharsBad.push(g.id + " sk");
    if (csTexts.some(t => /[ľäôŕĺĽÄÔŔĹ]/.test(t))) nameCharsBad.push(g.id + " cs");
  }
  check("A3-L05",
    "diakritika: v SK žádné ř/ě/ů, v CS žádné ľ/ä/ô/ŕ/ĺ (texty i názvy)",
    skCzechChars.length === 0 && csSlovakChars.length === 0 &&
      nameCharsBad.length === 0,
    [skCzechChars.join(","), csSlovakChars.join(","),
     nameCharsBad.join(",")].filter(Boolean).join(" ") || "čisté");
  const identical = Object.keys(cf).filter(k =>
    typeof cf[k] === "string" && cf[k] === sf[k] && cf[k].length > 2);
  const identicalBad = identical.filter(k =>
    markerHits(sf[k], CS_MARKERS).length ||
    markerHits(cf[k], SK_MARKERS).length);
  check("A3-L06",
    "shodné cs/sk řetězce neobsahují jednoznačné slovo druhého jazyka",
    identicalBad.length === 0,
    identical.length + " shodných (sdílené tvary typu Hotovo!/Pauza), " +
      "podezřelé: " + identicalBad.join(","));
  info("shodné řetězce k ručnímu posouzení rodilým mluvčím: " +
    identical.map(k => k + "=" + cf[k]).join("; "));

  /* Průchod všech 36 her v obou jazycích (picker, zadání, nápověda,
     u výběrových her i odpovědi/pochvaly/chyby/why/Hotovo). */
  const trav = {};
  for (const lang of ["cs", "sk"]) {
    const w = loadApp("?lang=" + lang + "&vek=6-9");
    trav[lang] = traverse(w, lang);
    trav[lang].window = w;
  }
  check("A3-L03b", "výběr tématu vykreslí všech 582 názvů v obou jazycích",
    trav.cs.pickerMissing.length === 0 &&
      trav.sk.pickerMissing.length === 0,
    "chybí cs: " + trav.cs.pickerMissing.join("; ") +
      " sk: " + trav.sk.pickerMissing.join("; "));
  for (const [lang, markers, chars, id] of [
      ["sk", CS_MARKERS, /[řěůŘĚŮ]/, "A3-L07"],
      ["cs", SK_MARKERS, /[ľäôŕĺĽÄÔŔĹ]/, "A3-L08"]]) {
    const hits = [];
    for (const [where, text] of trav[lang].texts) {
      const m = markerHits(text, markers);
      if (m.length) hits.push(where + ": " + m.join("/"));
      if (chars.test(text)) hits.push(where + ": cizí diakritika");
    }
    check(id,
      (lang === "sk" ? "SK" : "CS") +
        " režim: viditelný text všech 36 her bez zbytků druhého jazyka",
      hits.length === 0,
      hits.slice(0, 12).join("; ") ||
        trav[lang].texts.length + " textových vzorků čistých");
  }
  check("A3-L09",
    "výběrové hry dohrané v cs i sk, placeholdery dosazené (žádné {x} v UI)",
    trav.cs.choiceFailed.length === 0 &&
      trav.sk.choiceFailed.length === 0 &&
      trav.cs.placeholderWhere.length === 0 &&
      trav.sk.placeholderWhere.length === 0 &&
      trav.cs.feedbacks.includes(S.cs.tryAgain) &&
      trav.sk.feedbacks.includes(S.sk.tryAgain) &&
      trav.cs.feedbacks.some(f => S.cs.praise.includes(f)) &&
      trav.sk.feedbacks.some(f => S.sk.praise.includes(f)),
    "nedohráno cs=" + trav.cs.choiceFailed.join(",") + " sk=" + trav.sk.choiceFailed.join(",") + " zpětné vazby cs=" + [...new Set(trav.cs.feedbacks)].join("/") +
      " sk=" + [...new Set(trav.sk.feedbacks)].join("/") +
      " dohráno cs=" + trav.cs.choiceSolved.length +
      " sk=" + trav.sk.choiceSolved.length +
      " placeholdery cs:" + trav.cs.placeholderWhere.join(",") +
      " sk:" + trav.sk.placeholderWhere.join(","));
  info("pochvaly cs: " + S.cs.praise.join(" / ") +
    " | sk: " + S.sk.praise.join(" / ") +
    " | chyba cs: " + S.cs.tryAgain + " sk: " + S.sk.tryAgain);
  return { trav, S };
}

/* Rodiče, export a přepnutí jazyka reálnou cestou přes PIN. */
async function parentAndLangSwitch(S) {
  const w = loadApp("?hra=tukni&variace=ZVIRATA");
  const csTask = $(w, "task-text").textContent;
  $(w, "exit-btn").click();
  $(w, "parent-btn").click();
  await enterPin(w, "1234"); await enterPin(w, "1234");
  const parentCs = visibleText(w, $(w, "screen-parent"));
  const pinBefore = w.localStorage.getItem("samovy-minihry-pin");
  /* Export tlačítkem (zachycený Blob jako v baseline). */
  let capturedBlob = null, capturedName = "";
  w.URL.createObjectURL = blob => { capturedBlob = blob; return "blob:t"; };
  w.URL.revokeObjectURL = () => {};
  const origClick = w.HTMLAnchorElement.prototype.click;
  w.HTMLAnchorElement.prototype.click = function () {
    capturedName = this.download;
  };
  $(w, "backup-export").click();
  w.HTMLAnchorElement.prototype.click = origClick;
  const blobText = capturedBlob ? await new Promise(res => {
    const r = new w.FileReader();
    r.onload = () => res(String(r.result));
    r.readAsText(capturedBlob);
  }) : "";
  let exported = null;
  try { exported = JSON.parse(blobText); } catch (e) {}
  check("A3-L10a", "rodiče CS + export: texty česky, soubor bez PINu",
    visible(w, "screen-parent") &&
      markerHits(parentCs, SK_MARKERS).length === 0 &&
      exported && exported.data.lang === "cs" &&
      !/"(pin|pinhash|pinlock|hash|salt|session|token|password)"/i
        .test(blobText) &&
      /^samovy-minihry-zaloha-\d{4}-\d{2}-\d{2}\.json$/.test(capturedName),
    "soubor=" + capturedName + " lang=" +
      (exported && exported.data.lang) +
      " sk-markery v rodičích: " +
      markerHits(parentCs, SK_MARKERS).join("/"));
  /* Přepnutí na SK v rodičích, návrat domů a nová hra slovensky. */
  w.document.querySelector('#lang-seg button[data-lang="sk"]').click();
  const parentSk = visibleText(w, $(w, "screen-parent"));
  $(w, "parent-back").click();
  const homeSk = visibleText(w, $(w, "screen-home"));
  const tukni = w.SAMOVY_MINIHY.games.find(g => g.id === "tukni");
  startViaHome(w, tukni);
  $$ (w, ".var-card[data-variation]")[0].click();
  const skTask = $(w, "task-text").textContent;
  const skTitle = $(w, "game-title").textContent;
  const parentNoteAfterSwitch = $(w, "parent-note").textContent;
  check("A3-L11",
    "přepnutí jazyka reálnou cestou (ukončit → PIN → SK → nová hra, vč. hlášky)",
    w.document.documentElement.lang === "sk" &&
      markerHits(parentSk, CS_MARKERS).length === 0 &&
      markerHits(homeSk, CS_MARKERS).length === 0 &&
      skTitle === tukni.name.sk &&
      markerHits(skTask, CS_MARKERS).length === 0 &&
      !/[řěů]/.test(skTask),
    "cs zadání: „" + csTask + "“ → sk: „" + skTask + "“, titul: " +
      skTitle + "; cs-markery rodiče/domů: " +
      markerHits(parentSk, CS_MARKERS).join("/") + "/" +
      markerHits(homeSk, CS_MARKERS).join("/") +
      "; přechodná rodičovská hláška po přepnutí: „" +
      parentNoteAfterSwitch + "“");
  /* Programatické přepnutí uprostřed rozehrané hry: přes UI se do
     rodičů bez ukončení hry nedostaneš, ale applyLang hru nepřekreslí. */
  /* Regrese CI #21 (0.19.3): konstantní náhoda vybere před i po
     restartu žabku. Tvar „žabku“ i šablona „Ťukni na …“ jsou v CS
     a SK shodné, takže zadání smí zůstat doslova stejné; jednotný
     slovenský jazyk dokazují titul, ukončení a popisky odpovědí. */
  const w2 = loadApp("?hra=tukni&variace=ZVIRATA", null, win => {
    win.Math.random = () => 0.4;
  });
  const beforeTask = $(w2, "task-text").textContent;
  const beforeTitle = $(w2, "game-title").textContent;
  const beforeChoices = $$ (w2, "#game-body .choice")
    .map(c => c.getAttribute("aria-label"));
  /* Skryté rodičovské tlačítko bez PINu je od 0.11.2 neaktivní
     (A2-P18), programatické přepnutí jde přes setLang(). */
  w2.setLang("sk");
  const afterTask = $(w2, "task-text").textContent;
  const afterExit = $(w2, "exit-btn").textContent;
  const afterChoices = $$ (w2, "#game-body .choice")
    .map(c => c.getAttribute("aria-label"));
  check("A3-L12",
    "přepnutí jazyka uprostřed hry nechá jednotný jazyk celé obrazovky",
    beforeTask === "Ťukni na žabku." &&
      afterTask === beforeTask &&
      markerHits(afterTask, CS_MARKERS).length === 0 &&
      !/[řěů]/.test(afterTask + " " + afterChoices.join(" ")) &&
      afterChoices.includes("Psík") &&
      afterExit === "✕ Ukončiť" &&
      $(w2, "game-title").textContent === tukni.name.sk,
    "zadání před/po „" + beforeTask + "“/„" + afterTask +
      "“, titul „" + beforeTitle + "“→„" +
      $(w2, "game-title").textContent + "“, odpovědi " +
      beforeChoices.join("/") + "→" + afterChoices.join("/") +
      ", ukončení „" + afterExit + "“");
  notTested("A3-L13", "slovenština rodilým mluvčím",
    "automatika hlídá zbytky češtiny a diakritiku, ne přirozenost SK");
  return { w, pinBefore, blobText };
}

/* ================= Přístupnost (DOM/jsdom) ================= */
function accessibilityDom(trav, S) {
  console.log("\nPřístupnost (DOM):");
  check("A3-P06",
    "výběrové odpovědi nejvýš 3 (věk 6–9, cs i sk)",
    trav.cs.maxChoice <= 3 && trav.sk.maxChoice <= 3 &&
      trav.cs.maxChoice === 3,
    "max .choice cs=" + trav.cs.maxChoice + " (" + trav.cs.maxChoiceGame + ") sk=" + trav.sk.maxChoice + " (" + trav.sk.maxChoiceGame + ")" +
      "; hledací scény (pexeso/bubliny/schoval) nejsou výběr z odpovědí");
  const wYoung = loadApp("?vek=2-4&hra=tukni&variace=ZVIRATA");
  const wFewer = loadApp("?vek=6-9&hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("A3-P06b", "věk 2–4 a „méně objektů“ = jen 2 odpovědi",
    $$ (wYoung, "#game-body .choice").length === 2 &&
      $$ (wFewer, "#game-body .choice").length === 2,
    "2–4: " + $$ (wYoung, "#game-body .choice").length +
      ", méně objektů: " + $$ (wFewer, "#game-body .choice").length);
  check("A3-P07",
    "v každé hře viditelné ukončení/pauza/nápověda, jedno zadání, návrat domů",
    trav.cs.exitBad.length === 0 && trav.sk.exitBad.length === 0 &&
      trav.cs.taskBad.length === 0 && trav.sk.taskBad.length === 0,
    "exit cs:" + trav.cs.exitBad.join(";") + " sk:" +
      trav.sk.exitBad.join(";") + " zadání cs:" +
      trav.cs.taskBad.join(";") + " sk:" + trav.sk.taskBad.join(";"));
  const w = loadApp("?hra=tukni&variace=ZVIRATA");
  check("A3-P07b",
    "zpětná vazba a nápověda přes aria-live, tlačítka mají přístupný název",
    $(w, "feedback").getAttribute("aria-live") === "polite" &&
      $(w, "hint-box").getAttribute("aria-live") === "polite" &&
      trav.cs.unnamed.length === 0 && trav.sk.unnamed.length === 0 &&
      !!$(w, "speak-btn").getAttribute("aria-label"),
    "bezejmenná tlačítka cs:" + trav.cs.unnamed.join(";") +
      " sk:" + trav.sk.unnamed.join(";") +
      " speak aria-label=" + $(w, "speak-btn").getAttribute("aria-label"));
  const harsh = /(špatně|špatný|chyba|prohra|prohrál|trest|nestíháš|spěchej|zle si|chyba!)/i;
  const calmTexts = [...S.cs.praise, S.cs.tryAgain, S.cs.doneDefault,
    ...S.sk.praise, S.sk.tryAgain, S.sk.doneDefault];
  check("A3-P08b",
    "klidná zpětná vazba: pochvala/„zkus znovu“, žádný trest ani časový tlak",
    !calmTexts.some(t => harsh.test(t)) &&
      !/odpočet|zbývá času|zbýva času/i.test(HTML_NODATA) &&
      w.document.body.classList.contains("calm"),
    "tryAgain cs/sk: " + S.cs.tryAgain + " / " + S.sk.tryAgain +
      "; klidný režim výchozí zapnutý: " +
      w.document.body.classList.contains("calm"));
  const wReduce = loadApp("", {
    "samovy-minihry-nastaveni": { reduceMotion: true } });
  const wSystem = loadApp("", null, win => {
    win.matchMedia = q => ({ matches: /prefers-reduced-motion/.test(q),
      media: q, addEventListener() {}, removeEventListener() {} });
  });
  const wBig = loadApp("", {
    "samovy-minihry-nastaveni": { bigText: true } });
  check("A3-P09",
    "omezený pohyb: nastavení i systémové prefers-reduced-motion",
    wReduce.document.body.classList.contains("reduce-motion") &&
      wSystem.document.body.classList.contains("reduce-motion"),
    "nastavení=" +
      wReduce.document.body.classList.contains("reduce-motion") +
      " systém=" +
      wSystem.document.body.classList.contains("reduce-motion"));
  check("A3-P10a", "zvětšený text: nastavení přepne body.big-text",
    wBig.document.body.classList.contains("big-text"),
    "layout při zvětšení měří Chromium A3-P10b");
  /* Alternativa k tažení: pointermove jen na kreslicích plátnech,
     ostatní mechaniky jsou ťukací (ověřeno i funkčně na vzorku). */
  const pointerMove = (HTML_NODATA.match(/pointermove/g) || []).length;
  const dragHits = (HTML_NODATA.match(
    /draggable|dragstart|ondrag|dataTransfer/g) || []).length;
  const wTap = loadApp("?vek=6-9");
  const tapResults = [];
  const byId = id => wTap.SAMOVY_MINIHY.games.find(g => g.id === id);
  startViaHome(wTap, byId("trideni"));
  $$ (wTap, ".var-card[data-variation]")[0].click();
  const sortItem = wTap.document.querySelector(".sort-item");
  sortItem.click();
  let sorted = false;
  for (const basket of $$ (wTap, ".basket")) {
    basket.click();
    if (wTap.document.querySelector(".sort-item") !== sortItem) {
      sorted = true; break;
    }
    const again = wTap.document.querySelector(".sort-item");
    if (again) again.click();
  }
  tapResults.push("třídění ťuknutím: " + sorted);
  $(wTap, "exit-btn").click();
  startViaHome(wTap, byId("puzzle"));
  $$ (wTap, ".var-card[data-variation]")[0].click();
  const tiles = $$ (wTap, ".puzzle-tile");
  const posBefore = tiles.map(t => t.style.backgroundPosition).join("|");
  tiles[0].click(); tiles[1].click();
  const swapped = $$ (wTap, ".puzzle-tile")
    .map(t => t.style.backgroundPosition).join("|") !== posBefore;
  tapResults.push("puzzle prohození ťuknutím: " + swapped);
  $(wTap, "exit-btn").click();
  startViaHome(wTap, byId("nalepky"));
  $$ (wTap, ".var-card[data-variation]")[0].click();
  wTap.document.querySelector(".sticker-btn").click();
  const stickerPlaced =
    wTap.document.querySelector(".sticker-scene").dataset.count === "1";
  tapResults.push("nálepka ťuknutím do scény: " + stickerPlaced);
  $(wTap, "exit-btn").click();
  startViaHome(wTap, byId("bludiste"));
  $$ (wTap, ".var-card[data-variation]")[0].click();
  const arrows = $$ (wTap, ".maze-arrow");
  tapResults.push("bludiště šipky: " + arrows.length);
  $(wTap, "exit-btn").click();
  check("A3-P11",
    "alternativa k tažení: žádný drag&drop, mechaniky ťukací",
    pointerMove === 3 && dragHits === 0 && sorted && swapped &&
      stickerPlaced && arrows.length === 4,
    "pointermove jen " + pointerMove +
      "× (omalovánky/kreslení plátno), drag výskytů " + dragHits +
      "; " + tapResults.join(", "));
  /* Pauza: overlay, resume, inert herní plochy. */
  const wPause = loadApp("?hra=tukni&variace=ZVIRATA");
  $(wPause, "pause-btn").click();
  const pausedOk = visible(wPause, "pause-overlay") &&
    $(wPause, "pause-title").textContent === S.cs.pauseTitle;
  $(wPause, "pause-resume").click();
  check("A3-P12b", "pauza: overlay s pokračováním, po resume hra běží dál",
    pausedOk && !visible(wPause, "pause-overlay") &&
      visible(wPause, "screen-game"),
    "pauza titul: " + S.cs.pauseTitle);
  notTested("A3-P13",
    "odečítač obrazovky, skutečné zařízení, překryvy/ořezy",
    "překryvy a ořezy řeší vizuální část etapy; tady se měří velikosti");
}

/* ================= Zvuk ================= */
async function sound() {
  console.log("\nZvuk a předčítání (mock AudioContext/speechSynthesis):");
  const soundOff = { "samovy-minihry-nastaveni": { sound: false } };
  const wOff = loadApp("?vek=6-9", soundOff, win => {
    mockAudio(win); mockSpeech(win);
  });
  const notes = [];
  for (const [gameId, varId] of [["xylofon", "VOLNE"],
      ["rytmus", "BUBEN-ZVONEK"], ["slysim", "DOMA"],
      ["nastroj", "ZACATEK"]]) {
    const g = wOff.SAMOVY_MINIHY.games.find(x => x.id === gameId);
    startViaHome(wOff, g);
    const varCard = $$ (wOff, ".var-card[data-variation]")
      .find(c => c.dataset.variation.endsWith("-" + varId));
    varCard.click();
    notes.push(gameId + ": " +
      (!!wOff.document.querySelector(".sound-note")));
    /* Ťuknout na všechno, co by mohlo hrát: přehrát, kameny, pady. */
    $$ (wOff, "#game-body .tool-btn, #game-body .xylo-stone, " +
      "#game-body .rhythm-pad").forEach(b => b.click());
    $(wOff, "speak-btn").click();
    $(wOff, "exit-btn").click();
  }
  check("A3-Z01",
    "vypnutý zvuk: AudioContext se nevytvoří, nic se nepřečte, je poznámka",
    wOff.__audio.contexts === 0 && wOff.__audio.osc.length === 0 &&
      wOff.__spoken.length === 0 &&
      notes.every(n => n.endsWith("true")),
    "kontextů=" + wOff.__audio.contexts + " osc=" +
      wOff.__audio.osc.length + " přečteno=" + wOff.__spoken.length +
      "; sound-note " + notes.join(", "));
  const wOn = loadApp("?hra=slysim&variace=DOMA&vek=6-9", null, win => {
    mockAudio(win); mockSpeech(win);
  });
  const autoplayOk = wOn.__audio.contexts === 0 &&
    wOn.__audio.osc.length === 0 && wOn.__spoken.length === 0;
  const playBtn = $$ (wOn, "#game-body .tool-btn")
    .find(b => b.textContent.includes("▶"));
  playBtn.click();
  const afterPlay = { contexts: wOn.__audio.contexts,
    osc: wOn.__audio.osc.length, noise: wOn.__audio.noise,
    peaks: wOn.__audio.gainPeaks.slice() };
  playBtn.click();
  check("A3-Z02",
    "žádné automatické přehrávání bez interakce (zvuk ani předčítání)",
    autoplayOk, "po startu hry kontextů=0, osc=0, přečteno=0");
  check("A3-Z03",
    "přehrání po ťuknutí: jeden sdílený AudioContext, klidná hlasitost",
    afterPlay.contexts === 1 && wOn.__audio.contexts === 1 &&
      (afterPlay.osc + afterPlay.noise) > 0 &&
      afterPlay.peaks.every(p => p <= 0.2001),
    "kontextů=" + wOn.__audio.contexts + " osc=" + afterPlay.osc +
      " šum=" + afterPlay.noise + " max gain peak=" +
      (afterPlay.peaks.length ? Math.max(...afterPlay.peaks) : "-"));
  const stopsBefore = wOn.__audio.explicitStops;
  const cancelsBefore = wOn.__speechCancels;
  $(wOn, "pause-btn").click();
  const pauseStops = wOn.__audio.explicitStops - stopsBefore;
  const pauseCancels = wOn.__speechCancels - cancelsBefore;
  $(wOn, "pause-resume").click();
  playBtn.click();
  const stopsBeforeExit = wOn.__audio.explicitStops;
  $(wOn, "exit-btn").click();
  check("A3-Z04", "stop zvuku i předčítání při pauze a při ukončení",
    pauseStops > 0 && pauseCancels > 0 &&
      wOn.__audio.explicitStops > stopsBeforeExit &&
      visible(wOn, "screen-home"),
    "pauza stopů=" + pauseStops + " speech cancel=" + pauseCancels +
      ", ukončení stopů=" +
      (wOn.__audio.explicitStops - stopsBeforeExit));
  /* Vizuální alternativa zvukových her. */
  const wClue = loadApp("?hra=slysim&variace=DOMA&vek=6-9", null,
    win => { mockAudio(win); mockSpeech(win); });
  const clue = wClue.document.querySelector(".clue-box");
  const clueHiddenFirst = clue.classList.contains("hidden");
  $$ (wClue, "#game-body .tool-btn")
    .find(b => b.textContent.includes("👀")).click();
  const wClueOff = loadApp("?hra=nastroj&variace=ZACATEK&vek=6-9",
    soundOff, win => { mockAudio(win); mockSpeech(win); });
  const clueOff = wClueOff.document.querySelector(".clue-box");
  const wXylo = loadApp("?hra=xylofon&variace=STUPNICE&vek=6-9",
    soundOff, win => { mockAudio(win); mockSpeech(win); });
  const wRytmus = loadApp("?hra=rytmus&variace=BUBEN-ZVONEK&vek=6-9",
    soundOff, win => { mockAudio(win); mockSpeech(win); });
  check("A3-Z05",
    "vizuální alternativa: obrázková nápověda, tečky rytmu, značka dalšího kamene",
    clueHiddenFirst && !clue.classList.contains("hidden") &&
      clue.textContent.trim().length > 0 &&
      !clueOff.classList.contains("hidden") &&
      !!wXylo.document.querySelector(".xylo-stone.next") &&
      $$ (wRytmus, ".rhythm-dot").length > 0 &&
      $$ (wRytmus, ".rhythm-pad .choice-label").length === 2,
    "nápověda slysim: „" + clue.textContent.trim() +
      "“; při vypnutém zvuku viditelná hned: " +
      !clueOff.classList.contains("hidden"));
  /* Předčítání CS/SK. */
  const speechCases = [];
  for (const lang of ["cs", "sk"]) {
    const w = loadApp("?lang=" + lang + "&hra=tukni&variace=ZVIRATA",
      null, win => { mockAudio(win); mockSpeech(win); });
    const task = $(w, "task-text").textContent;
    $(w, "speak-btn").click();
    speechCases.push({ lang, task, spoken: w.__spoken.slice(),
      aria: $(w, "speak-btn").getAttribute("aria-label") });
  }
  check("A3-Z06", "předčítání zadání česky (lang cs-CZ, český hlas)",
    speechCases[0].spoken.length === 1 &&
      speechCases[0].spoken[0].lang === "cs-CZ" &&
      speechCases[0].spoken[0].voiceLang === "cs-CZ" &&
      speechCases[0].spoken[0].text === speechCases[0].task,
    JSON.stringify(speechCases[0].spoken));
  check("A3-Z07", "předčítání zadání slovensky (lang sk-SK, slovenský hlas)",
    speechCases[1].spoken.length === 1 &&
      speechCases[1].spoken[0].lang === "sk-SK" &&
      speechCases[1].spoken[0].voiceLang === "sk-SK" &&
      speechCases[1].spoken[0].text === speechCases[1].task,
    JSON.stringify(speechCases[1].spoken));
  const wAuto = loadApp("?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { sound: true, autoRead: true } },
    win => { mockAudio(win); mockSpeech(win); });
  const autoSpoken = wAuto.__spoken.map(s => s.text);
  const wNoAuto = loadApp("?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { sound: true, autoRead: false } },
    win => { mockAudio(win); mockSpeech(win); });
  check("A3-Z08",
    "automatické čtení jen se zapnutým nastavením rodiče",
    autoSpoken.length >= 1 &&
      autoSpoken[0] === $(wAuto, "task-text").textContent &&
      wNoAuto.__spoken.length === 0,
    "autoRead zap: " + JSON.stringify(autoSpoken) +
      " vyp: " + wNoAuto.__spoken.length + " přečtení");
  /* Chybějící/rozbitý speechSynthesis nesmí hru rozbít. */
  const edgeResults = [];
  const wNoSynth = loadApp("?hra=tukni&variace=ZVIRATA", null, win => {
    mockAudio(win);
    delete win.speechSynthesis;
    delete win.SpeechSynthesisUtterance;
  });
  $(wNoSynth, "speak-btn").click();
  edgeResults.push("bez synth: " +
    wNoSynth.SAMOVY_MINIHY.speak("Ahoj"));
  const wNoVoices = loadApp("?hra=tukni&variace=ZVIRATA", null, win => {
    mockAudio(win); mockSpeech(win, []);
  });
  $(wNoVoices, "speak-btn").click();
  edgeResults.push("bez hlasů přečteno: " + wNoVoices.__spoken.length +
    " lang=" + (wNoVoices.__spoken[0] || {}).lang);
  const wThrowVoices = loadApp("?hra=tukni&variace=ZVIRATA", null, win => {
    mockAudio(win); mockSpeech(win);
    win.speechSynthesis.getVoices = () => { throw new Error("x"); };
  });
  $(wThrowVoices, "speak-btn").click();
  edgeResults.push("getVoices hází, přečteno: " +
    wThrowVoices.__spoken.length);
  const wThrowSpeak = loadApp("?hra=tukni&variace=ZVIRATA", null, win => {
    mockAudio(win); mockSpeech(win);
    win.speechSynthesis.speak = () => { throw new Error("x"); };
  });
  let throwSpeakResult = "výjimka";
  try {
    throwSpeakResult = String(wThrowSpeak.SAMOVY_MINIHY.speak("Ahoj"));
  } catch (e) {}
  edgeResults.push("speak hází → speak()=" + throwSpeakResult);
  check("A3-Z09",
    "chybějící speechSynthesis/hlas/chyba hlasu hru nerozbije",
    visible(wNoSynth, "screen-game") &&
      wNoSynth.SAMOVY_MINIHY.speak("Ahoj") === false &&
      wNoVoices.__spoken.length === 1 &&
      wThrowVoices.__spoken.length === 1 &&
      throwSpeakResult === "false",
    edgeResults.join("; "));
  /* Naplánované tóny (přehrání rytmu) pauza zruší — reálné časovače. */
  const wReal = loadApp("?hra=rytmus&variace=BUBEN-ZVONEK&vek=6-9",
    null, win => { mockAudio(win); mockSpeech(win); },
    { realTimers: true });
  const rhythmPlay = $$ (wReal, "#game-body .tool-btn")
    .find(b => b.classList.contains("finish"));
  rhythmPlay.click();
  await sleep(650);
  const oscAtPause = wReal.__audio.osc.length + wReal.__audio.noise;
  $(wReal, "pause-btn").click();
  await sleep(1901);
  const oscAfterWait = wReal.__audio.osc.length + wReal.__audio.noise;
  check("A3-Z10",
    "pauza zruší i naplánované tóny přehrávání rytmu (reálný čas)",
    oscAtPause > 0 && oscAfterWait === oscAtPause,
    "tónů do pauzy=" + oscAtPause + ", po 1,9 s pauzy=" + oscAfterWait);
  notTested("A3-Z11", "skutečný zvuk a skutečný hlas zařízení",
    "mock ověřuje volání a zastavování, ne slyšitelnost/kvalitu");
}

/* ================= Zátěž a úložiště ================= */
async function stress(parentCtx) {
  console.log("\nZátěž a úložiště:");
  const w = loadApp("?vek=6-9");
  const t0 = Date.now();
  let cycles = 0, cycleBad = [];
  for (let round = 0; round < 3; round++) {
    for (const game of w.SAMOVY_MINIHY.games) {
      if (!startViaHome(w, game)) { cycleBad.push(game.id); continue; }
      const varCards = $$ (w, ".var-card[data-variation]");
      varCards[round % varCards.length].click();
      if (!$(w, "task-text").textContent.trim() ||
          /\{[^}]+\}/.test($(w, "task-text").textContent))
        cycleBad.push(game.id + "/zadání");
      $(w, "exit-btn").click();
      if (!visible(w, "screen-home")) cycleBad.push(game.id + "/domů");
      cycles++;
    }
  }
  const cycleMs = Date.now() - t0;
  check("A3-S01",
    "opakované spuštění/ukončení všech 39 her × 3 kola (různé variace)",
    cycles === 117 && cycleBad.length === 0,
    cycles + " cyklů za " + cycleMs + " ms (jsdom), chyby: " +
      cycleBad.join("; "));
  /* Přepínání jazyka/věku/přepínačů dokola. */
  const t1 = Date.now();
  for (let i = 0; i < 20; i++) {
    w.setLang(i % 2 ? "cs" : "sk");
  }
  for (let i = 0; i < 30; i++) {
    const ages = ["2-4", "4-6", "6-9"];
    w.document.querySelector(
      '.age-btn[data-age="' + ages[i % 3] + '"]').click();
  }
  const switchMs = Date.now() - t1;
  check("A3-S02", "přepínání jazyka 20× a věku 30× bez rozbití Domů",
    visible(w, "screen-home") &&
      new Set($$ (w, ".game-card").map(c => c.dataset.catalog)).size === 39 &&
      w.document.documentElement.lang === "cs",
    "za " + switchMs + " ms (jsdom), karet=" +
      $$ (w, ".game-card").length);
  /* Opakované dohrání jedné hry: pokrok roste, zámek se nezasekne. */
  const wRepeat = loadApp("?hra=tukni&variace=ZVIRATA&vek=6-9");
  let repeats = 0;
  for (let i = 0; i < 10; i++) {
    const tried = new Set();
    for (let guard = 0; guard < 200 && !visible(wRepeat, "screen-done");
         guard++) {
      const choices = $$ (wRepeat, "#game-body .choice");
      const fresh = choices.filter(c => !tried.has(c));
      if (!fresh.length) { tried.clear(); continue; }
      tried.add(fresh[0]); fresh[0].click();
    }
    if (visible(wRepeat, "screen-done")) repeats++;
    $(wRepeat, "again-btn").click();
  }
  const repeatProgress = JSON.parse(
    wRepeat.localStorage.getItem("samovy-minihry-pokrok") || "{}");
  check("A3-S11", "stejná hra dohraná 10× po sobě (Hrát znovu)",
    repeats === 10 && repeatProgress.tukni === 10,
    "dohráno=" + repeats + " pokrok tukni=" + repeatProgress.tukni);
  /* Galerie: strop 12, souhlas, nadměrná velikost. */
  const wp = parentCtx.w;
  $(wp, "exit-btn").click();
  $(wp, "parent-btn").click();
  await enterPin(wp, "1234");
  const saveToggle = $$ (wp, "#screen-parent [data-setting]")
    .find(b => b.dataset.setting === "saveCreations");
  if (wp.SAMOVY_MINIHY.getSettings().saveCreations === false)
    saveToggle.click();
  const phase4 = wp.SAMOVY_MINIHY.phase4;
  let savedCount = 0;
  for (let i = 0; i < 20; i++)
    if (phase4.saveCreation("kresleni", "ZAHRADA",
        { bg: "#FFFFFF", strokes: [{ color: "#000000", width: 10,
          points: [[i / 100, 0.5]] }] })) savedCount++;
  const creations = phase4.getCreations();
  const oversize = phase4.saveCreation("kresleni", "ZAHRADA",
    { bg: "#FFFFFF", strokes: "x".repeat(70000) });
  $$ (wp, "#screen-parent [data-setting]")
    .find(b => b.dataset.setting === "saveCreations").click();
  const noConsent = phase4.saveCreation("kresleni", "ZAHRADA",
    { bg: "#FFFFFF", strokes: [] });
  /* Překreslení rodičů přes přepnutí jazyka tam a zpět. */
  wp.document.querySelector('#lang-seg button[data-lang="sk"]').click();
  wp.document.querySelector('#lang-seg button[data-lang="cs"]').click();
  const galleryCards = $$ (wp, "#parent-gallery .creation").length;
  check("A3-S03",
    "galerie: strop 12 výtvorů, nejstarší ustoupí, bez souhlasu nic",
    savedCount === 20 && creations.length === 12 &&
      phase4.maxCreations === 12 && oversize === false &&
      noConsent === false && galleryCards === 12,
    "uloženo pokusů=" + savedCount + " v galerii=" +
      creations.length + " vykresleno=" + galleryCards +
      " nadměrný odmítnut=" + !oversize +
      " bez souhlasu odmítnut=" + !noConsent);
  /* Export/import opakovaně přes UI: idempotentní, PIN se nemění. */
  const backupObj = JSON.parse(parentCtx.blobText);
  backupObj.data.progress.tukni = 7;
  /* 0.16.4: horní pole musí sedět s aktivním profilem. */
  if (backupObj.data.profiles)
    backupObj.data.profiles.profiles.forEach(p => {
      if (p.id === backupObj.data.profiles.activeId)
        p.data.progress.tukni = 7;
    });
  backupObj.data.lang = "cs";
  const backupText = JSON.stringify(backupObj);
  async function importFile(win, text) {
    const input = $(win, "backup-file");
    const file = new win.File([text], "zaloha.json",
      { type: "application/json" });
    Object.defineProperty(input, "files",
      { value: [file], configurable: true });
    input.dispatchEvent(new win.Event("change"));
    await sleep(130);
  }
  let importsOk = 0;
  for (let i = 0; i < 5; i++) {
    await importFile(wp, backupText);
    if (visible(wp, "backup-import-box")) {
      $(wp, "backup-import-yes").click();
      const prog = JSON.parse(
        wp.localStorage.getItem("samovy-minihry-pokrok") || "{}");
      if (prog.tukni === 7 && visible(wp, "screen-parent"))
        importsOk++;
    }
  }
  const t2 = Date.now();
  let roundTrips = 0;
  for (let i = 0; i < 20; i++) {
    const made = wp.SAMOVY_MINIHY.backup.make();
    const parsed = wp.SAMOVY_MINIHY.backup.parseText(
      JSON.stringify(made));
    if (parsed && !parsed.error) roundTrips++;
  }
  check("A3-S04",
    "opakovaný export/import (5× UI + 20× make/parse), PIN beze změny",
    importsOk === 5 && roundTrips === 20 &&
      wp.localStorage.getItem("samovy-minihry-pin") ===
        parentCtx.pinBefore,
    "UI importů=" + importsOk + "/5 round-tripů=" + roundTrips +
      "/20 za " + (Date.now() - t2) + " ms (jsdom)");
  /* Reload uprostřed hry i po změně nastavení: snapshot localStorage. */
  const wBefore = loadApp(
    "?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-lang": '"sk"',
      "samovy-minihry-vek": "6-9",
      "samovy-minihry-nastaveni":
        { sound: false, bigText: true, calm: true },
      "samovy-minihry-pokrok": { tukni: 3 } });
  $$ (wBefore, "#game-body .choice")[0].click();
  const snapshot = {};
  for (let i = 0; i < wBefore.localStorage.length; i++) {
    const k = wBefore.localStorage.key(i);
    snapshot[k] = wBefore.localStorage.getItem(k);
  }
  const wAfter = loadApp("", snapshot);
  const tukniAfter = wAfter.SAMOVY_MINIHY.games
    .find(g => g.id === "tukni");
  const restarted = startViaHome(wAfter, tukniAfter);
  check("A3-S05",
    "reload uprostřed hry: jazyk/věk/nastavení/pokrok přežijí, hra jde znovu",
    wAfter.document.documentElement.lang === "sk" &&
      wAfter.document.querySelector('.age-btn[data-age="6-9"]')
        .classList.contains("on") &&
      wAfter.SAMOVY_MINIHY.getSettings().sound === false &&
      wAfter.SAMOVY_MINIHY.getSettings().bigText === true &&
      JSON.parse(wAfter.localStorage
        .getItem("samovy-minihry-pokrok")).tukni === 3 &&
      restarted,
    "po reloadu Domů (rozehrané kolo se neobnovuje), restart=" +
      restarted);
  /* Plné úložiště a nedostupné localStorage. */
  const wQuota = loadApp("", null, win => {
    win.localStorage.setItem = () => {
      const e = new Error("quota"); e.name = "QuotaExceededError";
      throw e;
    };
  });
  let quotaOk = $$ (wQuota, ".game-card").length === 39;
  if (quotaOk) {
    startViaHome(wQuota,
      wQuota.SAMOVY_MINIHY.games.find(g => g.id === "tukni"));
    $$ (wQuota, ".var-card[data-variation]")[0].click();
    $$ (wQuota, "#game-body .choice").forEach(c => c.click());
    $(wQuota, "exit-btn").click();
    quotaOk = visible(wQuota, "screen-home");
  }
  check("A3-S06", "plné úložiště (QuotaExceeded při každém zápisu)",
    quotaOk, "aplikace naběhne, hra běží, ukončení funguje");
  const wNoLs = loadApp("", null, win => {
    Object.defineProperty(win, "localStorage", {
      get() { throw new Error("denied"); } });
  });
  const wThrowLs = loadApp("", null, win => {
    win.localStorage.getItem = () => { throw new Error("denied"); };
    win.localStorage.setItem = () => { throw new Error("denied"); };
    win.localStorage.removeItem = () => { throw new Error("denied"); };
  });
  check("A3-S07", "nedostupné localStorage (getter i metody házejí)",
    $$ (wNoLs, ".game-card").length === 39 &&
      $$ (wThrowLs, ".game-card").length === 39,
    "karet bez LS=" + $$ (wNoLs, ".game-card").length +
      ", s házejícími metodami=" +
      $$ (wThrowLs, ".game-card").length);
  const corruptSeed = {};
  ["samovy-minihry-lang", "samovy-minihry-nastaveni",
   "samovy-minihry-pokrok", "samovy-minihry-hry",
   "samovy-minihry-vytvory", "samovy-minihry-pin",
   "samovy-minihry-kola"].forEach(k => { corruptSeed[k] = "{broken"; });
  const wCorrupt = loadApp("", corruptSeed);
  check("A3-S08", "poškozený JSON ve všech klíčích: výchozí stav, 36 karet",
    $$ (wCorrupt, ".game-card").length === 39 &&
      wCorrupt.SAMOVY_MINIHY.getSettings().sound === true,
    "karet=" + $$ (wCorrupt, ".game-card").length);
  const wrongTypeCases = [
    ["nastaveni=null", { "samovy-minihry-nastaveni": "null" }],
    ["nastaveni=\"str\"", { "samovy-minihry-nastaveni": "\"str\"" }],
    ["pokrok=\"x\"", { "samovy-minihry-pokrok": "\"x\"" }],
    ["hry=\"x\"", { "samovy-minihry-hry": "\"x\"" }]
  ];
  const wrongResults = wrongTypeCases.map(([name, seed]) => {
    const wx = loadApp("", seed);
    return name + ": karet=" + $$ (wx, ".game-card").length +
      (wx.__errors.length ? " chyba=" + wx.__errors[0] : "");
  });
  check("A3-S09",
    "platný JSON špatného typu v úložišti aplikaci neshodí",
    wrongResults.every(r => r.includes("karet=39")),
    wrongResults.join("; "));
  check("A3-S10",
    "orientační čas průchodu (jsdom, ne zařízení): bez zjevného zpomalování",
    cycleMs < 20000 && switchMs < 10000,
    "108 start/ukončení=" + cycleMs + " ms, přepínání=" +
      switchMs + " ms");
  return { cycleMs, switchMs };
}

/* ============ Měření v headless Chromium (pokud je) ============ */
function chromiumMeasure() {
  console.log("\nPřístupnost (headless Chromium, měření):");
  const candidates = [];
  if (process.env.CHROME_BIN) candidates.push(process.env.CHROME_BIN);
  const pwCache = path.join(os.homedir(), ".cache", "ms-playwright");
  try {
    for (const dir of fs.readdirSync(pwCache).sort().reverse()) {
      candidates.push(path.join(pwCache, dir,
        "chrome-headless-shell-linux64", "chrome-headless-shell"));
      candidates.push(path.join(pwCache, dir,
        "chrome-linux", "chrome"));
    }
  } catch (e) {}
  candidates.push("/usr/bin/chromium", "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
    "/opt/meta-chromium/chrome");
  const scenarios = [
    ["home-390", "", 390, false], ["home-sk-390", "?lang=sk", 390, false],
    ["tukni-390", "?hra=tukni&variace=ZVIRATA&vek=6-9", 390, false],
    ["mozaika-390", "?hra=mozaika&variace=KVET&vek=6-9", 390, false],
    ["bludiste-6-9-390", "?hra=bludiste&variace=ZAHRADA&vek=6-9", 390, false],
    ["bludiste-4-6-390", "?hra=bludiste&variace=ZAHRADA&vek=4-6", 390, false],
    ["bubliny-390", "?hra=bubliny&variace=ZVIRATA&vek=6-9", 390, false],
    ["pexeso-390", "?hra=pexeso&variace=ZVIRATA&vek=6-9", 390, false],
    ["omalovanky-390", "?hra=omalovanky&variace=SAM-MICEK&vek=6-9", 390, false],
    ["nalepky-390", "?hra=nalepky&variace=ZAHRADA&vek=6-9", 390, false],
    ["tecky-390", "?hra=tecky&variace=DOMECEK&vek=6-9", 390, false],
    ["obchudek-390", "?hra=obchudek&variace=OVOCE&vek=6-9", 390, false],
    ["sifry-390", "?hra=sifry&variace=ZVIRATA-OBRAZKY&vek=6-9", 390, false],
    ["slova-390", "?hra=slova&variace=ZVIRATA&vek=6-9", 390, false],
    ["pin-390", "?rodice=1", 390, false],
    ["home-big-390", "", 390, true],
    ["tukni-big-390", "?hra=tukni&variace=ZVIRATA&vek=6-9", 390, true],
    ["mozaika-big-390", "?hra=mozaika&variace=KVET&vek=6-9", 390, true],
    ["home-320", "", 320, false],
    ["tukni-320", "?hra=tukni&variace=ZVIRATA&vek=6-9", 320, false],
    ["mozaika-320", "?hra=mozaika&variace=KVET&vek=6-9", 320, false],
    ["bludiste-6-9-320", "?hra=bludiste&variace=ZAHRADA&vek=6-9", 320, false]
  ];
  const indexUrl = "file://" + path.join(ROOT, "dist", "index.html");
  const harness = "<!doctype html><meta charset=utf-8><body>" +
    "<pre id=out>WAIT</pre>" +
    "<iframe id=f style='height:844px;border:0'></iframe><script>" +
    "const scenarios=" + JSON.stringify(scenarios) + ";" +
    "const indexUrl=" + JSON.stringify(indexUrl) + ";" +
    "const f=document.getElementById('f');const results=[];" +
    "function measure(name,big){const w=f.contentWindow,d=w.document;" +
    "if(big)d.body.classList.add('big-text');" +
    "const vis=b=>{const r=b.getBoundingClientRect();" +
    "const s=w.getComputedStyle(b);return r.width>0&&r.height>0&&" +
    "s.display!=='none'&&s.visibility!=='hidden'};" +
    "const btns=[...d.querySelectorAll('button')]" +
    ".filter(b=>vis(b)&&!b.disabled).map(b=>{" +
    "const r=b.getBoundingClientRect();return{cls:b.className," +
    "w:Math.round(r.width*10)/10,h:Math.round(r.height*10)/10}});" +
    "const small={};btns.filter(b=>b.w<48||b.h<48).forEach(b=>{" +
    "const k=b.cls+' '+b.w+'x'+b.h;small[k]=(small[k]||0)+1});" +
    "const fonts={};['#task-text','#exit-btn','.help-btn','.feedback'," +
    "'.gc-name','.gc-desc','.chip','.hero p','.var-card'," +
    "'.choice .choice-label'].forEach(sel=>{" +
    "const el=d.querySelector(sel);if(el&&vis(el))" +
    "fonts[sel]=parseFloat(w.getComputedStyle(el).fontSize)});" +
    "return{name,innerW:w.innerWidth," +
    "scrollW:d.documentElement.scrollWidth," +
    "overflow:d.documentElement.scrollWidth>w.innerWidth+1," +
    "task:d.getElementById('task-text')?" +
    "d.getElementById('task-text').textContent:'',fonts," +
    "btnCount:btns.length,small," +
    "smallCount:Object.values(small).reduce((a,b)=>a+b,0)};}" +
    "let i=0;function next(){" +
    "if(i>=scenarios.length){document.getElementById('out')" +
    ".textContent='JSON:'+JSON.stringify(results);return;}" +
    "const [name,q,width,big]=scenarios[i++];" +
    "f.style.width=width+'px';" +
    "f.onload=()=>setTimeout(()=>{try{results.push(measure(name,big))}" +
    "catch(e){results.push({name,err:e.message})}next();},250);" +
    "f.src=indexUrl+(q?q+'&_='+i:'?_='+i);}" +
    "next();</" + "script></body>";
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "a3-chromium-"));
  const harnessPath = path.join(tmpDir, "harness.html");
  fs.writeFileSync(harnessPath, harness);
  let measured = null, usedBin = null;
  for (const bin of candidates) {
    if (!bin || !fs.existsSync(bin)) continue;
    const run = spawnSync(bin, ["--headless", "--no-sandbox",
      "--disable-gpu", "--disable-dev-shm-usage",
      "--user-data-dir=" + path.join(tmpDir, "profile"),
      "--allow-file-access-from-files", "--window-size=460,920",
      "--virtual-time-budget=30000", "--dump-dom",
      "file://" + harnessPath],
      { encoding: "utf8", timeout: 90000 });
    const m = (run.stdout || "").match(/JSON:(\[[\s\S]*?\])<\/pre>/);
    if (m) {
      try { measured = JSON.parse(m[1]); usedBin = bin; break; }
      catch (e) {}
    }
  }
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); }
  catch (e) {}
  if (!measured) {
    notTested("A3-P03/P04/P05/P10b",
      "měření v headless Chromium",
      "binárka prohlížeče nedostupná nebo dump-dom bez výsledku");
    return null;
  }
  info("Chromium: " + usedBin);
  for (const r of measured)
    info(r.name + ": innerW=" + r.innerW + " scrollW=" + r.scrollW +
      " overflow=" + r.overflow + " tlačítek=" + r.btnCount +
      " malých<48=" + r.smallCount +
      (r.smallCount ? " " + JSON.stringify(r.small) : "") +
      " fonty=" + JSON.stringify(r.fonts) +
      (r.err ? " CHYBA " + r.err : ""));
  const byName = Object.fromEntries(measured.map(r => [r.name, r]));
  const fontBad = [];
  for (const r of measured) {
    for (const sel of ["#task-text", "#exit-btn", ".help-btn",
        ".feedback", ".gc-name", ".hero p", ".var-card",
        ".choice .choice-label"])
      if (r.fonts[sel] !== undefined && r.fonts[sel] < 17)
        fontBad.push(r.name + " " + sel + "=" + r.fonts[sel]);
    for (const sel of [".gc-desc", ".chip"])
      if (r.fonts[sel] !== undefined && r.fonts[sel] < 15)
        fontBad.push(r.name + " " + sel + "=" + r.fonts[sel]);
  }
  const bigTask = byName["tukni-big-390"] &&
    byName["tukni-big-390"].fonts["#task-text"];
  const normalTask = byName["tukni-390"] &&
    byName["tukni-390"].fonts["#task-text"];
  check("A3-P03",
    "Chromium: primární text ≥17 px, vedlejší ≥15 px, zvětšený text roste",
    fontBad.length === 0 && bigTask > normalTask,
    "zadání " + normalTask + "px → zvětšené " + bigTask +
      "px; porušení: " + fontBad.join("; "));
  const small390 = measured.filter(r =>
    r.name.endsWith("-390") && r.smallCount > 0);
  check("A3-P04",
    "Chromium 390 px: všechny dotykové cíle ≥48×48 px",
    small390.length === 0,
    small390.map(r => r.name + " " + JSON.stringify(r.small))
      .join("; ") || "všechny scénáře ≥48 px");
  const small320 = measured.filter(r =>
    r.name.endsWith("-320") && r.smallCount > 0);
  check("A3-P05",
    "Chromium 320 px (úzký telefon): dotykové cíle ≥48×48 px",
    small320.length === 0,
    small320.map(r => r.name + " " + JSON.stringify(r.small))
      .join("; ") || "všechny scénáře ≥48 px");
  const overflow = measured.filter(r => r.overflow || r.err);
  check("A3-P10b",
    "Chromium: žádný vodorovný přesah, ani se zvětšeným textem",
    overflow.length === 0,
    overflow.map(r => r.name + " scrollW=" + r.scrollW +
      " innerW=" + r.innerW + (r.err || "")).join("; ") ||
      measured.length + " scénářů bez přesahu");
  return measured;
}

(async function main() {
  console.log("Samovy minihry 0.12.0 — etapa A3 " +
    "(lokalizace, přístupnost, zvuk, offline, zátěž)");
  staticOffline();
  staticCss();
  const { trav, S } = await localization();
  const parentCtx = await parentAndLangSwitch(S);
  accessibilityDom(trav, S);
  await sound();
  await stress(parentCtx);
  chromiumMeasure();
  const pass = results.filter(r => r.status === "PASS").length;
  const fail = results.filter(r => r.status === "FAIL");
  const nt = results.filter(r => r.status === "NOT TESTED").length;
  console.log("\nSouhrn A3: " + pass + " PASS, " + fail.length +
    " FAIL, " + nt + " NOT TESTED z " + results.length + " položek");
  if (fail.length)
    console.log("FAIL: " + fail.map(r => r.id).join(", "));
  process.exit(fail.length ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
