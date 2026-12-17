/* Samovy minihry 0.13.0 — hra Tvarový kouzelník (modul, skládá scripts/build.js). */
/* ================= 0.11: tvarový kouzelník, slovesa, opaky, porovnávání =================
   Čtyři nové kategorie, každá 10 variací CZ+SK. Jednoznačná zadání,
   max. 3 odpovědi, bez časového tlaku a bez trestů. Emoce,
   bezpečnostní situace a provoz se záměrně nedělají. */

/* ---------- Tvarový kouzelník: obrázek složený z tvarů ---------- */
/* Dílek: [tvar, barva, x, y, velikost, otočení] v ploše 100×75.
   Dítě ťuká na dílky dole; dílek zapadne do obrysu stejného tvaru
   a barvy. Druhé kolo má stejný obrázek v jiných barvách. */
var SHAPE_NAMES={
  circle:{cs:"Kolečko",sk:"Koliesko"},square:{cs:"Čtverec",sk:"Štvorec"},
  triangle:{cs:"Trojúhelník",sk:"Trojuholník"},rect:{cs:"Obdélník",sk:"Obdĺžnik"},
  oval:{cs:"Ovál",sk:"Ovál"},star:{cs:"Hvězdička",sk:"Hviezdička"},
  heart:{cs:"Srdíčko",sk:"Srdiečko"},diamond:{cs:"Kosočtverec",sk:"Kosoštvorec"}
};
var SHAPE_COLORS={
  red:{c:"#D96A4E",cs:"červené",sk:"červené"},
  orange:{c:"#F2994A",cs:"oranžové",sk:"oranžové"},
  yellow:{c:"#E9A820",cs:"žluté",sk:"žlté"},
  green:{c:"#1F7A68",cs:"zelené",sk:"zelené"},
  lightgreen:{c:"#9BD17B",cs:"světle zelené",sk:"svetlozelené"},
  sky:{c:"#7FC8E8",cs:"světle modré",sk:"svetlomodré"},
  blue:{c:"#3E7FB8",cs:"modré",sk:"modré"},
  lilac:{c:"#7A6FC2",cs:"fialové",sk:"fialové"},
  pink:{c:"#E58BB1",cs:"růžové",sk:"ružové"},
  brown:{c:"#8A5A33",cs:"hnědé",sk:"hnedé"},
  black:{c:"#3A3A3A",cs:"černé",sk:"čierne"},
  white:{c:"#FFFFFF",cs:"bílé",sk:"biele"}
};
var SHAPE_PICTURES={
  DOMECEK:[["triangle","red",50,26,36,0],["square","yellow",50,52,30,0],
    ["rect","brown",50,58,12,90],["circle","orange",85,13,13,0],
    ["square","sky",37,48,11,0],["rect","brown",68,21,10,90]],
  STROM:[["rect","brown",50,62,12,90],["circle","green",50,33,34,0],
    ["circle","lightgreen",33,44,22,0],["circle","green",67,44,22,0],
    ["circle","red",42,33,8,0],["circle","red",60,42,8,0]],
  AUTICKO:[["rect","red",50,52,44,0],["rect","sky",48,37,30,0],
    ["circle","black",32,64,14,0],["circle","black",68,64,14,0],
    ["circle","yellow",87,13,12,0],["square","white",48,37,12,0]],
  LODKA:[["triangle","white",57,30,30,0],["rect","brown",44,38,8,90],
    ["rect","orange",48,62,46,0],["triangle","orange",76,62,16,90],
    ["circle","yellow",13,13,12,0],["oval","sky",82,15,20,0]],
  KVETINA:[["oval","pink",50,16,16,90],["oval","pink",31,30,16,-40],
    ["oval","pink",69,30,16,40],["oval","pink",38,47,16,-75],
    ["oval","pink",62,47,16,75],["circle","yellow",50,33,16,0],
    ["rect","green",50,63,8,90],["oval","lightgreen",63,61,16,-30]],
  SLUNCE:[["circle","yellow",50,38,34,0],["triangle","orange",50,10,16,0],
    ["triangle","orange",21,38,16,-90],["triangle","orange",79,38,16,90],
    ["triangle","orange",50,66,16,180],["oval","sky",17,65,20,0],
    ["oval","sky",83,65,20,0]],
  RYBICKA:[["oval","sky",43,40,46,0],["triangle","blue",79,40,24,90],
    ["circle","white",29,34,9,0],["triangle","orange",47,53,16,180],
    ["circle","sky",15,17,10,0],["circle","sky",26,9,7,0]],
  MOTYL:[["oval","pink",31,27,27,-30],["oval","pink",69,27,27,30],
    ["oval","lilac",33,52,23,30],["oval","lilac",67,52,23,-30],
    ["rect","brown",50,42,10,90],["circle","brown",50,19,12,0]],
  VLACEK:[["rect","blue",42,50,40,0],["square","red",67,39,22,0],
    ["rect","black",25,33,10,90],["circle","black",28,66,13,0],
    ["circle","black",48,66,13,0],["circle","black",68,66,13,0],
    ["triangle","yellow",67,22,21,0]],
  RAKETA:[["oval","white",50,39,31,90],["triangle","red",50,11,18,0],
    ["triangle","orange",31,58,18,-30],["triangle","orange",69,58,18,30],
    ["circle","sky",50,36,13,0],["star","yellow",15,17,14,0],
    ["star","yellow",85,24,12,0]],
  SNEHULAK:[["circle","white",50,58,36,0],["circle","white",50,32,26,0],
    ["circle","black",44,29,5,0],["circle","black",56,29,5,0],
    ["triangle","orange",50,35,9,90],["rect","red",50,45,22,0],
    ["star","sky",15,15,12,0]],
  JABLKO:[["circle","red",50,46,40,0],["oval","brown",50,22,8,90],
    ["oval","green",63,18,18,-30],["circle","white",38,38,10,0],
    ["circle","yellow",86,14,12,0],["rect","green",50,70,60,0]]
};
function shapeSvg(shape,color,x,y,size,rot,filled){
  var fill=filled?SHAPE_COLORS[color].c:"#FFFFFF";
  var stroke=filled?"rgba(24,51,46,.25)":"#9DB8AF";
  var dash=filled?"":' stroke-dasharray="3 2"';
  var s=size/2, inner="";
  if(shape==="circle") inner='<circle r="'+s+'"/>';
  else if(shape==="square") inner='<rect x="'+(-s)+'" y="'+(-s)+
    '" width="'+size+'" height="'+size+'" rx="2"/>';
  else if(shape==="rect") inner='<rect x="'+(-size*0.75)+'" y="'+(-s*0.75)+
    '" width="'+(size*1.5)+'" height="'+(size*0.75)+'" rx="2"/>';
  else if(shape==="oval") inner='<ellipse rx="'+(size*0.75)+'" ry="'+(size*0.45)+'"/>';
  else if(shape==="triangle") inner='<polygon points="0,'+(-s)+' '+s+','+s+
    ' '+(-s)+','+s+'"/>';
  else if(shape==="diamond") inner='<polygon points="0,'+(-s)+' '+(s*0.7)+
    ',0 0,'+s+' '+(-s*0.7)+',0"/>';
  else if(shape==="star"){
    var pts=[];
    for(var i=0;i<10;i++){
      var r=i%2?s*0.45:s, a=-Math.PI/2+i*Math.PI/5;
      pts.push((r*Math.cos(a)).toFixed(1)+","+(r*Math.sin(a)).toFixed(1));
    }
    inner='<polygon points="'+pts.join(" ")+'"/>';
  }else if(shape==="heart"){
    inner='<path d="M0 '+(s*0.75)+' C '+(-s*1.1)+' '+(-s*0.1)+' '+
      (-s*0.55)+' '+(-s*0.95)+' 0 '+(-s*0.35)+' C '+(s*0.55)+' '+
      (-s*0.95)+' '+(s*1.1)+' '+(-s*0.1)+' 0 '+(s*0.75)+' Z"/>';
  }
  return '<g transform="translate('+x+" "+y+") rotate("+(rot||0)+
    ')" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.2"'+dash+
    " stroke-linejoin=\"round\">"+inner+"</g>";
}
var SHAPE_COLOR_SHIFT={red:"lilac",orange:"pink",yellow:"orange",
  green:"blue",lightgreen:"yellow",sky:"lightgreen",blue:"green",
  lilac:"red",pink:"sky"};
