/* Generuje catalog.json z katalogu v dist/index.html (jeden zdroj
   pravdy: src/js/katalog/*.js -> CATALOG v aplikaci).
   Použití: npm run catalog (nejdřív build, pak tenhle skript)
   Katalog je jen data pro budoucí Synthesis Control; aplikace ho
   za běhu nečte a nikam se neposílá. */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");

const root = path.join(__dirname, "..");
const distIndex = path.join(root, "dist", "index.html");
if (!fs.existsSync(distIndex)) {
  console.error("Chybí dist/index.html — nejdřív: node scripts/build.js");
  process.exit(1);
}
const html = fs.readFileSync(distIndex, "utf8");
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
  generatedFrom: "src/js/katalog/*.js (build -> dist/index.html, CATALOG)",
  note: "Data pro Synthesis Control a server Miniher (server/ čte catalog.json). Server je připravený lokálně, produkčně neaktivní (prepared). ID jsou stabilní a nerecyklují se.",
  control: {
    registrationSchema: app.control.project.registrationSchema,
    serverConnected: app.control.project.serverConnected,
    switches: ["game", "variation", "ageCategory"],
    switchEnforcement: "client+server (server prepared locally, inactive in production)",
    status: "prepared",
    consents: ["sync", "anonymousStats"],
    pairing: "family-id one-time code, 10 min validity, server prepared locally",
    pinSync: "never"
  },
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
const text = JSON.stringify(catalog, null, 2) + "\n";
fs.writeFileSync(path.join(root, "catalog.json"), text, "utf8");
fs.writeFileSync(path.join(root, "dist", "catalog.json"), text, "utf8");
console.log(`catalog.json: ${catalog.categoryCount} kategorií, ` +
  `${catalog.variationCount} variací, verze aplikace ${catalog.appVersion}`);
/* Aplikace má vlastní časovače (čas hraní); nástroj končí hned. */
process.exit(0);
