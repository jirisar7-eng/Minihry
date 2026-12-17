/* Ověření připravenosti vydání (lokálně, bez nasazení).
   Použití: npm run build && npm run catalog && npm run verify:release
   Kontroluje dist/: manifest, ikony (skutečné rozměry PNG),
   service worker precache proti souborům, catalog.json a offline
   soubor. Nic nenasazuje; vydání alfa 0.1.0 = vnitřní 0.20.10
   a do té doby se nic nevydává (rozhodnutí Jiřího 16. 12. 2026). */
"use strict";
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
let fail = 0;
function check(name, ok) {
  console.log((ok ? "OK   " : "FAIL ") + name);
  if (!ok) fail++;
}
function pngSize(file) {
  const b = fs.readFileSync(file);
  if (b.length < 24 || b.toString("ascii", 1, 4) !== "PNG") return null;
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}
check("dist/index.html existuje", fs.existsSync(path.join(dist, "index.html")));
const manifest = JSON.parse(fs.readFileSync(
  path.join(dist, "manifest.webmanifest"), "utf8"));
check("manifest: name/short_name/display standalone",
  manifest.name === "Samovy minihry" && !!manifest.short_name &&
  manifest.display === "standalone");
for (const icon of manifest.icons) {
  const size = pngSize(path.join(dist, icon.src));
  check("ikona " + icon.src + " " + icon.sizes,
    !!size && icon.sizes === size[0] + "x" + size[1]);
}
const sw = fs.readFileSync(path.join(dist, "sw.js"), "utf8");
const precache = JSON.parse(sw.match(/var APP_SHELL = (\[[\s\S]*?\]);/)[1]);
const missing = precache.filter(u =>
  !fs.existsSync(path.join(dist, u.replace(/^\.\//, ""))));
check("sw precache: " + precache.length + " souborů, žádný nechybí",
  missing.length === 0);
if (missing.length) console.log("  chybí: " + missing.slice(0, 5).join(", "));
const catalog = JSON.parse(fs.readFileSync(
  path.join(root, "catalog.json"), "utf8"));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
check("catalog.json verze = package.json (" + pkg.version + ")",
  catalog.appVersion === pkg.version);
check("catalog.json: 36 kategorií / 432 variací + Control registrace",
  catalog.categoryCount === 36 && catalog.variationCount === 432 &&
  !!catalog.control && catalog.control.pinSync === "never");
const offline = fs.readFileSync(
  path.join(dist, "samovy-minihry-offline.html"), "utf8");
check("offline soubor obsahuje obrázky jako data URI",
  offline.includes("data:image/webp;base64,"));
check("žádný externí požadavek v dist/index.html (kromě odkazu na Sama)",
  !/(src|href)="https?:\/\/(?!zachranar\.tatovacesta\.cz)/.test(
    fs.readFileSync(path.join(dist, "index.html"), "utf8")));
console.log(fail ? "\n" + fail + " FAIL" : "\nVše OK (lokální příprava, nic nenasazeno).");
process.exit(fail ? 1 : 0);
