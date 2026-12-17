/* Samovy minihry 0.13.0 — hra Barevná mozaika (modul, skládá scripts/build.js). */
/* ---------- Barevná mozaika: podle vzoru i volně ---------- */
var MOSAIC_COLORS={P:"#E58BB1",Y:"#E9A820",O:"#F2994A",R:"#D96A4E",
                   G:"#1F7A68",B:"#3E7FB8",W:"#BFE3F2",D:"#8A5A33"};
/* Vzory mají nejvýš 6 sloupců; mřížka jde na úzkém telefonu přes
   celou šířku, aby buňka měla aspoň 48 px i na 320 px (0.11.2). */
var MOSAIC_PATTERNS={
  KVET:["P.P.P.",".PYYP.","PPYYPP",".PYYP.","..GG..",".GG.G.","..G..."],
  SLUNCE:[".Y..Y.","YOOOOY",".OYYO.",".OYYO.","YOOOOY",".Y..Y."],
  DOMECEK:["..RR..",".RRRR.","RRRRRR",".WWWW.",".WBWD.",".WWWD."],
  MOTYL:["PP..PP","PPBBPP",".PBBP.","PPBBPP","PP..PP"],
  RYBA:[".BBB..","BBBB.O","BWBBBO","BBBB.O",".BBB.."],
  SRDCE:["PP..PP","PPPPPP","PPPPPP",".PPPP.","..PP.."],
  STROM:[".GGGG.","GGGGGG","GGGGGG",".GGGG.","..DD..","..DD..",".DDDD."],
  AUTO:["..BBB.",".BWWB.","RRRRRR","RRRRRR",".D..D."],
  PTACEK:["..BB..",".BBBB.","BBWBB.","BBBBBO",".BBB..","..Y.Y."],
  HVEZDA:["..YY..","..YY..","YYYYYY",".YYYY.","YY..YY","Y....Y"],
  LODKA:["..B...","..BB..","..BBB.","..BBBB","DDDDDD",".DDDD."],
  RAKETA:["..RR..",".RWWR.",".RWWR.","RRRRRR","R.YY.R","..YY.."]
};
function gameMozaika(){
  var rows=MOSAIC_PATTERNS[currentVariation]||MOSAIC_PATTERNS.KVET;
  var cols=rows[0].length;
  var targets=[];
  rows.forEach(function(row){
    row.split("").forEach(function(ch){
      targets.push(ch==="."?null:MOSAIC_COLORS[ch]);
    });
  });
  var needed=[];
  targets.forEach(function(c){ if(c&&needed.indexOf(c)===-1) needed.push(c); });
  var paletteColors=needed.slice();
  CREATIVE_COLORS.forEach(function(c){
    if(paletteColors.indexOf(c.c)===-1) paletteColors.push(c.c);
  });
  /* Paleta 6 barev v jedné řadě (potřebné barvy vzoru první),
     aby paleta i nástroje byly vidět bez scrollu i na 320×720. */
  var limit=Math.max(6,needed.length);
  var palette=paletteColors.slice(0,limit).map(function(hex){
    return CREATIVE_COLORS.filter(function(c){ return c.c===hex; })[0]||
      {c:hex,cs:hex,sk:hex};
  });
  var color=palette[0].c;
  var mode=age==="2-4"?"free":"pattern";
  var fills=targets.map(function(){ return null; });
  var history=[];
  setTask(tf("mozaikaTask",{x:variationName("mozaika",currentVariation)}));
  setDots(0,1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var topRow=document.createElement("div"); topRow.className="mosaic-top";
  body.appendChild(topRow);
  var modeRow=toolRow(topRow);
  var patternBtn=addToolBtn(modeRow,t("mozaikaPattern"),function(){ setMode("pattern"); });
  var freeBtn=addToolBtn(modeRow,t("mozaikaFree"),function(){ setMode("free"); });
  var wrap=document.createElement("div"); wrap.className="mosaic-wrap";
  var grid=document.createElement("div"); grid.className="mosaic";
  grid.style.gridTemplateColumns="repeat("+cols+",1fr)";
  grid.dataset.filled="0";
  var preview=document.createElement("div"); preview.className="mosaic-preview";
  preview.setAttribute("role","img");
  var colorName=function(hex){
    var found=CREATIVE_COLORS.filter(function(c){return c.c===hex;})[0];
    if(found) return found[lang];
    var extra={"#E58BB1":["Růžová","Ružová"],"#BFE3F2":["Světle modrá","Svetlomodrá"]};
    return extra[hex]?extra[hex][lang==="sk"?1:0]:hex;
  };
  preview.setAttribute("aria-label",tf("mozaikaPatternDesc",{
    x:variationName("mozaika",currentVariation),
    n:targets.filter(Boolean).length,
    colors:needed.map(colorName).join(", ")}));
  preview.style.gridTemplateColumns="repeat("+cols+",1fr)";
  var previewLabel=document.createElement("div");
  previewLabel.className="mp-label"; previewLabel.textContent=t("mozaikaPreview");
  preview.appendChild(previewLabel);
  targets.forEach(function(c){
    var cell=document.createElement("span");
    cell.setAttribute("aria-hidden","true");
    cell.className="mp-cell";
    if(c) cell.style.background=c;
    preview.appendChild(cell);
  });
  topRow.appendChild(preview);
  wrap.appendChild(grid);
  body.appendChild(wrap);
  function filledCount(){
    return fills.filter(function(f){ return !!f; }).length;
  }
  function patternComplete(){
    return targets.every(function(c,i){ return !c||fills[i]===c; });
  }
  function render(){
    return withFocusRestore(function(){ renderInner(); });
  }
  function renderInner(){
    grid.dataset.filled=String(filledCount());
    grid.innerHTML="";
    targets.forEach(function(target,i){
      var b=document.createElement("button");
      b.type="button";
      b.className="mosaic-cell"+(target?"":" empty");
      b.disabled=!target;
      b.dataset.focusKey="mosaic:"+i;
      if(!target){ b.tabIndex=-1; b.setAttribute("aria-hidden","true"); }
      if(target) b.dataset.target=target;
      if(fills[i]){ b.style.background=fills[i]; b.dataset.filledColor=fills[i]; }
      b.setAttribute("aria-label",
        tf("mozaikaCellPos",{y:Math.floor(i/cols)+1,x:(i%cols)+1})+
        (target?", "+tf("mozaikaTarget",{x:colorName(target)})+", "+
          (fills[i]?tf("mozaikaFilled",{x:colorName(fills[i])})
                   :t("mozaikaEmpty"))
                :", "+t("mozaikaEmpty")));
      b.addEventListener("click",function(){
        if(!target) return;
        if(mode==="pattern"&&color!==target){
          feedback(t("mozaikaWrongColor"),false); return;
        }
        history.push(JSON.stringify(fills));
        if(history.length>30) history.shift();
        fills[i]=color;
        render();
        if(mode==="pattern"&&patternComplete()){
          feedback(t("mozaikaDone"),true);
          if(settings.autoRead) speak(t("mozaikaDone"));
        }else feedback("");
      });
      grid.appendChild(b);
    });
    preview.classList.toggle("hidden",mode!=="pattern");
    patternBtn.classList.toggle("on",mode==="pattern");
    freeBtn.classList.toggle("on",mode==="free");
    patternBtn.setAttribute("aria-pressed",mode==="pattern"?"true":"false");
    freeBtn.setAttribute("aria-pressed",mode==="free"?"true":"false");
  }
  function setMode(next){ mode=next; render(); feedback(""); }
  renderPalette(body,palette,color,function(c){ color=c; });
  var tools=toolRow(body); tools.classList.add("mosaic-tools");
  addToolBtn(tools,t("omalovankyUndo"),function(){
    var prev=history.pop();
    if(prev!==undefined){ fills=JSON.parse(prev); render(); }
  });
  addToolBtn(tools,t("newPaper"),function(){
    history.push(JSON.stringify(fills));
    fills=targets.map(function(){ return null; });
    render(); feedback("");
  });
  addToolBtn(tools,t("omalovankyDoneBtn"),function(){
    var saved=filledCount()>0 && saveCreation("mozaika",currentVariation,
      {cols:cols,fills:fills});
    setDots(1,1);
    finish(t("doneMozaika")+(saved?" "+t("creationSaved"):""));
  },"finish");
  render();
}
