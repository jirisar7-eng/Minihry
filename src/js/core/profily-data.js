/* Samovy minihry 0.16.4 — dětské profily: data a migrace (modul).
   Rodič za PINem zakládá profily (nejvýš 6), dítě si na Domů
   vybírá velkou kartou bez PINu. Žádný dětský login ani heslo;
   jméno/přezdívka zůstává jen v tomto zařízení (a v záloze,
   kterou rodič sám uloží).
   Zvlášť per profil: pokrok, pokrok variací, poslední variace,
   oblíbené, nedávné, čas hraní a adaptace (záznam kol).
   Společné rodičovské: přepínače her, jazyk, nastavení, PIN.
   Uložené v jednom klíči samovy-minihry-profily; aktivní profil
   se zrcadlí do původních klíčů (pokrok, oblíbené, …), takže
   migrace ze starších verzí nic neztratí a starší verze aplikace
   by viděla pokrok aktivního profilu. Zápis původního klíče
   (storeSet/storeRemove) profil průběžně aktualizuje — viz
   háčky v uloziste.js. */
var PROFILES_KEY = "samovy-minihry-profily";
var MAX_PROFILES = 6;
var PROFILE_NAME_MAX = 24;
var PROFILE_AVATARS = [
  { id: "predskolni", img: "assets/sam-predskolni.webp",
    label: "pAvatarPredskolni" },
  { id: "skolni", img: "assets/sam-skolni.webp",
    label: "pAvatarSkolni" },
  { id: "cely", img: "assets/sam-cely.webp", label: "pAvatarCely" },
  { id: "hlava", img: "assets/sam-hlava.webp", label: "pAvatarHlava" }
];
var PROFILE_COLORS = [
  { id: "zelena", label: "pColorZelena" },
  { id: "modra", label: "pColorModra" },
  { id: "koralova", label: "pColorKoralova" },
  { id: "zluta", label: "pColorZluta" },
  { id: "fialova", label: "pColorFialova" },
  { id: "nebeska", label: "pColorNebeska" }
];
/* Původní klíče, které patří aktivnímu profilu. */
var PROFILE_LEGACY_KEYS = {
  "samovy-minihry-pokrok": "progress",
  "samovy-minihry-pokrok-variace": "progressByVar",
  "samovy-minihry-posledni-variace": "lastVariation",
  "samovy-minihry-kola": "roundResults",
  "samovy-minihry-oblibene": "favoriteGames",
  "samovy-minihry-nedavne": "recentGames",
  "samovy-minihry-cas": "playTime"
};
var profilesState = null;      /* {schema,activeId,profiles:[…]} */
var profilesSuppressSync = false;

function profileAvatar(id) {
  return PROFILE_AVATARS.filter(function (a) { return a.id === id; })[0] ||
    PROFILE_AVATARS[1];
}
function avatarForAge(a) {
  return a === "2-4" ? "predskolni" : a === "6-9" ? "cely" : "skolni";
}
/* Jméno: bez řídicích znaků, zhroucené mezery, nejvýš 24 znaků.
   Znaky jako < > se nechávají — jméno se všude vykresluje jen
   přes textContent/setAttribute, nikdy jako HTML (XSS). */
function cleanProfileName(v) {
  if (typeof v !== "string") return "";
  var s = v.replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ").trim();
  var chars = Array.from(s);
  if (chars.length > PROFILE_NAME_MAX)
    s = chars.slice(0, PROFILE_NAME_MAX).join("").trim();
  return s;
}
function validProfileId(v) {
  return typeof v === "string" &&
    /^SYN-MINIHY-PROFILE-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
      .test(v);
}
function cleanPlayTime(v) {
  if (!isPlainObject(v)) return null;
  if (typeof v.day !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(v.day)) return null;
  var sec = backupInt(v.sec, 86400);
  if (sec === null) return null;
  return { day: v.day, sec: sec };
}
/* Čas hraní po dnech (0.16.5): nejvýš 14 dní zpět, jen pro
   rodičovský přehled dnes/týden. Žádný limit ani nátlak pro
   dítě, nic se neposílá ven. Starší data bez playDays se
   odvodí z playTime, aby se dnešní čas neztratil. */
