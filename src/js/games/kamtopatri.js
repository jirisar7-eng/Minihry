/* Samovy minihry 0.13.0 — hra Kam to patří? (modul, skládá scripts/build.js). */
function makeSortRound(varId,count,used){
  var set=SORT_SETS[varId]||SORT_SETS.ODPAD;
  var pool=set.items.filter(function(it){
    return !(used||[]).some(function(u){ return u===it; }); });
  var item=pick(pool.length?pool:set.items);
  var correct=set.places[item.place];
  var wrong=set.places.filter(function(p){ return p!==correct; });
  var options=shuffle([correct].concat(
    sample(wrong,Math.max(0,Math.min(2,count-1)))));
  return {set:set,item:item,correct:correct,options:options};
}
function sortWhy(round){
  var place=round.correct;
  var first=tf("kamtoWhy",{item:round.item.name[lang],
    where:place.where[lang]});
  var reason=(round.item.why||place.why)[lang];
  return first+" "+reason;
}
function gameKamtopatri(){
  var round=0,total=5,used=[];
  function next(){
    if(round>=total){ finish(t("doneKamtopatri")); return; }
    setDots(round,total); feedback("");
    var r=makeSortRound(currentVariation,optionCount(),used);
    used.push(r.item);
    setTask(tf("kamtoTask",{x:r.item.name[lang]}));
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<span class="emoji" role="img" aria-label="'+
      r.item.name[lang]+'">'+r.item.emoji+
      '</span><div class="pair-caption">'+r.item.name[lang]+"</div>";
    body.appendChild(pic);
    var wrap=document.createElement("div"); wrap.className="choices";
    r.options.forEach(function(place){
      var b=document.createElement("button");
      b.type="button"; b.className="choice world bin-choice";
      b.style.borderTop="14px solid "+place.color;
      b.innerHTML=place.emoji+'<span class="choice-label">'+
        place.name[lang]+"</span>";
      b.setAttribute("aria-label",place.name[lang]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(place===r.correct){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          var why=document.createElement("div");
          why.className="world-why"; why.textContent=sortWhy(r);
          body.appendChild(why);
          if(settings.autoRead) speak(sortWhy(r));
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
