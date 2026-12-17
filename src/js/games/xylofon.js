/* Samovy minihry 0.13.0 — hra Samův xylofon (modul, skládá scripts/build.js). */
/* ---------- Samův xylofon: volné hraní a písničky podle barev ---------- */
var XYLO_NOTES=[
  {n:"do",f:261.63,c:"#D96A4E"},{n:"re",f:293.66,c:"#E8873A"},
  {n:"mi",f:329.63,c:"#E9A820"},{n:"fa",f:349.23,c:"#7FB069"},
  {n:"sol",f:392.00,c:"#1F7A68"},{n:"la",f:440.00,c:"#3E7FB8"},
  {n:"si",f:493.88,c:"#7A6FC2"},{n:"do",f:523.25,c:"#C23B4E"}
];
var XYLO_SONGS={
  STUPNICE:null, /* stupnice nahoru a dolů podle počtu kamenů */
  JARO:[0,2,4,2,4,4,2,0],
  DEST:[4,3,2,3,4,2,1,0],
  SLUNCE:[0,0,2,4,4,2,0],
  VECER:[4,2,1,2,0,1,2,0],
  RANO:[2,4,4,2,0,2,4,4],
  LOUKA:[4,4,2,0,2,2,4,0],
  VODA:[0,1,2,1,0,1,2,4],
  HVEZDICKA:[4,2,4,0,2,4,4,2],
  LES:[0,0,4,4,2,2,0],
  MORE:[4,2,0,2,4,4,2,0]
};
function xyloSequence(varId,stoneCount){
  if(varId==="STUPNICE"){
    var up=[]; for(var i=0;i<stoneCount;i++) up.push(i);
    return up.concat(up.slice(0,-1).reverse());
  }
  return (XYLO_SONGS[varId]||[]).slice();
}
function gameXylofon(){
  var stoneCount=(age==="2-4"||settings.fewerObjects)?5:8;
  var seq=currentVariation==="VOLNE"?[]:xyloSequence(currentVariation,stoneCount);
  var step=0, guided=seq.length>0;
  setTask(guided
    ? tf("xylofonSongTask",{x:variationName("xylofon",currentVariation)})
    : t("xylofonTask"));
  setDots(0,guided?seq.length:1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  soundOffNote(body);
  var grid=document.createElement("div"); grid.className="xylo-grid";
  var stones=[];
  function refreshGuide(){
    stones.forEach(function(b,i){
      b.classList.toggle("next",guided&&step<seq.length&&seq[step]===i);
    });
    setDots(guided?step:0,guided?seq.length:1);
  }
  XYLO_NOTES.slice(0,stoneCount).forEach(function(note,i){
    var b=document.createElement("button");
    b.type="button"; b.className="xylo-stone";
    b.style.background=note.c;
    b.dataset.note=String(i); b.dataset.freq=String(note.f);
    b.innerHTML='<span class="xylo-name">'+note.n+"</span>";
    b.setAttribute("aria-label",t("xylofonStone")+note.n);
    b.addEventListener("click",function(){
      if(lock) return;
      playTimbre("xylofon",note.f,0);
      b.classList.add("hit");
      setTimeout(function(){ b.classList.remove("hit"); },320);
      if(!guided){ feedback(pick(t("praise")),true); return; }
      if(step<seq.length&&seq[step]===i){
        step++; refreshGuide();
        if(step>=seq.length) feedback(t("xylofonSongDone"),true);
        else feedback(pick(t("praise")),true);
      }else if(step<seq.length){
        feedback(t("xylofonGuide"),false);
      }
    });
    stones.push(b); grid.appendChild(b);
  });
  body.appendChild(grid);
  var tools=toolRow(body);
  if(guided){
    addToolBtn(tools,t("xylofonPlaySong"),function(){
      var token=++soundToken;
      seq.forEach(function(noteIdx,i){
        setTimeout(function(){
          if(token!==soundToken) return;
          playTimbre("xylofon",XYLO_NOTES[noteIdx].f,0);
          stones[noteIdx].classList.add("hit");
          setTimeout(function(){ stones[noteIdx].classList.remove("hit"); },320);
        },i*430);
      });
    });
    addToolBtn(tools,t("xylofonAgain"),function(){
      step=0; refreshGuide(); feedback("");
    });
  }
  addToolBtn(tools,t("omalovankyDoneBtn"),function(){
    stopSounds(); finish(t("doneXylofon"));
  },"finish");
  refreshGuide();
}