var MAX_PLAY_DAYS = 14;
function cleanPlayDays(v, strict) {
  if (v === undefined || v === null) return strict ? undefined : [];
  if (!Array.isArray(v) || v.length > MAX_PLAY_DAYS)
    return strict ? null : [];
  var seen = {}, out = [];
  for (var i = 0; i < v.length; i++) {
    var rec = cleanPlayTime(v[i]);
    if (!rec || seen[rec.day] ||
        (strict && !Object.keys(v[i]).every(function (k) {
          return k === "day" || k === "sec";
        }))) {
      if (strict) return null;
      continue;
    }
    seen[rec.day] = true; out.push(rec);
  }
  out.sort(function (a, b) { return a.day < b.day ? -1 : 1; });
  return out.slice(-MAX_PLAY_DAYS);
}
function playDaysWith(playDays, playTime) {
  var out = cleanPlayDays(playDays, false);
  if (playTime && !out.some(function (r) {
        return r.day === playTime.day;
      }))
    out.push({ day: playTime.day, sec: playTime.sec });
  out.sort(function (a, b) { return a.day < b.day ? -1 : 1; });
  return out.slice(-MAX_PLAY_DAYS);
}
function cleanProfileProgress(v) {
  var out = {};
  GAMES.forEach(function (g) {
    var n = isPlainObject(v) ? backupInt(v[g.id]) : null;
    out[g.id] = n === null ? 0 : n;
  });
  return out;
}
/* Nastavení přístupnosti per profil (0.16.10): klidný režim,
   velký text, méně pohybu, méně objektů. Každý profil má
   vlastní kopii; přepnutí profilu ji použije. Zvuk, adaptace,
   ukládání výtvorů a zámek profilu zůstávají společné. */
var ACCESS_KEYS = ["calm", "bigText", "reduceMotion", "fewerObjects"];
function currentAccess() {
  var out = {};
  ACCESS_KEYS.forEach(function (k) {
    out[k] = typeof settings !== "undefined" &&
      typeof settings[k] === "boolean" ? settings[k]
      : SETTINGS_DEFAULTS[k];
  });
  return out;
}
function cleanAccess(v) {
  if (!isPlainObject(v)) return currentAccess();
  var out = {}, fallback = currentAccess();
  ACCESS_KEYS.forEach(function (k) {
    out[k] = typeof v[k] === "boolean" ? v[k] : fallback[k];
  });
  return out;
}
function emptyProfileData() {
  return { progress: cleanProfileProgress(null), progressByVar: {},
    lastVariation: {}, roundResults: {}, favoriteGames: [],
    recentGames: [], playTime: null, playDays: [],
    access: currentAccess() };
}
/* Očištění dat profilu z úložiště (strict=false): poškozené nebo
   neznámé záznamy se zahodí, aplikace běží dál. */
function cleanProfileData(v) {
  if (!isPlainObject(v)) return emptyProfileData();
  var playTime = cleanPlayTime(v.playTime);
  return {
    progress: cleanProfileProgress(v.progress),
    progressByVar: cleanProgressByVar(v.progressByVar, false),
    lastVariation: cleanLastVariation(v.lastVariation, false),
    roundResults: cleanRoundResults(v.roundResults, false),
    favoriteGames: cleanGameIdList(v.favoriteGames, 36),
    recentGames: cleanGameIdList(v.recentGames, 4),
    playTime: playTime,
    playDays: playDaysWith(v.playDays, playTime),
    access: cleanAccess(v.access)
  };
}
function cleanProfile(v) {
  if (!isPlainObject(v) || !validProfileId(v.id)) return null;
  return {
    id: v.id,
    name: cleanProfileName(v.name),
    avatar: profileAvatar(v.avatar).id,
    color: PROFILE_COLORS.some(function (c) { return c.id === v.color; })
      ? v.color : "zelena",
    age: validAge(v.age) ? v.age : "4-6",
    data: cleanProfileData(v.data)
  };
}
/* Celý stav z úložiště; poškozený stav vrátí null a volající
   migruje z původních klíčů (pokrok se tak neztratí). */
