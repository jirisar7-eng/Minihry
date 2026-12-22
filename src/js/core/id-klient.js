/* Samovy minihry 0.19.8 — klient Synthesis ID (modul).
   Přihlášení rodiče e-mail+heslo přes /api/v1/id/* s
   clientApp samovy-minihry. Kontrakt Účtu rodiče
   18. 12. 2026: zapomenuté heslo a ověření e-mailu znovu
   bez PINu, obnova PINu čerstvým heslem, export účtu bez
   údajů Sama, smazání celého účtu přes v1, odhlásit všude,
   věta o registraci podle přepínače /api/features.
   Registrační formulář v Minihrách nevzniká.
   Bez přihlášení hry fungují dál jen lokálně; žádná adresa
   serveru = žádné požadavky.
   Uložení session (rozhodnutí 17. 12. 2026): Bearer token jen
   v localStorage aplikace (klíč níže). V APK je WebView dom
   storage v soukromém úložišti aplikace, allowBackup=false,
   jiné aplikace k němu nemají přístup a token není v záloze
   ani v žádném synchronizovaném dokumentu. Nativní bridge do
   Android Keystore by rozšířil útočnou plochu WebView
   (JS rozhraní), proto se pro pilot nepoužívá; rozhodnutí
   přehodnotit před veřejným vydáním. PIN, hesla ani tokeny
   se nikdy nesynchronizují. */
var ID_STATE_KEY = "samovy-minihry-synthesis-id";
var ID_CLIENT_APP = "samovy-minihry";
/* 0.19.7: adresa serveru účtu rodiče je pevná a rodiči se
   neukazuje (jednotná rodičovská sekce). Dříve uložená jiná
   adresa se ignoruje. Samotná adresa nic neposílá; požadavky
   jdou až po přihlášení rodiče. */
var ID_DEFAULT_URL = "https://zachranar.tatovacesta.cz";
function idState() {
  var v = storeGetObj(ID_STATE_KEY);
  return {
    url: ID_DEFAULT_URL,
    token: typeof v.token === "string" ? v.token : "",
    expiresAt: typeof v.expiresAt === "string" ? v.expiresAt : "",
    email: typeof v.email === "string" ? v.email : "",
    emailVerified: typeof v.emailVerified === "boolean"
      ? v.emailVerified : null,
    familyId: typeof v.familyId === "string" ? v.familyId : "",
    mapping: isPlainObject(v.mapping) ? v.mapping : {},
    versions: isPlainObject(v.versions) ? v.versions : {},
    queue: Array.isArray(v.queue) ? v.queue : [],
    unlocks: isPlainObject(v.unlocks) ? v.unlocks : {},
    consents: isPlainObject(v.consents) ? v.consents : null,
    flags: isPlainObject(v.flags) ? v.flags : null,
    sharedProfiles: Array.isArray(v.sharedProfiles)
      ? v.sharedProfiles : []
  };
}
function saveIdState(st) { storeSet(ID_STATE_KEY, st); }
function idLoggedIn(st) {
  st = st || idState();
  if (!st.token || !validServerUrl(st.url)) return false;
  if (st.expiresAt && Date.parse(st.expiresAt) <= Date.now())
    return false;
  return true;
}
/* Chyba s kódem serveru, aby UI rozlišilo feature_disabled a
   consent_required od výpadku sítě (klidný lokální režim). */
