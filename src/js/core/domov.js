/* Samovy minihry 0.13.0 — Domů: karty her a ovládání (modul, skládá scripts/build.js). */
/* ================= Domů ================= */
function renderHome(){
  return withFocusRestore(function(){ renderHomeInner(); });
}
function renderHomeInner(){
  renderProfileSelector();
  if(typeof renderBoard==="function") renderBoard();
  /* Vypnutá věková kategorie: přepnout na první povolenou, aby
     Domů neukazovalo hry, které nejdou spustit (0.16.2). */
  if(!controlAllowsAge(age)){
    var allowedAge=AGE_IDS.filter(function(a){
      return controlAllowsAge(a);
    })[0];
    if(allowedAge) age=allowedAge;
  }
  document.querySelectorAll(".age-btn").forEach(function(b){
    b.classList.toggle("on", b.dataset.age===age);
    b.setAttribute("aria-pressed", b.dataset.age===age ? "true" : "false");
    /* Věková kategorie vypnutá v Controlu nejde vybrat (0.16.2);
       start hry ji vynucoval už dřív, teď to je vidět i na Domů. */
    b.disabled=!controlAllowsAge(b.dataset.age);
    b.querySelector(".age-main").textContent = t("ageMain")[b.dataset.age];
    b.querySelector("small").textContent = t("ageSub")[b.dataset.age];
  });
  $("hero-sam").src = SAM_BY_AGE[age];
  $("hero-sam").alt = t("heroAlt");
  var g=$("games"); g.innerHTML="";
  var frag=document.createDocumentFragment();
  var ageRange={"2-4":[2,4],"4-6":[4,6],"6-9":[6,9]}[age];
  var lastGroup=null, cardIndex=0;
  function gameCard(game,section){
    var b=document.createElement("button");
    b.type="button"; b.className="game-card";
    /* Název začíná viditelným názvem hry (hlasové ovládání). */
    b.setAttribute("aria-label",game.name[lang]+": "+t("playGame")+
      game.name[lang]+(isFavorite(game.id)?", "+t("favoriteOn"):""));
    b.dataset.catalog=gameCatalogId(game.id);
    b.dataset.gameId=game.id;
    b.dataset.focusKey="gamecard:"+section+":"+game.id;
    var eager=cardIndex<6; cardIndex++;
    b.innerHTML =
      '<img '+(eager?'loading="eager"':'loading="lazy"')+
      ' decoding="async" src="'+game.img+'" alt="" style="object-position:'+game.pos+'">' +
      '<span class="gc-body"><span class="gc-name">'+game.name[lang]+'</span>' +
      '<span class="gc-desc" style="display:block">'+game.desc[lang]+'</span>' +
      '<span class="chip '+game.chip+'">'+game.age[lang]+'</span></span>';
    return b;
  }
  function homeSection(titleKey,ids,section){
    var games=ids.map(catalogGame).filter(function(game){
      return game && enabledGames[game.id] && controlAllowsGame(game.id) &&
        controlAllowsAge(age);
    });
    if(!games.length) return;
    var h=document.createElement("h2");
    h.className="game-group-title"; h.textContent=t(titleKey);
    frag.appendChild(h);
    games.forEach(function(game){ frag.appendChild(gameCard(game,section)); });
  }
  homeSection("homeFavorites",favoriteGames,"fav");
  homeSection("homeRecent",recentGames.filter(function(id){
    return favoriteGames.indexOf(id)<0;
  }),"recent");
  GAMES.filter(function(game){ return enabledGames[game.id] &&
      controlAllowsGame(game.id) && controlAllowsAge(age); })
    .sort(function(a,b){
      function fits(g){ return (g.minAge<=ageRange[1]&&g.maxAge>=ageRange[0])?0:1; }
      return fits(a)-fits(b) || a.minAge-b.minAge;
    }).forEach(function(game){
    var group=(game.minAge<=ageRange[1]&&game.maxAge>=ageRange[0])?"age":"more";
    if(group!==lastGroup){
      lastGroup=group;
      var h=document.createElement("h2");
      h.className="game-group-title";
      h.textContent=t(group==="age"?"homeForAge":"homeMore");
      frag.appendChild(h);
    }
    frag.appendChild(gameCard(game,"all"));
  });
  if(!frag.children.length){
    var empty=document.createElement("p");
    empty.className="muted"; empty.setAttribute("role","status");
    empty.textContent=t("homeNoGames");
    frag.appendChild(empty);
  }
  g.appendChild(frag);
}
/* Delegace: jeden posluchač pro všechny karty Domů. */
$("games").addEventListener("click",function(ev){
  var card=ev.target.closest ? ev.target.closest(".game-card") : null;
  if(card && card.dataset.gameId) startGame(card.dataset.gameId);
});
document.querySelectorAll(".age-btn").forEach(function(b){
  b.addEventListener("click",function(){
    age=b.dataset.age;
    try{ localStorage.setItem("samovy-minihry-vek",age); }catch(e){}
    /* Věk patří aktivnímu profilu (0.16.4); vypnutý věk
       v Controlu tlačítko vůbec nepovolí vybrat. */
    var p=activeProfile();
    if(p && p.age!==age){ p.age=age; saveProfiles(); }
    renderHome();
  });
});
$("parent-btn").addEventListener("click",openParentArea);
$("pin-back").addEventListener("click",function(){
  pendingProfileSwitchId=null;
  clearParentAuth();
  if(pinLockTimer){ clearInterval(pinLockTimer); pinLockTimer=null; }
  pinBuffer="";
  if(pendingParentPage!==null){ pendingParentPage=null;
    show("parent"); renderParent(); }
  else show("home");
});
$("parent-back").addEventListener("click",function(){ clearParentAuth(); show("home"); renderHome(); });
/* Zapomenutý PIN (0.19.8, kontrakt Účtu rodiče): nejdřív
   obnova přes účet čerstvým heslem (data zůstanou), bez
   účtu jen smazání dat zařízení s dvojím potvrzením. */
