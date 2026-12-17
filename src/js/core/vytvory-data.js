/* Samovy minihry 0.16.5 — výtvory zvlášť per dětský profil (data).
   Ukládání dál jen se souhlasem rodiče (settings.saveCreations,
   výchozí vypnuto, přepínač za PINem) a jen lokálně v zařízení.
   Nový klíč drží mapu profil -> výtvory; původní společný klíč
   zrcadlí výtvory aktivního profilu (migrace ze starších verzí
   bez ztráty a starší verze vidí aktivní profil). Společné
   výtvory z doby před profily patří aktivnímu/výchozímu profilu.
   Limity proti zaplnění úložiště: nejvýš 12 výtvorů na profil,
   24 celkem a 720 000 znaků celkem (stejný celkový rozpočet,
   jaký měla společná galerie 12 x 60 000). Nejstarší výtvor
   téhož profilu ustoupí novému; výtvory sourozence se nikdy
   nemažou — když je celkové místo plné, nový výtvor se prostě
   neuloží. Zápis se ověřuje zpětným čtením; při chybě (kvóta)
   se vrátí původní stav a uložení vrátí false. */
var CREATIONS_KEY = "samovy-minihry-vytvory";
var CREATIONS_PROFILES_KEY = "samovy-minihry-vytvory-profily";
var MAX_CREATIONS = 12;              /* na jeden profil */
var MAX_CREATION_CHARS = 60000;      /* jeden výtvor */
var MAX_CREATIONS_TOTAL = 24;        /* všechny profily */
var MAX_CREATIONS_TOTAL_CHARS = 720000;
var creationsByProfile = null;       /* {profileId: [výtvory]} */
var creationsReady = false;

function cleanCreationList(list) {
  if (!Array.isArray(list)) return [];
  /* I vlastní úložiště je nedůvěryhodné: poškozený/cizí záznam
     se zahodí stejnou sanitizací jako import (XSS obrana). */
  var seen = {}, out = [];
  list.forEach(function (c) {
    var clean = sanitizeCreation(c);
    if (!clean && isPlainObject(c) && typeof c.id === "string" &&
        /^[A-Za-z0-9-]{1,80}$/.test(c.id)) {
      /* Starší lokální ID bez prefixu SYN- se přijme, když data
         projdou; ID se nikam nevkládá jako HTML. */
      clean = sanitizeCreation({ id: "SYN-MINIHY-CREATION-" + c.id,
        game: c.game, variation: c.variation, at: c.at, data: c.data });
      if (clean) clean.id = c.id;
    }
    if (clean && !seen[clean.id]) { seen[clean.id] = true; out.push(clean); }
  });
  return out.slice(-MAX_CREATIONS);
}
function creationsMapCount(map) {
  return Object.keys(map).reduce(function (n, id) {
    return n + map[id].length;
  }, 0);
}
function creationsMapChars(map) {
  return Object.keys(map).reduce(function (n, id) {
    return n + JSON.stringify(map[id]).length;
  }, 0);
}
/* Ořez mapy z úložiště/migrace na limity: ustoupí nejstarší
   výtvory napříč profily (jen při načítání cizích/poškozených
   dat; běžné ukládání sourozenci nic nemaže, viz saveCreation). */
function trimCreationsMap(map) {
  Object.keys(map).forEach(function (id) {
    map[id] = map[id].slice(-MAX_CREATIONS);
    if (!map[id].length) delete map[id];
  });
  while (creationsMapCount(map) > MAX_CREATIONS_TOTAL ||
         creationsMapChars(map) > MAX_CREATIONS_TOTAL_CHARS) {
    var oldestId = null, oldestAt = Infinity;
    Object.keys(map).forEach(function (id) {
      if (map[id].length && map[id][0].at < oldestAt) {
        oldestAt = map[id][0].at; oldestId = id;
      }
    });
    if (!oldestId) break;
    map[oldestId].shift();
    if (!map[oldestId].length) delete map[oldestId];
  }
  return map;
}
function persistCreations() {
  if (!creationsByProfile ||
      !creationsMapCount(creationsByProfile))
    return storeRemoveSafe(CREATIONS_PROFILES_KEY) &
           storeRemoveSafe(CREATIONS_KEY) ? true : false;
  var active = activeProfile();
  var mirror = active ? (creationsByProfile[active.id] || []) : [];
  var okNew = storeSetSafe(CREATIONS_PROFILES_KEY,
    { schema: 1, byProfile: creationsByProfile });
  var okMirror = storeSetSafe(CREATIONS_KEY, mirror);
  return okNew && okMirror;
}
/* Jednorázová migrace při startu (volá initProfiles): mapa per
   profil + společné výtvory do aktivního profilu, sloučené podle
   ID bez duplicit a bez ztráty. Osiřelé výtvory neznámého
   profilu (poškozený stav profilů) jdou také aktivnímu, aby se
   neztratily; smazaný profil si své výtvory maže výslovně. */
