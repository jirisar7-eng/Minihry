/* Samovy minihry 0.13.0 — hra Pexeso (modul, skládá scripts/build.js). */
/* ================= 2) Pexeso (variace) ================= */
var PEXESO_NAMES={
"🐶":["Pejsek","Psík"],"🐱":["Kočička","Mačička"],"🐰":["Králíček","Králik"],
"🐷":["Prasátko","Prasiatko"],"🐸":["Žabka","Žabka"],"🦋":["Motýl","Motýľ"],
"🐢":["Želva","Korytnačka"],"🦉":["Sova","Sova"],"🦊":["Liška","Líška"],
"🐼":["Panda","Panda"],"🍎":["Jablko","Jablko"],"🍌":["Banán","Banán"],
"🍐":["Hruška","Hruška"],"🍓":["Jahoda","Jahoda"],"🍇":["Hrozny","Hrozno"],
"🍊":["Pomeranč","Pomaranč"],"🍉":["Meloun","Melón"],"🍒":["Třešně","Čerešne"],
"🥕":["Mrkev","Mrkva"],"🧀":["Sýr","Syr"],"🚗":["Auto","Auto"],
"🚌":["Autobus","Autobus"],"🚲":["Kolo","Bicykel"],"✈️":["Letadlo","Lietadlo"],
"🚂":["Vláček","Vláčik"],"⛵":["Plachetnice","Plachetnica"],"🚁":["Vrtulník","Vrtuľník"],
"🚜":["Traktor","Traktor"],"🛴":["Koloběžka","Kolobežka"],"🚀":["Raketa","Raketa"],
"🌻":["Slunečnice","Slnečnica"],"🌳":["Strom","Strom"],"☀️":["Slunce","Slnko"],
"⭐":["Hvězda","Hviezda"],"☁️":["Mrak","Oblak"],"🌈":["Duha","Dúha"],
"🍄":["Houba","Huba"],"🌷":["Tulipán","Tulipán"],"❄️":["Vločka","Vločka"],
"🍂":["Listí","Lístie"],"⚽":["Míč","Lopta"],"🧸":["Medvídek","Medvedík"],
"🪁":["Drak","Šarkan"],"🎲":["Kostka","Kocka"],"🪀":["Jojo","Jojo"],
"🎈":["Balónek","Balónik"],"🧩":["Puzzle","Puzzle"],"🖍️":["Pastelka","Pastelka"],
"📚":["Knihy","Knihy"],"🏠":["Domeček","Domček"],"🛏️":["Postel","Posteľ"],
"🪑":["Židle","Stolička"],"🚪":["Dveře","Dvere"],"🛋️":["Pohovka","Pohovka"],
"🪴":["Květina v květináči","Kvet v črepníku"],"🕰️":["Hodiny","Hodiny"],
"🧺":["Košík","Košík"],"🛁":["Vana","Vaňa"],"🍅":["Rajče","Paradajka"],
"🥒":["Okurka","Uhorka"],"🌽":["Kukuřice","Kukurica"],"🥦":["Brokolice","Brokolica"],
"🧅":["Cibule","Cibuľa"],"🥔":["Brambora","Zemiak"],"🫑":["Paprika","Paprika"],
"🧄":["Česnek","Cesnak"],"👕":["Tričko","Tričko"],"👖":["Kalhoty","Nohavice"],
"🧦":["Ponožky","Ponožky"],"🧢":["Čepice","Čiapka"],"🧣":["Šála","Šál"],
"🧤":["Rukavice","Rukavice"],"👟":["Boty","Topánky"],"👗":["Šaty","Šaty"],
"🩳":["Kraťasy","Krátke nohavice"],"🥾":["Boty","Topánky"],"🎹":["Klavír","Klavír"],
"🎸":["Kytara","Gitara"],"🎻":["Housle","Husle"],"🎺":["Trubka","Trúbka"],
"🥁":["Buben","Bubon"],"🔔":["Zvonek","Zvonček"],"🪈":["Flétna","Flauta"],
"🎵":["Nota","Nota"],"🎧":["Sluchátka","Slúchadlá"],"🪕":["Banjo","Banjo"],
"🌧️":["Déšť","Dážď"],"🌙":["Měsíc","Mesiac"],"💨":["Vítr","Vietor"],
"🌦️":["Přeháňka","Prehánka"],"🏀":["Basketbalový míč","Basketbalová lopta"],
"🎾":["Tenisový míč","Tenisová loptička"],"🏓":["Stolní tenis","Stolný tenis"],
"🏸":["Badminton","Bedminton"],"🛹":["Skateboard","Skateboard"],
"🏊":["Plavec","Plavec"],"❤️":["Srdíčko","Srdiečko"],
"🔵":["Modré kolečko","Modré koliesko"],"🟨":["Žlutý čtverec","Žltý štvorec"],
"🔺":["Trojúhelník","Trojuholník"],"🟣":["Fialové kolečko","Fialové koliesko"],
"🟢":["Zelené kolečko","Zelené koliesko"],"🟧":["Oranžový čtverec","Oranžový štvorec"]};
function pexesoName(face){
  var n=PEXESO_NAMES[face]||PEXESO_NAMES[face.replace("\uFE0F","")];
  return n?n[lang==="sk"?1:0]:face;
}
function gamePexeso(){
  var SETS = {
    ZVIRATA:["🐶","🐱","🐰","🐷","🐸","🦋","🐢","🦉","🦊","🐼"],
    OVOCE:["🍎","🍌","🍐","🍓","🍇","🍊","🍉","🍒","🥕","🧀"],
    DOPRAVA:["🚗","🚌","🚲","✈️","🚂","⛵","🚁","🚜","🛴","🚀"],
    PRIRODA:["🌻","🌳","☀️","⭐","☁️","🌈","🍄","🌷","❄️","🍂"],
    HRACKY:["⚽","🧸","🪁","🎲","🪀","🎈","🧩","🛴","🖍️","📚"],
    DOMOV:["🏠","🛏️","🪑","🚪","🛋️","🪴","🕰️","🧺","🛁","📚"],
    ZELENINA:["🥕","🍅","🥒","🌽","🥦","🍆","🧅","🥔","🫑","🧄"],
    OBLECENI:["👕","👖","🧦","🧢","🧣","🧤","👟","👗","🩳","🥾"],
    HUDBA:["🎹","🎸","🎻","🎺","🥁","🔔","🪈","🎵","🎧","🪕"],
    POCASI:["☀️","🌧️","❄️","🌈","☁️","⭐","🌙","🍂","💨","🌦️"],
    SPORT:["⚽","🏀","🎾","🏓","🏸","🛹","🚲","🏊","🥁","🎈"],
    TVARY:["⭐","❤️","🔵","🟨","🔺","🟣","🟢","🟧","🌙","☀️"]
  };
  var pairs = age==="2-4" ? 3 : (age==="4-6" ? 6 : 8);
  pairs += diffLevel()*2;
  if(settings.fewerObjects) pairs -= 2;
  pairs = Math.max(3, Math.min(10, pairs));
  var faces=SETS[currentVariation]||SETS.ZVIRATA;
  var chosen=sample(faces,pairs);
  var deck=shuffle(chosen.concat(chosen));
  var found=0, first=null, busy=false;
  setTask(t("pexesoTask"));
  setDots(0,pairs); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var grid=document.createElement("div"); grid.className="memory pocet-"+deck.length;
  grid.style.gridTemplateColumns="repeat("+(pairs<=3?3:4)+",1fr)";
  deck.forEach(function(face,idx){
    var b=document.createElement("button");
    b.type="button"; b.className="mem-card"; b.textContent="🐾";
    b.dataset.focusKey="mem:"+idx;
    b.setAttribute("aria-label",tf("memCardPos",{n:idx+1}));
    b.dataset.face=face;
    b.addEventListener("click",function(){
      if(busy||b.classList.contains("open")) return;
      b.classList.add("open"); b.textContent=face;
      b.setAttribute("aria-label",tf("memOpen",{x:pexesoName(face)}));
      if(!first){ first=b; return; }
      if(first.dataset.face===face){
        recordResult(true);
        [first,b].forEach(function(c){
          c.classList.add("matched");
          c.setAttribute("aria-label",
            tf("memFound",{x:pexesoName(face)}));
          c.disabled=true;
        });
        focusAfterDisable(b);
        first=null; found++; setDots(found,pairs); praise();
        if(found>=pairs) setTimeout(function(){ finish(t("donePexeso")); },roundDelay(1000,$("feedback").textContent));
      }else{
        recordResult(false);
        busy=true; feedback(t("tryAgain"),false);
        var a=first; first=null;
        setTimeout(function(){
          [a,b].forEach(function(c){ c.classList.remove("open"); c.textContent="🐾";
            c.setAttribute("aria-label",
              tf("memCardPos",{n:+c.dataset.focusKey.slice(4)+1})); });
          busy=false;
        },1000);
      }
    });
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
