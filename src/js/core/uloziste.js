/* Samovy minihry 0.13.0 — stav v localStorage (klíče se nemění) (modul, skládá scripts/build.js). */
/* ================= Stav (localStorage) ================= */
function storeGet(key,fallback){
  try{ var v=localStorage.getItem(key); return v===null?fallback:JSON.parse(v); }
  catch(e){ return fallback; }
}
/* Platný JSON špatného typu (číslo, text, null, pole) nesmí shodit
   aplikaci: objektové klíče stavu přijmou jen plain object, jinak
   bezpečný výchozí stav (0.11.2, etapa A1/A2/A3). */
function storeGetObj(key){
  var v=storeGet(key,null);
  return isPlainObject(v)?v:{};
}
var AGE_IDS=["2-4","4-6","6-9"];
function validAge(v){ return AGE_IDS.indexOf(v)>=0; }
function sanitizeEnabled(v){
  var out={};
  GAMES.forEach(function(g){
    out[g.id]=!(isPlainObject(v)&&v[g.id]===false);
  });
  return out;
}
function ensureSomeGameEnabled(){
  var any=GAMES.some(function(g){ return enabledGames[g.id]; });
  if(!any){
    GAMES.forEach(function(g){ enabledGames[g.id]=true; });
    storeSet("samovy-minihry-hry",enabledGames);
  }
  return enabledGames;
}
/* Znovu načte přepínače her z úložiště (jiná záložka / stale relace).
   Vypnutá hra se tak nespustí ani nedohraje ze staré obrazovky. */
function refreshEnabledGames(){
  enabledGames=sanitizeEnabled(storeGetObj("samovy-minihry-hry"));
  return ensureSomeGameEnabled();
}
function storeSet(key,value){
  var ok=true;
  try{ localStorage.setItem(key,JSON.stringify(value)); }
  catch(e){ ok=false; }
  /* Dětské profily (0.16.4): původní klíče aktivního profilu
     se průběžně ukládají i do profilu. */
  if(typeof profileStoreHook==="function") profileStoreHook(key,value);
  return ok;
}
function storeRemove(key){
  var ok=true;
  try{ localStorage.removeItem(key); }catch(e){ ok=false; }
  if(typeof profileStoreRemoveHook==="function")
    profileStoreRemoveHook(key);
  return ok;
}
/* Bezpečný zápis (0.16.5): kvóta i jiná chyba úložiště se pozná
   zpětným čtením, volající pak může vrátit původní stav a
   poctivě říct, že se neuložilo — nic se tiše neztratí. */
function storeSetSafe(key,value){
  try{
    var text=JSON.stringify(value);
    localStorage.setItem(key,text);
    return localStorage.getItem(key)===text;
  }catch(e){ return false; }
}
function storeRemoveSafe(key){
  try{
    localStorage.removeItem(key);
    return localStorage.getItem(key)===null;
  }catch(e){ return false; }
}

var lang = storeGet("samovy-minihry-lang","cs");
if(lang!=="sk") lang="cs";
var age = "4-6";
try { var savedAge = localStorage.getItem("samovy-minihry-vek"); if (validAge(savedAge)) age = savedAge; } catch(e) {}
var enabledGames = sanitizeEnabled(storeGetObj("samovy-minihry-hry"));
ensureSomeGameEnabled();
var progress = storeGetObj("samovy-minihry-pokrok");
GAMES.forEach(function(g){
  var n=backupInt(progress[g.id]);
  progress[g.id]=(n===null?0:n);
});
var progressByVar = cleanProgressByVar(
  storeGetObj("samovy-minihry-pokrok-variace"),false);
var lastVariation = cleanLastVariation(
  storeGetObj("samovy-minihry-posledni-variace"),false);
var currentGame = null;
var lock = false;
var countedFinish = false;
