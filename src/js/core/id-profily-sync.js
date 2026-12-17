/* Samovy minihry 0.19.3 — sdílené profily, sync a odemčení
   Synthesis ID (modul). Adresa a krizová karta v Minihrách
   nikdy nejsou a klient je ani nežádá: čte jen
   shared/profiles_core a shared/family_settings a vlastní
   scope samovy-minihry. Mapování lokálních profilů na
   sdílené potvrzuje rodič, nikdy automaticky podle jména. */
var ID_SHARED_ID_RE =
  /^SYN-SAM-PROFILE-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
var ID_UNLOCK_GAMES = {
  minihraPocitejObrazky: "pocitej", minihraTukniANajdi: "tukni",
  minihraZviratka: "zviratka", minihraObchudek: "obchudek",
  minihraHodiny: "hodiny", minihraMujDen: "mujden",
  minihraTvary: "tvarovy", minihraVzory: "vzory",
  minihraBludiste: "bludiste", minihraSifry: "sifry",
  minihraRozdily: "rozdil", minihraSchovavacka: "schoval",
  minihraPravdaNe: "pravda", minihraPocitani: "pocitani",
  minihraPorovnavani: "velkymaly"
};
function idAgeCategory(ageId) {
  return ageId === "2-4" ? "preschool" : "school";
}
function idLocalAge(core) {
  return core && core.ageCategory === "preschool" ? "2-4" : "4-6";
}
function idGetDoc(scope, docKey) {
  return idFetch("/api/v1/id/sync/" + scope + "/" + docKey,
    { method: "GET" }).then(function (r) {
      var st = idState();
      st.versions[scope + "/" + docKey] = r.version || 0;
      saveIdState(st);
      return r;
    });
}
function idPutDoc(scope, docKey, payload) {
  var st = idState();
  var key = scope + "/" + docKey;
  return idFetch("/api/v1/id/sync/" + scope + "/" + docKey, {
    method: "PUT",
    body: JSON.stringify({
      payload: payload,
      baseVersion: st.versions[key] || 0,
      deviceId: ensureSyncIds()
    })
  }).then(function (r) {
    st = idState();
    st.versions[key] = r.version || st.versions[key] || 0;
    saveIdState(st);
    return r;
  });
}
/* 409: načti aktuální dokument, monotónně sluč a zkus znovu
   jednou. Opakování fronty tak nic neduplikuje. */
function idPutDocMerged(scope, docKey, payload, merge) {
  return idPutDoc(scope, docKey, payload).catch(function (e) {
    if (!e || e.status !== 409) throw e;
    return idGetDoc(scope, docKey).then(function (cur) {
      var merged = merge ? merge(cur.payload || {}, payload)
        : payload;
      return idPutDoc(scope, docKey, merged);
    });
  });
}
function idLoadSharedProfiles() {
  return idGetDoc("shared", "profiles_core").then(function (r) {
    var records = r.payload && Array.isArray(r.payload.records)
      ? r.payload.records : [];
    var live = records.filter(function (p) {
      return p && ID_SHARED_ID_RE.test(p.id || "") && !p.deletedAt;
    }).map(function (p) {
      return { id: p.id, name: cleanProfileName(p.name),
        avatar: typeof p.avatar === "string" ? p.avatar : "",
        ageCategory: p.ageCategory || "school",
        birthYear: Number.isInteger(p.birthYear)
          ? p.birthYear : null };
    });
    var st = idState();
    st.sharedProfiles = live;
    saveIdState(st);
    return live;
  });
}
/* Sloučit: lokální profil se namapuje na sdílený, pokrok se
   monotónně sloučí při syncu. Převzít: vznikne nový lokální
   profil ze sdíleného jádra. Ponechat: mapování se smaže. */
