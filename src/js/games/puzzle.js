/* Samovy minihry 0.13.0 — hra Skládání obrázku (modul, skládá scripts/build.js). */
/* ================= 4) Skládání obrázku (variace) ================= */
function gamePuzzle(){
  var IMAGES = {
    "SAM-NA-CESTE":"assets/hra-puzzle.webp",
    "SAM-SPI":IMG.klidne,
    "SAM-ZPIVA":IMG.hymna,
    "SAM-S-BUBNEM":IMG.pochod,
    "KAMINKY":IMG.rada,
    "SAMOVA-SNIDANE":IMG.rano,
    "SAM-V-ZIME":IMG.pocasi,
    "SAM-V-LISTI":IMG.schoval,
    "SAM-U-KVETIN":IMG.kvety,
    "SAM-S-DESNIKEM":IMG.patri,
    "SAM-V-LETE":IMG.leto,
    "SAMUV-DEN":IMG.den
  };
  var src=IMAGES[currentVariation]||IMAGES["SAM-NA-CESTE"];
  var cols = age==="2-4" ? 2 : (age==="4-6" ? 3 : 4);
  var rows = age==="2-4" ? 2 : 3;
  if(diffLevel()>0) cols = Math.min(4, cols+1);
  if(diffLevel()<0) cols = Math.max(2, cols-1);
  if(settings.fewerObjects) cols = 2;
  var total=cols*rows;
  var order=[];
  do{
    order=shuffle(Array.from({length:total},function(_,i){return i;}));
  }while(order.every(function(v,i){return v===i;}) ||
         order.filter(function(v,i){return v===i;}).length>total/2);
  var selected=null;
  setTask(t("puzzleTask"));
  feedback("");
  var body=$("game-body"); body.innerHTML="";
  var prev=document.createElement("div"); prev.className="puzzle-preview";
  var varRec=(VARIATIONS.puzzle||[]).filter(function(v){
    return v.id===currentVariation; })[0];
  var alt=tf("puzzleAlt",{x:varRec?varRec.name[lang]:"Sam"});
  prev.innerHTML='<span>'+t("puzzlePreview")+'</span><img loading="lazy" decoding="async" src="'+src+'" alt="'+alt+'">';
  body.appendChild(prev);
  var grid=document.createElement("div"); grid.className="puzzle";
  grid.style.gridTemplateColumns="repeat("+cols+",1fr)";
  grid.style.gridTemplateRows="repeat("+rows+",1fr)";
  body.appendChild(grid);
  function correctCount(){ return order.filter(function(v,i){return v===i;}).length; }
  function render(){
    return withFocusRestore(function(){ renderInner(); });
  }
  function renderInner(){
    setDots(correctCount(),total);
    grid.innerHTML="";
    order.forEach(function(tile,pos){
      var b=document.createElement("button");
      b.type="button";
      b.className="puzzle-tile"+(selected===pos?" selected":"");
      b.dataset.focusKey="puzzle:"+pos;
      b.setAttribute("aria-pressed",selected===pos?"true":"false");
      b.style.backgroundImage='url("'+src+'")';
      var col=tile%cols, row=Math.floor(tile/cols);
      b.style.backgroundSize=(cols*100)+"% "+(rows*100)+"%";
      b.style.backgroundPosition=(cols===1?0:col/(cols-1)*100)+"% "+(rows===1?0:row/(rows-1)*100)+"%";
      b.setAttribute("aria-label",tf("puzzleTilePos",
        {y:Math.floor(pos/cols)+1,x:(pos%cols)+1}));
      b.addEventListener("click",function(){
        if(lock) return;
        if(selected===null){ selected=pos; render(); return; }
        if(selected===pos){ selected=null; render(); return; }
        var beforeCount=correctCount();
        var tmp=order[selected]; order[selected]=order[pos]; order[pos]=tmp;
        selected=null; render();
        if(correctCount()>beforeCount) recordResult(true);
        else if(correctCount()<beforeCount) recordResult(false);
        if(correctCount()===total){
          lock=true; praise();
          setTimeout(function(){ lock=false; finish(t("donePuzzle")); },1000);
        }else{
          feedback(t("puzzleMore"),true);
        }
      });
      grid.appendChild(b);
    });
  }
  render();
}
