/* Samovy minihry 0.16.4 — výběr profilu na Domů (modul).
   Velké karty s obrázkem Sama, jménem a věkem; dítě ťukne bez
   PINu. Jméno se vykresluje jen přes textContent (žádné HTML),
   vybraný profil má aria-pressed a viditelný popisek. */
function renderProfileSelector() {
  var host = $("profiles");
  if (!host || !profilesState) return;
  $("profile-label").textContent = t("profileWho");
  host.innerHTML = "";
  var frag = document.createDocumentFragment();
  profilesState.profiles.forEach(function (p) {
    var on = p.id === profilesState.activeId;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "profile-card prof-color-" + p.color + (on ? " on" : "");
    b.dataset.profileId = p.id;
    b.dataset.focusKey = "profile:" + p.id;
    b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label",
      profileDisplayName(p) + ": " +
      tf("profilePlayAs", { name: profileDisplayName(p) }) + ", " +
      t("ageMain")[p.age] + (on ? ", " + t("profileSelected") :
        (settings.profileLock && storedPinRaw() !== null
          ? ", " + t("setProfileLock") : "")));
    var img = document.createElement("img");
    img.src = profileAvatar(p.avatar).img;
    img.alt = "";
    img.loading = "eager";
    img.decoding = "async";
    var name = document.createElement("span");
    name.className = "profile-name";
    name.textContent = profileDisplayName(p);
    var sub = document.createElement("small");
    sub.className = "profile-sub";
    if (!on && settings.profileLock && storedPinRaw() !== null) {
      var lockIco = document.createElement("span");
      lockIco.className = "profile-lock-ico";
      lockIco.setAttribute("aria-hidden", "true");
      lockIco.innerHTML = '<svg viewBox="0 0 24 24" width="15" ' +
        'height="15" fill="none" stroke="currentColor" ' +
        'stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" ' +
        'width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 ' +
        '8 0v3"/></svg>';
      sub.appendChild(lockIco);
      sub.appendChild(document.createTextNode(" " + t("ageMain")[p.age]));
    } else sub.textContent = on ? t("profileSelected") : t("ageMain")[p.age];
    b.appendChild(img);
    b.appendChild(name);
    b.appendChild(sub);
    b.addEventListener("click", function () {
      if (p.id === profilesState.activeId) { renderHome(); return; }
      /* Zámek přepnutí profilu (0.16.7): rodič ho může zapnout,
         přepnutí na jiný profil pak chce PIN. Bez PINu v
         zařízení zámek neplatí (není co ověřit). */
      if (settings.profileLock && storedPinRaw() !== null) {
        pendingProfileSwitchId = p.id;
        openPin("profileSwitch");
      } else switchProfile(p.id);
    });
    frag.appendChild(b);
  });
  host.appendChild(frag);
}
