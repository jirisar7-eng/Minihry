/* Samovy minihry 0.16.4 — správa profilů v rodičích (modul).
   Vytvoření, úprava i smazání jen za PINem (requireParent na
   každé akci); smazání až po potvrzení. Seznam se vykresluje
   až v renderParent po PINu — před PINem v rodičích žádná
   jména nejsou. Jméno všude jen přes textContent. */
var profileFormState = null;   /* {id|null,name,avatar,color,age} */
var profileDeleteId = null;

function profileTodayMinutes(p) {
  var rec = p.data.playTime;
  if (!rec || typeof playDayId !== "function" ||
      rec.day !== playDayId()) return 0;
  return Math.round(rec.sec / 60);
}
function renderParentProfiles() {
  var host = $("parent-profiles");
  if (!host || !profilesState) return;
  $("p-profiles-title").textContent = t("pProfiles");
  $("p-profiles-note").textContent = t("pProfilesNote");
  host.innerHTML = "";
  profilesState.profiles.forEach(function (p) {
    var row = document.createElement("div");
    row.className = "profile-row prof-color-" + p.color;
    var img = document.createElement("img");
    img.src = profileAvatar(p.avatar).img;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    var text = document.createElement("span");
    text.className = "profile-row-text";
    var name = document.createElement("span");
    name.className = "profile-row-name";
    name.textContent = profileDisplayName(p) +
      (p.id === profilesState.activeId
        ? " (" + t("pProfileActive") + ")" : "");
    var meta = document.createElement("small");
    meta.className = "muted";
    meta.textContent = t("ageMain")[p.age] + " · " +
      tf("pOverviewFinished", { n: profileProgressTotal(p) }) +
      " · " + tf("pProfileToday", { n: profileTodayMinutes(p) }) +
      " · " + tf("pProfileWeek", { n: profileWeekMinutes(p) });
    text.appendChild(name);
    text.appendChild(meta);
    var edit = document.createElement("button");
    edit.type = "button";
    edit.className = "btn secondary profile-row-btn";
    edit.textContent = t("pProfileEdit");
    edit.dataset.focusKey = "profile-edit:" + p.id;
    edit.setAttribute("aria-label",
      t("pProfileEdit") + ": " + profileDisplayName(p));
    edit.addEventListener("click", function () {
      if (!requireParent()) return;
      openProfileForm(p);
    });
    var del = document.createElement("button");
    del.type = "button";
    del.className = "btn danger profile-row-btn";
    del.textContent = t("pProfileDelete");
    del.dataset.focusKey = "profile-delete:" + p.id;
    del.setAttribute("aria-label",
      t("pProfileDelete") + ": " + profileDisplayName(p));
    del.addEventListener("click", function () {
      if (!requireParent()) return;
      profileDeleteId = p.id;
      $("profile-delete-text").textContent =
        tf("pProfileDeleteText", { name: profileDisplayName(p) });
      openConfirm("profile-delete-box");
    });
    var exp = document.createElement("button");
    exp.type = "button";
    exp.className = "btn secondary profile-row-btn";
    exp.textContent = t("pProfileExport");
    exp.dataset.profileExport = p.id;
    exp.dataset.focusKey = "profile-export:" + p.id;
    exp.setAttribute("aria-label",
      t("pProfileExport") + ": " + profileDisplayName(p));
    exp.addEventListener("click", function () {
      if (!requireParent()) return;
      downloadProfileExport(p);
    });
    row.appendChild(img);
    row.appendChild(text);
    row.appendChild(edit);
    row.appendChild(exp);
    row.appendChild(del);
    host.appendChild(row);
  });
  var add = $("profile-add");
  add.textContent = t("pProfileAdd");
  $("profile-import").textContent = t("pProfileImport");
  $("profile-import-yes").textContent = t("pProfileImportYes");
  $("profile-import-no").textContent = t("cancel");
  var full = profilesState.profiles.length >= MAX_PROFILES;
  add.disabled = full;
  $("p-profile-max").textContent = full
    ? tf("pProfileMax", { n: MAX_PROFILES }) : "";
  $("p-profile-max").classList.toggle("hidden", !full);
  renderProfileForm();
}
function openProfileForm(p) {
  profileFormState = p
    ? { id: p.id, name: p.name, avatar: p.avatar,
        color: p.color, age: p.age,
        access: cleanAccess(p.data.access) }
    : { id: null, name: "", avatar: avatarForAge(age),
        color: PROFILE_COLORS[profilesState.profiles.length %
          PROFILE_COLORS.length].id, age: age,
        access: currentAccess() };
  renderProfileForm();
  var input = $("profile-name");
  if (input) focusEl(input);
}
function renderProfileForm() {
  var box = $("profile-form");
  if (!box) return;
  if (!profileFormState) { box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  var editing = profileFormState.id
    ? profilesState.profiles.filter(function (p) {
        return p.id === profileFormState.id;
      })[0] : null;
  $("profile-form-title").textContent = editing
    ? tf("pProfileFormEdit", { name: profileDisplayName(editing) })
    : t("pProfileFormNew");
  $("profile-name-label").textContent = t("pProfileName");
  $("profile-name-note").textContent = t("pProfileNameNote");
  var input = $("profile-name");
  input.placeholder = t("pProfileNamePlaceholder");
  input.setAttribute("aria-label", t("pProfileName"));
  if (input.value !== profileFormState.name &&
      document.activeElement !== input)
    input.value = profileFormState.name;
  $("profile-avatar-label").textContent = t("pProfileAvatar");
  var avatars = $("profile-avatars");
  avatars.innerHTML = "";
  PROFILE_AVATARS.forEach(function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "profile-pick" +
      (profileFormState.avatar === a.id ? " on" : "");
    b.dataset.focusKey = "profile-avatar:" + a.id;
    b.setAttribute("aria-pressed",
      profileFormState.avatar === a.id ? "true" : "false");
    b.setAttribute("aria-label", t(a.label));
    var img = document.createElement("img");
    img.src = a.img; img.alt = ""; img.loading = "lazy";
    img.decoding = "async";
    b.appendChild(img);
    b.addEventListener("click", function () {
      if (!requireParent() || !profileFormState) return;
      profileFormState.avatar = a.id;
      renderProfileForm();
    });
    avatars.appendChild(b);
  });
  $("profile-color-label").textContent = t("pProfileColor");
  var colors = $("profile-colors");
  colors.innerHTML = "";
  PROFILE_COLORS.forEach(function (c) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "profile-pick profile-swatch prof-color-" + c.id +
      (profileFormState.color === c.id ? " on" : "");
    b.dataset.focusKey = "profile-color:" + c.id;
    b.setAttribute("aria-pressed",
      profileFormState.color === c.id ? "true" : "false");
    b.setAttribute("aria-label", t(c.label));
    var label = document.createElement("span");
    label.textContent = t(c.label);
    b.appendChild(label);
    b.addEventListener("click", function () {
      if (!requireParent() || !profileFormState) return;
      profileFormState.color = c.id;
      renderProfileForm();
    });
    colors.appendChild(b);
  });
  $("profile-age-label").textContent = t("pProfileAge");
  var ages = $("profile-ages");
  ages.innerHTML = "";
  AGE_IDS.forEach(function (a) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = profileFormState.age === a ? "on" : "";
    b.dataset.focusKey = "profile-age:" + a;
    b.setAttribute("aria-pressed",
      profileFormState.age === a ? "true" : "false");
    b.textContent = t("ageMain")[a];
    b.addEventListener("click", function () {
      if (!requireParent() || !profileFormState) return;
      profileFormState.age = a;
      renderProfileForm();
    });
    ages.appendChild(b);
  });
  $("profile-copy-access").textContent = t("pProfileCopyAccess");
  $("profile-save").textContent = t("pProfileSave");
  $("profile-cancel").textContent = t("cancel");
}
function saveProfileForm() {
  if (!requireParent() || !profileFormState) return;
  var name = cleanProfileName($("profile-name").value);
  var saved = true;
  if (profileFormState.id) {
    var p = profilesState.profiles.filter(function (x) {
      return x.id === profileFormState.id;
    })[0];
    if (!p) { profileFormState = null; renderParent(); return; }
    var before = { name: p.name, avatar: p.avatar,
      color: p.color, age: p.age, access: p.data.access };
    p.name = name;
    p.avatar = profileFormState.avatar;
    p.color = profileFormState.color;
    p.age = profileFormState.age;
    p.data.access = cleanAccess(profileFormState.access);
    saved = saveProfiles();
    if (!saved) {
      /* Kvóta úložiště: vrátit původní hodnoty, nic netvrdit. */
      p.name = before.name; p.avatar = before.avatar;
      p.color = before.color; p.age = before.age;
      p.data.access = before.access;
    } else if (p.id === profilesState.activeId)
      applyActiveProfileToGlobals();
  } else {
    if (profilesState.profiles.length >= MAX_PROFILES) {
      parentNote(tf("pProfileMax", { n: MAX_PROFILES }));
      return;
    }
    var created = {
      id: newProfileId(), name: name,
      avatar: profileFormState.avatar,
      color: profileFormState.color, age: profileFormState.age,
      data: emptyProfileData()
    };
    created.data.access = cleanAccess(profileFormState.access);
    profilesState.profiles.push(created);
    saved = saveProfiles();
    if (!saved)
      profilesState.profiles = profilesState.profiles.filter(
        function (x) { return x.id !== created.id; });
  }
  if (!saved) {
    renderParent();
    parentNote(t("pProfileSaveFail"), false);
    return;
  }
  profileFormState = null;
  renderParent();
  renderHome();
  parentNote(t("pProfileSaved"), true);
  focusEl($("profile-add"));
}
function deleteProfile(id) {
  if (!requireParent() || !profilesState) return false;
  var wasActive = id === profilesState.activeId;
  var before = profilesState.profiles.length;
  profilesState.profiles = profilesState.profiles.filter(function (p) {
    return p.id !== id;
  });
  if (profilesState.profiles.length === before) return false;
  if (!profilesState.profiles.length) {
    /* Poslední profil: nahradí ho čerstvý prázdný výchozí,
       aby aplikace vždy měla právě jeden aktivní profil. */
    profilesState.profiles = [defaultProfile(emptyProfileData(), age)];
  }
  if (typeof removeCreationsForProfile === "function")
    removeCreationsForProfile(id);
  if (typeof galleryProfileId !== "undefined" &&
      galleryProfileId === id)
    galleryProfileId = null;
  if (wasActive)
    profilesState.activeId = profilesState.profiles[0].id;
  if (profileFormState && profileFormState.id === id)
    profileFormState = null;
  saveProfiles();
  if (wasActive) applyActiveProfileToGlobals();
  renderParent();
  renderHome();
  parentNote(t("pProfileDeleted"), true);
  return true;
}
$("profile-add").addEventListener("click", function () {
  if (!requireParent()) return;
  if (profilesState.profiles.length >= MAX_PROFILES) {
    parentNote(tf("pProfileMax", { n: MAX_PROFILES }));
    return;
  }
  openProfileForm(null);
});
$("profile-save").addEventListener("click", saveProfileForm);
$("profile-copy-access").addEventListener("click", function () {
  if (!requireParent() || !profileFormState) return;
  profileFormState.access = currentAccess();
  parentNote(t("pProfileAccessCopied"), true);
});
$("profile-cancel").addEventListener("click", function () {
  if (!requireParent()) return;
  profileFormState = null;
  renderProfileForm();
  focusEl($("profile-add"));
});
$("profile-delete-no").addEventListener("click", function () {
  profileDeleteId = null;
  closeConfirm("profile-delete-box");
});
$("profile-delete-yes").addEventListener("click", function () {
  if (!requireParent()) return;
  var id = profileDeleteId;
  profileDeleteId = null;
  $("profile-delete-box").classList.add("hidden");
  if (id && deleteProfile(id)) focusEl($("profile-add"));
});
