"use strict";
/* Monotónní merge sync dokumentů.
   - progress.done i done variací jen rostou (max obou stran),
     starší/menší zápis nikdy nesníží uložený postup.
   - tombstone {gameId, updatedAt} maže progress hry a brání
     vzkříšení zápisem, jehož progress.updatedAt není novější
     než tombstone. Novější hraní po smazání (progress.updatedAt
     > tombstone.updatedAt) hru legitimně vrací.
   - skaláry (language, defaultAge, enabledGames) bere novější
     dokument podle updatedAt; při shodě příchozí.
   Oba vstupy jsou už normalizované validací (časy ISO). */

function ms(isoText) {
  const n = Date.parse(isoText);
  return Number.isFinite(n) ? n : 0;
}

function mergeDocuments(stored, incoming) {
  if (!stored) return applyTombstones(clone(incoming));
  const incomingNewer = ms(incoming.updatedAt) >= ms(stored.updatedAt);
  const scalarSource = incomingNewer ? incoming : stored;

  const tombstoneByGame = new Map();
  for (const t of stored.tombstones || []) tombstoneByGame.set(t.gameId, ms(t.updatedAt));
  for (const t of incoming.tombstones || []) {
    const prev = tombstoneByGame.get(t.gameId);
    if (prev === undefined || ms(t.updatedAt) > prev) {
      tombstoneByGame.set(t.gameId, ms(t.updatedAt));
    }
  }

  const progress = {};
  const gameIds = new Set([
    ...Object.keys(stored.progress || {}),
    ...Object.keys(incoming.progress || {}),
  ]);
  for (const gameId of gameIds) {
    const a = (stored.progress || {})[gameId];
    const b = (incoming.progress || {})[gameId];
    const tombstoneAt = tombstoneByGame.get(gameId);
    // Příspěvek starší (nebo stejně starý) než tombstone se zahazuje.
    const liveA = a && (tombstoneAt === undefined || ms(a.updatedAt) > tombstoneAt) ? a : null;
    const liveB = b && (tombstoneAt === undefined || ms(b.updatedAt) > tombstoneAt) ? b : null;
    if (!liveA && !liveB) continue;
    const variations = {};
    for (const src of [liveA, liveB]) {
      if (!src) continue;
      for (const [cid, done] of Object.entries(src.variations || {})) {
        variations[cid] = Math.max(variations[cid] || 0, done);
      }
    }
    progress[gameId] = {
      done: Math.max(liveA ? liveA.done : 0, liveB ? liveB.done : 0),
      variations,
      updatedAt: new Date(
        Math.max(liveA ? ms(liveA.updatedAt) : 0, liveB ? ms(liveB.updatedAt) : 0)
      ).toISOString(),
    };
  }

  return {
    schema: 1,
    language: scalarSource.language,
    defaultAge: scalarSource.defaultAge,
    enabledGames: scalarSource.enabledGames.slice(),
    progress,
    tombstones: Array.from(tombstoneByGame.entries())
      .sort((x, y) => (x[0] < y[0] ? -1 : 1))
      .map(([gameId, at]) => ({ gameId, updatedAt: new Date(at).toISOString() })),
    updatedAt: new Date(
      Math.max(ms(stored.updatedAt), ms(incoming.updatedAt))
    ).toISOString(),
  };
}

function clone(doc) {
  return JSON.parse(JSON.stringify(doc));
}

/* První zápis: tombstone v tomtéž dokumentu maže starší
   (nebo stejně starý) progress téhož dokumentu. */
function applyTombstones(doc) {
  const tombstoneByGame = new Map(
    (doc.tombstones || []).map((t) => [t.gameId, ms(t.updatedAt)])
  );
  for (const gameId of Object.keys(doc.progress || {})) {
    const tombstoneAt = tombstoneByGame.get(gameId);
    if (tombstoneAt !== undefined && ms(doc.progress[gameId].updatedAt) <= tombstoneAt) {
      delete doc.progress[gameId];
    }
  }
  return doc;
}

module.exports = { mergeDocuments };