function cleanProfilesState(v) {
  if (!isPlainObject(v) || v.schema !== 1 ||
      !Array.isArray(v.profiles) || !v.profiles.length ||
      v.profiles.length > MAX_PROFILES) return null;
  var seen = {}, list = [];
  for (var i = 0; i < v.profiles.length; i++) {
    var p = cleanProfile(v.profiles[i]);
    if (!p || seen[p.id]) return null;
    seen[p.id] = true; list.push(p);
  }
  var active = list.some(function (p) { return p.id === v.activeId; })
    ? v.activeId : list[0].id;
  return { schema: 1, activeId: active, profiles: list };
}
function newProfileId() {
  return "SYN-MINIHY-PROFILE-" + newUuid();
}
function defaultProfile(data, profileAge) {
  return { id: newProfileId(), name: "",
    avatar: avatarForAge(profileAge), color: "zelena",
    age: validAge(profileAge) ? profileAge : "4-6",
    data: data || emptyProfileData() };
}
function activeProfile() {
  if (!profilesState) return null;
  return profilesState.profiles.filter(function (p) {
    return p.id === profilesState.activeId;
  })[0] || profilesState.profiles[0];
}
function profileDisplayName(p) {
  return p && p.name ? p.name : t("profileDefaultName");
}
function profileProgressTotal(p) {
  var sum = 0;
  GAMES.forEach(function (g) { sum += p.data.progress[g.id] || 0; });
  return sum;
}
function saveProfiles() {
  if (!profilesState) return false;
  return storeSetSafe(PROFILES_KEY, profilesState);
}
/* Globální proměnné aplikace = data aktivního profilu; původní
   klíče se přepíšou zrcadlem (bez háčku, aby se nic nepřepsalo). */
function applyActiveProfileToGlobals() {
  var p = activeProfile();
  if (!p) return;
  age = p.age;
  if (p.data.access) {
    ACCESS_KEYS.forEach(function (k) {
      if (typeof p.data.access[k] === "boolean")
        settings[k] = p.data.access[k];
    });
    saveSettings();
    if (typeof applySettings === "function") applySettings();
  }
  progress = cleanProfileProgress(p.data.progress);
  progressByVar = cleanProgressByVar(p.data.progressByVar, false);
  lastVariation = cleanLastVariation(p.data.lastVariation, false);
  roundResults = cleanRoundResults(p.data.roundResults, false);
  favoriteGames = cleanGameIdList(p.data.favoriteGames, 36);
  recentGames = cleanGameIdList(p.data.recentGames, 4);
  profilesSuppressSync = true;
  try {
    localStorage.setItem("samovy-minihry-vek", age);
    storeSet("samovy-minihry-pokrok", progress);
    storeSet("samovy-minihry-pokrok-variace", progressByVar);
    storeSet("samovy-minihry-posledni-variace", lastVariation);
    storeSet("samovy-minihry-kola", roundResults);
    storeSet("samovy-minihry-oblibene", favoriteGames);
    storeSet("samovy-minihry-nedavne", recentGames);
    if (p.data.playTime) storeSet("samovy-minihry-cas", p.data.playTime);
    else storeRemove("samovy-minihry-cas");
  } catch (e) {}
  profilesSuppressSync = false;
}
/* Háčky z uloziste.js: zápis/smazání původního klíče průběžně
   ukládá právě tenhle díl dat do aktivního profilu. */
function profileFieldClean(field, value) {
  if (field === "progress") return cleanProfileProgress(value);
  if (field === "progressByVar")
    return cleanProgressByVar(value, false);
  if (field === "lastVariation")
    return cleanLastVariation(value, false);
  if (field === "roundResults")
    return cleanRoundResults(value, false);
  if (field === "favoriteGames") return cleanGameIdList(value, 36);
  if (field === "recentGames") return cleanGameIdList(value, 4);
  if (field === "playTime") return cleanPlayTime(value);
  return value;
}
function profileStoreHook(key, value) {
  if (profilesSuppressSync || !profilesState) return;
  var field = PROFILE_LEGACY_KEYS[key];
  if (!field) return;
  var p = activeProfile();
  if (!p) return;
  p.data[field] = profileFieldClean(field, value);
  if (field === "playTime" && p.data.playTime) {
    p.data.playDays = (p.data.playDays || []).filter(function (r) {
      return r.day !== p.data.playTime.day;
    });
    p.data.playDays.push({ day: p.data.playTime.day,
      sec: p.data.playTime.sec });
    p.data.playDays = cleanPlayDays(p.data.playDays, false);
  }
  saveProfiles();
}
function profileStoreRemoveHook(key) {
  if (profilesSuppressSync || !profilesState) return;
  var field = PROFILE_LEGACY_KEYS[key];
  if (!field) return;
  var p = activeProfile();
  if (!p) return;
  p.data[field] = field === "playTime" ? null
    : profileFieldClean(field, null);
  saveProfiles();
}
/* Start: načíst profily, nebo migrovat dosavadní pokrok do
   výchozího profilu bez ztráty (vč. oblíbených, času, adaptace). */
