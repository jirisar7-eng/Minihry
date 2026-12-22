/* Samovy minihry 0.19.3 — klient Synthesis ID (jsdom, mock
   server podle kontraktu backendu fází 2–5). */
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM, VirtualConsole } = require("jsdom");
const HTML = fs.readFileSync(
  path.join(__dirname, "..", "dist", "index.html"), "utf8");
let checks = 0, failures = 0;
function check(name, cond) {
  checks++;
  console.log((cond ? "  OK   " : "  FAIL ") + name);
  if (!cond) failures++;
}
const SHARED = "SYN-SAM-PROFILE-11111111-2222-4333-8444-555555555555";
const calls = [];
let mode = "ok"; /* ok | feature | consent | offline | conflict */
const docs = {};
function resp(status, body) {
  return Promise.resolve({ ok: status < 300, status,
    json: () => Promise.resolve(body) });
}
function mockFetch(url, options) {
  const method = (options && options.method) || "GET";
  const body = options && options.body
    ? JSON.parse(options.body) : null;
  calls.push({ url, method, body,
    auth: options && options.headers &&
      options.headers.Authorization });
  if (mode === "offline") return Promise.reject(new Error("net"));
  if (url.endsWith("/api/v1/id/login")) {
    if (body.clientApp !== "samovy-minihry" ||
        body.password !== "spravne-heslo-123")
      return resp(401, { ok: false, code: "unauthorized" });
    return resp(200, { ok: true, token: "id-token-tajny",
      expiresAt: "2999-01-01T00:00:00.000Z",
      account: { id: "u1", email: body.email,
        emailVerified: true }, familyId: "SYN-ID-FAMILY-x" });
  }
  if (mode === "feature")
    return resp(403, { ok: false, code: "feature_disabled",
      feature: "synthesisId" });
  if (url.endsWith("/api/v1/id/me"))
    return resp(200, { ok: true,
      account: { email: "rodic@example.cz", emailVerified: true },
      familyId: "SYN-ID-FAMILY-x", clientApp: "samovy-minihry",
      consents: { sharedProfiles: { granted: true },
        crossAppUnlock: { granted: true },
        projects: { "samovy-minihry": { sync: true } } },
      projectFlags: { synthesisId: true,
        synthesisIdProfiles: true, crossAppUnlock: true,
        sync: true } });
  if (url.endsWith("/api/v1/id/consents") && method === "GET")
    return resp(200, { ok: true, consents: {
      sharedProfiles: { granted: true },
      crossAppUnlock: { granted: true },
      projects: { "samovy-minihry": { sync: true } } } });
  if (url.includes("/api/v1/id/consents/"))
    return resp(200, { ok: true });
  if (url.endsWith("/api/v1/id/sessions"))
    return resp(200, { ok: true, sessions: [
      { clientApp: "samovy-minihry", deviceLabel: "Mobil",
        current: true },
      { clientApp: "bezpecne-se-samem", deviceLabel: "Tablet",
        current: false } ] });
  if (url.endsWith("/api/v1/id/sessions/revoke-others"))
    return resp(200, { ok: true, revoked: 1 });
  if (url.endsWith("/api/v1/id/change-password"))
    return body.newPassword.length >= 12
      ? resp(200, { ok: true, revokedSessions: 1 })
      : resp(400, { ok: false, code: "validation" });
  if (url.endsWith("/api/v1/id/logout"))
    return resp(200, { ok: true });
  if (url.includes("/api/v1/id/unlocks")) {
    if (mode === "consent")
      return resp(403, { ok: false, code: "consent_required",
        kind: "cross_app_unlock", projectId: "shared" });
    return resp(200, { ok: true, profileId: SHARED, unlocks: [
      { unlockKey: "minihraPocitejObrazky",
        sourceProject: "matematika-se-samem",
        createdAt: "2026-12-17T10:00:00.000Z" } ] });
  }
  const m = url.match(/\/api\/v1\/id\/sync\/([^/]+)\/([^/]+)$/);
  if (m) {
    const key = m[1] + "/" + m[2];
    if (mode === "consent" && m[1] === "samovy-minihry")
      return resp(403, { ok: false, code: "consent_required",
        kind: "sync", projectId: "samovy-minihry" });
    if (method === "GET") {
      if (key === "shared/profiles_core")
        return resp(200, { ok: true, scope: m[1], docKey: m[2],
          version: 3, payload: { records: [
            { id: SHARED, name: "Sdílené dítě",
              ageCategory: "school" } ] } });
      const doc = docs[key];
      if (!doc) return resp(404, { ok: false, code: "not_found" });
      return resp(200, { ok: true, scope: m[1], docKey: m[2],
        version: doc.version, payload: doc.payload });
    }
    if (method === "PUT") {
      const cur = docs[key] || { version: 0, payload: null };
      if (mode === "conflict" && key.endsWith("/progress") &&
          !docs.conflictDone) {
        docs.conflictDone = true;
        docs[key] = { version: 5, payload: { schemaVersion: 1,
          byProfile: { [SHARED]: { games: {
            tukni: { done: 99, variations: {} } } } } } };
        return resp(409, { ok: false, code: "version_conflict",
          version: 5 });
      }
      if (body.baseVersion !== cur.version)
        return resp(409, { ok: false, code: "version_conflict",
          version: cur.version });
      docs[key] = { version: cur.version + 1,
        payload: body.payload };
      return resp(200, { ok: true, scope: m[1], docKey: m[2],
        version: cur.version + 1, applied: true,
        payload: body.payload });
    }
  }
  return resp(404, { ok: false, code: "not_found" });
}
const dom = new JSDOM(HTML, {
  url: "https://example.test/index.html",
  runScripts: "dangerously", pretendToBeVisual: true,
  virtualConsole: new VirtualConsole(),
  beforeParse(window) {
    window.setTimeout = fn => { fn(); return 1; };
    window.clearTimeout = () => {};
    window.scrollTo = () => {};
    Object.defineProperty(window, "crypto",
      { value: require("crypto").webcrypto, configurable: true });
    window.fetch = mockFetch;
    window.localStorage.setItem("samovy-minihry-synthesis-id",
      JSON.stringify({ url: "https://id.example.cz" }));
    window.localStorage.setItem("samovy-minihry-pokrok",
      JSON.stringify({ tukni: 3 }));
  }
});
const w = dom.window, d = w.document, api = w.SAMOVY_MINIHY;
const id = api.synthesisId;
(async () => {
  check("verze 0.19.7 (klient Synthesis ID z 0.19.3)", api.version === "0.19.8");
  check("UI Synthesis ID za PINem existuje",
    !!d.getElementById("id-login") &&
    !!d.getElementById("id-consent-shared_profiles") &&
    !!d.getElementById("id-consent-sync") &&
    !!d.getElementById("id-consent-cross_app_unlock"));
  /* 0.19.7 regresní: formulář ve sloupci + výchozí adresa */
  check("formulář přihlášení ve sloupci (0.19.7)",
    d.getElementById("id-email").closest(".id-form") &&
    d.getElementById("id-password").closest(".id-form") ===
      d.getElementById("id-email").closest(".id-form") &&
    HTML.includes(".id-form{display:flex;flex-direction:column") &&
    HTML.indexOf('for="id-email"') <
      HTML.indexOf('id="id-email"') &&
    HTML.indexOf('for="id-password"') <
      HTML.indexOf('id="id-password"'));
  w.localStorage.removeItem("samovy-minihry-synthesis-id");
  check("pevná adresa serveru, neukazuje se (0.19.7)",
    id.state().url === "https://zachranar.tatovacesta.cz" &&
    !d.getElementById("id-url") &&
    api.strings.cs.pIdTitle === "Účet rodiče (Synthesis ID)" &&
    api.strings.sk.pIdTitle === "Účet rodiča (Synthesis ID)");
  w.localStorage.setItem("samovy-minihry-synthesis-id",
    JSON.stringify({ url: "https://id.example.cz" }));
  check("přihlášení mimo PIN na Domů (0.19.7)",
    !!d.getElementById("id-home-btn") &&
    d.getElementById("id-login").closest("#screen-id") &&
    !d.getElementById("id-login").closest("#screen-parent") &&
    d.getElementById("id-consent-sync")
      .closest("#screen-parent"));
  check("rozcestník seskupený do kategorií (0.19.7)",
    !!api.strings.cs.pCatChild && !!api.strings.sk.pCatAccount &&
    HTML.includes("PARENT_CATEGORIES") &&
    HTML.includes("pmi-id-item") &&
    id.state().url === "https://zachranar.tatovacesta.cz");
  check("bez přihlášení lokální režim",
    !id.state().loggedIn && calls.length === 0);
  let err = null;
  try { await id.login("rodic@example.cz", "spatne"); }
  catch (e) { err = e; }
  check("špatné heslo 401 srozumitelně",
    err && err.status === 401 &&
    id.noteForError(err) === api.strings.cs.pIdBadCredentials);
  await id.login("rodic@example.cz", "spravne-heslo-123");
  check("přihlášení clientApp samovy-minihry",
    id.state().loggedIn &&
    calls.some(c => c.body && c.body.clientApp ===
      "samovy-minihry"));
  check("token není v záloze",
    JSON.stringify(api.backup.make())
      .indexOf("id-token-tajny") < 0);
  const me = await id.me();
  check("me: souhlasy a přepínače",
    me.consents.sharedProfiles.granted &&
    id.consentGranted("sync") &&
    id.consentGranted("cross_app_unlock"));
  const sessions = await id.sessions();
  check("seznam session bez tokenů",
    sessions.sessions.length === 2 &&
    JSON.stringify(sessions).indexOf("id-token") < 0);
  check("odhlásit všude",
    (await id.revokeOthers("spravne-heslo-123")).revoked === 1);
  check("změna hesla",
    (await id.changePassword("spravne-heslo-123",
      "nove-heslo-456789")).ok);
  await id.setConsent("sync", true, true);
  check("souhlas sync s projectId",
    calls.some(c => c.url.endsWith("/consents/sync") &&
      c.body.projectId === "samovy-minihry" &&
      c.body.parentGuardianDeclaration === true));
  const shared = await id.loadSharedProfiles();
  check("sdílené profily bez adresy",
    shared.length === 1 && shared[0].name === "Sdílené dítě" &&
    !("street" in shared[0]) && !("city" in shared[0]));
  const localId = api.profiles.active().id;
  check("mapování až potvrzením rodiče (merge)",
    id.mapProfile(localId, SHARED, "merge") === localId &&
    id.state().mapping[localId] === SHARED);
  const payload = id.progressPayload();
  check("progress payload allowlist tvar",
    payload.byProfile[SHARED].games.tukni.done === 3 &&
    !/pin|token|password|street|city/i
      .test(JSON.stringify(payload)));
  check("app_settings allowlist tvar",
    Array.isArray(id.appSettingsPayload().enabledGames) &&
    !("language" in id.appSettingsPayload()));
  check("family_settings jazyk+klidný režim",
    id.familySettingsPayload().language === "cs" &&
    typeof id.familySettingsPayload().calmMode === "boolean");
  mode = "conflict";
  await id.syncAll();
  check("sync vč. 409 merge monotónní",
    docs["samovy-minihry/progress"].payload
      .byProfile[SHARED].games.tukni.done === 99);
  check("badges a app_settings uložené",
    !!docs["samovy-minihry/badges"] &&
    !!docs["samovy-minihry/app_settings"]);
  check("odemčení přečtené a namapované na hru",
    id.unlockedGames(localId).includes("pocitej"));
  check("fronta po úspěchu prázdná", id.state().queue.length === 0);
  mode = "consent";
  err = null;
  try { await id.syncAll(); } catch (e) { err = e; }
  check("consent_required není chyba sítě",
    err && err.code === "consent_required" &&
    id.noteForError(err) === api.strings.cs.pIdConsentNeeded);
  mode = "feature";
  err = null;
  try { await id.me(); } catch (e) { err = e; }
  check("feature_disabled klidný lokální režim",
    err && err.code === "feature_disabled" &&
    id.noteForError(err) === api.strings.cs.pIdFeatureOff);
  mode = "offline";
  err = null;
  try { await id.syncAll(); } catch (e) { err = e; }
  check("offline: fronta drží položku bez duplikace",
    !!err && id.state().queue.length === 1);
  id.enqueue("sync");
  check("opakované zařazení neduplikuje",
    id.state().queue.length === 1);
  mode = "ok";
  await id.logout();
  check("odhlášení smaže token lokálně", !id.state().loggedIn);
  check("i18n parita CZ/SK",
    Object.keys(api.strings.cs).length ===
    Object.keys(api.strings.sk).length &&
    !!api.strings.sk.pIdTitle);
  console.log("\nPASS " + (checks - failures) +
    " / FAIL " + failures);
  process.exit(failures ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
