/* Samovy minihry 0.13.0 — hra Velký a malý (modul, skládá scripts/build.js). */
/* ---------- Velký a malý: porovnávání velikostí a množství ---------- */
/* Stejný obrázek v jasně odlišné velikosti, nebo stejné obrázky
   v jasně odlišném počtu (rozdíl aspoň 2). Žádná sporná fyzika:
   porovnává se jen to, co je na obrazovce vidět. */
var VELKY_SETS={
  ZVIRATKA:[["🐶","Pejsek","Psík"],["🐱","Kočička","Mačička"],
    ["🐰","Králíček","Králik"],["🐷","Prasátko","Prasiatko"],
    ["🐸","Žabka","Žabka"],["🦋","Motýl","Motýľ"]],
  OVOCE:[["🍎","Jablko","Jablko"],["🍌","Banán","Banán"],
    ["🍐","Hruška","Hruška"],["🍓","Jahoda","Jahoda"],
    ["🍇","Hrozny","Hrozno"],["🍊","Pomeranč","Pomaranč"]],
  DOPRAVA:[["🚗","Auto","Auto"],["🚌","Autobus","Autobus"],
    ["🚲","Kolo","Bicykel"],["✈️","Letadlo","Lietadlo"],
    ["🚂","Vláček","Vláčik"],["⛵","Plachetnice","Plachetnica"]],
  DOMOV:[["🏠","Domeček","Domček"],["🪑","Židle","Stolička"],
    ["💡","Lampa","Lampa"],["📚","Knihy","Knihy"],
    ["🧸","Medvídek","Medvedík"],["☕","Hrnek","Hrnček"]],
  PRIRODA:[["🌻","Květina","Kvet"],["🌳","Strom","Strom"],
    ["⭐","Hvězda","Hviezda"],["☁️","Mrak","Oblak"],
    ["🍄","Houba","Huba"],["🌙","Měsíc","Mesiac"]],
  HRACKY:[["⚽","Míč","Lopta"],["🧸","Medvídek","Medvedík"],
    ["🪁","Drak","Šarkan"],["🎲","Kostka","Kocka"],
    ["🎈","Balónek","Balónik"],["🥁","Bubínek","Bubienok"]],
  JIDLO:[["🍞","Chléb","Chlieb"],["🧀","Sýr","Syr"],["🥚","Vejce","Vajce"],
    ["🎂","Dort","Torta"],["🥛","Mléko","Mlieko"],["🥕","Mrkev","Mrkva"]],
  TVARY:[["●","Kolečko","Koliesko","#3E7FB8"],
    ["▲","Trojúhelník","Trojuholník","#D96A4E"],
    ["■","Čtverec","Štvorec","#1F7A68"],
    ["★","Hvězdička","Hviezdička","#E9A820"],
    ["♥","Srdíčko","Srdiečko","#C23B4E"],
    ["◆","Kosočtverec","Kosoštvorec","#7A6FC2"]],
  MNOZSTVI:[["⭐","Hvězdičky","Hviezdičky"],["🍎","Jablka","Jablká"],
    ["⚽","Míče","Lopty"],["🌻","Květiny","Kvety"],
    ["🐶","Pejskové","Psíkovia"],["🎈","Balónky","Balóniky"]],
  VELIKOSTI:[["🐘","Slon","Slon"],["🐭","Myška","Myška"],
    ["🦒","Žirafa","Žirafa"],["🐢","Želva","Korytnačka"],
    ["🏠","Domeček","Domček"],["🌳","Strom","Strom"]],
  ZELENINA:[["🥕","Mrkev","Mrkva"],["🍅","Rajče","Paradajka"],
    ["🌽","Kukuřice","Kukurica"],["🥦","Brokolice","Brokolica"],
    ["🥔","Brambora","Zemiak"],["🫑","Paprika","Paprika"]],
  SPORT:[["⚽","Fotbalový míč","Futbalová lopta"],
    ["🏀","Basketbalový míč","Basketbalová lopta"],
    ["🎾","Tenisový míč","Tenisová loptička"],
    ["🚲","Kolo","Bicykel"],["🏸","Badminton","Bedminton"],
    ["🥁","Bubínek","Bubienok"]]
};
function makeVelkyRound(varId,kind,count){
  var items=(VELKY_SETS[varId]||VELKY_SETS.ZVIRATKA).map(function(a){
    return {emoji:a[0],label:{cs:a[1],sk:a[2]},color:a[3]||null};
  });
  var item=pick(items);
  var values;
  if(kind==="big"||kind==="small"){
    values=count>2?[40,68,100]:(Math.random()<0.5?[40,88]:[52,100]);
  }else{
    var base=pick([[1,4,7],[2,5,8],[1,3,6],[2,4,7]]);
    values=count>2?base:[base[0],base[2]];
  }
  var extreme=(kind==="big"||kind==="more")?
    Math.max.apply(null,values):Math.min.apply(null,values);
  var options=shuffle(values.map(function(v){
    return {value:v,correct:v===extreme};
  }));
  return {item:item,kind:kind,options:options};
}
function gameVelkymaly(){
  var kinds;
  if(currentVariation==="MNOZSTVI") kinds=["more","fewer","more","fewer","more"];
  else if(currentVariation==="VELIKOSTI")
    kinds=["big","small","big","small","big"];
  else kinds=shuffle(["big","small","more","fewer","big"]);
  var round=0,total=kinds.length;
  var taskKeys={big:"velkyBig",small:"velkySmall",
    more:"velkyMore",fewer:"velkyFewer"};
  function next(){
    if(round>=total){ finish(t("doneVelky")); return; }
    setDots(round,total); feedback("");
    var r=makeVelkyRound(currentVariation,kinds[round],optionCount());
    setTask(t(taskKeys[r.kind]));
    var body=$("game-body"); body.innerHTML="";
    var wrap=document.createElement("div"); wrap.className="choices";
    r.options.forEach(function(opt){
      var b=document.createElement("button");
      b.type="button"; b.className="choice world compare-choice";
      b.dataset.value=opt.value;
      if(r.kind==="big"||r.kind==="small"){
        var span=document.createElement("span");
        span.textContent=r.item.emoji;
        span.style.fontSize=opt.value+"px";
        span.style.lineHeight="1.15";
        if(r.item.color) span.style.color=r.item.color;
        b.appendChild(span);
        /* Popisek podle pořadí velikosti (0.16.2): při třech
           obrázcích je prostřední „střední“, jinak by dva zněly
           stejně „velký“ a odečítač by je nerozlišil. */
        var sorted=r.options.map(function(o){return o.value;})
          .sort(function(a,b){return a-b;});
        var rank=sorted.indexOf(opt.value);
        var sizeWord=rank===0?(lang==="sk"?"malý ":"malý ")
          :(rank===sorted.length-1?(lang==="sk"?"veľký ":"velký ")
            :(lang==="sk"?"stredný ":"střední "));
        b.setAttribute("aria-label",sizeWord+r.item.label[lang]);
      }else{
        var group=document.createElement("span");
        group.className="compare-group";
        for(var i=0;i<opt.value;i++){
          var s=document.createElement("span");
          s.textContent=r.item.emoji;
          if(r.item.color) s.style.color=r.item.color;
          group.appendChild(s);
        }
        b.appendChild(group);
        b.setAttribute("aria-label",opt.value+"× "+r.item.label[lang]);
      }
      b.addEventListener("click",function(){
        if(lock) return;
        if(opt.correct){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          var why=showWhy(body,tf("velkyWhy",{x:r.item.label[lang]}));
          if(settings.autoRead) speak(why.textContent);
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
