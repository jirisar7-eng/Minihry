/* Samovy minihry 0.18.0 — klient serveru a synchronizace (modul).
   Výchozí stav: žádná adresa serveru, žádné požadavky, vše lokálně.
   Server se použije jen za PINem, s adresou od rodiče a souhlasem.
   Synchronizuje se pokrok, jazyk, výchozí věk a zapnuté hry.
   PIN, session, hesla ani tokeny se nikdy neposílají v dokumentu;
   token zařízení je jen v hlavičce Authorization a v záloze není. */
var SYNC_SERVER_KEY = "samovy-minihry-server";
function syncServerState() {
  var v = storeGetObj(SYNC_SERVER_KEY);
  return {
    url: typeof v.url === "string" ? v.url : "",
    token: typeof v.token === "string" ? v.token : "",
    familyId: typeof v.familyId === "string" ? v.familyId : ""
  };
}
function saveSyncServerState(st) { storeSet(SYNC_SERVER_KEY, st); }
function validServerUrl(u) {
  if (typeof u !== "string") return false;
  u = u.trim().replace(/\/+$/, "");
  if (/^https:\/\/[^\s/]+(:\d+)?(\/[^\s]*)?$/.test(u)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(u);
}
function syncDocument() {
  var prog = {};
  GAMES.forEach(function (g) {
    if (!controlAllowsGame(g.id)) return;
    var vars = {};
    var byVar = isPlainObject(progressByVar[g.id])
      ? progressByVar[g.id] : {};
    Object.keys(byVar).forEach(function (cid) {
      var n = backupInt(byVar[cid]);
      if (n !== null && n > 0) vars[cid] = n;
    });
    prog[g.id] = { done: progress[g.id] || 0, variations: vars };
  });
  return {
    schema: 1,
    language: lang,
    defaultAge: age,
    enabledGames: GAMES.filter(function (g) {
      return enabledGames[g.id];
    }).map(function (g) { return g.id; }),
    progress: prog,
    tombstones: [],
    updatedAt: Date.now()
  };
}
function applySyncDocument(doc) {
  if (!isPlainObject(doc) || doc.schema !== 1) return false;
  if (isPlainObject(doc.progress)) GAMES.forEach(function (g) {
    var p = doc.progress[g.id];
    if (!isPlainObject(p)) return;
    var done = backupInt(p.done);
    if (done !== null && done > (progress[g.id] || 0))
      progress[g.id] = done;
    if (isPlainObject(p.variations)) {
      if (!isPlainObject(progressByVar[g.id]))
        progressByVar[g.id] = {};
      Object.keys(p.variations).forEach(function (cid) {
        var n = backupInt(p.variations[cid]);
        if (n !== null && n > (progressByVar[g.id][cid] || 0))
          progressByVar[g.id][cid] = n;
      });
    }
  });
  storeSet("samovy-minihry-pokrok", progress);
  storeSet("samovy-minihry-pokrok-variace", progressByVar);
  return true;
}
function syncFetch(path, options) {
  var st = syncServerState();
  options = options || {};
  options.headers = { "Content-Type": "application/json" };
  if (options.boardToken)
    options.headers.Authorization = "Bearer " + options.boardToken;
  else if (st.token) options.headers.Authorization = "Bearer " + st.token;
  delete options.boardToken;
  return fetch(st.url.replace(/\/+$/, "") + path, options)
    .then(function (r) {
      return r.json().catch(function () { return {}; })
        .then(function (body) {
          if (!r.ok) throw new Error("http " + r.status);
          return body;
        });
    });
}
function ensureSyncIds() {
  if (!validSyncId(storeGet("samovy-minihry-device-id", null),
      "SYN-MINIHY-DEVICE-"))
    storeSet("samovy-minihry-device-id",
      "SYN-MINIHY-DEVICE-" + newUuid());
  return storeGet("samovy-minihry-device-id", "");
}
function renderSyncServer() {
  var st = syncServerState();
  var input = $("server-url");
  if (input && document.activeElement !== input) input.value = st.url;
  $("server-state").textContent = !st.url ? t("pServerStateOff")
    : st.token ? t("pServerStateOn") : t("pServerStateReady");
}
function syncNow() {
  var cfg = controlConfig();
  var st = syncServerState();
  if (!cfg.consentSync) { parentNote(t("pServerNeedConsent")); return; }
  if (!validServerUrl(st.url)) { parentNote(t("pServerNeedUrl")); return; }
  parentNote(t("pServerBusy"), true);
  var connect = st.token ? Promise.resolve(st)
    : syncFetch("/v1/families", {
        method: "POST",
        body: JSON.stringify({
          deviceId: ensureSyncIds(),
          consentSync: true,
          consentStats: cfg.consentStats
        })
      }).then(function (r) {
        st.token = r.deviceToken;
        st.familyId = r.familyId;
        saveSyncServerState(st);
        storeSet("samovy-minihry-family-id", r.familyId);
        return st;
      });
  connect.then(function () {
    return syncFetch("/v1/control", { method: "GET" });
  }).then(function (ctl) {
    if (isPlainObject(ctl)) {
      var onlyOff = function (m) {
        var out = {};
        if (isPlainObject(m)) Object.keys(m).forEach(function (k) {
          if (m[k] === false) out[k] = false;
        });
        return out;
      };
      var cur = controlConfig();
      cur.games = onlyOff(ctl.games);
      cur.variations = onlyOff(ctl.variations);
      cur.ages = onlyOff(ctl.ages);
      saveControlConfig(cur);
    }
    return syncFetch("/v1/sync", {
      method: "PUT",
      body: JSON.stringify({ document: syncDocument() })
    });
  }).then(function (r) {
    if (r && r.document) applySyncDocument(r.document);
    parentNote(t("pServerDone"), true);
    renderSyncServer(); renderControl(); renderSyncIds();
  }).catch(function () {
    parentNote(t("pServerFail"));
    renderSyncServer();
  });
}
function bindSyncServer() {
  $("server-save").addEventListener("click", function () {
    if (!requireParent()) return;
    var url = $("server-url").value.trim().replace(/\/+$/, "");
    if (url && !validServerUrl(url)) {
      parentNote(t("pServerBadUrl")); return;
    }
    var st = syncServerState();
    st.url = url;
    saveSyncServerState(st);
    parentNote(t("pServerSaved"), true);
    renderSyncServer();
  });
  $("server-sync").addEventListener("click", function () {
    if (!requireParent()) return;
    syncNow();
  });
  $("server-export").addEventListener("click", function () {
    if (!requireParent()) return;
    var st = syncServerState();
    if (!st.token) { parentNote(t("pServerNeedUrl")); return; }
    parentNote(t("pServerBusy"), true);
    syncFetch("/v1/export", { method: "GET" }).then(function (r) {
      var blob = new Blob([JSON.stringify(r, null, 2)],
        { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "samovy-minihry-server-export.json";
      document.body.appendChild(a); a.click();
      document.body.removeChild(a);
      parentNote(t("pServerExported"), true);
    }).catch(function () { parentNote(t("pServerFail")); });
  });
  $("server-delete").addEventListener("click", function () {
    if (!requireParent()) return;
    var st = syncServerState();
    if (!st.token) { parentNote(t("pServerNeedUrl")); return; }
    if (!window.confirm(t("pServerDeleteConfirm"))) return;
    syncFetch("/v1/family", { method: "DELETE" }).then(function () {
      st.token = ""; st.familyId = "";
      saveSyncServerState(st);
      parentNote(t("pServerDeleted"), true);
      renderSyncServer();
    }).catch(function () { parentNote(t("pServerFail")); });
  });
}
