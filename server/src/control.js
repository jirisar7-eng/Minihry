"use strict";
/* Přepínače projektu ze server/control.json (Synthesis Control).
   Formát souboru: {schema:1, games:{<gameId>:bool},
   variations:{<variationCatalogId>:bool}, ages:{"2-4":bool,...},
   sync:bool, stats:bool, leaderboard:bool}.
   Chybějící hra/variace/věk = zapnutá; sync a stats jsou zapnuté
   jen při výslovném true (výchozí soubor je má vypnuté).
   Soubor se čte při každém požadavku, aby změna přepínače
   platila bez restartu. Nečitelný/rozbitý soubor = fail closed
   (chyba 503), nikdy tiché zapnutí všeho. */
const fs = require("fs");

class ControlError extends Error {
  constructor(message) {
    super(message);
    this.status = 503;
    this.code = "control_unavailable";
  }
}

function boolMap(value, label) {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ControlError("control.json: " + label + " musí být objekt");
  }
  for (const k of Object.keys(value)) {
    if (typeof value[k] !== "boolean") {
      throw new ControlError("control.json: " + label + "." + k + " musí být boolean");
    }
  }
  return value;
}

function loadControl(controlFile, catalog) {
  let raw;
  try {
    raw = fs.readFileSync(controlFile, "utf8");
  } catch (err) {
    if (err.code === "ENOENT") raw = "{}"; // bez souboru: hry/věky on, sync/stats off
    else throw new ControlError("control.json nelze přečíst");
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    throw new ControlError("control.json není platný JSON");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new ControlError("control.json musí být objekt");
  }
  const gamesIn = boolMap(data.games, "games");
  const variationsIn = boolMap(data.variations, "variations");
  const agesIn = boolMap(data.ages, "ages");
  if (data.sync !== undefined && typeof data.sync !== "boolean") {
    throw new ControlError("control.json: sync musí být boolean");
  }
  if (data.stats !== undefined && typeof data.stats !== "boolean") {
    throw new ControlError("control.json: stats musí být boolean");
  }
  if (data.leaderboard !== undefined && typeof data.leaderboard !== "boolean") {
    throw new ControlError("control.json: leaderboard musí být boolean");
  }

  const games = {};
  for (const id of catalog.games.keys()) games[id] = gamesIn[id] !== false;
  const variations = {};
  for (const cid of catalog.variations.keys()) {
    variations[cid] = variationsIn[cid] !== false;
  }
  const ages = {};
  for (const age of catalog.ageIds) ages[age] = agesIn[age] !== false;

  return {
    games,
    variations,
    ages,
    sync: data.sync === true,
    stats: data.stats === true,
    leaderboard: data.leaderboard === true,
  };
}

module.exports = { loadControl, ControlError };
