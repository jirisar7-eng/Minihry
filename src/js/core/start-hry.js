/* Samovy minihry 0.13.0 — spuštění hry a reakce na jinou záložku (modul, skládá scripts/build.js). */
function startGame(id,varId){
  var game=catalogGame(id);
  /* Rodičovský přepínač je vynucený tady, ne jen schovaná karta:
     vypnutá (nebo neznámá) hra se nespustí ani adresou ?hra=…,
     ani ze stale karty/výběru po vypnutí v jiné záložce — stav
     se před startem znovu načte z úložiště (A2-V05/V06). */
  refreshEnabledGames();
  if(!game || !enabledGames[id] || !controlAllowsGame(id) ||
     !controlAllowsAge(age) ||
     (varId && !controlAllowsVariation(id,varId))){
    playSessionStop();
    currentGame=null; currentVariation=null;
    renderHome(); show("home"); return;
  }
  document.body.dataset.game=id;
  currentGame=id; lock=false; countedFinish=false; feedback("");
  sessionHints=0; lastAutoSpoken=""; currentTaskText="";
  paused=false; $("pause-overlay").classList.add("hidden");
  $("hint-box").classList.add("hidden");
  $("adapt-box").classList.add("hidden"); adaptOffer=null;
  stopSpeech(); stopSounds();
  $("game-title").textContent=game.name[lang];
  show("game");
  if(!varId){ playSessionStop(); currentVariation=null;
    renderVariationPicker(game); return; }
  currentVariation=varId;
  playSessionStart();
  noteRecentGame(id);
  lastVariation[id]=variationCatalogId(id,varId);
  storeSet("samovy-minihry-posledni-variace",lastVariation);
  /* 0.17.0 balík 150: témata BALIK-* a nové kategorie běží
     na motorech balíku, přepínače výše platí stejně. */
  if(varId.indexOf("BALIK-")===0){ gameBalik(); return; }
  ({tukni:gameTukni,pexeso:gamePexeso,trideni:gameTrideni,
    puzzle:gamePuzzle,pocitej:gamePocitej,pismena:gamePismena,
    omalovanky:gameOmalovanky,bludiste:gameBludiste,
    rozdil:gameRozdil,vzory:gameVzory,
    stin:gameStin,patri:gamePatri,nepatri:gameNepatri,
    pribeh:gamePribeh,schoval:gameSchoval,
    kresleni:gameKresleni,nalepky:gameNalepky,mozaika:gameMozaika,
    pocasi:gamePocasi,zviratka:gameZviratka,
    xylofon:gameXylofon,rytmus:gameRytmus,
    slysim:gameSlysim,nastroj:gameNastroj,
    hodiny:gameHodiny,slova:gameSlova,mujden:gameMujden,
    kamtopatri:gameKamtopatri,
    tecky:gameTecky,bubliny:gameBubliny,obchudek:gameObchudek,
    sifry:gameSifry,tvarovy:gameTvarovy,codela:gameCodela,
    opak:gameOpak,velkymaly:gameVelkymaly})[id]();
}

/* Jiná záložka: vypnutí hry / změna PINu se projeví i tady.
   Rozehraná vypnutá hra se ukončí, rodičovská relace se zamkne. */
try{
  window.addEventListener("storage",function(e){
    if(!e.key||e.key==="samovy-minihry-hry"||
       e.key==="samovy-minihry-control-nahled"){
      refreshEnabledGames();
      renderHome();
      if(screenVisible("parent")) renderParent();
      if(currentGame&&(!enabledGames[currentGame]||
       !controlAllowsGame(currentGame)||!controlAllowsAge(age)||
       (currentVariation&&!controlAllowsVariation(currentGame,currentVariation)))&&
         (screenVisible("game")||screenVisible("done"))){
        playSessionStop();
        currentGame=null; currentVariation=null; lock=true;
        stopSpeech(); stopSounds(); setPaused(false);
        renderHome(); show("home");
      }
    }
    if(!e.key||e.key==="samovy-minihry-vytvory"||
       e.key==="samovy-minihry-vytvory-profily"){
      reloadCreationsFromStorage();
      if(screenVisible("parent")) renderCreations();
    }
    if(!e.key||e.key==="samovy-minihry-profily"){
      /* Jiná záložka přepnula/upravila/smazala profil nebo
         resetovala PIN: profily se znovu načtou, rozehraná
         hra jiného profilu se klidně ukončí Domů. */
      reloadProfilesFromStorage();
    }
    if(!e.key||e.key==="samovy-minihry-pin"){
      if(parentAuthed&&!requireParent()&&screenVisible("parent")){
        parentPage=null; renderParent();
      }
    }
  });
}catch(e){}
