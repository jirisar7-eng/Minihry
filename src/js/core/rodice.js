/* Samovy minihry 0.13.0 — rodičovská část: přepínače a pokrok (modul, skládá scripts/build.js). */
function renderParent(){
  return withFocusRestore(function(){ renderParentInner(); });
}
function renderParentInner(){
  parentDirty=false;
  renderSettings();
  renderParentGuide();
  var unlocked = typeof parentUnlocked==="function" && parentUnlocked();
  if(unlocked){
    renderParentProfiles();
    renderControl();
    renderCreations();
    renderParentOverview();
    if(typeof renderParentBoard==="function") renderParentBoard();
    if(typeof renderParentId==="function") renderParentId();
    paintPlayTime();
  } else {
    /* Bez PINu se citlivá data ani nevykreslí (jména, pokrok,
       výtvory, čas, souhlasy); zůstanou jen běžná témata. */
    ["parent-profiles","parent-gallery","parent-overview",
     "parent-progress","parent-games","p-play-profiles",
     "id-profiles","id-sessions"].forEach(function(id){
       var el=$(id); if(el) el.innerHTML="";
     });
    ["p-progress-profile","p-play-today","p-board-profile",
     "sync-family-id","sync-device-id","pairing-code"]
      .forEach(function(id){
        var el=$(id); if(el) el.textContent="";
      });
  }
  document.querySelectorAll("#parent-age-seg button").forEach(function(b){
    b.classList.toggle("on", b.dataset.age===age);
    b.setAttribute("aria-pressed", b.dataset.age===age?"true":"false");
  });
  var gl=$("parent-games"); gl.innerHTML="";
  if(unlocked) GAMES.forEach(function(game){
    var row=document.createElement("div"); row.className="toggle-row";
    var name=document.createElement("span"); name.textContent=game.name[lang];
    var btn=document.createElement("button");
    btn.type="button"; btn.dataset.gameToggle=game.id;
    btn.dataset.focusKey="game:"+game.id;
    btn.setAttribute("aria-label",
      (enabledGames[game.id]?t("gameOn"):t("gameOff"))+": "+game.name[lang]);
    btn.className="toggle"+(enabledGames[game.id]?" on":"");
    btn.textContent=enabledGames[game.id]?t("gameOn"):t("gameOff");
    btn.setAttribute("aria-pressed", enabledGames[game.id]?"true":"false");
    btn.addEventListener("click",function(){
      if(!requireParent()) return;
      if(enabledGames[game.id]){
        var onCount=GAMES.filter(function(g){return enabledGames[g.id];}).length;
        if(onCount<=1){ parentNote(t("pLastGame")); return; }
      }
      enabledGames[game.id]=!enabledGames[game.id];
      storeSet("samovy-minihry-hry",enabledGames);
      parentNote("");
      renderParent(); renderHome();
    });
    row.appendChild(name); row.appendChild(btn); gl.appendChild(row);
  });
  if(unlocked) $("p-progress-profile").textContent=
    tf("pProgressProfile",{name:profileDisplayName(activeProfile())});
  var pl=$("parent-progress"); pl.innerHTML="";
  if(unlocked) GAMES.forEach(function(game){
    var row=document.createElement("div"); row.className="progress-row";
    var name=document.createElement("span"); name.textContent=game.name[lang];
    var count=document.createElement("span"); count.className="progress-count";
    var tried=Object.keys(progressByVar[game.id]||{})
      .filter(function(k){ return progressByVar[game.id][k]>0; }).length;
    count.textContent=(progress[game.id]||0)+" "+t("pProgressUnit")+
      " · "+tf("pProgressVariations",{n:tried,total:game.variations.length});
    row.appendChild(name); row.appendChild(count); pl.appendChild(row);
  });
  if(typeof applyParentPages==="function") applyParentPages();
}
