/* Samovy minihry 0.13.0 — hra Co se stalo? (modul, skládá scripts/build.js). */
/* ---------- Co se stalo? ---------- */
/* Příběhy jsou příčinné proměny a děje s jasným pořadím (růst,
   proměna zvířete, den, cesta), ne volné řazení bez jediné
   správné odpovědi. Každá variace má příběhy o 3 i 4 obrázcích. */
function ST(steps){ return {steps:steps}; }
var STORY_SETS = {
  DOMOV:[
    ST([["🪥","Kartáček","Kefka"],["🦷","Zub","Zub"],
        ["✨","Lesklé zuby","Lesklé zuby"]]),
    ST([["🛁","Vana","Vaňa"],["🧼","Mýdlo","Mydlo"],
        ["🫧","Bubliny","Bubliny"]]),
    ST([["🌙","Noc","Noc"],["🛏️","Postel","Posteľ"],
        ["🌅","Ráno","Ráno"],["🥣","Snídaně","Raňajky"]]),
    ST([["🧱","Cihly","Tehly"],["🔨","Kladivo","Kladivo"],
        ["🏠","Domeček","Domček"],["🔑","Klíč","Kľúč"]])],
  PRIRODA:[
    ST([["🌱","Klíček","Klíčok"],["🌿","Rostlina","Rastlina"],
        ["🌻","Slunečnice","Slnečnica"]]),
    ST([["☁️","Mrak","Oblak"],["🌧️","Déšť","Dážď"],
        ["🌈","Duha","Dúha"]]),
    ST([["🫒","Semínko","Semienko"],["🫓","Klíček","Klíčok"],
        ["🫕","Květ jahody","Kvet jahody"],["🍓","Jahoda","Jahoda"]]),
    ST([["🌅","Ráno","Ráno"],["☀️","Poledne","Poludnie"],
        ["🌇","Večer","Večer"],["🌙","Noc","Noc"]])],
  ZVIRATA:[
    ST([["🫎","Žabí vajíčka","Žabie vajíčka"],["🫏","Pulec","Žubrienka"],
        ["🐸","Žabka","Žabka"]]),
    ST([["🌻","Slunečnice","Slnečnica"],["🐝","Včelka","Včielka"],
        ["🍯","Med","Med"]]),
    ST([["🥚","Vejce","Vajce"],["🐣","Kuřátko se klube","Kuriatko sa liahne"],
        ["🐥","Kuřátko","Kuriatko"],["🐔","Slepice","Sliepka"]]),
    ST([["🌿","Tráva","Tráva"],["🐮","Kráva","Krava"],
        ["🥛","Mléko","Mlieko"],["🧀","Sýr","Syr"]])],
  JIDLO:[
    ST([["🌾","Obilí","Obilie"],["🍞","Chléb","Chlieb"],
        ["🫂","Svačina","Desiata"]]),
    ST([["🌳","Strom","Strom"],["🍎","Jablko","Jablko"],
        ["🧃","Džus","Džús"]]),
    ST([["🥚","Vejce","Vajce"],["🥣","Mísa","Misa"],
        ["🎂","Dort","Torta"],["🕯️","Svíčka","Sviečka"]]),
    ST([["🌿","Rostlina","Rastlina"],["🍓","Jahoda","Jahoda"],
        ["🧺","Košík","Košík"],["🍰","Dort","Torta"]])],
  CESTA:[
    ST([["🏠","Doma","Doma"],["🚗","Auto","Auto"],
        ["🏖️","Pláž","Pláž"]]),
    ST([["🏖️","Pláž","Pláž"],["⛵","Plachetnice","Plachetnica"],
        ["🏝️","Ostrov","Ostrov"]]),
    ST([["🎒","Batoh","Ruksak"],["🚉","Nádraží","Stanica"],
        ["🚂","Vláček","Vláčik"],["🏠","Doma","Doma"]]),
    ST([["🏠","Doma","Doma"],["🎒","Batoh","Ruksak"],
        ["✈️","Letadlo","Lietadlo"],["🏖️","Pláž","Pláž"]])],
  ROK:[
    ST([["🧊","Led","Ľad"],["☀️","Slunce","Slnko"],
        ["💧","Voda","Voda"]]),
    ST([["❄️","Sníh","Sneh"],["⚪","Sněhová koule","Snehová guľa"],
        ["⛄","Sněhulák","Snehuliak"]]),
    ST([["🌸","Jaro","Jar"],["☀️","Léto","Leto"],
        ["🍂","Podzim","Jeseň"],["❄️","Zima","Zima"]]),
    ST([["🌑","Nový měsíc","Nový mesiac"],["🌒","Měsíc roste","Mesiac rastie"],
        ["🌓","Půlměsíc","Polmesiac"],["🌕","Úplněk","Spln"]])],
  ZAHRADA:[
    ST([["🫒","Semínko","Semienko"],["💧","Zalévání","Polievanie"],
        ["🌻","Slunečnice","Slnečnica"]]),
    ST([["🌸","Květ","Kvet"],["🐝","Včelka","Včielka"],
        ["🍯","Med","Med"]]),
    ST([["🌱","Klíček","Klíčok"],["🌿","Rostlina","Rastlina"],
        ["🌷","Tulipán","Tulipán"],["🧺","Košík květin","Košík kvetov"]]),
    ST([["🍎","Jablko na stromě","Jablko na strome"],["🧺","Košík","Košík"],
        ["🥧","Jablečný koláč","Jablkový koláč"],["🫂","Svačina","Desiata"]])],
  VODA:[
    ST([["☁️","Mrak","Oblak"],["🌧️","Déšť","Dážď"],
        ["💧","Kapky","Kvapky"]]),
    ST([["🧊","Led","Ľad"],["☀️","Slunce","Slnko"],
        ["💧","Voda","Voda"]]),
    ST([["🫎","Žabí vajíčka","Žabie vajíčka"],["🫏","Pulec","Žubrienka"],
        ["🐸","Žabka","Žabka"],["🌿","Rákosí","Trstina"]]),
    ST([["🌧️","Déšť","Dážď"],["🏞️","Potok","Potok"],
        ["🌊","Řeka","Rieka"],["🏖️","Břeh","Breh"]])],
  ZIMA:[
    ST([["☁️","Mrak","Oblak"],["❄️","Sníh","Sneh"],
        ["⛄","Sněhulák","Snehuliak"]]),
    ST([["❄️","Sníh","Sneh"],["🛷","Sáňky","Sánky"],
        ["🏔️","Kopec","Kopec"]]),
    ST([["☁️","Mrak","Oblak"],["❄️","Sníh","Sneh"],
        ["🧣","Šála","Šál"],["⛄","Sněhulák","Snehuliak"]]),
    ST([["🌲","Stromeček","Stromček"],["🫔","Ozdoby","Ozdoby"],
        ["⭐","Hvězda","Hviezda"],["🎁","Dárek","Darček"]])],
  HUDBA:[
    ST([["🥁","Buben","Bubon"],["🎵","Písnička","Pesnička"],
        ["👏","Tleskání","Tleskanie"]]),
    ST([["🎹","Klavír","Klavír"],["🎶","Melodie","Melódia"],
        ["💃","Tanec","Tanec"]]),
    ST([["🤫","Ticho","Ticho"],["🎻","Housle","Husle"],
        ["🎶","Melodie","Melódia"],["👏","Potlesk","Potlesk"]]),
    ST([["🥁","Buben","Bubon"],["🎸","Kytara","Gitara"],
        ["🎤","Zpěv","Spev"],["👏","Potlesk","Potlesk"]])],
  SKOLA:[
    ST([["🎒","Batoh","Ruksak"],["🏫","Škola","Škola"],
        ["📚","Kniha","Kniha"]]),
    ST([["✏️","Tužka","Ceruzka"],["📓","Sešit","Zošit"],
        ["🖼️","Obrázek","Obrázok"]]),
    ST([["🌱","Semínko","Semienko"],["💧","Zalévání","Polievanie"],
        ["🌻","Slunečnice","Slnečnica"],["🧺","Košík","Košík"]]),
    ST([["🎨","Barvy","Farby"],["🖌️","Štětec","Štetec"],
        ["🖼️","Obrázek","Obrázok"],["👏","Potlesk","Potlesk"]])],
  SPORT:[
    ST([["⚽","Míč","Lopta"],["🥅","Brána","Brána"],
        ["🏆","Pohár","Pohár"]]),
    ST([["🚲","Kolo","Bicykel"],["🛣️","Cesta","Cesta"],
        ["🏁","Cíl","Cieľ"]]),
    ST([["🏊","Plavání","Plávanie"],["🌊","Voda","Voda"],
        ["🏖️","Pláž","Pláž"],["☀️","Slunce","Slnko"]]),
    ST([["🎾","Tenis","Tenis"],["🏃","Běh","Beh"],
        ["🏅","Medailie","Medaila"],["👏","Potlesk","Potlesk"]])]
};
function makeStoryRound(varId,steps){
  var pool=STORY_SETS[varId]||STORY_SETS.DOMOV;
  var fit=pool.filter(function(s){ return s.steps.length===steps; });
  return {story:pick(fit.length?fit:pool)};
}
function gamePribeh(){
  var round=0,total=3,used=[];
  function stepsWanted(){
    if(settings.fewerObjects||diffLevel()<0) return 3;
    if(diffLevel()>0) return 4;
    if(age==="2-4") return 3;
    if(age==="6-9") return 4;
    return round%2 ? 4 : 3;
  }
  function next(){
    if(round>=total){ finish(t("donePribeh")); return; }
    setDots(round,total); feedback("");
    setTask(t("pribehTask"));
    var pool=(STORY_SETS[currentVariation]||STORY_SETS.DOMOV)
      .filter(function(s){
        return s.steps.length===stepsWanted() && used.indexOf(s)===-1;
      });
    if(!pool.length)
      pool=(STORY_SETS[currentVariation]||STORY_SETS.DOMOV)
        .filter(function(s){ return used.indexOf(s)===-1; });
    var story=pick(pool.length?pool:STORY_SETS[currentVariation]);
    used.push(story);
    var steps=story.steps,placed=0;
    var body=$("game-body"); body.innerHTML="";
    var strip=document.createElement("div"); strip.className="story-strip";
    var slots=steps.map(function(_,i){
      var s=document.createElement("span");
      s.className="story-slot"; s.textContent=String(i+1);
      s.setAttribute("aria-hidden","true");
      strip.appendChild(s); return s;
    });
    body.appendChild(strip);
    var cards=document.createElement("div"); cards.className="story-cards";
    /* Zamíchání nesmí nechat příběh už seřazený. */
    var order=shuffle(steps.map(function(_,i){ return i; }));
    if(order.every(function(v,i){ return v===i; })) order.reverse();
    order.forEach(function(stepIdx){
      var step=steps[stepIdx];
      var b=document.createElement("button");
      b.type="button"; b.className="story-card";
      b.dataset.step=stepIdx;
      b.setAttribute("aria-label",itemName(step));
      b.innerHTML="<span aria-hidden=\"true\">"+step[0]+
        '</span><span class="story-name">'+itemName(step)+"</span>";
      b.addEventListener("click",function(){
        if(lock||b.classList.contains("placed")) return;
        if(stepIdx===placed){
          b.classList.add("placed"); b.disabled=true; focusAfterDisable(b);
          slots[placed].textContent=step[0];
          slots[placed].classList.add("filled");
          placed++; recordResult(true);
          if(placed>=steps.length){
            lock=true; praise(); round++;
            setTimeout(function(){ lock=false; next(); },roundDelay(1300,$("feedback").textContent));
          }else{
            feedback(t("pribehNext"),true);
          }
        }else{
          if(b.dataset.triedStep!==String(placed)){
            b.dataset.triedStep=String(placed); recordResult(false);
          }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      cards.appendChild(b);
    });
    body.appendChild(cards);
  }
  next();
}
