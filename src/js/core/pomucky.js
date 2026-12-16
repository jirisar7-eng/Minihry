/* Samovy minihry 0.13.0 — obecné pomocné funkce a navigace obrazovek (modul, skládá scripts/build.js). */
/* ================= Pomocné ================= */
function $(id){ return document.getElementById(id); }
function shuffle(a){ a=a.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i];a[i]=a[j];a[j]=t; } return a; }
function pick(a){ return a[Math.floor(Math.random()*a.length)]; }
function sample(a,n){ return shuffle(a).slice(0,n); }
function optionCount(){
  if(settings.fewerObjects || diffLevel()<0) return 2;
  if(diffLevel()>0) return 3;
  return age==="2-4" ? 2 : 3;
}

function show(screen){
  ["home","game","done","pin","parent"].forEach(function(s){
    $("screen-"+s).classList.toggle("hidden", s!==screen);
  });
  document.body.dataset.screen=screen;
  /* Odchod z rodičů Domů/do hry rodičovskou relaci zamkne:
     další vstup i skrytá tlačítka znovu vyžadují PIN. */
  if(screen==="home"||screen==="game"||screen==="done")
    clearParentAuth();
  window.scrollTo(0,0);
}
function screenVisible(screen){
  var el=$("screen-"+screen);
  return !!el && !el.classList.contains("hidden");
}
function setTask(text){
  currentTaskText=text;
  $("task-text").textContent = text;
  $("hint-box").classList.add("hidden");
  /* Automatické čtení jen když ho rodič zapnul a zadání se změnilo,
     ať hlas nezahlcuje opakováním téhož v každém kole. */
  if(settings.autoRead && text && text!==lastAutoSpoken){
    lastAutoSpoken=text;
    speak(text);
  }
}
function setDots(done,total){
  var d=$("dots"); d.innerHTML="";
  for(var i=0;i<total;i++){
    var s=document.createElement("span");
    s.className="dot"+(i<done?" done":"");
    d.appendChild(s);
  }
}
