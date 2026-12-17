/* Samovy minihry 0.14.0 — Synthesis Control: klientský rámec
   (modul, skládá scripts/build.js).
   Registrace projektu, přepínače a párování jsou zatím jen lokální
   příprava: žádný server není připojený, nic se nikam neposílá.
   Přepínače z náhledu Controlu jsou ale vynucené v logice stejně,
   jako později budou ty ze serveru: vypnutá hra/variace/věková
   kategorie se nespustí žádnou cestou (karta, ?hra=, Překvap mě,
   Hrát znovu, stará záložka). PIN se nikdy nesynchronizuje. */
var CONTROL_PROJECT = {
  projectId: "samovy-minihry",
  catalogId: "SYN-MINIHY",
  name: { cs: "Samovy minihry", sk: "Samove minihry" },
  registrationSchema: "synthesis-control-project/1",
  serverConnected: false, /* aktivace až po schválení */
};
var CONTROL_KEY = "samovy-minihry-control-nahled";
var PAIRING_KEY = "samovy-minihry-parovani";
function sanitizeControl(v) {
  var out = { schema: 1, games: {}, variations: {}, ages: {},
              consentSync: false, consentStats: false };
  if (!isPlainObject(v)) return out;
  if (isPlainObject(v.games)) GAMES.forEach(function (g) {
    if (v.games[g.id] === false) out.games[g.id] = false;
  });
  if (isPlainObject(v.variations)) GAMES.forEach(function (g) {
    (VARIATIONS[g.id] || []).forEach(function (vr) {
      var cid = variationCatalogId(g.id, vr.id);
      if (v.variations[cid] === false) out.variations[cid] = false;
    });
  });
  if (isPlainObject(v.ages)) AGE_IDS.forEach(function (a) {
    if (v.ages[a] === false) out.ages[a] = false;
  });
  out.consentSync = v.consentSync === true;
  out.consentStats = v.consentStats === true;
  return out;
}
function controlConfig() {
  return sanitizeControl(storeGetObj(CONTROL_KEY));
}
function saveControlConfig(cfg) {
  storeSet(CONTROL_KEY, sanitizeControl(cfg));
}
function controlAllowsGame(id) {
  return controlConfig().games[id] !== false;
}
function controlAllowsVariation(gameId, varId) {
  if (!varId) return true;
  return controlConfig().variations[variationCatalogId(gameId, varId)] !== false;
}
function controlAllowsAge(a) {
  return controlConfig().ages[a] !== false;
}
function controlAllowedVariations(gameId) {
  return (VARIATIONS[gameId] || []).filter(function (v) {
    return controlAllowsVariation(gameId, v.id);
  });
}
/* Párovací kód: 8 znaků + kontrolní znak, platnost 10 minut.
   Lokální příprava — kód ověřuje jen formát a kontrolní součet
   v tomto zařízení; skutečné párování zařízení přijde se serverem.
   Kód je tajemství jako heslo, ukazuje se jen za PINem. */
