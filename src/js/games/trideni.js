/* Samovy minihry 0.13.0 — hra Třídění do košíků (modul, skládá scripts/build.js). */
/* ================= 3) Třídění do košíků (variace) ================= */
function gameTrideni(){
  /* košík: [id, cs, sk, emoji]; položka: [emoji, cs, sk, kategorie] */
  var DATA = {
    "ZVIRATA-DOPRAVA":{
      baskets:[["a","Zvířata","Zvieratá","🐶"],["b","Dopravní prostředky","Dopravné prostriedky","🚗"]],
      items:[["🐱","Kočička","Mačička","a"],["🐰","Králíček","Králik","a"],
             ["🐷","Prasátko","Prasiatko","a"],["🦋","Motýl","Motýľ","a"],
             ["🚌","Autobus","Autobus","b"],["🚲","Kolo","Bicykel","b"],
             ["✈️","Letadlo","Lietadlo","b"],["🚂","Vláček","Vláčik","b"],
             ["🦊","Liška","Líška","a"],["🐢","Želva","Korytnačka","a"],
             ["🚁","Vrtulník","Vrtuľník","b"],["🚜","Traktor","Traktor","b"]]},
    "OVOCE-ZELENINA":{
      baskets:[["a","Ovoce","Ovocie","🍎"],["b","Zelenina","Zelenina","🥕"]],
      items:[["🍌","Banán","Banán","a"],["🍐","Hruška","Hruška","a"],
             ["🍓","Jahoda","Jahoda","a"],["🍇","Hrozny","Hrozno","a"],
             ["🥕","Mrkev","Mrkva","b"],["🍅","Rajče","Paradajka","b"],
             ["🥒","Okurka","Uhorka","b"],["🌽","Kukuřice","Kukurica","b"],
             ["🍉","Meloun","Melón","a"],["🫝","Třešeň","Čerešňa","a"],
             ["🥦","Brokolice","Brokolica","b"],["🧅","Cibule","Cibuľa","b"]]},
    "PRIRODA-DOMOV":{
      baskets:[["a","Příroda","Príroda","🌻"],["b","Domov","Domov","🏠"]],
      items:[["🌳","Strom","Strom","a"],["🦋","Motýl","Motýľ","a"],
             ["☀️","Slunce","Slnko","a"],["🍄","Houba","Huba","a"],
             ["🛏️","Postel","Posteľ","b"],["🪑","Židle","Stolička","b"],
             ["🚪","Dveře","Dvere","b"],["🛋️","Pohovka","Pohovka","b"],
             ["🌈","Duha","Dúha","a"],["🍂","Listí","Lístie","a"],
             ["💡","Lampa","Lampa","b"],["📚","Knihy","Knihy","b"]]},
    "OBLECENI-HRACKY":{
      baskets:[["a","Oblečení","Oblečenie","👕"],["b","Hračky","Hračky","⚽"]],
      items:[["👕","Tričko","Tričko","a"],["👖","Kalhoty","Nohavice","a"],
             ["🧦","Ponožky","Ponožky","a"],["🧢","Čepice","Čiapka","a"],
             ["⚽","Míč","Lopta","b"],["🧸","Medvídek","Medvedík","b"],
             ["🪁","Drak","Šarkan","b"],["🎲","Kostka","Kocka","b"],
             ["🧣","Šála","Šál","a"],["🧤","Rukavice","Rukavice","a"],
             ["🪀","Jojo","Jojo","b"],["🧩","Puzzle","Puzzle","b"]]},
    "LETA-JEZDI":{
      baskets:[["a","Létá","Lieta","✈️"],["b","Jezdí","Jazdí","🚗"]],
      items:[["✈️","Letadlo","Lietadlo","a"],["🚁","Vrtulník","Vrtuľník","a"],
             ["🚀","Raketa","Raketa","a"],["🦋","Motýl","Motýľ","a"],
             ["🚗","Auto","Auto","b"],["🚌","Autobus","Autobus","b"],
             ["🚲","Kolo","Bicykel","b"],["🚂","Vláček","Vláčik","b"],
             ["🐝","Včelka","Včielka","a"],["🪁","Drak","Šarkan","a"],
             ["🚜","Traktor","Traktor","b"],["🛴","Koloběžka","Kolobežka","b"]]},
    "PTACI-RYBY":{
      baskets:[["a","Ptáci","Vtáky","🐦"],["b","Ryby a mořská zvířata","Ryby a morské zvieratá","🐟"]],
      items:[["🦉","Sova","Sova","a"],["🦤","Vrána","Vrana","a"],
             ["🦉","Sýček","Kuvik","a"],["🐦","Vlaštovka","Lastovička","a"],
             ["🕊️","Holubice","Holubica","a"],["🐔","Slepice","Sliepka","a"],
             ["🐟","Ryba","Ryba","b"],["🐠","Tropická ryba","Tropická ryba","b"],
             ["🦈","Žralok","Žralok","b"],["🐡","Ryba s bodlinami","Ryba s bodlinami","b"],
             ["🐙","Chobotnice","Chobotnica","b"],["🦀","Krab","Krab","b"]]},
    "JIDLO-PITI":{
      baskets:[["a","Jídlo","Jedlo","🍞"],["b","Pití","Pitie","🥛"]],
      items:[["🍞","Chléb","Chlieb","a"],["🧀","Sýr","Syr","a"],
             ["🥚","Vejce","Vajce","a"],["🍰","Dort","Torta","a"],
             ["🍎","Jablko","Jablko","a"],["🥕","Mrkev","Mrkva","a"],
             ["🥛","Mléko","Mlieko","b"],["🧃","Džus","Džús","b"],
             ["🍵","Čaj","Čaj","b"],["🧋","Kakao","Kakao","b"],
             ["💧","Voda","Voda","b"],["🥤","Limonáda","Limonáda","b"]]},
    "HUDBA-SPORT":{
      baskets:[["a","Hudební nástroje","Hudobné nástroje","🎵"],["b","Sport","Šport","⚽"]],
      items:[["🎹","Klavír","Klavír","a"],["🎸","Kytara","Gitara","a"],
             ["🥁","Buben","Bubon","a"],["🎺","Trumpeta","Trúbka","a"],
             ["🎻","Housle","Husle","a"],["🔔","Zvonek","Zvonček","a"],
             ["⚽","Fotbalový míč","Futbalová lopta","b"],["🏀","Basketbalový míč","Basketbalová lopta","b"],
             ["🎾","Tenisový míč","Tenisová loptička","b"],["🏓","Stolní tenis","Stolný tenis","b"],
             ["🏸","Badminton","Bedminton","b"],["🛹","Skateboard","Skateboard","b"]]},
    "KUCHYN-KOUPELNA":{
      baskets:[["a","Kuchyně","Kuchyňa","🍽️"],["b","Koupelna","Kúpeľňa","🛁"]],
      items:[["🍽️","Talíř","Tanier","a"],["🥄","Lžíce","Lyžica","a"],
             ["🍳","Pánev","Panvica","a"],["☕","Hrnek","Hrnček","a"],
             ["🥣","Mísa","Misa","a"],["🍴","Vidlička","Vidlička","a"],
             ["🪥","Kartáček na zuby","Zubná kefka","b"],["🧼","Mýdlo","Mydlo","b"],
             ["🛁","Vana","Vaňa","b"],["🧴","Šampon","Šampón","b"],
             ["🪮","Hřeben","Hrebeň","b"],["🧼","Mýdlo na ruce","Mydlo na ruky","b"]]},
    "CERVENE-MODRE":{
      baskets:[["a","Červené","Červené","🔴"],["b","Modré","Modré","🔵"]],
      items:[["🔴","Červené kolečko","Červené koliesko","a"],["🍎","Jablko","Jablko","a"],
             ["🍓","Jahoda","Jahoda","a"],["🌹","Růže","Ruža","a"],
             ["🚗","Červené auto","Červené auto","a"],["❤️","Srdíčko","Srdiečko","a"],
             ["🔵","Modré kolečko","Modré koliesko","b"],["🫜","Borůvka","Čučoriedka","b"],
             ["🐳","Velryba","Veľryba","b"],["👖","Modré kalhoty","Modré nohavice","b"],
             ["💧","Kapka vody","Kvapka vody","b"],["📘","Modrá kniha","Modrá kniha","b"]]},
    "ZIMA-LETO":{
      baskets:[["a","Zima","Zima","❄️"],["b","Léto","Leto","☀️"]],
      items:[["❄️","Sněhová vločka","Snehová vločka","a"],["⛄","Sněhulák","Snehuliak","a"],
             ["🧣","Šála","Šál","a"],["🧤","Rukavice","Rukavice","a"],
             ["🛷","Sáňky","Sánky","a"],["🎿","Lyže","Lyže","a"],
             ["☀️","Slunce","Slnko","b"],["🍦","Zmrzlina","Zmrzlina","b"],
             ["🏖️","Pláž","Pláž","b"],["🕶️","Sluneční brýle","Slnečné okuliare","b"],
             ["🍉","Meloun","Melón","b"],["🏊","Plavání","Plávanie","b"]]},
    "SKOLA-HRISTE":{
      baskets:[["a","Škola","Škola","🎒"],["b","Hřiště","Ihrisko","⚽"]],
      items:[["🎒","Aktovka","Školská taška","a"],["📚","Knihy","Knihy","a"],
             ["✏️","Tužka","Ceruzka","a"],["📓","Sešit","Zošit","a"],
             ["🖍️","Pastelka","Pastelka","a"],["📏","Pravítko","Pravítko","a"],
             ["⚽","Míč","Lopta","b"],["🛝","Klouzačka","Šmykľavka","b"],
             ["🪁","Drak","Šarkan","b"],["🚲","Kolo","Bicykel","b"],
             ["🏀","Basketbalový míč","Basketbalová lopta","b"],["🛹","Skateboard","Skateboard","b"]]}
  };
  var D=DATA[currentVariation]||DATA["ZVIRATA-DOPRAVA"];
  var total = age==="2-4" ? 4 : 6;
  total += diffLevel()*2;
  if(settings.fewerObjects) total = 4;
  total = Math.max(4, Math.min(8, total));
  var queue=sample(D.items.filter(function(i){return i[3]==="a";}),total/2)
    .concat(sample(D.items.filter(function(i){return i[3]==="b";}),total/2));
  queue=shuffle(queue);
  var round=0, selected=false;
  function next(){
    if(round>=total){ finish(t("doneTrideni")); return; }
    setDots(round,total); feedback(""); selected=false;
    var item=queue[round];
    setTask(t("trideniTask"));
    var body=$("game-body"); body.innerHTML="";
    var wrap=document.createElement("div"); wrap.className="sort-item-wrap";
    var card=document.createElement("button");
    card.type="button"; card.className="sort-item"; card.textContent=item[0];
    card.setAttribute("aria-label",lang==="sk"?item[2]:item[1]);
    card.setAttribute("aria-pressed","false");
    card.addEventListener("click",function(){
      selected=true; card.classList.add("selected");
      card.setAttribute("aria-pressed","true");
      feedback(t("trideniPick"),true);
    });
    wrap.appendChild(card); body.appendChild(wrap);
    var bw=document.createElement("div"); bw.className="baskets";
    D.baskets.forEach(function(basket){
      var b=document.createElement("button");
      b.type="button"; b.className="basket";
      b.innerHTML='<span class="b-emoji">'+basket[3]+"</span>"+(lang==="sk"?basket[2]:basket[1]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(!selected){ feedback(t("trideniFirst"),false); return; }
        if(basket[0]===item[3]){
          lock=true; recordResult(true); praise(); round++;
          setTimeout(function(){ lock=false; next(); },
          roundDelay(950,$("feedback").textContent));
        }else{
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      bw.appendChild(b);
    });
    body.appendChild(bw);
  }
  next();
}
