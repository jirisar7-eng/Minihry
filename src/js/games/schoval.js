/* Samovy minihry 0.13.0 — hra Kdepak se schoval? (modul, skládá scripts/build.js). */
/* ---------- Kdepak se schoval? ---------- */
/* Scénová variace hledání: pojmenovaný obrázek v přehledné scéně
   (3×3, pro nejmenší a „méně objektů“ 2×3). Cíl je ve scéně
   právě jednou, ostatní obrázky jsou zřetelně jiné. */
var HIDE_SCENES = {
  ZAHRADA:{bg:"linear-gradient(#DFF2EC,#F6EFD8)",items:[
    ["🌻","Slunečnice","Slnečnica"],["🌳","Strom","Strom"],
    ["🦋","Motýl","Motýľ"],["🐰","Králíček","Králik"],
    ["🌷","Tulipán","Tulipán"],["🍄","Houba","Huba"],
    ["🐶","Pejsek","Psík"],["🌈","Duha","Dúha"],
    ["☀️","Slunce","Slnko"]]},
  LES:{bg:"linear-gradient(#DCEFE2,#EFF6EC)",items:[
    ["🌲","Borovice","Borovica"],["🦉","Sova","Sova"],
    ["🍄","Houba","Huba"],["🦊","Liška","Líška"],
    ["🌿","Listy","Listy"],["🐿️","Veverka","Veverička"],
    ["🌰","Žalud","Žaluď"],["🦔","Ježek","Ježko"],
    ["🌙","Měsíc","Mesiac"]]},
  RYBNIK:{bg:"linear-gradient(#D9EEF9,#EAF7F1)",items:[
    ["☀️","Slunce","Slnko"],["🦆","Kachna","Kačica"],
    ["🐟","Ryba","Ryba"],["🌿","Listy","Listy"],
    ["🐸","Žabka","Žabka"],["⛵","Plachetnice","Plachetnica"],
    ["🦢","Labuť","Labuť"],["🌻","Slunečnice","Slnečnica"],
    ["☁️","Mrak","Oblak"]]},
  FARMA:{bg:"linear-gradient(#FFF3D6,#EAF4DE)",items:[
    ["🏠","Domeček","Domček"],["🐷","Prasátko","Prasiatko"],
    ["🐮","Kráva","Krava"],["🐔","Slepice","Sliepka"],
    ["🌻","Slunečnice","Slnečnica"],["🚜","Traktor","Traktor"],
    ["🐶","Pejsek","Psík"],["🌳","Strom","Strom"],
    ["☀️","Slunce","Slnko"]]},
  DOMOV:{bg:"linear-gradient(#FDEBE6,#FFF8EE)",items:[
    ["🏠","Domeček","Domček"],["🛋️","Pohovka","Pohovka"],
    ["🪴","Květina v květináči","Kvet v kvetináči"],
    ["📚","Knihy","Knihy"],["🕰️","Hodiny","Hodiny"],
    ["🧸","Medvídek","Medvedík"],["🪟","Okno","Okno"],
    ["🐱","Kočička","Mačička"],["💡","Světlo","Svetlo"]]},
  OBLOHA:{bg:"linear-gradient(#DCEEFF,#FFF6DE)",items:[
    ["☀️","Slunce","Slnko"],["☁️","Mrak","Oblak"],
    ["✈️","Letadlo","Lietadlo"],["🎈","Balón","Balón"],
    ["🦋","Motýl","Motýľ"],["⭐","Hvězda","Hviezda"],
    ["🌈","Duha","Dúha"],["🕊️","Holubice","Holubica"],
    ["🌙","Měsíc","Mesiac"]]},
  LOUKA:{bg:"linear-gradient(#FFF6DE,#EAF4DE)",items:[
    ["🌼","Květina","Kvet"],["🦋","Motýl","Motýľ"],
    ["🐝","Včelka","Včielka"],["🐞","Beruška","Lienka"],
    ["🐰","Králíček","Králik"],["🌷","Tulipán","Tulipán"],
    ["☀️","Slunce","Slnko"],["🌳","Strom","Strom"],
    ["🌈","Duha","Dúha"]]},
  KUCHYN:{bg:"linear-gradient(#FFF3E2,#FDEBE6)",items:[
    ["🍎","Jablko","Jablko"],["🍞","Chléb","Chlieb"],
    ["🧀","Sýr","Syr"],["🥛","Mléko","Mlieko"],
    ["🍽️","Talíř","Tanier"],["☕","Hrnek","Hrnček"],
    ["🍳","Pánev","Panvica"],["🪴","Květina","Kvet"],
    ["🕰️","Hodiny","Hodiny"]]},
  ZIMA:{bg:"linear-gradient(#EAF4FB,#FFFFFF)",items:[
    ["⛄","Sněhulák","Snehuliak"],["🌲","Borovice","Borovica"],
    ["❄️","Vločka","Vločka"],["🧣","Šála","Šál"],
    ["🧤","Rukavice","Rukavice"],["🐰","Králíček","Králik"],
    ["⭐","Hvězda","Hviezda"],["🏠","Domeček","Domček"],
    ["🌙","Měsíc","Mesiac"]]},
  HRISTE:{bg:"linear-gradient(#DFF2EC,#FFF6DE)",items:[
    ["⚽","Míč","Lopta"],["🛝","Skluzavka","Šmykľavka"],
    ["🌳","Strom","Strom"],["☀️","Slunce","Slnko"],
    ["🧸","Medvídek","Medvedík"],["🎈","Balónek","Balónik"],
    ["🚲","Kolo","Bicykel"],["🌻","Slunečnice","Slnečnica"],
    ["🦋","Motýl","Motýľ"]]},
  MORE:{bg:"linear-gradient(#D9EEF9,#FFF6DE)",items:[
    ["🌊","Moře","More"],["⛵","Plachetnice","Plachetnica"],
    ["🐟","Ryba","Ryba"],["🦀","Krab","Krab"],
    ["🐚","Mušle","Mušľa"],["☀️","Slunce","Slnko"],
    ["🏖️","Pláž","Pláž"],["🦆","Kachna","Kačica"],
    ["🌈","Duha","Dúha"]]},
  PODZIM:{bg:"linear-gradient(#FFF3D6,#FDEBE6)",items:[
    ["🍂","Listí","Lístie"],["🍄","Houba","Huba"],
    ["🌰","Žalud","Žaluď"],["🦔","Ježek","Ježko"],
    ["🎃","Dýně","Tekvica"],["🌳","Strom","Strom"],
    ["☁️","Mrak","Oblak"],["🐿️","Veverka","Veverička"],
    ["🍎","Jablko","Jablko"]]}
};
function makeHideRound(varId,count){
  var scene=HIDE_SCENES[varId]||HIDE_SCENES.ZAHRADA;
  var items=sample(scene.items,Math.min(count,scene.items.length));
  return {scene:scene,items:items,target:pick(items)};
}
function gameSchoval(){
  var round=0,total=4;
  function sceneCount(){
    if(settings.fewerObjects||diffLevel()<0||age==="2-4") return 6;
    return 9;
  }
  function next(){
    if(round>=total){ finish(t("doneSchoval")); return; }
    setDots(round,total); feedback("");
    var r=makeHideRound(currentVariation,sceneCount());
    setTask(tf("schovalTask",{x:itemName(r.target)}));
    var positions=r.items.length<=6
      ? [[18,26],[50,26],[82,26],[18,72],[50,72],[82,72]]
      : [[18,22],[50,18],[82,22],[18,52],[50,50],[82,52],
         [18,82],[50,84],[82,82]];
    var body=$("game-body"); body.innerHTML="";
    var sc=document.createElement("div");
    sc.className="diff-scene hide-scene pocet-"+r.items.length;
    sc.style.background=r.scene.bg;
    shuffle(r.items).forEach(function(item,i){
      var b=document.createElement("button");
      b.type="button"; b.className="diff-item";
      b.style.left=positions[i][0]+"%"; b.style.top=positions[i][1]+"%";
      b.textContent=item[0];
      b.setAttribute("aria-label",itemName(item));
      b.addEventListener("click",function(){
        if(lock||b.classList.contains("found")) return;
        if(item===r.target){
          lock=true; b.classList.add("found");
          recordResult(true); praise(); round++;
          setTimeout(function(){ lock=false; next(); },roundDelay(1000,$("feedback").textContent));
        }else{
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          feedback(t("tryAgain"),false);
        }
      });
      sc.appendChild(b);
    });
    body.appendChild(sc);
  }
  next();
}
