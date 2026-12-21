"use strict";
/* HTTP API Samových miniher 0.18.0 (jen Node stdlib).
   Neaktivní server (MINIHY_ACTIVE != 1) vrací kromě GET /healthz
   na vše 404. Aktivace, zapnutí sync/stats v control.json i
   nasazení jsou brány po schválení Jiřího — viz RUNBOOK.md. */
const http = require("http");
const configModule = require("./config");
const { Store } = require("./store");
const { loadCatalog } = require("./katalog");
const { loadControl } = require("./control");
const {
  ApiError,
  bad,
  assertNoForbiddenFields,
  requireObject,
  onlyKeys,
  requireBoolean,
  requireString,
  requireDeviceId,
  iso,
  validateSyncDocument,
} = require("./validace");
const auth = require("./auth");
const { RateLimiter } = require("./rate-limit");
const { mergeDocuments } = require("./sync-merge");
const { recordCompleted, statsSummary } = require("./statistiky");
const tabulka = require("./tabulka");

const ROUTES = {
  "/healthz": ["GET"],
  "/v1/control": ["GET"],
  "/v1/families": ["POST"],
  "/v1/pairing-codes": ["POST"],
  "/v1/pair": ["POST"],
  "/v1/games/start": ["POST"],
  "/v1/sync": ["GET", "PUT"],
  "/v1/consent": ["POST"],
  "/v1/export": ["GET"],
  "/v1/family": ["DELETE"],
  "/v1/stats": ["GET", "POST"],
  "/v1/leaderboard": ["GET", "POST", "PUT", "DELETE"],
  "/v1/leaderboard/points": ["POST"],
};

