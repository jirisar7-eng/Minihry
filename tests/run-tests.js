/* Samovy minihry — automatizované průchody (jsdom) proti dist/
   výstupu buildu. Spuštění: npm test (build + testy; jednou
   předtím: npm ci)
   Hry se ovládají přes DOM jako dítě: ťukání na karty a odpovědi,
   bez zásahu do vnitřních proměnných aplikace. Jediné testovací
   háčky jsou window.SAMOVY_MINIHY (katalog, generátor bludiště). */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const HTML = fs.readFileSync(path.join(__dirname, "..", "dist", "index.html"), "utf8");

let checks = 0, failures = 0;
function check(name, cond) {
  checks++;
  if (cond) { console.log("  OK   " + name); }
  else { failures++; console.log("  FAIL " + name); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadApp(search, seed, setup) {
  const vc = new VirtualConsole(); /* ticho: canvas apod. v jsdom chybí */
  const dom = new JSDOM(HTML, {
    url: "https://example.test/index.html" + (search || ""),
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      /* Časovače běží hned: pochvaly a přechody kol nečekají 950 ms. */
      window.setTimeout = fn => { fn(); return 1; };
      window.clearTimeout = () => {};
      window.scrollTo = () => {};
      /* jsdom nemá crypto.subtle; prohlížeč na https ano. Bez něj by
         PIN (PBKDF2) běžel pomalou záložní cestou — ta se testuje
         zvlášť v 0.13.0 sekci run-tests.js. */
      Object.defineProperty(window, "crypto",
        { value: require("crypto").webcrypto, configurable: true });
      if (seed) for (const [k, v] of Object.entries(seed))
        window.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      if (setup) setup(window);
    }
  });
  return dom.window;
}
function mockSpeech(window) {
  window.__spoken = [];
  window.SpeechSynthesisUtterance = class {
    constructor(text) { this.text = text; }
  };
  window.speechSynthesis = {
    speak(u) { window.__spoken.push({ text: u.text, lang: u.lang }); },
    cancel() {},
    getVoices() { return [{ lang: "cs-CZ" }, { lang: "sk-SK" }]; }
  };
}
function mockAudio(window) {
  window.__audio = { contexts: 0, osc: [], noise: 0, peaks: [], stops: 0 };
  class Param {
    constructor(v) { this.value = v || 0; }
    setValueAtTime(v) { this.value = v; }
    exponentialRampToValueAtTime(v) {
      this.value = v;
      if (v > 0.001) window.__audio.peaks.push(v);
    }
  }
  class Node {
    connect() {} disconnect() {}
  }
  class Osc extends Node {
    constructor() { super(); this.type = "sine";
      this.frequency = new Param(440); }
    start() { window.__audio.osc.push(
      { type: this.type, freq: this.frequency.value }); }
    stop() { window.__audio.stops++; if (this.onended) this.onended(); }
  }
  class BufSrc extends Node {
    start() { window.__audio.noise++; }
    stop() { window.__audio.stops++; if (this.onended) this.onended(); }
  }
  window.AudioContext = class {
    constructor() { window.__audio.contexts++;
      this.currentTime = 0; this.sampleRate = 44100;
      this.state = "running"; this.destination = new Node(); }
    createGain() { const n = new Node(); n.gain = new Param(1); return n; }
    createOscillator() { return new Osc(); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return new BufSrc(); }
    createBiquadFilter() { const n = new Node();
      n.type = "lowpass"; n.frequency = new Param(800); n.Q = new Param(1);
      return n; }
    createDynamicsCompressor() { return new Node(); }
    resume() {}
  };
}
const $ = (w, id) => w.document.getElementById(id);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (w, id) => !$(w, id).classList.contains("hidden");
const done = w => visible(w, "screen-done");

/* ---------- řešitelé her (ťukání jako dítě) ---------- */
function solveChoices(w) {           /* Ťukni, Počítej, Písmena, Vzory */
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const choices = $$(w, "#game-body .choice");
    const fresh = choices.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); fresh[0].click();
  }
  return done(w);
}
function solvePexeso(w) {
  const byFace = {};
  $$(w, ".mem-card").forEach(c => { (byFace[c.dataset.face] = byFace[c.dataset.face] || []).push(c); });
  Object.values(byFace).forEach(pair => pair.forEach(c => c.click()));
  return done(w);
}
function solveTrideni(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const item = w.document.querySelector(".sort-item");
    if (!item) break;
    item.click();
    const baskets = $$(w, ".basket").filter(b => !tried.has(b));
    if (!baskets.length) { tried.clear(); continue; }
    tried.add(baskets[0]); baskets[0].click();
    if (w.document.querySelector(".sort-item") !== item) tried.clear();
  }
  return done(w);
}
function solvePuzzle(w) {
  const grid = w.document.querySelector(".puzzle");
  const cols = parseInt(grid.style.gridTemplateColumns.match(/repeat\((\d+)/)[1], 10);
  const tiles = () => $$(w, ".puzzle-tile");
  const rows = tiles().length / cols;
  const tileAt = pos => {
    const [px, py] = tiles()[pos].style.backgroundPosition.split(" ").map(v => parseFloat(v));
    const col = cols === 1 ? 0 : Math.round(px / 100 * (cols - 1));
    const row = rows === 1 ? 0 : Math.round(py / 100 * (rows - 1));
    return row * cols + col;
  };
  for (let guard = 0; guard < 100 && !done(w); guard++) {
    let moved = false;
    for (let pos = 0; pos < tiles().length; pos++) {
      if (tileAt(pos) !== pos) {
        let other = -1;
        for (let i = 0; i < tiles().length; i++) if (tileAt(i) === pos) other = i;
        tiles()[pos].click(); tiles()[other].click();
        moved = true; break;
      }
    }
    if (!moved) break;
  }
  return done(w);
}
function solveOmalovanky(w) {
  const swatch = w.document.querySelector(".swatch");
  if (swatch) swatch.click();
  const btn = $$(w, ".tool-btn").find(b => /Hotovo/.test(b.textContent));
  if (btn) btn.click();
  return done(w);
}
function solveBludiste(w) {
  const grid = w.document.querySelector(".maze");
  const pathCells = (grid.dataset.solution || "").split(";").filter(Boolean)
    .map(s => s.split(",").map(Number));
  pathCells.slice(1).forEach(([x, y]) => {
    const cell = w.document.querySelector(`.maze-cell[data-x="${x}"][data-y="${y}"]`);
    if (cell) cell.click();
  });
  return done(w);
}
function solveRozdil(w) {
  for (let guard = 0; guard < 50 && !done(w); guard++) {
    const scenes = $$(w, ".diff-scene");
    if (scenes.length < 2) break;
    const a = [...scenes[0].querySelectorAll(".diff-item")];
    const b = [...scenes[1].querySelectorAll(".diff-item")];
    let clicked = false;
    b.forEach((item, i) => {
      if (a[i] && item.textContent !== a[i].textContent && !item.classList.contains("found")) {
        item.click(); clicked = true;
      }
    });
    if (!clicked) break;
  }
  return done(w);
}
function solvePribeh(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const cards = $$(w, ".story-card:not(.placed)");
    if (!cards.length) break;
    cards.forEach(c => { if (!c.classList.contains("placed")) c.click(); });
  }
  return done(w);
}
function solveSchoval(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const items = $$(w, ".hide-scene .diff-item");
    const fresh = items.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); fresh[0].click();
  }
  return done(w);
}
function solveFinishTool(w) {        /* kreslení, nálepky, mozaika */
  const btn = w.document.querySelector(".tool-btn.finish");
  if (btn) btn.click();
  return done(w);
}
function solveWorld(w) {             /* počasí, zvířátka: odpověď + Další */
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); tried.clear(); continue; }
    const choices = $$(w, "#game-body .choice");
    const fresh = choices.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); fresh[0].click();
  }
  return done(w);
}
function solveXylofon(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const nextStone = w.document.querySelector(".xylo-stone.next");
    if (nextStone) { nextStone.click(); continue; }
    const btn = w.document.querySelector(".tool-btn.finish");
    if (btn) btn.click(); else break;
  }
  return done(w);
}
function solveRytmus(w) {            /* jen podle vizuálních teček */
  for (let guard = 0; guard < 80 && !done(w); guard++) {
    const dots = $$(w, ".rhythm-dot:not(.filled)");
    if (!dots.length) continue;
    const pad = w.document.querySelector(
      `.rhythm-pad[data-pad="${dots[0].dataset.pad}"]`);
    if (!pad) break;
    pad.click();
  }
  return done(w);
}
function solveSlova(w) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); tried.clear(); continue; }
    const tiles = $$(w, ".word-tile:not([disabled])")
      .filter(t => !tried.has(t));
    if (!tiles.length) { tried.clear(); continue; }
    tried.add(tiles[0]); tiles[0].click();
  }
  return done(w);
}
function solveMujden(w) {            /* řazení + otázky střídavě */
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); tried.clear(); continue; }
    const cards = $$(w, ".story-card:not(.placed)");
    if (cards.length) {
      cards.forEach(c => { if (!c.classList.contains("placed")) c.click(); });
      continue;
    }
    const choices = $$(w, "#game-body .choice")
      .filter(c => !tried.has(c));
    if (!choices.length) { tried.clear(); continue; }
    tried.add(choices[0]); choices[0].click();
  }
  return done(w);
}
function solveTecky(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); continue; }
    const dots = $$(w, ".dot-btn:not(.done)")
      .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
    if (!dots.length) break;
    dots.forEach(d => d.click());
  }
  return done(w);
}
function solveBubliny(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const bubbles = $$(w, ".bubble").filter(b => !tried.has(b));
    if (!bubbles.length) { tried.clear(); continue; }
    tried.add(bubbles[0]); bubbles[0].click();
  }
  return done(w);
}
function solveObchudek(w) {
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); continue; }
    const item = w.document.querySelector(".shop-item");
    const sumEl = w.document.querySelector(".shop-sum");
    if (!item || !sumEl) break;
    const remaining = Number(item.dataset.price) - Number(sumEl.dataset.sum);
    if (remaining === 0) {
      w.document.querySelector(".shop-pay").click(); continue;
    }
    const coins = $$(w, ".coin-row .coin")
      .map(b => ({ b, v: Number(b.dataset.coin) }))
      .filter(c => c.v <= remaining)
      .sort((a, b) => b.v - a.v);
    if (!coins.length) break;
    coins[0].b.click();
  }
  return done(w);
}
function solveTvarovy(w) {
  for (let guard = 0; guard < 80 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); continue; }
    const pieces = $$(w, ".shape-piece:not([disabled])");
    if (!pieces.length) break;
    pieces.forEach(p => { if (!p.disabled) p.click(); });
  }
  return done(w);
}
function solveSifry(w) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { nextBtn.click(); tried.clear(); continue; }
    const tiles = $$(w, ".cipher-tile:not([disabled])")
      .filter(t => !tried.has(t));
    if (!tiles.length) { tried.clear(); continue; }
    tried.add(tiles[0]); tiles[0].click();
  }
  return done(w);
}
const SOLVERS = {
  tukni: solveChoices, pexeso: solvePexeso, trideni: solveTrideni,
  puzzle: solvePuzzle, pocitej: solveChoices, pismena: solveChoices,
  omalovanky: solveOmalovanky, bludiste: solveBludiste,
  rozdil: solveRozdil, vzory: solveChoices,
  stin: solveChoices, patri: solveChoices, nepatri: solveChoices,
  pribeh: solvePribeh, schoval: solveSchoval,
  kresleni: solveFinishTool, nalepky: solveFinishTool,
  mozaika: solveFinishTool, pocasi: solveWorld, zviratka: solveWorld,
  xylofon: solveXylofon, rytmus: solveRytmus,
  slysim: solveWorld, nastroj: solveWorld,
  hodiny: solveWorld, slova: solveSlova, mujden: solveMujden,
  kamtopatri: solveWorld,
  tecky: solveTecky, bubliny: solveBubliny,
  obchudek: solveObchudek, sifry: solveSifry,
  tvarovy: solveTvarovy, codela: solveWorld,
  opak: solveWorld, velkymaly: solveWorld
};
function startViaHome(w, gameId) {
  const card = w.document.querySelector(
    `.game-card[data-catalog="SYN-MINIHY-GAME-${gameId.toUpperCase()}"]`);
  if (!card) return false;
  card.click();
  const varCard = w.document.querySelector(".var-card[data-variation]");
  if (!varCard) return false;
  varCard.click();
  return visible(w, "screen-game");
}
async function enterPin(w, pin) {
  for (const d of pin) {
    const key = $$(w, "#keypad .key").find(k => k.textContent === d);
    if (key) key.click();
  }
  await sleep(250); /* PBKDF2 hash PINu je asynchronní */
}