function idMapProfile(localId, sharedId, mode) {
  var st = idState();
  if (mode === "local") {
    delete st.mapping[localId];
    saveIdState(st);
    return null;
  }
  if (!ID_SHARED_ID_RE.test(sharedId || "")) return null;
  if (mode === "adopt") {
    if (profilesState.profiles.length >= MAX_PROFILES) return null;
    var core = st.sharedProfiles.filter(function (p) {
      return p.id === sharedId;
    })[0];
    if (!core) return null;
    var np = defaultProfile(emptyProfileData(),
      idLocalAge(core));
    np.name = core.name;
    profilesState.profiles.push(np);
    saveProfiles();
    st = idState();
    st.mapping[np.id] = sharedId;
    saveIdState(st);
    return np.id;
  }
  st.mapping[localId] = sharedId;
  saveIdState(st);
  return localId;
}
function idProgressPayload() {
  var st = idState(), byProfile = {};
  profilesState.profiles.forEach(function (p) {
    var sharedId = st.mapping[p.id];
    if (!sharedId) return;
    var games = {};
    GAMES.forEach(function (g) {
      var vars = {};
      var byVar = isPlainObject(p.data.progressByVar[g.id])
        ? p.data.progressByVar[g.id] : {};
      Object.keys(byVar).forEach(function (cid) {
        var n = backupInt(byVar[cid]);
        if (n !== null && n > 0) vars[cid] = n;
      });
      games[g.id] = { done: p.data.progress[g.id] || 0,
        variations: vars };
    });
    byProfile[sharedId] = { games: games };
  });
  return { schemaVersion: 1, byProfile: byProfile };
}
function idBadgesPayload() {
  var st = idState(), byProfile = {};
  profilesState.profiles.forEach(function (p) {
    var sharedId = st.mapping[p.id];
    if (!sharedId) return;
    var badges = [];
    GAMES.forEach(function (g) {
      if ((p.data.progress[g.id] || 0) > 0)
        badges.push("hra-" + g.id);
    });
    (st.unlocks[p.id] || []).forEach(function (k) {
      badges.push("odemceno-" + k);
    });
    byProfile[sharedId] = badges;
  });
  return { schemaVersion: 1, byProfile: byProfile };
}
function idAppSettingsPayload() {
  return {
    enabledGames: GAMES.filter(function (g) {
      return enabledGames[g.id];
    }).map(function (g) { return g.id; }),
    soundEnabled: !!settings.sound,
    ttsEnabled: !!settings.autoRead,
    showHints: true, rewardsEnabled: true,
    updatedAt: new Date().toISOString(),
    deviceId: ensureSyncIds()
  };
}
function idFamilySettingsPayload() {
  var p = activeProfile();
  return {
    language: lang,
    calmMode: !!(p && p.data.access && p.data.access.calm),
    tts: !!settings.autoRead,
    updatedAt: new Date().toISOString(),
    deviceId: ensureSyncIds()
  };
}
function idApplyProgress(payload) {
  if (!isPlainObject(payload) ||
      !isPlainObject(payload.byProfile)) return false;
  var st = idState(), changed = false;
  profilesState.profiles.forEach(function (p) {
    var rec = payload.byProfile[st.mapping[p.id] || ""];
    if (!isPlainObject(rec) || !isPlainObject(rec.games)) return;
    GAMES.forEach(function (g) {
      var gp = rec.games[g.id];
      if (!isPlainObject(gp)) return;
      var done = backupInt(gp.done);
      if (done !== null && done > (p.data.progress[g.id] || 0)) {
        p.data.progress[g.id] = done; changed = true;
      }
      if (isPlainObject(gp.variations)) {
        if (!isPlainObject(p.data.progressByVar[g.id]))
          p.data.progressByVar[g.id] = {};
        Object.keys(gp.variations).forEach(function (cid) {
          var n = backupInt(gp.variations[cid]);
          if (n !== null &&
              n > (p.data.progressByVar[g.id][cid] || 0)) {
            p.data.progressByVar[g.id][cid] = n; changed = true;
          }
        });
      }
    });
  });
  if (changed) { saveProfiles(); applyActiveProfileToGlobals(); }
  return changed;
}
function idApplyFamilySettings(payload) {
  if (!isPlainObject(payload)) return false;
  if (payload.language === "cs" || payload.language === "sk") {
    lang = payload.language;
    storeSet("samovy-minihry-lang", lang);
  }
  var p = activeProfile();
  if (p && typeof payload.calmMode === "boolean") {
    p.data.access.calm = payload.calmMode;
    saveProfiles(); applyActiveProfileToGlobals();
  }
  return true;
}
function idMergeProgress(serverPayload, localPayload) {
  var out = JSON.parse(JSON.stringify(serverPayload || {}));
  if (!isPlainObject(out.byProfile)) out.byProfile = {};
  Object.keys(localPayload.byProfile || {}).forEach(function (pid) {
    var loc = localPayload.byProfile[pid];
    var srv = out.byProfile[pid];
    if (!isPlainObject(srv)) { out.byProfile[pid] = loc; return; }
    if (!isPlainObject(srv.games)) srv.games = {};
    Object.keys(loc.games || {}).forEach(function (gid) {
      var lg = loc.games[gid], sg = srv.games[gid];
      if (!isPlainObject(sg)) { srv.games[gid] = lg; return; }
      sg.done = Math.max(sg.done || 0, lg.done || 0);
      if (!isPlainObject(sg.variations)) sg.variations = {};
      Object.keys(lg.variations || {}).forEach(function (cid) {
        sg.variations[cid] = Math.max(sg.variations[cid] || 0,
          lg.variations[cid] || 0);
      });
    });
  });
  out.schemaVersion = 1;
  return out;
}
/* Offline fronta: jedna položka na druh syncu, opakované
   zařazení nic neduplikuje, úspěch položku odebere. */
