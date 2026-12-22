"use strict";
/* Samovy minihry server 0.19.3 — konfigurace z prostředí.
   Server je ve výchozím stavu NEAKTIVNÍ: aktivuje ho jen
   MINIHY_ACTIVE=1 po výslovném schválení Jiřího. Žádná tajemství
   se sem nepíšou; MINIHY_ADMIN_TOKEN přichází jen z prostředí. */
const path = require("path");

const VERSION = "0.19.3";
const SERVER_DIR = path.join(__dirname, "..");

function intFromEnv(value, fallback, min, max) {
  if (value === undefined || value === "") return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return fallback;
  return n;
}

function fromEnv(env) {
  const e = env || process.env;
  const corsOrigin =
    typeof e.MINIHY_CORS_ORIGIN === "string" && e.MINIHY_CORS_ORIGIN.trim() !== ""
      ? e.MINIHY_CORS_ORIGIN.trim()
      : null;
  return {
    version: VERSION,
    // Aktivace je záměrná brána: cokoli jiného než přesně "1" = neaktivní.
    active: e.MINIHY_ACTIVE === "1",
    host: e.MINIHY_HOST || "127.0.0.1",
    port: intFromEnv(e.MINIHY_PORT, 8318, 0, 65535),
    dataFile: e.MINIHY_DATA
      ? path.resolve(e.MINIHY_DATA)
      : path.join(SERVER_DIR, "data", "minihy-data.json"),
    controlFile: e.MINIHY_CONTROL_FILE
      ? path.resolve(e.MINIHY_CONTROL_FILE)
      : path.join(SERVER_DIR, "control.json"),
    catalogFile: e.MINIHY_CATALOG_FILE
      ? path.resolve(e.MINIHY_CATALOG_FILE)
      : path.join(SERVER_DIR, "..", "catalog.json"),
    // CORS wildcard se nikdy nepoužívá; "*" v prostředí se ignoruje.
    corsOrigin: corsOrigin === "*" ? null : corsOrigin,
    adminToken:
      typeof e.MINIHY_ADMIN_TOKEN === "string" && e.MINIHY_ADMIN_TOKEN !== ""
        ? e.MINIHY_ADMIN_TOKEN
        : null,
    rateLimit: intFromEnv(e.MINIHY_RATE_LIMIT, 120, 1, 100000),
    rateWindowMs: intFromEnv(e.MINIHY_RATE_WINDOW_MS, 60000, 100, 3600000),
    pairRateLimit: intFromEnv(e.MINIHY_PAIR_RATE_LIMIT, 10, 1, 100000),
    boardMaxEntries: intFromEnv(e.MINIHY_BOARD_MAX_ENTRIES, 10000, 1, 1000000),
    /* POST /v1/leaderboard zakládá záznam bez přihlášení (náhodná
       přezdívka), proto má vlastní přísnější limit než obecný:
       jinak by jedna IP zaplnila strop tabulky a skutečné děti
       by dostávaly board_full (audit směny 18. 12. 2026). */
    boardJoinRateLimit: intFromEnv(e.MINIHY_BOARD_JOIN_RATE_LIMIT, 20, 1, 100000),
    boardJoinWindowMs: intFromEnv(e.MINIHY_BOARD_JOIN_WINDOW_MS, 3600000, 1000, 86400000),
    /* X-Forwarded-For se věří jen při explicitním zapnutí za
       vlastní důvěryhodnou proxy (GPT audit C-20261217-19). */
    trustProxy: e.MINIHY_TRUST_PROXY === "1",
    bodyLimitBytes: 256 * 1024,
    pairingTtlMs: 10 * 60 * 1000,
  };
}

module.exports = { VERSION, SERVER_DIR, fromEnv };
