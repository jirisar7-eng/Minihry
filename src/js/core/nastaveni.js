/* Samovy minihry 0.13.0 — nastavení: zvuk, přístupnost, adaptace (modul, skládá scripts/build.js). */
/* ================= Nastavení: zvuk, přístupnost, adaptace =================
   Výchozí stav je klidný: zvuk zapnutý (reproduktor u zadání funguje
   hned), ale nic se samo nepřečte — automatické čtení zapíná rodič.
   Klidný režim zapnutý, adaptace zapnutá (jen nabídka, nikdy potají).
   Nastavení i záznam kol jsou jen v tomto zařízení; PIN se sem nikdy
   nedostane a nic z toho se nesynchronizuje. */
var SETTINGS_DEFAULTS = {
  sound:true, autoRead:false,
  calm:true, bigText:false, reduceMotion:false, fewerObjects:false,
  adapt:true,
  /* Ukládání výtvorů je výchozí vypnuté: zapíná ho jen rodič za PINem. */
  saveCreations:false,
  /* Zámek přepnutí profilu (0.16.7): výchozí vypnutý, zapíná
     rodič; přepnutí na jiný profil pak chce PIN. */
  profileLock:false
};
var settings = storeGetObj("samovy-minihry-nastaveni");
Object.keys(SETTINGS_DEFAULTS).forEach(function(k){
  if(typeof settings[k]!=="boolean") settings[k]=SETTINGS_DEFAULTS[k];
});
var roundResults = cleanRoundResults(storeGetObj("samovy-minihry-kola"),false);
var currentTaskText = "";
var lastAutoSpoken = "";
var sessionHints = 0;
var paused = false;
var pausedLock = false;
var adaptOffer = null; /* {game, direction:+1|-1} */

var SETTING_DEFS = [
  {key:"sound",       group:"sound",  label:"setSound",       note:"setSoundNote"},
  {key:"autoRead",    group:"sound",  label:"setAutoRead",    note:"setAutoReadNote"},
  {key:"calm",        group:"access", label:"setCalm",        note:"setCalmNote"},
  {key:"bigText",     group:"access", label:"setBigText",     note:"setBigTextNote"},
  {key:"reduceMotion",group:"access", label:"setReduceMotion",note:"setReduceMotionNote"},
  {key:"fewerObjects",group:"access", label:"setFewerObjects",note:"setFewerObjectsNote"},
  {key:"adapt",       group:"adapt",  label:"setAdapt",       note:"setAdaptNote"},
  {key:"saveCreations",group:"creations",label:"setSaveCreations",note:"setSaveCreationsNote"},
  {key:"profileLock",group:"profiles",label:"setProfileLock",note:"setProfileLockNote"}
];
function saveSettings(){ storeSet("samovy-minihry-nastaveni",settings); }