(function initProfiles() {
  var stored = cleanProfilesState(storeGet(PROFILES_KEY, null));
  if (stored) {
    profilesState = stored;
  } else {
    var data = cleanProfileData({
      progress: progress, progressByVar: progressByVar,
      lastVariation: lastVariation, roundResults: roundResults,
      favoriteGames: typeof favoriteGames !== "undefined"
        ? favoriteGames : [],
      recentGames: typeof recentGames !== "undefined"
        ? recentGames : [],
      playTime: storeGetObj("samovy-minihry-cas")
    });
    var p = defaultProfile(data, age);
    profilesState = { schema: 1, activeId: p.id, profiles: [p] };
    saveProfiles();
  }
  applyActiveProfileToGlobals();
  if (typeof ensureCreations === "function") ensureCreations();
})();
/* Přepnutí profilu dítětem na Domů (bez PINu). Uprostřed hry
   (jiná záložka, rodič) se hra klidně ukončí a jde se Domů;
   čas hraní se před přepnutím připíše původnímu profilu. */
function switchProfile(id) {
  if (!profilesState) return false;
  var target = profilesState.profiles.filter(function (p) {
    return p.id === id;
  })[0];
  if (!target) return false;
  if (typeof playSessionStop === "function") playSessionStop();
  profilesState.activeId = target.id;
  saveProfiles();
  applyActiveProfileToGlobals();
  if (typeof persistCreations === "function") persistCreations();
  if (typeof galleryProfileId !== "undefined")
    galleryProfileId = target.id;
  var inGame = typeof screenVisible === "function" &&
    (screenVisible("game") || screenVisible("done"));
  if (inGame) {
    currentGame = null; currentVariation = null; lock = true;
    stopSpeech();
    if (typeof stopSounds === "function") stopSounds();
    if (typeof setPaused === "function") setPaused(false);
    show("home");
  }
  if (typeof renderHome === "function") renderHome();
  if (typeof screenVisible === "function" && screenVisible("parent") &&
      typeof renderParent === "function") renderParent();
  return true;
}
/* Znovu načíst profily z úložiště (jiná záložka). Poškozený nebo
   smazaný stav (reset PINu jinde) znamená čerstvý výchozí profil
   a ukončení rozehrané hry. */
function reloadProfilesFromStorage() {
  var before = profilesState ? profilesState.activeId : null;
  var stored = cleanProfilesState(storeGet(PROFILES_KEY, null));
  if (!stored) {
    var p = defaultProfile(emptyProfileData(), age);
    profilesState = { schema: 1, activeId: p.id, profiles: [p] };
  } else {
    profilesState = stored;
  }
  var changed = before !== profilesState.activeId;
  applyActiveProfileToGlobals();
  if (typeof reloadCreationsFromStorage === "function")
    reloadCreationsFromStorage();
  var inGame = typeof screenVisible === "function" &&
    (screenVisible("game") || screenVisible("done"));
  if (inGame && (changed || !controlAllowsAge(age) ||
      (currentGame && !enabledGames[currentGame]))) {
    if (typeof playSessionStop === "function") playSessionStop();
    currentGame = null; currentVariation = null; lock = true;
    stopSpeech();
    if (typeof stopSounds === "function") stopSounds();
    if (typeof setPaused === "function") setPaused(false);
    show("home");
  }
  if (typeof renderHome === "function") renderHome();
  if (typeof screenVisible === "function" && screenVisible("parent") &&
      typeof renderParent === "function") renderParent();
}
/* Reset PINu maže profily: v paměti čerstvý prázdný výchozí
   profil, klíč profilů pryč (zapíše se až při další změně,
   stejně jako původní klíče po resetu). */
function resetProfilesAfterPinReset() {
  var p = defaultProfile(emptyProfileData(), age);
  profilesState = { schema: 1, activeId: p.id, profiles: [p] };
  profilesSuppressSync = true;
  storeRemove(PROFILES_KEY);
  profilesSuppressSync = false;
}
/* Přísná validace profilů v záloze: neznámá pole, cizí hodnoty,
   duplicitní ID, víc než 6 profilů nebo aktivní ID mimo seznam
   zálohu odmítnou celou. Vrací očištěný stav, nebo null. */
