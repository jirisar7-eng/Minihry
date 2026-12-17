/* Samovy minihry 0.16.10 — export/import jednoho profilu (modul).
   Jen za PINem: rodič uloží jeden dětský profil do souboru
   (jméno, pokrok, oblíbené, čas, přístupnost a jeho výtvory,
   pokud je ukládání výtvorů zapnuté) a na jiném zařízení ho
   přidá jako nový profil. Soubor nikdy neobsahuje PIN,
   nastavení ostatních profilů ani ID zařízení/rodiny.
   Import nic nepřepisuje: profil dostane nové ID, původní
   profily zůstanou beze změny a přidání chce potvrzení. */
var PROFILE_EXPORT_FORMAT = "samovy-minihry-profil";
var pendingProfileImport = null;

function makeProfileExport(p) {
  var profile = JSON.parse(JSON.stringify(p));
  if (!profile.data.access) profile.data.access = currentAccess();
  var out = { format: PROFILE_EXPORT_FORMAT, formatVersion: 1,
    app: "samovy-minihry", appVersion: VERSION,
    exportedAt: new Date().toISOString(), profile: profile };
  if (settings.saveCreations) {
    var seen = {};
    out.creations = loadCreations(p.id)
      .map(sanitizeCreation)
      .filter(function (c) {
        if (!c || seen[c.id]) return false;
        seen[c.id] = true; return true;
      });
  }
  return out;
}
function downloadProfileExport(p) {
  if (!requireParent()) return false;
  try {
    var text = JSON.stringify(makeProfileExport(p), null, 2);
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    var now = new Date();
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    a.href = url;
    a.download = "samovy-minihry-profil-" + now.getFullYear() + "-" +
      pad(now.getMonth() + 1) + "-" + pad(now.getDate()) + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 1000);
    parentNote(t("pProfileExported"), true);
    return true;
  } catch (e) {
    parentNote(t("pBackupExportFail"), false);
    return false;
  }
}
/* Přísná validace souboru s jedním profilem. Vrací očištěný
   {profile, creations}, nebo null. Novější verze aplikace
   soubor odmítne stejně jako u zálohy. */
function validateProfileExport(v) {
  if (!isPlainObject(v)) return null;
  if (!Object.keys(v).every(function (k) {
    return ["format", "formatVersion", "app", "appVersion",
      "exportedAt", "profile", "creations"].indexOf(k) >= 0;
  })) return null;
  if (v.format !== PROFILE_EXPORT_FORMAT || v.formatVersion !== 1 ||
      v.app !== "samovy-minihry") return null;
  if (typeof v.appVersion !== "string" ||
      !/^\d+\.\d+\.\d+$/.test(v.appVersion)) return null;
  var av = v.appVersion.split(".").map(Number);
  var cv = VERSION.split(".").map(Number);
  for (var i = 0; i < 3; i++) {
    if (av[i] > cv[i]) return null;
    if (av[i] < cv[i]) break;
  }
  if (typeof v.exportedAt !== "string" ||
      isNaN(Date.parse(v.exportedAt))) return null;
  if (!isPlainObject(v.profile) ||
      !validProfileId(v.profile.id)) return null;
  var state = cleanProfilesStrict({ schema: 1,
    activeId: v.profile.id, profiles: [v.profile] });
  if (!state) return null;
  var profile = state.profiles[0];
  if (!profile.data.access) profile.data.access = currentAccess();
  var creations = [];
  if (v.creations !== undefined) {
    if (!Array.isArray(v.creations) ||
        v.creations.length > MAX_CREATIONS) return null;
    var seen = {}, chars = 0;
    for (var j = 0; j < v.creations.length; j++) {
      var clean = sanitizeCreation(v.creations[j]);
      if (!clean || seen[clean.id]) return null;
      seen[clean.id] = true;
      chars += JSON.stringify(clean).length;
      if (chars > MAX_CREATIONS_TOTAL_CHARS) return null;
      creations.push(clean);
    }
  }
  return { profile: profile, creations: creations,
    exportedAt: v.exportedAt };
}
function parseProfileExportText(text) {
  if (typeof text !== "string" || text.length > MAX_BACKUP_CHARS)
    return null;
  var parsed;
  try { parsed = JSON.parse(text); } catch (e) { return null; }
  return validateProfileExport(parsed);
}
/* Přidání importovaného profilu jako nového (nové ID, výtvory
   s případně novými ID při kolizi). Limity výtvorů celkem se
   drží: vejde se jen nejnovější část, sourozencům se nemaže. */
