/* Samovy minihry 0.13.0 — nápověda a pauza (modul, skládá scripts/build.js). */
var HINT_KEYS = {
  tukni:"hintTukni", pexeso:"hintPexeso", trideni:"hintTrideni",
  puzzle:"hintPuzzle", pocitej:"hintPocitej", pismena:"hintPismena",
  omalovanky:"hintOmalovanky", bludiste:"hintBludiste",
  rozdil:"hintRozdil", vzory:"hintVzory",
  stin:"hintStin", patri:"hintPatri", nepatri:"hintNepatri",
  pribeh:"hintPribeh", schoval:"hintSchoval",
  kresleni:"hintKresleni", nalepky:"hintNalepky", mozaika:"hintMozaika",
  pocasi:"hintPocasi", zviratka:"hintZviratka",
  xylofon:"hintXylofon", rytmus:"hintRytmus",
  slysim:"hintSlysim", nastroj:"hintNastroj",
  hodiny:"hintHodiny", slova:"hintSlova", mujden:"hintMujden",
  kamtopatri:"hintKamtopatri",
  tecky:"hintTecky", bubliny:"hintBubliny",
  obchudek:"hintObchudek", sifry:"hintSifry",
  tvarovy:"hintTvarovy", codela:"hintCodela",
  opak:"hintOpak", velkymaly:"hintVelky"
};
function showHint(){
  sessionHints++;
  var key=(!currentVariation || !currentGame)
    ? "hintPicker" : (HINT_KEYS[currentGame]||"hintPicker");
  var box=$("hint-box");
  box.textContent="💡 "+t(key);
  box.classList.remove("hidden");
  if(settings.autoRead) speak(t(key));
}
function setPaused(on){
  paused=!!on;
  var overlay=$("pause-overlay");
  if(paused){
    pausedLock=lock; lock=true; stopSpeech();
    if(typeof stopSounds==="function") stopSounds();
    $("pause-sam").src=SAM_BY_AGE[age];
    overlay.classList.remove("hidden");
    try{ $("game-body").inert=true; }catch(e){}
    var resume=$("pause-resume"); if(resume && resume.focus) resume.focus();
  }else{
    lock=pausedLock;
    overlay.classList.add("hidden");
    try{ $("game-body").inert=false; }catch(e){}
  }
}

/* Jemná adaptace: záznam kol lokálně, nabídka až na obrazovce Hotovo,
   nikdy potají, bez trestů a bez žebříčku. Vypnutá adaptace
   nezaznamenává nic. Omalovánky (tvoření bez správně/špatně) se
   nehodnotí. */
