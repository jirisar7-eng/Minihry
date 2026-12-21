/* Samovy minihry 0.12.0 — testovací etapa A1 (proti dist/): integrita + kompletní katalog.
   Spuštění: node tests/etapa-katalog.js
   Metoda: jsdom, hry se ovládají ťukáním přes DOM (Domů -> karta hry ->
   karta variace -> odpovědi) jako dítě; generátory navíc přes testovací
   háčky window.SAMOVY_MINIHY (phase3..phase8, generateMaze/solveMaze),
   protože jejich jednoznačnost z DOM samotného ověřit nejde.
   Věk výchozí 4–6, časovače běží hned (jako v tests/run-tests.js).
   Výstup: PASS/FAIL po kontrolách A1-…, souhrn a seznam chyb.
   Návratový kód 1 při libovolném FAIL. */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { JSDOM, VirtualConsole } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
const EXPECTED_VERSION = "0.19.8";
const QUICK = process.env.ETAPA_QUICK === "1"; /* jen pro vývoj skriptu */

const results = [];
function check(id, name, cond, detail) {
  results.push({ id, name, status: cond ? "PASS" : "FAIL", detail: detail || "" });
  console.log((cond ? "PASS " : "FAIL ") + id + " " + name +
    (detail ? " — " + detail : ""));
  return !!cond;
}
function note(text) { console.log("     " + text); }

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
        window.localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
    }
  });
  return dom.window;
}
const $ = (w, id) => w.document.getElementById(id);
const $$ = (w, sel) => [...w.document.querySelectorAll(sel)];
const visible = (w, id) => !$(w, id).classList.contains("hidden");
const done = w => visible(w, "screen-done");
const store = (w, key) => {
  try { return JSON.parse(w.localStorage.getItem(key) || "null"); }
  catch (e) { return null; }
};

/* Ťukání s evidencí špatných odpovědí (zpětná vazba aplikace). */
let stats = { clicks: 0, wrong: 0 };
const WRONG_TEXTS = ["Zkus to znovu.", "Skús to znova.",
  "Tahle barva sem nepatří. Zkus jinou.", "Táto farba sem nepatrí. Skús inú.",
  "Zkus druhý obrázek.", "Skús druhý obrázok."];
function click(w, el) {
  if (!el) return false;
  stats.clicks++;
  el.click();
  const fb = ($(w, "feedback") || {}).textContent || "";
  if (WRONG_TEXTS.includes(fb) || /^To není |^To nie je /.test(fb)) stats.wrong++;
  return true;
}

/* ---------- řešitelé her (ťukání přes DOM) ---------- */
function solveChoices(w) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const choices = $$(w, "#game-body .choice");
    const fresh = choices.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); click(w, fresh[0]);
  }
  return done(w);
}
function solvePexeso(w) {
  const byFace = {};
  $$(w, ".mem-card").forEach(c =>
    (byFace[c.dataset.face] = byFace[c.dataset.face] || []).push(c));
  Object.values(byFace).forEach(pair => pair.forEach(c => click(w, c)));
  return done(w);
}
function solveTrideni(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const item = w.document.querySelector(".sort-item");
    if (!item) break;
    click(w, item);
    const baskets = $$(w, ".basket").filter(b => !tried.has(b));
    if (!baskets.length) { tried.clear(); continue; }
    tried.add(baskets[0]); click(w, baskets[0]);
    if (w.document.querySelector(".sort-item") !== item) tried.clear();
  }
  return done(w);
}
function solvePuzzle(w) {
  const grid = w.document.querySelector(".puzzle");
  if (!grid) return false;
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
        click(w, tiles()[pos]); click(w, tiles()[other]);
        moved = true; break;
      }
    }
    if (!moved) break;
  }
  return done(w);
}
function solveFinishTool(w) {
  const btn = w.document.querySelector(".tool-btn.finish");
  if (btn) click(w, btn);
  return done(w);
}
function solveOmalovanky(w) {
  const swatch = w.document.querySelector(".swatch");
  if (swatch) click(w, swatch);
  return solveFinishTool(w);
}
function solveBludiste(w) {
  const grid = w.document.querySelector(".maze");
  if (!grid) return false;
  const pathCells = (grid.dataset.solution || "").split(";").filter(Boolean)
    .map(s => s.split(",").map(Number));
  pathCells.slice(1).forEach(([x, y]) => {
    click(w, w.document.querySelector(`.maze-cell[data-x="${x}"][data-y="${y}"]`));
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
      if (a[i] && item.textContent !== a[i].textContent &&
          !item.classList.contains("found")) { click(w, item); clicked = true; }
    });
    if (!clicked) break;
  }
  return done(w);
}
function solvePribeh(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const cards = $$(w, ".story-card:not(.placed)");
    if (!cards.length) break;
    cards.forEach(c => { if (!c.classList.contains("placed")) click(w, c); });
  }
  return done(w);
}
function solveSchoval(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const items = $$(w, ".hide-scene .diff-item");
    const fresh = items.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); click(w, fresh[0]);
  }
  return done(w);
}
function solveWorld(w) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); tried.clear(); continue; }
    const choices = $$(w, "#game-body .choice");
    const fresh = choices.filter(c => !tried.has(c));
    if (!fresh.length) { tried.clear(); continue; }
    tried.add(fresh[0]); click(w, fresh[0]);
  }
  return done(w);
}
function solveXylofon(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const nextStone = w.document.querySelector(".xylo-stone.next");
    if (nextStone) { click(w, nextStone); continue; }
    const btn = w.document.querySelector(".tool-btn.finish");
    if (btn) click(w, btn); else break;
  }
  return done(w);
}
function solveRytmus(w) {
  for (let guard = 0; guard < 80 && !done(w); guard++) {
    const dots = $$(w, ".rhythm-dot:not(.filled)");
    if (!dots.length) continue;
    const pad = w.document.querySelector(
      `.rhythm-pad[data-pad="${dots[0].dataset.pad}"]`);
    if (!pad) break;
    click(w, pad);
  }
  return done(w);
}
function solveTiles(w, selector) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); tried.clear(); continue; }
    const tiles = $$(w, selector + ":not([disabled])").filter(t => !tried.has(t));
    if (!tiles.length) { tried.clear(); continue; }
    tried.add(tiles[0]); click(w, tiles[0]);
  }
  return done(w);
}
function solveMujden(w) {
  const tried = new Set();
  for (let guard = 0; guard < 300 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); tried.clear(); continue; }
    const cards = $$(w, ".story-card:not(.placed)");
    if (cards.length) {
      cards.forEach(c => { if (!c.classList.contains("placed")) click(w, c); });
      continue;
    }
    const choices = $$(w, "#game-body .choice").filter(c => !tried.has(c));
    if (!choices.length) { tried.clear(); continue; }
    tried.add(choices[0]); click(w, choices[0]);
  }
  return done(w);
}
function solveTecky(w) {
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); continue; }
    const dots = $$(w, ".dot-btn:not(.done)")
      .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
    if (!dots.length) break;
    dots.forEach(d => click(w, d));
  }
  return done(w);
}
function solveBubliny(w) {
  const tried = new Set();
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const bubbles = $$(w, ".bubble").filter(b => !tried.has(b));
    if (!bubbles.length) { tried.clear(); continue; }
    tried.add(bubbles[0]); click(w, bubbles[0]);
  }
  return done(w);
}
function solveObchudek(w) {
  for (let guard = 0; guard < 200 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); continue; }
    const item = w.document.querySelector(".shop-item");
    const sumEl = w.document.querySelector(".shop-sum");
    if (!item || !sumEl) break;
    const remaining = Number(item.dataset.price) - Number(sumEl.dataset.sum);
    if (remaining === 0) { click(w, w.document.querySelector(".shop-pay")); continue; }
    const coins = $$(w, ".coin-row .coin")
      .map(b => ({ b, v: Number(b.dataset.coin) }))
      .filter(c => c.v <= remaining)
      .sort((a, b) => b.v - a.v);
    if (!coins.length) break;
    click(w, coins[0].b);
  }
  return done(w);
}
function solveTvarovy(w) {
  for (let guard = 0; guard < 80 && !done(w); guard++) {
    const nextBtn = w.document.querySelector(".world-next");
    if (nextBtn) { click(w, nextBtn); continue; }
    const pieces = $$(w, ".shape-piece:not([disabled])");
    if (!pieces.length) break;
    pieces.forEach(p => { if (!p.disabled) click(w, p); });
  }
  return done(w);
}

