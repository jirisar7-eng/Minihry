/* Samovy minihry 0.13.0 — Domů: karty her a ovládání (modul, skládá scripts/build.js). */
/* ================= Domů ================= */
function renderHome(){
  document.querySelectorAll(".age-btn").forEach(function(b){
    b.classList.toggle("on", b.dataset.age===age);
    b.setAttribute("aria-pressed", b.dataset.age===age ? "true" : "false");
    b.querySelector(".age-main").textContent = t("ageMain")[b.dataset.age];
    b.querySelector("small").textContent = t("ageSub")[b.dataset.age];
  });
  $("hero-sam").src = SAM_BY_AGE[age];
  $("hero-sam").alt = t("heroAlt");
  var g=$("games"); g.innerHTML="";
  var ageRange={"2-4":[2,4],"4-6":[4,6],"6-9":[6,9]}[age];
  var lastGroup=null;
  GAMES.filter(function(game){ return enabledGames[game.id] && controlAllowsGame(game.id); })
    .sort(function(a,b){
      function fits(g){ return (g.minAge<=ageRange[1]&&g.maxAge>=ageRange[0])?0:1; }
      return fits(a)-fits(b) || a.minAge-b.minAge;
    }).forEach(function(game){
    var group=(game.minAge<=ageRange[1]&&game.maxAge>=ageRange[0])?"age":"more";
    if(group!==lastGroup){
      lastGroup=group;
      var h=document.createElement("h2");
      h.className="game-group-title";
      h.textContent=t(group==="age"?"homeForAge":"homeMore");
      g.appendChild(h);
    }
    var b=document.createElement("button");
    b.type="button"; b.className="game-card";
    b.setAttribute("aria-label",t("playGame")+game.name[lang]);
    b.dataset.catalog=gameCatalogId(game.id);
    b.innerHTML =
      '<img src="'+game.img+'" alt="" style="object-position:'+game.pos+'">' +
      '<span class="gc-body"><span class="gc-name">'+game.name[lang]+'</span>' +
      '<span class="gc-desc" style="display:block">'+game.desc[lang]+'</span>' +
      '<span class="chip '+game.chip+'">'+game.age[lang]+'</span></span>';
    b.addEventListener("click",function(){ startGame(game.id); });
    g.appendChild(b);
  });
}
document.querySelectorAll(".age-btn").forEach(function(b){
  b.addEventListener("click",function(){
    age=b.dataset.age;
    try{ localStorage.setItem("samovy-minihry-vek",age); }catch(e){}
    renderHome();
  });
});
$("parent-btn").addEventListener("click",openParentGate);
$("pin-back").addEventListener("click",function(){
  clearParentAuth();
  if(pinLockTimer){ clearInterval(pinLockTimer); pinLockTimer=null; }
  pinBuffer=""; show("home");
});
$("parent-back").addEventListener("click",function(){ clearParentAuth(); show("home"); renderHome(); });
$("pin-forgot").addEventListener("click",function(){
  $("pin-reset-box").classList.remove("hidden");
});
$("pin-reset-no").addEventListener("click",function(){
  $("pin-reset-box").classList.add("hidden");
});
$("pin-reset-yes").addEventListener("click",function(){
  storeRemove("samovy-minihry-pin");
  storeRemove("samovy-minihry-pin-lock");
  storeRemove("samovy-minihry-hry");
  storeRemove("samovy-minihry-pokrok");
  storeRemove("samovy-minihry-pokrok-variace");
  storeRemove("samovy-minihry-posledni-variace");
  storeRemove("samovy-minihry-kola");
  storeRemove("samovy-minihry-vytvory");
  settings.saveCreations=false; saveSettings();
  progressByVar={}; lastVariation={}; roundResults={};
  GAMES.forEach(function(g){ enabledGames[g.id]=true; progress[g.id]=0; });
  pinBuffer=""; pinFails=0; pinLockedUntil=0;
  clearParentAuth();
  renderHome(); show("home");
});
$("pin-change").addEventListener("click",function(){ if(requireParent()) openPin("change"); });
document.querySelectorAll("#lang-seg button").forEach(function(b){
  b.addEventListener("click",function(){
    if(requireParent()) setLang(b.dataset.lang);
  });
});
document.querySelectorAll("#parent-age-seg button").forEach(function(b){
  b.addEventListener("click",function(){
    if(!requireParent()) return;
    if(!validAge(b.dataset.age)) return;
    age=b.dataset.age;
    try{ localStorage.setItem("samovy-minihry-vek",age); }catch(e){}
    renderParent(); renderHome();
  });
});
$("progress-reset").addEventListener("click",function(){
  if(!requireParent()) return;
  $("progress-reset-box").classList.remove("hidden");
});
$("progress-reset-no").addEventListener("click",function(){
  $("progress-reset-box").classList.add("hidden");
});
$("progress-reset-yes").addEventListener("click",function(){
  if(!requireParent()) return;
  GAMES.forEach(function(g){ progress[g.id]=0; });
  progressByVar={}; roundResults={};
  storeRemove("samovy-minihry-kola");
  storeSet("samovy-minihry-pokrok",progress);
  storeSet("samovy-minihry-pokrok-variace",progressByVar);
  $("progress-reset-box").classList.add("hidden");
  renderParent(); parentNote(t("pProgressDone"),true);
});
$("creations-delete-all").addEventListener("click",function(){
  if(!requireParent()) return;
  $("creations-delete-box").classList.remove("hidden");
});
$("creations-delete-no").addEventListener("click",function(){
  $("creations-delete-box").classList.add("hidden");
});
$("creations-delete-yes").addEventListener("click",function(){
  if(!requireParent()) return;
  storeRemove("samovy-minihry-vytvory");
  $("creations-delete-box").classList.add("hidden");
  renderCreations(); parentNote(t("creationsDeleted"),true);
});
$("exit-btn").addEventListener("click",function(){ setPaused(false); lock=false; stopSpeech(); stopSounds(); show("home"); });
$("home-btn").addEventListener("click",function(){ stopSpeech(); stopSounds(); show("home"); });
$("again-btn").addEventListener("click",function(){ if(currentGame) startGame(currentGame,currentVariation); });