function cleanProfilesStrict(v) {
  if (!isPlainObject(v)) return null;
  if (!Object.keys(v).every(function (k) {
    return ["schema", "activeId", "profiles"].indexOf(k) >= 0;
  })) return null;
  if (v.schema !== 1 || !Array.isArray(v.profiles) ||
      !v.profiles.length || v.profiles.length > MAX_PROFILES)
    return null;
  var gameIds = GAMES.map(function (g) { return g.id; });
  function strictGameList(list, max) {
    if (!Array.isArray(list) || list.length > max) return null;
    var seen = {}, out = [];
    for (var i = 0; i < list.length; i++) {
      if (typeof list[i] !== "string" ||
          gameIds.indexOf(list[i]) < 0 || seen[list[i]]) return null;
      seen[list[i]] = true; out.push(list[i]);
    }
    return out;
  }
  var seenIds = {}, list = [];
  for (var i = 0; i < v.profiles.length; i++) {
    var p = v.profiles[i];
    if (!isPlainObject(p)) return null;
    if (!Object.keys(p).every(function (k) {
      return ["id", "name", "avatar", "color", "age", "data"]
        .indexOf(k) >= 0;
    })) return null;
    if (!validProfileId(p.id) || seenIds[p.id]) return null;
    seenIds[p.id] = true;
    if (typeof p.name !== "string" ||
        p.name !== cleanProfileName(p.name)) return null;
    if (!PROFILE_AVATARS.some(function (a) { return a.id === p.avatar; }))
      return null;
    if (!PROFILE_COLORS.some(function (c) { return c.id === p.color; }))
      return null;
    if (!validAge(p.age)) return null;
    var d = p.data;
    if (!isPlainObject(d)) return null;
    if (!Object.keys(d).every(function (k) {
      return ["progress", "progressByVar", "lastVariation",
        "roundResults", "favoriteGames", "recentGames", "playTime",
        "playDays", "access"].indexOf(k) >= 0;
    })) return null;
    if (!isPlainObject(d.progress) ||
        !Object.keys(d.progress).every(function (k) {
          return gameIds.indexOf(k) >= 0 &&
            backupInt(d.progress[k]) !== null;
        })) return null;
    var byVar = cleanProgressByVar(d.progressByVar, true);
    var last = cleanLastVariation(d.lastVariation, true);
    var rounds = cleanRoundResults(d.roundResults, true);
    var fav = strictGameList(d.favoriteGames, 36);
    var recent = strictGameList(d.recentGames, 4);
    if (!byVar || !last || !rounds || !fav || !recent) return null;
    var play = null;
    if (d.playTime !== null && d.playTime !== undefined) {
      play = cleanPlayTime(d.playTime);
      if (!play || !Object.keys(d.playTime).every(function (k) {
        return k === "day" || k === "sec";
      })) return null;
    }
    /* Přístupnost (0.16.10): chybějící = null, doplní volající
       ze zálohy/současného nastavení; přítomná musí být přesná. */
    var access = null;
    if (d.access !== undefined) {
      if (!isPlainObject(d.access) ||
          !Object.keys(d.access).every(function (k) {
            return ACCESS_KEYS.indexOf(k) >= 0 &&
              typeof d.access[k] === "boolean";
          }) || ACCESS_KEYS.some(function (k) {
            return typeof d.access[k] !== "boolean";
          })) return null;
      access = {};
      ACCESS_KEYS.forEach(function (k) { access[k] = d.access[k]; });
    }
    var playDays = cleanPlayDays(d.playDays, true);
    if (playDays === null) return null;
    if (playDays === undefined) playDays = playDaysWith([], play);
    else if (play && !playDays.some(function (r) {
        return r.day === play.day && r.sec === play.sec;
      })) return null;
    list.push({ id: p.id, name: p.name, avatar: p.avatar,
      color: p.color, age: p.age,
      data: { progress: cleanProfileProgress(d.progress),
        progressByVar: byVar, lastVariation: last,
        roundResults: rounds, favoriteGames: fav,
        recentGames: recent, playTime: play,
        playDays: playDays, access: access } });
  }
  if (!list.some(function (p) { return p.id === v.activeId; }))
    return null;
  return { schema: 1, activeId: v.activeId, profiles: list };
}