function solveBalikMaze(w) {
  const N = 6;
  for (let guard = 0; guard < 60 && !done(w); guard++) {
    const cells = $$(w, ".balik-cell");
    const pos = cells.findIndex(c =>
      (c.getAttribute("aria-label") || "").includes("Sam"));
    const goal = N * N - 1;
    const prev = { [pos]: -1 }, queue = [pos];
    while (queue.length) {
      const cur = queue.shift();
      if (cur === goal) break;
      const r = Math.floor(cur / N), c = cur % N;
      [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(([rr, cc]) => {
        if (rr < 0 || cc < 0 || rr >= N || cc >= N) return;
        const k = rr * N + cc;
        if (!(k in prev) &&
            !cells[k].classList.contains("balik-wall")) {
          prev[k] = cur; queue.push(k);
        }
      });
    }
    if (!(goal in prev)) return false;
    let step = goal;
    while (prev[step] !== pos) step = prev[step];
    cells[step].click();
  }
  return done(w);
}
function solveBalik(w, gid, vid) {
  const engine = w.SAMOVY_MINIHY.balik.engine(gid, vid);
  if (engine === "memory") {
    const byFace = {};
    $$(w, ".balik-card").forEach(c => {
      (byFace[c.dataset.face] = byFace[c.dataset.face] || []).push(c);
    });
    Object.values(byFace).forEach(pair => {
      click(w, pair[0]); click(w, pair[1]);
    });
    return done(w);
  }
  if (engine === "simon") {
    const pads = $$(w, ".balik-pad");
    w.SAMOVY_MINIHY.balik.simonSeq().forEach(i => click(w, pads[i]));
    return done(w);
  }
  if (engine === "maze") {
    return solveBalikMaze(w);
  }
  if (engine === "draw") {
    const btn = $$(w, ".balik-tool").find(b =>
      b.textContent === "Hotovo");
    if (btn) click(w, btn);
    return done(w);
  }
  return solveChoices(w);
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
  hodiny: solveWorld, slova: w => solveTiles(w, ".word-tile"),
  mujden: solveMujden, kamtopatri: solveWorld,
  tecky: solveTecky, bubliny: solveBubliny,
  obchudek: solveObchudek, sifry: w => solveTiles(w, ".cipher-tile"),
  tvarovy: solveTvarovy, codela: solveWorld,
  opak: solveWorld, velkymaly: solveWorld,
  pocitani: solveChoices, pravda: solveChoices,
  poradi: w => solveBalik(w, "poradi", "BALIK-ZVIRATA")
};
/* Hry bez pojmu „špatná odpověď“ (tvoření / volná hra / prohazování). */
const NO_WRONG = new Set(["omalovanky", "kresleni", "nalepky", "xylofon", "puzzle", "tvarovy"]);

/* Start přes DOM: Domů -> karta hry -> karta variace. */
function startVariation(w, gameId, varId) {
  const card = w.document.querySelector(
    `.game-card[data-catalog="SYN-MINIHY-GAME-${gameId.toUpperCase()}"]`);
  if (!card) return { ok: false, why: "chybí karta hry na Domů" };
  click(w, card);
  const varCard = w.document.querySelector(
    `.var-card[data-variation="SYN-MINIHY-GAME-${gameId.toUpperCase()}-${varId}"]`);
  if (!varCard) return { ok: false, why: "chybí karta variace" };
  const pickerLabel = varCard.getAttribute("aria-label");
  click(w, varCard);
  return { ok: visible(w, "screen-game"), pickerLabel };
}
function goHome(w) {
  if (visible(w, "screen-done")) click(w, $(w, "home-btn"));
  else if (visible(w, "screen-game")) click(w, $(w, "exit-btn"));
  return visible(w, "screen-home");
}
/* Signatura zadání: text + tělo hry (data URI nahrazené hashem). */
function signature(w) {
  const body = $(w, "game-body").innerHTML.replace(
    /data:[^"')\s]+/g, m => "data#" +
      crypto.createHash("sha1").update(m).digest("hex").slice(0, 12));
  return $(w, "task-text").textContent + "|" + body;
}

/* ================= A1-01..06 integrita ================= */
console.log("== Integrita ==");
const w0 = loadApp("");
const hook = w0.SAMOVY_MINIHY;
const catalog = hook.catalog;

(function versionEverywhere() {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const catFile = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
  const sw = fs.readFileSync(path.join(ROOT, "dist", "sw.js"), "utf8");
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const places = {
    "hook.version": hook.version,
    "title": (HTML.match(/<title>[^<]*?(\d+\.\d+\.\d+)/) || [])[1],
    "var VERSION": (HTML.match(/var VERSION="([^"]+)"/) || [])[1],
    "patička Domů": ($(w0, "foot-version").textContent.match(/\d+\.\d+\.\d+/) || [])[0],
    "package.json": pkg.version,
    "catalog.json appVersion": catFile.appVersion,
    "sw.js CACHE_VERSION": (sw.match(/CACHE_VERSION = "samovy-minihry-([^"]+)"/) || [])[1],
    "README nadpis": (readme.split("\n")[0].match(/\d+\.\d+\.\d+/) || [])[0]
  };
  const bad = Object.entries(places).filter(([, v]) => v !== EXPECTED_VERSION);
  check("A1-01", "verze " + EXPECTED_VERSION + " všude (" +
    Object.keys(places).length + " míst)", bad.length === 0,
    bad.length ? "nesedí: " + JSON.stringify(bad) :
      Object.entries(places).map(([k, v]) => k + "=" + v).join(", "));
})();

(function catalogCounts() {
  const varTotal = catalog.reduce((n, g) => n + g.variations.length, 0);
  const each10 = catalog.every(g =>
    [10, 12, 22, 32].includes(g.variations.length)) &&
    catalog.filter(g => g.variations.length === 12).length === 25;
  const fieldsOk = catalog.every(g =>
    g.mechanic && typeof g.minAge === "number" && g.minAge < g.maxAge &&
    g.name.cs && g.name.sk && g.desc.cs && g.desc.sk && g.age.cs && g.age.sk &&
    g.variations.every(v => v.id && v.name.cs && v.name.sk &&
      Array.isArray(v.difficultyProfiles) && v.difficultyProfiles.length === 3));
  check("A1-02", "39 kategorií / 582 variací spočítané z dat, pole vyplněná",
    catalog.length === 39 && varTotal === 582 && each10 && fieldsOk,
    "kategorií=" + catalog.length + " variací=" + varTotal +
    " každá10=" + each10 + " pole=" + fieldsOk +
    " mechanik=" + new Set(catalog.map(g => g.mechanic)).size);
})();

(function uniqueIds() {
  const gameIds = catalog.map(g => g.id);
  const catIds = [];
  let varDupInGame = 0;
  catalog.forEach(g => {
    catIds.push(g.catalogId);
    const seen = new Set();
    g.variations.forEach(v => {
      catIds.push(v.catalogId);
      if (seen.has(v.id)) varDupInGame++;
      seen.add(v.id);
    });
  });
  const formatOk = catIds.every(id => /^SYN-MINIHY-GAME-[A-Z0-9-]+$/.test(id));
  const derivedOk = catalog.every(g =>
    g.catalogId === hook.gameCatalogId(g.id) &&
    g.variations.every(v => v.catalogId === hook.variationCatalogId(g.id, v.id)));
  check("A1-03", "jedinečnost ID her, variací v kategorii a katalogových ID (621)",
    new Set(gameIds).size === 39 && varDupInGame === 0 &&
    new Set(catIds).size === 621 && formatOk && derivedOk,
    "her=" + new Set(gameIds).size + "/39 katalogových=" +
    new Set(catIds).size + "/621 duplicit variací v kategorii=" + varDupInGame);
})();

(function catalogJsonMatches() {
  const f = JSON.parse(fs.readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
  const diffs = [];
  const topKeys = ["schema", "project", "projectCatalogId", "appVersion",
    "generatedFrom", "note", "control", "categoryCount", "variationCount", "categories"];
  if (JSON.stringify(Object.keys(f).sort()) !== JSON.stringify(topKeys.slice().sort()))
    diffs.push("klíče nejvyšší úrovně: " + Object.keys(f).join(","));
  if (f.schema !== "synthesis-minihy-catalog/1") diffs.push("schema=" + f.schema);
  if (f.project !== "samovy-minihry") diffs.push("project=" + f.project);
  if (f.projectCatalogId !== "SYN-MINIHY") diffs.push("projectCatalogId");
  if (f.appVersion !== hook.version) diffs.push("appVersion");
  if (f.categoryCount !== catalog.length) diffs.push("categoryCount");
  const varTotal = catalog.reduce((n, g) => n + g.variations.length, 0);
  if (f.variationCount !== varTotal) diffs.push("variationCount");
  if (!Array.isArray(f.categories) || f.categories.length !== catalog.length)
    diffs.push("categories.length");
  else f.categories.forEach((c, i) => {
    const g = catalog[i];
    const pairs = [["id", c.id, g.id], ["catalogId", c.catalogId, g.catalogId],
      ["mechanic", c.mechanic, g.mechanic], ["minAge", c.minAge, g.minAge],
      ["maxAge", c.maxAge, g.maxAge], ["name.cs", c.name && c.name.cs, g.name.cs],
      ["name.sk", c.name && c.name.sk, g.name.sk],
      ["description.cs", c.description && c.description.cs, g.desc.cs],
      ["description.sk", c.description && c.description.sk, g.desc.sk],
      ["ageLabel.cs", c.ageLabel && c.ageLabel.cs, g.age.cs],
      ["ageLabel.sk", c.ageLabel && c.ageLabel.sk, g.age.sk]];
    pairs.forEach(([k, a, b]) => { if (a !== b) diffs.push(g.id + "." + k); });
    if (!Array.isArray(c.variations) || c.variations.length !== g.variations.length)
      diffs.push(g.id + ".variations.length");
    else c.variations.forEach((v, j) => {
      const av = g.variations[j];
      if (v.id !== av.id || v.catalogId !== av.catalogId ||
          !v.name || v.name.cs !== av.name.cs || v.name.sk !== av.name.sk ||
          v.isNew !== !!av.isNew)
        diffs.push(g.id + "/" + av.id);
    });
  });
  check("A1-04", "catalog.json shodný s aplikací pole po poli (39 kategorií, 582 variací)",
    diffs.length === 0,
    diffs.length ? "rozdíly: " + diffs.slice(0, 10).join("; ") : "0 rozdílů");
})();

(function duplicateFunctions() {
  /* Jen funkce na nejvyšší úrovni (sloupec 0 ve zdroji); vnořené
     pomocné funkce next/render uvnitř her mají vlastní rozsah
     a nejsou duplicita. Čte se zdroj src/, protože dist je od
     0.16.30 minifikovaný (odsazení pryč). */
  const poradi = JSON.parse(fs.readFileSync(
    path.join(ROOT, "src", "poradi.json"), "utf8"));
  const SRC_JS = poradi.js.map(rel => fs.readFileSync(
    path.join(ROOT, "src", rel), "utf8")).join("\n");
  const names = [...SRC_JS.matchAll(/^function\s+([A-Za-z_$][\w$]*)\s*\(/gm)]
    .map(m => m[1]);
  const nested = [...SRC_JS.matchAll(/^\s+function\s+([A-Za-z_$][\w$]*)\s*\(/gm)]
    .map(m => m[1]);
  const counts = {};
  names.forEach(n => counts[n] = (counts[n] || 0) + 1);
  const dups = Object.entries(counts).filter(([, n]) => n > 1);
  const gameFns = catalog.map(g =>
    "game" + g.id.charAt(0).toUpperCase() + g.id.slice(1));
  /* gameWorld/gameSoundChoice jsou sdílené motory, ne kategorie. */
  const missing = gameFns.filter(fn => counts[fn] !== 1 &&
    !["gamePocasi", "gameZviratka", "gamePocitani", "gamePoradi", "gamePravda"].includes(fn));
  const dispatch = HTML.match(/\(\{tukni:gameTukni[\s\S]*?\}\)\[id\]\(\)/);
  const dispatchCount = dispatch ?
    (dispatch[0].match(/[a-z]+:game[A-Z][A-Za-z]+/g) || []).length : 0;
  check("A1-05", "žádné duplicitní definice funkcí, funkce her právě jednou, dispatch 36",
    dups.length === 0 && missing.length === 0 && dispatchCount === 36,
    "definic nejvyšší úrovně=" + names.length + " vnořených=" + nested.length +
    " duplicit=" +
    (dups.length ? JSON.stringify(dups) : "0") +
    " chybějících funkcí her=" + (missing.join(",") || "0") +
    " dispatch=" + dispatchCount);
})();

(function orphanRefs() {
  const problems = [];
  /* data URI: platný base64 a známý typ */
  const dataUris = [...HTML.matchAll(/data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g)];
  let badData = 0;
  dataUris.forEach(m => {
    try {
      const buf = Buffer.from(m[2], "base64");
      if (!buf.length || buf.toString("base64").replace(/=+$/, "") !==
          m[2].replace(/=+$/, "")) badData++;
    } catch (e) { badData++; }
  });
  if (badData) problems.push("neplatných data URI: " + badData);
  const dataTypes = [...new Set(dataUris.map(m => m[1]))];
  /* obrázky karet na Domů: 39, navzájem odlišné, soubory v assets/ */
  const cardImgs = $$(w0, ".game-card img").map(i => i.getAttribute("src") || "");
  if (cardImgs.length !== 39) problems.push("karet s obrázkem: " + cardImgs.length);
  if (new Set(cardImgs).size !== cardImgs.length)
    problems.push("duplicitní obrázky karet: " +
      (cardImgs.length - new Set(cardImgs).size));
  if (!cardImgs.every(s => s.startsWith("assets/") &&
        fs.existsSync(path.join(ROOT, "dist", s))))
    problems.push("karta bez obrázku jako souboru v dist/assets");
  /* odkazy v hlavičce existují */
  const hrefs = [...HTML.matchAll(/<link[^>]+href="([^"]+)"/g)].map(m => m[1]);
  hrefs.forEach(h => {
    if (!fs.existsSync(path.join(ROOT, "dist", h))) problems.push("chybí soubor odkazu " + h);
  });
  /* manifest + ikony */
  const manifest = JSON.parse(fs.readFileSync(
    path.join(ROOT, "dist", "manifest.webmanifest"), "utf8"));
  manifest.icons.forEach(icon => {
    const file = path.join(ROOT, "dist", icon.src);
    if (!fs.existsSync(file)) { problems.push("chybí ikona " + icon.src); return; }
    const buf = fs.readFileSync(file);
    const isPng = buf.slice(1, 4).toString("latin1") === "PNG";
    const size = buf.readUInt32BE(16);
    if (!isPng || icon.sizes !== size + "x" + size ||
        buf.readUInt32BE(20) !== size)
      problems.push("ikona " + icon.src + " nesedí velikost/typ");
  });
  if (!fs.existsSync(path.join(ROOT, "dist", "icons/apple-touch-icon.png")))
    problems.push("chybí apple-touch-icon.png");
  /* sw.js precache vs soubory */
  const sw = fs.readFileSync(path.join(ROOT, "dist", "sw.js"), "utf8");
  const shell = [...sw.matchAll(/"\.\/([^"]*)"/g)].map(m => m[1]);
  shell.forEach(p => {
    const file = p === "" ? path.join(ROOT, "dist") : path.join(ROOT, "dist", p);
    if (!fs.existsSync(file)) problems.push("sw precache chybí: ./" + p);
  });
  /* externí URL jen odkaz pro rodiče (+ xmlns SVG) */
  const ext = (HTML.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "")
    .match(/https?:\/\/[^\s"']+/g) || []);
  /* 0.19.7: navíc pevná adresa serveru účtu rodiče a synchronizace,
     localhost a Synthesis Updater metadata na vlastním serveru
     v rodičích bez PINu; žádná jiná externí URL. */
  const allowedExt = ext.filter(u =>
    u.startsWith("https://zachranar.tatovacesta.cz/") ||
    u === "https://zachranar.tatovacesta.cz" ||
    u.startsWith("https://soubory.tatovacesta.cz/samovy-minihry/") ||
    u === "https://…" || u.startsWith("http://localhost"));
  if (allowedExt.length !== ext.length || ext.length > 7)
    problems.push("externí URL: " + ext.join(", "));
  /* assets/: zdrojové obrázky; dist/index.html je odkazuje jménem.
     Evidujeme, kolik jich není odkazováno z dist/index.html/README. */
  const assetFiles = fs.readdirSync(path.join(ROOT, "assets"));
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const unrefAssets = assetFiles.filter(f =>
    !HTML.includes(f) && !readme.includes(f));
  check("A1-06", "osiřelé odkazy: karty, manifest/ikony, sw precache, externí URL",
    problems.length === 0,
    "data URI=" + dataUris.length + " typů=" + dataTypes.join("+") +
    " karet=" + cardImgs.length + " odlišných=" + new Set(cardImgs).size +
    " precache=" + shell.length + " souborů" +
    (problems.length ? " PROBLÉMY: " + problems.join("; ") : "") +
    " | assets=" + assetFiles.length + ", jménem neodkazovaných=" +
    unrefAssets.length + (unrefAssets.length ? " (" + unrefAssets.join(", ") + ")" : ""));
})();

/* ================= A1-07..11 migrace a reload ================= */
console.log("== Migrace a reload ==");
function homeCards(w) {
  /* 0.16.2: oblíbené/nedávné karty jsou duplicity — počítat hry. */
  return new Set($$(w, ".game-card").map(c => c.dataset.catalog)).size;
}
function hasCard(w, gameId) {
  return !!w.document.querySelector(
    `[data-catalog="SYN-MINIHY-GAME-${gameId.toUpperCase()}"]`);
}

(function migration02() {
  /* Tvar 0.2: 6 her, jen hry/pokrok/lang (podle tests/run-tests.js). */
  const w = loadApp("", {
    "samovy-minihry-hry": { tukni: true, pexeso: false, trideni: true,
      puzzle: true, pocitej: true, pismena: true },
    "samovy-minihry-pokrok": { tukni: 3 },
    "samovy-minihry-lang": '"cs"'
  });
  const s = w.SAMOVY_MINIHY.getSettings();
  check("A1-07", "migrace z 0.2: vypnuté Pexeso drží, nové hry zapnuté, pokrok a výchozí nastavení",
    homeCards(w) === 38 && !hasCard(w, "pexeso") && hasCard(w, "sifry") &&
    store(w, "samovy-minihry-pokrok").tukni === 3 &&
    s.sound === true && s.calm === true && s.saveCreations === false,
    "karet=" + homeCards(w) + " pokrok.tukni=" +
    store(w, "samovy-minihry-pokrok").tukni);
})();

(function migration031() {
  /* Tvar 0.3.1: 10 her, jazyk SK, bez nastavení/pokroku variací. */
  const games = {};
  catalog.slice(0, 10).forEach(g => games[g.id] = true);
  games.pexeso = false;
  const w = loadApp("", {
    "samovy-minihry-hry": games,
    "samovy-minihry-pokrok": { tukni: 7, bludiste: 2 },
    "samovy-minihry-lang": '"sk"',
    "samovy-minihry-vek": '"2-4"'
  });
  const s = w.SAMOVY_MINIHY.getSettings();
  const skHome = $(w, "screen-home").textContent.includes("Samove minihry");
  const started = startVariation(w, "tukni", "ZVIRATA");
  const finished = started.ok && SOLVERS.tukni(w);
  check("A1-08", "migrace z 0.3.1: SK, věk, vypnutá hra, pokrok; hra dohraná a pokrok přičten",
    homeCards(w) === 38 && skHome && s.sound === true && s.calm === true &&
    finished && store(w, "samovy-minihry-pokrok").tukni === 8 &&
    store(w, "samovy-minihry-pokrok").bludiste === 2,
    "karet=" + homeCards(w) + " SK=" + skHome + " dohráno=" + finished +
    " pokrok.tukni=" + store(w, "samovy-minihry-pokrok").tukni);
})();

(function migration08() {
  /* Tvar 0.8: 28 kategorií. Pokrok variací je v existujících testech
     zapsaný ploše {katalogové ID: počet}; aplikace dnes píše vnořeně
     {hra: {katalogové ID: počet}}. Ověřujeme obojí a evidujeme chování. */
  const games = {};
  catalog.slice(0, 28).forEach(g => games[g.id] = true);
  games.slysim = false;
  const seed = {
    "samovy-minihry-hry": games,
    "samovy-minihry-pokrok": { tukni: 5, vzory: 2 },
    "samovy-minihry-pokrok-variace": { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 },
    "samovy-minihry-posledni-variace":
      { tukni: "SYN-MINIHY-GAME-TUKNI-ZVIRATA" },
    "samovy-minihry-nastaveni": { sound: false, calm: true },
    "samovy-minihry-lang": '"cs"',
    "samovy-minihry-vek": '"4-6"'
  };
  const w = loadApp("", seed);
  const before = store(w, "samovy-minihry-pokrok-variace");
  const started = startVariation(w, "tukni", "OBLECENI");
  const finished = started.ok && SOLVERS.tukni(w);
  const after = store(w, "samovy-minihry-pokrok-variace");
  const flatKept = after["SYN-MINIHY-GAME-TUKNI-ZVIRATA"] === 3;
  const nestedWritten = !!(after.tukni &&
    after.tukni["SYN-MINIHY-GAME-TUKNI-OBLECENI"] === 1);
  check("A1-09", "migrace z 0.8: 28 her, vypnutá drží, nastavení/pokrok drží, nová variace hratelná",
    homeCards(w) === 38 && !hasCard(w, "slysim") && hasCard(w, "tvarovy") &&
    w.SAMOVY_MINIHY.getSettings().sound === false && finished &&
    store(w, "samovy-minihry-pokrok").tukni === 6 && nestedWritten,
    "karet=" + homeCards(w) + " dohráno=" + finished +
    " pokrokVariace před=" + JSON.stringify(before) +
    " po=" + JSON.stringify(after) +
    " plochý klíč zachován=" + flatKept +
    " (aplikace ho nečte, jen nemaže)");
  const wOff = loadApp("?hra=slysim&variace=DOMA", seed);
  check("A1-09b", "migrace z 0.8: vypnutá hra nespustitelná adresou ani v nové variaci",
    visible(wOff, "screen-home") && !visible(wOff, "screen-game"),
    "Domů=" + visible(wOff, "screen-home"));
})();

(function migration010() {
  /* Tvar 0.10: 32 kategorií, plné nastavení, kola, výtvory, ID. */
  const games = {};
  catalog.slice(0, 32).forEach(g => games[g.id] = true);
  games.slysim = false;
  const seed = {
    "samovy-minihry-hry": games,
    "samovy-minihry-pokrok": { tukni: 7, sifry: 4 },
    "samovy-minihry-pokrok-variace":
      { tukni: { "SYN-MINIHY-GAME-TUKNI-ZVIRATA": 3 } },
    "samovy-minihry-posledni-variace":
      { sifry: "SYN-MINIHY-GAME-SIFRY-ZVIRATA-OBRAZKY" },
    "samovy-minihry-nastaveni": { sound: false, autoRead: false, calm: true,
      bigText: true, reduceMotion: false, fewerObjects: false,
      adapt: true, saveCreations: true },
    "samovy-minihry-kola":
      { tukni: { correct: 9, wrong: 1, hints: 2, sessions: 3, level: 0,
                 last: [true, false] } },
    "samovy-minihry-lang": '"sk"',
    "samovy-minihry-vek": '"6-9"',
    "samovy-minihry-family-id":
      JSON.stringify("SYN-MINIHY-FAMILY-11111111-2222-4333-8444-555555555555"),
    "samovy-minihry-device-id":
      JSON.stringify("SYN-MINIHY-DEVICE-aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee"),
    "samovy-minihry-vytvory": [
      { id: "SYN-MINIHY-CREATION-test-1", game: "kresleni", variation: null,
        at: 1700000300000,
        data: { bg: "#FFFFFF", strokes: [
          { color: "#E4572E", width: 18, points: [[0.1, 0.2], [0.5, 0.6]] } ] } }
    ]
  };
  const w = loadApp("", seed);
  const s = w.SAMOVY_MINIHY.getSettings();
  const newGamesOn = ["tvarovy", "codela", "opak", "velkymaly"]
    .every(id => hasCard(w, id));
  const started = startVariation(w, "opak", "DEN-NOC");
  const finished = started.ok && SOLVERS.opak(w);
  check("A1-10", "migrace z 0.10: 32 her, nové 4 zapnuté, nastavení/kola/výtvory/ID drží, nová hra dohraná SK",
    homeCards(w) === 38 && newGamesOn && !hasCard(w, "slysim") &&
    s.bigText === true && s.saveCreations === true && s.sound === false &&
    store(w, "samovy-minihry-kola").tukni.correct === 9 &&
    store(w, "samovy-minihry-vytvory").length === 1 &&
    store(w, "samovy-minihry-family-id").startsWith("SYN-MINIHY-FAMILY-") &&
    finished && store(w, "samovy-minihry-pokrok").opak === 1 &&
    store(w, "samovy-minihry-pokrok").tukni === 7,
    "karet=" + homeCards(w) + " nové zapnuté=" + newGamesOn +
    " dohráno opak SK=" + finished);
})();

(function reloadConsistency() {
  const seed = {
    "samovy-minihry-hry": { pexeso: false },
    "samovy-minihry-pokrok": { tukni: 5 },
    "samovy-minihry-nastaveni": { sound: false, calm: true, bigText: true,
      fewerObjects: true, adapt: true, saveCreations: false },
    "samovy-minihry-lang": '"sk"',
    "samovy-minihry-vek": '"6-9"'
  };
  const w1 = loadApp("", seed);
  const started = startVariation(w1, "pocitej", "OVOCE");
  const finished = started.ok && SOLVERS.pocitej(w1);
  const snapshot = {};
  for (let i = 0; i < w1.localStorage.length; i++) {
    const k = w1.localStorage.key(i);
    snapshot[k] = w1.localStorage.getItem(k);
  }
  const w2 = loadApp("", snapshot);
  const s2 = w2.SAMOVY_MINIHY.getSettings();
  const same = ["samovy-minihry-pokrok", "samovy-minihry-pokrok-variace",
    "samovy-minihry-posledni-variace", "samovy-minihry-kola"]
    .every(k => w2.localStorage.getItem(k) === snapshot[k]);
  check("A1-11", "reload: nastavení, jazyk, věk, vypnutá hra, pokrok i kola konzistentní",
    finished && homeCards(w2) === 38 && !hasCard(w2, "pexeso") &&
    $(w2, "screen-home").textContent.includes("Samove minihry") &&
    s2.sound === false && s2.bigText === true && s2.fewerObjects === true &&
    store(w2, "samovy-minihry-pokrok").pocitej === 1 &&
    store(w2, "samovy-minihry-pokrok").tukni === 5 && same,
    "klíčů v snapshotu=" + Object.keys(snapshot).length +
    " shoda uložených dat po reloadu=" + same);
  /* Rozbité JSON a neznámé hodnoty nesmí shodit aplikaci. */
  const w3 = loadApp("", {
    "samovy-minihry-hry": "{poškozené",
    "samovy-minihry-pokrok": "[1,2",
    "samovy-minihry-lang": '"de"',
    "samovy-minihry-vek": '"99"'
  });
  let playable = false;
  try {
    const st = startVariation(w3, "tukni", "ZVIRATA");
    playable = st.ok && SOLVERS.tukni(w3);
  } catch (e) { playable = false; }
  check("A1-11b", "rozbité JSON / neznámý jazyk a věk: aplikace naběhne, 39 karet, hra dohraná",
    homeCards(w3) === 39 && playable,
    "karet=" + homeCards(w3) + " dohráno=" + playable);
  /* Platné JSON špatného typu (číslo/text/null místo objektu). */
  const typeCases = [
    ["samovy-minihry-hry", "42"], ["samovy-minihry-pokrok", "42"],
    ["samovy-minihry-nastaveni", '"text"'],
    ["samovy-minihry-nastaveni", "42"],
    ["samovy-minihry-nastaveni", "null"]
  ];
  const typeResults = typeCases.map(([key, value]) => {
    const w = loadApp("", { [key]: value });
    return key.replace("samovy-minihry-", "") + "=" + value +
      " -> karet " + homeCards(w);
  });
  const typeOk = typeCases.every(([key, value]) =>
    homeCards(loadApp("", { [key]: value })) === 39);
  check("A1-11c", "platné JSON špatného typu v localStorage neshodí aplikaci",
    typeOk, typeResults.join("; "));
})();

/* ================= A1-12/13 kompletní katalog CZ + SK ================= */
console.log("== Kompletní katalog (DOM průchod) ==");
const catalogRun = { cs: null, sk: null };
function runCatalog(lang) {
  const w = loadApp(lang === "sk" ? "?lang=sk" : "");
  const hookL = w.SAMOVY_MINIHY;
  const out = { total: 0, completed: 0, failures: [], signatures: {},
    wrongByGame: {}, clicks: 0, wrongClicks: 0, pickerOk: 0 };
  for (const g of catalog) {
    out.signatures[g.id] = {};
    out.wrongByGame[g.id] = 0;
    for (const v of g.variations) {
      out.total++;
      const tag = g.id + "/" + v.id + " " + lang.toUpperCase();
      const problems = [];
      try {
        if (!visible(w, "screen-home") && !goHome(w))
          problems.push("nelze se vrátit Domů před startem");
        const progressBefore =
          (store(w, "samovy-minihry-pokrok") || {})[g.id] || 0;
        const byVarBefore = ((store(w, "samovy-minihry-pokrok-variace") || {})
          [g.id] || {})[v.catalogId] || 0;
        /* 1. start + zadání + ovládání + ukončení */
        let st = startVariation(w, g.id, v.id);
        if (!st.ok) problems.push("start: " + (st.why || "neviditelná hra"));
        if (st.pickerLabel === v.name[lang]) out.pickerOk++;
        else problems.push("popisek variace ve výběru: " + st.pickerLabel);
        if ($(w, "game-title").textContent !== g.name[lang])
          problems.push("titulek hry: " + $(w, "game-title").textContent);
        const task = $(w, "task-text").textContent.trim();
        if (!task) problems.push("prázdné zadání");
        if (!$(w, "game-body").children.length) problems.push("prázdné tělo hry");
        if (lang === "sk" && /[řěůŘĚŮ]/.test(task))
          problems.push("česká písmena v SK zadání: " + task);
        out.signatures[g.id][v.id] = signature(w);
        const lastVar = (store(w, "samovy-minihry-posledni-variace") || {})[g.id];
        if (lastVar !== v.catalogId)
          problems.push("poslední variace uložena jako " + lastVar);
        /* nápověda */
        click(w, $(w, "hint-btn"));
        const hint = $(w, "hint-box");
        if (hint.classList.contains("hidden") || !hint.textContent.trim())
          problems.push("nápověda se neukázala");
        /* opakování zadání */
        click(w, $(w, "repeat-btn"));
        if ($(w, "hint-box").textContent !== task)
          problems.push("opakování neukázalo zadání");
        if ($(w, "task-text").textContent.trim() !== task)
          problems.push("opakování změnilo zadání");
        /* pauza + pokračování */
        click(w, $(w, "pause-btn"));
        if ($(w, "pause-overlay").classList.contains("hidden"))
          problems.push("pauza se neukázala");
        click(w, $(w, "pause-resume"));
        if (!$(w, "pause-overlay").classList.contains("hidden"))
          problems.push("pauza se nezavřela");
        /* ukončení */
        click(w, $(w, "exit-btn"));
        if (!visible(w, "screen-home")) problems.push("✕ Ukončit nevede Domů");
        /* 2. znovu start a dohrání do Hotovo */
        st = startVariation(w, g.id, v.id);
        if (!st.ok) problems.push("druhý start selhal");
        stats = { clicks: 0, wrong: 0 };
        const finished = v.id.startsWith("BALIK-")
          ? solveBalik(w, g.id, v.id) : SOLVERS[g.id](w);
        out.clicks += stats.clicks;
        out.wrongClicks += stats.wrong;
        out.wrongByGame[g.id] += stats.wrong;
        if (!finished) problems.push("nedohráno do Hotovo");
        else {
          out.completed++;
          const doneTitle = $(w, "done-title").textContent;
          if (doneTitle !== hookL.strings[lang].doneTitle)
            problems.push("titulek Hotovo: " + doneTitle);
          const progressAfter =
            (store(w, "samovy-minihry-pokrok") || {})[g.id] || 0;
          if (progressAfter !== progressBefore + 1)
            problems.push("pokrok hry " + progressBefore + "->" + progressAfter);
          const byVarAfter = ((store(w, "samovy-minihry-pokrok-variace") || {})
            [g.id] || {})[v.catalogId] || 0;
          if (byVarAfter !== byVarBefore + 1)
            problems.push("pokrok variace " + byVarBefore + "->" + byVarAfter);
        }
        if (!goHome(w)) problems.push("z Hotovo nelze Domů");
      } catch (e) {
        problems.push("výjimka: " + (e && e.message));
        try { goHome(w); } catch (e2) { /* další variace ukáže stav */ }
      }
      if (problems.length) out.failures.push(tag + ": " + problems.join("; "));
    }
  }
  out.window = w;
  return out;
}
for (const lang of ["cs", "sk"]) {
  if (QUICK && lang === "sk") { note("ETAPA_QUICK: SK katalog přeskočen"); continue; }
  const t0 = Date.now();
  const r = runCatalog(lang);
  catalogRun[lang] = r;
  check(lang === "cs" ? "A1-12" : "A1-13",
    "katalog " + lang.toUpperCase() + ": všech 582 variací start/zadání/ovládání/" +
    "ukončení/dohrání do Hotovo/pokrok",
    r.total === 582 && r.completed === 582 && r.failures.length === 0,
    "dohráno " + r.completed + "/" + r.total + ", ťuknutí při dohrávání=" +
    r.clicks + ", špatných odpovědí cestou=" + r.wrongClicks +
    ", popisků variací sedí=" + r.pickerOk + "/582, čas=" +
    Math.round((Date.now() - t0) / 1000) + " s" +
    (r.failures.length ? " CHYBY: " + r.failures.slice(0, 8).join(" | ") : ""));
}

/* ================= A1-14 téma se nemíchá ================= */
(function themeNotMixed() {
  const problems = [];
  let compared = 0, dupPairs = 0;
  for (const lang of ["cs", "sk"]) {
    const r = catalogRun[lang];
    if (!r) continue;
    const w = r.window;
    for (const g of catalog) {
      const sigs = r.signatures[g.id];
      const bySig = {};
      Object.entries(sigs).forEach(([varId, sig]) => {
        (bySig[sig] = bySig[sig] || []).push(varId);
      });
      const dups = Object.values(bySig).filter(a => a.length > 1);
      compared += Object.keys(sigs).length;
      for (const dup of dups) {
        dupPairs++;
        /* Shoda signatury může být náhoda, nebo sdílený obsah témat
           (např. mujden DEN a JIDLO sdílejí řadu Snídaně–Oběd–Večeře).
           Míchání témat by znamenalo totožné množiny zadání; proto
           každou duplicitní variaci spustit 12× a ověřit, že každá
           umí zadání, které druhá neumí. */
        const sets = {};
        for (const varId of dup) {
          sets[varId] = new Set();
          for (let i = 0; i < 12; i++) {
            goHome(w);
            const st = startVariation(w, g.id, varId);
            if (st.ok) sets[varId].add(signature(w));
            goHome(w);
          }
        }
        const [a, b] = dup;
        const onlyA = [...sets[a]].filter(x => !sets[b].has(x)).length;
        const onlyB = [...sets[b]].filter(x => !sets[a].has(x)).length;
        if (!onlyA || !onlyB)
          problems.push(g.id + " " + lang.toUpperCase() + ": variace " +
            dup.join(" a ") + " mají totožnou množinu zadání (" +
            sets[a].size + " vs " + sets[b].size + " signatur z 12 startů)");
        else note("shoda signatury " + g.id + "/" + dup.join("+") + " " +
          lang.toUpperCase() + ": témata rozlišitelná (jedinečných signatur " +
          onlyA + " a " + onlyB + " z 12 startů), sdílený obsah/náhoda");
      }
    }
  }
  check("A1-14", "změna tématu nemíchá obrázky/texty/odpovědi (signatury zadání+těla)",
    problems.length === 0,
    "porovnáno signatur=" + compared + ", duplicitních skupin=" + dupPairs +
    (problems.length ? " PROBLÉMY: " + problems.join("; ") : ""));
})();

/* ================= A1-15 špatná odpověď nezablokuje ================= */
(function wrongAnswer() {
  const perGame = [];
  const problems = [];
  for (const g of catalog) {
    if (NO_WRONG.has(g.id)) { perGame.push(g.id + "=n/a"); continue; }
    const wrongTotal = (catalogRun.cs ? catalogRun.cs.wrongByGame[g.id] : 0) +
      (catalogRun.sk ? catalogRun.sk.wrongByGame[g.id] : 0);
    perGame.push(g.id + "=" + wrongTotal);
    /* Hry, kde řešitel hraje optimálně (podle dat v DOM), kryjí sondy níže. */
    const PROBED = new Set(["pexeso", "bludiste", "rozdil", "mozaika",
      "rytmus", "tecky", "obchudek", "poradi"]);
    if (wrongTotal === 0 && !PROBED.has(g.id))
      problems.push(g.id + ": během katalogu žádná špatná odpověď neproběhla");
  }
  /* Cílené sondy tam, kde řešitel špatnou odpověď dělat nemusí:
     pexeso (neshoda), bludiště (zeď), mozaika (špatná barva),
     rytmus (druhý obrázek), tečky (špatné pořadí), obchůdek (přeplacení). */
  const probes = [];
  const w = loadApp("");
  const probe = (name, cond, detail) => probes.push([name, cond, detail]);
  try {
    startVariation(w, "pexeso", "ZVIRATA");
    const cards = $$ (w, ".mem-card");
    const first = cards[0];
    const other = cards.find(c => c.dataset.face !== first.dataset.face);
    click(w, first); click(w, other);
    probe("pexeso neshoda", !done(w) && visible(w, "screen-game"),
      "po neshodě hra běží dál");
    probe("pexeso po neshodě dohratelné", SOLVERS.pexeso(w), "");
    goHome(w);
    startVariation(w, "bludiste", "ZAHRADA");
    const here = w.document.querySelector(".maze-cell.here");
    const hx = Number(here.dataset.x), hy = Number(here.dataset.y);
    const far = $$(w, ".maze-cell").find(c =>
      Math.abs(Number(c.dataset.x) - hx) + Math.abs(Number(c.dataset.y) - hy) > 1);
    click(w, far);
    probe("bludiště ťuknutí mimo sousední políčko",
      !done(w) && visible(w, "screen-game"), "Sam se nepohnul, hra běží");
    probe("bludiště po chybě dohratelné", SOLVERS.bludiste(w), "");
    goHome(w);
    startVariation(w, "mozaika", "KVET");
    const cell = w.document.querySelector(".mosaic-cell[data-target]");
    const wrongSwatch = $$(w, ".swatch")
      .find(s => s.dataset.color !== cell.dataset.target);
    click(w, wrongSwatch); click(w, cell);
    const filledAfterWrong =
      w.document.querySelector(".mosaic").dataset.filled;
    probe("mozaika špatná barva se nevyplní",
      filledAfterWrong === "0" &&
      $(w, "feedback").textContent.includes("nepatří"),
      "vyplněno=" + filledAfterWrong + " hláška=" + $(w, "feedback").textContent);
    goHome(w);
    startVariation(w, "rytmus", "BUBEN-ZVONEK");
    const firstDot = w.document.querySelector(".rhythm-dot");
    const wrongPad = $$(w, ".rhythm-pad")
      .find(p => p.dataset.pad !== firstDot.dataset.pad);
    click(w, wrongPad);
    probe("rytmus druhý obrázek neposune vzor",
      $$(w, ".rhythm-dot.filled").length === 0,
      "hláška=" + $(w, "feedback").textContent);
    probe("rytmus po chybě dohratelný", SOLVERS.rytmus(w), "");
    goHome(w);
    startVariation(w, "tecky", "DOMECEK");
    const dots = $$(w, ".dot-btn")
      .sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
    click(w, dots[1]);
    probe("tečky špatné pořadí neposune",
      $$(w, ".dot-btn.done").length === 0,
      "hláška=" + $(w, "feedback").textContent);
    probe("tečky po chybě dohratelné", SOLVERS.tecky(w), "");
    goHome(w);
    startVariation(w, "obchudek", "OVOCE");
    const price = Number(w.document.querySelector(".shop-item").dataset.price);
    const bigCoin = $$(w, ".coin-row .coin")
      .sort((a, b) => Number(b.dataset.coin) - Number(a.dataset.coin))[0];
    let guard = 0;
    while (Number(w.document.querySelector(".shop-sum").dataset.sum) <= price &&
           guard++ < 10) click(w, bigCoin);
    click(w, w.document.querySelector(".shop-pay"));
    probe("obchůdek přeplacení nezaplatí a nezablokuje",
      !done(w) && visible(w, "screen-game"),
      "cena=" + price + " hláška=" + $(w, "feedback").textContent);
    click(w, w.document.querySelector(".shop-clear"));
    probe("obchůdek po chybě dohratelný", SOLVERS.obchudek(w), "");
    goHome(w);
    startVariation(w, "rozdil", "ZAHRADA");
    const scenes = $$(w, ".diff-scene");
    const itemsA = [...scenes[0].querySelectorAll(".diff-item")];
    const itemsB = [...scenes[1].querySelectorAll(".diff-item")];
    const sameItem = itemsB.find((item, i) =>
      itemsA[i] && item.textContent === itemsA[i].textContent);
    click(w, sameItem);
    probe("rozdíl ťuknutí na stejný obrázek",
      !sameItem.classList.contains("found") &&
      $(w, "feedback").textContent === "Zkus to znovu.",
      "hláška=" + $(w, "feedback").textContent);
    probe("rozdíl po chybě dohratelný", SOLVERS.rozdil(w), "");
    goHome(w);
    startVariation(w, "poradi", "BALIK-ZVIRATA");
    const seq0 = w.SAMOVY_MINIHY.balik.simonSeq()[0];
    const wrongPadB = $$(w, ".balik-pad")
      .find((p, i) => i !== seq0);
    click(w, wrongPadB);
    probe("pořadí špatný obrázek nezablokuje",
      !done(w) && visible(w, "screen-game"),
      "hláška=" + $(w, "feedback").textContent);
    probe("pořadí po chybě dohratelné",
      solveBalik(w, "poradi", "BALIK-ZVIRATA"), "");
    goHome(w);
  } catch (e) {
    probes.push(["výjimka v sondách", false, e.message]);
  }
  const failedProbes = probes.filter(p => !p[1]);
  check("A1-15", "špatná odpověď nezablokuje (katalog + cílené sondy), správná se vyhodnotí",
    problems.length === 0 && failedProbes.length === 0,
    "špatných odpovědí v katalogu po hrách: " + perGame.join(" ") +
    " | sondy " + probes.filter(p => p[1]).length + "/" + probes.length +
    (failedProbes.length ? " SELHALY: " +
      failedProbes.map(p => p[0] + " (" + p[2] + ")").join("; ") : "") +
    (problems.length ? " " + problems.join("; ") : ""));
})();

/* ================= A1-16 opakování (Hrát znovu) ================= */
(function replayNewTask() {
  /* Variace, kde je zadání záměrně stejné téma (tvoření/předloha);
     nové zadání se tam nepožaduje, jen funkční restart. */
  const FIXED = new Set(["omalovanky", "nalepky", "mozaika", "xylofon", "tvarovy"]);
  const problems = [];
  const distinctCounts = [];
  for (const lang of ["cs", "sk"]) {
    if (QUICK && lang === "sk") continue;
    const w = loadApp(lang === "sk" ? "?lang=sk" : "");
    for (const g of catalog) {
      const v = g.variations[0];
      const sigs = new Set();
      let ok = true;
      try {
        let st = startVariation(w, g.id, v.id);
        if (!st.ok) ok = false;
        /* 3 opakování; když náhoda dá 3× totéž (rytmus má jen 6 vzorů),
           pokračovat až do 8 opakování, než se to prohlásí za chybu. */
        const maxReplays = FIXED.has(g.id) ? 3 : 8;
        for (let i = 0; i < maxReplays && ok; i++) {
          sigs.add(signature(w));
          if (i >= 2 && sigs.size >= 2) { /* dost důkazů, dohrát a konec */
            if (!SOLVERS[g.id](w)) ok = false;
            break;
          }
          if (!SOLVERS[g.id](w)) { ok = false; break; }
          if (i < maxReplays - 1) {
            click(w, $(w, "again-btn"));
            if (!visible(w, "screen-game")) ok = false;
            if ((store(w, "samovy-minihry-posledni-variace") || {})[g.id] !==
                v.catalogId) ok = false;
          }
        }
        goHome(w);
      } catch (e) { ok = false; }
      distinctCounts.push(g.id + "/" + lang + "=" + sigs.size);
      if (!ok) problems.push(g.id + " " + lang.toUpperCase() +
        ": Hrát znovu / dohrání selhalo");
      else if (!FIXED.has(g.id) && sigs.size < 2)
        problems.push(g.id + " " + lang.toUpperCase() +
          ": stejné zadání i po 8 opakováních");
    }
  }
  check("A1-16", "Hrát znovu restartuje tutéž variaci a dává nové zadání (kde mechanika vyžaduje)",
    problems.length === 0,
    "odlišných zadání z opakování (3, při náhodné shodě až 8): " + distinctCounts.join(" ") +
    (problems.length ? " PROBLÉMY: " + problems.join("; ") : ""));
})();

/* ================= A1-17..24 generované zadání zvlášť ================= */
console.log("== Generované zadání zvlášť ==");
const hw = loadApp("");
const H = hw.SAMOVY_MINIHY;

(function mazeSolvable() {
  let total = 0, solvable = 0, pathValid = 0;
  const sizes = [4, 6, 8, 10];
  for (const size of sizes) for (let i = 0; i < 50; i++) {
    total++;
    const walls = H.generateMaze(size, size);
    const pathCells = H.solveMaze(walls, size, size);
    if (!pathCells || !pathCells.length) continue;
    solvable++;
    /* Nezávislé ověření cesty: start/cíl, sousednost, žádná zeď.
       walls[y][x] = [nahoru, vpravo, dolů, vlevo]. */
    let ok = pathCells[0][0] === 0 && pathCells[0][1] === 0 &&
      pathCells[pathCells.length - 1][0] === size - 1 &&
      pathCells[pathCells.length - 1][1] === size - 1;
    for (let j = 1; j < pathCells.length && ok; j++) {
      const [x1, y1] = pathCells[j - 1], [x2, y2] = pathCells[j];
      const dx = x2 - x1, dy = y2 - y1;
      if (Math.abs(dx) + Math.abs(dy) !== 1) ok = false;
      else if (dx === 1 && (walls[y1][x1][1] || walls[y2][x2][3])) ok = false;
      else if (dx === -1 && (walls[y1][x1][3] || walls[y2][x2][1])) ok = false;
      else if (dy === 1 && (walls[y1][x1][2] || walls[y2][x2][0])) ok = false;
      else if (dy === -1 && (walls[y1][x1][0] || walls[y2][x2][2])) ok = false;
    }
    if (ok) pathValid++;
  }
  check("A1-17", "bludiště: řešitelnost a platnost cesty (velikosti 4/6/8/10, 50 běhů každá)",
    solvable === total && pathValid === total,
    "řešitelných " + solvable + "/" + total + ", platných cest " +
    pathValid + "/" + total + " (Math.random bez seedu, proto opakované běhy)");
})();

(function clockChecks() {
  const problems = [];
  /* Ručičky: přesný vzorec pro všechny hodiny a čtvrthodiny. */
  let handChecks = 0;
  for (let h = 1; h <= 12; h++) for (const m of [0, 15, 30, 45]) {
    const hands = H.phase6.clockHands(h, m);
    handChecks++;
    if (Math.abs(hands.hourAngle - ((h % 12) + m / 60) * 30) > 1e-9 ||
        Math.abs(hands.minuteAngle - m * 6) > 1e-9)
      problems.push("ručičky " + h + ":" + m);
    const svg = H.phase6.clockSvg(h, m);
    if (!svg.includes('data-hour="' + h + '"') ||
        !svg.includes('data-minute="' + m + '"'))
      problems.push("svg data " + h + ":" + m);
    /* Koncové body ručiček v SVG přepočítané nezávisle. */
    const pt = (angle, len) => {
      const rad = angle * Math.PI / 180;
      return [(100 + len * Math.sin(rad)).toFixed(1),
              (100 - len * Math.cos(rad)).toFixed(1)];
    };
    const hp = pt(hands.hourAngle, 52), mp = pt(hands.minuteAngle, 76);
    if (!svg.includes('x2="' + hp[0] + '" y2="' + hp[1] + '"') ||
        !svg.includes('x2="' + mp[0] + '" y2="' + mp[1] + '"'))
      problems.push("svg koncové body " + h + ":" + m);
  }
  /* Kola všech variací: cíl v poolu variace, právě jednou v možnostech. */
  let rounds = 0;
  const hodiny = catalog.find(g => g.id === "hodiny");
  for (const v of hodiny.variations) {
    const pool = H.phase6.clockPool(v.id);
    for (let i = 0; i < 100; i++) {
      rounds++;
      const r = H.phase6.makeClockRound(v.id, 3, i % 2 === 0, []);
      const inPool = pool.some(p => p.hour === r.target.hour &&
        p.minute === r.target.minute);
      const hits = r.options.filter(o => o.hour === r.target.hour &&
        o.minute === r.target.minute).length;
      const uniq = new Set(r.options.map(o => o.hour + ":" + o.minute)).size;
      if (!inPool || hits !== 1 || uniq !== 3 || r.options.length !== 3) {
        problems.push(v.id + " kolo " + JSON.stringify(r));
        break;
      }
    }
  }
  /* DOM: správná odpověď je mezi možnostmi a sedí ručičkám. */
  let domRounds = 0, domOk = 0;
  for (const lang of ["cs", "sk"]) {
    const w = loadApp((lang === "sk" ? "?lang=sk&" : "?") +
      "hra=hodiny&variace=CTVRTHODINY");
    for (let guard = 0; guard < 30 && !done(w); guard++) {
      const nextBtn = w.document.querySelector(".world-next");
      if (nextBtn) { click(w, nextBtn); continue; }
      const svg = w.document.querySelector(".clock-svg");
      if (!svg) break;
      const label = svg.dataset.hour + ":" +
        String(svg.dataset.minute).padStart(2, "0");
      const choices = $$(w, "#game-body .choice");
      const correct = choices.find(c => c.textContent.trim() === label);
      domRounds++;
      if (correct && choices.length === 3) domOk++;
      if (!correct) break;
      click(w, correct);
    }
    if (!done(w)) problems.push("hodiny DOM " + lang + " nedohráno");
  }
  check("A1-18", "hodiny: ručičky vs čas, jednoznačnost kol všech variací, DOM odpověď",
    problems.length === 0,
    "ručiček ověřeno=" + handChecks + ", kol=" + rounds +
    ", DOM kol se správnou odpovědí=" + domOk + "/" + domRounds +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function mosaicChecks() {
  const patterns = H.phase4.mosaicPatterns;
  const problems = [];
  let cells = 0;
  Object.entries(patterns).forEach(([id, rows]) => {
    const cols = rows[0].length;
    if (cols > 6) problems.push(id + " sloupců=" + cols);
    if (!rows.every(r => r.length === cols)) problems.push(id + " nestejné řádky");
    if (!rows.every(r => /^[.A-Z]+$/.test(r))) problems.push(id + " neznámé znaky");
    const filled = rows.join("").split("").filter(c => c !== ".").length;
    cells += filled;
    if (!filled) problems.push(id + " prázdný vzor");
  });
  /* DOM každé variace CZ: paleta obsahuje cílové barvy, vyplnění podle
     vzoru projde a Hotovo funguje; SK vzorek. */
  let domOk = 0, domTotal = 0;
  for (const [lang, varIds] of [["cs", Object.keys(patterns)],
                                ["sk", ["KVET", "HVEZDA"]]]) {
    const w = loadApp(lang === "sk" ? "?lang=sk" : "");
    for (const varId of varIds) {
      domTotal++;
      goHome(w);
      const st = startVariation(w, "mozaika", varId);
      if (!st.ok) { problems.push("mozaika start " + varId); continue; }
      const swatches = {};
      $$(w, ".swatch").forEach(s => swatches[s.dataset.color] = s);
      const targets = $$(w, ".mosaic-cell[data-target]");
      const missing = [...new Set(targets.map(c => c.dataset.target))]
        .filter(c => !swatches[c]);
      if (missing.length) {
        problems.push(varId + " chybí barvy v paletě: " + missing.join(","));
        continue;
      }
      /* Vyplnit podle vzoru: pro každou barvu vybrat a ťuknout její políčka.
         Po každém ťuknutí se mřížka překreslí, proto znovu hledat. */
      const colors = [...new Set(targets.map(c => c.dataset.target))];
      for (const color of colors) {
        click(w, $$(w, ".swatch").find(s => s.dataset.color === color));
        let guard = 0;
        while (guard++ < 60) {
          const cell = $$(w, ".mosaic-cell[data-target]").find(c =>
            c.dataset.target === color && !c.dataset.filledColor);
          if (!cell) break;
          click(w, cell);
        }
      }
      const filledCount = Number(
        w.document.querySelector(".mosaic").dataset.filled);
      const complete = filledCount === targets.length;
      const finished = solveFinishTool(w);
      if (complete && finished) domOk++;
      else problems.push(varId + " " + lang + " vyplněno " + filledCount +
        "/" + targets.length + " hotovo=" + finished);
    }
  }
  check("A1-19", "mozaiky: vzory platné, paleta úplná, vyplnění podle vzoru do Hotovo",
    problems.length === 0 && domOk === domTotal,
    "vzorů=" + Object.keys(patterns).length + ", barevných políček=" + cells +
    ", DOM variací=" + domOk + "/" + domTotal +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function cipherChecks() {
  const problems = [];
  let rounds = 0;
  const sifry = catalog.find(g => g.id === "sifry");
  for (const v of sifry.variations) for (const lang of ["cs", "sk"])
    for (let i = 0; i < 50; i++) {
      rounds++;
      const r = H.phase7.makeCipherRound(v.id, lang, 2, [], 3, 6);
      const inv = {};
      Object.entries(r.key).forEach(([ch, sym]) => inv[sym] = ch);
      const decoded = r.sequence.map(s => inv[s]).join("");
      const symbols = Object.values(r.key);
      const bijective = new Set(symbols).size === symbols.length &&
        symbols.length === new Set(r.letters).size;
      const letterModeOk = r.mode !== "letter" ||
        Object.entries(r.key).every(([ch, sym]) => sym !== ch.toUpperCase());
      const tilesOk = r.letters.every(ch =>
        r.tiles.filter(t => t === ch).length >=
        r.letters.filter(t => t === ch).length);
      if (decoded !== r.word || !bijective || !letterModeOk || !tilesOk ||
          r.word !== r.entry.word[lang]) {
        problems.push(v.id + " " + lang + " " + JSON.stringify(
          { word: r.word, decoded }));
        break;
      }
    }
  /* DOM: dekódovat z klíče na obrazovce a poskládat slovo ťukáním. */
  let domOk = 0, domTotal = 0;
  for (const lang of ["cs", "sk"]) {
    const w = loadApp(lang === "sk" ? "?lang=sk" : "");
    for (const v of sifry.variations) {
      domTotal++;
      goHome(w);
      const st = startVariation(w, "sifry", v.id);
      if (!st.ok) { problems.push("šifry start " + v.id); continue; }
      const inv = {};
      $$(w, ".cipher-key-card").forEach(card => {
        const parts = card.textContent.split("= ").map(s => s.trim());
        if (parts.length === 2) inv[parts[0]] = parts[1];
      });
      const seq = $$(w, ".cipher-slot .cipher-sym").map(s => s.textContent);
      const word = seq.map(s => inv[s] || "?").join("");
      let spelled = true;
      const wordLetters = word.replace(/ch/g, "\u0001").split("")
        .map(c => c === "\u0001" ? "ch" : c);
      for (const ch of wordLetters) {
        const tile = $$(w, ".cipher-tile:not([disabled])")
          .find(t => t.textContent === ch);
        if (!tile) { spelled = false; break; }
        click(w, tile);
      }
      const advanced = !!w.document.querySelector(".world-next") || done(w);
      if (spelled && advanced && !word.includes("?")) domOk++;
      else problems.push(v.id + " " + lang + " DOM slovo=" + word +
        " poskládáno=" + spelled + " posun=" + advanced);
    }
  }
  check("A1-20", "šifry: kódování/dekódování, jednoznačný klíč, DOM poskládání slova",
    problems.length === 0 && domOk === domTotal,
    "kol generátoru=" + rounds + ", DOM variací=" + domOk + "/" + domTotal +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function rhythmChecks() {
  const problems = [];
  let patterns = 0;
  for (const len of [2, 3, 4, 5]) for (let i = 0; i < 200; i++) {
    patterns++;
    const p = H.phase5.makeRhythmPattern(len);
    if (p.length !== len || !p.every(x => x === 0 || x === 1) ||
        (len > 2 && p.every(x => x === p[0])))
      problems.push("vzor délky " + len + ": " + p.join(""));
  }
  const pads = H.phase5.rhythmPads;
  const rytmus = catalog.find(g => g.id === "rytmus");
  rytmus.variations.forEach(v => {
    const pair = pads[v.id];
    if (!pair || pair.length !== 2) { problems.push(v.id + " pady"); return; }
    if (pair[0].name.cs === pair[1].name.cs ||
        pair[0].color === pair[1].color)
      problems.push(v.id + " pady nerozlišitelné jménem/barvou");
    pair.forEach(p => {
      if (!p.name.cs || !p.name.sk) problems.push(v.id + " jméno padu");
      if (p.freq !== undefined && !(p.freq > 0)) problems.push(v.id + " freq");
    });
  });
  /* DOM: tečky odpovídají padům, správné pořadí posouvá vzor. */
  let domOk = 0;
  const w = loadApp("");
  for (const v of rytmus.variations) {
    goHome(w);
    const st = startVariation(w, "rytmus", v.id);
    const dots = $$(w, ".rhythm-dot");
    const padEls = $$(w, ".rhythm-pad");
    const labelsOk = padEls.every((p, i) =>
      p.getAttribute("aria-label") === pads[v.id][i].name.cs);
    const dotsOk = dots.length >= 2 &&
      dots.every(d => d.textContent === pads[v.id][Number(d.dataset.pad)].emoji);
    const finished = st.ok && SOLVERS.rytmus(w);
    if (labelsOk && dotsOk && finished) domOk++;
    else problems.push(v.id + " DOM labels=" + labelsOk + " dots=" + dotsOk +
      " hotovo=" + finished);
  }
  check("A1-21", "rytmy: vzory délky 2–5, pady variací, DOM tečky vs pady",
    problems.length === 0,
    "vzorů=" + patterns + ", variací padů=" + rytmus.variations.length +
    ", DOM variací=" + domOk + "/10" +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function wordChecks() {
  const problems = [];
  let entries = 0, mono = 0;
  Object.entries(H.phase6.words).forEach(([varId, list]) => {
    list.forEach(e => {
      entries++;
      for (const lang of ["cs", "sk"]) {
        if (e.syllables[lang].join("") !== e.word[lang])
          problems.push(varId + " " + lang + " slabiky " +
            e.syllables[lang].join("+") + " != " + e.word[lang]);
        if (e.syllables[lang].length < 2) mono++; /* dort, chléb, sýr… */
      }
    });
  });
  let rounds = 0;
  const slova = catalog.find(g => g.id === "slova");
  for (const v of slova.variations) for (const lang of ["cs", "sk"])
    for (const mode of ["syllables", "letters"]) for (let i = 0; i < 25; i++) {
      rounds++;
      const r = H.phase6.makeWordRound(v.id, lang, mode, 2, []);
      if (r.parts.join("") !== r.entry.word[lang])
        problems.push(v.id + " " + lang + " " + mode + " díly neskládají slovo");
      const tilesCopy = r.tiles.slice();
      const contains = r.parts.every(p => {
        const idx = tilesCopy.indexOf(p);
        if (idx === -1) return false;
        tilesCopy.splice(idx, 1);
        return true;
      });
      if (!contains) problems.push(v.id + " " + lang + " dlaždice neobsahují díly");
      if (tilesCopy.some(t => r.parts.includes(t)))
        problems.push(v.id + " " + lang + " rušivý dílek je součástí slova");
    }
  /* DOM: popisek ukazuje slovo, dlaždice ho poskládají (CZ i SK). */
  let domOk = 0, domTotal = 0;
  for (const lang of ["cs", "sk"]) {
    const w = loadApp(lang === "sk" ? "?lang=sk" : "");
    for (const v of slova.variations) {
      domTotal++;
      goHome(w);
      const st = startVariation(w, "slova", v.id);
      if (!st.ok) { problems.push("slova start " + v.id); continue; }
      const caption = (w.document.querySelector(".pair-caption") || {})
        .textContent || "";
      /* Slabiky slova nejsou z DOM známé; skládáme přes řešitele, ale
         ověříme, že dlaždice obsahují písmena/slabiky popisku. */
      const tileTexts = $$(w, ".word-tile").map(t => t.textContent);
      const joined = tileTexts.join("");
      const lettersOk = caption.toLowerCase().split("")
        .every(ch => joined.toLowerCase().includes(ch));
      const finished = SOLVERS.slova(w);
      if (caption && lettersOk && finished) domOk++;
      else problems.push(v.id + " " + lang + " popisek=" + caption +
        " dlaždice=" + tileTexts.join(",") + " hotovo=" + finished);
    }
  }
  check("A1-22", "skládání slov CZ/SK: slabiky = slovo, dlaždice, DOM dohrání",
    problems.length === 0 && domOk === domTotal,
    "slov v datech=" + entries + " (×2 jazyky, jednoslabičných výskytů=" +
    mono + "), kol generátoru=" + rounds +
    ", DOM variací=" + domOk + "/" + domTotal +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function countingChecks() {
  const problems = [];
  let domRounds = 0, domOk = 0;
  const pocitej = catalog.find(g => g.id === "pocitej");
  for (const lang of ["cs", "sk"]) {
    const w = loadApp(lang === "sk" ? "?lang=sk" : "");
    for (const v of pocitej.variations) {
      goHome(w);
      const st = startVariation(w, "pocitej", v.id);
      if (!st.ok) { problems.push("počítání start " + v.id); continue; }
      for (let guard = 0; guard < 30 && !done(w); guard++) {
        const box = w.document.querySelector(".count-items");
        if (!box) { problems.push(v.id + " chybí count-items"); break; }
        const n = box.children.length;
        const emojis = [...box.children].map(c => c.textContent);
        const choices = $$(w, "#game-body .choice")
          .map(c => Number(c.textContent.trim()));
        domRounds++;
        const ok = emojis.every(e => e === emojis[0]) &&
          choices.includes(n) && new Set(choices).size === choices.length &&
          n >= 2 && n <= 6;
        if (ok) domOk++;
        else problems.push(v.id + " " + lang + " počet=" + n +
          " možnosti=" + choices.join(","));
        const correct = $$(w, "#game-body .choice")
          .find(c => Number(c.textContent.trim()) === n);
        if (!correct) break;
        click(w, correct);
      }
      if (!done(w)) problems.push(v.id + " " + lang + " nedohráno správnou odpovědí");
    }
  }
  check("A1-23", "počítání: počet obrázků vs odpovědi (všechny variace CZ+SK, každé kolo)",
    problems.length === 0 && domOk === domRounds,
    "kol=" + domRounds + ", správných=" + domOk +
    (problems.length ? " PROBLÉMY: " + problems.slice(0, 5).join("; ") : ""));
})();

(function otherGenerators() {
  const problems = [];
  let rounds = 0;
  const uniq = a => new Set(a).size === a.length;
  for (let i = 0; i < 30; i++) {
    catalog.find(g => g.id === "stin").variations.forEach(v => {
      rounds++;
      const r = H.phase3.makeShadowRound(v.id, 3);
      if (r.options.filter(o => o[0] === r.target[0]).length !== 1 ||
          !uniq(r.options.map(o => o[0]))) problems.push("stin/" + v.id);
    });
    catalog.find(g => g.id === "patri").variations.forEach(v => {
      rounds++;
      const r = H.phase3.makePairRound(v.id, 3);
      if (r.options.filter(o => o[0] === r.answer[0]).length !== 1 ||
          !uniq(r.options.map(o => o[0]))) problems.push("patri/" + v.id);
    });
    catalog.find(g => g.id === "nepatri").variations.forEach(v => {
      rounds++;
      const r = H.phase3.makeOddRound(v.id, 0);
      if (r.options.length !== 3 ||
          r.options.filter(o => o[0] === r.odd[0]).length !== 1 ||
          !r.why.cs || !r.why.sk) problems.push("nepatri/" + v.id);
    });
    catalog.find(g => g.id === "pribeh").variations.forEach(v => {
      rounds++;
      const r = H.phase3.makeStoryRound(v.id, 3);
      const steps = r.story.steps.map(s => s[0]);
      if (steps.length !== 3 || !uniq(steps)) problems.push("pribeh/" + v.id);
    });
    catalog.find(g => g.id === "schoval").variations.forEach(v => {
      rounds++;
      const r = H.phase3.makeHideRound(v.id, 9);
      const items = (r.items || []).map(x => x[0]);
      if (!r.target || items.filter(x => x === r.target[0]).length !== 1)
        problems.push("schoval/" + v.id);
    });
    for (const gameId of ["pocasi", "zviratka"])
      catalog.find(g => g.id === gameId).variations.forEach(v => {
        rounds++;
        const r = H.phase4.makeWorldRound(gameId, v.id, 3);
        const correctInQuestion =
          r.question.options.filter(o => o[3] === 1).length;
        const correctInRound = r.options.filter(o => o[3] === 1).length;
        if (correctInQuestion !== 1 || correctInRound !== 1 ||
            !r.question.q.cs || !r.question.q.sk ||
            !r.question.why.cs || !r.question.why.sk)
          problems.push(gameId + "/" + v.id);
      });
    catalog.find(g => g.id === "mujden").variations.forEach(v => {
      rounds++;
      const r = H.phase6.makeDaySequence(v.id, 3, []);
      const steps = r.sequence.steps.map(s => s[0]);
      if (!uniq(steps)) problems.push("mujden/" + v.id);
    });
    catalog.find(g => g.id === "kamtopatri").variations.forEach(v => {
      rounds++;
      const r = H.phase6.makeSortRound(v.id, 3, []);
      if (r.options.filter(o => o === r.correct).length !== 1 ||
          r.set.places[r.item.place] !== r.correct)
        problems.push("kamtopatri/" + v.id);
    });
    catalog.find(g => g.id === "tecky").variations.forEach(v => {
      rounds++;
      const r = H.phase7.makeTeckyRound(v.id, i % 2 === 0);
      const pts = r.points.map(p => p.join(","));
      if (!uniq(pts) || r.labels.length !== r.points.length ||
          !r.points.every(p => p[0] >= 0 && p[0] <= 100 && p[1] >= 0 && p[1] <= 80))
        problems.push("tecky/" + v.id);
    });
    catalog.find(g => g.id === "bubliny").variations.forEach(v => {
      rounds++;
      const r = H.phase7.makeBublinyRound(v.id, 4, []);
      if (r.options.filter(o => o.label.cs === r.target.label.cs).length !== 1 ||
          !uniq(r.options.map(o => o.label.cs)))
        problems.push("bubliny/" + v.id);
    });
    catalog.find(g => g.id === "obchudek").variations.forEach(v => {
      for (const lang of ["cs", "sk"]) {
        rounds++;
        const r = H.phase7.makeShopRound(v.id, lang, 10, []);
        /* Přesná platba existuje (neomezené mince z nabídky). */
        const reachable = new Set([0]);
        for (let s = 0; s <= r.price; s++)
          if (reachable.has(s)) r.coins.forEach(c => reachable.add(s + c));
        if (!reachable.has(r.price) || r.price < 1 ||
            r.currency !== (lang === "sk" ? "€" : "Kč"))
          problems.push("obchudek/" + v.id + "/" + lang);
      }
    });
    catalog.find(g => g.id === "tvarovy").variations.forEach(v => {
      rounds++;
      const r0 = H.phase8.makeShapeRound(v.id, 0);
      const r1 = H.phase8.makeShapeRound(v.id, 1);
      if (!r0.parts.length || r0.parts.length !== r1.parts.length)
        problems.push("tvarovy/" + v.id);
    });
    catalog.find(g => g.id === "codela").variations.forEach(v => {
      rounds++;
      const r = H.phase8.makeCodelaRound(v.id, 3, []);
      if (r.options.filter(o => o.verb.cs === r.target.verb.cs).length !== 1 ||
          !uniq(r.options.map(o => o.verb.cs))) problems.push("codela/" + v.id);
    });
    catalog.find(g => g.id === "opak").variations.forEach(v => {
      rounds++;
      const set = H.phase8.opakSets[v.id];
      const r = H.phase8.makeOpakRound(v.id, set.examples[i % set.examples.length], 3);
      if (r.options.filter(o => o.correct).length !== 1 ||
          r.correct.word.cs === r.prompt.word.cs ||
          r.correct.word.sk === r.prompt.word.sk)
        problems.push("opak/" + v.id);
    });
    catalog.find(g => g.id === "velkymaly").variations.forEach(v => {
      for (const kind of ["big", "small", "more", "fewer"]) {
        rounds++;
        const r = H.phase8.makeVelkyRound(v.id, kind, 3);
        const vals = r.options.map(o => o.value);
        const extreme = (kind === "big" || kind === "more") ?
          Math.max(...vals) : Math.min(...vals);
        if (r.options.filter(o => o.correct).length !== 1 ||
            r.options.find(o => o.correct).value !== extreme || !uniq(vals))
          problems.push("velkymaly/" + v.id + "/" + kind);
      }
    });
  }
  const uniqProblems = [...new Set(problems)];
  check("A1-24", "ostatní generátory: právě jedna správná odpověď / jednoznačnost (vzorek kol)",
    uniqProblems.length === 0,
    "kol=" + rounds + (uniqProblems.length ?
      " PROBLÉMY: " + uniqProblems.slice(0, 10).join("; ") : ""));
})();

/* ================= souhrn ================= */
const passed = results.filter(r => r.status === "PASS").length;
const failed = results.filter(r => r.status === "FAIL");
console.log("== Souhrn etapy A1 ==");
console.log("PASS " + passed + "/" + results.length +
  (failed.length ? ", FAIL: " + failed.map(r => r.id).join(", ") : ""));
if (QUICK) console.log("POZOR: ETAPA_QUICK=1, SK katalog přeskočen.");
process.exit(failed.length ? 1 : 0);
