"use strict";
/* Generuje server/control-registration.json z ../../catalog.json:
   registrace projektu samovy-minihry pro Synthesis Control,
   status prepared, 45 přepínačů (39 her + 3 věkové kategorie
   + sync + stats + leaderboard). Sync a stats jsou výchozí vypnuté, hry a
   věky zapnuté. Variace (582) nejsou mezi 45 přepínači; jejich
   vypínání řeší server/control.json klíčem variations podle
   catalogId, výchozí zapnuté. */
const fs = require("fs");
const path = require("path");

const AGE_SWITCHES = [
  { age: "2-4", catalogId: "SYN-MINIHY-AGE-2-4", label: { cs: "2–4 roky", sk: "2–4 roky" } },
  { age: "4-6", catalogId: "SYN-MINIHY-AGE-4-6", label: { cs: "4–6 let", sk: "4–6 rokov" } },
  { age: "6-9", catalogId: "SYN-MINIHY-AGE-6-9", label: { cs: "6–9 let", sk: "6–9 rokov" } },
];

function buildRegistration(catalog) {
  const switches = [];
  for (const cat of catalog.categories) {
    switches.push({
      key: "game." + cat.id,
      type: "game",
      gameId: cat.id,
      catalogId: cat.catalogId,
      label: { cs: cat.name.cs, sk: cat.name.sk },
      defaultEnabled: true,
      enabled: true,
    });
  }
  for (const age of AGE_SWITCHES) {
    switches.push({
      key: "age." + age.age,
      type: "age",
      age: age.age,
      catalogId: age.catalogId,
      label: age.label,
      defaultEnabled: true,
      enabled: true,
    });
  }
  switches.push({
    key: "sync",
    type: "feature",
    catalogId: "SYN-MINIHY-SYNC",
    label: { cs: "Synchronizace mezi zařízeními", sk: "Synchronizácia medzi zariadeniami" },
    defaultEnabled: false,
    enabled: false,
  });
  switches.push({
    key: "stats",
    type: "feature",
    catalogId: "SYN-MINIHY-STATS",
    label: { cs: "Anonymní statistiky", sk: "Anonymné štatistiky" },
    defaultEnabled: false,
    enabled: false,
  });

  switches.push({
    key: "leaderboard",
    type: "feature",
    catalogId: "SYN-MINIHY-LEADERBOARD",
    label: { cs: "Týdenní tabulka soupeření", sk: "Týždenná tabuľka súperenia" },
    defaultEnabled: false,
    enabled: false,
  });

  return {
    schema: "synthesis-control-project/1",
    project: "samovy-minihry",
    projectId: "samovy-minihry",
    catalogId: catalog.projectCatalogId || "SYN-MINIHY",
    name: { cs: "Samovy minihry", sk: "Samove minihry" },
    status: "prepared",
    active: false,
    serverVersion: "0.19.3",
    appVersion: catalog.appVersion || null,
    categoryCount: catalog.categories.length,
    variationCount: catalog.categories.reduce(
      (sum, cat) => sum + (Array.isArray(cat.variations) ? cat.variations.length : 0),
      0
    ),
    switchCount: switches.length,
    switches,
    variationSwitches:
      "Variace se vypínají v server/control.json klíčem variations podle catalogId variace; výchozí zapnuté, nejsou součástí 45 přepínačů.",
    consents: ["sync", "anonymousStats"],
    leaderboard: "weekly, random nickname by default (Jiri 17. 12. 2026), parent can rename/disable/delete; stores only nickname + age category + points",
    pairing: "family pairing code XXXX-XXXX-C, 10 min validity, one-time, hash only",
    pinSync: "never",
  };
}

function main() {
  const catalogFile = path.join(__dirname, "..", "..", "catalog.json");
  const outFile = path.join(__dirname, "..", "control-registration.json");
  const catalog = JSON.parse(fs.readFileSync(catalogFile, "utf8"));
  const registration = buildRegistration(catalog);
  fs.writeFileSync(outFile, JSON.stringify(registration, null, 2) + "\n");
  console.log(
    "control-registration.json: " +
      registration.switchCount +
      " přepínačů (" +
      registration.categoryCount +
      " her, " +
      registration.variationCount +
      " variací), status " +
      registration.status
  );
}

if (require.main === module) main();

module.exports = { buildRegistration, AGE_SWITCHES };
