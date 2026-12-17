/* Samovy minihry 0.16.1 — oblíbené a nedávno hrané hry (modul).
   Jen v zařízení (localStorage), žádný tlak ani odměny: dítě si
   hvězdičkou označí hru ve výběru témat, Domů ji ukáže nahoře.
   Nedávné = poslední 4 spuštěné hry. Vypnuté hry rodičem se
   v obou sekcích schovají (filtruje renderHome). */
function cleanGameIdList(raw,max){
  if(!Array.isArray(raw)) return [];
  var out=[];
  raw.forEach(function(id){
    if(typeof id==="string" && catalogGame(id) && out.indexOf(id)<0)
      out.push(id);
  });
  return out.slice(0,max);
}
var favoriteGames = cleanGameIdList(
  storeGet("samovy-minihry-oblibene",[]),36);
var recentGames = cleanGameIdList(
  storeGet("samovy-minihry-nedavne",[]),4);
function isFavorite(id){ return favoriteGames.indexOf(id)>=0; }
function toggleFavorite(id){
  if(!catalogGame(id)) return false;
  if(isFavorite(id))
    favoriteGames=favoriteGames.filter(function(x){return x!==id;});
  else favoriteGames=[id].concat(favoriteGames).slice(0,36);
  storeSet("samovy-minihry-oblibene",favoriteGames);
  return isFavorite(id);
}
function noteRecentGame(id){
  if(!catalogGame(id)) return;
  recentGames=[id].concat(
    recentGames.filter(function(x){return x!==id;})).slice(0,4);
  storeSet("samovy-minihry-nedavne",recentGames);
}
