/* Samovy minihry 0.13.0 — rámec hry: zpětná vazba, Hotovo, odpovědi (modul, skládá scripts/build.js). */
function feedback(msg,good){
  var f=$("feedback");
  liveSet(f,msg||"");
  f.className="feedback"+(msg?(good?" good":" try"):"");
}
function showWhy(body,text){
  var why=document.createElement("div");
  why.className="world-why";
  why.setAttribute("role","status");
  why.setAttribute("aria-live","polite");
  body.appendChild(why);
  liveSet(why,text);
  return why;
}
function praise(){
  var msg=pick(t("praise"));
  feedback(msg,true);
  if(settings.autoRead) speak(msg);
}
function finish(text){
  playSessionStop();
  if(typeof stopSounds==="function") stopSounds();
  if(!currentGame){ renderHome(); show("home"); return; }
  if(abortIfGameDisabled()) return;
  var finishedGame=currentGame;
  if(currentGame && !countedFinish){
    countedFinish=true;
    progress[currentGame]=(progress[currentGame]||0)+1;
    storeSet("samovy-minihry-pokrok",progress);
    if(currentVariation){
      if(!isPlainObject(progressByVar[currentGame]))
        progressByVar[currentGame]={};
      var vk=variationCatalogId(currentGame,currentVariation);
      progressByVar[currentGame][vk]=(progressByVar[currentGame][vk]||0)+1;
      storeSet("samovy-minihry-pokrok-variace",progressByVar);
    }
    if(typeof boardGameFinished==="function") boardGameFinished(currentGame);
    if(settings.adapt && !isCreative(currentGame)){
      var rec=resultRecord(currentGame);
      rec.sessions=(rec.sessions||0)+1;
      storeSet("samovy-minihry-kola",roundResults);
    }
  }
  $("done-text").textContent = text || t("doneDefault");
  showAdaptOffer(finishedGame);
  show("done");
  if(settings.autoRead) speak(text || t("doneDefault"));
}

/* Výběrové odpovědi: options = [{html, label, correct}] */
function renderChoices(options,onCorrect,extraClass){
  var body=$("game-body"); body.innerHTML="";
  var wrap=document.createElement("div"); wrap.className="choices pocet-"+options.length;
  shuffle(options).forEach(function(opt){
    var b=document.createElement("button");
    b.type="button"; b.className="choice"+(extraClass?" "+extraClass:"");
    b.innerHTML=opt.html; b.setAttribute("aria-label",opt.label);
    b.addEventListener("click",function(){
      if(lock) return;
      if(opt.correct){
        lock=true; b.classList.add("correct"); recordResult(true); praise();
        setTimeout(function(){ lock=false; onCorrect(); },
          roundDelay(950,$("feedback").textContent));
      }else{
        if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
        b.classList.add("wrong"); feedback(t("tryAgain"),false);
        setTimeout(function(){ b.classList.remove("wrong"); },700);
      }
    });
    wrap.appendChild(b);
  });
  body.appendChild(wrap);
}
