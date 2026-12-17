"use strict";
/* Katalog her: čte ../../catalog.json (kořen projektu).
   gameId v API = categories[].id, variace se adresují catalogId. */
const fs = require("fs");

const AGE_IDS = ["2-4", "4-6", "6-9"];

function loadCatalog(catalogFile) {
  const raw = fs.readFileSync(catalogFile, "utf8");
  const data = JSON.parse(raw);
  if (!data || !Array.isArray(data.categories) || data.categories.length === 0) {
    throw new Error("catalog.json: chybí categories[]");
  }
  const games = new Map();
  const variations = new Map(); // catalogId -> {gameId, variation}
  for (const cat of data.categories) {
    if (!cat || typeof cat.id !== "string" || typeof cat.catalogId !== "string") {
      throw new Error("catalog.json: kategorie bez id/catalogId");
    }
    if (games.has(cat.id)) throw new Error("catalog.json: duplicitní hra " + cat.id);
    const vars = Array.isArray(cat.variations) ? cat.variations : [];
    games.set(cat.id, {
      id: cat.id,
      catalogId: cat.catalogId,
      name: cat.name || {},
      minAge: cat.minAge,
      maxAge: cat.maxAge,
      variations: vars,
    });
    for (const v of vars) {
      if (!v || typeof v.catalogId !== "string") {
        throw new Error("catalog.json: variace bez catalogId u hry " + cat.id);
      }
      if (variations.has(v.catalogId)) {
        throw new Error("catalog.json: duplicitní variace " + v.catalogId);
      }
      variations.set(v.catalogId, { gameId: cat.id, variation: v });
    }
  }
  return {
    project: data.project || "samovy-minihry",
    projectCatalogId: data.projectCatalogId || "SYN-MINIHY",
    appVersion: data.appVersion || null,
    categoryCount: games.size,
    variationCount: variations.size,
    games,
    variations,
    ageIds: AGE_IDS.slice(),
  };
}

module.exports = { AGE_IDS, loadCatalog };
