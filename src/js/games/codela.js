/* Samovy minihry 0.13.0 — hra Co právě dělá? (modul, skládá scripts/build.js). */
/* ---------- Co právě dělá? obrázek → slovo (slovesa) ---------- */
/* Položka: [emoji, sloveso CZ, sloveso SK]. V sadě jsou slovesa
   navzájem odlišná, aby byla právě jedna správná odpověď. */
var CODELA_SETS={
  DOMA:[["🧹","zametá","zametá"],["🍳","vaří","varí"],["🛌","spí","spí"],
    ["🚿","sprchuje se","sprchuje sa"],["📖","čte","číta"],
    ["🧸","hraje si","hrá sa"]],
  VENKU:[["🏃","běží","beží"],["🚶","jde","ide"],["🧗","leze","lezie"],
    ["🚴","jede na kole","jazdí na bicykli"],
    ["🪁","pouští draka","púšťa šarkana"],["🛝","klouže se","šmýka sa"]],
  ZVIRATKA:[["🐶","štěká","šteká"],["🐱","mňouká","mňauká"],
    ["🐦","létá","lieta"],["🐟","plave","pláva"],["🐰","skáče","skáče"],
    ["🐝","bzučí","bzučí"]],
  SPORT:[["⚽","kope do míče","kope do lopty"],["🏊","plave","pláva"],
    ["🤸","cvičí","cvičí"],["🏃","běží","beží"],
    ["🎾","hraje tenis","hrá tenis"],
    ["🛹","jede na skateboardu","jazdí na skejtborde"]],
  HUDBA:[["🎤","zpívá","spieva"],["💃","tančí","tancuje"],
    ["🥁","bubnuje","bubnuje"],["🎹","hraje na klavír","hrá na klavír"],
    ["🎸","hraje na kytaru","hrá na gitaru"],["👏","tleská","tlieska"]],
  JIDLO:[["🍎","jí jablko","je jablko"],["🥛","pije mléko","pije mlieko"],
    ["🍞","maže chléb","maže chlieb"],["🥄","jí polévku","je polievku"],
    ["🧁","peče muffin","pečie muffin"],["🍋","krájí citron","krája citrón"]],
  SKOLA:[["✏️","píše","píše"],["📚","čte","číta"],["🎨","maluje","maľuje"],
    ["✂️","stříhá","strihá"],["🔢","počítá","počíta"],
    ["🧩","skládá puzzle","skladá puzzle"]],
  VODA:[["🏊","plave","pláva"],["🚣","vesluje","vesluje"],
    ["🎣","chytá ryby","chytá ryby"],["💦","cáká vodou","cáka vodou"],
    ["⛵","pluje na lodi","plaví sa na lodi"],
    ["🧼","myje si ruce","umýva si ruky"]],
  ZAHRADA:[["🫒","sází semínko","sadí semienko"],
    ["🌻","zalévá květiny","zalieva kvety"],
    ["🍎","trhá jablko","trhá jablko"],
    ["🧹","zametá cestu","zametá cestu"],
    ["🐝","sbírá nektar","zbiera nektár"],
    ["🦋","létá nad loukou","lieta nad lúkou"]],
  VECER:[["🛌","spí","spí"],["📖","čte pohádku","číta rozprávku"],
    ["🪥","čistí si zuby","čistí si zuby"],
    ["👕","obléká si pyžamo","oblieka si pyžamo"],
    ["🌙","svítí","svieti"],["🦉","houká","húka"]],
  ZIMA:[["⛄","staví sněhuláka","stavia snehuliaka"],
    ["🛷","sáňkuje","sánkuje"],["⛸️","bruslí","korčuľuje"],
    ["🧣","nosí šálu","nosí šál"],["❄️","padá sníh","padá sneh"],
    ["☕","pije teplý čaj","pije teplý čaj"]],
  LETO:[["🏊","plave","pláva"],["🍦","jí zmrzlinu","je zmrzlinu"],
    ["☀️","svítí slunce","svieti slnko"],["🚲","jede na kole","jazdí na bicykli"],
    ["🏖️","hraje si na pláži","hrá sa na pláži"],
    ["🍓","jí jahody","je jahody"]]
};
function makeCodelaRound(varId,count,used){
  var items=(CODELA_SETS[varId]||CODELA_SETS.DOMA).map(function(a){
    return {emoji:a[0],verb:{cs:a[1],sk:a[2]}};
  });
  var pool=items.filter(function(it){
    return !(used||[]).some(function(u){ return u===it.verb.cs; }); });
  if(!pool.length) pool=items;
  var target=pick(pool);
  var wrong=sample(items.filter(function(it){ return it!==target; }),
    Math.max(0,count-1));
  return {target:target,options:shuffle([target].concat(wrong))};
}
function gameCodela(){
  var round=0,total=5,used=[];
  function next(){
    if(round>=total){ finish(t("doneCodela")); return; }
    setDots(round,total); feedback("");
    var r=makeCodelaRound(currentVariation,optionCount(),used);
    used.push(r.target.verb.cs);
    setTask(t("codelaTask"));
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<span class="emoji" aria-hidden="true">'+
      r.target.emoji+"</span>";
    body.appendChild(pic);
    var wrap=document.createElement("div"); wrap.className="choices";
    r.options.forEach(function(opt){
      var b=document.createElement("button");
      b.type="button"; b.className="choice world";
      b.innerHTML='<span class="choice-word">'+opt.verb[lang]+"</span>";
      b.setAttribute("aria-label",opt.verb[lang]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(opt===r.target){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          var why=showWhy(body,tf("codelaWhy",
            {x:r.target.emoji+" "+r.target.verb[lang]}));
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
