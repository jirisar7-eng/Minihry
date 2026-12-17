/* Samovy minihry 0.13.0 — společná zvuková volba (modul, skládá scripts/build.js). */
function makeSoundRound(pool,count){
  var target=pick(pool);
  var wrong=pool.filter(function(id){ return id!==target; });
  var options=shuffle([target].concat(
    sample(wrong,Math.max(0,Math.min(2,count-1)))));
  return {target:target,options:options};
}
function gameSoundChoice(cfg){
  var pool=cfg.pools[currentVariation]||[];
  var targets=sample(pool,Math.min(5,pool.length));
  var round=0,total=targets.length;
  function next(){
    if(round>=total){ stopSounds(); finish(t(cfg.doneKey)); return; }
    setTask(t(cfg.taskKey));
    setDots(round,total); feedback("");
    var target=targets[round];
    var wrong=pool.filter(function(id){ return id!==target; });
    var options=shuffle([target].concat(
      sample(wrong,Math.max(0,Math.min(2,optionCount()-1)))));
    var body=$("game-body"); body.innerHTML="";
    soundOffNote(body);
    var clue=document.createElement("div");
    clue.className="clue-box"+(settings.sound?" hidden":"");
    clue.textContent=cfg.items[target].clue[lang];
    var tools=toolRow(body);
    addToolBtn(tools,t("playSound"),function(){ cfg.play(target); },"finish");
    addToolBtn(tools,t("visualClue"),function(){
      clue.classList.remove("hidden");
    });
    body.appendChild(clue);
    var wrap=document.createElement("div"); wrap.className="choices";
    options.forEach(function(id){
      var item=cfg.items[id];
      var b=document.createElement("button");
      b.type="button"; b.className="choice world";
      b.dataset.sound=id;
      b.innerHTML=item.emoji+'<span class="choice-label">'+
        item.name[lang]+"</span>";
      b.setAttribute("aria-label",item.name[lang]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(id===target){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          /* 0.16.30: nápovědu po správné odpovědi skrýt, ať se
             stejný text neopakuje v jediné zpětné vazbě pod ní. */
          clue.classList.add("hidden");
          showWhy(body,item.name[lang]+". "+item.clue[lang]);
          var nextTools=toolRow(body);
          var nextBtn=addToolBtn(nextTools,t("worldNext"),function(){
            lock=false; round++; next();
          },"finish");
          nextBtn.classList.add("world-next");
          if(nextBtn.focus) nextBtn.focus();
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
  next();
}
