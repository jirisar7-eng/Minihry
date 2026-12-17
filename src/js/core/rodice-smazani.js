/* Samovy minihry 0.16.6 — smazání všech dat aplikace (modul).
   Jen rodič za PINem a po potvrzení: smaže všechny klíče
   samovy-minihry-* kromě jazyka (jazyk není osobní údaj) —
   PIN, profily, výtvory, pokrok, nastavení, přepínače her,
   čas, oblíbené/nedávné, párování, Control i ID. Aplikace se
   vrátí do stavu jako při prvním spuštění a rodič si nastaví
   nový PIN. Nic se neposílá ven; smazání je nevratné, zálohu
   si rodič může předem uložit v části Záloha a obnova. */
function eraseAllData() {
  if (!requireParent()) return false;
  var keys = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && k.indexOf("samovy-minihry-") === 0 &&
          k !== "samovy-minihry-lang") keys.push(k);
    }
  } catch (e) {}
  keys.forEach(function (k) {
    try { localStorage.removeItem(k); } catch (e) {}
  });
  /* Paměťový stav zpět na výchozí, stejně jako čerstvý start. */
  age = "4-6";
  settings = {};
  Object.keys(SETTINGS_DEFAULTS).forEach(function (k) {
    settings[k] = SETTINGS_DEFAULTS[k];
  });
  progress = {}; progressByVar = {}; lastVariation = {};
  roundResults = {}; favoriteGames = []; recentGames = [];
  pendingBackup = null;
  GAMES.forEach(function (g) {
    enabledGames[g.id] = true; progress[g.id] = 0;
  });
  resetProfilesAfterPinReset();
  resetCreationsAfterPinReset();
  profileFormState = null; profileDeleteId = null;
  galleryProfileId = null;
  pinBuffer = ""; pinFails = 0; pinLockedUntil = 0;
  if (pinLockTimer) { clearInterval(pinLockTimer); pinLockTimer = null; }
  clearParentAuth();
  applySettings();
  renderHome();
  show("home");
  return true;
}
$("erase-all").addEventListener("click", function () {
  if (!requireParent()) return;
  openConfirm("erase-all-box");
});
$("erase-all-no").addEventListener("click", function () {
  closeConfirm("erase-all-box");
});
$("erase-all-yes").addEventListener("click", function () {
  if (!requireParent()) return;
  $("erase-all-box").classList.add("hidden");
  eraseAllData();
});