function clientIp(req, cfg) {
  const remote = (req.socket && req.socket.remoteAddress) || "unknown";
  if (!cfg.trustProxy) return remote;
  const xff = req.headers && req.headers["x-forwarded-for"];
  const first = typeof xff === "string" ? xff.split(",")[0].trim() : "";
  return /^[0-9a-fA-F:.]{3,45}$/.test(first) ? first : remote;
}
function createApp(options) {
  const opts = options || {};
  const cfg = Object.assign({}, configModule.fromEnv({}), opts.config || {}, opts);
  delete cfg.config;
  delete cfg.now;
  const now = typeof opts.now === "function" ? opts.now : () => Date.now();
  const catalog = loadCatalog(cfg.catalogFile);
  const store = new Store(cfg.dataFile);
  const generalLimiter = new RateLimiter(cfg.rateLimit, cfg.rateWindowMs);
  const pairLimiter = new RateLimiter(cfg.pairRateLimit, cfg.rateWindowMs);
  const boardJoinLimiter = new RateLimiter(
    cfg.boardJoinRateLimit || 20, cfg.boardJoinWindowMs || 3600000);

  function control() {
    return loadControl(cfg.controlFile, catalog);
  }

  function sendJson(req, res, status, body, extraHeaders) {
    const payload = JSON.stringify(body);
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(payload),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      "Cross-Origin-Resource-Policy": "same-site",
    };
    // CORS jen pro přesně nastavený origin, nikdy wildcard.
    if (cfg.corsOrigin && req.headers.origin === cfg.corsOrigin) {
      headers["Access-Control-Allow-Origin"] = cfg.corsOrigin;
      headers["Vary"] = "Origin";
    }
    Object.assign(headers, extraHeaders || {});
    res.writeHead(status, headers);
    res.end(payload);
  }

  function sendError(req, res, err) {
    const status = err && err.status ? err.status : 500;
    if (status >= 500 && !(err && err.code === "control_unavailable")) {
      console.error("minihy server error:", err && err.stack ? err.stack : err);
    }
    sendJson(req, res, status, {
      error: (err && err.code) || "internal_error",
      message:
        status >= 500 && !(err && err.code === "control_unavailable")
          ? "Interní chyba serveru"
          : err.message,
    });
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      let tooLarge = false;
      req.on("data", (chunk) => {
        total += chunk.length;
        if (total > cfg.bodyLimitBytes) {
          tooLarge = true;
          chunks.length = 0;
          if (total > cfg.bodyLimitBytes * 8) req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => {
        if (tooLarge) {
          reject(new ApiError(413, "body_too_large", "Tělo přesahuje limit 256 KiB"));
          return;
        }
        const text = Buffer.concat(chunks).toString("utf8");
        if (text.trim() === "") {
          resolve(null);
          return;
        }
        const contentType = String(req.headers["content-type"] || "");
        if (!contentType.toLowerCase().includes("application/json")) {
          reject(new ApiError(415, "unsupported_media_type", "Očekává se application/json"));
          return;
        }
        let parsed;
        try {
          parsed = JSON.parse(text);
        } catch (err) {
          reject(new ApiError(400, "invalid_json", "Tělo není platný JSON"));
          return;
        }
        try {
          assertNoForbiddenFields(parsed);
        } catch (err) {
          reject(err);
          return;
        }
        resolve(parsed);
      });
      req.on("error", reject);
    });
  }

  function bearerToken(req) {
    const header = req.headers.authorization;
    if (typeof header !== "string") return null;
    const match = /^Bearer\s+(\S+)$/.exec(header.trim());
    return match ? match[1] : null;
  }

  function requireAuth(req) {
    const found = auth.findDeviceByToken(store.data, bearerToken(req));
    if (!found) throw new ApiError(401, "unauthorized", "Chybí nebo neplatí device token");
    return found; // {family, device}; token je vázaný na rodinu+zařízení
  }

  function requireSyncEnabled(ctrl) {
    if (!ctrl.sync) {
      throw new ApiError(403, "sync_disabled", "Synchronizace je v Controlu vypnutá");
    }
  }

  function publicFamily(family) {
    return {
      familyId: family.familyId,
      createdAt: family.createdAt,
      updatedAt: family.updatedAt,
      consentSync: family.consentSync,
      consentStats: family.consentStats,
      devices: Object.values(family.devices).map((d) => ({
        deviceId: d.deviceId,
        createdAt: d.createdAt,
      })),
      document: family.document || null,
    };
  }

  async function handle(req, res) {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = url.pathname;

    if (pathname === "/healthz") {
      if (req.method !== "GET") throw new ApiError(405, "method_not_allowed", "Jen GET");
      sendJson(req, res, 200, { ok: true, version: cfg.version, active: cfg.active });
      return;
    }

    // Výchozí stav: projekt je prepared/neaktivní, veřejné API neexistuje.
    if (!cfg.active) throw new ApiError(404, "not_found", "Nenalezeno");

    const ip = clientIp(req, cfg);
    const rate = generalLimiter.check(ip, now());
    if (!rate.allowed) {
      sendJson(
        req, res, 429,
        { error: "rate_limited", message: "Příliš mnoho požadavků" },
        { "Retry-After": String(rate.retryAfterSec) }
      );
      return;
    }

    if (req.method === "OPTIONS") {
      if (cfg.corsOrigin && req.headers.origin === cfg.corsOrigin) {
        res.writeHead(204, {
          "Access-Control-Allow-Origin": cfg.corsOrigin,
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Max-Age": "600",
          Vary: "Origin",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        res.end();
        return;
      }
      throw new ApiError(404, "not_found", "Nenalezeno");
    }

    const allowedMethods = ROUTES[pathname];
    if (!allowedMethods) throw new ApiError(404, "not_found", "Nenalezeno");
    if (!allowedMethods.includes(req.method)) {
      sendJson(
        req, res, 405,
        { error: "method_not_allowed", message: "Metoda není povolená" },
        { Allow: allowedMethods.join(", ") }
      );
      return;
    }

    const body =
      req.method === "POST" || req.method === "PUT" ? await readBody(req) : null;
    const nowMs = now();

    if (pathname === "/v1/control" && req.method === "GET") {
      const ctrl = control();
      sendJson(req, res, 200, {
        project: "samovy-minihry",
        catalogId: catalog.projectCatalogId,
        status: "prepared",
        version: cfg.version,
        active: cfg.active,
        games: ctrl.games,
        variations: ctrl.variations,
        ages: ctrl.ages,
        sync: ctrl.sync,
        stats: ctrl.stats,
        leaderboard: ctrl.leaderboard,
      });
      return;
    }

    if (pathname === "/v1/families") {
      const ctrl = control();
      requireSyncEnabled(ctrl);
      requireObject(body);
      onlyKeys(body, ["deviceId", "consentSync", "consentStats"]);
      const deviceId = requireDeviceId(body.deviceId);
      if (body.consentSync !== true) {
        throw bad("consentSync musí být true (rodina vzniká jen se souhlasem se synchronizací)");
      }
      const consentStats = requireBoolean(body.consentStats, "consentStats");
      if (auth.findFamilyByDeviceId(store.data, deviceId)) {
        throw new ApiError(409, "device_already_registered", "Zařízení už patří do rodiny");
      }
      const deviceToken = auth.newDeviceToken();
      const family = {
        familyId: auth.newFamilyId(),
        createdAt: iso(nowMs),
        updatedAt: iso(nowMs),
        consentSync: true,
        consentStats,
        devices: {
          [deviceId]: {
            deviceId,
            tokenHash: auth.sha256Hex(deviceToken),
            createdAt: iso(nowMs),
          },
        },
        document: null,
      };
      store.data.families[family.familyId] = family;
      store.save();
      // deviceToken se vrací jen tady a jen jednou; uložený je hash.
      sendJson(req, res, 201, {
        familyId: family.familyId,
        deviceId,
        deviceToken,
        consentSync: true,
        consentStats,
      });
      return;
    }

    if (pathname === "/v1/pairing-codes") {
      const { family } = requireAuth(req);
      requireSyncEnabled(control());
      if (body !== null) {
        requireObject(body);
        onlyKeys(body, []);
      }
      // Jedna živá kódová pozvánka na rodinu: staré nepoužité rušíme.
      for (const [hash, entry] of Object.entries(store.data.pairingCodes)) {
        if (entry.familyId === family.familyId) delete store.data.pairingCodes[hash];
      }
      const code = auth.makePairingCode();
      const expiresAtMs = nowMs + cfg.pairingTtlMs;
      store.data.pairingCodes[auth.pairingCodeHash(auth.normalizePairingCode(code))] = {
        familyId: family.familyId,
        createdAt: iso(nowMs),
        expiresAt: iso(expiresAtMs),
      };
      store.save();
      sendJson(req, res, 201, {
        code,
        expiresAt: iso(expiresAtMs),
        expiresInSeconds: Math.round(cfg.pairingTtlMs / 1000),
      });
      return;
    }

    if (pathname === "/v1/pair") {
      const pairRate = pairLimiter.check(ip, nowMs);
      if (!pairRate.allowed) {
        sendJson(
          req, res, 429,
          { error: "rate_limited", message: "Příliš mnoho pokusů o párování" },
          { "Retry-After": String(pairRate.retryAfterSec) }
        );
        return;
      }
      requireObject(body);
      onlyKeys(body, ["code", "deviceId"]);
      const deviceId = requireDeviceId(body.deviceId);
      requireString(body.code, "code", 32);
      requireSyncEnabled(control());
      const normalized = auth.normalizePairingCode(body.code);
      const hash = normalized ? auth.pairingCodeHash(normalized) : null;
      const entry = hash ? store.data.pairingCodes[hash] : null;
      const family = entry ? store.data.families[entry.familyId] : null;
      if (!entry || !family || Date.parse(entry.expiresAt) <= nowMs) {
        if (entry && Date.parse(entry.expiresAt) <= nowMs) {
          delete store.data.pairingCodes[hash];
          store.save();
        }
        // Špatný, expirovaný i použitý kód vypadají stejně: 401.
        throw new ApiError(401, "invalid_pairing_code", "Párovací kód neplatí");
      }
      const owner = auth.findFamilyByDeviceId(store.data, deviceId);
      if (owner && owner.familyId !== family.familyId) {
        throw new ApiError(409, "device_already_registered", "Zařízení už patří do jiné rodiny");
      }
      delete store.data.pairingCodes[hash]; // jednorázový
      const deviceToken = auth.newDeviceToken();
      family.devices[deviceId] = {
        deviceId,
        tokenHash: auth.sha256Hex(deviceToken),
        createdAt:
          family.devices[deviceId] && family.devices[deviceId].createdAt
            ? family.devices[deviceId].createdAt
            : iso(nowMs),
      };
      family.updatedAt = iso(nowMs);
      store.save();
      sendJson(req, res, 200, { familyId: family.familyId, deviceId, deviceToken });
      return;
    }

    if (pathname === "/v1/games/start") {
      requireAuth(req);
      const ctrl = control();
      requireObject(body);
      onlyKeys(body, ["gameId", "variationCatalogId", "age"]);
      const gameId = requireString(body.gameId, "gameId", 64);
      const age = requireString(body.age, "age", 16);
      if (!catalog.games.has(gameId)) {
        throw new ApiError(404, "unknown_game", "Neznámá hra: " + gameId);
      }
      if (!catalog.ageIds.includes(age)) {
        throw bad("age musí být jedna z " + catalog.ageIds.join(", "));
      }
      let variationCatalogId = null;
      if (body.variationCatalogId !== undefined && body.variationCatalogId !== null) {
        variationCatalogId = requireString(body.variationCatalogId, "variationCatalogId", 128);
        const known = catalog.variations.get(variationCatalogId);
        if (!known || known.gameId !== gameId) {
          throw bad("Neznámá variace pro hru " + gameId + ": " + variationCatalogId);
        }
      }
      if (!ctrl.sync) {
        throw new ApiError(403, "sync_disabled", "Synchronizace je v Controlu vypnutá");
      }
      if (ctrl.games[gameId] === false) {
        throw new ApiError(403, "game_disabled", "Hra je vypnutá: " + gameId);
      }
      if (variationCatalogId && ctrl.variations[variationCatalogId] === false) {
        throw new ApiError(403, "variation_disabled", "Variace je vypnutá: " + variationCatalogId);
      }
      if (ctrl.ages[age] === false) {
        throw new ApiError(403, "age_disabled", "Věková kategorie je vypnutá: " + age);
      }
      sendJson(req, res, 200, { allowed: true, gameId, variationCatalogId, age });
      return;
    }

    if (pathname === "/v1/sync" && req.method === "GET") {
      const { family } = requireAuth(req);
      requireSyncEnabled(control());
      if (!family.consentSync) {
        throw new ApiError(403, "consent_required", "Chybí souhlas se synchronizací");
      }
      sendJson(req, res, 200, { document: family.document || null });
      return;
    }

    if (pathname === "/v1/sync" && req.method === "PUT") {
      const { family } = requireAuth(req);
      const ctrl = control();
      requireSyncEnabled(ctrl);
      if (!family.consentSync) {
        throw new ApiError(403, "consent_required", "Chybí souhlas se synchronizací");
      }
      requireObject(body);
      onlyKeys(body, ["document"]);
      const incoming = validateSyncDocument(body.document, catalog, ctrl, nowMs);
      family.document = mergeDocuments(family.document || null, incoming);
      family.updatedAt = iso(nowMs);
      store.save();
      sendJson(req, res, 200, { document: family.document });
      return;
    }

    if (pathname === "/v1/consent") {
      const { family } = requireAuth(req);
      requireObject(body);
      onlyKeys(body, ["consentSync", "consentStats"]);
      const consentSync = requireBoolean(body.consentSync, "consentSync");
      const consentStats = requireBoolean(body.consentStats, "consentStats");
      family.consentSync = consentSync;
      family.consentStats = consentStats;
      if (!consentSync) family.document = null; // odvolání maže sync dokument
      family.updatedAt = iso(nowMs);
      store.save();
      sendJson(req, res, 200, { consentSync, consentStats });
      return;
    }

    if (pathname === "/v1/export") {
      const { family } = requireAuth(req);
      // Export nikdy neobsahuje hashe tokenů ani párovacích kódů.
      sendJson(req, res, 200, publicFamily(family));
      return;
    }

    if (pathname === "/v1/family" && req.method === "DELETE") {
      const { family } = requireAuth(req);
      for (const [hash, entry] of Object.entries(store.data.pairingCodes)) {
        if (entry.familyId === family.familyId) delete store.data.pairingCodes[hash];
      }
      delete store.data.families[family.familyId];
      store.save();
      sendJson(req, res, 200, { ok: true, deleted: true });
      return;
    }

    if (pathname === "/v1/leaderboard" || pathname === "/v1/leaderboard/points") {
      const ctrl = control();
      if (!ctrl.leaderboard) {
        throw new ApiError(403, "leaderboard_disabled", "Tabulka je v Controlu vypnutá");
      }
      const week = tabulka.weekKey(nowMs);
      if (pathname === "/v1/leaderboard" && req.method === "GET") {
        const age = url.searchParams.get("age") || "";
        if (!catalog.ageIds.includes(age)) throw bad("age musí být věková kategorie");
        let ownId = null;
        const pk = url.searchParams.get("profileKey");
        if (pk) ownId = tabulka.entryId(tabulka.requireProfileKey(pk));
        sendJson(req, res, 200, tabulka.boardView(store.data, age, week, ownId));
        return;
      }
      if (pathname === "/v1/leaderboard" && req.method === "DELETE") {
        const pk = url.searchParams.get("profileKey");
        const e = tabulka.requireEntry(store.data, pk, bearerToken(req));
        delete tabulka.ensureBoard(store.data).entries[e.id];
        store.save();
        sendJson(req, res, 200, { ok: true, deleted: true });
        return;
      }
      requireObject(body);
      if (pathname === "/v1/leaderboard/points") {
        onlyKeys(body, ["profileKey", "gameId"]);
        const out = tabulka.addPoints(store.data,
          Object.assign({}, body, { token: bearerToken(req) }), catalog, nowMs);
        store.save();
        sendJson(req, res, 200, out);
        return;
      }
      if (req.method === "POST") {
        // Založení záznamu je bez přihlášení: vlastní přísnější
        // limit per IP proti zaplnění tabulky falešnými záznamy.
        const joinRate = boardJoinLimiter.check(ip, nowMs);
        if (!joinRate.allowed) {
          sendJson(
            req, res, 429,
            { error: "rate_limited", message: "Příliš mnoho nových záznamů tabulky" },
            { "Retry-After": String(joinRate.retryAfterSec) }
          );
          return;
        }
        onlyKeys(body, ["profileKey", "age", "nickname", "lang"]);
        const out = tabulka.joinBoard(store.data, body, catalog, nowMs,
          bearerToken(req), cfg.boardMaxEntries);
        store.save();
        sendJson(req, res, out.created ? 201 : 200, out);
        return;
      }
      if (req.method === "PUT") {
        onlyKeys(body, ["profileKey", "nickname", "age"]);
        const e = tabulka.requireEntry(store.data, body.profileKey, bearerToken(req));
        if (body.nickname !== undefined) e.nickname = tabulka.cleanNickname(body.nickname);
        if (body.age !== undefined) {
          if (!catalog.ageIds.includes(body.age)) throw bad("age musí být věková kategorie");
          e.age = body.age;
        }
        e.updatedAt = iso(nowMs);
        store.save();
        sendJson(req, res, 200, { entry: { nickname: e.nickname, age: e.age,
          points: e.pointsByWeek[week] || 0 } });
        return;
      }
    }

    if (pathname === "/v1/stats" && req.method === "POST") {
      const ctrl = control();
      if (!ctrl.stats) {
        throw new ApiError(403, "stats_disabled", "Statistiky jsou v Controlu vypnuté");
      }
      requireObject(body);
      // Jakékoli ID zařízení/rodiny je neznámé pole -> 422.
      onlyKeys(body, ["gameId", "event"]);
      const gameId = requireString(body.gameId, "gameId", 64);
      if (!catalog.games.has(gameId)) throw bad("Neznámá hra: " + gameId);
      if (body.event !== "completed") throw bad('event musí být "completed"');
      recordCompleted(store.data, gameId);
      store.save();
      sendJson(req, res, 200, { ok: true });
      return;
    }

    if (pathname === "/v1/stats" && req.method === "GET") {
      if (!cfg.adminToken) throw new ApiError(404, "not_found", "Nenalezeno");
      const token = bearerToken(req);
      if (!token || !auth.timingSafeEqualText(token, cfg.adminToken)) {
        throw new ApiError(401, "unauthorized", "Chybí nebo neplatí admin token");
      }
      sendJson(req, res, 200, statsSummary(store.data, catalog));
      return;
    }

    throw new ApiError(404, "not_found", "Nenalezeno");
  }

  const handler = (req, res) => {
    handle(req, res).catch((err) => {
      if (!res.headersSent) sendError(req, res, err);
      else res.end();
    });
  };
  handler.config = cfg;
  handler.catalog = catalog;
  handler.store = store;
  return handler;
}

function createServer(options) {
  return http.createServer(createApp(options));
}

module.exports = { createApp, createServer };