function idError(status, body) {
  var e = new Error("id http " + status);
  e.status = status;
  e.code = body && typeof body.code === "string" ? body.code : "";
  e.kind = body && typeof body.kind === "string" ? body.kind : "";
  e.feature = body && typeof body.feature === "string"
    ? body.feature : "";
  e.body = body || {};
  return e;
}
function idFetch(path, options) {
  var st = idState();
  options = options || {};
  options.headers = { "Content-Type": "application/json" };
  if (options.token)
    options.headers.Authorization = "Bearer " + options.token;
  else if (st.token && !options.noAuth)
    options.headers.Authorization = "Bearer " + st.token;
  delete options.noAuth;
  delete options.token;
  return fetch(st.url.replace(/\/+$/, "") + path, options)
    .then(function (r) {
      return r.json().catch(function () { return {}; })
        .then(function (body) {
          if (!r.ok) throw idError(r.status, body);
          return body;
        });
    });
}
function idNoteForError(e) {
  if (e && e.code === "feature_disabled") return t("pIdFeatureOff");
  if (e && e.code === "consent_required")
    return t("pIdConsentNeeded");
  if (e && e.code === "email_not_verified")
    return t("pIdEmailNotVerified");
  if (e && e.code === "account_locked") {
    var wait = e.body && Number(e.body.retryAfterSeconds);
    return wait > 0 ? tf("pIdLockedWait", { s: Math.ceil(wait) })
      : t("pIdLocked");
  }
  if (e && e.code === "reauth_required")
    return t("pIdPasswordNeeded");
  if (e && e.code === "confirm_email_required")
    return t("pIdDeleteEmailMismatch");
  if (e && e.status === 401) return t("pIdBadCredentials");
  return t("pIdNetwork");
}
function idLogin(email, password) {
  var st = idState();
  return idFetch("/api/v1/id/login", {
    method: "POST", noAuth: true,
    body: JSON.stringify({
      email: email, password: password,
      clientApp: ID_CLIENT_APP, deviceId: ensureSyncIds(),
      deviceLabel: "Samovy minihry"
    })
  }).then(function (r) {
    st = idState();
    st.token = r.token || "";
    st.expiresAt = r.expiresAt || "";
    st.email = r.account && r.account.email ? r.account.email : email;
    st.emailVerified = r.account &&
      typeof r.account.emailVerified === "boolean"
      ? r.account.emailVerified : null;
    st.familyId = r.familyId || "";
    saveIdState(st);
    return r;
  });
}
function idClearLocalSession() {
  var st = idState();
  st.token = ""; st.expiresAt = ""; st.email = "";
  st.emailVerified = null;
  st.familyId = ""; st.consents = null; st.flags = null;
  saveIdState(st);
}
function idLogout() {
  var st = idState();
  var done = idClearLocalSession;
  if (!st.token || !validServerUrl(st.url)) {
    done(); return Promise.resolve({ ok: true });
  }
  return idFetch("/api/v1/id/logout", { method: "POST" })
    .then(function (r) { done(); return r; })
    .catch(function () { done(); return { ok: true }; });
}
function idMe() {
  return idFetch("/api/v1/id/me", { method: "GET" })
    .then(function (r) {
      var st = idState();
      if (r.account && r.account.email) st.email = r.account.email;
      if (r.account &&
          typeof r.account.emailVerified === "boolean")
        st.emailVerified = r.account.emailVerified;
      if (r.familyId) st.familyId = r.familyId;
      st.consents = r.consents || st.consents;
      st.flags = r.projectFlags || r.flags || st.flags;
      saveIdState(st);
      return r;
    });
}
function idSessions() {
  return idFetch("/api/v1/id/sessions", { method: "GET" });
}
function idRevokeOthers(password) {
  return idFetch("/api/v1/id/sessions/revoke-others", {
    method: "POST", body: JSON.stringify({ password: password })
  });
}
function idChangePassword(currentPassword, newPassword) {
  return idFetch("/api/v1/id/change-password", {
    method: "POST",
    body: JSON.stringify({
      currentPassword: currentPassword, newPassword: newPassword
    })
  });
}
function idConsents() {
  return idFetch("/api/v1/id/consents", { method: "GET" })
    .then(function (r) {
      var st = idState();
      st.consents = r.consents || r;
      saveIdState(st);
      return r;
    });
}
/* Souhlas: shared_profiles a cross_app_unlock jsou společné,
   sync patří projektu samovy-minihry. Odvolání maže na serveru
   jen data daného rozsahu; lokální data klient nemaže. */
