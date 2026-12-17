"use strict";
/* Přísná validace vstupů. Zakázaná pole (PIN, session, hesla,
   tokeny, API klíče) se odmítají kdekoli v těle požadavku —
   synchronizace je nikdy nepřenáší. */

class ApiError extends Error {
  constructor(status, code, message) {
    super(message || code);
    this.status = status;
    this.code = code;
  }
}

function bad(message) {
  return new ApiError(422, "validation_failed", message);
}

const FORBIDDEN_EXACT = new Set([
  "pin", "parentpin", "rodicovskypin", "session", "sessionid",
  "password", "heslo", "token", "apikey", "secret", "authorization",
  "cookie", "privatekey", "credential", "credentials",
]);
const FORBIDDEN_PARTS = ["password", "heslo", "token", "apikey", "secret"];
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function normalizedKey(key) {
  return String(key).toLowerCase().replace(/[^a-z0-9]/g, "");
}

function assertNoForbiddenFields(value, depth) {
  const d = depth || 0;
  if (d > 20) throw bad("Tělo je příliš hluboce vnořené");
  if (Array.isArray(value)) {
    for (const item of value) assertNoForbiddenFields(item, d + 1);
    return;
  }
  if (value && typeof value === "object") {
    for (const key of Object.keys(value)) {
      if (DANGEROUS_KEYS.has(key)) throw bad("Zakázaný klíč: " + key);
      const norm = normalizedKey(key);
      if (
        FORBIDDEN_EXACT.has(norm) ||
        FORBIDDEN_PARTS.some((part) => norm.includes(part))
      ) {
        throw bad("Zakázané pole v těle požadavku: " + key);
      }
      assertNoForbiddenFields(value[key], d + 1);
    }
  }
}

function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function requireObject(v, label) {
  if (!isPlainObject(v)) throw bad((label || "Tělo") + " musí být JSON objekt");
  return v;
}

function onlyKeys(obj, allowed, label) {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw bad("Neznámé pole " + (label ? label + "." : "") + key);
    }
  }
}

function requireBoolean(v, label) {
  if (typeof v !== "boolean") throw bad(label + " musí být boolean");
  return v;
}

function requireString(v, label, maxLen) {
  if (typeof v !== "string" || v.length === 0 || v.length > (maxLen || 128)) {
    throw bad(label + " musí být neprázdný řetězec do " + (maxLen || 128) + " znaků");
  }
  return v;
}

const UUID_RE =
  "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const DEVICE_ID_RE = new RegExp("^SYN-MINIHY-DEVICE-" + UUID_RE + "$");
const FAMILY_ID_RE = new RegExp("^SYN-MINIHY-FAMILY-" + UUID_RE + "$");

function requireDeviceId(v) {
  if (typeof v !== "string" || !DEVICE_ID_RE.test(v)) {
    throw bad("deviceId musí mít tvar SYN-MINIHY-DEVICE-<uuid>");
  }
  return v;
}

/* Čas: ISO řetězec nebo epoch ms. Vrací epoch ms. */
function parseTimestamp(v, label) {
  if (typeof v === "number" && Number.isFinite(v) && v > 0 && v < 4102444800000) {
    return Math.floor(v);
  }
  if (typeof v === "string" && v.length <= 40) {
    const ms = Date.parse(v);
    if (Number.isFinite(ms) && ms > 0) return ms;
  }
  throw bad(label + " musí být ISO čas nebo epoch ms");
}

function iso(ms) {
  return new Date(ms).toISOString();
}

const MAX_DONE = 1000000;

function requireDone(v, label) {
  if (!Number.isInteger(v) || v < 0 || v > MAX_DONE) {
    throw bad(label + " musí být celé číslo 0–" + MAX_DONE);
  }
  return v;
}

/*
 * Validace sync dokumentu proti katalogu a přepínačům.
 * Vrací normalizovaný dokument (časy jako ISO, updatedAt vždy
 * přítomné). Progress pro neznámou hru/variaci = 422, pro
 * vypnutou = 403. enabledGames/defaultAge jsou preference:
 * neznámá hodnota = 422, vypnutá se toleruje (start hry
 * přepínače vynucuje zvlášť), aby vypnutí hry nezablokovalo
 * celou synchronizaci.
 */
