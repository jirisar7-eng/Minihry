/* Samovy minihry 0.13.0 — záloha: export, obnova a ovládání (modul, skládá scripts/build.js). */
function makeBackup(){
  var cleanSettings={};
  Object.keys(SETTINGS_DEFAULTS).forEach(function(k){
    cleanSettings[k]=!!settings[k];
  });
  var cleanEnabled={}, cleanProgress={};
  GAMES.forEach(function(g){
    cleanEnabled[g.id]=enabledGames[g.id]!==false;
    var pn=backupInt(progress[g.id]);
    cleanProgress[g.id]=(pn===null?0:pn);
  });
  if(!GAMES.some(function(g){ return cleanEnabled[g.id]; }))
    GAMES.forEach(function(g){ cleanEnabled[g.id]=true; });
  function idOrNull(key,prefix){
    var v=storeGet(key,null);
    var re=new RegExp("^"+prefix+
      "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"+
      "[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$");
    return (typeof v==="string" && re.test(v)) ? v : null;
  }
  var data={
    lang:(lang==="sk"?"sk":"cs"),
    age:(validAge(age)?age:"4-6"),settings:cleanSettings,
    enabledGames:cleanEnabled,progress:cleanProgress,
    progressByVar:cleanProgressByVar(progressByVar,false),
    lastVariation:cleanLastVariation(lastVariation,false),
    roundResults:cleanRoundResults(roundResults,false),
    familyId:idOrNull("samovy-minihry-family-id","SYN-MINIHY-FAMILY-"),
    deviceId:idOrNull("samovy-minihry-device-id","SYN-MINIHY-DEVICE-"),
    favoriteGames:cleanGameIdList(favoriteGames,36),
    recentGames:cleanGameIdList(recentGames,4),
    /* Profily vč. jmen a času hraní (0.16.4): soubor patří
       jen rodiči, PIN v něm dál nikdy není. */
    profiles:JSON.parse(JSON.stringify(profilesState))
  };
  /* Výtvory jen se zapnutým ukládáním; očištěné stejně jako
     import. creations = aktivní profil (starší tvar),
     creationsByProfile = všechny profily (0.16.5). */
  if(settings.saveCreations){
    var all=loadAllCreations(), byProfile={}, seenIds={};
    Object.keys(all).forEach(function(pid){
      var list=all[pid].map(sanitizeCreation).filter(function(c){
        if(!c||seenIds[c.id]) return false;
        seenIds[c.id]=true; return true;
      });
      if(list.length) byProfile[pid]=list;
    });
    data.creations=byProfile[profilesState.activeId]||[];
    data.creationsByProfile=byProfile;
  }
  return {format:BACKUP_FORMAT,formatVersion:BACKUP_FORMAT_VERSION,
          app:"samovy-minihry",appVersion:VERSION,
          exportedAt:new Date().toISOString(),data:data};
}
function backupDateText(iso){
  try{
    return new Date(iso).toLocaleDateString(
      lang==="sk" ? "sk-SK" : "cs-CZ");
  }catch(e){ return iso; }
}
/* Bezpečná obnova (0.13.0): snapshot původních klíčů, zápis bez
   polykání chyb, zpětné čtení (read-back) a při jakémkoli selhání
   rollback na původní hodnoty. Teprve po ověřeném zápisu se mění
   stav v paměti a hlásí úspěch; při selhání poctivá hláška.
   PIN ani jeho pauza se obnovou nemění (nejsou v seznamu klíčů). */