function idEnqueue(kind) {
  var st = idState();
  if (!st.queue.some(function (q) { return q.kind === kind; })) {
    st.queue.push({ kind: kind, at: new Date().toISOString() });
    saveIdState(st);
  }
  return st.queue.length;
}
function idDequeue(kind) {
  var st = idState();
  st.queue = st.queue.filter(function (q) {
    return q.kind !== kind;
  });
  saveIdState(st);
}
function idLoadUnlocks() {
  var st = idState();
  var jobs = profilesState.profiles.filter(function (p) {
    return st.mapping[p.id];
  }).map(function (p) {
    return idFetch("/api/v1/id/unlocks?profileId=" +
      encodeURIComponent(st.mapping[p.id]), { method: "GET" })
      .then(function (r) {
        var keys = (r.unlocks || []).map(function (u) {
          return u.unlockKey;
        }).filter(function (k) { return typeof k === "string"; });
        var cur = idState();
        var merged = (cur.unlocks[p.id] || []).slice();
        keys.forEach(function (k) {
          if (merged.indexOf(k) < 0) merged.push(k);
        });
        cur.unlocks[p.id] = merged;
        saveIdState(cur);
        return merged;
      });
  });
  return Promise.all(jobs);
}
function idUnlockedGames(localId) {
  var st = idState();
  return (st.unlocks[localId] || []).map(function (k) {
    return ID_UNLOCK_GAMES[k];
  }).filter(function (g, i, a) {
    return g && a.indexOf(g) === i;
  });
}
/* Celá synchronizace účtu. Vypnutý přepínač i chybějící
   souhlas znamenají klidný lokální režim, ne chybu sítě;
   síťová chyba nechá položku ve frontě. */
function idSyncAll() {
  var st = idState();
  if (!idLoggedIn(st))
    return Promise.reject(idError(401, { code: "unauthorized" }));
  idEnqueue("sync");
  return idMe().then(function () {
    return idLoadSharedProfiles().catch(function (e) {
      if (e.code === "feature_disabled" ||
          e.code === "consent_required") return [];
      throw e;
    });
  }).then(function () {
    return idGetDoc("shared", "family_settings")
      .then(function (r) { idApplyFamilySettings(r.payload); })
      .catch(function (e) {
        if (e.status === 404) return null;
        if (e.code === "feature_disabled" ||
            e.code === "consent_required") return null;
        throw e;
      });
  }).then(function () {
    return idGetDoc(ID_CLIENT_APP, "progress")
      .then(function (r) { idApplyProgress(r.payload); })
      .catch(function (e) {
        if (e.status === 404) return null;
        if (e.code === "feature_disabled" ||
            e.code === "consent_required") return null;
        throw e;
      });
  }).then(function () {
    return idPutDocMerged(ID_CLIENT_APP, "progress",
      idProgressPayload(), idMergeProgress);
  }).then(function () {
    return idPutDoc(ID_CLIENT_APP, "badges", idBadgesPayload());
  }).then(function () {
    return idPutDoc(ID_CLIENT_APP, "app_settings",
      idAppSettingsPayload());
  }).then(function () {
    return idPutDoc("shared", "family_settings",
      idFamilySettingsPayload()).catch(function (e) {
        if (e.code === "feature_disabled" ||
            e.code === "consent_required") return null;
        throw e;
      });
  }).then(function () {
    return idLoadUnlocks().catch(function (e) {
      if (e.code === "feature_disabled" ||
          e.code === "consent_required") return [];
      throw e;
    });
  }).then(function () {
    idDequeue("sync");
    return { ok: true };
  });
}
