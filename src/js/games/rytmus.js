/* Samovy minihry 0.13.0 — hra Zopakuj rytmus (modul, skládá scripts/build.js). */
/* ---------- Zopakuj rytmus: pořadí podle teček, bez časového tlaku ---------- */
var RHYTHM_PADS={
  "BUBEN-ZVONEK":[
    {kind:"buben",emoji:"🥁",color:"#D96A4E",name:{cs:"Buben",sk:"Bubon"}},
    {kind:"zvon",emoji:"🔔",color:"#E9A820",name:{cs:"Zvonek",sk:"Zvonček"}}],
  "DVA-TONY":[
    {kind:"xylofon",emoji:"🟠",color:"#E8873A",freq:261.63,name:{cs:"Hluboký tón",sk:"Hlboký tón"}},
    {kind:"xylofon",emoji:"🔵",color:"#3E7FB8",freq:523.25,name:{cs:"Vysoký tón",sk:"Vysoký tón"}}],
  "TLESK-BUBEN":[
    {kind:"tlesk",emoji:"👏",color:"#7A6FC2",name:{cs:"Tlesknutí",sk:"Tlesknutie"}},
    {kind:"buben",emoji:"🥁",color:"#D96A4E",name:{cs:"Buben",sk:"Bubon"}}],
  "KAPKY":[
    {kind:"kapka",emoji:"💧",color:"#3E7FB8",freq:760,name:{cs:"Kapka",sk:"Kvapka"}},
    {kind:"kapka",emoji:"🫧",color:"#1F7A68",freq:1180,name:{cs:"Bublinka",sk:"Bublinka"}}],
  "KLAVIR":[
    {kind:"klavir",emoji:"🎹",color:"#3E7FB8",freq:261.63,name:{cs:"Hluboká klávesa",sk:"Hlboká klávesa"}},
    {kind:"klavir",emoji:"🎹",color:"#E9A820",freq:523.25,name:{cs:"Vysoká klávesa",sk:"Vysoká klávesa"}}],
  "ZVONEK-TLESK":[
    {kind:"zvon",emoji:"🔔",color:"#E9A820",name:{cs:"Zvonek",sk:"Zvonček"}},
    {kind:"tlesk",emoji:"👏",color:"#7A6FC2",name:{cs:"Tlesknutí",sk:"Tlesknutie"}}],
  "BUBEN-KAPKA":[
    {kind:"buben",emoji:"🥁",color:"#D96A4E",name:{cs:"Buben",sk:"Bubon"}},
    {kind:"kapka",emoji:"💧",color:"#3E7FB8",freq:880,name:{cs:"Kapka",sk:"Kvapka"}}],
  "KLAVIR-ZVONEK":[
    {kind:"klavir",emoji:"🎹",color:"#3E7FB8",freq:261.63,name:{cs:"Klavír",sk:"Klavír"}},
    {kind:"zvon",emoji:"🔔",color:"#E9A820",name:{cs:"Zvonek",sk:"Zvonček"}}],
  "TLESK-KAPKA":[
    {kind:"tlesk",emoji:"👏",color:"#7A6FC2",name:{cs:"Tlesknutí",sk:"Tlesknutie"}},
    {kind:"kapka",emoji:"🫧",color:"#1F7A68",freq:1180,name:{cs:"Bublinka",sk:"Bublinka"}}],
  "DVA-TONY-VYS":[
    {kind:"xylofon",emoji:"🟡",color:"#E9A820",freq:329.63,name:{cs:"Nižší tón",sk:"Nižší tón"}},
    {kind:"xylofon",emoji:"🟣",color:"#7A6FC2",freq:440.00,name:{cs:"Vyšší tón",sk:"Vyšší tón"}}],
  /* Nové dvojice 0.16.9: bicí nástroje, zvuky už syntetizované. */
  "DRIVKA-TAMBURINA":[
    {kind:"drivka",emoji:"🥢",color:"#B7791F",name:{cs:"Dřívka",sk:"Drievka"}},
    {kind:"tamburina",emoji:"⭕",color:"#C2517D",name:{cs:"Tamburína",sk:"Tamburína"}}],
  "MARACAS-DJEMBE":[
    {kind:"maracas",emoji:"🪇",color:"#1F7A68",name:{cs:"Maracas",sk:"Maracas"}},
    {kind:"djembe",emoji:"🪘",color:"#D96A4E",name:{cs:"Bubínek djembe",sk:"Bubienok djembe"}}]
};
function rhythmLength(){
  var n=age==="2-4"?2:(age==="6-9"?4:3);
  if(settings.fewerObjects) n--;
  n+=diffLevel();
  return Math.max(2,Math.min(5,n));
}
function makeRhythmPattern(len){
  var pattern=[];
  for(var i=0;i<len;i++) pattern.push(Math.random()<0.5?0:1);
  if(len>2&&pattern.every(function(x){return x===pattern[0];}))
    pattern[len-1]=1-pattern[0];
  return pattern;
}
function gameRytmus(){
  var pads=RHYTHM_PADS[currentVariation]||RHYTHM_PADS["BUBEN-ZVONEK"];
  var round=0,total=4;
  function playPad(i,delay){
    var pad=pads[i];
    if(pad.kind==="zvon") playTimbre("zvon",880,delay||0);
    else if(pad.kind==="buben") playTimbre("buben",0,delay||0);
    else playTimbre(pad.kind,pad.freq||440,delay||0);
  }
  function next(){
    if(round>=total){ stopSounds(); finish(t("doneRytmus")); return; }
    setTask(t("rytmusTask"));
    setDots(round,total); feedback("");
    var pattern=makeRhythmPattern(rhythmLength());
    var pos=0, wrongHere=false;
    var body=$("game-body"); body.innerHTML="";
    soundOffNote(body);
    var dots=document.createElement("div"); dots.className="rhythm-dots";
    dots.setAttribute("role","img");
    dots.setAttribute("aria-label",t("rytmusDots")+": "+
      pattern.map(function(p){return pads[p].name[lang];}).join(", "));
    var dotEls=pattern.map(function(p){
      var d=document.createElement("span");
      d.className="rhythm-dot"; d.dataset.pad=String(p);
      d.style.borderColor=pads[p].color;
      d.textContent=pads[p].emoji;
      d.setAttribute("aria-hidden","true");
      dots.appendChild(d);
      return d;
    });
    body.appendChild(dots);
    var status=document.createElement("div");
    status.className="rhythm-status"; status.textContent=t("rytmusListen");
    status.setAttribute("role","status");
    status.setAttribute("aria-live","polite");
    body.appendChild(status);
    var padWrap=document.createElement("div"); padWrap.className="rhythm-pads";
    var padEls=pads.map(function(pad,i){
      var b=document.createElement("button");
      b.type="button"; b.className="rhythm-pad";
      b.dataset.pad=String(i);
      b.style.borderColor=pad.color;
      b.innerHTML='<span class="rhythm-emoji">'+pad.emoji+"</span>"+
        '<span class="choice-label">'+pad.name[lang]+"</span>";
      b.setAttribute("aria-label",pad.name[lang]);
      b.addEventListener("click",function(){
        if(lock) return;
        playPad(i,0);
        b.classList.add("hit");
        setTimeout(function(){ b.classList.remove("hit"); },300);
        if(pattern[pos]===i){
          dotEls[pos].classList.add("filled");
          dotEls[pos].style.background=pads[i].color;
          pos++; wrongHere=false;
          if(pos>=pattern.length){
            lock=true; recordResult(true); praise();
            setTimeout(function(){ lock=false; round++; next(); },roundDelay(850,$("feedback").textContent));
          }else{
            status.textContent=t("rytmusYourTurn");
          }
        }else{
          if(!wrongHere){ wrongHere=true; recordResult(false); }
          feedback(t("rytmusTryOther"),false);
        }
      });
      padWrap.appendChild(b);
      return b;
    });
    body.appendChild(padWrap);
    var tools=toolRow(body);
    addToolBtn(tools,t("rytmusPlay"),function(){
      var token=++soundToken;
      status.textContent=t("rytmusListen");
      pattern.forEach(function(p,i){
        setTimeout(function(){
          if(token!==soundToken) return;
          playPad(p,0);
          padEls[p].classList.add("hit");
          dotEls[i].classList.add("playing");
          setTimeout(function(){
            padEls[p].classList.remove("hit");
            dotEls[i].classList.remove("playing");
          },340);
          if(i===pattern.length-1)
            setTimeout(function(){
              if(token===soundToken) status.textContent=t("rytmusYourTurn");
            },420);
        },i*520);
      });
    },"finish");
  }
  next();
}