function persistCreationsMap(map) {
  creationsByProfile = map;
  creationsReady = true;
  return persistCreations();
}
function applyProfileImport(clean) {
  if (!requireParent() || !clean) return false;
  if (profilesState.profiles.length >= MAX_PROFILES) {
    parentNote(t("pProfileImportFull"), false);
    return false;
  }
  var profile = JSON.parse(JSON.stringify(clean.profile));
  profile.id = newProfileId();
  var beforeProfiles = profilesState.profiles.slice();
  var beforeCreations = loadAllCreations();
  profilesState.profiles.push(profile);
  if (!saveProfiles()) {
    profilesState.profiles = beforeProfiles;
    parentNote(t("pProfileSaveFail"), false);
    return false;
  }
  if (clean.creations.length) {
    var all = loadAllCreations();
    var existingIds = {};
    Object.keys(all).forEach(function (pid) {
      all[pid].forEach(function (c) { existingIds[c.id] = true; });
    });
    var list = clean.creations.map(function (c) {
      var copy = JSON.parse(JSON.stringify(c));
      if (existingIds[copy.id])
        copy.id = "SYN-MINIHY-CREATION-" + newUuid();
      existingIds[copy.id] = true;
      return copy;
    });
    var room = MAX_CREATIONS_TOTAL - creationsMapCount(all);
    var charsRoom = MAX_CREATIONS_TOTAL_CHARS -
      creationsMapChars(all);
    while (list.length > Math.max(0, room) ||
           JSON.stringify(list).length > Math.max(0, charsRoom))
      list.shift();
    if (list.length) {
      all[profile.id] = list;
      if (!persistCreationsMap(all)) {
        /* Výtvory se nevešly do úložiště: profil zůstává,
           výtvory se vrátí do původního stavu. */
        persistCreationsMap(beforeCreations);
      }
    }
  }
  renderParent();
  renderHome();
  parentNote(tf("pProfileImported",
    { name: profileDisplayName(profile) }), true);
  return true;
}
$("profile-import").addEventListener("click", function () {
  if (!requireParent()) return;
  if (profilesState.profiles.length >= MAX_PROFILES) {
    parentNote(t("pProfileImportFull"), false);
    return;
  }
  $("profile-file").click();
});
$("profile-file").addEventListener("change", function (ev) {
  if (!requireParent()) { ev.target.value = ""; return; }
  var file = ev.target.files && ev.target.files[0];
  ev.target.value = "";
  pendingProfileImport = null;
  $("profile-import-box").classList.add("hidden");
  if (!file) return;
  if (file.size > MAX_BACKUP_CHARS) {
    parentNote(t("pBackupTooBig"), false);
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    var clean = parseProfileExportText(String(reader.result || ""));
    if (!clean) {
      parentNote(t("pProfileImportInvalid"), false);
      return;
    }
    pendingProfileImport = clean;
    $("profile-import-text").textContent =
      tf("pProfileImportText",
        { name: profileDisplayName(clean.profile) });
    openConfirm("profile-import-box");
    parentNote("");
  };
  reader.onerror = function () {
    parentNote(t("pProfileImportInvalid"), false);
  };
  reader.readAsText(file);
});
$("profile-import-yes").addEventListener("click", function () {
  if (!requireParent()) return;
  var clean = pendingProfileImport;
  pendingProfileImport = null;
  $("profile-import-box").classList.add("hidden");
  if (clean) applyProfileImport(clean);
});
$("profile-import-no").addEventListener("click", function () {
  pendingProfileImport = null;
  closeConfirm("profile-import-box");
});