function ensureCreations() {
  if (creationsReady) return creationsByProfile;
  creationsReady = true;
  creationsByProfile = {};
  if (!profilesState) return creationsByProfile;
  var known = {};
  profilesState.profiles.forEach(function (p) { known[p.id] = true; });
  var activeId = profilesState.activeId;
  var orphans = [];
  var stored = storeGet(CREATIONS_PROFILES_KEY, null);
  if (isPlainObject(stored) && stored.schema === 1 &&
      isPlainObject(stored.byProfile)) {
    Object.keys(stored.byProfile).forEach(function (id) {
      var list = cleanCreationList(stored.byProfile[id]);
      if (!list.length) return;
      if (known[id]) creationsByProfile[id] = list;
      else orphans = orphans.concat(list);
    });
  }
  var legacy = cleanCreationList(storeGet(CREATIONS_KEY, []));
  var merged = (creationsByProfile[activeId] || [])
    .concat(orphans).concat(legacy);
  var seen = {}, dedup = [];
  merged.forEach(function (c) {
    if (!seen[c.id]) { seen[c.id] = true; dedup.push(c); }
  });
  dedup.sort(function (a, b) { return a.at - b.at; });
  if (dedup.length) creationsByProfile[activeId] = dedup;
  else delete creationsByProfile[activeId];
  trimCreationsMap(creationsByProfile);
  /* Zapsat jen když něco existuje nebo klíče už byly; čerstvá
     aplikace bez výtvorů žádné klíče nezakládá. Při chybě
     zápisu zůstává mapa v paměti a uložení to pozná později. */
  var hadKeys = false;
  try {
    hadKeys = localStorage.getItem(CREATIONS_KEY) !== null ||
      localStorage.getItem(CREATIONS_PROFILES_KEY) !== null;
  } catch (e) {}
  if (creationsMapCount(creationsByProfile) || hadKeys)
    persistCreations();
  return creationsByProfile;
}
/* Jiná záložka změnila výtvory/profily: znovu načíst ze
   úložiště (bez slučování zrcadla navíc, migrace už proběhla). */
function reloadCreationsFromStorage() {
  creationsReady = false;
  creationsByProfile = null;
  ensureCreations();
}
function loadCreations(profileId) {
  ensureCreations();
  var id = profileId || (profilesState && profilesState.activeId);
  if (!id || !creationsByProfile[id]) return [];
  return creationsByProfile[id].slice();
}
function loadAllCreations() {
  ensureCreations();
  return JSON.parse(JSON.stringify(creationsByProfile));
}
function saveCreation(gameId, varId, data) {
  if (!settings.saveCreations) return false;
  if (!gameId || !data || !profilesState) return false;
  refreshEnabledGames();
  if (!enabledGames[gameId]) return false;
  /* Ukládá se jen sanitizovaný tvar (stejný jako import). */
  var cleanData = backupCreationData(gameId, data);
  if (!cleanData) return false;
  var rec = { id: "SYN-MINIHY-CREATION-" + newUuid(), game: gameId,
    variation: varId || null, at: Date.now(), data: cleanData };
  if (JSON.stringify(rec).length > MAX_CREATION_CHARS) return false;
  ensureCreations();
  var prev = creationsByProfile;
  var next = JSON.parse(JSON.stringify(prev));
  var id = profilesState.activeId;
  if (!next[id]) next[id] = [];
  next[id].push(rec);
  while (next[id].length > MAX_CREATIONS) next[id].shift();
  /* Celkový limit: ustoupí jen nejstarší výtvory téhož profilu;
     když ani to nestačí (plno od sourozenců), neuloží se nic. */
  while (creationsMapCount(next) > MAX_CREATIONS_TOTAL ||
         creationsMapChars(next) > MAX_CREATIONS_TOTAL_CHARS) {
    if (next[id].length <= 1) return false;
    next[id].shift();
  }
  creationsByProfile = next;
  if (!persistCreations()) {
    creationsByProfile = prev;
    persistCreations(); /* best-effort návrat původního stavu */
    return false;
  }
  return true;
}
function deleteCreation(id, profileId) {
  ensureCreations();
  var owner = profileId ||
    (profilesState && profilesState.activeId);
  var list = owner && creationsByProfile[owner];
  if (!list) return false;
  var prev = creationsByProfile;
  var next = JSON.parse(JSON.stringify(prev));
  for (var i = 0; i < next[owner].length; i++) {
    if (next[owner][i].id === id) { next[owner].splice(i, 1); break; }
  }
  if (next[owner].length === list.length) return false;
  if (!next[owner].length) delete next[owner];
  creationsByProfile = next;
  if (!persistCreations()) {
    creationsByProfile = prev;
    persistCreations();
    return false;
  }
  return true;
}
/* Smazání všech výtvorů jednoho profilu (galerie za PINem);
   ostatní profily zůstávají. */
function deleteCreationsForProfile(profileId) {
  ensureCreations();
  if (!profileId || !creationsByProfile[profileId]) return false;
  var prev = creationsByProfile;
  var next = JSON.parse(JSON.stringify(prev));
  delete next[profileId];
  creationsByProfile = next;
  if (!persistCreations()) {
    creationsByProfile = prev;
    persistCreations();
    return false;
  }
  return true;
}
/* Smazání profilu maže i jeho výtvory (jen za PINem, potvrzené
   v rodičích); volá deleteProfile. */
function removeCreationsForProfile(profileId) {
  return deleteCreationsForProfile(profileId);
}
/* Reset PINu maže výtvory všech profilů i oba klíče. */
function resetCreationsAfterPinReset() {
  creationsByProfile = {};
  creationsReady = true;
  storeRemoveSafe(CREATIONS_PROFILES_KEY);
  storeRemoveSafe(CREATIONS_KEY);
  if (typeof galleryProfileId !== "undefined")
    galleryProfileId = null;
}
