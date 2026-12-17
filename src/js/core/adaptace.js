/* Samovy minihry 0.13.0 — adaptace obtížnosti a záznam kol (modul, skládá scripts/build.js). */
var CREATIVE_GAMES={omalovanky:true,kresleni:true,nalepky:true,mozaika:true,xylofon:true};
function isCreative(gameId){ return !!CREATIVE_GAMES[gameId]; }
function resultRecord(gameId){
  if(!isPlainObject(roundResults[gameId]))
    roundResults[gameId]={correct:0,wrong:0,hints:0,sessions:0,level:0,last:[]};
  var rec=roundResults[gameId];
  ["correct","wrong","hints","sessions"].forEach(function(k){
    if(backupInt(rec[k])===null) rec[k]=0;
  });
  if([-1,0,1].indexOf(rec.level)<0) rec.level=0;
  if(!Array.isArray(rec.last)) rec.last=[];
  rec.last=rec.last.filter(function(x){ return typeof x==="boolean"; })
    .slice(-12);
  return rec;
}
/* Hra vypnutá v jiné záložce: stará relace nesmí hrát ani počítat
   pokrok. Při zjištění se hra ukončí a jde se Domů. */
function abortIfGameDisabled(){
  if(!currentGame) return false;
  refreshEnabledGames();
  if(enabledGames[currentGame]) return false;
  currentGame=null; currentVariation=null; lock=true;
  stopSpeech();
  if(typeof stopSounds==="function") stopSounds();
  setPaused(false);
  renderHome(); show("home");
  return true;
}
function recordResult(ok){
  if(abortIfGameDisabled()) return;
  if(!settings.adapt || !currentGame || isCreative(currentGame)) return;
  var rec=resultRecord(currentGame);
  if(ok) rec.correct++; else rec.wrong++;
  rec.last.push(!!ok);
  if(rec.last.length>12) rec.last=rec.last.slice(-12);
  storeSet("samovy-minihry-kola",roundResults);
}
function diffLevel(){
  if(!settings.adapt || !currentGame) return 0;
  var rec=isPlainObject(roundResults[currentGame])
    ? roundResults[currentGame] : null;
  var level=rec && typeof rec.level==="number" ? rec.level : 0;
  return Math.max(-1,Math.min(1,level));
}
function adaptSuggestion(gameId){
  if(!settings.adapt || !gameId || isCreative(gameId)) return 0;
  var rec=isPlainObject(roundResults[gameId])
    ? roundResults[gameId] : null;
  if(!rec) return 0;
  var level=typeof rec.level==="number" ? rec.level : 0;
  var last=(Array.isArray(rec.last)?rec.last:[]).slice(-6);
  if(last.length>=6){
    var good=last.filter(function(x){return x;}).length;
    if(good>=5 && level<1) return 1;
    if(good<=2 && level>-1) return -1;
  }
  if(sessionHints>=2 && level>-1) return -1;
  return 0;
}
function showAdaptOffer(gameId){
  adaptOffer=null;
  var box=$("adapt-box");
  box.classList.add("hidden");
  var direction=adaptSuggestion(gameId);
  if(!direction) return;
  adaptOffer={game:gameId,direction:direction};
  $("adapt-text").textContent=
    t(direction>0 ? "adaptHarder" : "adaptEasier");
  $("adapt-yes").textContent=
    t(direction>0 ? "adaptYesHarder" : "adaptYesEasier");
  $("adapt-no").textContent=t("adaptNo");
  $("adapt-yes").classList.remove("hidden");
  $("adapt-no").classList.remove("hidden");
  box.classList.remove("hidden");
  /* Okno výsledků se po nabídce vyprázdní, ať hra nenabízí pořád dokola;
     další nabídka potřebuje nové důkazy z hraní. */
  var rec=resultRecord(gameId);
  rec.last=[]; rec.hints=(rec.hints||0)+sessionHints;
  storeSet("samovy-minihry-kola",roundResults);
}
$("speak-btn").addEventListener("click",repeatTask);
$("repeat-btn").addEventListener("click",repeatTask);
$("hint-btn").addEventListener("click",showHint);
$("pause-btn").addEventListener("click",function(){ setPaused(true); });
$("pause-resume").addEventListener("click",function(){ setPaused(false); });
$("pause-home").addEventListener("click",function(){
  setPaused(false); playSessionStop(); lock=false; stopSounds(); show("home"); renderHome();
});
$("adapt-yes").addEventListener("click",function(){
  if(!adaptOffer) return;
  refreshEnabledGames();
  if(!enabledGames[adaptOffer.game]){ adaptOffer=null;
    $("adapt-box").classList.add("hidden"); return; }
  var rec=resultRecord(adaptOffer.game);
  rec.level=Math.max(-1,Math.min(1,(rec.level||0)+adaptOffer.direction));
  storeSet("samovy-minihry-kola",roundResults);
  $("adapt-text").textContent=
    t(adaptOffer.direction>0 ? "adaptDoneHarder" : "adaptDoneEasier");
  $("adapt-yes").classList.add("hidden");
  $("adapt-no").classList.add("hidden");
  adaptOffer=null;
});
$("adapt-no").addEventListener("click",function(){
  adaptOffer=null;
  $("adapt-box").classList.add("hidden");
});
applySettings();
