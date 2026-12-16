/* Samovy minihry 0.13.0 — hra Můj den (modul, skládá scripts/build.js). */
function makeDaySequence(varId,steps,used){
  var pool=(DAY_SEQUENCES[varId]||DAY_SEQUENCES.DEN).filter(function(s){
    return s.steps.length===steps&&
      !(used||[]).some(function(u){ return u===s; });
  });
  if(!pool.length)
    pool=(DAY_SEQUENCES[varId]||DAY_SEQUENCES.DEN).filter(function(s){
      return !(used||[]).some(function(u){ return u===s; }); });
  return {sequence:pick(pool)};
}
function gameMujden(){
  var round=0,total=4,usedSeq=[],usedQ=[];
  function stepsWanted(){
    if(settings.fewerObjects||diffLevel()<0||age==="2-4") return 3;
    if(diffLevel()>0||age==="6-9") return 4;
    return round%2?4:3;
  }
  function next(){
    if(round>=total){ finish(t("doneMujden")); return; }
    setDots(round,total); feedback("");
    if(round%2===1){ dayQuestion(); return; }
    setTask(t("mujdenSeqTask"));
    var seq=makeDaySequence(currentVariation,stepsWanted(),usedSeq).sequence;
    usedSeq.push(seq);
    var steps=seq.steps,placed=0;
    var body=$("game-body"); body.innerHTML="";
    var strip=document.createElement("div"); strip.className="story-strip";
    var slots=steps.map(function(_,i){
      var s=document.createElement("span");
      s.className="story-slot"; s.textContent=String(i+1);
      s.setAttribute("aria-hidden","true");
      strip.appendChild(s); return s;
    });
    body.appendChild(strip);
    var cards=document.createElement("div"); cards.className="story-cards";
    var order=shuffle(steps.map(function(_,i){ return i; }));
    if(order.every(function(v,i){ return v===i; })) order.reverse();
    order.forEach(function(stepIdx){
      var step=steps[stepIdx];
      var b=document.createElement("button");
      b.type="button"; b.className="story-card";
      b.dataset.step=stepIdx;
      b.setAttribute("aria-label",itemName(step));
      b.innerHTML="<span aria-hidden=\"true\">"+step[0]+
        '</span><span class="story-name">'+itemName(step)+"</span>";
      b.addEventListener("click",function(){
        if(lock||b.classList.contains("placed")) return;
        if(stepIdx===placed){
          b.classList.add("placed"); b.disabled=true;
          slots[placed].textContent=step[0];
          slots[placed].classList.add("filled");
          placed++; recordResult(true);
          if(placed>=steps.length){
            lock=true;
            var why=steps.map(function(s){ return itemName(s); }).join(" → ");
            feedback(why,true);
            if(settings.autoRead) speak(why);
            var tools=toolRow(body);
            var nextBtn=addToolBtn(tools,t("worldNext"),function(){
              lock=false; round++; next();
            },"finish");
            nextBtn.classList.add("world-next");
            if(nextBtn.focus) nextBtn.focus();
          }else{
            feedback(t("mujdenNext"),true);
          }
        }else{
          if(b.dataset.triedStep!==String(placed)){
            b.dataset.triedStep=String(placed); recordResult(false);
          }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      cards.appendChild(b);
    });
    body.appendChild(cards);
  }
  function dayQuestion(){
    var pool=(DAY_QUESTIONS[currentVariation]||DAY_QUESTIONS.DEN)
      .filter(function(q){
        return !usedQ.some(function(u){ return u===q; }); });
    var q=pick(pool.length?pool:DAY_QUESTIONS[currentVariation]);
    usedQ.push(q);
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
