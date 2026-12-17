/* Samovy minihry 0.13.0 — hra Ťukni a najdi (modul, skládá scripts/build.js). */
/* ================= 1) Ťukni a najdi (variace) ================= */
function gameTukni(){
  /* položka: [emoji, cs 4. pád, cs popisek, sk 4. pád, sk popisek] */
  var EMOJI = {
    ZVIRATA:[
      ["🐶","pejska","Pejsek","psíka","Psík"],["🐱","kočičku","Kočička","mačičku","Mačička"],
      ["🐰","králíčka","Králíček","králika","Králik"],["🐷","prasátko","Prasátko","prasiatko","Prasiatko"],
      ["🐸","žabku","Žabka","žabku","Žabka"],["🦋","motýla","Motýl","motýľa","Motýľ"],
      ["🐢","želvu","Želva","korytnačku","Korytnačka"],["🦉","sovu","Sova","sovu","Sova"]],
    OVOCE:[
      ["🍎","jablko","Jablko","jablko","Jablko"],["🍌","banán","Banán","banán","Banán"],
      ["🍐","hrušku","Hruška","hrušku","Hruška"],["🍓","jahodu","Jahoda","jahodu","Jahoda"],
      ["🍇","hrozny","Hrozny","hrozno","Hrozno"],["🍊","pomeranč","Pomeranč","pomaranč","Pomaranč"],
      ["🍉","meloun","Meloun","melón","Melón"],["🍒","třešně","Třešně","čerešne","Čerešne"]],
    DOPRAVA:[
      ["🚗","auto","Auto","auto","Auto"],["🚌","autobus","Autobus","autobus","Autobus"],
      ["🚲","kolo","Kolo","bicykel","Bicykel"],["✈️","letadlo","Letadlo","lietadlo","Lietadlo"],
      ["🚂","vláček","Vláček","vláčik","Vláčik"],["⛵","plachetnici","Plachetnice","plachetnicu","Plachetnica"],
      ["🚁","vrtulník","Vrtulník","vrtuľník","Vrtuľník"],["🚜","traktor","Traktor","traktor","Traktor"]],
    PRIRODA:[
      ["☀️","slunce","Slunce","slnko","Slnko"],["🌻","květinu","Květina","kvet","Kvet"],
      ["🌳","strom","Strom","strom","Strom"],["🦋","motýla","Motýl","motýľa","Motýľ"],
      ["⭐","hvězdu","Hvězda","hviezdu","Hviezda"],["☁️","mrak","Mrak","oblak","Oblak"],
      ["🌈","duhu","Duha","dúhu","Dúha"],["🍄","houbu","Houba","hubu","Huba"]],
    DOMOV:[
      ["🏠","domeček","Domeček","domček","Domček"],["🛏️","postel","Postel","posteľ","Posteľ"],
      ["🪑","židli","Židle","stoličku","Stolička"],["🚪","dveře","Dveře","dvere","Dvere"],
      ["💡","lampu","Lampa","lampu","Lampa"],["📚","knihu","Kniha","knihu","Kniha"],
      ["☕","hrnek","Hrnek","hrnček","Hrnček"],["🪟","okno","Okno","okno","Okno"]],
    HRACKY:[
      ["⚽","míč","Míč","loptu","Lopta"],["🧸","medvídka","Medvídek","medvedíka","Medvedík"],
      ["🪁","draka","Drak","šarkana","Šarkan"],["🎲","kostku","Kostka","kocku","Kocka"],
      ["🎈","balónek","Balónek","balónik","Balónik"],["🥁","bubínek","Bubínek","bubienok","Bubienok"],
      ["🚙","autíčko","Autíčko","autíčko","Autíčko"],["🪀","jojo","Jojo","jojo","Jojo"]],
    JIDLO:[
      ["🍞","chléb","Chléb","chlieb","Chlieb"],["🧀","sýr","Sýr","syr","Syr"],
      ["🥚","vejce","Vejce","vajce","Vajce"],["🍲","polévku","Polévka","polievku","Polievka"],
      ["🎂","dort","Dort","tortu","Torta"],["🥛","mléko","Mléko","mlieko","Mlieko"],
      ["🥕","mrkev","Mrkev","mrkvu","Mrkva"],["🍋","citron","Citron","citrón","Citrón"]],
    OBLECENI:[
      ["👕","tričko","Tričko","tričko","Tričko"],["👖","kalhoty","Kalhoty","nohavice","Nohavice"],
      ["🧦","ponožky","Ponožky","ponožky","Ponožky"],["🧢","čepici","Čepice","čiapku","Čiapka"],
      ["🧣","šálu","Šála","šál","Šál"],["🧤","rukavice","Rukavice","rukavice","Rukavice"],
      ["👟","boty","Boty","topánky","Topánky"],["👗","šaty","Šaty","šaty","Šaty"]],
    ZELENINA:[
      ["🥕","mrkev","Mrkev","mrkvu","Mrkva"],["🍅","rajče","Rajče","paradajku","Paradajka"],
      ["🥒","okurku","Okurka","uhorku","Uhorka"],["🌽","kukuřici","Kukuřice","kukuricu","Kukurica"],
      ["🥦","brokolici","Brokolice","brokolicu","Brokolica"],["🧅","cibuli","Cibule","cibuľu","Cibuľa"],
      ["🥔","bramboru","Brambora","zemiak","Zemiak"],["🫑","papriku","Paprika","papriku","Paprika"]],
    SPORT:[
      ["⚽","fotbalový míč","Fotbalový míč","futbalovú loptu","Futbalová lopta"],
      ["🏀","basketbalový míč","Basketbalový míč","basketbalovú loptu","Basketbalová lopta"],
      ["🎾","tenisový míč","Tenisový míč","tenisovú loptičku","Tenisová loptička"],
      ["🏓","pálku na stolní tenis","Stolní tenis","raketu na stolný tenis","Stolný tenis"],
      ["🏸","badmintonovou raketu","Badminton","bedmintonovú raketu","Bedminton"],
      ["🛹","skateboard","Skateboard","skateboard","Skateboard"],
      ["🚲","kolo","Kolo","bicykel","Bicykel"],["🏊","plavce","Plavec","plavca","Plavec"]]
  };
  var COLORS = [
    {c:"#D96A4E",cs:["červenou","Červená"],sk:["červenú","Červená"]},
    {c:"#3E7FB8",cs:["modrou","Modrá"],sk:["modrú","Modrá"]},
    {c:"#E9A820",cs:["žlutou","Žlutá"],sk:["žltú","Žltá"]},
    {c:"#1F7A68",cs:["zelenou","Zelená"],sk:["zelenú","Zelená"]},
    {c:"#7A6FC2",cs:["fialovou","Fialová"],sk:["fialovú","Fialová"]},
    {c:"#E58BB1",cs:["růžovou","Růžová"],sk:["ružovú","Ružová"]},
    {c:"#F2994A",cs:["oranžovou","Oranžová"],sk:["oranžovú","Oranžová"]},
    {c:"#8A5A33",cs:["hnědou","Hnědá"],sk:["hnedú","Hnedá"]}
  ];
  var SHAPES = [
    {s:"●",c:"#3E7FB8",cs:["kolečko","Kolečko"],sk:["koliesko","Koliesko"]},
    {s:"▲",c:"#D96A4E",cs:["trojúhelník","Trojúhelník"],sk:["trojuholník","Trojuholník"]},
    {s:"■",c:"#1F7A68",cs:["čtverec","Čtverec"],sk:["štvorec","Štvorec"]},
    {s:"★",c:"#E9A820",cs:["hvězdičku","Hvězdička"],sk:["hviezdičku","Hviezdička"]},
    {s:"♥",c:"#C23B4E",cs:["srdíčko","Srdíčko"],sk:["srdiečko","Srdiečko"]},
    {s:"◆",c:"#7A6FC2",cs:["kosočtverec","Kosočtverec"],sk:["kosoštvorec","Kosoštvorec"]},
    {s:"⬭",c:"#E8873A",cs:["ovál","Ovál"],sk:["ovál","Ovál"]}
  ];
  var round=0,total=5;
  function next(){
    if(round>=total){ finish(t("doneTukni")); return; }
    setDots(round,total); feedback("");
    var pool,target;
    if(currentVariation==="BARVY"){
      pool=sample(COLORS,optionCount()); target=pool[0];
      setTask(tf("tukniColorTask",{x:target[lang][0]}));
      renderChoices(pool.map(function(a){
        return {html:'<span class="colorball" style="background:'+a.c+'"></span>',label:a[lang][1],correct:a===target};
      }),advance);
    }else if(currentVariation==="TVARY"){
      pool=sample(SHAPES,optionCount()); target=pool[0];
      setTask(tf("tukniTask",{x:target[lang][0]}));
      renderChoices(pool.map(function(a){
        return {html:'<span class="shape" style="color:'+a.c+'">'+a.s+"</span>",label:a[lang][1],correct:a===target};
      }),advance);
    }else{
      var items=EMOJI[currentVariation]||EMOJI.ZVIRATA;
      pool=sample(items,optionCount()); target=pool[0];
      setTask(tf("tukniTask",{x:lang==="sk"?target[3]:target[1]}));
      renderChoices(pool.map(function(a){
        return {html:a[0],label:lang==="sk"?a[4]:a[2],correct:a===target};
      }),advance);
    }
  }
  function advance(){ round++; next(); }
  next();
}
