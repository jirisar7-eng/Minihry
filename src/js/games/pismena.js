/* Samovy minihry 0.13.0 — hra První písmena (modul, skládá scripts/build.js). */
/* ================= 6) První písmena (variace) ================= */
function gamePismena(){
  var WORDS = {
    ZVIRATA:{cs:[["🐶","PES"],["🐱","KOČKA"],["🐰","KRÁLÍK"],["🐷","PRASE"],["🐸","ŽÁBA"],["🦋","MOTÝL"],["🐢","ŽELVA"],["🦉","SOVA"]],
             sk:[["🐶","PES"],["🐱","MAČKA"],["🐰","KRÁLIK"],["🐷","PRASA"],["🐸","ŽABA"],["🦋","MOTÝĽ"],["🐢","KORYTNAČKA"],["🦉","SOVA"]]},
    JIDLO:{cs:[["🍎","JABLKO"],["🍌","BANÁN"],["🍐","HRUŠKA"],["🍓","JAHODA"],["🧀","SÝR"],["🥕","MRKEV"],["🍞","CHLÉB"],["🥛","MLÉKO"]],
           sk:[["🍎","JABLKO"],["🍌","BANÁN"],["🍐","HRUŠKA"],["🍓","JAHODA"],["🧀","SYR"],["🥕","MRKVA"],["🍞","CHLIEB"],["🥛","MLIEKO"]]},
    DOPRAVA:{cs:[["🚗","AUTO"],["🚌","AUTOBUS"],["🚲","KOLO"],["✈️","LETADLO"],["🚂","VLAK"],["⛵","LOĎ"],["🚁","VRTULNÍK"],["🚜","TRAKTOR"]],
             sk:[["🚗","AUTO"],["🚌","AUTOBUS"],["🚲","BICYKEL"],["✈️","LIETADLO"],["🚂","VLAK"],["⛵","LOĎ"],["🚁","VRTUĽNÍK"],["🚜","TRAKTOR"]]},
    PRIRODA:{cs:[["☀️","SLUNCE"],["🌻","KVĚTINA"],["🌳","STROM"],["⭐","HVĚZDA"],["☁️","MRAK"],["🌈","DUHA"],["🍄","HOUBA"],["❄️","SNÍH"]],
             sk:[["☀️","SLNKO"],["🌻","KVET"],["🌳","STROM"],["⭐","HVIEZDA"],["☁️","OBLAK"],["🌈","DÚHA"],["🍄","HUBA"],["❄️","SNEH"]]},
    DOMOV:{cs:[["🏠","DŮM"],["🛏️","POSTEL"],["🪑","ŽIDLE"],["🚪","DVEŘE"],["🛋️","POHOVKA"],["🪴","KVĚTINA"],["📚","KNIHA"],["🧺","KOŠ"]],
           sk:[["🏠","DOM"],["🛏️","POSTEĽ"],["🪑","STOLIČKA"],["🚪","DVERE"],["🛋️","POHOVKA"],["🪴","KVET"],["📚","KNIHA"],["🧺","KÔŠ"]]},
    HRACKY:{cs:[["⚽","MÍČ"],["🧸","MEDVÍDEK"],["🪁","DRAK"],["🎲","KOSTKA"],["🎈","BALÓNEK"],["🧩","PUZZLE"],["🥁","BUBEN"],["🎨","BARVY"]],
            sk:[["⚽","LOPTA"],["🧸","MEDVEDÍK"],["🪁","ŠARKAN"],["🎲","KOCKA"],["🎈","BALÓNIK"],["🧩","PUZZLE"],["🥁","BUBON"],["🎨","FARBY"]]},
    OBLECENI:{cs:[["👕","TRIČKO"],["👖","KALHOTY"],["🧦","PONOŽKY"],["🧢","ČEPICE"],["🧣","ŠÁLA"],["🧤","RUKAVICE"],["👟","BOTA"],["👗","ŠATY"]],
              sk:[["👕","TRIČKO"],["👖","NOHAVICE"],["🧦","PONOŽKY"],["🧢","ČIAPKA"],["🧣","ŠÁL"],["🧤","RUKAVICE"],["👟","TOPÁNKA"],["👗","ŠATY"]]},
    HUDBA:{cs:[["🎹","KLAVÍR"],["🎸","KYTARA"],["🎻","HOUSLE"],["🎺","TRUMPETA"],["🥁","BUBEN"],["🔔","ZVONEK"],["🪈","FLÉTNA"],["🎵","PÍSNIČKA"]],
           sk:[["🎹","KLAVÍR"],["🎸","GITARA"],["🎻","HUSLE"],["🎺","TRÚBKA"],["🥁","BUBON"],["🔔","ZVONČEK"],["🪈","FLAUTA"],["🎵","PESNIČKA"]]},
    POCASI:{cs:[["☀️","SLUNCE"],["🌧️","DÉŠŤ"],["❄️","SNÍH"],["🌈","DUHA"],["☁️","MRAK"],["💨","VÍTR"],["⭐","HVĚZDA"],["🌙","MĚSÍC"]],
            sk:[["☀️","SLNKO"],["🌧️","DÁŽĎ"],["❄️","SNEH"],["🌈","DÚHA"],["☁️","OBLAK"],["💨","VIETOR"],["⭐","HVIEZDA"],["🌙","MESIAC"]]},
    SKOLA:{cs:[["🎒","BATOH"],["📚","KNIHA"],["✏️","TUŽKA"],["📏","PRAVÍTKO"],["🎨","BARVY"],["🧮","POČÍTADLO"],["📓","SEŠIT"],["🖍️","PASTELKA"]],
           sk:[["🎒","RUKSAK"],["📚","KNIHA"],["✏️","CERUZKA"],["📏","PRAVÍTKO"],["🎨","FARBY"],["🧮","POČÍTADLO"],["📓","ZOŠIT"],["🖍️","PASTELKA"]]},
    ZELENINA:{cs:[["🥕","MRKEV"],["🍅","RAJČE"],["🌽","KUKUŘICE"],["🥦","BROKOLICE"],["🥔","BRAMBORA"],["🧅","CIBULE"],["🥒","OKURKA"],["🫑","PAPRIKA"]],
              sk:[["🥕","MRKVA"],["🍅","PARADAJKA"],["🌽","KUKURICA"],["🥦","BROKOLICA"],["🥔","ZEMIAK"],["🧅","CIBUĽA"],["🥒","UHORKA"],["🫑","PAPRIKA"]]},
    SPORT:{cs:[["⚽","FOTBAL"],["🏀","BASKETBAL"],["🎾","TENIS"],["🚲","KOLO"],["🏊","PLAVÁNÍ"],["🛹","SKATEBOARD"],["🏸","BADMINTON"],["🥅","BRÁNA"]],
           sk:[["⚽","FUTBAL"],["🏀","BASKETBAL"],["🎾","TENIS"],["🚲","BICYKEL"],["🏊","PLÁVANIE"],["🛹","SKEJTBORD"],["🏸","BEDMINTON"],["🥅","BRÁNA"]]}
  };
  var pool=(WORDS[currentVariation]||WORDS.ZVIRATA)[lang];
  var letters=("ABCDEFGHIJKLMNOPRSTUVZ"+
    (lang==="sk"?"ÁÄČĎÉÍĽĹŇÓÔŔŠŤÚÝŽ":"ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ"))
    .split("").concat(["CH"]);
  var queue=sample(pool,5);
  var round=0,total=queue.length;
  function next(){
    if(round>=total){ finish(t("donePismena")); return; }
    setDots(round,total); feedback("");
    var item=queue[round];
    var first=item[1].indexOf("CH")===0?"CH":item[1].charAt(0);
    setTask(t("pismenaTask"));
    var opts=[first];
    while(opts.length<optionCount()){
      var l=pick(letters);
      if(opts.indexOf(l)===-1) opts.push(l);
    }
    renderChoices(opts.map(function(l){
      return {html:l,label:t("letterLabel")+l,correct:l===first};
    }),function(){ round++; next(); },"letter");
    var choicesEl=$("game-body").firstChild;
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<div class="emoji">'+item[0]+'</div><div class="word">_'+item[1].slice(first.length)+"</div>";
    $("game-body").insertBefore(pic,choicesEl);
  }
  next();
}
