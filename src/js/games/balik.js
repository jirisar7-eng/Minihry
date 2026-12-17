/* Samovy minihry 0.17.0 — balík 150 her: výběrové motory (modul).
   Témata balíku (variace BALIK-*) běží na společných motorech,
   obrázky položek dosazuje náhrada emoji jako všude jinde.
   Klidné tempo, žádný časový limit ani trest za chybu. */
var BALIK_ENGINE_BY_GAME = {
  tukni:"choose", pocitej:"count", pexeso:"memory",
  trideni:"sort", nepatri:"odd", pismena:"letter",
  velkymaly:"compare", stin:"shadow", bludiste:"maze",
  kresleni:"draw", pocitani:"math", poradi:"simon",
  pravda:"truefalse"
};
function balikEngine(gameId,varId){
  if(gameId==="vzory")
    return varId.indexOf("BALIK-RADA-")===0 ? "sequence" : "pattern";
  return BALIK_ENGINE_BY_GAME[gameId] || "choose";
}
function balikThemeId(varId){
  return varId.replace(/^BALIK-(VZOR-|RADA-)?/,"");
}
function balikItems(varId){
  var rows = BALIK_THEMES[balikThemeId(varId)] ||
    BALIK_THEMES.ZVIRATA;
  return rows.map(function(a){
    return {emoji:a[0],label:{cs:a[1],sk:a[2]}};
  });
}
function balikOtherItems(varId){
  var own = balikThemeId(varId), out = [];
  Object.keys(BALIK_THEMES).forEach(function(k){
    if(k===own) return;
    BALIK_THEMES[k].forEach(function(a){
      out.push({emoji:a[0],label:{cs:a[1],sk:a[2]},theme:k});
    });
  });
  return out;
}
function balikThemeName(themeId){
  var m = BALIK_THEME_META.filter(function(x){
    return x.id===themeId; })[0];
  return m ? m[lang] : themeId;
}
/* Jedno kolo výběru: promptHtml + options [{html,label,correct}] */
function balikChoiceRound(promptHtml,options,onCorrect,extraClass){
  var body = $("game-body"); body.innerHTML = "";
  if(promptHtml){
    var pic = document.createElement("div");
    pic.className = "big-picture balik-prompt";
    pic.innerHTML = promptHtml;
    body.appendChild(pic);
  }
  var wrap = document.createElement("div");
  wrap.className = "choices pocet-" + options.length;
  shuffle(options).forEach(function(opt){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "choice" + (extraClass ? " " + extraClass : "");
    b.innerHTML = opt.html;
    b.setAttribute("aria-label",opt.label);
    b.addEventListener("click",function(){
      if(lock) return;
      if(opt.correct){
        lock = true; b.classList.add("correct");
        recordResult(true); praise();
        setTimeout(function(){ lock = false; onCorrect(); },
          roundDelay(950,$("feedback").textContent));
      }else{
        if(!b.dataset.tried){ b.dataset.tried = "1";
          recordResult(false); }
        b.classList.add("wrong");
        feedback(t("tryAgain"),false);
        setTimeout(function(){ b.classList.remove("wrong"); },700);
      }
    });
    wrap.appendChild(b);
  });
  body.appendChild(wrap);
}
function balikItemOpt(item,correct){
  return {html:'<span class="emoji" aria-hidden="true">' +
      item.emoji + '</span><span class="choice-word">' +
      item.label[lang] + "</span>",
    label:item.label[lang], correct:!!correct};
}
function balikNumOpt(n,correct){
  return {html:'<span class="balik-num">' + n + "</span>",
    label:String(n), correct:!!correct};
}
/* Sestaví jedno kolo podle motoru; vrací {task,prompt,options} */
function makeBalikRound(engine,varId){
  var items = balikItems(varId),
      count = Math.min(3, optionCount());
  var target, wrong, i;
  if(engine==="choose" || engine==="shadow"){
    target = pick(items);
    wrong = sample(items.filter(function(x){
      return x!==target; }),count-1);
    return {
      task:t(engine==="shadow" ? "balikShadow" : "balikChoose"),
      prompt:engine==="shadow"
        ? '<span class="emoji balik-shadow" aria-hidden="true">' +
          target.emoji + "</span>"
        : '<span class="balik-word">' + target.label[lang] +
          "</span>",
      options:[balikItemOpt(target,true)].concat(
        wrong.map(function(x){ return balikItemOpt(x,false); }))
    };
  }
  if(engine==="count"){
    target = pick(items);
    var n = 2 + Math.floor(Math.random()*5);
    var nums = [n];
    [n+1,n-1,n+2,n+3].forEach(function(v){
      if(v>0 && nums.indexOf(v)<0 && nums.length<count)
        nums.push(v);
    });
    var row = "";
    for(i=0;i<n;i++)
      row += '<span class="emoji" aria-hidden="true">' +
        target.emoji + "</span>";
    return {task:t("balikCount"),
      prompt:'<span class="count-items balik-count" aria-label="' +
        n + "× " + target.label[lang] + '">' + row + "</span>",
      options:nums.map(function(v){
        return balikNumOpt(v,v===n); })};
  }
  if(engine==="sort"){
    var otherTheme = pick(Object.keys(BALIK_THEMES).filter(
      function(k){ return k!==balikThemeId(varId); }));
    var fromOwn = Math.random() < 0.5;
    var pool = fromOwn ? items : BALIK_THEMES[otherTheme].map(
      function(a){ return {emoji:a[0],
        label:{cs:a[1],sk:a[2]}}; });
    target = pick(pool);
    var baskets = [balikThemeId(varId),otherTheme];
    return {task:tf("balikSort",{x:target.label[lang]}),
      prompt:'<span class="emoji" aria-hidden="true">' +
        target.emoji + "</span>",
      options:baskets.map(function(th){
        return {html:'<span class="choice-word">' +
            balikThemeName(th) + "</span>",
          label:balikThemeName(th),
          correct:(th===balikThemeId(varId))===fromOwn};
      })};
  }
  if(engine==="odd"){
    var main = sample(items,Math.max(2,count-1));
    var odd = pick(balikOtherItems(varId).filter(function(x){
      return !main.some(function(m){
        return m.emoji===x.emoji; }); }));
    return {task:t("balikOdd"), prompt:"",
      options:main.map(function(x){
        return balikItemOpt(x,false); })
        .concat([balikItemOpt(odd,true)])};
  }
  if(engine==="pattern" || engine==="sequence"){
    var trio = sample(items,3);
    var seq = engine==="pattern"
      ? [trio[0],trio[1],trio[0],trio[1]]
      : [trio[0],trio[1],trio[2],trio[0],trio[1]];
    var ans = engine==="pattern" ? trio[0] : trio[2];
    wrong = sample(items.filter(function(x){
      return x!==ans; }),count-1);
    return {task:t("balikPattern"),
      prompt:'<span class="emoji balik-seq" aria-label="' +
        seq.map(function(x){ return x.label[lang]; })
          .join(", ") + '">' +
        seq.map(function(x){ return x.emoji; }).join(" ") +
        " ❓</span>",
      options:[balikItemOpt(ans,true)].concat(
        wrong.map(function(x){ return balikItemOpt(x,false); }))};
  }
  if(engine==="letter"){
    target = pick(items);
    var first = target.label[lang].charAt(0).toUpperCase();
    var letters = [first];
    shuffle("ABCDEFGHIJKLMNOPRSTUVZ".split("")).forEach(
      function(ch){
        if(ch!==first && letters.length<count) letters.push(ch);
      });
    return {task:tf("balikLetter",{x:target.label[lang]}),
      prompt:'<span class="emoji" aria-hidden="true">' +
        target.emoji + "</span>",
      options:letters.map(function(ch){
        return {html:'<span class="balik-num">' + ch + "</span>",
          label:ch, correct:ch===first}; })};
  }
  if(engine==="math"){
    var a = 1 + Math.floor(Math.random()*8);
    var b = 1 + Math.floor(Math.random()*8);
    var plus = Math.random() < 0.6 || a <= b;
    if(!plus && a < b){ var tmp = a; a = b; b = tmp; }
    var res = plus ? a + b : a - b;
    var opts = [res];
    [res+1,res-1,res+2,res+3].forEach(function(v){
      if(v>=0 && opts.indexOf(v)<0 && opts.length<count)
        opts.push(v);
    });
    return {task:t("balikMath"),
      prompt:'<span class="balik-math">' + a +
        (plus ? " + " : " − ") + b + " = ❓</span>",
      options:opts.map(function(v){
        return balikNumOpt(v,v===res); })};
  }
  if(engine==="compare"){
    target = pick(items);
    var x = 2 + Math.floor(Math.random()*6);
    var y = 2 + Math.floor(Math.random()*6);
    if(y===x) y += 2;
    var more = Math.random() < 0.5;
    var rowX = "", rowY = "";
    for(i=0;i<x;i++) rowX += target.emoji;
    for(i=0;i<y;i++) rowY += target.emoji;
    return {task:t(more ? "balikMore" : "balikFewer"),
      prompt:"",
      options:[
        {html:'<span class="emoji balik-count" aria-hidden="true">' +
            rowX + "</span>",
         label:x + "× " + target.label[lang],
         correct:more ? x>y : x<y},
        {html:'<span class="emoji balik-count" aria-hidden="true">' +
            rowY + "</span>",
         label:y + "× " + target.label[lang],
         correct:more ? y>x : y<x}
      ]};
  }
  /* truefalse */
  target = pick(items);
  var truth = Math.random() < 0.5;
  var shown = truth ? target : pick(items.filter(function(z){
    return z!==target; }));
  return {task:tf("balikTrue",{x:target.label[lang]}),
    prompt:'<span class="emoji" aria-hidden="true">' +
      shown.emoji + "</span>",
    options:[
      {html:'<span class="choice-word">' + t("balikYes") +
          "</span>", label:t("balikYes"), correct:truth},
      {html:'<span class="choice-word">' + t("balikNo") +
          "</span>", label:t("balikNo"), correct:!truth}
    ]};
}
function gameBalik(){
  var engine = balikEngine(currentGame,currentVariation);
  if(engine==="memory") return balikMemory();
  if(engine==="simon") return balikSimon();
  if(engine==="maze") return balikMaze();
  if(engine==="draw") return balikDraw();
  var round = 0, total = 5;
  function next(){
    if(round>=total){ finish(t("doneBalik")); return; }
    setDots(round,total); feedback("");
    var r = makeBalikRound(engine,currentVariation);
    setTask(r.task);
    balikChoiceRound(r.prompt,r.options,function(){
      round++; next();
    },"world");
  }
  next();
}
