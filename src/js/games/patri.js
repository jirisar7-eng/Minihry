/* Samovy minihry 0.13.0 — hra Co k sobě patří? (modul, skládá scripts/build.js). */
/* ---------- Co k sobě patří? ---------- */
/* Dvojice {a: obrázek v zadání, b: správná odpověď}. V rámci sady
   se žádné a ani b neopakuje; odpovědi jsou volené tak, aby
   v rámci sady pokud možno nepatřily i k jinému zadání. */
function PR(a,b){ return {a:a,b:b}; }
var PAIR_SETS = {
  ZVIRATA:[
    PR(["🐶","Pejsek","Psík"],["⚽","Míček","Loptička"]),
    PR(["🐱","Kočička","Mačička"],["🫞","Granule","Granule"]),
    PR(["🐰","Králíček","Králik"],["🫟","Seno","Seno"]),
    PR(["🐵","Opička","Opica"],["🍌","Banán","Banán"]),
    PR(["🐼","Panda","Panda"],["🎋","Bambus","Bambus"]),
    PR(["🐝","Včelka","Včielka"],["🌻","Slunečnice","Slnečnica"]),
    PR(["🐴","Koníček","Koník"],["🥕","Mrkev","Mrkva"])],
  DOMOV:[
    PR(["🔒","Zámek","Zámok"],["🔑","Klíč","Kľúč"]),
    PR(["🪥","Kartáček na zuby","Zubná kefka"],["🦷","Zub","Zub"]),
    PR(["🧦","Ponožka","Ponožka"],["👟","Bota","Topánka"]),
    PR(["☂️","Deštník","Dáždnik"],["🌧️","Déšť","Dážď"]),
    PR(["✏️","Tužka","Ceruzka"],["📄","Papír","Papier"]),
    PR(["🛏️","Postel","Posteľ"],["😴","Spánek","Spánok"]),
    PR(["🧼","Mýdlo","Mydlo"],["🛁","Vana","Vaňa"])],
  JIDLO:[
    PR(["🍞","Chléb","Chlieb"],["🧈","Máslo","Maslo"]),
    PR(["🥞","Palačinky","Palacinky"],["🍯","Med","Med"]),
    PR(["🍵","Čaj","Čaj"],["🍋","Citron","Citrón"]),
    PR(["🥛","Mléko","Mlieko"],["🍪","Sušenka","Sušienka"]),
    PR(["🪽","Těstoviny","Cestoviny"],["🍅","Rajče","Paradajka"]),
    PR(["🍓","Jahoda","Jahoda"],["🍰","Dort","Torta"]),
    PR(["🥚","Vejce","Vajce"],["🍳","Smažené vejce","Vyprážané vajce"])],
  PRIRODA:[
    PR(["🪵","Žalud","Žaluď"],["🌳","Strom","Strom"]),
    PR(["🐛","Housenka","Húsenica"],["🦋","Motýl","Motýľ"]),
    PR(["🥚","Vejce","Vajce"],["🐣","Kuřátko","Kuriatko"]),
    PR(["🌻","Slunečnice","Slnečnica"],["☀️","Slunce","Slnko"]),
    PR(["❄️","Sníh","Sneh"],["⛄","Sněhulák","Snehuliak"]),
    PR(["🫒","Semínko","Semienko"],["🫓","Klíček","Klíčok"]),
    PR(["🌧️","Déšť","Dážď"],["🌈","Duha","Dúha"])],
  DOPRAVA:[
    PR(["🚗","Auto","Auto"],["🛣️","Silnice","Cesta"]),
    PR(["🚂","Vláček","Vláčik"],["🛤️","Koleje","Koľajnice"]),
    PR(["✈️","Letadlo","Lietadlo"],["☁️","Mrak","Oblak"]),
    PR(["⛵","Plachetnice","Plachetnica"],["🌊","Moře","More"]),
    PR(["🚌","Autobus","Autobus"],
       ["🚏","Autobusová zastávka","Autobusová zastávka"]),
    PR(["🚲","Kolo","Bicykel"],["🔔","Zvonek","Zvonček"]),
    PR(["🚀","Raketa","Raketa"],["🌙","Měsíc","Mesiac"])],
  HRACKY:[
    PR(["⚽","Míč","Lopta"],["🥅","Brána","Brána"]),
    PR(["🎣","Udice","Udica"],["🐟","Ryba","Ryba"]),
    PR(["🪁","Papírový drak","Šarkan"],["💨","Vítr","Vietor"]),
    PR(["🎨","Paleta","Paleta"],["🖌️","Štětec","Štetec"]),
    PR(["🥁","Bubínek","Bubienok"],["🎵","Hudba","Hudba"]),
    PR(["📚","Knihy","Knihy"],["👓","Brýle","Okuliare"]),
    PR(["🧩","Puzzle","Puzzle"],["🖼️","Obrázek","Obrázok"])],
  OBLECENI:[
    PR(["🧣","Šála","Šál"],["❄️","Sníh","Sneh"]),
    PR(["🧤","Rukavice","Rukavice"],["🖐️","Ruka","Ruka"]),
    PR(["👟","Bota","Topánka"],["🧦","Ponožka","Ponožka"]),
    PR(["🧢","Čepice","Čiapka"],["☀️","Slunce","Slnko"]),
    PR(["👕","Tričko","Tričko"],["👖","Kalhoty","Nohavice"]),
    PR(["☂️","Deštník","Dáždnik"],["🌧️","Déšť","Dážď"]),
    PR(["🥾","Holínky","Čižmy"],["💧","Louže","Kaluž"])],
  HUDBA:[
    PR(["🎹","Klavír","Klavír"],["🎵","Písnička","Pesnička"]),
    PR(["🥁","Buben","Bubon"],["🥢","Paličky","Paličky"]),
    PR(["🎸","Kytara","Gitara"],["🎶","Melodie","Melódia"]),
    PR(["🔔","Zvonek","Zvonček"],["🎄","Stromeček","Stromček"]),
    PR(["🎺","Trumpeta","Trúbka"],["🎉","Oslava","Oslava"]),
    PR(["🎻","Housle","Husle"],["🏹","Smyčec","Slák"]),
    PR(["🪈","Flétna","Flauta"],["💨","Dech","Dych"])],
  POCASI:[
    PR(["🌧️","Déšť","Dážď"],["☂️","Deštník","Dáždnik"]),
    PR(["❄️","Sníh","Sneh"],["⛄","Sněhulák","Snehuliak"]),
    PR(["☀️","Slunce","Slnko"],["🧢","Čepice","Čiapka"]),
    PR(["💨","Vítr","Vietor"],["🪁","Drak","Šarkan"]),
    PR(["🌈","Duha","Dúha"],["🎨","Barvy","Farby"]),
    PR(["🌙","Měsíc","Mesiac"],["⭐","Hvězda","Hviezda"]),
    PR(["🍂","Listí","Lístie"],["🌳","Strom","Strom"])],
  SKOLA:[
    PR(["✏️","Tužka","Ceruzka"],["📄","Papír","Papier"]),
    PR(["🎒","Batoh","Ruksak"],["📚","Knihy","Knihy"]),
    PR(["📏","Pravítko","Pravítko"],["📐","Trojúhelník","Trojuholník"]),
    PR(["🎨","Barvy","Farby"],["🖌️","Štětec","Štetec"]),
    PR(["🧮","Počítadlo","Počítadlo"],["🔢","Čísla","Čísla"]),
    PR(["🖍️","Pastelka","Pastelka"],["🖼️","Obrázek","Obrázok"]),
    PR(["✂️","Nůžky","Nožnice"],["🧩","Puzzle","Puzzle"])],
  ZELENINA:[
    PR(["🥕","Mrkev","Mrkva"],["🐰","Králíček","Králik"]),
    PR(["🍅","Rajče","Paradajka"],["🥪","Sendvič","Sendvič"]),
    PR(["🌽","Kukuřice","Kukurica"],["🍿","Popcorn","Popcorn"]),
    PR(["🥔","Brambora","Zemiak"],["🍲","Polévka","Polievka"]),
    PR(["🧅","Cibule","Cibuľa"],["🍳","Pánev","Panvica"]),
    PR(["🥒","Okurka","Uhorka"],["🫙","Zavařovací sklenice","Zavárací pohár"]),
    PR(["🫑","Paprika","Paprika"],["🍕","Pizza","Pizza"])],
  SPORT:[
    PR(["⚽","Fotbalový míč","Futbalová lopta"],["🥅","Brána","Brána"]),
    PR(["🏀","Basketbalový míč","Basketbalová lopta"],["🧺","Koš","Kôš"]),
    PR(["🎾","Tenisový míč","Tenisová loptička"],["👟","Tenisky","Tenisky"]),
    PR(["🚲","Kolo","Bicykel"],["🧢","Čepice","Čiapka"]),
    PR(["🏊","Plavec","Plavec"],["🌊","Voda","Voda"]),
    PR(["🛹","Skateboard","Skateboard"],["🛣️","Cesta","Cesta"]),
    PR(["🏸","Badminton","Bedminton"],["🪶","Košíček s peříčky","Košíček s pierkami"])]
};
function makePairRound(varId,count){
  var pool=PAIR_SETS[varId]||PAIR_SETS.ZVIRATA;
  var chosen=sample(pool,Math.min(count,pool.length));
  return {prompt:chosen[0].a,answer:chosen[0].b,
          options:chosen.map(function(p){ return p.b; })};
}
function gamePatri(){
  var round=0,total=5;
  function next(){
    if(round>=total){ finish(t("donePatri")); return; }
    setDots(round,total); feedback("");
    setTask(t("patriTask"));
    var r=makePairRound(currentVariation,optionCount());
    renderChoices(r.options.map(function(a){
      return {html:a[0],label:itemName(a),correct:a===r.answer};
    }),function(){ round++; next(); });
    var pic=document.createElement("div");
    pic.className="big-picture";
    pic.innerHTML='<span class="emoji" role="img" aria-label="'+
      itemName(r.prompt)+'">'+r.prompt[0]+
      '</span><div class="pair-caption">'+itemName(r.prompt)+"</div>";
    $("game-body").insertBefore(pic,$("game-body").firstChild);
  }
  next();
}
