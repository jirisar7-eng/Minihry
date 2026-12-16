/* Samovy minihry 0.12.0 — hra Počasí (společný běh světa) (modul, skládá scripts/build.js). */
function makeWorldRound(gameId,varId,count){
  var pool=(WORLD_SETS[gameId]||{})[varId]||[];
  var question=pick(pool);
  var correct=question.options.filter(function(o){ return o[3]===1; })[0];
  var wrong=question.options.filter(function(o){ return o[3]!==1; });
  var options=[correct].concat(sample(wrong,Math.max(0,Math.min(2,count-1))));
  return {question:question,options:shuffle(options)};
}
function gameWorld(gameId,doneKey){
  var pool=(WORLD_SETS[gameId]||{})[currentVariation]||[];
  var questions=sample(pool,Math.min(5,pool.length));
  var round=0,total=questions.length;
  function next(){
    if(round>=total){ finish(t(doneKey)); return; }
    setDots(round,total); feedback("");
    var q=questions[round];
    setTask(q.q[lang]);
    var correct=q.options.filter(function(o){ return o[3]===1; })[0];
    var wrong=q.options.filter(function(o){ return o[3]!==1; });
    var options=shuffle([correct].concat(
      sample(wrong,Math.max(0,Math.min(2,optionCount()-1)))));
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<span class="emoji" aria-hidden="true">'+q.emoji+"</span>";
    body.appendChild(pic);
    var wrap=document.createElement("div"); wrap.className="choices";
    options.forEach(function(opt){
      var b=document.createElement("button");
      b.type="button"; b.className="choice world";
      b.innerHTML=opt[0]+'<span class="choice-label">'+
        (lang==="sk"?opt[2]:opt[1])+"</span>";
      b.setAttribute("aria-label",lang==="sk"?opt[2]:opt[1]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(opt[3]===1){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          var why=document.createElement("div");
          why.className="world-why"; why.textContent=q.why[lang];
          body.appendChild(why);
          if(settings.autoRead) speak(q.why[lang]);
          var tools=toolRow(body);
          var nextBtn=addToolBtn(tools,t("worldNext"),function(){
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
function gamePocasi(){ gameWorld("pocasi","donePocasi"); }
