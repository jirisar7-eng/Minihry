/* Samovy minihry 0.13.0 — hra Vzory a řady (modul, skládá scripts/build.js). */
/* ================= 10) Vzory a řady ================= */
function gameVzory(){
  var SETS={
    BARVY:{kind:"color",items:["#D96A4E","#3E7FB8","#E9A820","#1F7A68","#7A6FC2","#E58BB1"]},
    TVARY:{kind:"shape",items:[["●","#3E7FB8"],["▲","#D96A4E"],["■","#1F7A68"],["★","#E9A820"],["♥","#C23B4E"]]},
    OVOCE:{kind:"emoji",items:["🍎","🍌","🍐","🍓","🍇","🍊"]},
    ZVIRATA:{kind:"emoji",items:["🐶","🐱","🐰","🐷","🐸","🦋"]},
    VELIKOSTI:{kind:"size",items:["🐶","🐱","⭐","🍎","⚽"]},
    JIDLO:{kind:"emoji",items:["🍎","🍌","🍞","🧀","🥕","🍓","🥚","🍰"]},
    DOPRAVA:{kind:"emoji",items:["🚗","🚌","🚲","✈️","🚂","⛵","🚁","🚜"]},
    POCASI:{kind:"emoji",items:["☀️","🌧️","❄️","🌈","☁️","⭐","🌙","🍂"]},
    HUDBA:{kind:"emoji",items:["🎹","🎸","🎻","🎺","🥁","🔔","🎵","🪈"]},
    ZELENINA:{kind:"emoji",items:["🥕","🍅","🥒","🌽","🥦","🧅"]},
    SPORT:{kind:"emoji",items:["⚽","🏀","🎾","🏓","🏸","🛹"]}
  };
  var round=0,total=5;
  function itemHtml(set,item){
    if(set.kind==="color") return '<span class="colorball" style="background:'+item+'"></span>';
    if(set.kind==="shape") return '<span style="color:'+item[1]+'">'+item[0]+"</span>";
    if(set.kind==="size") return '<span style="font-size:'+(item.big?"64px":"34px")+'">'+item.e+"</span>";
    return item;
  }
  var COLOR_NAMES={"#D96A4E":{cs:"červená",sk:"červená"},
    "#3E7FB8":{cs:"modrá",sk:"modrá"},"#E9A820":{cs:"žlutá",sk:"žltá"},
    "#1F7A68":{cs:"zelená",sk:"zelená"},"#7A6FC2":{cs:"fialová",sk:"fialová"},
    "#E58BB1":{cs:"růžová",sk:"ružová"}};
  var SHAPE_NAMES={"●":{cs:"kolečko",sk:"koliesko"},
    "▲":{cs:"trojúhelník",sk:"trojuholník"},"■":{cs:"čtverec",sk:"štvorec"},
    "★":{cs:"hvězdička",sk:"hviezdička"},"♥":{cs:"srdíčko",sk:"srdiečko"}};
  function itemLabel(set,item){
    if(set.kind==="color")
      return (COLOR_NAMES[item]||{cs:item,sk:item})[lang];
    if(set.kind==="shape")
      return (SHAPE_NAMES[item[0]]||{cs:item[0],sk:item[0]})[lang];
    if(set.kind==="size")
      return (item.big?(lang==="sk"?"veľký ":"velký ")
                      :(lang==="sk"?"malý ":"malý "))+item.e;
    return String(item);
  }
  function itemKey(set,item){
    if(set.kind==="shape") return item[0];
    if(set.kind==="size") return item.e+(item.big?"-big":"-small");
    return String(item);
  }
  function next(){
    if(round>=total){ finish(t("doneVzory")); return; }
    setDots(round,total); feedback("");
    if(currentVariation==="CISLA"){
      setTask(t("vzoryTaskNum"));
      var step=pick((age==="6-9"||diffLevel()>0)?[1,2,3,5,10]:[1,2]);
      var start=1+Math.floor(Math.random()*8);
      var seq=[0,1,2,3,4].map(function(i){return start+i*step;});
      var answer=start+5*step;
      var opts=[answer];
      while(opts.length<optionCount()){
        var d=answer+pick([-step,-1,1,step,2]);
        if(d>0&&opts.indexOf(d)===-1) opts.push(d);
      }
      renderChoices(opts.map(function(v){
        return {html:String(v),label:t("numberLabel")+v,correct:v===answer};
      }),function(){ round++; next(); },"num");
      var row=document.createElement("div"); row.className="pattern-row";
      seq.forEach(function(v){
        var s=document.createElement("span"); s.className="pattern-item"; s.textContent=v;
        row.appendChild(s);
      });
      var q=document.createElement("span"); q.className="pattern-item q"; q.textContent="?";
      row.appendChild(q);
      $("game-body").insertBefore(row,$("game-body").firstChild);
      return;
    }
    setTask(t("vzoryTask"));
    var set=SETS[currentVariation]||SETS.BARVY;
    var templates=age==="2-4"?[[0,1]]:(age==="4-6"?[[0,1],[0,0,1],[0,1,1]]:[[0,1],[0,0,1],[0,1,1],[0,1,2],[0,0,1,1]]);
    if(diffLevel()<0) templates=[[0,1]];
    if(diffLevel()>0 && age!=="2-4") templates=[[0,1,2],[0,0,1,1],[0,1,1]];
    var template=pick(templates);
    var distinct=Math.max.apply(null,template)+1;
    var chosen;
    if(set.kind==="size"){
      var base=pick(set.items);
      chosen=[{e:base,big:false},{e:base,big:true}];
      if(distinct>2) chosen.push({e:pick(set.items.filter(function(e){return e!==base;})),big:false});
    }else{
      chosen=sample(set.items,distinct);
    }
    var len=settings.fewerObjects?4:5;
    var seqIdx=[];
    for(var i=0;i<len;i++) seqIdx.push(template[i%template.length]);
    var answerIdx=template[len%template.length];
    var answer=chosen[answerIdx];
    var opts=[answer];
    var guard=0;
    while(opts.length<optionCount()&&guard++<60){
      var cand=set.kind==="size"
        ? {e:pick(set.items),big:Math.random()<.5}
        : pick(set.items);
      if(opts.every(function(o){return itemKey(set,o)!==itemKey(set,cand);})) opts.push(cand);
    }
    renderChoices(opts.map(function(o){
      return {html:itemHtml(set,o),label:itemLabel(set,o),
        correct:itemKey(set,o)===itemKey(set,answer)};
    }),function(){ round++; next(); });
    var row2=document.createElement("div"); row2.className="pattern-row";
    seqIdx.forEach(function(idx){
      var s=document.createElement("span"); s.className="pattern-item";
      s.innerHTML=itemHtml(set,chosen[idx]);
      row2.appendChild(s);
    });
    var q2=document.createElement("span"); q2.className="pattern-item q"; q2.textContent="?";
    row2.appendChild(q2);
    $("game-body").insertBefore(row2,$("game-body").firstChild);
  }
  next();
}