function makeShapeRound(varId,roundIndex){
  var base=SHAPE_PICTURES[varId]||SHAPE_PICTURES.DOMECEK;
  var parts=base.map(function(p){
    var color=p[1];
    if(roundIndex>0&&SHAPE_COLOR_SHIFT[color]) color=SHAPE_COLOR_SHIFT[color];
    return {shape:p[0],color:color,x:p[2],y:p[3],size:p[4],rot:p[5]};
  });
  return {parts:parts};
}
function gameTvarovy(){
  var round=0,total=2;
  function next(){
    if(round>=total){ finish(t("doneTvarovy")); return; }
    setDots(round,total); feedback("");
    var r=makeShapeRound(currentVariation,round);
    var placed=r.parts.map(function(){ return false; });
    setTask(tf("tvarovyTask",
      {x:variationName("tvarovy",currentVariation)}));
    var body=$("game-body"); body.innerHTML="";
    var stage=document.createElement("div"); stage.className="shape-stage";
    body.appendChild(stage);
    var tray=document.createElement("div"); tray.className="shape-tray";
    body.appendChild(tray);
    function renderStage(){
      var svg='<svg viewBox="0 0 100 75" role="img" aria-label="'+
        variationName("tvarovy",currentVariation)+'">';
      r.parts.forEach(function(p,i){
        svg+=shapeSvg(p.shape,p.color,p.x,p.y,p.size,p.rot,placed[i]);
      });
      stage.innerHTML=svg+"</svg>";
    }
    renderStage();
    shuffle(r.parts.map(function(p,i){ return i; })).forEach(function(idx){
      var p=r.parts[idx];
      var b=document.createElement("button");
      b.type="button"; b.className="shape-piece";
      b.dataset.shape=p.shape; b.dataset.color=p.color;
      b.innerHTML='<svg viewBox="-16 -16 32 32" aria-hidden="true">'+
        shapeSvg(p.shape,p.color,0,0,24,0,true)+"</svg>";
      b.setAttribute("aria-label",tf("tvarovyPiece",
        {x:SHAPE_COLORS[p.color][lang]+" "+SHAPE_NAMES[p.shape][lang]}));
      b.addEventListener("click",function(){
        if(lock||b.disabled) return;
        var slot=-1;
        for(var i=0;i<r.parts.length;i++){
          if(!placed[i]&&r.parts[i].shape===p.shape&&
             r.parts[i].color===p.color){ slot=i; break; }
        }
        if(slot===-1){
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
          return;
        }
        placed[slot]=true; b.disabled=true; focusAfterDisable(b); b.classList.add("used");
        recordResult(true); renderStage(); feedback("");
        if(placed.every(function(v){ return v; })){
          lock=true; praise();
          var why=showWhy(body,tf("tvarovyWhy",
            {x:variationName("tvarovy",currentVariation),
             emoji:(VARIATIONS.tvarovy.filter(function(v){
               return v.id===currentVariation; })[0]||{}).emoji||""}));
          if(settings.autoRead) speak(why.textContent);
          var tools=toolRow(body);
          var nextBtn=addToolBtn(tools,t("worldNext"),function(){
            lock=false; round++; next();
          },"finish");
          nextBtn.classList.add("world-next");
          if(nextBtn.focus) nextBtn.focus();
        }
      });
      tray.appendChild(b);
    });
  }
  next();
}