function idSetConsent(kind, granted, guardian) {
  var body = {
    granted: !!granted,
    consentVersion: "synthesis-id-2026-12-17",
    language: lang, country: lang === "sk" ? "SK" : "CZ",
    parentGuardianDeclaration: !!guardian
  };
  if (kind === "sync") body.projectId = ID_CLIENT_APP;
  return idFetch("/api/v1/id/consents/" + kind, {
    method: "PUT", body: JSON.stringify(body)
  }).then(function (r) { return idConsents().then(function () {
    return r;
  }); });
}
function idConsentGranted(kind, st) {
  st = st || idState();
  var c = st.consents;
  if (!isPlainObject(c)) return false;
  if (kind === "shared_profiles")
    return !!(c.sharedProfiles && c.sharedProfiles.granted);
  if (kind === "cross_app_unlock")
    return !!(c.crossAppUnlock && c.crossAppUnlock.granted);
  if (kind === "sync")
    return !!(c.projects && c.projects[ID_CLIENT_APP] &&
      c.projects[ID_CLIENT_APP].sync);
  return false;
}

/* Zapomenuté heslo a ověření e-mailu znovu: staré endpointy
   bez clientApp, bez PINu, odpověď serveru je neutrální
   (neprozradí, jestli účet existuje). */
function idResetRequest(email) {
  return idFetch("/api/auth/reset-request", {
    method: "POST", noAuth: true,
    body: JSON.stringify({ email: email })
  });
}
function idResendVerification(email) {
  return idFetch("/api/auth/resend-verification", {
    method: "POST", noAuth: true,
    body: JSON.stringify({ email: email })
  });
}
/* Věta o registraci podle přepínače registration; stav jde
   zjistit bez přihlášení. Chyba/offline = zavřeno (fail-closed
   text, žádný formulář se neslibuje). */
var idRegistrationCache = null;
function idRegistrationOpen() {
  if (idRegistrationCache !== null)
    return Promise.resolve(idRegistrationCache);
  return idFetch("/api/features", { method: "GET", noAuth: true })
    .then(function (r) {
      idRegistrationCache = !!(r.flags && r.flags.registration);
      return idRegistrationCache;
    }).catch(function () { return false; });
}
/* Odhlásit všude včetně tohoto zařízení: nejdřív ostatní
   (s heslem), pak toto. Když druhý krok selže, ostatní už
   jsou odhlášená a lokální session se stejně smaže. */
function idLogoutEverywhere(password) {
  return idRevokeOthers(password).then(function () {
    return idLogout();
  });
}
/* Export přes v1: session Miniher záměrně nedostane scope
   Bezpečně se Samem (adresa, krizová karta), proto pravdivý
   název v UI. Reauth heslem, dostupné i při vypnutých
   přepínačích. */
function idExportAccount(password) {
  return idFetch("/api/v1/id/account/export", {
    method: "POST", body: JSON.stringify({ password: password })
  });
}
/* Smazání celého účtu přes v1 (Jiří 18. 12. 2026: ve všech
   třech aplikacích): reauth heslem + opsání e-mailu; 409
   organization_admin_last vyžaduje druhé výslovné potvrzení
   s confirmOrganizationWithoutAdmin. Po úspěchu se lokální
   session smaže, data zařízení zůstávají. */
function idDeleteAccount(password, confirmEmail, confirmOrg) {
  var body = { password: password, confirmEmail: confirmEmail };
  if (confirmOrg) body.confirmOrganizationWithoutAdmin = true;
  return idFetch("/api/v1/id/account/delete", {
    method: "POST", body: JSON.stringify(body)
  }).then(function (r) {
    idClearLocalSession();
    return r;
  });
}
/* Obnova PINu čerstvým heslem: nové přihlášení e-mail+heslo
   (ne jen platná session), stará session se odhlásí. Zámek
   účtu hlásí dobu čekání přes retryAfterSeconds. */
function idLoginFresh(email, password) {
  var oldToken = idState().token;
  return idLogin(email, password).then(function (r) {
    if (oldToken && oldToken !== idState().token)
      return idFetch("/api/v1/id/logout", {
        method: "POST", token: oldToken
      }).catch(function () { return null; })
        .then(function () { return r; });
    return r;
  });
}
