"use strict";
/* Anonymní souhrnné statistiky: jen počty dokončení per hra.
   Žádná ID zařízení/rodiny se sem nikdy neukládají; tělo
   požadavku s ID odmítá validace v app.js (422). */

function recordCompleted(data, gameId) {
  if (!data.stats || typeof data.stats !== "object") data.stats = { games: {} };
  if (!data.stats.games || typeof data.stats.games !== "object") data.stats.games = {};
  const entry = data.stats.games[gameId] || { completed: 0 };
  entry.completed += 1;
  data.stats.games[gameId] = entry;
  return entry.completed;
}

function statsSummary(data, catalog) {
  const games = {};
  let totalCompleted = 0;
  for (const gameId of catalog.games.keys()) {
    const entry = (data.stats && data.stats.games && data.stats.games[gameId]) || null;
    const completed = entry && Number.isInteger(entry.completed) ? entry.completed : 0;
    games[gameId] = { completed };
    totalCompleted += completed;
  }
  return { games, totalCompleted };
}

module.exports = { recordCompleted, statsSummary };
