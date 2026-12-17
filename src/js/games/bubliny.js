/* Samovy minihry 0.13.0 — hra Klidné bubliny (modul, skládá scripts/build.js). */
/* ---------- Klidné bubliny: pomalé, neutíkají, bez spěchu ---------- */
/* Položka: [emoji, název CZ, název SK]. Barvy mají vlastní tvar
   s tvarem pro zadání; čísla a písmena se generují. */
var BUBLINY_SETS={
  ZVIRATA:[["🐶","Pejsek","Psík"],["🐱","Kočička","Mačička"],
    ["🐰","Králíček","Králik"],["🐷","Prasátko","Prasiatko"],
    ["🐸","Žabka","Žabka"],["🦋","Motýl","Motýľ"],
    ["🐢","Želva","Korytnačka"],["🦉","Sova","Sova"]],
  OVOCE:[["🍎","Jablko","Jablko"],["🍌","Banán","Banán"],
    ["🍐","Hruška","Hruška"],["🍓","Jahoda","Jahoda"],
    ["🍇","Hrozny","Hrozno"],["🍊","Pomeranč","Pomaranč"],
    ["🍉","Meloun","Melón"],["🍒","Třešně","Čerešne"]],
  DOPRAVA:[["🚗","Auto","Auto"],["🚌","Autobus","Autobus"],
    ["🚲","Kolo","Bicykel"],["✈️","Letadlo","Lietadlo"],
    ["🚂","Vláček","Vláčik"],["⛵","Plachetnice","Plachetnica"],
    ["🚁","Vrtulník","Vrtuľník"],["🚜","Traktor","Traktor"]],
  PRIRODA:[["☀️","Slunce","Slnko"],["🌻","Květina","Kvet"],
    ["🌳","Strom","Strom"],["⭐","Hvězda","Hviezda"],
    ["☁️","Mrak","Oblak"],["🌈","Duha","Dúha"],
    ["🍄","Houba","Huba"],["🌙","Měsíc","Mesiac"]],
  HRACKY:[["⚽","Míč","Lopta"],["🧸","Medvídek","Medvedík"],
    ["🪁","Drak","Šarkan"],["🎲","Kostka","Kocka"],
    ["🎈","Balónek","Balónik"],["🥁","Bubínek","Bubienok"],
    ["🚙","Autíčko","Autíčko"],["🪀","Jojo","Jojo"]],
  JIDLO:[["🍞","Chléb","Chlieb"],["🧀","Sýr","Syr"],
    ["🥚","Vejce","Vajce"],["🍲","Polévka","Polievka"],
    ["🎂","Dort","Torta"],["🥛","Mléko","Mlieko"],
    ["🥕","Mrkev","Mrkva"],["🍋","Citron","Citrón"]],
  TVARY:[["●","Kolečko","Koliesko","#3E7FB8"],["▲","Trojúhelník","Trojuholník","#D96A4E"],
    ["■","Čtverec","Štvorec","#1F7A68"],["★","Hvězdička","Hviezdička","#E9A820"],
    ["♥","Srdíčko","Srdiečko","#C23B4E"],["◆","Kosočtverec","Kosoštvorec","#7A6FC2"],
    ["⬭","Ovál","Ovál","#E8873A"]],
  /* Nové sady 0.16.9; obrázky ve stylu Sama už v assets existují. */
  ZELENINA:[["🥕","Mrkev","Mrkva"],["🍅","Rajče","Paradajka"],
    ["🥒","Okurka","Uhorka"],["🌽","Kukuřice","Kukurica"],
    ["🥔","Brambora","Zemiak"],["🧅","Cibule","Cibuľa"],
    ["🫑","Paprika","Paprika"],["🎃","Dýně","Tekvica"]],
  POCASI:[["☀️","Slunce","Slnko"],["🌧️","Déšť","Dážď"],
    ["❄️","Sníh","Sneh"],["☁️","Mrak","Oblak"],
    ["🌈","Duha","Dúha"],["⛈️","Bouřka","Búrka"],
    ["🌬️","Vítr","Vietor"],["🌙","Měsíc","Mesiac"]]
};
var BUBLINY_COLORS=[
  {c:"#D96A4E",cs:["červenou","Červená"],sk:["červenú","Červená"]},
  {c:"#3E7FB8",cs:["modrou","Modrá"],sk:["modrú","Modrá"]},
  {c:"#E9A820",cs:["žlutou","Žlutá"],sk:["žltú","Žltá"]},
  {c:"#1F7A68",cs:["zelenou","Zelená"],sk:["zelenú","Zelená"]},
  {c:"#7A6FC2",cs:["fialovou","Fialová"],sk:["fialovú","Fialová"]},
  {c:"#E58BB1",cs:["růžovou","Růžová"],sk:["ružovú","Ružová"]},
  {c:"#F2994A",cs:["oranžovou","Oranžová"],sk:["oranžovú","Oranžová"]},
  {c:"#8A5A33",cs:["hnědou","Hnědá"],sk:["hnedú","Hnedá"]}
];
function makeBublinyRound(varId,count,used){
  var items;
  if(varId==="CISLA"){
    items=[1,2,3,4,5,6,7,8,9,10].map(function(n){
      return {kind:"number",value:n,label:{cs:String(n),sk:String(n)}}; });
  }else if(varId==="PISMENA"){
    items="ABCDEFGHJKLMNPRSTUVZ".split("").map(function(ch){
      return {kind:"letter",value:ch,label:{cs:ch,sk:ch}}; });
  }else if(varId==="BARVY"){
    items=BUBLINY_COLORS.map(function(c){
      return {kind:"color",color:c.c,acc:{cs:c.cs[0],sk:c.sk[0]},
              label:{cs:c.cs[1],sk:c.sk[1]}}; });
  }else{
    items=(BUBLINY_SETS[varId]||BUBLINY_SETS.ZVIRATA).map(function(a){
      return {kind:"picture",emoji:a[0],color:a[3]||null,
              label:{cs:a[1],sk:a[2]}}; });
  }
  var pool=items.filter(function(it){
    return !(used||[]).some(function(u){ return u===it.label.cs; }); });
  if(pool.length<count) pool=items;
  var chosen=sample(pool,count);
  return {target:chosen[0],options:shuffle(chosen)};
}
function gameBubliny(){
  var round=0,total=5,used=[];
  function bubbleCount(){
    if(settings.fewerObjects||diffLevel()<0||age==="2-4") return 3;
    if(age==="4-6") return 4;
    return diffLevel()>0?6:5;
  }
  var SLOTS=[[22,24],[52,18],[80,26],[30,58],[62,54],[84,72],[18,80],[48,84]];
  function next(){
    if(round>=total){ finish(t("doneBubliny")); return; }
    setDots(round,total); feedback("");
    var r=makeBublinyRound(currentVariation,bubbleCount(),used);
    used.push(r.target.label.cs);
    if(r.target.kind==="color")
      setTask(tf("bublinyColorTask",{x:r.target.acc[lang]}));
    else if(r.target.kind==="number")
      setTask(tf("bublinyNumberTask",{x:r.target.value}));
    else if(r.target.kind==="letter")
      setTask(tf("bublinyLetterTask",{x:r.target.value}));
    else
      setTask(tf("bublinyTask",{x:r.target.label[lang]}));
    var body=$("game-body"); body.innerHTML="";
    var field=document.createElement("div"); field.className="bubble-field";
    var slots=sample(SLOTS,r.options.length);
    var size=settings.fewerObjects||age==="2-4"?128:112;
    r.options.forEach(function(opt,i){
      var b=document.createElement("button");
      b.type="button"; b.className="bubble";
      b.style.left=slots[i][0]+"%"; b.style.top=slots[i][1]+"%";
      b.style.width=size+"px"; b.style.height=size+"px";
      b.style.animationDelay=(i*0.9)+"s";
      b.style.animationDuration=(6.5+i*0.7)+"s";
      if(opt.kind==="color"){
        b.innerHTML='<span class="bubble-big" style="color:'+opt.color+'">●</span>'+
          '<span class="bubble-label">'+opt.label[lang]+"</span>";
      }else if(opt.kind==="number"||opt.kind==="letter"){
        b.innerHTML='<span class="bubble-big">'+opt.value+"</span>";
      }else{
        b.innerHTML='<span class="bubble-emoji"'+
          (opt.color?' style="color:'+opt.color+'"':"")+">"+opt.emoji+"</span>"+
          '<span class="bubble-label">'+opt.label[lang]+"</span>";
      }
      b.setAttribute("aria-label",tf("bublinyLabel",{x:opt.label[lang]}));
      b.addEventListener("click",function(){
        b.classList.add("stopped"); /* po ťuknutí bublina stojí */
        if(lock) return;
        if(opt===r.target){
          lock=true; b.classList.add("popped");
          b.innerHTML='<span class="bubble-big">⭐</span>';
          recordResult(true); praise();
          setTimeout(function(){ lock=false; round++; next(); },roundDelay(950,$("feedback").textContent));
        }else{
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      field.appendChild(b);
    });
    body.appendChild(field);
  }
  next();
}
