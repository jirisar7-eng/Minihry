/* Samovy minihry 0.13.0 — hra Čí je to stín? (modul, skládá scripts/build.js). */
/* ---------- Čí je to stín? ---------- */
var SHADOW_SETS = {
  ZVIRATA:[
    ["🐶","Pejsek","Psík"],["🐱","Kočička","Mačička"],
    ["🐰","Králíček","Králik"],["🐷","Prasátko","Prasiatko"],
    ["🦊","Liška","Líška"],["🐼","Panda","Panda"],
    ["🐸","Žabka","Žabka"],["🦉","Sova","Sova"]],
  DOPRAVA:[
    ["🚗","Auto","Auto"],["🚌","Autobus","Autobus"],
    ["🚲","Kolo","Bicykel"],["✈️","Letadlo","Lietadlo"],
    ["🚂","Vláček","Vláčik"],["⛵","Plachetnice","Plachetnica"],
    ["🚁","Vrtulník","Vrtuľník"],["🚜","Traktor","Traktor"]],
  PRIRODA:[
    ["🌻","Slunečnice","Slnečnica"],["🌳","Strom","Strom"],
    ["🌲","Borovice","Borovica"],["🍄","Houba","Huba"],
    ["🌷","Tulipán","Tulipán"],["🦋","Motýl","Motýľ"],
    ["🍂","List","List"],["🌈","Duha","Dúha"]],
  DOMOV:[
    ["🏠","Domeček","Domček"],["🪑","Židle","Stolička"],
    ["🛏️","Postel","Posteľ"],["🚪","Dveře","Dvere"],
    ["🕰️","Hodiny","Hodiny"],["🧸","Medvídek","Medvedík"],
    ["🪴","Květina v květináči","Kvet v kvetináči"],
    ["📚","Knihy","Knihy"]],
  HRACKY:[
    ["⚽","Míč","Lopta"],["🪁","Papírový drak","Šarkan"],
    ["🎈","Balónek","Balónik"],["🧩","Puzzle","Puzzle"],
    ["🥁","Bubínek","Bubienok"],["🎨","Paleta","Paleta"],
    ["🪀","Jojo","Jojo"],["🎲","Hrací kostka","Hracia kocka"]],
  TVARY:[
    ["🔴","Kolečko","Koliesko"],["🟦","Čtverec","Štvorec"],
    ["🔺","Trojúhelník","Trojuholník"],["⭐","Hvězda","Hviezda"],
    ["❤️","Srdíčko","Srdiečko"],["🔷","Kosočtverec","Kosoštvorec"],
    ["⬭","Ovál","Ovál"]],
  JIDLO:[
    ["🍞","Chléb","Chlieb"],["🧀","Sýr","Syr"],
    ["🥚","Vejce","Vajce"],["🍰","Dort","Torta"],
    ["🍎","Jablko","Jablko"],["🥕","Mrkev","Mrkva"],
    ["🍌","Banán","Banán"],["🍓","Jahoda","Jahoda"]],
  OBLECENI:[
    ["👕","Tričko","Tričko"],["👖","Kalhoty","Nohavice"],
    ["🧦","Ponožky","Ponožky"],["🧢","Čepice","Čiapka"],
    ["🧣","Šála","Šál"],["🧤","Rukavice","Rukavice"],
    ["👟","Bota","Topánka"],["👗","Šaty","Šaty"]],
  HUDBA:[
    ["🎹","Klavír","Klavír"],["🎸","Kytara","Gitara"],
    ["🎻","Housle","Husle"],["🎺","Trumpeta","Trúbka"],
    ["🥁","Buben","Bubon"],["🔔","Zvonek","Zvonček"],
    ["🪈","Flétna","Flauta"],["🎵","Písnička","Pesnička"]],
  POCASI:[
    ["☀️","Slunce","Slnko"],["🌧️","Déšť","Dážď"],
    ["❄️","Sníh","Sneh"],["🌈","Duha","Dúha"],
    ["☁️","Mrak","Oblak"],["⭐","Hvězda","Hviezda"],
    ["🌙","Měsíc","Mesiac"],["🍂","List","List"]],
  ZELENINA:[
    ["🥕","Mrkev","Mrkva"],["🍅","Rajče","Paradajka"],
    ["🥒","Okurka","Uhorka"],["🌽","Kukuřice","Kukurica"],
    ["🥦","Brokolice","Brokolica"],["🧅","Cibule","Cibuľa"],
    ["🥔","Brambora","Zemiak"],["🫑","Paprika","Paprika"]],
  SPORT:[
    ["⚽","Fotbalový míč","Futbalová lopta"],
    ["🏀","Basketbalový míč","Basketbalová lopta"],
    ["🎾","Tenisový míč","Tenisová loptička"],
    ["🏓","Stolní tenis","Stolný tenis"],
    ["🏸","Badminton","Bedminton"],["🛹","Skateboard","Skateboard"],
    ["🚲","Kolo","Bicykel"],["🥁","Bubínek","Bubienok"]]
};
function makeShadowRound(varId,count){
  var pool=SHADOW_SETS[varId]||SHADOW_SETS.ZVIRATA;
  var options=sample(pool,Math.min(count,pool.length));
  return {target:options[0],options:options};
}
function gameStin(){
  var round=0,total=5;
  function next(){
    if(round>=total){ finish(t("doneStin")); return; }
    setDots(round,total); feedback("");
    setTask(t("stinTask"));
    var r=makeShadowRound(currentVariation,optionCount());
    renderChoices(r.options.map(function(a){
      return {html:a[0],label:itemName(a),correct:a===r.target};
    }),function(){ round++; next(); });
    var pic=document.createElement("div");
    pic.className="big-picture";
    pic.innerHTML='<span class="emoji shadow-emoji" role="img" aria-label="'+
      t("stinAlt")+'" data-emoji-keep="1"><img class="stin-obrazek" alt="" src="'+
      stinSoubor(r.target[0])+'"></span>';
    $("game-body").insertBefore(pic,$("game-body").firstChild);
  }
  next();
}
