/* Samovy minihry 0.13.0 — hra Vytvoř si obrázek (modul, skládá scripts/build.js). */
/* ---------- Vytvoř si obrázek: nálepky na pozadí ---------- */
var STICKER_LABELS={
  "🌻":["Slunečnice","Slnečnica"],"🌷":["Tulipán","Tulipán"],
  "🦋":["Motýl","Motýľ"],"🐶":["Pejsek","Psík"],"🐰":["Králíček","Králik"],
  "🌳":["Strom","Strom"],"☀️":["Slunce","Slnko"],"🍄":["Houba","Huba"],
  "🌲":["Borovice","Borovica"],"🦉":["Sova","Sova"],"🦊":["Liška","Líška"],
  "🐿️":["Veverka","Veverička"],"🦔":["Ježek","Ježko"],"🌙":["Měsíc","Mesiac"],
  "🌿":["Listy","Listy"],"🌼":["Květina","Kvet"],"🐝":["Včelka","Včielka"],
  "🐞":["Beruška","Lienka"],"🦆":["Kachna","Kačica"],"🐟":["Ryba","Ryba"],
  "🐸":["Žabka","Žabka"],"🦢":["Labuť","Labuť"],"☁️":["Mrak","Oblak"],
  "⛵":["Plachetnice","Plachetnica"],"🌈":["Duha","Dúha"],"🎈":["Balónek","Balónik"],
  "⭐":["Hvězda","Hviezda"],"🕊️":["Holubice","Holubica"],"🐷":["Prasátko","Prasiatko"],
  "🐮":["Kráva","Krava"],"🐔":["Slepice","Sliepka"],"🚜":["Traktor","Traktor"],
  "🏠":["Domeček","Domček"],
  "🛋️":["Pohovka","Pohovka"],"🪴":["Květina","Kvet"],"📚":["Knihy","Knihy"],
  "🕰️":["Hodiny","Hodiny"],"🧸":["Medvídek","Medvedík"],"💡":["Světlo","Svetlo"],
  "⛄":["Sněhulák","Snehuliak"],"❄️":["Vločka","Vločka"],"🧣":["Šála","Šál"],
  "🧤":["Rukavice","Rukavice"],"🌊":["Vlny","Vlny"],"🐚":["Mušle","Mušľa"],
  "🦀":["Krab","Krab"],"🏖️":["Pláž","Pláž"],"⚽":["Míč","Lopta"],
  "🛝":["Skluzavka","Šmykľavka"],"🚲":["Kolo","Bicykel"],
  "🍂":["Listí","Lístie"],"🎃":["Dýně","Tekvica"],"🍎":["Jablko","Jablko"],
  "🌰":["Žalud","Žaluď"],"🍞":["Chléb","Chlieb"],"🧀":["Sýr","Syr"],
  "🥛":["Mléko","Mlieko"],"🍽️":["Talíř","Tanier"],"☕":["Hrnek","Hrnček"],
  "🍳":["Pánev","Panvica"]
};
var STICKER_SCENES={
  ZAHRADA:{bg:"linear-gradient(#DFF2EC,#F6EFD8)",stickers:["🌻","🌷","🦋","🐶","🐰","🌳","☀️","🍄"]},
  LES:{bg:"linear-gradient(#DCEFE2,#EFF6EC)",stickers:["🌲","🦉","🦊","🍄","🐿️","🦔","🌙","🌿"]},
  LOUKA:{bg:"linear-gradient(#FFF6DE,#EAF4DE)",stickers:["🌼","🌻","🦋","🐝","🐞","🌷","🐰","☀️"]},
  RYBNIK:{bg:"linear-gradient(#D9EEF9,#EAF7F1)",stickers:["🦆","🐟","🐸","🦢","🌿","☀️","☁️","⛵"]},
  OBLOHA:{bg:"linear-gradient(#DCEEFF,#FFF6DE)",stickers:["☀️","☁️","🌈","🎈","🦋","⭐","🕊️","🌙"]},
  FARMA:{bg:"linear-gradient(#FFF3D6,#EAF4DE)",stickers:["🐷","🐮","🐔","🐶","🌻","🚜","🏠","🌳"]},
  DOMOV:{bg:"linear-gradient(#FDEBE6,#FFF8EE)",stickers:["🏠","🛋️","🪴","📚","🕰️","🧸","💡","🐶"]},
  ZIMA:{bg:"linear-gradient(#EAF4FB,#FFFFFF)",stickers:["⛄","🌲","❄️","🧣","🧤","⭐","🏠","🌙"]},
  MORE:{bg:"linear-gradient(#D9EEF9,#EAF7F1)",stickers:["🌊","🐟","⛵","☀️","🐚","🦀","🏖️","🦆"]},
  HRISTE:{bg:"linear-gradient(#DFF2EC,#FFF6DE)",stickers:["⚽","🛝","🎈","🚲","🌳","🌻","🦋","🧸"]},
  PODZIM:{bg:"linear-gradient(#FFF3D6,#FDEBE6)",stickers:["🍂","🍄","🎃","🦔","🌰","🍎","🐿️","🌳"]},
  KUCHYN:{bg:"linear-gradient(#FFF3E2,#FDEBE6)",stickers:["🍎","🍞","🧀","🥛","🍽️","☕","🍳","🪴"]}
};
function gameNalepky(){
  var scene=STICKER_SCENES[currentVariation]||STICKER_SCENES.ZAHRADA;
  var tray=scene.stickers.slice(0,settings.fewerObjects?6:8);
  var stickers=[], history=[], selected=-1;
  var spots=[[50,55],[35,45],[65,45],[50,30],[30,68],[70,68],[42,72],[58,38]];
  setTask(tf("nalepkyTask",{x:variationName("nalepky",currentVariation)}));
  setDots(0,1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var stage=document.createElement("div");
  stage.className="sticker-scene"; stage.style.background=scene.bg;
  /* Scéna obsahuje interaktivní nálepky: role group, ne img,
     jinak by odečítač schoval tlačítka uvnitř. */
  stage.setAttribute("role","group");
  stage.setAttribute("aria-label",t("nalepkyScene"));
  stage.dataset.count="0";
  body.appendChild(stage);
  function snapshot(){
    history.push(JSON.stringify(stickers));
    if(history.length>24) history.shift();
  }
  function render(){
    return withFocusRestore(function(){ renderInner(); });
  }
  function renderInner(){
    stage.dataset.count=String(stickers.length);
    stage.innerHTML="";
    stickers.forEach(function(st,i){
      var b=document.createElement("button");
      b.type="button";
      b.className="sticker"+(i===selected?" selected":"");
      b.dataset.focusKey="sticker:"+i;
      b.setAttribute("aria-pressed",i===selected?"true":"false");
      b.textContent=st.e;
      b.style.left=st.x+"%"; b.style.top=st.y+"%";
      var lab=STICKER_LABELS[st.e];
      b.setAttribute("aria-label",lab?lab[lang==="sk"?1:0]:st.e);
      b.addEventListener("click",function(ev){
        ev.stopPropagation(); selected=i; render();
      });
      stage.appendChild(b);
    });
  }
  stage.addEventListener("click",function(ev){
    if(selected<0 || !stickers[selected]){
      feedback(t("nalepkyPickFirst"),false); return;
    }
    var r=stage.getBoundingClientRect();
    var x=r.width?Math.round((ev.clientX-r.left)/r.width*100):50;
    var y=r.height?Math.round((ev.clientY-r.top)/r.height*100):50;
    snapshot();
    stickers[selected].x=Math.max(12,Math.min(88,x));
    stickers[selected].y=Math.max(15,Math.min(85,y));
    render(); feedback(t("nalepkyMoved"),true);
  });
  var trayEl=document.createElement("div"); trayEl.className="sticker-tray pocet-"+tray.length;
  tray.forEach(function(e){
    var b=document.createElement("button");
    b.type="button"; b.className="sticker-btn"; b.textContent=e;
    var lab=STICKER_LABELS[e];
    b.setAttribute("aria-label",lab?lab[lang==="sk"?1:0]:e);
    b.addEventListener("click",function(){
      if(stickers.length>=16){ feedback(t("nalepkyFull"),false); return; }
      snapshot();
      var spot=spots[stickers.length%spots.length];
      stickers.push({e:e,x:spot[0],y:spot[1]});
      selected=stickers.length-1;
      render(); feedback(t("nalepkyPlaced"),true);
    });
    trayEl.appendChild(b);
  });
  body.appendChild(trayEl);
  var tools=toolRow(body);
  addToolBtn(tools,t("nalepkyRemove"),function(){
    if(!stickers.length) return;
    snapshot();
    stickers.splice(selected>=0?selected:stickers.length-1,1);
    selected=stickers.length-1;
    render(); feedback("");
  });
  addToolBtn(tools,t("omalovankyUndo"),function(){
    var prev=history.pop();
    if(prev!==undefined){
      stickers=JSON.parse(prev);
      selected=stickers.length-1;
      render();
    }
  });
  addToolBtn(tools,t("omalovankyDoneBtn"),function(){
    var saved=stickers.length>0 && saveCreation("nalepky",currentVariation,
      {stickers:stickers});
    setDots(1,1);
    finish(t("doneNalepky")+(saved?" "+t("creationSaved"):""));
  },"finish");
  render();
}
