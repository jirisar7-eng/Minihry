/* Samovy minihry 0.19.3 — rodičovské UI Synthesis ID (modul).
   Celé jen za rodičovským PINem, jedno téma na stránku. */
function idEl(id) { return document.getElementById(id); }
function renderParentId() {
  var st = idState();
  var logged = idLoggedIn(st);
  if (idEl("id-url") && document.activeElement !== idEl("id-url"))
    idEl("id-url").value = st.url;
  idEl("id-state").textContent = logged
    ? tf("pIdStateOn", { email: st.email }) : t("pIdStateOff");
  idEl("id-login-box").classList.toggle("hidden", logged);
  if (idEl("id-home-title"))
    idEl("id-home-title").textContent =
      t("pIdTitle") + " — " + t("pIdLogin");
  if (idEl("id-home-state"))
    idEl("id-home-state").textContent = logged
      ? tf("pIdStateOn", { email: st.email }) : t("pIdStateOff");
  if (idEl("id-title")) idEl("id-title").textContent = t("pIdTitle");
  idEl("id-account-box").classList.toggle("hidden", !logged);
  ["shared_profiles", "sync", "cross_app_unlock"].forEach(
    function (kind) {
      var btn = idEl("id-consent-" + kind);
      if (!btn) return;
      var on = idConsentGranted(kind, st);
      btn.className = "toggle" + (on ? " on" : "");
      btn.textContent = on ? t("gameOn") : t("gameOff");
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  var unlockCount = 0;
  Object.keys(st.unlocks).forEach(function (k) {
    unlockCount += (st.unlocks[k] || []).length;
  });
  idEl("id-unlocks").textContent =
    tf("pIdUnlocks", { n: unlockCount });
  renderIdProfileMapping();
}
function renderIdProfileMapping() {
  var box = idEl("id-profiles");
  if (!box) return;
  var st = idState();
  box.innerHTML = "";
  profilesState.profiles.forEach(function (p) {
    var row = document.createElement("div");
    row.className = "id-profile-row";
    var name = document.createElement("strong");
    name.textContent = profileDisplayName(p);
    row.appendChild(name);
    var mapped = st.mapping[p.id];
    var shared = st.sharedProfiles.filter(function (s) {
      return s.id === mapped;
    })[0];
    if (mapped) {
      var info = document.createElement("p");
      info.className = "muted";
      info.textContent = tf("pIdProfileMapped",
        { name: shared ? shared.name : "…" });
      row.appendChild(info);
    }
    var select = document.createElement("select");
    select.setAttribute("aria-label", t("pIdProfileChoose"));
    var empty = document.createElement("option");
    empty.value = ""; empty.textContent = t("pIdProfileChoose");
    select.appendChild(empty);
    st.sharedProfiles.forEach(function (s) {
      var o = document.createElement("option");
      o.value = s.id; o.textContent = s.name;
      if (s.id === mapped) o.selected = true;
      select.appendChild(o);
    });
    row.appendChild(select);
    [["merge", "pIdProfileMerge"], ["adopt", "pIdProfileAdopt"],
     ["local", "pIdProfileLocal"]].forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "btn secondary";
      b.textContent = t(pair[1]);
      b.addEventListener("click", function () {
        if (!requireParent()) return;
        idMapProfile(p.id, select.value, pair[0]);
        parentNote(t("pIdConsentSaved"), true);
        renderParentId(); renderParentProfiles(); renderHome();
      });
      row.appendChild(b);
    });
    box.appendChild(row);
  });
  if (!st.sharedProfiles.length) {
    var note = document.createElement("p");
    note.className = "muted";
    note.textContent = t("pIdProfilesNone");
    box.appendChild(note);
  }
}
function idBusy(promise, doneText) {
  parentNote(t("pIdBusy"), true);
  return promise.then(function (r) {
    parentNote(doneText, true);
    renderParentId();
    return r;
  }).catch(function (e) {
    parentNote(idNoteForError(e));
    renderParentId();
    throw e;
  });
}
function bindParentId() {
  /* Přihlášení i adresa serveru bez PINu (Jiří 17. 12. 22:22);
     souhlasy, heslo a session dál za PINem níže. */
  idEl("id-home-btn").addEventListener("click", function () {
    renderParentId();
    show("id");
  });
  idEl("id-back").addEventListener("click", function () {
    show("home"); renderHome();
  });
  idEl("id-save-url").addEventListener("click", function () {
    var url = idEl("id-url").value.trim().replace(/\/+$/, "");
    if (url && !validServerUrl(url)) {
      parentNote(t("pServerBadUrl")); return;
    }
    var st = idState(); st.url = url; saveIdState(st);
    parentNote(t("pServerSaved"), true);
    renderParentId();
  });
  idEl("id-login").addEventListener("click", function () {
    var st = idState();
    var url = idEl("id-url").value.trim().replace(/\/+$/, "");
    if (url) { st.url = url; saveIdState(st); }
    if (!validServerUrl(idState().url)) {
      parentNote(t("pIdNeedUrl")); return;
    }
    idBusy(idLogin(idEl("id-email").value.trim(),
      idEl("id-password").value).then(function () {
        idEl("id-password").value = "";
        return idMe().catch(function () { return null; });
      }), t("pIdLoggedIn")).catch(function () {});
  });
  idEl("id-logout").addEventListener("click", function () {
    if (!requireParent()) return;
    idBusy(idLogout(), t("pIdLoggedOut")).catch(function () {});
  });
  idEl("id-sessions-load").addEventListener("click", function () {
    if (!requireParent()) return;
    idBusy(idSessions().then(function (r) {
      var list = idEl("id-sessions");
      list.innerHTML = "";
      (r.sessions || []).forEach(function (s) {
        var row = document.createElement("div");
        row.className = "progress-row";
        var a = document.createElement("span");
        a.textContent = (s.deviceLabel || s.clientApp || "") +
          (s.current ? " (" + t("pIdCurrentDevice") + ")" : "");
        var b = document.createElement("span");
        b.className = "progress-count";
        b.textContent = s.clientApp || "";
        row.appendChild(a); row.appendChild(b);
        list.appendChild(row);
      });
    }), t("pIdSessions")).catch(function () {});
  });
  idEl("id-revoke-others").addEventListener("click", function () {
    if (!requireParent()) return;
    idBusy(idRevokeOthers(idEl("id-password2").value)
      .then(function () { idEl("id-password2").value = ""; }),
      t("pIdRevokeDone")).catch(function () {});
  });
  idEl("id-change-password").addEventListener("click",
    function () {
      if (!requireParent()) return;
      var cur = idEl("id-password2").value;
      var next = idEl("id-new-password").value;
      if (next.length < 12 || next === cur) {
        parentNote(t("pIdPasswordShort")); return;
      }
      idBusy(idChangePassword(cur, next).then(function () {
        idEl("id-password2").value = "";
        idEl("id-new-password").value = "";
      }), t("pIdPasswordChanged")).catch(function () {});
    });
  ["shared_profiles", "sync", "cross_app_unlock"].forEach(
    function (kind) {
      idEl("id-consent-" + kind).addEventListener("click",
        function () {
          if (!requireParent()) return;
          var granted = !idConsentGranted(kind);
          var guardian = idEl("id-guardian").checked;
          if (granted && !guardian) {
            parentNote(t("pIdConsentNeedGuardian")); return;
          }
          idBusy(idSetConsent(kind, granted, guardian),
            granted ? t("pIdConsentSaved")
              : t("pIdConsentRevoked")).catch(function () {});
        });
    });
  idEl("id-profiles-load").addEventListener("click", function () {
    if (!requireParent()) return;
    idBusy(idLoadSharedProfiles(), t("pIdProfiles"))
      .catch(function () {});
  });
  idEl("id-sync-now").addEventListener("click", function () {
    if (!requireParent()) return;
    idBusy(idSyncAll().then(function () {
      renderHome();
    }), t("pIdSyncDone")).catch(function (e) {
      if (e && !e.code && !e.status)
        parentNote(t("pIdSyncQueued"));
    });
  });
}
