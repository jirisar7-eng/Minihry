/* Samovy minihry — automatizované průchody (jsdom).
   Spuštění: npm test   (jednou předtím: npm install)
   Hry se ovládají přes DOM jako dítě: ťukání na karty a odpovědi,
   bez zásahu do vnitřních proměnných aplikace. Jediné testovací
   háčky jsou window.SAMOVY_MINIHY (katalog, generátor bludiště). */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const HTML = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

let checks = 0, failures = 0;
function check(name, cond) {
  checks++;
  if (cond) { console.log("  OK   " + name); }
  else { failures++; console.log("  FAIL " + name); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadApp(search, seed) {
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
const SOLVERS = {
  tukni: solveChoices, pexeso: solvePexeso, trideni: solveTrideni,
  puzzle: solvePuzzle, pocitej: solveChoices, pismena: solveChoices,
  omalovanky: solveOmalovanky, bludiste: solveBludiste,
  rozdil: solveRozdil, vzory: solveChoices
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
  await sleep(80); /* hash PINu je asynchronní */
}

(async function main() {
  console.log("Samovy minihry — testy");

  /* ---------- statické kontroly souboru ---------- */
  console.log("Soubor a katalog:");
  for (const f of ["gameTukni", "gamePexeso", "gameTrideni", "gamePuzzle",
                   "gamePocitej", "gamePismena", "gameOmalovanky",
                   "gameBludiste", "gameRozdil", "gameVzory"]) {
    const n = (HTML.match(new RegExp("function " + f + "\\(", "g")) || []).length;
    check(`N1: ${f} definovaná právě jednou`, n === 1);
  }
  check("žádná externí závislost kromě odkazu v rodičovské části",
    (HTML.match(/https?:\/\//g) || []).length === 1 &&
    HTML.includes("https://zachranar.tatovacesta.cz/"));

  let w = loadApp("");
  const hook = w.SAMOVY_MINIHY;
  check("verze aplikace 0.3.1", hook && hook.version === "0.3.1");
  check("10 kategorií her", hook.games.length === 10);
  const varCounts = hook.games.map(g => (hook.variations[g.id] || []).length);
  check("57 variací celkem", varCounts.reduce((a, b) => a + b, 0) === 57);
  check("každá kategorie aspoň 4 variace", varCounts.every(n => n >= 4));
  const ids = new Set();
  hook.games.forEach(g => {
    ids.add(hook.gameCatalogId(g.id));
    (hook.variations[g.id] || []).forEach(v => ids.add(hook.variationCatalogId(g.id, v.id)));
  });
  check("katalogová ID jedinečná (10 + 57)", ids.size === 67);
  check("Domů ukazuje 10 karet", $$(w, ".game-card").length === 10);

  /* ---------- všech 10 her do Hotovo ---------- */
  console.log("Hry do Hotovo (věk 4–6, první variace):");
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
  check("výběr variace ukazuje všechny variace hry", varCards.length === 6);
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
  check("rodičovská část ukazuje verzi 0.3.1",
    ($(w, "p-version") || {}).textContent?.includes("0.3.1"));
  check("přepínače pro všech 10 her", $$(w, "#parent-games .toggle").length === 10);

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
  check("vypnutá hra není na Domů (9 karet)",
    $$(w, ".game-card").length === 9 &&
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
  check("nastavení z 0.2: vypnuté Pexeso zůstává, nové hry zapnuté (9 karet)",
    $$(w, ".game-card").length === 9 &&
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

  console.log(`\n${checks - failures}/${checks} kontrol OK` +
    (failures ? `, ${failures} FAIL` : ""));
  process.exit(failures ? 1 : 0);
})().catch(err => { console.error(err); process.exit(1); });
