/* Samovy minihry 0.13.0 — hra Samův obchůdek (modul, skládá scripts/build.js). */
/* ---------- Samův obchůdek: zaplať přesně mincemi ---------- */
/* Položka: [emoji, název CZ, název SK, nejnižší cena, nejvyšší cena].
   CZ: koruny, mince 1/2/5/10 Kč. SK: eura, mince 1 € a 2 €
   (5 € není mince, proto se v SK obchůdku nepoužívá).
   Žádné skutečné peníze ani nákupy, jen počítání. */
/* Ceny zvlášť pro CZ (Kč) a SK (€): v eurech stojí drobnosti
   1–3 €, větší věci víc; stejná čísla pro obě měny by učila
   nereálné ceny (audit F-24). Strop podle věku dál platí. */
function SH(e,cs,sk,lo,hi,skLo,skHi){
  return {emoji:e,name:{cs:cs,sk:sk},lo:lo,hi:hi,skLo:skLo,skHi:skHi};
}
var SHOP_SETS={
  OVOCE:[SH("🍎","Jablko","Jablko",8,15,1,2),SH("🍐","Hruška","Hruška",8,15,1,2),
    SH("🍌","Banán","Banán",8,15,1,2),SH("🍊","Pomeranč","Pomaranč",10,18,1,3),
    SH("🍓","Jahoda","Jahoda",12,20,2,4),SH("🍇","Hrozny","Hrozno",12,20,2,4)],
  ZELENINA:[SH("🥕","Mrkev","Mrkva",6,12,1,2),SH("🥒","Okurka","Uhorka",8,15,1,2),
    SH("🍅","Rajče","Paradajka",8,15,1,2),SH("🫑","Paprika","Paprika",10,18,1,3),
    SH("🥔","Brambora","Zemiak",10,20,2,4),SH("🫛","Hrášek","Hrášok",8,15,1,3)],
  PECIVO:[SH("🥖","Rohlík","Rožok",3,6,1,1),SH("🍞","Chléb","Chlieb",15,20,2,3),
    SH("🥐","Croissant","Croissant",12,20,1,3),SH("🥨","Preclík","Praclík",8,15,1,2),
    SH("🧇","Koláč","Koláč",12,20,2,3),SH("🧁","Muffin","Muffin",12,20,2,3)],
  NAPOJE:[SH("🥛","Mléko","Mlieko",15,20,1,2),SH("🧃","Džus","Džús",12,20,1,3),
    SH("🍵","Čaj","Čaj",10,18,1,2),SH("🧋","Kakao","Kakao",12,20,2,3),
    SH("🥤","Limonáda","Limonáda",12,20,1,3),SH("🧉","Minerálka","Minerálka",10,18,1,2)],
  HRACKY:[SH("⚽","Míč","Lopta",15,20,3,6),SH("🪀","Jojo","Jojo",10,20,2,4),
    SH("🎲","Kostka","Kocka",8,15,1,3),SH("🖍️","Pastelka","Pastelka",12,20,2,4),
    SH("🫧","Bublifuk","Bublifuk",8,15,1,3),SH("🚙","Autíčko","Autíčko",15,20,3,6)],
  SKOLA:[SH("✏️","Tužka","Ceruzka",5,10,1,2),SH("📓","Sešit","Zošit",10,20,1,3),
    SH("📏","Pravítko","Pravítko",8,15,1,2),SH("🩹","Guma","Guma",5,10,1,2),
    SH("🖍️","Pastelka","Pastelka",5,10,1,2),SH("🖇️","Lepidlo","Lepidlo",8,15,1,3)],
  OBLECENI:[SH("🧦","Ponožky","Ponožky",12,20,2,4),SH("🧢","Čepice","Čiapka",15,20,3,6),
    SH("🧤","Rukavice","Rukavice",12,20,2,5),SH("🧣","Šála","Šál",15,20,3,6),
    SH("👕","Tričko","Tričko",15,20,4,8),SH("🧻","Kapesník","Vreckovka",5,10,1,2)],
  KVETINY:[SH("🌹","Růže","Ruža",15,20,2,4),SH("🌷","Tulipán","Tulipán",12,20,1,3),
    SH("🌻","Slunečnice","Slnečnica",12,20,2,4),SH("🌼","Sedmikráska","Sedmokráska",5,10,1,2),
    SH("🪻","Fialka","Fialka",8,15,1,3),SH("💐","Kytice","Kytica",15,20,4,8)],
  KNIHY:[SH("📖","Pohádka","Rozprávka",15,20,4,8),SH("🪪","Omalovánky","Omaľovánky",10,20,2,4),
    SH("🪬","Atlas","Atlas",15,20,4,8),SH("🫀","Komiks","Komiks",12,20,3,6),
    SH("📚","Básničky","Básničky",12,20,3,6),SH("🪩","Leporelo","Leporelo",12,20,3,6)],
  SPORT:[SH("🏸","Pálka","Pálka",12,20,3,6),SH("🥏","Létající talíř","Lietajúci tanier",12,20,2,5),
    SH("👑","Čelenka","Čelenka",8,15,2,4),SH("🧂","Láhev na vodu","Fľaša na vodu",12,20,3,6),
    SH("📣","Píšťalka","Píšťalka",8,15,2,4),SH("🪁","Drak","Šarkan",15,20,3,6)],
  HUDBA:[SH("🥁","Bubínek","Bubienok",12,20,3,6),SH("🔔","Zvonek","Zvonček",8,15,2,4),
    SH("🪇","Maracas","Maracas",10,20,2,5),SH("🎺","Trubka","Trúbka",15,20,4,8),
    SH("🎸","Kytara","Gitara",15,20,4,8),SH("🪈","Flétna","Flauta",12,20,3,6)],
  ZVIRATA:[SH("🦴","Kost","Kosť",5,10,1,2),SH("🧶","Klubíčko","Klubko",5,10,1,2),
    SH("🪶","Peříčko","Pierko",3,6,1,1),SH("🥕","Mrkev","Mrkva",5,10,1,2),
    SH("🌻","Semínka","Semienka",5,10,1,2),SH("🧺","Košík","Košík",10,20,2,4)]
};
var SHOP_TIER2={ZELENINA:1,NAPOJE:1,SKOLA:1,KVETINY:1,SPORT:1};
function shopCurrency(language){ return language==="sk"?"€":"Kč"; }
function shopCoins(language,cap){
  if(language==="sk") return [1,2];
  return cap<=5?[1,2,5]:[1,2,5,10];
}
function shopCap(varId){
  if(settings.fewerObjects||diffLevel()<0) return 5;
  if(age!=="6-9") return 10;
  if(diffLevel()>0) return 20;
  return SHOP_TIER2[varId]?20:10;
}
function makeShopRound(varId,language,cap,used){
  var pool=(SHOP_SETS[varId]||SHOP_SETS.OVOCE).filter(function(it){
    return !(used||[]).some(function(u){ return u===it.name.cs; }); });
  if(!pool.length) pool=SHOP_SETS[varId]||SHOP_SETS.OVOCE;
  var item=pick(pool);
  var maxPrice=language==="sk"?Math.min(cap,10):cap;
  var rawLo=language==="sk"?item.skLo:item.lo;
  var rawHi=language==="sk"?item.skHi:item.hi;
  var lo=Math.min(rawLo,maxPrice), hi=Math.min(rawHi,maxPrice);
  if(hi<lo) hi=lo;
  var price=lo+Math.floor(Math.random()*(hi-lo+1));
  return {item:item,price:price,cap:maxPrice,
          coins:shopCoins(language,maxPrice),
          currency:shopCurrency(language)};
}
function shopMoney(amount){ return amount+" "+shopCurrency(lang); }
function gameObchudek(){
  var round=0,total=4,used=[];
  function next(){
    if(round>=total){ finish(t("doneObchudek")); return; }
    setDots(round,total); feedback("");
    var r=makeShopRound(currentVariation,lang,shopCap(currentVariation),used);
    used.push(r.item.name.cs);
    setTask(tf("obchudekTask",{x:shopMoney(r.price)}));
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="shop-item";
    pic.dataset.price=r.price;
    pic.innerHTML='<span class="emoji" role="img" aria-label="'+
      r.item.name[lang]+'">'+r.item.emoji+"</span>"+
      '<div class="pair-caption">'+r.item.name[lang]+"</div>"+
      '<span class="shop-price">'+shopMoney(r.price)+"</span>";
    body.appendChild(pic);
    var tray=document.createElement("div"); tray.className="shop-tray";
    var trayLabel=document.createElement("div");
    trayLabel.className="shop-tray-label"; trayLabel.textContent=t("obchudekTray");
    var trayCoins=document.createElement("div");
    trayCoins.className="shop-tray-coins";
    tray.appendChild(trayLabel); tray.appendChild(trayCoins);
    body.appendChild(tray);
    var sumEl=document.createElement("p"); sumEl.className="shop-sum";
    body.appendChild(sumEl);
    var paid=[],paidWrong=false;
    function sum(){ return paid.reduce(function(a,b){return a+b;},0); }
    function refresh(){
      trayCoins.innerHTML="";
      if(!paid.length){
        var empty=document.createElement("span");
        empty.textContent=t("obchudekEmpty"); trayCoins.appendChild(empty);
      }
      paid.forEach(function(coin,i){
        var b=document.createElement("button");
        b.type="button";
        b.className="coin tray-coin"+(coin>=10||coin===2&&lang==="sk"?" silver":"");
        b.dataset.coin=coin; b.textContent=shopMoney(coin);
        b.setAttribute("aria-label",tf("obchudekCoin",{x:shopMoney(coin)}));
        b.addEventListener("click",function(){
          if(lock) return;
          paid.splice(i,1); paidWrong=false; feedback(""); refresh();
        });
        trayCoins.appendChild(b);
      });
      var s=sum(), text=tf("obchudekSum",{x:shopMoney(s)});
      /* Mladším a při méně objektech hra napoví, kolik chybí/přebývá;
         starší si rozdíl spočítají sami. */
      if(age!=="6-9"||settings.fewerObjects||diffLevel()<0){
        if(s<r.price) text+=" "+tf("obchudekMissing",{x:shopMoney(r.price-s)});
        else if(s>r.price) text+=" "+tf("obchudekOver",{x:shopMoney(s-r.price)});
      }
      sumEl.textContent=text;
      sumEl.dataset.sum=s;
    }
    var row=document.createElement("div"); row.className="coin-row";
    r.coins.forEach(function(coin){
      var b=document.createElement("button");
      b.type="button";
      b.className="coin"+(coin>=10||coin===2&&lang==="sk"?" silver":"");
      b.dataset.coin=coin; b.textContent=shopMoney(coin);
      b.setAttribute("aria-label",tf("obchudekCoin",{x:shopMoney(coin)}));
      b.addEventListener("click",function(){
        if(lock) return;
        paid.push(coin); paidWrong=false; feedback(""); refresh();
      });
      row.appendChild(b);
    });
    body.appendChild(row);
    var tools=toolRow(body);
    var clearBtn=addToolBtn(tools,t("obchudekClear"),function(){
      if(lock) return;
      paid=[]; paidWrong=false; feedback(""); refresh();
    });
    clearBtn.classList.add("shop-clear");
    var payBtn=addToolBtn(tools,t("obchudekPay"),function(){
      if(lock) return;
      var s=sum();
      if(s===r.price){
        lock=true; recordResult(true); praise();
        var why=showWhy(body,tf("obchudekWhy",{
          eq:paid.join(" + ")+" = "+r.price+".",
          x:shopMoney(r.price)}));
        if(settings.autoRead) speak(why.textContent);
        var tools2=toolRow(body);
        var nextBtn=addToolBtn(tools2,t("worldNext"),function(){
          lock=false; round++; next();
        },"finish");
        nextBtn.classList.add("world-next");
        if(nextBtn.focus) nextBtn.focus();
      }else{
        if(!paidWrong){ paidWrong=true; recordResult(false); }
        feedback(s<r.price
          ? tf("obchudekMissing",{x:shopMoney(r.price-s)})
          : tf("obchudekOver",{x:shopMoney(s-r.price)}),false);
      }
    },"finish");
    payBtn.classList.add("shop-pay");
    refresh();
  }
  next();
}
