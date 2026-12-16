/* Samovy minihry — build bez závislostí (jen Node).
   Skládá malé moduly ze src/ (pořadí: src/poradi.json) do dist/:
   - dist/index.html            aplikace (CSS+JS vložené, obrázky
                                jako soubory v dist/assets a dist/icons)
   - dist/manifest.webmanifest  PWA manifest (src/pwa/)
   - dist/sw.js                 service worker (src/pwa/, precache
                                seznam generuje build)
   - dist/catalog.json          kopie katalogu pro Synthesis Control
   - dist/samovy-minihry-offline.html
                                jeden offline soubor (obrázky vloží
                                build jako data URI)
   Použití: node scripts/build.js   (nebo npm run build) */
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");
const DIST = path.join(ROOT, "dist");
const MAX_SRC_BYTES = 24 * 1024; /* práh velikosti zdrojového souboru */

function fail(msg) { console.error("BUILD CHYBA: " + msg); process.exit(1); }
function read(rel) { return fs.readFileSync(path.join(SRC, rel), "utf8"); }

/* Verze: jediný zdroj je src/js/core/verze.js; package.json musí sedět. */
const verzeJs = read("js/core/verze.js");
const vm = verzeJs.match(/var VERSION = "([^"]+)";/);
if (!vm) fail("v src/js/core/verze.js chybí var VERSION");
const VERSION = vm[1];
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
if (pkg.version !== VERSION)
  fail("package.json verze " + pkg.version + " != aplikace " + VERSION);

/* Pořadí modulů a práh velikosti. */
const poradi = JSON.parse(read("poradi.json"));
for (const kind of ["css", "html", "js"]) {
  if (!Array.isArray(poradi[kind]) || !poradi[kind].length)
    fail("src/poradi.json: chybí seznam " + kind);
  for (const rel of poradi[kind]) {
    const p = path.join(SRC, rel);
    if (!fs.existsSync(p)) fail("chybí modul src/" + rel);
    const n = fs.statSync(p).size;
    if (n > MAX_SRC_BYTES)
      fail("modul src/" + rel + " má " + n + " B, práh je " +
           MAX_SRC_BYTES + " B — rozděl ho na menší");
  }
}
/* Každá hra: katalogový soubor i soubor hry. */
const katalogHry = fs.readdirSync(path.join(SRC, "js", "katalog"))
  .filter(f => f.endsWith(".js") && f !== "zaklad.js" && f !== "sestaveni.js")
  .map(f => f.slice(0, -3)).sort();
if (katalogHry.length !== 36)
  fail("katalogových souborů her je " + katalogHry.length + ", čekám 36");
for (const id of katalogHry) {
  if (!fs.existsSync(path.join(SRC, "js", "games", id + ".js")))
    fail("chybí soubor hry src/js/games/" + id + ".js");
}

const css = poradi.css.map(read).join("\n");
const js = poradi.js.map(read).join("\n");
const htmlParts = poradi.html.map(read);
const indexHtml =
  htmlParts[0].replace(/\n$/, "\n") +
  "<style>\n" + css + "</style>\n</head>\n<body>\n" +
  htmlParts.slice(1).join("") +
  "<script>\n\"use strict\";\n" + js + "</script>\n</body>\n</html>\n";
if (!indexHtml.includes("<title>Samovy minihry — prototyp " + VERSION))
  fail("title v src/html/hlava.html nesedí s verzí " + VERSION);

/* Obrázky a ikony: soubory, na které se aplikace odkazuje, musí existovat. */
function listFiles(dir) {
  return fs.readdirSync(path.join(ROOT, dir)).sort()
    .filter(f => fs.statSync(path.join(ROOT, dir, f)).isFile());
}
const assets = listFiles("assets");
const icons = listFiles("icons");
const refs = [...new Set([...indexHtml.matchAll(/(?:assets|icons)\/[\w.-]+/g)]
  .map(m => m[0]))].filter(r => !r.endsWith("-"));
for (const ref of refs) {
  if (!fs.existsSync(path.join(ROOT, ref)))
    fail("aplikace odkazuje neexistující soubor " + ref);
}

/* Čistý dist/. */
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, "assets"), { recursive: true });
fs.mkdirSync(path.join(DIST, "icons"), { recursive: true });
fs.writeFileSync(path.join(DIST, "index.html"), indexHtml, "utf8");
for (const f of assets)
  fs.copyFileSync(path.join(ROOT, "assets", f), path.join(DIST, "assets", f));
for (const f of icons)
  fs.copyFileSync(path.join(ROOT, "icons", f), path.join(DIST, "icons", f));
fs.copyFileSync(path.join(SRC, "pwa", "manifest.webmanifest"),
                path.join(DIST, "manifest.webmanifest"));

/* Service worker: verze + precache seznam všech souborů aplikace. */
const precache = ["./", "./index.html", "./manifest.webmanifest"]
  .concat(icons.map(f => "./icons/" + f))
  .concat(assets.map(f => "./assets/" + f));
const sw = read("pwa/sw.js")
  .split("__VERSION__").join(VERSION)
  .split("__PRECACHE__").join(JSON.stringify(precache, null, 2));
if (sw.includes("__VERSION__") || sw.includes("__PRECACHE__"))
  fail("src/pwa/sw.js: nezaměněný zástupný symbol");
fs.writeFileSync(path.join(DIST, "sw.js"), sw, "utf8");

/* Katalog pro Control: kopie kořenového catalog.json (generuje
   scripts/generate-catalog.js z dist/index.html). */
const catalogPath = path.join(ROOT, "catalog.json");
if (fs.existsSync(catalogPath)) {
  const catalog = JSON.parse(fs.readFileSync(catalogPath, "utf8"));
  if (catalog.appVersion !== VERSION)
    console.warn("POZOR: catalog.json je verze " + catalog.appVersion +
      ", aplikace " + VERSION + " — přegeneruj: npm run catalog");
  fs.copyFileSync(catalogPath, path.join(DIST, "catalog.json"));
}

/* Jeden offline soubor: obrázky a ikony vložené jako data URI,
   manifest odkaz pryč (soubor stojí sám). */
const mime = { ".webp": "image/webp", ".png": "image/png",
               ".jpg": "image/jpeg", ".svg": "image/svg+xml" };
let offline = indexHtml.replace(
  /<link rel="manifest"[^>]*>\n/, "");
for (const ref of refs) {
  const ext = path.extname(ref).toLowerCase();
  const data = "data:" + (mime[ext] || "application/octet-stream") +
    ";base64," + fs.readFileSync(path.join(ROOT, ref)).toString("base64");
  offline = offline.split(ref).join(data);
}
const polData = {};
for (const f of assets.filter(f => f.startsWith("pol-")))
  polData[f] = "data:image/webp;base64," +
    fs.readFileSync(path.join(ROOT, "assets", f)).toString("base64");
offline = offline.replace("<script>", "<script>\nvar POLOZKY_DATA=" +
  JSON.stringify(polData) + ";");
fs.writeFileSync(path.join(DIST, "samovy-minihry-offline.html"),
                 offline, "utf8");

console.log("build " + VERSION + ": modulů css=" + poradi.css.length +
  " html=" + poradi.html.length + " js=" + poradi.js.length +
  ", dist/index.html " + Buffer.byteLength(indexHtml) + " B" +
  ", assets=" + assets.length + " icons=" + icons.length +
  ", offline " + Buffer.byteLength(offline) + " B");
