/* Samovy minihry 0.13.0 — záloha: přísná validace a sanitizace (modul, skládá scripts/build.js). */
/* ================= Záloha a obnova (0.11.1, sanitizace exportu 0.11.2) =================
   Jen lokální soubor JSON, jen v rodičovské části za PINem.
   Export: nastavení, jazyk, věk, přepínače her, pokrok po hrách
   i variacích, poslední variace, záznam kol, rodinné ID a ID
   zařízení; výtvory jen když je ukládání výtvorů zapnuté.
   PIN (ani hash/sůl), pauza PINu, session ani žádné tajemství
   se nikdy neexportují — export se skládá z vyjmenovaných polí,
   ne kopírováním localStorage.
   Import: přísná validace formátu a verze, neznámá/cizí pole,
   poškozená data i pole s PINem/tajemstvím soubor odmítnou
   celý a nic se nezmění. Přepsání až po potvrzení rodiče;
   PIN v zařízení zůstává stejný. */
var BACKUP_FORMAT = "samovy-minihry-zaloha";
var BACKUP_FORMAT_VERSION = 1;
var MAX_BACKUP_CHARS = 2000000;
var pendingBackup = null;

function isPlainObject(v){
  return !!v && typeof v==="object" && !Array.isArray(v);
}
function backupInt(v,max){
  return (typeof v==="number" && isFinite(v) &&
          Math.floor(v)===v && v>=0 && v<=(max||1000000)) ? v : null;
}
function backupHex(v){
  return (typeof v==="string" && /^#[0-9A-Fa-f]{6}$/.test(v)) ? v : null;
}
function backupVariationIds(gameId){
  return (VARIATIONS[gameId]||[]).map(function(v){ return v.id; });
}
function backupCreationData(game,data){
  if(!isPlainObject(data)) return null;
  var keys=Object.keys(data);
  function only(allowed){
    return keys.every(function(k){ return allowed.indexOf(k)>=0; });
  }
  if(game==="omalovanky"){
    if(!only(["img"])) return null;
    if(typeof data.img!=="string" ||
       !/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(data.img))
      return null;
    return {img:data.img};
  }
  if(game==="kresleni"){
    if(!only(["bg","strokes"]) || !backupHex(data.bg) ||
       !Array.isArray(data.strokes) || data.strokes.length>80) return null;
    var strokes=[];
    for(var i=0;i<data.strokes.length;i++){
      var st=data.strokes[i];
      if(!isPlainObject(st) || !backupHex(st.color) ||
         typeof st.width!=="number" || !(st.width>=1 && st.width<=80) ||
         !Array.isArray(st.points) || !st.points.length ||
         st.points.length>300) return null;
      var pts=[];
      for(var j=0;j<st.points.length;j++){
        var pt=st.points[j];
        if(!Array.isArray(pt) || pt.length!==2 ||
           typeof pt[0]!=="number" || typeof pt[1]!=="number" ||
           pt[0]<0 || pt[0]>1 || pt[1]<0 || pt[1]>1) return null;
        pts.push([pt[0],pt[1]]);
      }
      strokes.push({color:st.color,width:st.width,points:pts});
    }
    return {bg:data.bg,strokes:strokes};
  }
  if(game==="nalepky"){
    if(!only(["stickers"]) || !Array.isArray(data.stickers) ||
       data.stickers.length>24) return null;
    var stickers=[];
    for(var a=0;a<data.stickers.length;a++){
      var sk=data.stickers[a];
      if(!isPlainObject(sk) || typeof sk.e!=="string" ||
         !sk.e.length || sk.e.length>8 ||
         typeof sk.x!=="number" || typeof sk.y!=="number" ||
         sk.x<0 || sk.x>100 || sk.y<0 || sk.y>100) return null;
      stickers.push({e:sk.e,x:sk.x,y:sk.y});
    }
    return {stickers:stickers};
  }
  if(game==="mozaika"){
    if(!only(["cols","fills"]) || backupInt(data.cols,12)===null ||
       data.cols<1 || !Array.isArray(data.fills) ||
       data.fills.length>400) return null;
    var fills=[];
    for(var b=0;b<data.fills.length;b++){
      if(data.fills[b]!==null && !backupHex(data.fills[b])) return null;
      fills.push(data.fills[b]);
    }
    return {cols:data.cols,fills:fills};
  }
  return null;
}
function sanitizeCreation(rec){
  if(!isPlainObject(rec)) return null;
  var allowed=["id","game","variation","at","data"];
  if(!Object.keys(rec).every(function(k){ return allowed.indexOf(k)>=0; }))
    return null;
  if(typeof rec.id!=="string" ||
     !/^SYN-MINIHY-CREATION-[A-Za-z0-9-]{1,64}$/.test(rec.id)) return null;
  if(["kresleni","nalepky","mozaika","omalovanky"].indexOf(rec.game)<0)
    return null;
  if(rec.variation!==null && rec.variation!==undefined &&
     backupVariationIds(rec.game).indexOf(rec.variation)<0) return null;
  if(typeof rec.at!=="number" || !isFinite(rec.at) || rec.at<=0 ||
     rec.at>Date.now()+366*864e5) return null;
  var data=backupCreationData(rec.game,rec.data);
  if(!data) return null;
  var clean={id:rec.id,game:rec.game,
             variation:rec.variation||null,at:rec.at,data:data};
  if(JSON.stringify(clean).length>MAX_CREATION_CHARS) return null;
  return clean;
}
function backupHasForbiddenKey(v,depth){
  if(!v || typeof v!=="object" || depth>12) return false;
  var bad=/^(pin|pinhash|pinlock|hash|salt|session|token|password|secret|credential|apikey)$/i;
  return Object.keys(v).some(function(k){
    return bad.test(k.replace(/[-_]/g,"")) ||
           backupHasForbiddenKey(v[k],depth+1);
  });
}
function backupVersionParts(v){
  if(typeof v!=="string") return null;
  var m=v.match(/^(\d+)\.(\d+)(?:\.(\d+))?$/);
  return m ? [+m[1],+m[2],+(m[3]||0)] : null;
}
/* Sdílená sanitizace pokroku variací / poslední variace / záznamu
   kol: import (strict=true) neplatné odmítne celé, export a načtení
   stavu (strict=false) neplatné a stale záznamy zahodí. Vlastní
   export tak jde vždy importovat a cizí pole (vč. pin) neprojdou
   (A2-Z30). */
function cleanProgressByVar(v,strict){
  if(!isPlainObject(v)) return strict?null:{};
  var out={}, gameIds=GAMES.map(function(g){ return g.id; });
  var keys=Object.keys(v);
  for(var i=0;i<keys.length;i++){
    var gid=keys[i];
    if(gameIds.indexOf(gid)<0){
      if(strict) return null;
      /* Starý plochý tvar z 0.8 (klíč = katalogové ID variace)
         se při migraci převede na vnořený, aby se pokrok
         variace neztratil (0.16.4 profily zrcadlí očištěná data). */
      var flatGame=null;
      GAMES.forEach(function(g){
        var prefix=gameCatalogId(g.id)+"-";
        if(gid.indexOf(prefix)===0 &&
           backupVariationIds(g.id).indexOf(gid.slice(prefix.length))>=0)
          flatGame=g.id;
      });
      if(flatGame && backupInt(v[gid])!==null){
        if(!isPlainObject(out[flatGame])) out[flatGame]={};
        var prev=out[flatGame][gid]||0;
        out[flatGame][gid]=Math.max(prev,v[gid]);
      }
      continue;
    }
    var byVar=v[gid];
    if(!isPlainObject(byVar)){ if(strict) return null; continue; }
    var varIds=backupVariationIds(gid), inner={}, innerKeys=Object.keys(byVar);
    for(var j=0;j<innerKeys.length;j++){
      var vk=innerKeys[j];
      var bare=vk.indexOf(gameCatalogId(gid)+"-")===0
        ? vk.slice(gameCatalogId(gid).length+1) : null;
      if(!bare||varIds.indexOf(bare)<0||backupInt(byVar[vk])===null){
        if(strict) return null; continue;
      }
      inner[vk]=byVar[vk];
    }
    if(Object.keys(inner).length){
      /* Sloučit s případným převedeným plochým tvarem (max). */
      var merged=isPlainObject(out[gid])?out[gid]:{};
      Object.keys(inner).forEach(function(k){
        merged[k]=Math.max(merged[k]||0,inner[k]);
      });
      out[gid]=merged;
    }
  }
  return out;
}
function cleanLastVariation(v,strict){
  if(!isPlainObject(v)) return strict?null:{};
  var out={}, gameIds=GAMES.map(function(g){ return g.id; });
  var keys=Object.keys(v);
  for(var i=0;i<keys.length;i++){
    var gid=keys[i];
    if(gameIds.indexOf(gid)<0){ if(strict) return null; continue; }
    var last=v[gid];
    var bare=(typeof last==="string"&&
      last.indexOf(gameCatalogId(gid)+"-")===0)
      ? last.slice(gameCatalogId(gid).length+1) : null;
    if(!bare||backupVariationIds(gid).indexOf(bare)<0){
      if(strict) return null; continue;
    }
    out[gid]=last;
  }
  return out;
}
function cleanRoundResults(v,strict){
  if(!isPlainObject(v)) return strict?null:{};
  var out={}, gameIds=GAMES.map(function(g){ return g.id; });
  var keys=Object.keys(v);
  for(var i=0;i<keys.length;i++){
    var gid=keys[i];
    if(gameIds.indexOf(gid)<0){ if(strict) return null; continue; }
    var rr=v[gid];
    if(!isPlainObject(rr)){ if(strict) return null; continue; }
    var rrKeys=["correct","wrong","hints","sessions","level","last"];
    if(strict&&!Object.keys(rr).every(function(k){
         return rrKeys.indexOf(k)>=0; })) return null;
    var rec={correct:0,wrong:0,hints:0,sessions:0,level:0,last:[]};
    var bad=false;
    ["correct","wrong","hints","sessions"].forEach(function(k){
      if(rr[k]!==undefined){
        if(backupInt(rr[k])===null) bad=true; else rec[k]=rr[k];
      }
    });
    if(rr.level!==undefined){
      if([-1,0,1].indexOf(rr.level)<0) bad=true; else rec.level=rr.level;
    }
    if(rr.last!==undefined){
      if(!Array.isArray(rr.last)||rr.last.length>12||
         !rr.last.every(function(x){ return typeof x==="boolean"; }))
        bad=true;
      else rec.last=rr.last.slice();
    }
    if(bad){ if(strict) return null; continue; }
    out[gid]=rec;
  }
  return out;
}
/* Vrátí {exportedAt,data} s očištěnými daty, nebo null.
   Nic nemění — přepsání dělá až applyBackup po potvrzení. */
function validateBackup(obj){
  if(!isPlainObject(obj) || backupHasForbiddenKey(obj,0)) return null;
  var top=["format","formatVersion","app","appVersion","exportedAt","data"];
  if(!Object.keys(obj).every(function(k){ return top.indexOf(k)>=0; }))
    return null;
  if(obj.format!==BACKUP_FORMAT || obj.app!=="samovy-minihry") return null;
  if(obj.formatVersion!==BACKUP_FORMAT_VERSION) return null;
  var av=backupVersionParts(obj.appVersion), cur=backupVersionParts(VERSION);
  if(!av || !cur) return null;
  for(var i=0;i<3;i++){
    if(av[i]>cur[i]) return null;      /* záloha z novější verze */
    if(av[i]<cur[i]) break;
  }
  if(typeof obj.exportedAt!=="string" ||
     isNaN(Date.parse(obj.exportedAt))) return null;
  var d=obj.data;
  if(!isPlainObject(d)) return null;
  var fields=["lang","age","settings","enabledGames","progress",
              "progressByVar","lastVariation","roundResults",
              "familyId","deviceId","creations","creationsByProfile",
              "favoriteGames","recentGames","profiles"];
  if(!Object.keys(d).every(function(k){ return fields.indexOf(k)>=0; }))
    return null;
  if(d.lang!=="cs" && d.lang!=="sk") return null;
  if(!validAge(d.age)) return null;
  if(!isPlainObject(d.settings)) return null;
  var cleanSettings={};
  var settingKeys=Object.keys(SETTINGS_DEFAULTS);
  if(!Object.keys(d.settings).every(function(k){
       return settingKeys.indexOf(k)>=0 &&
              typeof d.settings[k]==="boolean"; })) return null;
  settingKeys.forEach(function(k){
    cleanSettings[k]=typeof d.settings[k]==="boolean"
      ? d.settings[k] : SETTINGS_DEFAULTS[k];
  });
  var gameIds=GAMES.map(function(g){ return g.id; });
  function gameMap(v){
    return isPlainObject(v) && Object.keys(v).every(function(k){
      return gameIds.indexOf(k)>=0; });
  }
  if(!gameMap(d.enabledGames) || !gameMap(d.progress) ||
     !gameMap(d.progressByVar) || !gameMap(d.lastVariation) ||
     !gameMap(d.roundResults)) return null;
  var cleanEnabled={}, cleanProgress={}, onCount=0;
  for(var gi=0;gi<gameIds.length;gi++){
    var gid=gameIds[gi];
    if(d.enabledGames[gid]!==undefined &&
       typeof d.enabledGames[gid]!=="boolean") return null;
    cleanEnabled[gid]=d.enabledGames[gid]!==false;
    if(cleanEnabled[gid]) onCount++;
    if(d.progress[gid]!==undefined &&
       backupInt(d.progress[gid])===null) return null;
    cleanProgress[gid]=d.progress[gid]||0;
  }
  if(!onCount) return null;            /* aspoň jedna hra zapnutá */
  var cleanByVar=cleanProgressByVar(d.progressByVar,true);
  var cleanLast=cleanLastVariation(d.lastVariation,true);
  var cleanRounds=cleanRoundResults(d.roundResults,true);
  if(!cleanByVar||!cleanLast||!cleanRounds) return null;
  function cleanId(v,prefix){
    if(v===undefined || v===null) return null;
    var re=new RegExp("^"+prefix+
      "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"+
      "[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$");
    return (typeof v==="string" && re.test(v)) ? v : undefined;
  }
  var familyId=cleanId(d.familyId,"SYN-MINIHY-FAMILY-");
  var deviceId=cleanId(d.deviceId,"SYN-MINIHY-DEVICE-");
  if(familyId===undefined || deviceId===undefined) return null;
  var cleanCreations=null;
  if(d.creations!==undefined){
    if(!Array.isArray(d.creations) ||
       d.creations.length>MAX_CREATIONS) return null;
    if(d.creations.length && !cleanSettings.saveCreations) return null;
    cleanCreations=[];
    var seenCreationIds={};
    for(var ci=0;ci<d.creations.length;ci++){
      var cc=sanitizeCreation(d.creations[ci]);
      if(!cc||seenCreationIds[cc.id]) return null;
      seenCreationIds[cc.id]=true;
      cleanCreations.push(cc);
    }
  }
  /* Výtvory per profil (0.16.5): volitelné pole; starší záloha
     jen se společnými creations se obnoví do aktivního profilu.
     Když pole je, profily musí být přítomné, klíče musí být
     jejich ID, ID výtvorů globálně unikátní, limity 12/profil,
     24 celkem a 720 000 znaků celkem a creations musí přesně
     sedět s aktivním profilem — jinak se záloha odmítne celá. */
  var cleanByProfile=undefined;
  if(d.creationsByProfile!==undefined){
    if(d.profiles===undefined ||
       !isPlainObject(d.creationsByProfile)) return null;
    cleanByProfile={};
    var seenAll={}, totalCount=0, totalChars=0;
    var byKeys=Object.keys(d.creationsByProfile);
    for(var bi=0;bi<byKeys.length;bi++){
      var pid=byKeys[bi], plist=d.creationsByProfile[pid];
      if(!validProfileId(pid) || !Array.isArray(plist) ||
         plist.length>MAX_CREATIONS) return null;
      var cleanList=[];
      for(var bj=0;bj<plist.length;bj++){
        var pc=sanitizeCreation(plist[bj]);
        if(!pc||seenAll[pc.id]) return null;
        seenAll[pc.id]=true; cleanList.push(pc);
      }
      if(cleanList.length){
        cleanByProfile[pid]=cleanList;
        totalCount+=cleanList.length;
        totalChars+=JSON.stringify(cleanList).length;
      }
    }
    if(totalCount>MAX_CREATIONS_TOTAL ||
       totalChars>MAX_CREATIONS_TOTAL_CHARS) return null;
    if(totalCount && !cleanSettings.saveCreations) return null;
    if(cleanCreations===null) return null;
  }
  /* Oblíbené/nedávné (0.16.2): volitelná pole, aby šla obnovit i
     starší záloha bez nich (pak zůstanou současné). Když v záloze
     jsou, musí to být čistý seznam známých her bez duplicit. */
  function cleanGameList(v,max){
    if(v===undefined) return undefined;
    if(!Array.isArray(v)||v.length>max) return null;
    var seen={},out=[];
    for(var li=0;li<v.length;li++){
      if(typeof v[li]!=="string"||gameIds.indexOf(v[li])<0||seen[v[li]])
        return null;
      seen[v[li]]=true; out.push(v[li]);
    }
    return out;
  }
  var cleanFavorites=cleanGameList(d.favoriteGames,36);
  var cleanRecent=cleanGameList(d.recentGames,4);
  if(cleanFavorites===null||cleanRecent===null) return null;
  /* Dětské profily (0.16.4): volitelné pole, aby šla obnovit
     i starší záloha bez profilů (pak vznikne jeden výchozí
     profil z jejích dat). Když v záloze jsou, validují se
     přísně a horní pole pokroku musí přesně sedět s aktivním
     profilem — nekonzistentní (ručně upravená) záloha se
     odmítne celá, stejně jako ostatní poškozené zálohy. */
  var cleanProfiles=undefined;
  if(d.profiles!==undefined){
    cleanProfiles=cleanProfilesStrict(d.profiles);
    if(!cleanProfiles) return null;
    var act=cleanProfiles.profiles.filter(function(p){
      return p.id===cleanProfiles.activeId;
    })[0];
    function same(a,b){ return JSON.stringify(a)===JSON.stringify(b); }
    if(cleanByProfile!==undefined &&
       (Object.keys(cleanByProfile).some(function(pid){
          return !cleanProfiles.profiles.some(function(p){
            return p.id===pid; });
        }) ||
        !same(cleanCreations,cleanByProfile[act.id]||[])))
      return null;
    if(d.age!==act.age ||
       !same(cleanProgress,act.data.progress) ||
       !same(cleanByVar,act.data.progressByVar) ||
       !same(cleanLast,act.data.lastVariation) ||
       !same(cleanRounds,act.data.roundResults) ||
       (cleanFavorites!==undefined &&
        !same(cleanFavorites,act.data.favoriteGames)) ||
       (cleanRecent!==undefined &&
        !same(cleanRecent,act.data.recentGames)))
      return null;
    return {exportedAt:obj.exportedAt,data:{
      lang:d.lang,age:act.age,settings:cleanSettings,
      enabledGames:cleanEnabled,progress:act.data.progress,
      progressByVar:act.data.progressByVar,
      lastVariation:act.data.lastVariation,
      roundResults:act.data.roundResults,
      familyId:familyId,deviceId:deviceId,
      creations:cleanCreations,
      creationsByProfile:cleanByProfile,
      favoriteGames:act.data.favoriteGames,
      recentGames:act.data.recentGames,
      profiles:cleanProfiles}};
  }
  return {exportedAt:obj.exportedAt,data:{
    lang:d.lang,age:d.age,settings:cleanSettings,
    enabledGames:cleanEnabled,progress:cleanProgress,
    progressByVar:cleanByVar,lastVariation:cleanLast,
    roundResults:cleanRounds,familyId:familyId,deviceId:deviceId,
    creations:cleanCreations,
    creationsByProfile:cleanByProfile,
    favoriteGames:cleanFavorites,
    recentGames:cleanRecent,profiles:cleanProfiles}};
}
function parseBackupText(text){
  if(typeof text!=="string") return null;
  if(text.charCodeAt(0)===0xFEFF) text=text.slice(1);
  if(text.length>MAX_BACKUP_CHARS) return {error:"big"};
  var obj;
  try{ obj=JSON.parse(text); }catch(e){ return null; }
  return validateBackup(obj);
}
