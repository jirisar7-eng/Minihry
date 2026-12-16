/* Samovy minihry 0.12.0 — hra Samův obchůdek (modul, skládá scripts/build.js). */
/* ---------- Samův obchůdek: zaplať přesně mincemi ---------- */
/* Položka: [emoji, název CZ, název SK, nejnižší cena, nejvyšší cena].
   CZ: koruny, mince 1/2/5/10 Kč. SK: eura, mince 1 € a 2 €
   (5 € není mince, proto se v SK obchůdku nepoužívá).
   Žádné skutečné peníze ani nákupy, jen počítání. */
function SH(e,cs,sk,lo,hi){ return {emoji:e,name:{cs:cs,sk:sk},lo:lo,hi:hi}; }
var SHOP_SETS={
  OVOCE:[SH("🍎","Jablko","Jablko",3,8),SH("🍐","Hruška","Hruška",3,8),
    SH("🍌","Banán","Banán",4,9),SH("🍊","Pomeranč","Pomaranč",4,10),
    SH("🍓","Jahody","Jahody",6,14),SH("🍇","Hrozny","Hrozno",6,16)],
  ZELENINA:[SH("🥕","Mrkev","Mrkva",3,7),SH("🥒","Okurka","Uhorka",4,9),
    SH("🍅","Rajče","Paradajka",4,10),SH("🫑","Paprika","Paprika",5,12),
    SH("🥔","Brambory","Zemiaky",5,14),SH("🫛","Hrášek","Hrášok",4,10)],
  PECIVO:[SH("🥖","Rohlík","Rožok",2,5),SH("🍞","Chléb","Chlieb",6,16),
    SH("🥐","Croissant","Croissant",5,12),SH("🥨","Preclík","Praclík",4,9),
    SH("🍰","Koláč","Koláč",6,15),SH("🧁","Muffin","Muffin",5,12)],
  NAPOJE:[SH("🥛","Mléko","Mlieko",5,14),SH("🧃","Džus","Džús",5,13),
    SH("🍵","Čaj","Čaj",4,10),SH("☕","Kakao","Kakao",5,12),
    SH("🥤","Limonáda","Limonáda",5,14),SH("💧","Minerálka","Minerálka",3,8)],
  HRACKY:[SH("⚽","Míč","Lopta",8,20),SH("🪀","Jojo","Jojo",5,14),
    SH("🎲","Kostka","Kocka",4,10),SH("🖍️","Pastelky","Pastelky",6,16),
    SH("🫧","Bublifuk","Bublifuk",4,11),SH("🚙","Autíčko","Autíčko",8,20)],
  SKOLA:[SH("✏️","Tužka","Ceruzka",3,8),SH("📓","Sešit","Zošit",5,13),
    SH("📏","Pravítko","Pravítko",4,11),SH("🧽","Guma","Guma",3,7),
    SH("🖍️","Pastelka","Pastelka",3,8),SH("🖇️","Lepidlo","Lepidlo",4,10)],
  OBLECENI:[SH("🧦","Ponožky","Ponožky",6,16),SH("🧢","Čepice","Čiapka",8,20),
    SH("🧤","Rukavice","Rukavice",7,18),SH("🧣","Šála","Šál",8,20),
    SH("👕","Tričko","Tričko",9,20),SH("🧻","Kapesník","Vreckovka",2,6)],
  KVETINY:[SH("🌹","Růže","Ruža",6,16),SH("🌷","Tulipán","Tulipán",5,14),
    SH("🌻","Slunečnice","Slnečnica",6,15),SH("🌼","Sedmikráska","Sedmokráska",3,8),
    SH("🪻","Fialka","Fialka",4,10),SH("💐","Kytice","Kytica",9,20)],
  KNIHY:[SH("📖","Pohádka","Rozprávka",8,20),SH("🎨","Omalovánky","Omaľovánky",5,14),
    SH("🌍","Atlas","Atlas",9,20),SH("💬","Komiks","Komiks",6,16),
    SH("📚","Básničky","Básničky",6,15),SH("🧩","Leporelo","Leporelo",7,18)],
  SPORT:[SH("🏸","Pálka","Pálka",7,18),SH("🥏","Létající talíř","Lietajúci tanier",6,16),
    SH("🧢","Čelenka","Čelenka",4,11),SH("🍶","Láhev na vodu","Fľaša na vodu",6,16),
    SH("📣","Píšťalka","Píšťalka",3,9),SH("🪁","Drak","Šarkan",8,20)]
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
  var lo=Math.min(item.lo,maxPrice), hi=Math.min(item.hi,maxPrice);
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
        var why=document.createElement("div");
        why.className="world-why";
        why.textContent=tf("obchudekWhy",{
          eq:paid.join(" + ")+" = "+r.price+".",
          x:shopMoney(r.price)});
        body.appendChild(why);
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