function validateSyncDocument(input, catalog, control, nowMs) {
  requireObject(input, "document");
  onlyKeys(
    input,
    ["schema", "language", "defaultAge", "enabledGames", "progress", "tombstones", "updatedAt"],
    "document"
  );
  if (input.schema !== 1) throw bad("document.schema musí být 1");
  if (input.language !== "cs" && input.language !== "sk") {
    throw bad("document.language musí být cs nebo sk");
  }
  if (!catalog.ageIds.includes(input.defaultAge)) {
    throw bad("document.defaultAge musí být jedna z " + catalog.ageIds.join(", "));
  }
  const docUpdatedAt =
    input.updatedAt === undefined
      ? nowMs
      : parseTimestamp(input.updatedAt, "document.updatedAt");

  if (!Array.isArray(input.enabledGames) || input.enabledGames.length > catalog.games.size) {
    throw bad("document.enabledGames musí být pole gameId");
  }
  const enabledGames = [];
  for (const gameId of input.enabledGames) {
    requireString(gameId, "enabledGames[]", 64);
    if (!catalog.games.has(gameId)) throw bad("Neznámá hra v enabledGames: " + gameId);
    if (!enabledGames.includes(gameId)) enabledGames.push(gameId);
  }

  requireObject(input.progress, "document.progress");
  const progress = {};
  for (const gameId of Object.keys(input.progress)) {
    if (!catalog.games.has(gameId)) throw bad("Neznámá hra v progress: " + gameId);
    if (control.games[gameId] === false) {
      throw new ApiError(403, "game_disabled", "Hra je vypnutá: " + gameId);
    }
    const entry = requireObject(input.progress[gameId], "progress." + gameId);
    onlyKeys(entry, ["done", "variations", "updatedAt"], "progress." + gameId);
    const entryUpdatedAt =
      entry.updatedAt === undefined
        ? docUpdatedAt
        : parseTimestamp(entry.updatedAt, "progress." + gameId + ".updatedAt");
    requireObject(entry.variations, "progress." + gameId + ".variations");
    const variations = {};
    for (const cid of Object.keys(entry.variations)) {
      const known = catalog.variations.get(cid);
      if (!known || known.gameId !== gameId) {
        throw bad("Neznámá variace pro hru " + gameId + ": " + cid);
      }
      if (control.variations[cid] === false) {
        throw new ApiError(403, "variation_disabled", "Variace je vypnutá: " + cid);
      }
      variations[cid] = requireDone(
        entry.variations[cid],
        "progress." + gameId + ".variations." + cid
      );
    }
    progress[gameId] = {
      done: requireDone(entry.done, "progress." + gameId + ".done"),
      variations,
      updatedAt: iso(entryUpdatedAt),
    };
  }

  if (!Array.isArray(input.tombstones) || input.tombstones.length > catalog.games.size) {
    throw bad("document.tombstones musí být pole");
  }
  const tombstoneByGame = new Map();
  for (const t of input.tombstones) {
    let gameId;
    let updatedAt;
    if (typeof t === "string") {
      gameId = t;
      updatedAt = docUpdatedAt;
    } else {
      requireObject(t, "tombstones[]");
      onlyKeys(t, ["gameId", "updatedAt"], "tombstones[]");
      gameId = requireString(t.gameId, "tombstones[].gameId", 64);
      updatedAt =
        t.updatedAt === undefined
          ? docUpdatedAt
          : parseTimestamp(t.updatedAt, "tombstones[].updatedAt");
    }
    if (!catalog.games.has(gameId)) throw bad("Neznámá hra v tombstones: " + gameId);
    const prev = tombstoneByGame.get(gameId);
    if (prev === undefined || updatedAt > prev) tombstoneByGame.set(gameId, updatedAt);
  }
  const tombstones = Array.from(tombstoneByGame.entries())
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([gameId, ms]) => ({ gameId, updatedAt: iso(ms) }));

  return {
    schema: 1,
    language: input.language,
    defaultAge: input.defaultAge,
    enabledGames,
    progress,
    tombstones,
    updatedAt: iso(docUpdatedAt),
  };
}

module.exports = {
  ApiError,
  bad,
  assertNoForbiddenFields,
  isPlainObject,
  requireObject,
  onlyKeys,
  requireBoolean,
  requireString,
  requireDeviceId,
  DEVICE_ID_RE,
  FAMILY_ID_RE,
  parseTimestamp,
  iso,
  validateSyncDocument,
};