var PAIRING_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function pairingChecksum(body) {
  var s = 0;
  for (var i = 0; i < body.length; i++)
    s = (s * 31 + PAIRING_ALPHABET.indexOf(body[i]) + 7) % 997;
  return PAIRING_ALPHABET[s % PAIRING_ALPHABET.length];
}
function makePairingCode(familyId, now) {
  var seed = String(familyId || "") + "|" + now + "|" + Math.random();
  var h1 = 2166136261, h2 = 42424242, i, c;
  for (i = 0; i < seed.length; i++) {
    c = seed.charCodeAt(i);
    h1 = ((h1 ^ c) * 16777619) >>> 0;
    h2 = ((h2 * 33) ^ c) >>> 0;
  }
  var body = "";
  var x = h1, y = h2;
  for (i = 0; i < 8; i++) {
    x = (x * 1103515245 + 12345) >>> 0;
    y = (y * 22695477 + 1) >>> 0;
    body += PAIRING_ALPHABET[((x ^ y) >>> 0) % PAIRING_ALPHABET.length];
  }
  return body.slice(0, 4) + "-" + body.slice(4) + "-" + pairingChecksum(body);
}
function validPairingCode(code) {
  if (typeof code !== "string") return false;
  var clean = code.toUpperCase().replace(/[\s-]/g, "");
  if (clean.length !== 9) return false;
  for (var i = 0; i < clean.length; i++)
    if (PAIRING_ALPHABET.indexOf(clean[i]) < 0) return false;
  return pairingChecksum(clean.slice(0, 8)) === clean[8];
}
function pairingState() {
  var v = storeGetObj(PAIRING_KEY);
  return {
    code: typeof v.code === "string" ? v.code : null,
    expiresAt: typeof v.expiresAt === "number" ? v.expiresAt : 0,
    pairedLocalAt: typeof v.pairedLocalAt === "number" ? v.pairedLocalAt : 0
  };
}
function renderControl() {
  var cfg = controlConfig();
  var offGames = Object.keys(cfg.games).length;
  var offVars = Object.keys(cfg.variations).length;
  var offAges = Object.keys(cfg.ages).length;
  $("control-project").textContent =
    CONTROL_PROJECT.name[lang] + " · " + CONTROL_PROJECT.catalogId;
  $("control-state").textContent = t("pControlState");
  $("control-switches").textContent = tf("pControlSwitches",
    { games: offGames, variations: offVars, ages: offAges });
  [["control-consent-sync", cfg.consentSync],
   ["control-consent-stats", cfg.consentStats]].forEach(function (pair) {
    var b = $(pair[0]);
    b.className = "toggle" + (pair[1] ? " on" : "");
    b.textContent = pair[1] ? t("gameOn") : t("gameOff");
    b.setAttribute("aria-pressed", pair[1] ? "true" : "false");
  });
  var st = pairingState();
  var codeAlive = st.code && st.expiresAt > Date.now();
  $("pairing-code").textContent = codeAlive ? st.code : "—";
  $("pairing-state").textContent = st.pairedLocalAt
    ? t("pPairingLocal") : t("pPairingNone");
}
function bindControl() {
  [["control-consent-sync", "consentSync"],
   ["control-consent-stats", "consentStats"]].forEach(function (pair) {
    $(pair[0]).addEventListener("click", function () {
      if (!requireParent()) return;
      var cfg = controlConfig();
      cfg[pair[1]] = !cfg[pair[1]];
      saveControlConfig(cfg);
      renderControl();
      var srv = syncServerState();
      if (srv.url && srv.token) {
        syncFetch("/v1/consent", {
          method: "POST",
          body: JSON.stringify({
            consentSync: cfg.consentSync,
            consentStats: cfg.consentStats
          })
        }).catch(function () { parentNote(t("pServerFail")); });
      }
    });
  });
  $("pairing-create").addEventListener("click", function () {
    if (!requireParent()) return;
    var fam = storeGet("samovy-minihry-family-id", null);
    if (!validSyncId(fam, "SYN-MINIHY-FAMILY-")) {
      parentNote(t("pPairingNeedId"));
      return;
    }
    var srv = syncServerState();
    if (srv.url && srv.token) {
      parentNote(t("pServerBusy"), true);
      syncFetch("/v1/pairing-codes", { method: "POST", body: "{}" })
        .then(function (r) {
          var st2 = pairingState();
          st2.code = r.code;
          st2.expiresAt = r.expiresAt || (Date.now() + 10 * 60 * 1000);
          storeSet(PAIRING_KEY, st2);
          parentNote(t("pPairingCreated"), true);
          renderControl();
        }).catch(function () { parentNote(t("pServerFail")); });
      return;
    }
    var now = Date.now();
    var st = pairingState();
    st.code = makePairingCode(fam, now);
    st.expiresAt = now + 10 * 60 * 1000;
    storeSet(PAIRING_KEY, st);
    parentNote(t("pPairingCreated"), true);
    renderControl();
  });
  $("pairing-check").addEventListener("click", function () {
    if (!requireParent()) return;
    var code = $("pairing-input").value;
    if (!validPairingCode(code)) {
      parentNote(t("pPairingInvalid"));
      return;
    }
    var srv2 = syncServerState();
    if (srv2.url && !srv2.token) {
      parentNote(t("pServerBusy"), true);
      syncFetch("/v1/pair", {
        method: "POST",
        body: JSON.stringify({ code: code, deviceId: ensureSyncIds() })
      }).then(function (r) {
        srv2.token = r.deviceToken;
        srv2.familyId = r.familyId;
        saveSyncServerState(srv2);
        storeSet("samovy-minihry-family-id", r.familyId);
        var st3 = pairingState();
        st3.pairedLocalAt = Date.now();
        storeSet(PAIRING_KEY, st3);
        $("pairing-input").value = "";
        parentNote(t("pPairingOk"), true);
        renderControl(); renderSyncServer(); renderSyncIds();
      }).catch(function () { parentNote(t("pPairingInvalid")); });
      return;
    }
    var st = pairingState();
    st.pairedLocalAt = Date.now();
    storeSet(PAIRING_KEY, st);
    $("pairing-input").value = "";
    parentNote(t("pPairingOk"), true);
    renderControl();
  });
}