var pinWipeConfirmed=false;
function pinWipeResetStep(){
  pinWipeConfirmed=false;
  $("pin-reset-text").textContent=t("pinResetText");
  $("pin-reset-yes").textContent=t("pinResetYes");
}
$("pin-forgot").addEventListener("click",function(){
  pinWipeResetStep();
  $("pin-reset-box").classList.add("hidden");
  $("pin-recover-msg").textContent="";
  openConfirm("pin-recover-box");
});
$("pin-recover-btn").addEventListener("click",function(){
  var email=$("pin-recover-email").value.trim();
  var password=$("pin-recover-password").value;
  if(!email){ $("pin-recover-msg").textContent=
    t("pIdEmailNeeded"); return; }
  if(!password){ $("pin-recover-msg").textContent=
    t("pIdPasswordNeeded"); return; }
  $("pin-recover-msg").textContent=t("pIdBusy");
  idLoginFresh(email,password).then(function(){
    $("pin-recover-password").value="";
    return idMe().catch(function(){ return null; });
  }).then(function(){
    pinFails=0; pinLockedUntil=0; clearPinLock();
    openPin("recover");
  }).catch(function(e){
    $("pin-recover-msg").textContent=idNoteForError(e);
  });
});
$("pin-wipe-btn").addEventListener("click",function(){
  pinWipeResetStep();
  $("pin-recover-box").classList.add("hidden");
  openConfirm("pin-reset-box");
});
$("pin-reset-no").addEventListener("click",function(){
  pinWipeResetStep();
  closeConfirm("pin-reset-box");
});
$("pin-reset-yes").addEventListener("click",function(){
  if(!pinWipeConfirmed){
    pinWipeConfirmed=true;
    $("pin-reset-text").textContent=t("pinResetFinalText");
    $("pin-reset-yes").textContent=t("pinResetFinalYes");
    return;
  }
  pinWipeResetStep();
  storeRemove("samovy-minihry-pin");
  storeRemove("samovy-minihry-pin-lock");
  storeRemove("samovy-minihry-hry");
  storeRemove("samovy-minihry-pokrok");
  storeRemove("samovy-minihry-pokrok-variace");
  storeRemove("samovy-minihry-posledni-variace");
  storeRemove("samovy-minihry-kola");
  storeRemove("samovy-minihry-vytvory");
  storeRemove("samovy-minihry-vytvory-profily");
  storeRemove("samovy-minihry-oblibene");
  storeRemove("samovy-minihry-nedavne");
  storeRemove("samovy-minihry-cas");
  storeRemove("samovy-minihry-control-nahled");
  storeRemove("samovy-minihry-parovani");
  storeRemove("samovy-minihry-family-id");
  storeRemove("samovy-minihry-device-id");
  /* Reset bez účtu ruší i přihlášení k účtu v zařízení
     (účet na serveru zůstane), aby nový PIN neodemkl cizí
     session (0.19.8). */
  storeRemove("samovy-minihry-synthesis-id");
  favoriteGames=[]; recentGames=[]; pendingBackup=null;
  /* Reset PINu maže i všechny dětské profily (0.16.4)
     a výtvory všech profilů (0.16.5). */
  resetProfilesAfterPinReset();
  resetCreationsAfterPinReset();
  profileFormState=null; profileDeleteId=null;
  settings.saveCreations=false; saveSettings();
  progressByVar={}; lastVariation={}; roundResults={};
  GAMES.forEach(function(g){ enabledGames[g.id]=true; progress[g.id]=0; });
  pinBuffer=""; pinFails=0; pinLockedUntil=0;
  clearParentAuth();
  renderHome(); show("home");
});
$("pin-change").addEventListener("click",function(){ if(requireParent()) openPin("change"); });
document.querySelectorAll("#lang-seg button").forEach(function(b){
  b.addEventListener("click",function(){
    setLang(b.dataset.lang);
  });
});
document.querySelectorAll("#parent-age-seg button").forEach(function(b){
  b.addEventListener("click",function(){
    if(!validAge(b.dataset.age)) return;
    age=b.dataset.age;
    try{ localStorage.setItem("samovy-minihry-vek",age); }catch(e){}
    var p=activeProfile();
    if(p && p.age!==age){ p.age=age; saveProfiles(); }
    renderParent(); renderHome();
  });
});
$("progress-reset").addEventListener("click",function(){
  if(!requireParent()) return;
  openConfirm("progress-reset-box");
});
$("progress-reset-no").addEventListener("click",function(){ closeConfirm("progress-reset-box"); });
$("progress-reset-yes").addEventListener("click",function(){
  if(!requireParent()) return;
  /* Reset pokroku maže jen aktivní profil; ostatní profily
     zůstávají (zápisy níže jdou háčkem do aktivního). */
  GAMES.forEach(function(g){ progress[g.id]=0; });
  progressByVar={}; roundResults={};
  storeRemove("samovy-minihry-kola");
  storeSet("samovy-minihry-pokrok",progress);
  storeSet("samovy-minihry-pokrok-variace",progressByVar);
  $("progress-reset-box").classList.add("hidden");
  renderParent(); parentNote(t("pProgressDone"),true);
});
$("creations-delete-all").addEventListener("click",function(){
  if(!requireParent()) return;
  var p=galleryProfile();
  $("creations-delete-text").textContent=
    tf("creationsDeleteText",{name:profileDisplayName(p)});
  openConfirm("creations-delete-box");
});
$("creations-delete-no").addEventListener("click",function(){ closeConfirm("creations-delete-box"); });
$("creations-delete-yes").addEventListener("click",function(){
  if(!requireParent()) return;
  var p=galleryProfile();
  var ok=deleteCreationsForProfile(p.id);
  $("creations-delete-box").classList.add("hidden");
  renderCreations();
  parentNote(t(ok?"creationsDeleted":"pCreationDeleteFail"),ok);
});
$("exit-btn").addEventListener("click",function(){ playSessionStop(); setPaused(false); lock=false; stopSpeech(); stopSounds(); show("home"); });
$("home-btn").addEventListener("click",function(){ playSessionStop(); stopSpeech(); stopSounds(); show("home"); });
$("again-btn").addEventListener("click",function(){ if(currentGame) startGame(currentGame,currentVariation); });