function applyBackup(parsed){
  if(!requireParent()) return false;
  var d=parsed.data;
  /* Starší záloha bez profilů: jeden výchozí profil z jejích
     dat; oblíbené/nedávné bez pole v záloze zůstanou současné
     (chování 0.16.2), čas hraní v záloze nikdy nebyl. */
  var nextProfiles=d.profiles;
  if(!nextProfiles){
    var migrated=defaultProfile(cleanProfileData({
      progress:d.progress,progressByVar:d.progressByVar,
      lastVariation:d.lastVariation,roundResults:d.roundResults,
      favoriteGames:d.favoriteGames!==undefined
        ? d.favoriteGames : favoriteGames,
      recentGames:d.recentGames!==undefined
        ? d.recentGames : recentGames,
      playTime:null}),d.age);
    nextProfiles={schema:1,activeId:migrated.id,
      profiles:[migrated]};
  }
  /* Starší záloha bez přístupnosti per profil: všechny profily
     dostanou kopii nastavení přístupnosti ze zálohy. */
  nextProfiles.profiles.forEach(function(p){
    if(!p.data.access){
      p.data.access={};
      ACCESS_KEYS.forEach(function(k){
        p.data.access[k]=!!d.settings[k];
      });
    }
  });
  var nextActive=nextProfiles.profiles.filter(function(p){
    return p.id===nextProfiles.activeId;
  })[0];
  /* Výtvory: nová záloha per profil; starší jen společné
     creations jdou aktivnímu profilu; bez pole se výtvory
     mažou (dosavadní chování úplné obnovy). */
  var nextCreations=null;
  if(d.creationsByProfile!==undefined)
    nextCreations=JSON.parse(JSON.stringify(d.creationsByProfile));
  else if(d.creations)
    nextCreations=d.creations.length
      ? {[nextActive.id]:d.creations} : {};
  var nextMirror=nextCreations
    ? (nextCreations[nextActive.id]||[]) : null;
  if(nextCreations &&
     !Object.keys(nextCreations).length) nextCreations={};
  function raw(v){ return v===null||v===undefined ? null : JSON.stringify(v); }
  var writes=[
    ["samovy-minihry-lang",raw(d.lang)],
    ["samovy-minihry-vek",d.age], /* věk se ukládá jako prostý text */
    ["samovy-minihry-nastaveni",raw(d.settings)],
    ["samovy-minihry-hry",raw(d.enabledGames)],
    ["samovy-minihry-pokrok",raw(d.progress)],
    ["samovy-minihry-pokrok-variace",raw(d.progressByVar)],
    ["samovy-minihry-posledni-variace",raw(d.lastVariation)],
    ["samovy-minihry-kola",raw(d.roundResults)],
    ["samovy-minihry-vytvory",raw(nextMirror)],
    [CREATIONS_PROFILES_KEY,
     raw(nextCreations&&Object.keys(nextCreations).length
       ? {schema:1,byProfile:nextCreations} : null)],
    ["samovy-minihry-family-id",raw(d.familyId)],
    ["samovy-minihry-device-id",raw(d.deviceId)]
  ];
  /* Starší záloha bez oblíbených/nedávných je nechá beze změny. */
  if(d.favoriteGames!==undefined)
    writes.push(["samovy-minihry-oblibene",raw(d.favoriteGames)]);
  if(d.recentGames!==undefined)
    writes.push(["samovy-minihry-nedavne",raw(d.recentGames)]);
  writes.push([PROFILES_KEY,raw(nextProfiles)]);
  /* Čas aktivního profilu ze zálohy (starší záloha: žádný). */
  writes.push(["samovy-minihry-cas",raw(nextActive.data.playTime)]);
  var snapshot={}, i, key;
  try{
    for(i=0;i<writes.length;i++){
      key=writes[i][0];
      snapshot[key]=localStorage.getItem(key);
    }
  }catch(e){
    parentNote(t("pBackupRestoreFail"),false);
    return false;
  }
  function writeOne(k,v){
    if(v===null) localStorage.removeItem(k);
    else localStorage.setItem(k,v);
  }
  function rollback(){
    var ok=true;
    /* Nejdřív uvolnit místo smazáním klíčů, které původně nebyly,
       teprve pak vracet původní hodnoty (kvóta úložiště). */
    writes.forEach(function(w){
      if(snapshot[w[0]]===null){
        try{ localStorage.removeItem(w[0]); }catch(e){ ok=false; }
      }
    });
    writes.forEach(function(w){
      if(snapshot[w[0]]!==null){
        try{ localStorage.setItem(w[0],snapshot[w[0]]); }
        catch(e){ ok=false; }
      }
    });
    /* Ověřit, že rollback opravdu vrátil původní hodnoty. */
    writes.forEach(function(w){
      try{
        if(localStorage.getItem(w[0])!==snapshot[w[0]]) ok=false;
      }catch(e){ ok=false; }
    });
    return ok;
  }
  profilesSuppressSync=true;
  try{
    for(i=0;i<writes.length;i++) writeOne(writes[i][0],writes[i][1]);
    for(i=0;i<writes.length;i++){
      if(localStorage.getItem(writes[i][0])!==writes[i][1])
        throw new Error("read-back nesedí: "+writes[i][0]);
    }
  }catch(e){
    var restored=rollback();
    profilesSuppressSync=false;
    applyLang(); /* stav v paměti se neměnil, jen překreslit texty */
    parentNote(t(restored?"pBackupRestoreFail"
                         :"pBackupRestoreFailRollback"),false);
    return false;
  }
  profilesSuppressSync=false;
  profilesState=JSON.parse(JSON.stringify(nextProfiles));
  creationsByProfile=nextCreations||{};
  creationsReady=true;
  galleryProfileId=nextProfiles.activeId;
  profileFormState=null; profileDeleteId=null;
  lang=d.lang; age=d.age; settings=d.settings;
  enabledGames=d.enabledGames; progress=d.progress;
  progressByVar=d.progressByVar; lastVariation=d.lastVariation;
  roundResults=d.roundResults;
  if(d.favoriteGames!==undefined) favoriteGames=d.favoriteGames;
  if(d.recentGames!==undefined) recentGames=d.recentGames;
  applyLang();
  parentNote(t("pBackupImported"),true);
  return true;
}
$("backup-export").addEventListener("click",function(){
  if(!requireParent()) return;
  try{
    var text=JSON.stringify(makeBackup(),null,2);
    var blob=new Blob([text],{type:"application/json"});
    var url=URL.createObjectURL(blob);
    var a=document.createElement("a");
    var now=new Date();
    function pad(n){ return (n<10?"0":"")+n; }
    a.href=url;
    a.download="samovy-minihry-zaloha-"+now.getFullYear()+"-"+
      pad(now.getMonth()+1)+"-"+pad(now.getDate())+".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){
      try{ URL.revokeObjectURL(url); }catch(e){}
    },1000);
    parentNote(t("pBackupExported"),true);
  }catch(e){
    parentNote(t("pBackupExportFail"),false);
  }
});
$("backup-import").addEventListener("click",function(){
  if(!requireParent()) return;
  $("backup-file").click();
});
$("backup-file").addEventListener("change",function(ev){
  if(!requireParent()){ ev.target.value=""; return; }
  var file=ev.target.files && ev.target.files[0];
  ev.target.value="";
  pendingBackup=null;
  $("backup-import-box").classList.add("hidden");
  if(!file) return;
  if(file.size>MAX_BACKUP_CHARS){
    parentNote(t("pBackupTooBig"),false);
    return;
  }
  var reader=new FileReader();
  reader.onload=function(){
    var parsed=parseBackupText(String(reader.result||""));
    if(!parsed || parsed.error){
      parentNote(t(parsed && parsed.error==="big"
        ? "pBackupTooBig" : "pBackupInvalid"),false);
      return;
    }
    pendingBackup=parsed;
    $("backup-import-text").textContent=
      tf("pBackupImportText",{date:backupDateText(parsed.exportedAt)});
    openConfirm("backup-import-box");
    parentNote("");
  };
  reader.onerror=function(){
    parentNote(t("pBackupInvalid"),false);
  };
  reader.readAsText(file);
});
$("backup-import-yes").addEventListener("click",function(){
  if(!requireParent()) return;
  if(!pendingBackup) return;
  var parsed=pendingBackup;
  pendingBackup=null;
  $("backup-import-box").classList.add("hidden");
  applyBackup(parsed);
});
$("backup-import-no").addEventListener("click",function(){
  pendingBackup=null;
  closeConfirm("backup-import-box");
});
