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
  opak:"hintOpak", velkymaly:"hintVelky",
  pocitani:"hintPocitani", poradi:"hintPoradi",
  pravda:"hintPravda"
};
function showHint(){
  sessionHints++;
  var key=(!currentVariation || !currentGame)
    ? "hintPicker" : (HINT_KEYS[currentGame]||"hintPicker");
  var box=$("hint-box");
  liveSet(box,"💡 "+t(key));
  box.classList.remove("hidden");
  if(settings.autoRead) speak(t(key));
}
function pauseInert(on){
  /* Modální pauza: inertní je vše na herní obrazovce mimo overlay
     (nadpis, zadání, lišta, tělo hry, hláška), ne jen tělo hry. */
  var screen=$("screen-game");
  if(!screen) return;
  Array.prototype.forEach.call(screen.children,function(el){
    if(el.id==="pause-overlay") return;
    try{ el.inert=!!on; }catch(e){}
    if(on) el.setAttribute("aria-hidden","true");
    else el.removeAttribute("aria-hidden");
  });
}
function setPaused(on){
  var wasPaused=paused;
  paused=!!on;
  if(paused) playSessionStop();
  else if(wasPaused&&screenVisible("game")&&currentVariation)
    playSessionStart();
  var overlay=$("pause-overlay");
  if(paused){
    pausedLock=lock; lock=true; stopSpeech();
    if(typeof stopSounds==="function") stopSounds();
    $("pause-sam").src=SAM_BY_AGE[age];
    overlay.classList.remove("hidden");
    pauseInert(true);
    focusEl($("pause-resume"));
  }else{
    lock=pausedLock;
    overlay.classList.add("hidden");
    pauseInert(false);
    /* Návrat fokusu na Pauzu jen při skutečném pokračování,
       ne při odchodu Domů / ukončení hry. */
    if(wasPaused && screenVisible("game") &&
       document.activeElement &&
       $("pause-overlay").contains(document.activeElement))
      focusEl($("pause-btn"));
  }
}
document.addEventListener("keydown",function(ev){
  if(!paused) return;
  if(ev.key==="Escape"){ ev.preventDefault(); setPaused(false); return; }
  if(ev.key==="Tab"){
    /* Pojistka pro prostředí bez inert: fokus drží v overlay. */
    var btns=[$("pause-resume"),$("pause-home")].filter(Boolean);
    var idx=btns.indexOf(document.activeElement);
    ev.preventDefault();
    var next=ev.shiftKey ?
      btns[(idx<=0?btns.length:idx)-1] :
      btns[(idx+1)%btns.length];
    focusEl(next);
  }
});

/* Jemná adaptace: záznam kol lokálně, nabídka až na obrazovce Hotovo,
   nikdy potají, bez trestů a bez žebříčku. Vypnutá adaptace
   nezaznamenává nic. Omalovánky (tvoření bez správně/špatně) se
   nehodnotí. */
