"use strict";
/* Týdenní tabulka soupeření 0.19.3 (bezpečná verze, Jiří 17. 12. 2026).
   Bez svolení rodiče se dítě objeví pod náhodnou přezdívkou;
   rodič za PINem může přezdívku změnit, tabulku vypnout a data
   smazat. Server ukládá jen: náhodnou/změněnou přezdívku, věkovou
   kategorii, body po týdnech a hash přístupového tokenu záznamu.
   Žádné jméno, fotka, rodina, zařízení ani osobní údaje.
   Body: 10 za dohranou hru (ne za rychlost), strop 20 dohrání
   denně a 1000 bodů týdně, min. 20 s mezi připsáními (anti-cheat). */
const crypto = require("crypto");
const { ApiError, bad } = require("./validace");
const POINTS_PER_GAME = 10;
const MAX_COMPLETIONS_PER_DAY = 20;
const MAX_POINTS_PER_WEEK = 1000;
const MIN_SECONDS_BETWEEN = 20;
const NICKNAMES = {
  cs: {
    first: ["Veselá","Rychlá","Tichá","Zlatá","Modrá","Zelená","Hravá","Statečná","Klidná","Jasná"],
    second: ["liška","sova","veverka","želva","kometa","hvězda","duha","vlna","bříza","ještěrka"],
  },
  sk: {
    first: ["Veselá","Rýchla","Tichá","Zlatá","Modrá","Zelená","Hravá","Statočná","Pokojná","Jasná"],
    second: ["líška","sova","veverička","korytnačka","kométa","hviezda","dúha","vlna","breza","jašterica"],
  },
};
const BLOCKED = ["admin","samovy","tatovacesta","http","www","@","kurva","pica","kokot","debil","idiot","hovno","sracka","fuck","shit","bitch"];
function weekKey(ms) {
  const d = new Date(ms);
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return date.getUTCFullYear() + "-W" + String(week).padStart(2, "0");
}
function dayKey(ms) { return new Date(ms).toISOString().slice(0, 10); }
function randomNickname(rand, lang) {
  const r = typeof rand === "function" ? rand : Math.random;
  const words = NICKNAMES[lang === "sk" ? "sk" : "cs"];
  return words.first[Math.floor(r() * words.first.length)] + " " +
    words.second[Math.floor(r() * words.second.length)] + " " +
    (10 + Math.floor(r() * 90));
}
function cleanNickname(v) {
  if (typeof v !== "string") throw bad("nickname musí být text");
  const s = v.replace(/\s+/g, " ").trim();
  if (s.length < 2 || s.length > 24) throw bad("Přezdívka musí mít 2–24 znaků");
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.-]*$/u.test(s))
    throw bad("Přezdívka smí obsahovat jen písmena, čísla, mezeru, pomlčku a tečku");
  if (/\d{4,}/.test(s)) throw bad("Přezdívka nesmí obsahovat dlouhé číslo");
  const low = s.toLowerCase();
  if (BLOCKED.some((w) => low.includes(w))) throw bad("Tahle přezdívka nejde použít");
  return s;
}
function requireProfileKey(v) {
  if (typeof v !== "string" || !/^[0-9a-fA-F-]{36}$/.test(v))
    throw bad("profileKey musí být UUID");
  return v.toLowerCase();
}
function hash(v) { return crypto.createHash("sha256").update(String(v)).digest("hex"); }
function tokenSedi(token, tokenHash) {
  if (!token || typeof tokenHash !== "string") return false;
  const a = Buffer.from(hash(token), "hex");
  const b = Buffer.from(tokenHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function entryId(profileKey) { return hash("tabulka:" + profileKey); }
function ensureBoard(data) {
  if (!data.leaderboard || typeof data.leaderboard !== "object" ||
      !data.leaderboard.entries || typeof data.leaderboard.entries !== "object")
    data.leaderboard = { entries: {} };
  return data.leaderboard;
}
function publicEntry(e, week) {
  return { nickname: e.nickname, age: e.age, points: e.pointsByWeek[week] || 0 };
}
function ranked(data, age, week) {
  return Object.values(ensureBoard(data).entries)
    .filter((e) => e.age === age)
    .map((e) => ({ id: e.id, nickname: e.nickname, age: e.age,
      points: e.pointsByWeek[week] || 0, updatedAt: e.updatedAt }))
    .sort((a, b) => b.points - a.points || (a.updatedAt < b.updatedAt ? -1 : 1));
}
function boardView(data, age, week, ownId) {
  const all = ranked(data, age, week);
  const withRank = all.map((e, i) => ({ rank: i + 1, nickname: e.nickname,
    age: e.age, points: e.points, own: e.id === ownId }));
  const top = withRank.slice(0, 10);
  let own = null, neighborhood = [];
  const idx = all.findIndex((e) => e.id === ownId);
  if (idx >= 0) {
    own = withRank[idx];
    neighborhood = withRank.slice(Math.max(0, idx - 2), idx + 3);
  }
  return { week, age, top, own, neighborhood, total: all.length };
}
function joinBoard(data, body, catalog, nowMs, ownerToken, maxEntries) {
  const profileKey = requireProfileKey(body.profileKey);
  if (!catalog.ageIds.includes(body.age)) throw bad("age musí být věková kategorie");
  if (body.lang !== undefined && body.lang !== "cs" && body.lang !== "sk")
    throw bad("lang musí být cs nebo sk");
  const board = ensureBoard(data);
  const id = entryId(profileKey);
  let e = board.entries[id];
  if (e) {
    /* GPT audit C-20261217-19 P1: existující záznam smí měnit
       jen vlastník s tokenem; bez něj konflikt, žádná změna. */
    if (!tokenSedi(ownerToken, e.tokenHash))
      throw new ApiError(409, "board_conflict",
        "Záznam tabulky už existuje; změna vyžaduje token vlastníka");
    e.age = body.age;
    if (body.nickname !== undefined) e.nickname = cleanNickname(body.nickname);
    e.updatedAt = new Date(nowMs).toISOString();
    return { entry: publicEntry(e, weekKey(nowMs)), created: false, token: null };
  }
  /* Provozní strop růstu + úklid záznamů neaktivních přes rok. */
  const cutoff = nowMs - 370 * 86400000;
  for (const k of Object.keys(board.entries)) {
    const at = Date.parse(board.entries[k].updatedAt || "");
    if (Number.isFinite(at) && at < cutoff) delete board.entries[k];
  }
  const cap = Number.isInteger(maxEntries) && maxEntries > 0
    ? maxEntries : 10000;
  if (Object.keys(board.entries).length >= cap)
    throw new ApiError(429, "board_full",
      "Tabulka je dočasně plná; zkus to prosím později");
  const token = crypto.randomBytes(32).toString("base64url");
  e = { id, tokenHash: hash(token),
    nickname: body.nickname !== undefined ? cleanNickname(body.nickname) : randomNickname(null, body.lang),
    age: body.age, pointsByWeek: {}, completionsByDay: {},
    lastPointsAt: 0, createdAt: new Date(nowMs).toISOString(),
    updatedAt: new Date(nowMs).toISOString() };
  board.entries[id] = e;
  return { entry: publicEntry(e, weekKey(nowMs)), created: true, token };
}
function requireEntry(data, profileKey, token) {
  const e = ensureBoard(data).entries[entryId(requireProfileKey(profileKey))];
  if (!e || !tokenSedi(token, e.tokenHash))
    throw new ApiError(401, "unauthorized", "Chybí nebo neplatí token tabulky");
  return e;
}
function addPoints(data, body, catalog, nowMs) {
  const e = requireEntry(data, body.profileKey, body.token);
  if (!catalog.games.has(body.gameId)) throw bad("Neznámá hra: " + body.gameId);
  const week = weekKey(nowMs), day = dayKey(nowMs);
  const today = e.completionsByDay[day] || 0;
  let awarded = 0;
  if (today < MAX_COMPLETIONS_PER_DAY &&
      nowMs - (e.lastPointsAt || 0) >= MIN_SECONDS_BETWEEN * 1000 &&
      (e.pointsByWeek[week] || 0) < MAX_POINTS_PER_WEEK) {
    awarded = Math.min(POINTS_PER_GAME,
      MAX_POINTS_PER_WEEK - (e.pointsByWeek[week] || 0));
    e.pointsByWeek[week] = (e.pointsByWeek[week] || 0) + awarded;
    e.completionsByDay[day] = today + 1;
    e.lastPointsAt = nowMs;
  }
  // Úklid starých týdnů/dnů (držíme jen poslední záznamy).
  for (const k of Object.keys(e.pointsByWeek)) if (k < week) delete e.pointsByWeek[k];
  for (const k of Object.keys(e.completionsByDay)) if (k < day) delete e.completionsByDay[k];
  e.updatedAt = new Date(nowMs).toISOString();
  return { awarded, entry: publicEntry(e, week),
    board: boardView(data, e.age, week, e.id) };
}
module.exports = { weekKey, randomNickname, cleanNickname, requireProfileKey,
  ensureBoard, boardView, joinBoard, requireEntry, addPoints, entryId,
  POINTS_PER_GAME, MAX_COMPLETIONS_PER_DAY, MAX_POINTS_PER_WEEK };
