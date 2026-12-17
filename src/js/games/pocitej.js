/* Samovy minihry 0.13.0 — hra Počítej obrázky (modul, skládá scripts/build.js). */
/* ================= 5) Počítej obrázky (variace) ================= */
function gamePocitej(){
  /* sada: [emoji, cs popisek, sk popisek] */
  var SETS = {
    OVOCE:[["🍎","jablíčka","jablká"],["🍌","banány","banány"],["🍓","jahody","jahody"],["🍐","hrušky","hrušky"],["🫝","třešně","čerešne"],["🍊","pomeranče","pomaranče"]],
    ZVIRATA:[["🐶","pejsci","psíky"],["🐱","kočičky","mačičky"],["🐰","králíčci","králiky"],["🦋","motýli","motýle"],["🐷","prasátka","prasiatka"],["🦉","sovy","sovy"]],
    PRIRODA:[["🌻","květiny","kvety"],["🌳","stromy","stromy"],["🍄","houby","huby"],["🌷","tulipány","tulipány"],["🍂","listy","listy"],["🌲","borovice","borovice"]],
    HRACKY:[["⚽","míče","lopty"],["🎈","balónky","balóniky"],["🧸","medvídci","medvedíky"],["🪁","draci","šarkany"],["🎲","kostky","kocky"],["🧩","puzzle","puzzle"]],
    DOPRAVA:[["🚗","auta","autá"],["🚌","autobusy","autobusy"],["🚲","kola","bicykle"],["🚂","vláčky","vláčiky"],["✈️","letadla","lietadlá"],["⛵","plachetnice","plachetnice"]],
    TVARY:[["⭐","hvězdičky","hviezdičky"],["❤️","srdíčka","srdiečka"],["🔵","kolečka","kolieska"],["🟨","čtverečky","štvorčeky"],
           ["🔺","trojúhelníky","trojuholníky"],["🟣","fialová kolečka","fialové kolieska"]],
    ZELENINA:[["🥕","mrkve","mrkvy"],["🍅","rajčata","paradajky"],["🥒","okurky","uhorky"],
              ["🌽","kukuřice","kukurice"],["🥦","brokolice","brokolice"],["🧅","cibule","cibule"]],
    OBLECENI:[["🧦","páry ponožek","páry ponožiek"],["🧢","čepice","čiapky"],["🧤","páry rukavic","páry rukavíc"],
              ["👟","boty","topánky"],["👕","trička","tričká"],["🧣","šály","šály"]],
    HUDBA:[["🎹","klavíry","klavíry"],["🥁","bubny","bubny"],["🎺","trumpety","trúbky"],
           ["🎸","kytary","gitary"],["🔔","zvonky","zvončeky"],["🎻","housle","husle"]],
    POCASI:[["💧","kapky vody","kvapky vody"],["❄️","sněhové vločky","snehové vločky"],
            ["☁️","mraky","oblaky"],["⭐","hvězdy","hviezdy"],["🌈","duhy","dúhy"],["🍂","listy","listy"]],
    JIDLO:[["🥐","croissanty","croissanty"],["🧀","sýry","syry"],["🥚","vajíčka","vajcia"],
           ["🍰","dorty","torty"],["🍪","sušenky","sušienky"],["🧁","muffiny","muffiny"]],
    DOMOV:[["🏠","domy","domy"],["🚪","dveře","dvere"],["🪑","židle","stoličky"],
           ["🛏️","postele","postele"],["🛁","vany","vane"],["🧺","koše","koše"]]
  };
  var sets=SETS[currentVariation]||SETS.OVOCE;
  var range = age==="2-4" ? [1,3] : (age==="4-6" ? [2,6] : [4,10]);
  if(diffLevel()>0) range=[range[0]+1, range[1]+2];
  if(diffLevel()<0) range=[1, Math.max(3, range[1]-2)];
  if(settings.fewerObjects) range=[range[0], Math.min(range[1],5)];
  var round=0,total=5;
  function next(){
    if(round>=total){ finish(t("donePocitej")); return; }
    setDots(round,total); feedback("");
    var set=pick(sets);
    var n=range[0]+Math.floor(Math.random()*(range[1]-range[0]+1));
    setTask(t("pocitejTask"));
    var opts=[n];
    while(opts.length<optionCount()){
      var d=n+pick([-2,-1,1,2]);
      if(d>=1 && opts.indexOf(d)===-1) opts.push(d);
    }
    renderChoices(opts.map(function(v){
      return {html:String(v),label:t("numberLabel")+v,correct:v===n};
    }),function(){ round++; next(); },"num");
    var choicesEl=$("game-body").firstChild;
    var box=document.createElement("div"); box.className="count-items pocet-"+n;
    box.setAttribute("role","img");
    box.setAttribute("aria-label",tf("pocitejAlt",{n:n,x:lang==="sk"?set[2]:set[1]}));
    for(var j=0;j<n;j++){
      var s=document.createElement("span"); s.textContent=set[0];
      s.setAttribute("aria-hidden","true"); box.appendChild(s);
    }
    $("game-body").insertBefore(box,choicesEl);
  }
  next();
}
