/* Generuje catalog.json z katalogu uvnitř index.html (jeden zdroj
   pravdy: CATEGORY_RECORDS -> CATALOG v aplikaci).
   Použití: node scripts/generate-catalog.js
   Katalog je jen data pro budoucí Synthesis Control; aplikace ho
   za běhu nečte a nikam se neposílá. */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const dom = new JSDOM(html, {
  url: "https://example.test/index.html",
  runScripts: "dangerously",
  pretendToBeVisual: true,
  virtualConsole: new VirtualConsole(),
  beforeParse(window) {
    window.setTimeout = fn => { fn(); return 1; };
    window.clearTimeout = () => {};
    window.scrollTo = () => {};
  }
});
const app = dom.window.SAMOVY_MINIHY;
if (!app || !Array.isArray(app.catalog)) {
  console.error("Katalog v aplikaci nenalezen (window.SAMOVY_MINIHY).");
  process.exit(1);
}
const catalog = {
  schema: "synthesis-minihy-catalog/1",
  project: "samovy-minihry",
  projectCatalogId: "SYN-MINIHY",
  appVersion: app.version,
  generatedFrom: "index.html (CATEGORY_RECORDS -> CATALOG)",
  note: "Jen data pro budoucí Synthesis Control. Aplikace catalog.json za běhu nečte, žádný server není připojený. ID jsou stabilní a nerecyklují se.",
  categoryCount: app.catalog.length,
  variationCount: app.catalog.reduce((n, g) => n + g.variations.length, 0),
  categories: app.catalog.map(g => ({
    id: g.id,
    catalogId: app.gameCatalogId(g.id),
    mechanic: g.mechanic,
    minAge: g.minAge,
    maxAge: g.maxAge,
    name: { cs: g.name.cs, sk: g.name.sk },
    description: { cs: g.desc.cs, sk: g.desc.sk },
    ageLabel: { cs: g.age.cs, sk: g.age.sk },
    variations: g.variations.map(v => ({
      id: v.id,
      catalogId: app.variationCatalogId(g.id, v.id),
      name: { cs: v.name.cs, sk: v.name.sk },
      isNew: !!v.isNew
    }))
  }))
};
const out = path.join(root, "catalog.json");
fs.writeFileSync(out, JSON.stringify(catalog, null, 2) + "\n", "utf8");
console.log(`catalog.json: ${catalog.categoryCount} kategorií, ` +
  `${catalog.variationCount} variací, verze aplikace ${catalog.appVersion}`);