(async function main() {
  console.log("Samovy minihry — testy");

  /* ---------- statické kontroly souboru ---------- */
  console.log("Soubor a katalog:");
  for (const f of ["gameTukni", "gamePexeso", "gameTrideni", "gamePuzzle",
                   "gamePocitej", "gamePismena", "gameOmalovanky",
                   "gameBludiste", "gameRozdil", "gameVzory",
                   "gameStin", "gamePatri", "gameNepatri",
                   "gamePribeh", "gameSchoval",
                   "gameKresleni", "gameNalepky", "gameMozaika",
                   "gamePocasi", "gameZviratka",
                   "gameXylofon", "gameRytmus", "gameSlysim",
                   "gameNastroj", "gameHodiny", "gameSlova",
                   "gameMujden", "gameKamtopatri",
                   "gameTecky", "gameBubliny", "gameObchudek",
                   "gameSifry", "gameTvarovy", "gameCodela",
                   "gameOpak", "gameVelkymaly"]) {
    const n = (HTML.match(new RegExp("function " + f + "\\(", "g")) || []).length;
    check(`N1: ${f} definovaná právě jednou`, n === 1);
  }
  /* xmlns v generovaných SVG předlohách není síťová závislost. */
  check("žádná externí závislost kromě odkazu v rodičovské části",
    (HTML.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")
      .match(/https?:\/\//g) || []).length === 1 &&
    HTML.includes("https://zachranar.tatovacesta.cz/"));

  let w = loadApp("");
  const hook = w.SAMOVY_MINIHY;
  check("verze aplikace 0.15.0", hook && hook.version === "0.15.0");
  check("36 kategorií her", hook.games.length === 36);
  const varCounts = hook.games.map(g => (hook.variations[g.id] || []).length);
  check("360 variací celkem (320 z 0.10 + 40 nových)", varCounts.reduce((a, b) => a + b, 0) === 360);
  check("každá kategorie přesně 10 variací", varCounts.every(n => n === 10));
  const ids = new Set();
  hook.games.forEach(g => {
    ids.add(hook.gameCatalogId(g.id));
    (hook.variations[g.id] || []).forEach(v => ids.add(hook.variationCatalogId(g.id, v.id)));
  });
  check("katalogová ID jedinečná (36 + 360)", ids.size === 396);
  check("Domů ukazuje 36 karet", $$(w, ".game-card").length === 36);

  /* ---------- všech 10 her do Hotovo ---------- */
  console.log("Hry do Hotovo (věk 4–6, první variace, vč. fáze 3):");
  for (const g of hook.games) {
    w = loadApp("");
    const started = startViaHome(w, g.id);
    const finished = started && SOLVERS[g.id](w);
    const progress = JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok") || "{}");
    check(`${g.id}: start přes Domů a variace, dohráno, pokrok uložený`,
      finished && progress[g.id] === 1);
  }

  /* ---------- variace: jiná než první + Překvap mě ---------- */
  console.log("Variace:");
  w = loadApp("");
  w.document.querySelector('.game-card[data-catalog="SYN-MINIHY-GAME-VZORY"]').click();
  const varCards = $$(w, ".var-card[data-variation]");
  check("výběr variace ukazuje všech 10 variací hry", varCards.length === 10);
  varCards[varCards.length - 1].click();
  check("poslední variace Vzory dohraná", solveChoices(w));
  const lastVar = JSON.parse(w.localStorage.getItem("samovy-minihry-posledni-variace") || "{}");
  check("poslední hraná variace uložená s katalogovým ID",
    /^SYN-MINIHY-GAME-VZORY-/.test(lastVar.vzory || ""));
  w = loadApp("");
  w.document.querySelector('.game-card[data-catalog="SYN-MINIHY-GAME-TUKNI"]').click();
  w.document.querySelector(".var-card.surprise").click();
  check("Překvap mě spustí hru a jde dohrát", visible(w, "screen-game") && solveChoices(w));

  /* ---------- bludiště: řešitelnost generátoru ---------- */
  console.log("Bludiště:");
  let solvable = 0, total = 0;
  for (const size of [4, 6, 8]) for (let i = 0; i < 20; i++) {
    total++;
    const walls = hook.generateMaze(size, size);
    if (hook.solveMaze(walls, size, size)) solvable++;
  }
  check(`60 generovaných bludišť řešitelných (${solvable}/${total})`, solvable === total);

  /* ---------- PIN a rodičovská část ---------- */
  console.log("PIN a rodiče:");
  w = loadApp("");
  $(w, "parent-btn").click();
  check("první vstup: nastavení PINu", visible(w, "screen-pin"));
  await enterPin(w, "1234");
  await enterPin(w, "1234");
  check("po nastavení a potvrzení PINu rodičovská část", visible(w, "screen-parent"));
  const pinRec = JSON.parse(w.localStorage.getItem("samovy-minihry-pin") || "null");
  check("PIN uložený jen jako sůl + hash, nikdy čitelně",
    pinRec && pinRec.salt && pinRec.hash && pinRec.hash !== "1234" &&
    !JSON.stringify(pinRec).includes('"1234"'));
  check("rodičovská část ukazuje verzi 0.15.0",
    ($(w, "p-version") || {}).textContent?.includes("0.15.0"));
  check("přepínače pro všech 36 her", $$(w, "#parent-games .toggle").length === 36);
  check("pokrok v rodičovské části pro všech 36 her",
    $$(w, "#parent-progress .progress-row").length === 36);

  const pinSeed = { "samovy-minihry-pin": pinRec };
  w = loadApp("", pinSeed);
  $(w, "parent-btn").click();
  await enterPin(w, "9999");
  check("špatný PIN: zůstává na PIN obrazovce s hláškou",
    visible(w, "screen-pin") && $(w, "pin-msg").textContent.length > 0);
  await enterPin(w, "1234");
  check("správný PIN: vstup do rodičovské části", visible(w, "screen-parent"));

  /* vypnutí hry přepínačem */
  const rows = $$(w, "#parent-games .toggle-row");
  const pexesoRow = rows.find(r => r.textContent.includes("Pexeso"));
  pexesoRow.querySelector(".toggle").click();
  const savedGames = JSON.parse(w.localStorage.getItem("samovy-minihry-hry") || "{}");
  check("vypnutí Pexesa uložené", savedGames.pexeso === false);
  $(w, "parent-back").click();
  check("vypnutá hra není na Domů (35 karet)",
    $$(w, ".game-card").length === 35 &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-PEXESO"]'));

  /* ---------- N2: vypnutá hra nesmí jít spustit adresou ---------- */
  console.log("N2 regresní testy (vypnutá hra):");
  const offSeed = { "samovy-minihry-hry": { pexeso: false } };
  w = loadApp("?hra=pexeso", offSeed);
  check("N2: ?hra=pexeso u vypnuté hry vede na Domů, ne do hry ani variací",
    visible(w, "screen-home") && !visible(w, "screen-game"));
  w = loadApp("?hra=pexeso&variace=ZVIRATA", offSeed);
  check("N2: ?hra=pexeso&variace=… u vypnuté hry vede na Domů",
    visible(w, "screen-home") && !visible(w, "screen-game"));
  w = loadApp("?hra=neexistuje", offSeed);
  check("N2: neznámá hra v adrese vede na Domů",
    visible(w, "screen-home") && !visible(w, "screen-game"));
  w = loadApp("?hra=pexeso", {});
  check("kontrola: zapnutá hra adresou dál funguje (výběr variace)",
    visible(w, "screen-game") && $$(w, ".var-card").length > 0);

  /* ---------- migrace nastavení z 0.2 ---------- */
  console.log("Migrace:");
  w = loadApp("", {
    "samovy-minihry-hry": { tukni: true, pexeso: false, trideni: true,
      puzzle: true, pocitej: true, pismena: true },
    "samovy-minihry-pokrok": { tukni: 3 },
    "samovy-minihry-lang": "cs"
  });
  check("nastavení z 0.2: vypnuté Pexeso zůstává, nové hry zapnuté (35 karet)",
    $$(w, ".game-card").length === 35 &&
    !!w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-OMALOVANKY"]'));

  /* ---------- slovenština ---------- */
  console.log("Slovenština:");
  w = loadApp("?lang=sk");
  check("SK Domů: Samove minihry", $(w, "screen-home").textContent.includes("Samove minihry"));
  check("SK Domů bez českého názvu hry",
    !$(w, "screen-home").textContent.includes("Ťukni a najdi") &&
    $(w, "screen-home").textContent.includes("Ťukni a nájdi"));
  check("SK hra dohraná (Najdi rozdíl)",
    startViaHome(w, "rozdil") && solveRozdil(w) &&
    $(w, "done-title").textContent === "Hotovo!");

  /* ---------- synchronizační ID ---------- */
  console.log("Synchronizace (lokální příprava):");
  w = loadApp("", pinSeed);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  $(w, "sync-create").click();
  const fam = w.localStorage.getItem("samovy-minihry-family-id") || "";
  const dev = w.localStorage.getItem("samovy-minihry-device-id") || "";
  check("rodinné ID ve tvaru SYN-MINIHY-FAMILY-<uuid>",
    /^SYN-MINIHY-FAMILY-[0-9a-f-]{36}$/.test(JSON.parse(fam)));
  check("ID zařízení ve tvaru SYN-MINIHY-DEVICE-<uuid>",
    /^SYN-MINIHY-DEVICE-[0-9a-f-]{36}$/.test(JSON.parse(dev)));
  check("ID zobrazená zkráceně v rodičovské části",
    !$(w, "sync-ids").classList.contains("hidden") &&
    $(w, "sync-family-id").textContent.includes("…"));


  /* ---------- fáze 2: katalog jako data ---------- */
  console.log("Fáze 2 — katalog:");
  w = loadApp("");
  const cat = w.SAMOVY_MINIHY.catalog;
  check("katalog: 36 kategorií s mechanikou a věkem",
    cat.length === 36 && cat.every(g => g.mechanic && g.minAge < g.maxAge &&
      g.catalogId === "SYN-MINIHY-GAME-" + g.id.toUpperCase()));
  check("katalog: variace jako datové záznamy s ID a profily obtížnosti",
    cat.every(g => g.variations.length === 10 && g.variations.every(v =>
      v.catalogId.startsWith(g.catalogId + "-") && v.name.cs && v.name.sk &&
      v.difficultyProfiles.length === 3)));
  check("katalog: GAMES/VARIATIONS jsou pohledy na katalog",
    w.SAMOVY_MINIHY.games === cat &&
    w.SAMOVY_MINIHY.variations.tukni === cat[0].variations);
  check("aplikace označená jako lokální verze 0.15.0",
    $(w, "foot-version").textContent.includes("0.15.0") &&
    $(w, "foot-version").textContent.includes("lokální"));

  /* ---------- fáze 2: lokalizace přes klíče ---------- */
  console.log("Fáze 2 — lokalizace CZ/SK:");
  const csKeys = Object.keys(w.SAMOVY_MINIHY.strings.cs).sort();
  const skKeys = Object.keys(w.SAMOVY_MINIHY.strings.sk).sort();
  check("lokalizační klíče CZ a SK přesně stejné (žádný chybějící překlad)",
    JSON.stringify(csKeys) === JSON.stringify(skKeys) && csKeys.length > 100);
  const screenText = (ww) => ["screen-home", "screen-game", "screen-done",
    "screen-pin", "screen-parent"].map(id => $(ww, id).textContent).join(" ");
  w = loadApp("?lang=sk&hra=tukni&variace=ZVIRATA");
  const skText = screenText(w);
  const czechOnly = ["Ťukni a najdi", "Pro rodiče", "Kolik je ti let",
    "Vyber si téma", "✕ Ukončit", "Nápověda", "Zopakovat", "Pokračovat",
    "Zvuk a předčítání", "Přístupnost", "Klidný režim", "Větší text",
    "Samovy minihry", "lokální verze",
    "Čí je to stín?", "Co k sobě patří?", "Kdo sem nepatří?",
    "Co se stalo?", "Kdepak se schoval?", "Hry pro tvůj věk",
    "Nakresli si svět", "Vytvoř si obrázek", "Barevná mozaika",
    "Počasí a roční období", "Naše zvířátka", "Ukládat výtvory",
    "Samův xylofon", "Co slyšíš?", "Poznej nástroj",
    "Skládání slov", "Můj den", "Kam to patří?",
    "Spoj tečky", "Klidné bubliny", "Samův obchůdek"];
  check("SK režim bez českých zbytků (Domů, hra, rodiče, ovládání)",
    czechOnly.every(t => !skText.includes(t)) &&
    skText.includes("Ťukni a nájdi") && skText.includes("Nápoveda"));
  w = loadApp("?lang=cs&hra=tukni&variace=ZVIRATA");
  const csText = screenText(w);
  const slovakOnly = ["Ťukni a nájdi", "Pre rodičov", "Koľko máš rokov",
    "Vyber si tému", "✕ Ukončiť", "Nápoveda", "Zopakovať", "Pokračovať",
    "Zvuk a predčítanie", "Prístupnosť", "Pokojný režim", "Väčší text",
    "Samove minihry", "lokálna verzia",
    "Čí je to tieň?", "Čo k sebe patrí?", "Kto sem nepatrí?",
    "Čo sa stalo?", "Kde sa schoval?", "Hry pre tvoj vek",
    "Nakresli si svet", "Vytvor si obrázok", "Farebná mozaika",
    "Počasie a ročné obdobia", "Naše zvieratká", "Ukladať výtvory",
    "Samov xylofón", "Čo počuješ?", "Spoznaj nástroj",
    "Skladanie slov", "Môj deň", "Kam to patrí?",
    "Spoj bodky", "Pokojné bubliny", "Samov obchodík"];
  check("CZ režim bez slovenských zbytků",
    slovakOnly.every(t => !csText.includes(t)) &&
    csText.includes("Ťukni a najdi") && csText.includes("Nápověda"));

  /* ---------- fáze 2: zvuk a předčítání ---------- */
  console.log("Fáze 2 — zvuk a předčítání:");
  w = loadApp("", null, mockSpeech);
  check("výchozí: zvuk zapnutý, automatické čtení vypnuté (klidný start)",
    w.SAMOVY_MINIHY.getSettings().sound === true &&
    w.SAMOVY_MINIHY.getSettings().autoRead === false);
  startViaHome(w, "tukni");
  check("bez automatického čtení se samo nic nepřečte", w.__spoken.length === 0);
  $(w, "speak-btn").click();
  check("reproduktor přečte zadání česky (cs-CZ)",
    w.__spoken.length === 1 && w.__spoken[0].lang === "cs-CZ" &&
    w.__spoken[0].text === $(w, "task-text").textContent);
  $(w, "repeat-btn").click();
  check("opakování zadání přečte zadání znovu a ukáže text",
    w.__spoken.length === 2 &&
    !$(w, "hint-box").classList.contains("hidden") &&
    $(w, "hint-box").textContent === $(w, "task-text").textContent);
  w = loadApp("?lang=sk&hra=tukni&variace=ZVIRATA", null, mockSpeech);
  $(w, "speak-btn").click();
  check("SK režim čte slovensky (sk-SK)",
    w.__spoken.length === 1 && w.__spoken[0].lang === "sk-SK");
  w = loadApp("?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { sound: false } }, mockSpeech);
  $(w, "speak-btn").click();
  check("vypnutý zvuk: reproduktor nemluví, text zadání zůstává, bez chyby",
    w.__spoken.length === 0 &&
    $(w, "hint-box").textContent === $(w, "task-text").textContent &&
    $(w, "speak-btn").textContent === "🔇");
  w = loadApp("?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { autoRead: true } }, mockSpeech);
  check("automatické čtení zapnuté rodičem přečte zadání samo",
    w.__spoken.length >= 1 &&
    w.__spoken[w.__spoken.length - 1].text === $(w, "task-text").textContent);
  w = loadApp("?hra=tukni&variace=ZVIRATA"); /* jsdom nemá speechSynthesis */
  let noSpeechError = false;
  try {
    $(w, "speak-btn").click(); $(w, "repeat-btn").click();
    $(w, "hint-btn").click();
  } catch (e) { noSpeechError = true; }
  check("bez speechSynthesis žádná chyba a hra jde dál dohrát",
    !noSpeechError && solveChoices(w));
  check("žádný mikrofon/nahrávání v kódu",
    !/getUserMedia|MediaRecorder|webkitSpeechRecognition/.test(HTML));

  /* ---------- fáze 2: nápověda / pauza / opakování ---------- */
  console.log("Fáze 2 — nápověda a pauza:");
  for (const g of hook.games) {
    w = loadApp(`?hra=${g.id}`);
    const hasControls = ["speak-btn", "repeat-btn", "hint-btn", "pause-btn"]
      .every(id => !!$(w, id));
    $(w, "hint-btn").click();
    const hintShown = !$(w, "hint-box").classList.contains("hidden") &&
      $(w, "hint-box").textContent.length > 10;
    check(`${g.id}: reproduktor, opakování, nápověda i pauza v každé hře`,
      hasControls && hintShown);
  }
  w = loadApp("?hra=tukni&variace=ZVIRATA");
  $(w, "pause-btn").click();
  check("pauza ukáže klidnou obrazovku přes hru",
    !$(w, "pause-overlay").classList.contains("hidden") &&
    $(w, "pause-title").textContent === "Pauza");
  $(w, "pause-resume").click();
  check("pokračování pauzu zavře a hra jde dohrát",
    $(w, "pause-overlay").classList.contains("hidden") && solveChoices(w));
  w = loadApp("?hra=pexeso&variace=ZVIRATA");
  $(w, "pause-btn").click();
  $(w, "pause-home").click();
  check("z pauzy jde odejít Domů",
    visible(w, "screen-home") &&
    $(w, "pause-overlay").classList.contains("hidden"));

  /* ---------- fáze 2: přístupnost modulárně ---------- */
  console.log("Fáze 2 — přístupnost:");
  w = loadApp("");
  check("výchozí klidný režim zapnutý, ostatní volby vypnuté",
    w.document.body.classList.contains("calm") &&
    !w.document.body.classList.contains("big-text") &&
    !w.document.body.classList.contains("fewer-objects"));
  w = loadApp("", { "samovy-minihry-nastaveni":
    { calm: false, bigText: true, reduceMotion: true, fewerObjects: true } });
  check("uložená přístupnostní nastavení se použijí (třídy na body)",
    !w.document.body.classList.contains("calm") &&
    w.document.body.classList.contains("big-text") &&
    w.document.body.classList.contains("reduce-motion") &&
    w.document.body.classList.contains("fewer-objects"));
  w = loadApp("?hra=tukni&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: jen 2 odpovědi", $$(w, "#game-body .choice").length === 2);
  w = loadApp("?hra=pexeso&variace=ZVIRATA&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: pexeso má méně karet (12 místo 16)",
    $$(w, ".mem-card").length === 12);
  w = loadApp("", pinSeed);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  const settingToggles = $$(w, "#screen-parent [data-setting]");
  check("rodičovské přepínače zvuku/přístupnosti/adaptace/výtvory za PINem (8 voleb)",
    settingToggles.length === 8);
  settingToggles.find(b => b.dataset.setting === "bigText").click();
  const savedSettings = JSON.parse(
    w.localStorage.getItem("samovy-minihry-nastaveni") || "{}");
  check("přepnutí většího textu se uloží a hned použije",
    savedSettings.bigText === true &&
    w.document.body.classList.contains("big-text"));
  check("v nastavení ani záznamu kol není PIN",
    !JSON.stringify(savedSettings).includes("1234"));

  /* ---------- fáze 2: adaptivní obtížnost ---------- */
  console.log("Fáze 2 — adaptace:");
  const kolaSeed = (game, last, level) => ({ "samovy-minihry-kola":
    { [game]: { correct: 0, wrong: 0, hints: 0, sessions: 1,
               level: level || 0, last } } });
  w = loadApp("?hra=pexeso&variace=ZVIRATA",
    kolaSeed("pexeso", [true, true, true, true, true, true]));
  solvePexeso(w);
  check("po opakovaném úspěchu nabídka těžší na obrazovce Hotovo",
    done(w) && !$(w, "adapt-box").classList.contains("hidden") &&
    $(w, "adapt-yes").textContent.includes("těžší"));
  $(w, "adapt-yes").click();
  const kolaAfter = JSON.parse(w.localStorage.getItem("samovy-minihry-kola"));
  check("přijetí nabídky uloží úroveň +1 pro hru", kolaAfter.pexeso.level === 1);
  w = loadApp("?hra=tukni&variace=ZVIRATA&vek=2-4",
    kolaSeed("tukni", [true, true, true, true, true, true], 1));
  check("těžší úroveň: i pro 2–4 jsou 3 odpovědi (max. 3 vždy)",
    $$(w, "#game-body .choice").length === 3);
  w = loadApp("?hra=bludiste&variace=ZAHRADA",
    kolaSeed("bludiste", [false, false, true, false, false, false]));
  solveBludiste(w);
  check("po obtížích nabídka lehčí, bez trestu",
    done(w) && !$(w, "adapt-box").classList.contains("hidden") &&
    $(w, "adapt-yes").textContent.includes("lehčí"));
  $(w, "adapt-no").click();
  check("odmítnutí nabídky úroveň nemění a nabídku schová",
    $(w, "adapt-box").classList.contains("hidden") &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-kola")).bludiste.level === 0);
  w = loadApp("?hra=tukni&variace=ZVIRATA", Object.assign(
    kolaSeed("tukni", [true, true, true, true, true, true]),
    { "samovy-minihry-nastaveni": { adapt: false } }));
  solveChoices(w);
  check("vypnutá adaptace: žádná nabídka ani po úspěších",
    done(w) && $(w, "adapt-box").classList.contains("hidden"));
  w = loadApp("?hra=pexeso&variace=ZVIRATA");
  const cards = $$(w, ".mem-card");
  const firstFace = cards[0].dataset.face;
  const other = cards.find(c => c.dataset.face !== firstFace);
  const mate = cards.find((c, i) => i > 0 && c.dataset.face === firstFace);
  cards[0].click(); other.click();       /* neshoda */
  cards[0].click(); mate.click();        /* shoda */
  const kolaPexeso = JSON.parse(
    w.localStorage.getItem("samovy-minihry-kola") || "{}");
  check("záznam kol lokálně: správná i chybná odpověď pexesa",
    kolaPexeso.pexeso && kolaPexeso.pexeso.correct === 1 &&
    kolaPexeso.pexeso.wrong === 1);

  /* ---------- fáze 2: migrace a vypnutá hra dál ---------- */
  console.log("Fáze 2 — migrace a přepínače:");
  w = loadApp("", {
    "samovy-minihry-hry": { pexeso: false },
    "samovy-minihry-pokrok": { tukni: 7 },
    "samovy-minihry-lang": '"sk"'
  });
  check("migrace z 0.3.1: pokrok, jazyk i vypnutá hra zachované, nová nastavení výchozí",
    $$(w, ".game-card").length === 35 &&
    w.SAMOVY_MINIHY.getSettings().sound === true &&
    w.SAMOVY_MINIHY.getSettings().calm === true &&
    $(w, "screen-home").textContent.includes("Samove minihry"));
  w = loadApp("?hra=pexeso&variace=ZVIRATA", {
    "samovy-minihry-hry": { pexeso: false },
    "samovy-minihry-nastaveni": { sound: true, autoRead: true, adapt: true }
  }, mockSpeech);
  check("vypnutá hra nespustitelná ani se zvukem/adaptací (adresa vede Domů)",
    visible(w, "screen-home") && !visible(w, "screen-game") &&
    w.__spoken.length === 0);

  /* ---------- fáze 3: nové hry ---------- */
  console.log("Fáze 3 — katalog a názvy:");
  w = loadApp("");
  const p3 = w.SAMOVY_MINIHY.phase3;
  const newIds = ["stin", "patri", "nepatri", "pribeh", "schoval"];
  check("5 nových kategorií fáze 3 v katalogu s mechanikou",
    newIds.every(id => {
      const g = w.SAMOVY_MINIHY.catalog.find(x => x.id === id);
      return g && g.mechanic && g.variations.length === 10 &&
        g.name.cs && g.name.sk && g.desc.cs && g.desc.sk;
    }));
  check("názvy fáze 3 CZ přesně podle kapitoly 07",
    ["Čí je to stín?", "Co k sobě patří?", "Kdo sem nepatří?",
     "Co se stalo?", "Kdepak se schoval?"].every(n =>
      $(w, "screen-home").textContent.includes(n)));
  w = loadApp("?lang=sk");
  check("názvy fáze 3 SK na Domů, bez českých názvů",
    ["Čí je to tieň?", "Čo k sebe patrí?", "Kto sem nepatrí?",
     "Čo sa stalo?", "Kde sa schoval?"].every(n =>
      $(w, "screen-home").textContent.includes(n)) &&
    !$(w, "screen-home").textContent.includes("Kdepak se schoval?"));
  check("SK nová hra dohraná (Co k sobě patří) se slovenským závěrem",
    startViaHome(w, "patri") && solveChoices(w) &&
    $(w, "done-title").textContent === "Hotovo!" &&
    $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 3 — jednoznačnost a generátory:");
  const uniq = a => new Set(a).size === a.length;
  let shadowOk = true, pairOk = true, oddOk = true,
      storyOk = true, hideOk = true;
  for (const [varId, pool] of Object.entries(p3.shadow)) {
    if (pool.length < 7 || !uniq(pool.map(i => i[0])) ||
        !pool.every(i => i[1] && i[2])) shadowOk = false;
    for (let i = 0; i < 60; i++) {
      const r = p3.makeShadowRound(varId, 3);
      if (r.options.length !== 3 || !uniq(r.options.map(x => x[0])) ||
          r.options.filter(x => x === r.target).length !== 1)
        shadowOk = false;
    }
  }
  check("stín: sady 7+ položek CZ+SK, 60 zadání/variaci jednoznačných",
    shadowOk);
  for (const [varId, pool] of Object.entries(p3.pairs)) {
    if (pool.length < 6 || !uniq(pool.map(p => p.a[0])) ||
        !uniq(pool.map(p => p.b[0])) ||
        !pool.every(p => p.a[1] && p.a[2] && p.b[1] && p.b[2]))
      pairOk = false;
    for (let i = 0; i < 60; i++) {
      const r = p3.makePairRound(varId, 3);
      if (r.options.length !== 3 || !uniq(r.options.map(x => x[0])) ||
          r.options.filter(x => x === r.answer).length !== 1)
        pairOk = false;
    }
  }
  check("patří: dvojice se nekříží (a i b jedinečné), řešení právě jedno",
    pairOk);
  for (const [varId, pool] of Object.entries(p3.odd)) {
    if (pool.length < 6) oddOk = false;
    for (const g of pool) {
      if (!g.why.cs || !g.why.sk || g.items.length !== 3 ||
          g.items.some(i => i[0] === g.odd[0]) ||
          !uniq(g.items.map(i => i[0]))) oddOk = false;
    }
    for (const level of [1, 2, 3]) for (let i = 0; i < 40; i++) {
      const r = p3.makeOddRound(varId, level);
      if (r.options.length !== 3 || !uniq(r.options.map(x => x[0])) ||
          r.options.filter(x => x === r.odd).length !== 1 ||
          !r.why.cs || !r.why.sk) oddOk = false;
    }
  }
  check("nepatří: vždy 3 obrázky, právě jeden nepatří, vysvětlení CZ+SK",
    oddOk);
  for (const [varId, pool] of Object.entries(p3.stories)) {
    if (pool.length < 4 ||
        !pool.some(s => s.steps.length === 3) ||
        !pool.some(s => s.steps.length === 4)) storyOk = false;
    for (const s of pool) {
      if (![3, 4].includes(s.steps.length) ||
          !uniq(s.steps.map(x => x[0])) ||
          !s.steps.every(x => x[1] && x[2])) storyOk = false;
    }
    for (const n of [3, 4]) for (let i = 0; i < 40; i++) {
      if (p3.makeStoryRound(varId, n).story.steps.length !== n)
        storyOk = false;
    }
  }
  check("příběh: každá variace příběhy o 3 i 4 krocích, kroky jedinečné",
    storyOk);
  for (const [varId, scene] of Object.entries(p3.hide)) {
    if (scene.items.length !== 9 || !uniq(scene.items.map(i => i[0])) ||
        !scene.items.every(i => i[1] && i[2])) hideOk = false;
    for (const n of [6, 9]) for (let i = 0; i < 40; i++) {
      const r = p3.makeHideRound(varId, n);
      if (r.items.length !== n || !uniq(r.items.map(x => x[0])) ||
          r.items.filter(x => x === r.target).length !== 1)
        hideOk = false;
    }
  }
  check("schoval: scény 9 obrázků, cíl ve scéně právě jednou", hideOk);
  /* desítky konkrétních zadání na kategorii z generátorů */
  const taskCounts = {
    stin: Object.values(p3.shadow).reduce((a, pool) => a + pool.length, 0),
    patri: Object.values(p3.pairs).reduce((a, pool) => a + pool.length, 0),
    nepatri: Object.values(p3.odd).reduce((a, pool) => a + pool.length * 3, 0),
    pribeh: Object.values(p3.stories).reduce((a, pool) => a + pool.length, 0),
    schoval: Object.values(p3.hide).reduce((a, sc) => a + sc.items.length, 0)
  };
  check("desítky zadání na kategorii (cíle/dvojice/skupiny/příběhy/scény)",
    taskCounts.stin >= 40 && taskCounts.patri >= 40 &&
    taskCounts.nepatri >= 100 && taskCounts.schoval >= 50 &&
    taskCounts.pribeh >= 24);

  console.log("Fáze 3 — věk, přístupnost, přepínače, migrace:");
  w = loadApp("?vek=2-4");
  const groupTitles = $$(w, ".game-group-title").map(h => h.textContent);
  check("Domů 2–4: skupiny podle věku, vhodné hry první",
    groupTitles.length === 2 &&
    groupTitles[0].includes("tvůj věk") &&
    $$(w, ".game-card").length === 36);
  w = loadApp("?hra=pribeh&variace=DOMOV&vek=2-4");
  check("příběh pro 2–4: 3 obrázky", $$(w, ".story-card").length === 3);
  w = loadApp("?hra=pribeh&variace=DOMOV&vek=6-9");
  check("příběh pro 6–9: 4 obrázky", $$(w, ".story-card").length === 4);
  w = loadApp("?hra=schoval&variace=ZAHRADA&vek=2-4");
  check("schoval pro 2–4: scéna 6 obrázků",
    $$(w, ".hide-scene .diff-item").length === 6);
  w = loadApp("?hra=schoval&variace=ZAHRADA&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: schoval má 6 obrázků i pro 6–9",
    $$(w, ".hide-scene .diff-item").length === 6);
  w = loadApp("?hra=stin&variace=ZVIRATA",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: stín má 2 odpovědi",
    $$(w, "#game-body .choice").length === 2 &&
    !!w.document.querySelector(".shadow-emoji"));
  w = loadApp("?hra=nepatri&variace=ZVIRATA&vek=2-4",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("nepatří má vždy 3 obrázky (jinak nejednoznačné)",
    $$(w, "#game-body .choice").length === 3);
  for (const id of newIds) {
    w = loadApp(`?hra=${id}&variace=${w.SAMOVY_MINIHY.variations[id][0].id}`);
    $(w, "hint-btn").click();
    const hint = $(w, "hint-box").textContent;
    $(w, "pause-btn").click();
    const pausedOk = !$(w, "pause-overlay").classList.contains("hidden");
    $(w, "pause-resume").click();
    check(`${id}: nápověda, pauza a ✕ Ukončit v nové hře`,
      hint.length > 10 && pausedOk &&
      $(w, "exit-btn").textContent.includes("Ukončit"));
  }
  w = loadApp("?hra=stin&variace=ZVIRATA",
    { "samovy-minihry-hry": { stin: false } });
  check("vypnutá nová hra nespustitelná adresou ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game") &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-STIN"]'));
  w = loadApp("", {
    "samovy-minihry-hry": { tukni: true, pexeso: true, trideni: true,
      puzzle: true, pocitej: true, pismena: true, omalovanky: true,
      bludiste: true, rozdil: false, vzory: true },
    "samovy-minihry-pokrok": { tukni: 5, rozdil: 2 },
    "samovy-minihry-nastaveni": { sound: false, calm: true },
    "samovy-minihry-lang": '"sk"'
  });
  check("migrace z 0.4: nové hry výchozí zapnuté, vypnutá i nastavení drží",
    $$(w, ".game-card").length === 35 &&
    newIds.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-ROZDIL"]') &&
    w.SAMOVY_MINIHY.getSettings().sound === false &&
    $(w, "screen-home").textContent.includes("Samove minihry"));
  w = loadApp("?hra=pribeh&variace=ZVIRATA&vek=6-9");
  check("příběh dohrán ťukáním v pořadí, pokrok uložený",
    solvePribeh(w) &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).pribeh === 1);



  /* ---------- fáze 4: kreativita a svět ---------- */
  console.log("Fáze 4 — katalog a názvy:");
  w = loadApp("");
  const p4 = w.SAMOVY_MINIHY.phase4;
  const newIds4 = ["kresleni", "nalepky", "mozaika", "pocasi", "zviratka"];
  check("5 kategorií fáze 4 v katalogu (10 variací každá)",
    newIds4.every(id => {
      const g = w.SAMOVY_MINIHY.catalog.find(x => x.id === id);
      return g && g.mechanic && g.variations.length === 10 &&
        g.name.cs && g.name.sk && g.desc.cs && g.desc.sk;
    }));
  check("názvy fáze 4 CZ na Domů",
    ["Nakresli si svět", "Vytvoř si obrázek", "Barevná mozaika",
     "Počasí a roční období", "Naše zvířátka"].every(n =>
      $(w, "screen-home").textContent.includes(n)));
  w = loadApp("?lang=sk");
  check("názvy fáze 4 SK na Domů, bez českých názvů",
    ["Nakresli si svet", "Vytvor si obrázok", "Farebná mozaika",
     "Počasie a ročné obdobia", "Naše zvieratká"].every(n =>
      $(w, "screen-home").textContent.includes(n)) &&
    !$(w, "screen-home").textContent.includes("Nakresli si svět"));
  w = loadApp("?vek=2-4");
  const cardOrder = $$(w, ".game-card").map(c => c.dataset.catalog);
  check("Domů 2–4: kreslení/nálepky (od 2 let) před počasím (od 3 let)",
    cardOrder.indexOf("SYN-MINIHY-GAME-KRESLENI") <
      cardOrder.indexOf("SYN-MINIHY-GAME-POCASI") &&
    cardOrder.length === 36);

  console.log("Fáze 4 — svět: data a jednoznačnost:");
  let worldOk = true, worldQuestions = 0;
  for (const [gameId, vars] of Object.entries(p4.world)) {
    if (Object.keys(vars).length !== 10) worldOk = false;
    for (const [varId, pool] of Object.entries(vars)) {
      if (pool.length !== 6) worldOk = false;
      for (const q of pool) {
        worldQuestions++;
        if (!q.q.cs || !q.q.sk || !q.why.cs || !q.why.sk ||
            q.options.length !== 3 ||
            q.options.filter(o => o[3] === 1).length !== 1 ||
            !q.options.every(o => o[0] && o[1] && o[2]) ||
            new Set(q.options.map(o => o[1])).size !== 3 ||
            new Set(q.options.map(o => o[2])).size !== 3) worldOk = false;
      }
      for (const count of [2, 3]) for (let i = 0; i < 40; i++) {
        const r = p4.makeWorldRound(gameId, varId, count);
        if (r.options.length !== count ||
            r.options.filter(o => o[3] === 1).length !== 1) worldOk = false;
      }
    }
  }
  check(`svět: 120 otázek (2×10×6) CZ+SK, právě jedna správná, vysvětlení`,
    worldOk && worldQuestions === 120);
  check("mozaika: 10 vzorů, řádky stejně dlouhé, barvy známé",
    Object.keys(p4.mosaicPatterns).length === 10 &&
    Object.values(p4.mosaicPatterns).every(rows =>
      rows.every(r => r.length === rows[0].length) &&
      rows.join("").split("").every(ch => ch === "." || "PYORGBWD".includes(ch))));
  check("nálepky: 10 scén po 8 nálepkách",
    Object.keys(p4.stickerScenes).length === 10 &&
    Object.values(p4.stickerScenes).every(sc => sc.stickers.length === 8));

  console.log("Fáze 4 — kreativní hry:");
  const drawStroke = (ww) => {
    const canvas = ww.document.querySelector(".draw-canvas");
    const ev = (type, x, y) => canvas.dispatchEvent(
      new ww.MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
    ev("pointerdown", 100, 100); ev("pointermove", 200, 160);
    ev("pointermove", 300, 120); ev("pointerup", 300, 120);
    return canvas;
  };
  w = loadApp("?hra=kresleni&variace=ZAHRADA");
  check("kreslení: plátno, paleta, 3 štětce, guma",
    !!w.document.querySelector(".draw-canvas") &&
    $$(w, ".swatch").length === 8 &&
    $$(w, "[data-brush]").length === 3 &&
    $$(w, ".tool-btn").some(b => b.textContent.includes("Guma")));
  let canvas = drawStroke(w);
  check("kreslení: tah prstem se zaznamená", canvas.dataset.strokes === "1");
  $$(w, ".tool-btn").find(b => b.textContent === "Zpět").click();
  check("kreslení: Zpět tah odebere", canvas.dataset.strokes === "0");
  drawStroke(w);
  $$(w, ".tool-btn").find(b => b.textContent.includes("Guma")).click();
  drawStroke(w);
  check("kreslení: guma kreslí dalším tahem", canvas.dataset.strokes === "2");
  check("kreslení dohrané do Hotovo, bez záznamu kol (nehodnotí se)",
    solveFinishTool(w) &&
    !JSON.parse(w.localStorage.getItem("samovy-minihry-kola") || "{}").kresleni &&
    $(w, "adapt-box").classList.contains("hidden"));

  w = loadApp("?hra=nalepky&variace=ZAHRADA");
  check("nálepky: scéna a zásobník 8 nálepek",
    !!w.document.querySelector(".sticker-scene") &&
    $$(w, ".sticker-btn").length === 8);
  $$(w, ".sticker-btn")[0].click();
  const stage = w.document.querySelector(".sticker-scene");
  check("nálepky: ťuknutí přidá nálepku do scény",
    stage.dataset.count === "1" && $$(w, ".sticker").length === 1);
  stage.click();
  check("nálepky: ťuknutí do scény nálepku přesune",
    w.document.querySelector(".sticker").style.top === "50%");
  $$(w, ".sticker-btn")[1].click();
  $$(w, ".tool-btn").find(b => b.textContent === "Zpět").click();
  check("nálepky: Zpět odebere poslední přidání", stage.dataset.count === "1");
  $$(w, ".tool-btn").find(b => b.textContent.includes("Odebrat")).click();
  check("nálepky: odebrání nálepky", stage.dataset.count === "0");
  $$(w, ".sticker-btn")[2].click();
  check("nálepky dohrané do Hotovo", solveFinishTool(w));

  w = loadApp("?hra=mozaika&variace=SRDCE");
  const mosaicCells = () => $$(w, ".mosaic-cell[data-target]");
  check("mozaika: vzor viditelný, políčka s cílovou barvou",
    !w.document.querySelector(".mosaic-preview").classList.contains("hidden") &&
    mosaicCells().length > 10);
  const firstCell = mosaicCells()[0];
  const wrongSwatch = $$(w, ".swatch")
    .find(s => s.dataset.color !== firstCell.dataset.target);
  wrongSwatch.click(); firstCell.click();
  check("mozaika podle vzoru: špatná barva se nevyplní, jen jemná hláška",
    w.document.querySelector(".mosaic").dataset.filled === "0" &&
    $(w, "feedback").textContent.includes("nepatří"));
  for (let i = 0; i < mosaicCells().length; i++) {
    const cell = mosaicCells()[i];
    $$(w, ".swatch").find(s => s.dataset.color === cell.dataset.target).click();
    cell.click();
  }
  check("mozaika podle vzoru: vyplněná celá, pochvala",
    Number(w.document.querySelector(".mosaic").dataset.filled) ===
      mosaicCells().length &&
    $(w, "feedback").textContent.includes("vzoru"));
  check("mozaika dohraná do Hotovo", solveFinishTool(w));
  w = loadApp("?hra=mozaika&variace=KVET");
  $$(w, ".tool-btn").find(b => b.textContent === "Volně").click();
  const freeCell = $$(w, ".mosaic-cell[data-target]")[0];
  freeCell.click();
  check("mozaika volně: vzor schovaný, libovolná barva vyplní",
    w.document.querySelector(".mosaic-preview").classList.contains("hidden") &&
    w.document.querySelector(".mosaic").dataset.filled === "1" &&
    !!$$(w, ".mosaic-cell[data-target]")[0].dataset.filledColor);

  console.log("Fáze 4 — svět: hraní a vysvětlení:");
  w = loadApp("?hra=pocasi&variace=JARO");
  check("počasí: max. 3 odpovědi s popisky",
    $$(w, "#game-body .choice").length === 3 &&
    $$(w, ".choice-label").length === 3);
  for (const c of $$(w, "#game-body .choice")) {
    c.click();
    if (w.document.querySelector(".world-why")) break;
  }
  check("počasí: po správné odpovědi vysvětlení a tlačítko Další",
    !!w.document.querySelector(".world-why") &&
    w.document.querySelector(".world-why").textContent.length > 5 &&
    !!w.document.querySelector(".world-next"));
  check("počasí dohrané do Hotovo", solveWorld(w));
  w = loadApp("?lang=sk&hra=zviratka&variace=FARMA");
  check("zvířátka SK dohraná se slovenským závěrem",
    solveWorld(w) && $(w, "done-text").textContent.includes("radosť"));
  w = loadApp("?hra=zviratka&variace=LES",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: svět má 2 odpovědi",
    $$(w, "#game-body .choice").length === 2);
  for (const id of newIds4) {
    w = loadApp(`?hra=${id}&variace=${w.SAMOVY_MINIHY.variations[id][0].id}`);
    $(w, "hint-btn").click();
    const hint = $(w, "hint-box").textContent;
    $(w, "pause-btn").click();
    const pausedOk = !$(w, "pause-overlay").classList.contains("hidden");
    $(w, "pause-resume").click();
    check(`${id}: nápověda, pauza a ✕ Ukončit v nové hře`,
      hint.length > 10 && pausedOk &&
      $(w, "exit-btn").textContent.includes("Ukončit"));
  }
  w = loadApp("?lang=sk&hra=kresleni&variace=ZAHRADA");
  check("SK kreslení: slovenské zadání",
    $(w, "task-text").textContent.includes("Nakresli si svoj svet"));

  console.log("Fáze 4 — ukládání výtvorů jen se souhlasem:");
  w = loadApp("?hra=kresleni&variace=ZAHRADA");
  check("výchozí: ukládání výtvorů vypnuté",
    w.SAMOVY_MINIHY.getSettings().saveCreations === false);
  drawStroke(w);
  solveFinishTool(w);
  check("bez souhlasu se výtvor po Hotovo neuloží",
    w.localStorage.getItem("samovy-minihry-vytvory") === null &&
    !$(w, "done-text").textContent.includes("uložený"));
  check("saveCreation bez souhlasu nic neuloží (vynucené v logice)",
    w.SAMOVY_MINIHY.phase4.saveCreation("kresleni", "ZAHRADA",
      { bg: "#fff", strokes: [] }) === false &&
    w.localStorage.getItem("samovy-minihry-vytvory") === null);
  w = loadApp("?hra=kresleni&variace=LES",
    { "samovy-minihry-nastaveni": { saveCreations: true } });
  drawStroke(w);
  solveFinishTool(w);
  let creations = JSON.parse(w.localStorage.getItem("samovy-minihry-vytvory") || "[]");
  check("se souhlasem se kresba uloží lokálně + hláška dítěti",
    creations.length === 1 && creations[0].game === "kresleni" &&
    creations[0].variation === "LES" &&
    creations[0].id.startsWith("SYN-MINIHY-CREATION-") &&
    $(w, "done-text").textContent.includes("uložený"));
  $(w, "home-btn").click();
  startViaHome(w, "nalepky");
  $$(w, ".sticker-btn")[0].click();
  solveFinishTool(w);
  $(w, "home-btn").click();
  startViaHome(w, "mozaika");
  $$(w, ".tool-btn").find(b => b.textContent === "Volně").click();
  $$(w, ".mosaic-cell[data-target]")[0].click();
  solveFinishTool(w);
  creations = JSON.parse(w.localStorage.getItem("samovy-minihry-vytvory") || "[]");
  check("se souhlasem se ukládají i nálepky a mozaika",
    creations.length === 3 &&
    creations.map(c => c.game).join(",") === "kresleni,nalepky,mozaika");
  const fakeCreations = Array.from({ length: 12 }, (_, i) => ({
    id: "old-" + i, game: "kresleni", variation: "ZAHRADA",
    at: 1700000000000 + i, data: { bg: "#FFFFFF", strokes: [] }
  }));
  w = loadApp("?hra=nalepky&variace=LES", {
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-vytvory": fakeCreations
  });
  $$(w, ".sticker-btn")[0].click();
  solveFinishTool(w);
  creations = JSON.parse(w.localStorage.getItem("samovy-minihry-vytvory") || "[]");
  check("limit 12 výtvorů: nejstarší se nahradí novým",
    creations.length === 12 && creations[0].id === "old-1" &&
    creations[11].game === "nalepky");

  console.log("Fáze 4 — galerie za PINem, mazání, přepínač:");
  w = loadApp("", {
    "samovy-minihry-pin": pinRec,
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-vytvory": [
      { id: "c1", game: "nalepky", variation: "ZAHRADA", at: 1700000000000,
        data: { stickers: [{ e: "🌻", x: 50, y: 50 }] } },
      { id: "c2", game: "mozaika", variation: "SRDCE", at: 1700000100000,
        data: { cols: 8, fills: Array(48).fill(null) } }
    ]
  });
  check("galerie není vidět bez PINu (rodičovská část schovaná)",
    !visible(w, "screen-parent") &&
    !$(w, "screen-home").textContent.includes("Smazat"));
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("galerie za PINem: 2 výtvory, počet a náhledy",
    visible(w, "screen-parent") &&
    $$(w, "#parent-gallery .creation").length === 2 &&
    $(w, "p-creations-count").textContent.includes("2 z 12"));
  const saveToggle = $$(w, "#screen-parent [data-setting]")
    .find(b => b.dataset.setting === "saveCreations");
  check("přepínač ukládání za PINem ukazuje Zapnuto",
    saveToggle && saveToggle.textContent === "Zapnuto");
  saveToggle.click();
  check("vypnutí ukládání se uloží, galerie zůstává",
    JSON.parse(w.localStorage.getItem("samovy-minihry-nastaveni"))
      .saveCreations === false &&
    $$(w, "#parent-gallery .creation").length === 2);
  $$(w, "#parent-gallery .creation .btn")[0].click();
  check("mazání jednoho výtvoru z galerie",
    $$(w, "#parent-gallery .creation").length === 1 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-vytvory")).length === 1);
  $(w, "creations-delete-all").click();
  check("mazání všech chce potvrzení",
    !$(w, "creations-delete-box").classList.contains("hidden"));
  $(w, "creations-delete-yes").click();
  check("po potvrzení jsou výtvory smazané",
    $$(w, "#parent-gallery .creation").length === 0 &&
    w.localStorage.getItem("samovy-minihry-vytvory") === null &&
    $(w, "parent-gallery").textContent.includes("žádný výtvor"));

  console.log("Fáze 4 — přepínače a migrace z 0.5:");
  w = loadApp("?hra=mozaika&variace=KVET",
    { "samovy-minihry-hry": { mozaika: false } });
  check("vypnutá nová hra nespustitelná adresou ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game") &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-MOZAIKA"]'));
  const games05 = {};
  ["tukni","pexeso","trideni","puzzle","pocitej","pismena","omalovanky",
   "bludiste","rozdil","vzory","stin","patri","nepatri","pribeh","schoval"]
    .forEach(id => { games05[id] = true; });
  w = loadApp("", {
    "samovy-minihry-hry": games05,
    "samovy-minihry-pokrok": { tukni: 9, stin: 2 },
    "samovy-minihry-nastaveni": { sound: true, calm: true, adapt: true },
    "samovy-minihry-lang": '"cs"'
  });
  check("migrace z 0.5: 36 karet, nové hry zapnuté, pokrok drží, ukládání výchozí vypnuté",
    $$(w, ".game-card").length === 36 &&
    newIds4.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 9 &&
    w.SAMOVY_MINIHY.getSettings().saveCreations === false &&
    w.localStorage.getItem("samovy-minihry-vytvory") === null);


  /* ---------- fáze 5a: zvukové hry ---------- */
  console.log("Fáze 5a — katalog a názvy:");
  w = loadApp("");
  const p5 = w.SAMOVY_MINIHY.phase5;
  const newIds5 = ["xylofon", "rytmus", "slysim", "nastroj"];
  check("4 kategorie fáze 5a (10 variací každá)",
    newIds5.every(id => {
      const g = w.SAMOVY_MINIHY.catalog.find(x => x.id === id);
      return g && g.mechanic && g.variations.length === 10 &&
        g.name.cs && g.name.sk &&
        g.desc.cs && g.desc.sk;
    }));
  check("názvy fáze 5a CZ na Domů",
    ["Samův xylofon", "Zopakuj rytmus", "Co slyšíš?", "Poznej nástroj"]
      .every(n => $(w, "screen-home").textContent.includes(n)));
  w = loadApp("?lang=sk");
  check("názvy fáze 5a SK na Domů, bez českých názvů",
    ["Samov xylofón", "Zopakuj rytmus", "Čo počuješ?", "Spoznaj nástroj"]
      .every(n => $(w, "screen-home").textContent.includes(n)) &&
    !$(w, "screen-home").textContent.includes("Co slyšíš?"));

  console.log("Fáze 5a — data:");
  check("xylofon: 8 tónů stupnice, písničky jen z platných kamenů",
    p5.notes.length === 8 &&
    Object.values(p5.songs).every(seq => seq === null ||
      (seq.length >= 7 && seq.every(i => i >= 0 && i < 5))) &&
    p5.xyloSequence("STUPNICE", 5).join(",") === "0,1,2,3,4,3,2,1,0");
  let rhythmOk = true;
  for (const len of [2, 3, 4, 5]) for (let i = 0; i < 60; i++) {
    const pat = p5.makeRhythmPattern(len);
    if (pat.length !== len || !pat.every(x => x === 0 || x === 1) ||
        (len > 2 && pat.every(x => x === pat[0]))) rhythmOk = false;
  }
  check("rytmus: vzory délky 2–5 ze dvou obrázků, nikdy jednobarevné",
    rhythmOk && Object.keys(p5.rhythmPads).length === 10 &&
    Object.values(p5.rhythmPads).every(pads => pads.length === 2 &&
      pads.every(pad => pad.name.cs && pad.name.sk && pad.emoji)));
  let envOk = true;
  for (const [varId, pool] of Object.entries(p5.envPools)) {
    if (pool.length !== 5) envOk = false;
    for (const id of pool) {
      const it = p5.envSounds[id];
      if (!it || !it.name.cs || !it.name.sk || !it.clue.cs || !it.clue.sk)
        envOk = false;
    }
    for (let i = 0; i < 40; i++) {
      const r = p5.makeSoundRound(pool, 3);
      if (r.options.length !== 3 ||
          r.options.filter(x => x === r.target).length !== 1) envOk = false;
    }
  }
  check("co slyšíš: 10 témat × 5 zvuků, nápověda CZ+SK, řešení právě jedno",
    envOk && Object.keys(p5.envPools).length === 10);
  let instrOk = true;
  for (const [varId, pool] of Object.entries(p5.instrumentPools)) {
    if (pool.length < 3) instrOk = false;
    for (const id of pool) {
      const it = p5.instruments[id];
      if (!it || !it.name.cs || !it.name.sk || !it.clue.cs || !it.clue.sk)
        instrOk = false;
    }
    for (let i = 0; i < 40; i++) {
      const r = p5.makeSoundRound(pool, 3);
      if (r.options.length !== 3 ||
          r.options.filter(x => x === r.target).length !== 1) instrOk = false;
    }
  }
  check("nástroje: 10 sad, 16 nástrojů s obrázkem a nápovědou CZ+SK",
    instrOk && Object.keys(p5.instruments).length === 16 &&
    Object.keys(p5.instrumentPools).length === 10);
  check("žádné externí zvukové soubory v aplikaci",
    !/\.(mp3|wav|ogg|m4a)\b/.test(HTML));

  console.log("Fáze 5a — zvuk přes mock WebAudio:");
  w = loadApp("?hra=xylofon&variace=VOLNE", null, mockAudio);
  check("xylofon volně: 8 kamenů, zvuk se sám nespustí",
    $$(w, ".xylo-stone").length === 8 && w.__audio.contexts === 0);
  $$(w, ".xylo-stone")[0].click();
  check("ťuknutí na kámen zahraje tón do (261,63 Hz) klidnou hlasitostí",
    w.__audio.contexts === 1 &&
    w.__audio.osc.some(o => Math.abs(o.freq - 523.26) < 1) &&
    w.__audio.peaks.length > 0 &&
    w.__audio.peaks.every(v => v <= 0.2));
  check("xylofon se nehodnotí (žádný záznam kol) a jde dohrát",
    solveXylofon(w) &&
    !JSON.parse(w.localStorage.getItem("samovy-minihry-kola") || "{}").xylofon &&
    $(w, "adapt-box").classList.contains("hidden"));
  w = loadApp("?hra=xylofon&variace=JARO&vek=2-4", null, mockAudio);
  check("xylofon pro 2–4: 5 kamenů a hvězdička u dalšího tónu písničky",
    $$(w, ".xylo-stone").length === 5 &&
    $$(w, ".xylo-stone.next").length === 1);
  const wrongStone = $$(w, ".xylo-stone")
    .find(b => !b.classList.contains("next"));
  wrongStone.click();
  check("špatný kámen: žádný trest, hvězdička zůstává na místě",
    $$(w, ".xylo-stone.next").length === 1 &&
    $(w, "feedback").textContent.includes("hvězdičkou"));
  check("písnička dohraná ťukáním podle hvězdičky", solveXylofon(w));

  w = loadApp("?hra=rytmus&variace=BUBEN-ZVONEK", null, mockAudio);
  check("rytmus: tečky i dva obrázky, vzor pro 4–6 má 3 tečky",
    $$(w, ".rhythm-dot").length === 3 && $$(w, ".rhythm-pad").length === 2);
  $$(w, ".tool-btn").find(b => b.textContent.includes("Poslechnout")).click();
  check("přehrání rytmu zahraje zvuky a řekne Teď ty",
    (w.__audio.osc.length + w.__audio.noise) >= 3 &&
    $(w, "game-body").textContent.includes("Teď ty"));
  check("rytmus dohraný podle teček do Hotovo", solveRytmus(w));

  w = loadApp("?hra=slysim&variace=ZAHRADA", null, mockAudio);
  check("co slyšíš: max. 3 odpovědi s popisky, nápověda schovaná",
    $$(w, "#game-body .choice").length === 3 &&
    $$(w, ".choice-label").length === 3 &&
    w.document.querySelector(".clue-box").classList.contains("hidden"));
  $$(w, ".tool-btn").find(b => b.textContent.includes("Přehrát zvuk")).click();
  check("přehrání zvuku prostředí syntetizuje (oscilátor/šum)",
    (w.__audio.osc.length + w.__audio.noise) > 0);
  $$(w, ".tool-btn").find(b => b.textContent.includes("nápověda")).click();
  check("obrázková nápověda jde otevřít i se zapnutým zvukem",
    !w.document.querySelector(".clue-box").classList.contains("hidden") &&
    w.document.querySelector(".clue-box").textContent.length > 5);
  check("co slyšíš dohrané do Hotovo", solveWorld(w));

  w = loadApp("?hra=nastroj&variace=ZACATEK", null, mockAudio);
  $$(w, ".tool-btn").find(b => b.textContent.includes("Přehrát zvuk")).click();
  check("poznej nástroj: přehrání zahraje melodii v timbru nástroje",
    w.__audio.osc.length >= 3);
  check("poznej nástroj dohrané do Hotovo", solveWorld(w));
  w = loadApp("?hra=nastroj&variace=VSECHNY",
    { "samovy-minihry-nastaveni": { fewerObjects: true } }, mockAudio);
  check("méně objektů: nástroj má 2 odpovědi",
    $$(w, "#game-body .choice").length === 2);

  console.log("Fáze 5a — vypnutý zvuk = vizuální alternativa:");
  const soundOff = { "samovy-minihry-nastaveni": { sound: false } };
  w = loadApp("?hra=xylofon&variace=SLUNCE", soundOff, mockAudio);
  check("zvuk vypnutý: hláška, žádný AudioContext, písnička podle hvězdičky",
    $(w, "game-body").textContent.includes("Zvuk je vypnutý") &&
    w.__audio.contexts === 0 && solveXylofon(w) &&
    w.__audio.contexts === 0);
  w = loadApp("?hra=rytmus&variace=DVA-TONY", soundOff, mockAudio);
  check("zvuk vypnutý: rytmus dohraný jen podle teček, bez zvuku",
    $(w, "game-body").textContent.includes("Zvuk je vypnutý") &&
    solveRytmus(w) && w.__audio.contexts === 0);
  w = loadApp("?hra=slysim&variace=DOMA", soundOff, mockAudio);
  check("zvuk vypnutý: obrázková nápověda je vidět hned",
    !w.document.querySelector(".clue-box").classList.contains("hidden") &&
    w.document.querySelector(".clue-box").textContent.length > 5);
  $$(w, ".tool-btn").find(b => b.textContent.includes("Přehrát zvuk")).click();
  check("zvuk vypnutý: Přehrát zvuk nic nepustí a hra jde dohrát",
    w.__audio.contexts === 0 && solveWorld(w));
  w = loadApp("?hra=nastroj&variace=BICI", soundOff, mockAudio);
  check("zvuk vypnutý: nástroj dohraný podle nápovědy, bez zvuku",
    !w.document.querySelector(".clue-box").classList.contains("hidden") &&
    solveWorld(w) && w.__audio.contexts === 0);
  w = loadApp("?hra=slysim&variace=VODA"); /* jsdom bez WebAudio */
  let noAudioError = false;
  try {
    $$(w, ".tool-btn").find(b => b.textContent.includes("Přehrát zvuk")).click();
  } catch (e) { noAudioError = true; }
  check("bez WebAudio žádná chyba a hra jde dohrát podle nápovědy",
    !noAudioError && solveWorld(w));

  console.log("Fáze 5a — SK, ovládání, pauza, přepínače, migrace:");
  w = loadApp("?lang=sk&hra=slysim&variace=DOMA", null, mockAudio);
  check("SK co slyšíš: slovenské zadání a tlačítka",
    $(w, "task-text").textContent.includes("Čo počuješ?") &&
    $(w, "game-body").textContent.includes("Prehrať zvuk") &&
    solveWorld(w) && $(w, "done-text").textContent.includes("radosť"));
  w = loadApp("?lang=sk&hra=xylofon&variace=VOLNE", null, mockAudio);
  check("SK xylofon dohraný se slovenským závěrem",
    $(w, "task-text").textContent.includes("farebné kamene") &&
    solveXylofon(w) && $(w, "done-text").textContent.includes("radosť"));
  for (const id of newIds5) {
    w = loadApp(`?hra=${id}&variace=${w.SAMOVY_MINIHY.variations[id][0].id}`,
      null, mockAudio);
    $(w, "hint-btn").click();
    const hint = $(w, "hint-box").textContent;
    $(w, "pause-btn").click();
    const pausedOk = !$(w, "pause-overlay").classList.contains("hidden");
    $(w, "pause-resume").click();
    check(`${id}: nápověda, pauza a ✕ Ukončit v nové hře`,
      hint.length > 10 && pausedOk &&
      $(w, "exit-btn").textContent.includes("Ukončit"));
  }
  w = loadApp("?hra=slysim&variace=DOMA", null, mockAudio);
  $$(w, ".tool-btn").find(b => b.textContent.includes("Přehrát zvuk")).click();
  const stopsBefore = w.__audio.stops;
  $(w, "pause-btn").click();
  check("pauza zastaví hrající zvuky", w.__audio.stops > stopsBefore);
  w = loadApp("?hra=rytmus&variace=KLAVIR",
    { "samovy-minihry-hry": { rytmus: false } });
  check("vypnutá nová hra nespustitelná adresou ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game") &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-RYTMUS"]'));
  const games06 = {};
  ["tukni","pexeso","trideni","puzzle","pocitej","pismena","omalovanky",
   "bludiste","rozdil","vzory","stin","patri","nepatri","pribeh","schoval",
   "kresleni","nalepky","mozaika","pocasi","zviratka"]
    .forEach(id => { games06[id] = true; });
  games06.pocasi = false;
  w = loadApp("", {
    "samovy-minihry-hry": games06,
    "samovy-minihry-pokrok": { tukni: 11, pocasi: 2 },
    "samovy-minihry-nastaveni": { sound: false, calm: true, saveCreations: true },
    "samovy-minihry-lang": '"cs"'
  });
  check("migrace z 0.6: 35 karet, zvukové hry zapnuté, vypnutá i zvuk drží",
    $$(w, ".game-card").length === 35 &&
    newIds5.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-POCASI"]') &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 11 &&
    w.SAMOVY_MINIHY.getSettings().sound === false);



  /* ---------- fáze 5b: hodiny, slova, můj den, kam to patří ---------- */
  console.log("Fáze 5b — katalog a názvy:");
  w = loadApp("");
  const p6 = w.SAMOVY_MINIHY.phase6;
  const newIds6 = ["hodiny", "slova", "mujden", "kamtopatri"];
  check("4 kategorie fáze 5b (36 celkem, 10 variací každá, věk podle zadání)",
    newIds6.every(id => {
      const g = w.SAMOVY_MINIHY.catalog.find(x => x.id === id);
      return g && g.mechanic && g.variations.length === 10 &&
        g.name.cs && g.name.sk && g.desc.cs && g.desc.sk;
    }) && w.SAMOVY_MINIHY.catalog.length === 36 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "hodiny").minAge === 5 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "slova").minAge === 5 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "mujden").minAge === 3 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "kamtopatri").minAge === 3);
  check("názvy fáze 5b CZ na Domů",
    ["Hodiny", "Skládání slov", "Můj den", "Kam to patří?"]
      .every(n => $(w, "screen-home").textContent.includes(n)));
  w = loadApp("?lang=sk");
  check("názvy fáze 5b SK na Domů, bez českých názvů",
    ["Hodiny", "Skladanie slov", "Môj deň", "Kam to patrí?"]
      .every(n => $(w, "screen-home").textContent.includes(n)) &&
    !$(w, "screen-home").textContent.includes("Skládání slov") &&
    !$(w, "screen-home").textContent.includes("Můj den"));

  console.log("Fáze 5b — hodiny: přesnost ručiček a jednoznačnost:");
  let clockOk = true;
  for (let h = 1; h <= 12; h++) for (const m of [0, 30]) {
    const hands = p6.clockHands(h, m);
    if (Math.abs(hands.minuteAngle - m * 6) > 1e-9) clockOk = false;
    if (Math.abs(hands.hourAngle - ((h % 12) + m / 60) * 30) > 1e-9)
      clockOk = false;
    const svg = p6.clockSvg(h, m);
    if (!svg.includes(`data-hour="${h}"`) ||
        !svg.includes(`data-minute="${m}"`)) clockOk = false;
  }
  check("ručičky sedí času pro všech 24 časů (celé i půl, malá se posouvá)",
    clockOk &&
    p6.clockHands(3, 30).hourAngle === 105 &&
    p6.clockHands(12, 0).hourAngle === 0 &&
    p6.clockHands(12, 30).hourAngle === 15);
  let clockRoundsOk = true, clockTargets = new Set();
  for (const varId of ["CELE", "PUL", "CELE-PUL", "DOPOLEDNE",
                       "ODPOLEDNE", "VYZVA", "RANO", "POLEDNE",
                       "VECER", "CTVRTHODINY"])
    for (const close of [false, true]) for (let i = 0; i < 60; i++) {
      const r = p6.makeClockRound(varId, 3, close, []);
      const labels = r.options.map(o => o.hour + ":" + o.minute);
      if (r.options.length !== 3 || new Set(labels).size !== 3 ||
          r.options.filter(o => o.hour === r.target.hour &&
            o.minute === r.target.minute).length !== 1)
        clockRoundsOk = false;
      if (varId === "CELE" && r.target.minute !== 0) clockRoundsOk = false;
      if (varId === "PUL" && r.target.minute !== 30) clockRoundsOk = false;
      if (varId === "DOPOLEDNE" &&
          ![7, 8, 9, 10, 11, 12].includes(r.target.hour))
        clockRoundsOk = false;
      if (varId === "ODPOLEDNE" &&
          ![1, 2, 3, 4, 5, 6].includes(r.target.hour))
        clockRoundsOk = false;
      if (varId === "CTVRTHODINY" && ![15, 45].includes(r.target.minute))
        clockRoundsOk = false;
      if (varId === "RANO" && ![6, 7, 8, 9].includes(r.target.hour))
        clockRoundsOk = false;
      if (varId === "VECER" && ![5, 6, 7, 8].includes(r.target.hour))
        clockRoundsOk = false;
      clockTargets.add(r.target.hour + ":" + r.target.minute);
    }
  /* Cíle se pro jistotu projdou i deterministicky přes vyloučení
     použitých časů, ať kontrola nezávisí na náhodném losování. */
  for (const varId of ["CELE", "PUL", "CTVRTHODINY"]) {
    const usedTimes = [];
    for (let i = 0; i < p6.clockPool(varId).length; i++) {
      const r = p6.makeClockRound(varId, 3, false, usedTimes);
      usedTimes.push(r.target);
      clockTargets.add(r.target.hour + ":" + r.target.minute);
    }
  }
  check("hodiny: generovaná zadání všech 10 variací, právě jedna správná",
    clockRoundsOk && clockTargets.size === 48);
  check("hodiny: vysvětlení CZ celá i půlhodina",
    p6.clockWhy({ hour: 3, minute: 0 }).includes("3:00") &&
    p6.clockWhy({ hour: 3, minute: 30 }).includes("půl") &&
    p6.clockWhy({ hour: 12, minute: 30 }).includes("12:30"));
  w = loadApp("?hra=hodiny&variace=CELE-PUL&vek=6-9");
  const clockEl = w.document.querySelector(".clock-svg");
  const hourLine = w.document.querySelector(".clock-hour-hand");
  const minuteLine = w.document.querySelector(".clock-minute-hand");
  const shownH = Number(clockEl.dataset.hour);
  const shownM = Number(clockEl.dataset.minute);
  const expHands = p6.clockHands(shownH, shownM);
  const endAngle = line => {
    const dx = Number(line.getAttribute("x2")) - 100;
    const dy = Number(line.getAttribute("y2")) - 100;
    return (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360;
  };
  check("hodiny v DOM: koncové body ručiček odpovídají zobrazenému času",
    Math.abs(endAngle(hourLine) - expHands.hourAngle) < 0.6 &&
    Math.abs(endAngle(minuteLine) - expHands.minuteAngle) < 0.6 &&
    $$(w, "#game-body .choice").length === 3);
  check("hodiny dohrané do Hotovo s vysvětlením", solveWorld(w));
  w = loadApp("?hra=hodiny&variace=PUL&vek=2-4");
  check("hodiny pro nejmenší: jen celé hodiny a 2 odpovědi",
    w.document.querySelector(".clock-svg").dataset.minute === "0" &&
    $$(w, "#game-body .choice").length === 2);
  w = loadApp("?lang=sk&hra=hodiny&variace=CELE&vek=6-9");
  check("SK hodiny: slovenské zadání a dohrání",
    $(w, "task-text").textContent.includes("Koľko je hodín?") &&
    solveWorld(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5b — skládání slov CZ/SK:");
  let wordsOk = true, wordCount = 0;
  for (const [varId, pool] of Object.entries(p6.words)) {
    if (pool.length < 8) wordsOk = false;
    for (const lang of ["cs", "sk"]) {
      const seen = new Set();
      for (const e of pool) {
        wordCount++;
        if (e.syllables[lang].join("") !== e.word[lang]) wordsOk = false;
        if (!e.emoji || !e.word.cs || !e.word.sk) wordsOk = false;
        if (seen.has(e.word[lang])) wordsOk = false;
        seen.add(e.word[lang]);
      }
      for (const mode of ["syllables", "letters"])
        for (let i = 0; i < 40; i++) {
          const r = p6.makeWordRound(varId, lang, mode, 2, []);
          if (r.parts.join("") !== r.entry.word[lang]) wordsOk = false;
          if (mode === "syllables" && r.parts.length < 2) wordsOk = false;
          if (mode === "letters" &&
              (r.parts.length < 3 || r.parts.length > 7)) wordsOk = false;
          const extra = r.tiles.filter(t => !r.parts.includes(t));
          if (extra.length > 2) wordsOk = false;
          for (const part of r.parts)
            if (!r.tiles.includes(part)) wordsOk = false;
        }
    }
  }
  check("slova: 10 témat × 10 slov, slabiky skládají přesně slovo CZ i SK",
    wordsOk && Object.keys(p6.words).length === 10 && wordCount === 200);
  check("slova: české a slovenské slovo se liší, kde má (kočka/mačka, kolo/bicykel)",
    p6.words.ZVIRATA[0].word.cs === "kočka" &&
    p6.words.ZVIRATA[0].word.sk === "mačka" &&
    p6.words.DOPRAVA.some(e => e.word.cs === "kolo" &&
      e.word.sk === "bicykel"));
  w = loadApp("?hra=slova&variace=ZVIRATA&vek=4-6");
  check("slova pro 4–6: slabikové dílky a místa pro ně",
    $$(w, ".word-tile").length >= 2 && $$(w, ".word-slot").length >= 2 &&
    $$(w, ".word-slot").length <= 3);
  check("slova dohraná ťukáním dílků do Hotovo", solveSlova(w));
  w = loadApp("?hra=slova&variace=JIDLO&vek=6-9");
  check("slova pro 6–9: písmenkové dílky (3–7 míst)",
    $$(w, ".word-slot").length >= 3 && $$(w, ".word-slot").length <= 7 &&
    solveSlova(w));
  w = loadApp("?lang=sk&hra=slova&variace=ZVIRATA&vek=4-6");
  check("SK slova: slovenské zadání, slovenské slovo, dohrání",
    $(w, "task-text").textContent.includes("Poskladaj slovo") &&
    ["mačka", "šteniatko", "krava", "koza", "ovca", "žaba", "ryba",
     "sova", "líška", "motýľ"].some(word =>
      $(w, "game-body").textContent.includes(word)) &&
    solveSlova(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5b — můj den:");
  let dayOk = true, seqCount = 0, qCount = 0;
  for (const [varId, pool] of Object.entries(p6.daySequences)) {
    if (pool.length !== 4) dayOk = false;
    if (!pool.some(s => s.steps.length === 3)) dayOk = false;
    if (!pool.some(s => s.steps.length === 4)) dayOk = false;
    for (const s of pool) {
      seqCount++;
      const labels = s.steps.map(x => x[1]);
      if (new Set(labels).size !== labels.length) dayOk = false;
      if (!s.steps.every(x => x[0] && x[1] && x[2])) dayOk = false;
    }
    for (let i = 0; i < 40; i++) {
      const r = p6.makeDaySequence(varId, 3, []);
      if (r.sequence.steps.length !== 3) dayOk = false;
      const r4 = p6.makeDaySequence(varId, 4, []);
      if (r4.sequence.steps.length !== 4) dayOk = false;
    }
  }
  for (const pool of Object.values(p6.dayQuestions)) {
    if (pool.length !== 4) dayOk = false;
    for (const q of pool) {
      qCount++;
      if (q.options.filter(o => o[3] === 1).length !== 1) dayOk = false;
      if (!q.q.cs || !q.q.sk || !q.why.cs || !q.why.sk) dayOk = false;
      const labels = q.options.map(o => o[1]);
      if (new Set(labels).size !== labels.length) dayOk = false;
    }
  }
  check("můj den: 40 řazení (3 i 4 kroky) a 40 otázek, právě jedna správná",
    dayOk && seqCount === 40 && qCount === 40);
  w = loadApp("?hra=mujden&variace=DEN&vek=2-4");
  check("můj den pro nejmenší: řazení o 3 obrázcích",
    $$(w, ".story-card").length === 3);
  check("můj den dohraný (řazení + otázky) do Hotovo", solveMujden(w));
  w = loadApp("?hra=mujden&variace=CASTI&vek=6-9");
  check("můj den pro 6–9: řazení o 4 obrázcích a dohrání",
    $$(w, ".story-card").length === 4 && solveMujden(w));
  w = loadApp("?lang=sk&hra=mujden&variace=RANO&vek=4-6");
  check("SK můj den: slovenské zadání a dohrání",
    $(w, "task-text").textContent.includes("Zoraď deň") &&
    solveMujden(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5b — kam to patří:");
  let sortOk = true, itemCount = 0;
  for (const [varId, set] of Object.entries(p6.sortSets)) {
    if (set.places.length !== 3 || set.items.length !== 9) sortOk = false;
    const perPlace = [0, 0, 0];
    for (const it of set.items) {
      itemCount++;
      perPlace[it.place]++;
      if (!it.emoji || !it.name.cs || !it.name.sk) sortOk = false;
      if (it.place < 0 || it.place > 2) sortOk = false;
    }
    if (!perPlace.every(n => n === 3)) sortOk = false;
    for (const place of set.places)
      if (!place.name.cs || !place.name.sk || !place.where.cs ||
          !place.where.sk || !place.why.cs || !place.why.sk ||
          !place.color) sortOk = false;
    for (let i = 0; i < 60; i++) {
      const r = p6.makeSortRound(varId, 3, []);
      if (r.options.length !== 3 ||
          r.options.filter(p => p === r.correct).length !== 1)
        sortOk = false;
      if (r.correct !== set.places[r.item.place]) sortOk = false;
    }
  }
  check("kam to patří: 10 sad × 9 věcí na 3 místa, právě jedno správné místo",
    sortOk && itemCount === 90);
  const odpad = p6.sortSets.ODPAD;
  check("odpad: barvy košů CZ i SK (modrá papír, žlutá plast, zelená sklo)",
    odpad.places[0].name.cs.includes("Modrý") &&
    odpad.places[0].name.cs.includes("papír") &&
    odpad.places[0].name.sk.includes("Modrý") &&
    odpad.places[0].name.sk.includes("papier") &&
    odpad.places[1].name.cs.includes("Žlutý") &&
    odpad.places[1].name.sk.includes("Žltý") &&
    odpad.places[2].name.cs.includes("Zelený") &&
    odpad.places[2].name.sk.includes("Zelený") &&
    odpad.items.every(it => it.why && it.why.cs && it.why.sk));
  w = loadApp("?hra=kamtopatri&variace=ODPAD&vek=4-6");
  check("kam to patří: max. 3 barevná místa s popisky",
    $$(w, "#game-body .choice").length === 3 &&
    $$(w, ".bin-choice").length === 3);
  check("kam to patří dohrané do Hotovo s vysvětlením", solveWorld(w));
  w = loadApp("?hra=kamtopatri&variace=KUCHYN",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: kam to patří má 2 místa",
    $$(w, "#game-body .choice").length === 2 && solveWorld(w));
  w = loadApp("?lang=sk&hra=kamtopatri&variace=ODPAD&vek=4-6");
  check("SK kam to patří: slovenské zadání a koše, dohrání",
    $(w, "task-text").textContent.includes("Kam patrí") &&
    $(w, "game-body").textContent.includes("kôš") &&
    solveWorld(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5b — ovládání, přepínače, migrace z 0.7:");
  for (const id of newIds6) {
    w = loadApp(`?hra=${id}&variace=${w.SAMOVY_MINIHY.variations[id][0].id}`);
    $(w, "hint-btn").click();
    const hint = $(w, "hint-box").textContent;
    $(w, "pause-btn").click();
    const pausedOk = !$(w, "pause-overlay").classList.contains("hidden");
    $(w, "pause-resume").click();
    check(`${id}: nápověda, pauza a ✕ Ukončit v nové hře`,
      hint.length > 10 && pausedOk &&
      $(w, "exit-btn").textContent.includes("Ukončit"));
  }
  w = loadApp("?hra=hodiny&variace=CELE",
    { "samovy-minihry-hry": { hodiny: false } });
  check("vypnutá nová hra nespustitelná adresou ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game") &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-HODINY"]'));
  const games07 = {};
  ["tukni","pexeso","trideni","puzzle","pocitej","pismena","omalovanky",
   "bludiste","rozdil","vzory","stin","patri","nepatri","pribeh","schoval",
   "kresleni","nalepky","mozaika","pocasi","zviratka",
   "xylofon","rytmus","slysim","nastroj"]
    .forEach(id => { games07[id] = true; });
  games07.slysim = false;
  w = loadApp("", {
    "samovy-minihry-hry": games07,
    "samovy-minihry-pokrok": { tukni: 13, slysim: 2 },
    "samovy-minihry-nastaveni": { sound: false, calm: true },
    "samovy-minihry-lang": '"cs"'
  });
  check("migrace z 0.7: 35 karet, nové hry zapnuté, vypnutá i zvuk drží",
    $$(w, ".game-card").length === 35 &&
    newIds6.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-SLYSIM"]') &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 13 &&
    w.SAMOVY_MINIHY.getSettings().sound === false);



  /* ---------- 0.9: desítky variací ---------- */
  console.log("0.9 — 10 variací v každé kategorii:");
  w = loadApp("");
  const cat9 = w.SAMOVY_MINIHY.catalog;
  const allVars = cat9.flatMap(g => g.variations.map(v => ({ g, v })));
  check("0.9: 118 variací označených jako nové, 242 ostatních (162 + 40 z 0.10 + 40 z 0.11)",
    allVars.filter(x => x.v.isNew).length === 118 &&
    allVars.filter(x => !x.v.isNew).length === 242);
  check("názvy všech 360 variací CZ i SK",
    allVars.every(x => x.v.name.cs && x.v.name.sk));
  check("0.9: původní variace zůstávají první (stabilní pořadí a ID)",
    cat9.every(g => g.variations.slice(0, 4).every(v => !v.isNew)));

  w = loadApp("");
  w.document.querySelector('.game-card[data-catalog="SYN-MINIHY-GAME-VZORY"]').click();
  const varScreen = $(w, "screen-game").textContent;
  check("0.9: výběr variace seskupený, Překvap mě první a zvýrazněné",
    varScreen.includes("Známá témata") && varScreen.includes("Další témata") &&
    $$(w, ".var-card")[0].classList.contains("surprise") &&
    $$(w, ".var-card[data-variation]").length === 10 &&
    $$(w, ".var-badge").length === 4 &&
    varScreen.includes("Nové"));
  w = loadApp("?lang=sk");
  w.document.querySelector('.game-card[data-catalog="SYN-MINIHY-GAME-TUKNI"]').click();
  const skVarText = $(w, "screen-game").textContent;
  check("0.9: SK výběr variace se slovenskými názvy nových témat",
    skVarText.includes("Známe témy") && skVarText.includes("Ďalšie témy") &&
    skVarText.includes("Oblečenie") && skVarText.includes("Prekvap ma") &&
    !skVarText.includes("Známá témata"));

  console.log("0.9 — vzorek nových variací do Hotovo (všech 28 mechanik):");
  const newSample = [
    ["tukni","DOMOV"],["pexeso","ZELENINA"],["trideni","PTACI-RYBY"],
    ["puzzle","SAM-V-ZIME"],["pocitej","HUDBA"],["pismena","SKOLA"],
    ["omalovanky","DOMECEK"],["bludiste","PODZIM"],["rozdil","KUCHYN"],
    ["vzory","DOPRAVA"],["stin","POCASI"],["patri","SKOLA"],
    ["nepatri","SPORT"],["pribeh","HUDBA"],["schoval","HRISTE"],
    ["kresleni","MORE"],["nalepky","MORE"],["mozaika","HVEZDA"],
    ["pocasi","DEN-NOC"],["zviratka","MLADATA"],["xylofon","HVEZDICKA"],
    ["rytmus","ZVONEK-TLESK"],["slysim","ZVIRATA"],["nastroj","NOVE-NASTROJE"],
    ["hodiny","CTVRTHODINY"],["slova","OBLECENI"],["mujden","HYGIENA"],
    ["kamtopatri","PREDSIN"]];
  for (const [id, varId] of newSample) {
    w = loadApp(`?hra=${id}&variace=${varId}`, null, mockAudio);
    const choices = $$(w, "#game-body .choice").length;
    const finished = SOLVERS[id](w);
    check(`0.9 nová variace ${id}/${varId} dohraná do Hotovo` +
      (choices ? ` (odpovědí na startu: ${choices})` : ""),
      finished && choices <= 3);
  }
  w = loadApp("?hra=kresleni&variace=FARMA");
  check("0.9: kreslení nabízí 3 nápady podle tématu a Jiný nápad",
    $$(w, ".idea-chip").length === 3 &&
    $(w, "screen-game").textContent.includes("Nápad na kreslení:") &&
    $(w, "screen-game").textContent.includes("Jiný nápad"));
  w = loadApp("?hra=hodiny&variace=CTVRTHODINY&vek=6-9");
  const p69 = w.SAMOVY_MINIHY.phase6;
  check("0.9: čtvrthodiny — vysvětlení čtvrt i tři čtvrtě",
    p69.clockWhy({ hour: 3, minute: 15 }).includes("čtvrt") &&
    p69.clockWhy({ hour: 3, minute: 45 }).includes("tři čtvrtě") &&
    p69.clockPool("CTVRTHODINY").every(t => [15, 45].includes(t.minute)) &&
    p69.clockPool("CTVRTHODINY").length === 24);
  w = loadApp("", null, mockAudio);
  const p59 = w.SAMOVY_MINIHY.phase5;
  check("0.9: nové zvuky a timbry jdou přehrát (syntéza, bez souborů)",
    ["pes","kocka","kachna","budik","konvice","listi","snih"]
      .every(id => p59.playEnvSound(id) === true) &&
    ["banjo","harfa","akordeon","saxofon","maracas","djembe"]
      .every(id => p59.playTimbre(id, 440) === true));

  console.log("0.9 — migrace z 0.8:");
  const games08 = {};
  cat9.slice(0, 28).forEach(g => { games08[g.id] = true; });
  games08.slysim = false;
  w = loadApp("", {
    "samovy-minihry-hry": games08,
    "samovy-minihry-pokrok": { tukni: 5, vzory: 2 },
    "samovy-minihry-pokrok-variace":
      { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-ZVIRATA" },
    "samovy-minihry-nastaveni": { sound: false, calm: true },
    "samovy-minihry-lang": '"cs"',
    "samovy-minihry-vek": '"4-6"'
  });
  check("0.9 migrace: pokrok, nastavení i vypnutá hra z 0.8 drží (35 karet vč. 0.11)",
    $$(w, ".game-card").length === 35 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 5 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok-variace"))
      ["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3 &&
    w.SAMOVY_MINIHY.getSettings().sound === false &&
    w.SAMOVY_MINIHY.getSettings().calm === true);
  w = loadApp("?hra=tukni&variace=OBLECENI", {
    "samovy-minihry-hry": games08,
    "samovy-minihry-pokrok": { tukni: 5 }
  });
  check("0.9 migrace: nová variace hratelná, pokrok se přičte",
    solveChoices(w) &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 6);
  w = loadApp("?hra=slysim&variace=ZVIRATA",
    { "samovy-minihry-hry": games08 });
  check("0.9 migrace: vypnutá hra nespustitelná ani v nové variaci",
    visible(w, "screen-home") && !visible(w, "screen-game"));


  /* ---------- fáze 5c: tečky, bubliny, obchůdek, šifry (0.10) ---------- */
  console.log("Fáze 5c — katalog a názvy:");
  w = loadApp("");
  const p7 = w.SAMOVY_MINIHY.phase7;
  const newIds7 = ["tecky", "bubliny", "obchudek", "sifry"];
  check("4 kategorie fáze 5c (36 celkem, 10 variací každá, věk podle zadání)",
    newIds7.every(id => {
      const g = w.SAMOVY_MINIHY.catalog.find(x => x.id === id);
      return g && g.mechanic && g.variations.length === 10 &&
        g.name.cs && g.name.sk && g.desc.cs && g.desc.sk;
    }) && w.SAMOVY_MINIHY.catalog.length === 36 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "tecky").minAge === 4 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "bubliny").minAge === 2 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "obchudek").minAge === 5 &&
    w.SAMOVY_MINIHY.catalog.find(g => g.id === "sifry").minAge === 6 &&
    newIds7.every(id => w.SAMOVY_MINIHY.catalog
      .find(g => g.id === id).maxAge === 9));
  check("názvy fáze 5c CZ na Domů",
    ["Spoj tečky", "Klidné bubliny", "Samův obchůdek", "Tajné šifry"]
      .every(n => $(w, "screen-home").textContent.includes(n)));
  w = loadApp("?lang=sk");
  check("názvy fáze 5c SK na Domů, bez českých názvů",
    ["Spoj bodky", "Pokojné bubliny", "Samov obchodík", "Tajné šifry"]
      .every(n => $(w, "screen-home").textContent.includes(n)) &&
    !$(w, "screen-home").textContent.includes("Spoj tečky") &&
    !$(w, "screen-home").textContent.includes("Klidné bubliny") &&
    !$(w, "screen-home").textContent.includes("Samův obchůdek"));

  console.log("Fáze 5c — spoj tečky: data a jednoznačnost:");
  let teckyOk = true;
  const teckyVars = w.SAMOVY_MINIHY.variations.tecky.map(v => v.id);
  if (teckyVars.length !== 10) teckyOk = false;
  for (const varId of teckyVars) {
    const shape = p7.teckyShapes[varId];
    if (!shape || !shape.emoji || !shape.name.cs || !shape.name.sk)
      teckyOk = false;
    if (shape.points.length < 8 || shape.points.length > 12) teckyOk = false;
    for (let i = 0; i < shape.points.length; i++)
      for (let j = i + 1; j < shape.points.length; j++) {
        const dx = shape.points[i][0] - shape.points[j][0];
        const dy = shape.points[i][1] - shape.points[j][1];
        if (Math.hypot(dx, dy) < 9.5) teckyOk = false;
      }
    for (const letters of [false, true]) for (let i = 0; i < 30; i++) {
      const r = p7.makeTeckyRound(varId, letters);
      if (r.labels.length !== r.points.length ||
          new Set(r.labels).size !== r.labels.length) teckyOk = false;
      if (letters && r.labels[0] !== "A") teckyOk = false;
      if (!letters && r.labels[0] !== "1") teckyOk = false;
      if (!r.points.every(p => p[0] >= 4 && p[0] <= 96 &&
          p[1] >= 3 && p[1] <= 77)) teckyOk = false;
    }
  }
  check("tečky: 10 tvarů, body v ploše a od sebe, popisky čísel/písmen jednoznačné",
    teckyOk);
  w = loadApp("?hra=tecky&variace=DOMECEK&vek=4-6");
  check("tečky pro 4–6: čísla a zvýrazněná další tečka",
    $$(w, ".dot-btn")[0].textContent === "1" &&
    $$(w, ".dot-btn.next").length === 1);
  check("tečky dohrané ťukáním v pořadí do Hotovo", solveTecky(w));
  w = loadApp("?hra=tecky&variace=RYBICKA&vek=6-9");
  check("tečky pro 6–9: písmena od A",
    $$(w, ".dot-btn")[0].textContent === "A" && solveTecky(w));
  w = loadApp("?hra=tecky&variace=RYBICKA&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: tečky s písmeny se přepnou na čísla se zvýrazněním",
    $$(w, ".dot-btn")[0].textContent === "1" &&
    $$(w, ".dot-btn.next").length === 1 && solveTecky(w));
  w = loadApp("?lang=sk&hra=tecky&variace=DOMECEK&vek=4-6");
  check("SK tečky: slovenské zadání a dohrání",
    $(w, "task-text").textContent.includes("Spoj bodky") &&
    solveTecky(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5c — klidné bubliny: data a jednoznačnost:");
  let bublinyOk = true;
  for (const varId of w.SAMOVY_MINIHY.variations.bubliny.map(v => v.id))
    for (const count of [3, 5, 6]) for (let i = 0; i < 40; i++) {
      const r = p7.makeBublinyRound(varId, count, []);
      const labels = r.options.map(o => o.label.cs);
      if (r.options.length !== count ||
          new Set(labels).size !== count ||
          r.options.filter(o => o === r.target).length !== 1 ||
          !r.target.label.cs || !r.target.label.sk) bublinyOk = false;
    }
  check("bubliny: všech 10 variací, cíl právě jednou, popisky CZ i SK",
    bublinyOk);
  w = loadApp("?hra=bubliny&variace=ZVIRATA&vek=2-4");
  check("bubliny pro 2–4: jen 3 bubliny", $$(w, ".bubble").length === 3);
  check("bubliny dohrané do Hotovo", solveBubliny(w));
  w = loadApp("?hra=bubliny&variace=CISLA&vek=6-9");
  check("bubliny pro 6–9: 5 bublin a zadání s číslem",
    $$(w, ".bubble").length === 5 &&
    $(w, "task-text").textContent.includes("s číslem") && solveBubliny(w));
  w = loadApp("?hra=bubliny&variace=BARVY&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: bubliny jen 3 i pro 6–9",
    $$(w, ".bubble").length === 3 && solveBubliny(w));
  w = loadApp("?lang=sk&hra=bubliny&variace=OVOCE&vek=4-6");
  check("SK bubliny: slovenské zadání a dohrání",
    $(w, "task-text").textContent.includes("Nájdi bublinu") &&
    solveBubliny(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5c — Samův obchůdek: mince CZ/SK a přesná platba:");
  let shopOk = true, shopItems = 0;
  for (const [varId, pool] of Object.entries(p7.shopSets)) {
    if (pool.length !== 6) shopOk = false;
    for (const it of pool) {
      shopItems++;
      if (!it.emoji || !it.name.cs || !it.name.sk || it.lo > it.hi)
        shopOk = false;
    }
    for (const [language, cap] of [["cs", 5], ["cs", 10], ["cs", 20],
                                   ["sk", 5], ["sk", 10], ["sk", 20]])
      for (let i = 0; i < 40; i++) {
        const r = p7.makeShopRound(varId, language, cap, []);
        const maxPrice = language === "sk" ? Math.min(cap, 10) : cap;
        if (r.price < 1 || r.price > maxPrice) shopOk = false;
        if (language === "sk" &&
            (r.currency !== "€" ||
             JSON.stringify(r.coins) !== "[1,2]")) shopOk = false;
        if (language === "cs" && r.currency !== "Kč") shopOk = false;
        /* Přesná platba vždy existuje (hladový rozklad mincí). */
        let rest = r.price;
        [...r.coins].sort((a, b) => b - a).forEach(c => {
          while (rest >= c) rest -= c;
        });
        if (rest !== 0) shopOk = false;
      }
  }
  check("obchůdek: 10 sad × 6 věcí, ceny do 5/10/20, CZ Kč a SK jen mince 1 €/2 €",
    shopOk && shopItems === 60 &&
    JSON.stringify(p7.shopCoins("cs", 20)) === "[1,2,5,10]" &&
    JSON.stringify(p7.shopCoins("cs", 5)) === "[1,2,5]");
  w = loadApp("?hra=obchudek&variace=OVOCE&vek=4-6");
  const coin1 = $$(w, ".coin-row .coin")
    .find(b => b.dataset.coin === "1");
  coin1.click();
  w.document.querySelector(".shop-pay").click();
  check("obchůdek: málo mincí jen jemně napoví, bez trestu",
    $(w, "feedback").textContent.includes("chybí") && !done(w));
  w.document.querySelector(".shop-clear").click();
  check("obchůdek: mince jdou vrátit a zaplatit přesně do Hotovo",
    Number(w.document.querySelector(".shop-sum").dataset.sum) === 0 &&
    solveObchudek(w));
  w = loadApp("?hra=obchudek&variace=SPORT&vek=6-9");
  check("obchůdek pro 6–9: mince do 10 Kč a dohrání",
    $$(w, ".coin-row .coin").some(b => b.dataset.coin === "10") &&
    solveObchudek(w));
  w = loadApp("?hra=obchudek&variace=HRACKY&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: obchůdek ceny jen do 5 a mince 1/2/5",
    Number(w.document.querySelector(".shop-item").dataset.price) <= 5 &&
    $$(w, ".coin-row .coin").length === 3 && solveObchudek(w));
  w = loadApp("?lang=sk&hra=obchudek&variace=OVOCE&vek=6-9");
  check("SK obchůdek: eura, mince 1 € a 2 €, žádné Kč, dohrání",
    $(w, "task-text").textContent.includes("€") &&
    !$(w, "screen-game").textContent.includes("Kč") &&
    $$(w, ".coin-row .coin").length === 2 && solveObchudek(w) &&
    $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5c — tajné šifry: klíč a jednoznačnost:");
  let sifryOk = true;
  for (const varId of Object.keys(p7.sifryThemes))
    for (const language of ["cs", "sk"]) for (let i = 0; i < 40; i++) {
      const r = p7.makeCipherRound(varId, language, 2, [], 3, 6);
      const inverse = {};
      Object.entries(r.key).forEach(([ch, sym]) => { inverse[sym] = ch; });
      const decoded = r.sequence.map(sym => inverse[sym]).join("");
      const symbols = Object.values(r.key);
      const extra = r.tiles.filter(ch => !r.letters.includes(ch));
      if (decoded !== r.word) sifryOk = false;
      if (new Set(symbols).size !== symbols.length) sifryOk = false;
      if (r.word.length < 3 || r.word.length > 6) sifryOk = false;
      if (extra.length > 2) sifryOk = false;
      for (const ch of r.letters)
        if (!r.tiles.includes(ch)) sifryOk = false;
      if (r.mode === "letter" &&
          Object.entries(r.key).some(([ch, sym]) =>
            sym === ch.toUpperCase())) sifryOk = false;
      if (varId.endsWith("OBRAZKY") !== (r.mode === "picture"))
        sifryOk = false;
    }
  check("šifry: všech 10 variací CZ i SK, klíč jednoznačný, dekódování sedí na slovo",
    sifryOk);
  w = loadApp("?hra=sifry&variace=ZVIRATA-OBRAZKY&vek=6-9");
  check("šifry obrázkové: klíč i dlaždice na obrazovce a dohrání",
    $$(w, ".cipher-key-card").length >= 3 &&
    $$(w, ".cipher-slot").length >= 3 && solveSifry(w));
  w = loadApp("?hra=sifry&variace=DOMOV-PISMENA&vek=6-9");
  check("šifry písmenné: zadání o písmenném klíči a dohrání",
    $(w, "task-text").textContent.includes("Písmeno v klíči") &&
    solveSifry(w));
  w = loadApp("?hra=sifry&variace=JIDLO-OBRAZKY&vek=6-9",
    { "samovy-minihry-nastaveni": { fewerObjects: true } });
  check("méně objektů: šifry jen krátká slova do 4 písmen",
    $$(w, ".cipher-slot").length <= 4 && solveSifry(w));
  w = loadApp("?lang=sk&hra=sifry&variace=ZVIRATA-OBRAZKY&vek=6-9");
  check("SK šifry: slovenské zadání a dohrání",
    $(w, "task-text").textContent.includes("Rozlúšti tajné slovo") &&
    solveSifry(w) && $(w, "done-text").textContent.includes("radosť"));

  console.log("Fáze 5c — vzorek všech 10 variací každé nové hry do Hotovo:");
  for (const id of newIds7) {
    w = loadApp("");
    for (const v of w.SAMOVY_MINIHY.variations[id]) {
      const ww = loadApp(`?hra=${id}&variace=${v.id}&vek=6-9`);
      check(`0.10 variace ${id}/${v.id} dohraná do Hotovo`,
        SOLVERS[id](ww));
    }
  }

  console.log("Fáze 5c — ovládání, přepínače, migrace z 0.9:");
  for (const id of newIds7) {
    w = loadApp(`?hra=${id}&variace=${w.SAMOVY_MINIHY.variations[id][0].id}`);
    $(w, "hint-btn").click();
    const hint = $(w, "hint-box").textContent;
    $(w, "pause-btn").click();
    const pausedOk = !$(w, "pause-overlay").classList.contains("hidden");
    $(w, "pause-resume").click();
    check(`${id}: nápověda, pauza a ✕ Ukončit v nové hře`,
      hint.length > 10 && pausedOk &&
      $(w, "exit-btn").textContent.includes("Ukončit"));
  }
  for (const id of newIds7) {
    const seed = { "samovy-minihry-hry": {} };
    seed["samovy-minihry-hry"][id] = false;
    const firstVar = { tecky: "DOMECEK", bubliny: "ZVIRATA",
      obchudek: "OVOCE", sifry: "ZVIRATA-OBRAZKY" };
    w = loadApp(`?hra=${id}&variace=${firstVar[id]}`, seed);
    check(`vypnutá hra ${id} nespustitelná adresou`,
      visible(w, "screen-home") && !visible(w, "screen-game") &&
      !w.document.querySelector(
        `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`));
  }
  const games09 = {};
  ["tukni","pexeso","trideni","puzzle","pocitej","pismena","omalovanky",
   "bludiste","rozdil","vzory","stin","patri","nepatri","pribeh","schoval",
   "kresleni","nalepky","mozaika","pocasi","zviratka",
   "xylofon","rytmus","slysim","nastroj",
   "hodiny","slova","mujden","kamtopatri"]
    .forEach(id => { games09[id] = true; });
  games09.slysim = false;
  w = loadApp("", {
    "samovy-minihry-hry": games09,
    "samovy-minihry-pokrok": { tukni: 5, vzory: 2 },
    "samovy-minihry-pokrok-variace":
      { tukni: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 } },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-ZVIRATA" },
    "samovy-minihry-nastaveni": { sound: false, calm: true, fewerObjects: true },
    "samovy-minihry-lang": '"cs"',
    "samovy-minihry-vek": '"4-6"'
  });
  check("migrace z 0.9: 35 karet, nové hry zapnuté, pokrok/nastavení/vypnutá drží",
    $$(w, ".game-card").length === 35 &&
    newIds7.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-SLYSIM"]') &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 5 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok-variace"))
      .tukni["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3 &&
    w.SAMOVY_MINIHY.getSettings().sound === false &&
    w.SAMOVY_MINIHY.getSettings().fewerObjects === true);
  w = loadApp("?hra=bubliny&variace=ZVIRATA&vek=4-6", {
    "samovy-minihry-hry": games09,
    "samovy-minihry-pokrok": { bubliny: 2 }
  });
  check("migrace z 0.9: nová hra hratelná, pokrok se přičte",
    solveBubliny(w) &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).bubliny === 3);
  w = loadApp("?hra=obchudek&variace=OVOCE", {
    "samovy-minihry-hry": { ...games09, obchudek: false }
  });
  check("migrace z 0.9: vypnutá nová hra nespustitelná ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game"));

  /* ---------- audit 0.10.1: katalog, PWA, bezpečnost, přístupnost ---------- */
  console.log("Audit 0.10.1 — katalog pro Control (catalog.json):");
  const catalogFile = JSON.parse(fs.readFileSync(
    path.join(__dirname, "..", "catalog.json"), "utf8"));
  w = loadApp("");
  const hookA = w.SAMOVY_MINIHY;
  check("catalog.json: verze sedí s aplikací",
    catalogFile.appVersion === hookA.version);
  check("catalog.json: 36 kategorií a 360 variací",
    catalogFile.categoryCount === 36 && catalogFile.variationCount === 360 &&
    catalogFile.categories.length === 36);
  check("catalog.json: každá kategorie/varianta sedí s aplikací (ID, věk, mechanika, názvy CZ+SK)",
    catalogFile.categories.every((c, i) => {
      const g = hookA.catalog[i];
      return c.id === g.id && c.catalogId === hookA.gameCatalogId(g.id) &&
        c.mechanic === g.mechanic && c.minAge === g.minAge &&
        c.maxAge === g.maxAge && c.name.cs === g.name.cs &&
        c.name.sk === g.name.sk && c.variations.length === 10 &&
        c.variations.every((v, j) => {
          const av = g.variations[j];
          return v.id === av.id &&
            v.catalogId === hookA.variationCatalogId(g.id, av.id) &&
            v.name.cs === av.name.cs && v.name.sk === av.name.sk &&
            v.isNew === !!av.isNew;
        });
    }));
  const catIds = new Set();
  catalogFile.categories.forEach(c => {
    catIds.add(c.catalogId);
    c.variations.forEach(v => catIds.add(v.catalogId));
  });
  check("catalog.json: všech 396 katalogových ID jedinečných a ve formátu SYN-MINIHY",
    catIds.size === 396 &&
    [...catIds].every(id => /^SYN-MINIHY-GAME-[A-Z0-9-]+$/.test(id)));

  console.log("Audit 0.10.1 — PWA soubory (lokální, bez nasazení):");
  const manifest = JSON.parse(fs.readFileSync(
    path.join(__dirname, "..", "dist", "manifest.webmanifest"), "utf8"));
  check("manifest: název, start_url, scope, display a barvy",
    manifest.name === "Samovy minihry" && !!manifest.short_name &&
    manifest.start_url === "./index.html" && manifest.scope === "./" &&
    manifest.display === "standalone" &&
    manifest.theme_color === "#EEF6F3" &&
    manifest.background_color === "#EEF6F3");
  check("manifest: ikony 192, 512 a maskable existují a jsou PNG správné velikosti",
    manifest.icons.length >= 3 && manifest.icons.every(icon => {
      const file = path.join(__dirname, "..", "dist", icon.src);
      if (!fs.existsSync(file)) return false;
      const buf = fs.readFileSync(file);
      const isPng = buf.slice(1, 4).toString("latin1") === "PNG";
      const size = buf.readUInt32BE(16);
      return isPng && icon.sizes === `${size}x${size}` &&
        buf.readUInt32BE(20) === size;
    }));
  check("manifest: maskable ikona označená purpose maskable",
    manifest.icons.some(i => i.purpose === "maskable"));
  const sw = fs.readFileSync(path.join(__dirname, "..", "dist", "sw.js"), "utf8");
  check("service worker: verze cache sedí s verzí aplikace",
    sw.includes(`samovy-minihry-${hookA.version}`));
  check("service worker: cachuje jen vlastní soubory, maže staré cache, externí ignoruje",
    sw.includes("./index.html") && sw.includes("./manifest.webmanifest") &&
    sw.includes("caches.delete") && sw.includes("url.origin") &&
    !/https?:\/\//.test(sw));
  check("dist/index.html odkazuje manifest a ikony relativně",
    HTML.includes('rel="manifest" href="manifest.webmanifest"') &&
    HTML.includes('href="icons/icon-192.png"') &&
    HTML.includes('name="theme-color"'));
  check("registrace SW jen přes http(s) a s tichým selháním",
    HTML.includes("serviceWorker") && HTML.includes('location.protocol==="https:"') &&
    HTML.includes('.catch(function(){})'));

  console.log("Audit 0.10.1 — bezpečnost a soukromí:");
  check("žádný fetch/XHR/WebSocket/mikrofon/kamera v aplikaci",
    !/fetch\s*\(|XMLHttpRequest|WebSocket|getUserMedia|sendBeacon/.test(HTML));
  check("žádný externí skript ani styl",
    !/<script[^>]+src=|<link[^>]+rel="stylesheet"/.test(HTML));
  check("výchozí nastavení: výtvory se neukládají, klidný režim zapnutý",
    hookA.getSettings().saveCreations === false &&
    hookA.getSettings().calm === true &&
    hookA.getSettings().autoRead === false);
  /* PIN pauza přežije znovuotevření: 3 špatné PINy -> zámek v localStorage */
  w = loadApp("", pinSeed);
  $(w, "parent-btn").click();
  await enterPin(w, "9999");
  await enterPin(w, "9998");
  await enterPin(w, "9997");
  const lockRec = JSON.parse(
    w.localStorage.getItem("samovy-minihry-pin-lock") || "null");
  check("PIN: po 3 špatných pokusech pauza uložená lokálně",
    !!lockRec && lockRec.until > Date.now());
  w = loadApp("", { ...pinSeed, "samovy-minihry-pin-lock": lockRec });
  $(w, "parent-btn").click();
  check("PIN: pauza drží i po znovuotevření (klávesnice zamčená)",
    visible(w, "screen-pin") &&
    $$(w, "#keypad .key").filter(k => k.textContent).every(k => k.disabled));
  await enterPin(w, "1234");
  check("PIN: během pauzy se ani správný PIN nedostane dál",
    visible(w, "screen-pin") && !visible(w, "screen-parent"));

  console.log("Audit 0.10.1 — přístupnost a texty:");
  const fontSizes = [...HTML.matchAll(/font-size:\s*([\d.]+)px/g)]
    .map(m => parseFloat(m[1]));
  check("žádný text menší než 15 px v CSS",
    fontSizes.length > 0 && Math.min(...fontSizes) >= 15);
  check("kontrastní oprava: hlášky PIN/rodičů nejsou korálové na bílé",
    !/\.pin-msg\{[^}]*color:var\(--coral\)/.test(HTML) &&
    !/\.parent-note\{[^}]*color:var\(--coral\)/.test(HTML));
  check("viditelný focus a omezení pohybu v CSS",
    HTML.includes("button:focus-visible") &&
    HTML.includes("prefers-reduced-motion") &&
    HTML.includes("body.reduce-motion") && HTML.includes("body.calm"));
  const auditCsKeys = Object.keys(hookA.strings.cs).sort();
  const auditSkKeys = Object.keys(hookA.strings.sk).sort();
  check("CZ/SK parita: stejné klíče textů (377)",
    auditCsKeys.length === 377 && JSON.stringify(auditCsKeys) === JSON.stringify(auditSkKeys));
  check("CZ/SK parita: žádné prázdné texty",
    auditCsKeys.every(k => String(hookA.strings.cs[k]).trim().length > 0) &&
    auditSkKeys.every(k => String(hookA.strings.sk[k]).trim().length > 0));
  check("CZ/SK parita: zástupné značky {…} sedí v obou jazycích",
    auditCsKeys.every(k => {
      const grab = v => (String(v).match(/\{[a-z]+\}/g) || []).sort().join(",");
      return grab(hookA.strings.cs[k]) === grab(hookA.strings.sk[k]);
    }));
  check("SK texty bez českých písmen ř/ě/ů",
    !/[řěůŘĚŮ]/.test(JSON.stringify(hookA.strings.sk)));
  check("verze 0.15.0 konzistentní: title, patička, package.json i package-lock",
    HTML.includes("<title>Samovy minihry — prototyp 0.15.0") &&
    $(w, "foot-version").textContent.includes("0.15.0") &&
    JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"),
      "utf8")).version === "0.15.0" &&
    JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package-lock.json"),
      "utf8")).version === "0.15.0");
  check("velikost dist/index.html pod 600 kB (obrázky jako soubory)",
    Buffer.byteLength(HTML, "utf8") < 600 * 1024);


  /* ---------- 0.11: leštění z auditu + 4 nové kategorie ---------- */
  console.log("0.11 — nové kategorie (36 celkem):");
  w = loadApp("");
  const hook8 = w.SAMOVY_MINIHY;
  const newIds8 = ["tvarovy", "codela", "opak", "velkymaly"];
  check("4 kategorie 0.11 (36 celkem, 10 variací každá, věk podle zadání)",
    newIds8.every(id => {
      const g = hook8.catalog.find(x => x.id === id);
      return g && g.variations.length === 10 &&
        g.variations.every(v => v.name.cs && v.name.sk);
    }) && hook8.catalog.length === 36 &&
    hook8.catalog.find(g => g.id === "tvarovy").minAge === 3 &&
    hook8.catalog.find(g => g.id === "codela").minAge === 4 &&
    hook8.catalog.find(g => g.id === "opak").minAge === 4 &&
    hook8.catalog.find(g => g.id === "velkymaly").minAge === 3);
  check("názvy nových kategorií CZ i SK",
    ["Tvarový kouzelník", "Co právě dělá?", "Najdi opak", "Velký a malý"]
      .every(n => newIds8.some(id =>
        hook8.catalog.find(g => g.id === id).name.cs === n)) &&
    ["Tvarový kúzelník", "Čo práve robí?", "Nájdi opak", "Veľký a malý"]
      .every(n => newIds8.some(id =>
        hook8.catalog.find(g => g.id === id).name.sk === n)));
  const phase8 = hook8.phase8;
  check("tvarový: 10 obrázků, dílky známých tvarů a barev, 2. kolo jiné barvy",
    Object.keys(phase8.shapePictures).length === 10 &&
    Object.keys(phase8.shapePictures).every(varId => {
      const r0 = phase8.makeShapeRound(varId, 0);
      const r1 = phase8.makeShapeRound(varId, 1);
      return r0.parts.length >= 5 && r0.parts.length <= 8 &&
        r0.parts.every(p => p.shape && p.color &&
          p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 75) &&
        r1.parts.some((p, i) => p.color !== r0.parts[i].color);
    }));
  check("codela: 10 sad po 6 slovesech, v sadě odlišná, kolo má právě jednu správnou",
    Object.keys(phase8.codelaSets).length === 10 &&
    Object.values(phase8.codelaSets).every(set =>
      set.length === 6 &&
      new Set(set.map(a => a[1])).size === 6 &&
      new Set(set.map(a => a[2])).size === 6 &&
      set.every(a => a[0] && a[1] && a[2])) &&
    Object.keys(phase8.codelaSets).every(varId => {
      for (let i = 0; i < 40; i++) {
        const r = phase8.makeCodelaRound(varId, 3, []);
        if (r.options.length !== 3 ||
            r.options.filter(o => o === r.target).length !== 1 ||
            new Set(r.options.map(o => o.verb.cs)).size !== 3) return false;
      }
      return true;
    }));
  check("opak: 10 dvojic, příklady obou stran, odpověď je vždy opak",
    Object.keys(phase8.opakSets).length === 10 &&
    Object.entries(phase8.opakSets).every(([varId, set]) =>
      set.examples.length === 6 &&
      set.examples.filter(e => e[1] === 0).length === 3 &&
      set.examples.filter(e => e[1] === 1).length === 3 &&
      set.words.cs[0] !== set.words.cs[1] &&
      set.words.sk[0] !== set.words.sk[1] &&
      set.examples.every(ex => {
        const r = phase8.makeOpakRound(varId, ex, 3);
        return r.options.length === 3 &&
          r.options.filter(o => o.correct).length === 1 &&
          r.correct.word.cs === set.words.cs[1 - ex[1]] &&
          r.prompt.word.cs === set.words.cs[ex[1]] &&
          new Set(r.options.map(o => o.word.cs)).size === 3;
      })));
  check("velký a malý: 10 sad, hodnoty jasně odlišné, právě jedna správná",
    Object.keys(phase8.velkySets).length === 10 &&
    Object.values(phase8.velkySets).every(set => set.length === 6) &&
    Object.keys(phase8.velkySets).every(varId =>
      ["big", "small", "more", "fewer"].every(kind => {
        for (let i = 0; i < 40; i++) {
          const r = phase8.makeVelkyRound(varId, kind, 3);
          const vals = r.options.map(o => o.value).sort((a, b) => a - b);
          const extreme = (kind === "big" || kind === "more") ?
            vals[vals.length - 1] : vals[0];
          if (r.options.length !== 3 ||
              r.options.filter(o => o.correct).length !== 1 ||
              r.options.find(o => o.correct).value !== extreme) return false;
          if ((kind === "more" || kind === "fewer") &&
              (vals[1] - vals[0] < 2 || vals[2] - vals[1] < 2)) return false;
          if ((kind === "big" || kind === "small") &&
              vals[2] / vals[0] < 1.8) return false;
        }
        return true;
      })));
  for (const id of newIds8) {
    let allOk = true;
    for (const v of hook8.variations[id]) {
      w = loadApp(`?hra=${id}&variace=${v.id}&vek=4-6`);
      if (!SOLVERS[id](w)) allOk = false;
    }
    check(`0.11: všech 10 variací hry ${id} dohraných do Hotovo (CZ)`, allOk);
  }
  for (const id of newIds8) {
    w = loadApp(`?hra=${id}&variace=${hook8.variations[id][0].id}&lang=sk&vek=6-9`);
    check(`0.11: ${id} dohraná i slovensky`, SOLVERS[id](w));
  }
  w = loadApp("?hra=tvarovy&variace=DOMECEK&vek=4-6");
  check("tvarový: dílky a obrys v DOM, špatný dílek se jemně odmítne",
    $$(w, ".shape-piece").length >= 5 && !!w.document.querySelector(".shape-stage svg"));
  w = loadApp("?hra=velkymaly&variace=MNOZSTVI&vek=4-6");
  check("velký a malý: množství ukazuje skupiny obrázků s počtem v popisku",
    $$(w, ".compare-choice").length >= 2 &&
    $$(w, ".compare-choice").every(b => /^\d+×/.test(b.getAttribute("aria-label"))));

  console.log("0.11 — leštění z auditu:");
  w = loadApp("");
  const cardImgs = $$(w, ".game-card img").map(img => img.getAttribute("src"));
  check("karty her: všech 36 obrázků navzájem odlišných (žádné zdvojení)",
    cardImgs.length === 36 && new Set(cardImgs).size === 36);
  const mosaicPatterns = hook8.phase4.mosaicPatterns;
  check("mozaika: vzory nejvýš 6 sloupců (buňka ~44+ px i na úzkém telefonu)",
    Object.values(mosaicPatterns).every(rows =>
      rows[0].length <= 6 &&
      rows.every(r => r.length === rows[0].length)));
  check("mozaika CSS: větší plocha, na mobilu vzor nad mřížkou",
    HTML.includes("width:min(100%,420px)") &&
    HTML.includes("@media (max-width:560px)") &&
    HTML.includes(".mosaic-preview{order:-1"));
  w = loadApp("?hra=mozaika&variace=SRDCE&vek=4-6");
  check("mozaika: mřížka má 6 sloupců",
    (w.document.querySelector(".mosaic").style.gridTemplateColumns || "")
      .includes("repeat(6"));
  /* Omalovánky do galerie: bez souhlasu nic, se souhlasem náhled v galerii.
     jsdom neumí canvas, proto se ukládání ověřuje přes saveCreation
     a náhled přes předvyplněný výtvor; skutečné malování screenshotem. */
  check("omalovánky: ukládání do galerie jen přes saveCreation (souhlas rodiče)",
    HTML.includes('saveCreation("omalovanky"') &&
    HTML.includes("creationThumb"));
  w = loadApp("", {
    "samovy-minihry-nastaveni": { saveCreations: true },
    "samovy-minihry-vytvory": [
      { id: "SYN-MINIHY-CREATION-test-omalovanka", game: "omalovanky",
        variation: "SAM-MICEK", at: 1700000200000,
        data: { img: "data:image/jpeg;base64,/9j/2Q==" } }
    ]
  });
  w.SAMOVY_MINIHY.phase4.saveCreation("omalovanky", "KOCKA", { img: "data:image/jpeg;base64,/9j/2Q==" });
  const creations11 = JSON.parse(
    w.localStorage.getItem("samovy-minihry-vytvory") || "[]");
  check("omalovánky: se souhlasem se výtvor uloží do galerie",
    creations11.length === 2 && creations11[1].game === "omalovanky");
  w = loadApp("", {
    "samovy-minihry-nastaveni": { saveCreations: false }
  });
  w.SAMOVY_MINIHY.phase4.saveCreation("omalovanky", "KOCKA",
    { img: "data:image/jpeg;base64,/9j/2Q==" });
  check("omalovánky: bez souhlasu se nic neuloží",
    !w.localStorage.getItem("samovy-minihry-vytvory"));
  w = loadApp("?rodice=1", {
    ...pinSeed,
    "samovy-minihry-vytvory": [
      { id: "SYN-MINIHY-CREATION-test-omalovanka", game: "omalovanky",
        variation: "SAM-MICEK", at: 1700000200000,
        data: { img: "data:image/jpeg;base64,/9j/2Q==" } }
    ]
  });
  await enterPin(w, "1234");
  check("galerie: náhled omalovánky viditelný za PINem",
    visible(w, "screen-parent") &&
    !!w.document.querySelector("#parent-gallery .creation-preview img"));
  /* Migrace z 0.10.1: staré přepínače/pokrok drží, nové hry zapnuté */
  const games010 = {};
  hook8.catalog.slice(0, 32).forEach(g => { games010[g.id] = true; });
  games010.slysim = false;
  w = loadApp("", {
    "samovy-minihry-hry": games010,
    "samovy-minihry-pokrok": { tukni: 7 }
  });
  check("migrace z 0.10.1: 36 karet, nové hry zapnuté, vypnutá zůstává vypnutá",
    $$(w, ".game-card").length === 35 &&
    newIds8.every(id => !!w.document.querySelector(
      `[data-catalog="SYN-MINIHY-GAME-${id.toUpperCase()}"]`)) &&
    !w.document.querySelector('[data-catalog="SYN-MINIHY-GAME-SLYSIM"]') &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 7);
  w = loadApp("?hra=opak&variace=DEN-NOC", {
    "samovy-minihry-hry": { ...games010, opak: false }
  });
  check("migrace z 0.10.1: vypnutá nová hra nespustitelná ani s variací",
    visible(w, "screen-home") && !visible(w, "screen-game"));

  /* ---------- 0.11.1: lokální záloha a obnova za PINem ---------- */
  console.log("0.11.1 — záloha a obnova:");
  const famId = "SYN-MINIHY-FAMILY-11111111-2222-4333-8444-555555555555";
  const devId = "SYN-MINIHY-DEVICE-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
  const creationRec = {
    id: "SYN-MINIHY-CREATION-test-zaloha-1", game: "kresleni",
    variation: null, at: 1700000300000,
    data: { bg: "#FFFFFF", strokes: [
      { color: "#E4572E", width: 18, points: [[0.1, 0.2], [0.5, 0.6]] } ] }
  };
  const seed011 = {
    ...pinSeed,
    "samovy-minihry-lang": '"cs"',
    "samovy-minihry-vek": "6-9",
    "samovy-minihry-nastaveni": { sound: false, autoRead: true, calm: true,
      bigText: true, reduceMotion: false, fewerObjects: true,
      adapt: false, saveCreations: true },
    "samovy-minihry-hry": { tukni: true, pexeso: false, sifry: true },
    "samovy-minihry-pokrok": { tukni: 5, pexeso: 2, sifry: 1 },
    "samovy-minihry-pokrok-variace":
      { tukni: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 } },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-ZVIRATA" },
    "samovy-minihry-kola":
      { tukni: { correct: 9, wrong: 1, hints: 2, sessions: 3,
                 level: 1, last: [true, true, false] } },
    "samovy-minihry-family-id": JSON.stringify(famId),
    "samovy-minihry-device-id": JSON.stringify(devId),
    "samovy-minihry-vytvory": [creationRec]
  };
  /* Migrace z 0.11: uložená data se čtou beze změny. */
  w = loadApp("", seed011);
  check("migrace z 0.11: pokrok, nastavení, věk i vypnutá hra drží (35 karet)",
    $$(w, ".game-card").length === 35 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 5 &&
    w.SAMOVY_MINIHY.getSettings().saveCreations === true &&
    w.SAMOVY_MINIHY.getSettings().sound === false);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("záloha: karta za PINem s poctivým vysvětlením (jen rodiči, bez PINu)",
    visible(w, "screen-parent") &&
    $(w, "p-backup-title").textContent === "Záloha a obnova" &&
    $(w, "p-backup-text").textContent.includes("PIN v souboru nikdy není") &&
    $(w, "p-backup-text").textContent.includes("patří jen rodiči") &&
    $(w, "backup-export").textContent.length > 0 &&
    $(w, "backup-import").textContent.length > 0);
  const backupA = w.SAMOVY_MINIHY.backup.make();
  const backupTextA = JSON.stringify(backupA);
  check("export: formát, verze formátu i aplikace, datum",
    backupA.format === "samovy-minihry-zaloha" &&
    backupA.formatVersion === 1 && backupA.appVersion === "0.15.0" &&
    !isNaN(Date.parse(backupA.exportedAt)));
  check("export: nastavení, jazyk, věk, přepínače, pokrok i variace, ID",
    backupA.data.lang === "cs" && backupA.data.age === "6-9" &&
    backupA.data.settings.bigText === true &&
    backupA.data.settings.sound === false &&
    backupA.data.enabledGames.pexeso === false &&
    Object.keys(backupA.data.enabledGames).length === 36 &&
    backupA.data.progress.tukni === 5 &&
    backupA.data.progressByVar.tukni["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3 &&
    backupA.data.lastVariation.tukni === "SYN-MINIHY-GAME-TUKNI-ZVIRATA" &&
    backupA.data.roundResults.tukni.level === 1 &&
    backupA.data.familyId === famId && backupA.data.deviceId === devId);
  check("export: výtvory jen se zapnutým ukládáním (tady ano)",
    Array.isArray(backupA.data.creations) &&
    backupA.data.creations.length === 1 &&
    backupA.data.creations[0].id === creationRec.id);
  check("export: NIKDY PIN, hash, sůl, session ani tajemství",
    !/"(pin|pinhash|pinlock|hash|salt|session|token|password|secret)"/i
      .test(backupTextA) &&
    !backupTextA.includes(pinRec.hash) &&
    !backupTextA.includes(pinRec.salt));
  /* Export tlačítkem: zachycený Blob a název souboru. */
  let capturedBlob = null, capturedName = "";
  w.URL.createObjectURL = blob => { capturedBlob = blob; return "blob:test"; };
  w.URL.revokeObjectURL = () => {};
  const origAnchorClick = w.HTMLAnchorElement.prototype.click;
  w.HTMLAnchorElement.prototype.click = function () {
    capturedName = this.download;
  };
  $(w, "backup-export").click();
  w.HTMLAnchorElement.prototype.click = origAnchorClick;
  const blobText = capturedBlob ? await new Promise(res => {
    const r = new w.FileReader();
    r.onload = () => res(String(r.result));
    r.readAsText(capturedBlob);
  }) : "";
  check("export tlačítkem: soubor JSON se zálohou a datem v názvu",
    /^samovy-minihry-zaloha-\d{4}-\d{2}-\d{2}\.json$/.test(capturedName) &&
    JSON.parse(blobText).format === "samovy-minihry-zaloha" &&
    $(w, "parent-note").textContent.includes("uložená"));
  /* Bez souhlasu s ukládáním výtvory v záloze nejsou. */
  w = loadApp("", { ...seed011,
    "samovy-minihry-nastaveni": { saveCreations: false } });
  const backupNoCreations = w.SAMOVY_MINIHY.backup.make();
  check("export: bez zapnutého ukládání výtvory v záloze chybí",
    !("creations" in backupNoCreations.data));
  /* Round-trip přes UI do jiného stavu; PIN se nemění. */
  async function importFile(win, text, name) {
    const input = $(win, "backup-file");
    const file = new win.File([text], name || "zaloha.json",
      { type: "application/json" });
    Object.defineProperty(input, "files",
      { value: [file], configurable: true });
    input.dispatchEvent(new win.Event("change"));
    await sleep(120);
  }
  w = loadApp("", { ...pinSeed,
    "samovy-minihry-lang": '"sk"',
    "samovy-minihry-vek": "2-4",
    "samovy-minihry-pokrok": { tukni: 99 },
    "samovy-minihry-vytvory": [{ ...creationRec,
      id: "SYN-MINIHY-CREATION-test-jiny" }]
  });
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  await importFile(w, backupTextA);
  check("import: platná záloha čeká na potvrzení (zatím nic nepřepsala)",
    visible(w, "backup-import-box") &&
    $(w, "backup-import-text").textContent.includes("PIN zostane rovnaký") &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 99);
  $(w, "backup-import-no").click();
  check("import: zrušení potvrzení nic nezmění",
    !visible(w, "backup-import-box") &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 99);
  await importFile(w, backupTextA);
  $(w, "backup-import-yes").click();
  check("import round-trip: jazyk, věk, nastavení, hry, pokrok, ID, výtvory",
    JSON.parse(w.localStorage.getItem("samovy-minihry-lang")) === "cs" &&
    w.localStorage.getItem("samovy-minihry-vek") === "6-9" &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-nastaveni"))
      .bigText === true &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-hry"))
      .pexeso === false &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 5 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok-variace"))
      .tukni["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3 &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-family-id")) === famId &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-device-id")) === devId &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-vytvory"))[0].id ===
      creationRec.id &&
    $(w, "parent-note").textContent.includes("obnovená") &&
    $$(w, ".game-card").length === 35);
  check("import: PIN v zařízení zůstal stejný",
    w.localStorage.getItem("samovy-minihry-pin") ===
      JSON.stringify(pinRec));
  /* Poškozené a cizí soubory: odmítnuté celé, data beze ztráty. */
  const snapshot = () => JSON.stringify(
    Object.keys(seed011).concat(["samovy-minihry-pin"])
      .map(k => [k, w.localStorage.getItem(k)]));
  const beforeBad = snapshot();
  const badFiles = [
    ["poškozený JSON", "{tohle neni zaloha"],
    ["cizí formát", JSON.stringify({ format: "jina-app", data: {} })],
    ["novější verze formátu", JSON.stringify(
      { ...backupA, formatVersion: 2 })],
    ["záloha z novější aplikace", JSON.stringify(
      { ...backupA, appVersion: "0.16" })],
    ["soubor s PIN hashem", JSON.stringify(
      { ...backupA, data: { ...backupA.data,
        pin: { salt: "x", hash: "y" } } })],
    ["záporný pokrok", JSON.stringify(
      { ...backupA, data: { ...backupA.data,
        progress: { tukni: -1 } } })],
    ["neznámá hra", JSON.stringify(
      { ...backupA, data: { ...backupA.data,
        progress: { neexistuje: 1 } } })],
    ["všechny hry vypnuté", JSON.stringify(
      { ...backupA, data: { ...backupA.data,
        enabledGames: Object.fromEntries(
          Object.keys(backupA.data.enabledGames).map(k => [k, false])) } })],
    ["výtvory bez souhlasu v záloze", JSON.stringify(
      { ...backupA, data: { ...backupA.data,
        settings: { ...backupA.data.settings, saveCreations: false } } })],
    ["škodlivý výtvor (HTML v barvě)", JSON.stringify(
      { ...backupA, data: { ...backupA.data, creations: [
        { ...creationRec, data: { bg: '"><svg onload=alert(1)>',
          strokes: [] } } ] } })],
    ["škodlivý výtvor (img není data URL)", JSON.stringify(
      { ...backupA, data: { ...backupA.data, creations: [
        { id: "SYN-MINIHY-CREATION-test-x", game: "omalovanky",
          variation: null, at: 1700000300000,
          data: { img: "https://example.test/x.png" } } ] } })]
  ];
  for (const [label, text] of badFiles) {
    await importFile(w, text);
    check(`import odmítnutý bez ztráty dat: ${label}`,
      !visible(w, "backup-import-box") &&
      $(w, "parent-note").textContent.includes("Nic se nezměnilo") &&
      snapshot() === beforeBad);
  }
  await importFile(w, "x".repeat(2000001), "velka.json");
  check("import odmítnutý bez ztráty dat: moc velký soubor",
    $(w, "parent-note").textContent.includes("moc velký") &&
    snapshot() === beforeBad);
  /* Záloha bez výtvorů obnoví i prázdnou galerii a vypnuté ukládání. */
  await importFile(w, JSON.stringify(backupNoCreations));
  $(w, "backup-import-yes").click();
  check("import zálohy bez výtvorů: galerie prázdná, ukládání vypnuté",
    !w.localStorage.getItem("samovy-minihry-vytvory") &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-nastaveni"))
      .saveCreations === false);
  /* Slovenština: karta, vysvětlení i odmítnutí slovensky. */
  w = loadApp("", { ...pinSeed, "samovy-minihry-lang": '"sk"' });
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("SK záloha: nadpis, vysvětlení a tlačítka slovensky",
    $(w, "p-backup-title").textContent === "Záloha a obnova" &&
    $(w, "p-backup-text").textContent.includes("PIN v súbore nikdy nie je") &&
    $(w, "p-backup-text").textContent.includes("patrí len rodičovi") &&
    $(w, "backup-export").textContent === "Uložiť zálohu do súboru" &&
    $(w, "backup-import").textContent === "Obnoviť zo súboru");
  await importFile(w, "{poskodene");
  check("SK záloha: poškozený soubor odmítnutý slovensky, nic se nezměnilo",
    $(w, "parent-note").textContent.includes("Nič sa nezmenilo") &&
    !visible(w, "backup-import-box"));
  await importFile(w, backupTextA);
  check("SK záloha: potvrzení obnovy slovensky",
    visible(w, "backup-import-box") &&
    $(w, "backup-import-text").textContent.includes("Obnoviť zálohu") &&
    $(w, "backup-import-yes").textContent === "Áno, obnoviť");
  $(w, "backup-import-no").click();


  /* ---------- 0.11.2: opravy testovací etapy A1/A2/A3/C ---------- */
  console.log("0.11.2 — regresní opravy etapy:");
  /* Platný JSON špatného typu v úložišti aplikaci neshodí. */
  const wrongTypeSeeds = [
    { "samovy-minihry-hry": "42" },
    { "samovy-minihry-hry": "null" },
    { "samovy-minihry-hry": '"abc"' },
    { "samovy-minihry-pokrok": "42" },
    { "samovy-minihry-pokrok": "null" },
    { "samovy-minihry-nastaveni": '"text"' },
    { "samovy-minihry-nastaveni": "42" },
    { "samovy-minihry-nastaveni": "null" },
    { "samovy-minihry-kola": "[]" },
    { "samovy-minihry-pokrok-variace": "7" },
    { "samovy-minihry-posledni-variace": "true" },
    { "samovy-minihry-vytvory": "{}" },
    { "samovy-minihry-lang": "42" }
  ];
  check("0.11.2 poškozené typy stavu: aplikace vždy nastartuje (36 karet)",
    wrongTypeSeeds.every(seed => {
      const wx = loadApp("", seed);
      return !!wx.SAMOVY_MINIHY && $$(wx, ".game-card").length === 36;
    }));
  /* Všechny hry vypnuté v úložišti: Domů není prázdné, export jde importovat. */
  const allOff = {};
  loadApp("").SAMOVY_MINIHY.games.forEach(g => allOff[g.id] = false);
  w = loadApp("", { "samovy-minihry-hry": allOff });
  check("0.11.2 všechny hry vypnuté v LS: zapnou se, export importovatelný",
    $$(w, ".game-card").length === 36 &&
    !!w.SAMOVY_MINIHY.backup.parseText(
      JSON.stringify(w.SAMOVY_MINIHY.backup.make())));
  /* Věk přes zděděné vlastnosti objektu neprojde (záloha, URL, LS). */
  w = loadApp("?vek=__proto__", { "samovy-minihry-vek": "constructor" });
  const ageBackup = w.SAMOVY_MINIHY.backup.make();
  check("0.11.2 věk __proto__/constructor/pole odmítnut všude",
    $(w, "hero-sam").getAttribute("src").startsWith("assets/") &&
    $$(w, ".age-btn.on").length === 1 &&
    ["__proto__", "constructor", "toString", ["4-6"]].every(a =>
      !w.SAMOVY_MINIHY.backup.validate(
        { ...ageBackup, data: { ...ageBackup.data, age: a } })));
  /* Export čistí stale/poškozená pole, cizí pole vč. pin neprojdou. */
  w = loadApp("", {
    "samovy-minihry-pokrok-variace":
      { tukni: { "SYN-MINIHY-GAME-TUKNI-STARA": 3 }, neznama: { x: 1 } },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-STARA" },
    "samovy-minihry-kola":
      { tukni: { correct: 1, wrong: 0, hints: 0, sessions: 1,
                 level: 5, last: [true], pin: "7391" } }
  });
  const cleanExport = JSON.stringify(w.SAMOVY_MINIHY.backup.make());
  check("0.11.2 vlastní export ze stale stavu jde importovat, bez pin pole",
    !!w.SAMOVY_MINIHY.backup.parseText(cleanExport) &&
    !cleanExport.includes("7391"));
  /* Duplicitní ID výtvorů a at mimo rozsah import odmítne. */
  const dupBackup = JSON.parse(JSON.stringify(backupA));
  dupBackup.data.creations = [creationRec, creationRec];
  const hugeAtBackup = JSON.parse(JSON.stringify(backupA));
  hugeAtBackup.data.creations = [{ ...creationRec, at: 1e20 }];
  check("0.11.2 duplicitní ID výtvorů a at=1e20 odmítnuty",
    !w.SAMOVY_MINIHY.backup.validate(dupBackup) &&
    !w.SAMOVY_MINIHY.backup.validate(hugeAtBackup));
  /* Poškozený PIN záznam: ne nové nastavení, jen zadání/reset. */
  w = loadApp("", { "samovy-minihry-pin": "{poskozeny-json",
    "samovy-minihry-pokrok": { tukni: 7 } });
  $(w, "parent-btn").click();
  check("0.11.2 poškozený PIN: brána nenabídne nové nastavení",
    !$(w, "pin-title").textContent.includes("Nastav PIN") &&
    visible(w, "pin-forgot"));
  await enterPin(w, "1111");
  check("0.11.2 poškozený PIN: zadání odmítnuto, data zůstávají",
    visible(w, "screen-pin") &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok")).tukni === 7);
  /* Skrytá rodičovská tlačítka bez PINu nic neudělají. */
  w = loadApp("", { ...seed011 });
  let hiddenBlob = null;
  w.URL.createObjectURL = b => { hiddenBlob = b; return "blob:t"; };
  w.URL.revokeObjectURL = () => {};
  $(w, "backup-export").click();
  const soundBeforeHidden =
    JSON.parse(w.localStorage.getItem("samovy-minihry-nastaveni")).sound;
  $$(w, "#screen-parent [data-setting]")
    .find(b => b.dataset.setting === "sound").click();
  $(w, "pin-change").click();
  check("0.11.2 skrytá rodičovská tlačítka bez PINu neaktivní",
    !hiddenBlob &&
    JSON.parse(w.localStorage.getItem("samovy-minihry-nastaveni")).sound ===
      soundBeforeHidden &&
    !visible(w, "screen-pin"));
  /* Otevření rodiče po smazání PINu v jiné záložce dál neexportuje. */
  w = loadApp("", { ...seed011 });
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  w.localStorage.removeItem("samovy-minihry-pin");
  let staleBlob = null;
  w.URL.createObjectURL = b => { staleBlob = b; return "blob:t"; };
  w.URL.revokeObjectURL = () => {};
  $(w, "backup-export").click();
  check("0.11.2 rodiče po smazání PINu jinde: export zablokovaný, zpět Domů",
    !staleBlob && visible(w, "screen-home"));
  /* Stará relace po vypnutí hry v jiné záložce nehraje ani nepočítá. */
  w = loadApp("?hra=tukni&variace=ZVIRATA", { ...pinSeed });
  w.localStorage.setItem("samovy-minihry-hry",
    JSON.stringify({ tukni: false }));
  const staleDone = solveChoices(w);
  check("0.11.2 vypnutí během hraní: nedohráno, pokrok nezapočítán",
    !staleDone && visible(w, "screen-home") &&
    !(JSON.parse(w.localStorage.getItem("samovy-minihry-pokrok") ||
      "{}").tukni > 0));
  w = loadApp("", { ...pinSeed });
  w.localStorage.setItem("samovy-minihry-hry",
    JSON.stringify({ pexeso: false }));
  w.document.querySelector(
    '[data-catalog="SYN-MINIHY-GAME-PEXESO"]').click();
  check("0.11.2 stale karta Domů po vypnutí jinde hru nespustí",
    visible(w, "screen-home") && !visible(w, "screen-game"));
  /* Přepnutí jazyka uprostřed hry: jednotný jazyk, hláška se maže. */
  w = loadApp("?hra=nepatri&variace=ZVIRATA");
  w.setLang("sk");
  check("0.11.2 přepnutí jazyka ve hře: zadání i titul slovensky",
    $(w, "task-text").textContent ===
      "Ťukni na obrázok, ktorý sem nepatrí." &&
    $(w, "game-title").textContent === "Kto sem nepatrí?");
  /* Vysvětlení Kdo sem nepatří zmiňuje jen zobrazené obrázky. */
  w = loadApp("");
  const oddPool = w.SAMOVY_MINIHY.phase3.odd;
  let oddWhyOk = true;
  for (const varId of Object.keys(oddPool)) {
    for (let i = 0; i < 40; i++) {
      const r = w.SAMOVY_MINIHY.phase3.makeOddRound(varId, 3);
      const shown = r.options.map(o => o[1].toLowerCase());
      const group = oddPool[varId].find(g => g.odd === r.odd &&
        r.options.every(o => o === g.odd || g.items.includes(o)));
      if (!group) { oddWhyOk = false; continue; }
      const hiddenItem = group.items.find(it => !r.options.includes(it));
      const hiddenRe = hiddenItem && new RegExp(
        "(^|[^a-záčďéěíňóřšťúůýž])" +
        hiddenItem[1].toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "([^a-záčďéěíňóřšťúůýž]|$)");
      /* Skryté jméno obsažené ve zobrazeném (Tenis / Stolní tenis)
         není zmínka obrázku mimo obrazovku. */
      if (hiddenItem && hiddenRe.test(r.why.cs.toLowerCase()) &&
          !shown.some(n => n.includes(hiddenItem[1].toLowerCase())))
        oddWhyOk = false;
      if (!shown.some(n => r.why.cs.toLowerCase().includes(n)))
        oddWhyOk = false;
    }
  }
  check("0.11.2 vysvětlení Ne­patří bez obrázku mimo obrazovku", oddWhyOk);


  /* ---------- 0.13.0: modularizace + GPT opravy ---------- */
  console.log("0.13.0 — modularizace, SW, obnova zálohy, PIN PBKDF2:");
  const nodeCrypto = require("crypto");
  const rootDir = path.join(__dirname, "..");
  function walkFiles(dir) {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
      e.isDirectory() ? walkFiles(path.join(dir, e.name))
                      : [path.join(dir, e.name)]);
  }
  const srcFiles = walkFiles(path.join(rootDir, "src"));
  const srcText = srcFiles.filter(f => /\.(js|css|html|json)$/.test(f));
  check("0.13.0 zdroj v malých modulech (práh 24 KiB na soubor)",
    srcText.length >= 130 &&
    srcText.every(f => fs.statSync(f).size <= 24 * 1024));
  const katalogFiles = fs.readdirSync(
    path.join(rootDir, "src", "js", "katalog"))
    .filter(f => f.endsWith(".js") && f !== "zaklad.js" &&
                 f !== "sestaveni.js");
  check("0.13.0 každá z 36 her má katalogový soubor i soubor hry",
    katalogFiles.length === 36 && katalogFiles.every(f =>
      fs.existsSync(path.join(rootDir, "src", "js", "games", f))));
  check("0.13.0 dist: obrázky jako soubory, offline jeden soubor z buildu",
    !HTML.includes("data:image/webp;base64,") &&
    fs.readdirSync(path.join(rootDir, "dist", "assets")).length ===
      fs.readdirSync(path.join(rootDir, "assets")).length &&
    fs.readdirSync(path.join(rootDir, "dist", "icons")).length === 4 &&
    fs.readFileSync(path.join(rootDir, "dist",
      "samovy-minihry-offline.html"), "utf8")
      .includes("data:image/webp;base64,"));
  /* Service worker: instalace nesmí selhat na jednom 404. */
  const swCode = fs.readFileSync(
    path.join(rootDir, "dist", "sw.js"), "utf8");
  const swHandlers = {};
  let swSkipped = false;
  const swSandbox = {
    console,
    URL,
    fetch: () => Promise.reject(new Error("offline")),
    caches: {
      open: () => Promise.resolve({
        add: url => url.includes("icon-512")
          ? Promise.reject(new Error("404"))
          : Promise.resolve(),
        put: () => Promise.resolve()
      }),
      keys: () => Promise.resolve([]),
      delete: () => Promise.resolve(true),
      match: () => Promise.resolve(undefined)
    },
    self: null
  };
  swSandbox.self = {
    addEventListener: (name, fn) => { swHandlers[name] = fn; },
    skipWaiting: () => { swSkipped = true; return Promise.resolve(); },
    clients: { claim: () => Promise.resolve() },
    location: { origin: "https://example.test" }
  };
  require("vm").runInNewContext(swCode, swSandbox);
  let swInstallOk = false;
  try {
    let waited = null;
    swHandlers.install({ waitUntil: p => { waited = p; } });
    await waited;
    swInstallOk = swSkipped;
  } catch (e) { swInstallOk = false; }
  check("0.13.0 SW install přežije jeden 404 v precache (odolný precache)",
    swInstallOk && !swCode.includes("addAll"));

  /* Obnova zálohy: fault injection selhání localStorage. */
  const backupKeys = ["samovy-minihry-lang", "samovy-minihry-vek",
    "samovy-minihry-nastaveni", "samovy-minihry-hry",
    "samovy-minihry-pokrok", "samovy-minihry-pokrok-variace",
    "samovy-minihry-posledni-variace", "samovy-minihry-kola",
    "samovy-minihry-vytvory", "samovy-minihry-family-id",
    "samovy-minihry-device-id", "samovy-minihry-pin"];
  async function faultCase(failKey, mode) {
    const win = loadApp("", { ...pinSeed,
      "samovy-minihry-lang": '"sk"',
      "samovy-minihry-vek": "2-4",
      "samovy-minihry-nastaveni": { sound: true, saveCreations: true },
      "samovy-minihry-pokrok": { tukni: 99 },
      "samovy-minihry-pokrok-variace":
        { tukni: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 7 } },
      "samovy-minihry-vytvory": [{ ...creationRec,
        id: "SYN-MINIHY-CREATION-pred-obnovou" }],
      "samovy-minihry-family-id": JSON.stringify(
        "SYN-MINIHY-FAMILY-99999999-8888-4777-8666-555555555555")
    });
    $(win, "parent-btn").click();
    await enterPin(win, "1234");
    await importFile(win, backupTextA);
    const before = {};
    backupKeys.forEach(k => { before[k] = win.localStorage.getItem(k); });
    const proto = win.Storage.prototype;
    const origSet = proto.setItem, origGet = proto.getItem;
    let thrown = false, getCount = 0;
    proto.setItem = function (k, v) {
      if (mode !== "readback" && k === failKey &&
          (mode === "always" || !thrown)) {
        thrown = true;
        const e = new Error(mode === "quota" ? "quota" : "zápis selhal");
        if (mode === "quota") e.name = "QuotaExceededError";
        throw e;
      }
      return origSet.call(this, k, v);
    };
    if (mode === "readback") {
      proto.getItem = function (k) {
        const v = origGet.call(this, k);
        if (k === failKey && ++getCount === 2) return '{"tukni":12345}';
        return v;
      };
    }
    $(win, "backup-import-yes").click();
    await sleep(30);
    proto.setItem = origSet; proto.getItem = origGet;
    const after = {};
    backupKeys.forEach(k => { after[k] = win.localStorage.getItem(k); });
    return { win, before, after,
             note: $(win, "parent-note").textContent };
  }
  for (const [label, key, mode] of [
      ["první klíč (lang)", "samovy-minihry-lang", "once"],
      ["prostřední klíč (pokrok-variace)",
       "samovy-minihry-pokrok-variace", "once"],
      ["poslední klíč (device-id)", "samovy-minihry-device-id", "once"],
      ["kvóta úložiště (vytvory)", "samovy-minihry-vytvory", "quota"],
      ["read-back nesedí (pokrok)", "samovy-minihry-pokrok", "readback"]]) {
    const r = await faultCase(key, mode);
    check("0.13.0 obnova zálohy selže bezpečně: " + label,
      backupKeys.every(k => r.after[k] === r.before[k]) &&
      r.note.includes("nepodarilo obnoviť") &&
      r.note.includes("Pôvodné dáta zostali bez zmeny") &&
      visible(r.win, "screen-parent") &&
      r.win.SAMOVY_MINIHY.getSettings().sound === true);
  }
  const rRollback = await faultCase(
    "samovy-minihry-pokrok-variace", "always");
  check("0.13.0 obnova zálohy: selhání i rollbacku se hlásí poctivě",
    rRollback.note.includes("nepodarilo vrátiť celé") &&
    rRollback.after["samovy-minihry-lang"] ===
      rRollback.before["samovy-minihry-lang"] &&
    rRollback.after["samovy-minihry-pokrok"] ===
      rRollback.before["samovy-minihry-pokrok"]);

  /* PIN: PBKDF2 záznam v2, migrace starého záznamu, fallback. */
  const legacySalt = "00112233445566778899aabbccddeeff";
  const legacyRec = { salt: legacySalt, hash: nodeCrypto
    .createHash("sha256").update(legacySalt + ":1234").digest("hex") };
  w = loadApp("", { "samovy-minihry-pin": legacyRec });
  const pinHook = w.SAMOVY_MINIHY.pin;
  check("0.13.0 PBKDF2 fallback sedí s referencí (vektor)",
    pinHook.pbkdf2Fallback("1234", legacySalt, 1000) ===
      nodeCrypto.pbkdf2Sync("1234", Buffer.from(legacySalt, "hex"),
        1000, 32, "sha256").toString("hex") &&
    pinHook.pbkdf2Iter === 100000 &&
    pinHook.recordValid(legacyRec) &&
    !pinHook.recordValid({ v: 2, algo: "pbkdf2-sha256", iter: 5,
                           salt: legacySalt, hash: legacyRec.hash }) &&
    !pinHook.recordValid({ v: 3, salt: legacySalt,
                           hash: legacyRec.hash }));
  $(w, "parent-btn").click();
  await enterPin(w, "9999");
  check("0.13.0 starý PIN záznam: špatný PIN záznam nemigruje",
    visible(w, "screen-pin") &&
    w.localStorage.getItem("samovy-minihry-pin") ===
      JSON.stringify(legacyRec));
  await enterPin(w, "1234");
  await sleep(30);
  const migrated = JSON.parse(w.localStorage.getItem("samovy-minihry-pin"));
  check("0.13.0 starý PIN záznam se po správném PINu migruje na PBKDF2 v2",
    visible(w, "screen-parent") && migrated.v === 2 &&
    migrated.algo === "pbkdf2-sha256" && migrated.iter === 100000 &&
    /^[0-9a-f]{32}$/.test(migrated.salt) &&
    migrated.salt !== legacySalt &&
    migrated.hash === nodeCrypto.pbkdf2Sync("1234",
      Buffer.from(migrated.salt, "hex"), 100000, 32, "sha256")
      .toString("hex"));
  w = loadApp("", { "samovy-minihry-pin": migrated });
  $(w, "parent-btn").click();
  await enterPin(w, "9999");
  const migratedWrong = visible(w, "screen-pin");
  await enterPin(w, "1234");
  check("0.13.0 migrovaný PIN: špatný odmítne, správný pustí dál",
    migratedWrong && visible(w, "screen-parent"));
  /* Bez crypto.subtle: záložní PBKDF2 cesta (migrace i ověření). */
  const noSubtle = win => {
    Object.defineProperty(win, "crypto", { configurable: true,
      value: { getRandomValues: a => {
        for (let i = 0; i < a.length; i++)
          a[i] = Math.floor(Math.random() * 256);
        return a;
      } } });
  };
  w = loadApp("", { "samovy-minihry-pin": legacyRec }, noSubtle);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  await sleep(30);
  const fallbackRec = JSON.parse(
    w.localStorage.getItem("samovy-minihry-pin"));
  const fallbackMigrated = visible(w, "screen-parent") &&
    fallbackRec.v === 2 && fallbackRec.hash === nodeCrypto.pbkdf2Sync(
      "1234", Buffer.from(fallbackRec.salt, "hex"), 100000, 32, "sha256")
      .toString("hex");
  w = loadApp("", { "samovy-minihry-pin": fallbackRec }, noSubtle);
  $(w, "parent-btn").click();
  await enterPin(w, "1234");
  check("0.13.0 PIN bez crypto.subtle: fallback migruje i ověří",
    fallbackMigrated && visible(w, "screen-parent"));


  /* 0.13.0 — obsahové položky jako obrázky ve stylu Sama. */
  console.log("0.13.0 — obrázky položek místo emoji:");
  const polFiles = fs.readdirSync(path.join(__dirname, "..", "assets"))
    .filter(f => f.startsWith("pol-") && f.endsWith(".webp"));
  check("0.15.0 každá položka má vlastní obrázek (336 + 47 vlastních + 75 siluet)",
    polFiles.length === 458);
  w = loadApp("?hra=tukni");
  await sleep(60);
  const polImgs = w.document.querySelectorAll("img.polozka-obrazek");
  check("0.13.0 hra vykresluje položky jako obrázky",
    polImgs.length > 0 &&
    [...polImgs].every(i => /assets\/pol-[0-9a-f-]+\.webp/.test(i.getAttribute("src"))));
  const offlineHtml = fs.readFileSync(path.join(__dirname, "..", "dist",
    "samovy-minihry-offline.html"), "utf8");
  check("0.13.0 offline soubor obsahuje obrázky položek (data URI)",
    offlineHtml.includes("POLOZKY_DATA") &&
    offlineHtml.includes("data:image/webp;base64,"));


  /* 0.14.0 — Control rámec, párování, opravené obrázky. */
  console.log("0.14.0 — Synthesis Control rámec a párování:");
  w = loadApp("", { "samovy-minihry-control-nahled":
    { schema: 1, games: { tukni: false, neexistuje: false },
      variations: { "SYN-MINIHY-GAME-PEXESO-ZVIRATA": false },
      ages: {}, consentSync: true, consentStats: "ano" } });
  const ctl = w.SAMOVY_MINIHY.control;
  check("0.14.0 Control: registrace projektu, server poctivě nepřipojený",
    ctl.project.catalogId === "SYN-MINIHY" &&
    ctl.project.serverConnected === false);
  check("0.14.0 Control: sanitizace zahodí neznámé a špatné typy",
    ctl.config().games.tukni === false &&
    !("neexistuje" in ctl.config().games) &&
    ctl.config().consentSync === true &&
    ctl.config().consentStats === false);
  check("0.14.0 Control: vypnutá hra není na Domů",
    ![...w.document.querySelectorAll(".game-card")]
      .some(b => b.getAttribute("aria-label").includes("Ťukni")));
  w = loadApp("?hra=tukni", { "samovy-minihry-control-nahled":
    { schema: 1, games: { tukni: false } } });
  await sleep(40);
  check("0.14.0 Control: vypnutá hra se nespustí ani adresou ?hra=",
    visible(w, "screen-home"));
  w = loadApp("?hra=pexeso&variace=ZVIRATA",
    { "samovy-minihry-control-nahled": { schema: 1,
      variations: { "SYN-MINIHY-GAME-PEXESO-ZVIRATA": false } } });
  await sleep(40);
  check("0.14.0 Control: vypnutá variace se nespustí adresou",
    visible(w, "screen-home"));
  w = loadApp("?hra=pexeso&vek=2-4",
    { "samovy-minihry-control-nahled":
      { schema: 1, ages: { "2-4": false } } });
  await sleep(40);
  check("0.14.0 Control: vypnutá věková kategorie hru nespustí",
    visible(w, "screen-home"));
  const code = ctl.makePairingCode(
    "SYN-MINIHY-FAMILY-123e4567-e89b-42d3-a456-426614174000", 1700000000000);
  check("0.14.0 párovací kód: formát a kontrolní znak",
    /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]$/.test(code) &&
    ctl.validPairingCode(code) &&
    ctl.validPairingCode(code.toLowerCase().replace(/-/g, "")) &&
    !ctl.validPairingCode(code.slice(0, -1) +
      (code.endsWith("A") ? "B" : "A")) &&
    !ctl.validPairingCode("1234") && !ctl.validPairingCode(null));
  const catalogJson = JSON.parse(fs.readFileSync(
    path.join(__dirname, "..", "catalog.json"), "utf8"));
  check("0.14.0 catalog.json nese registraci Controlu a přepínače",
    catalogJson.appVersion === "0.15.0" &&
    catalogJson.control.serverConnected === false &&
    catalogJson.control.switches.join() === "game,variation,ageCategory" &&
    catalogJson.control.pinSync === "never");

  console.log(`\n${checks - failures}/${checks} kontrol OK` +
    (failures ? `, ${failures} FAIL` : ""));
  process.exit(failures ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
