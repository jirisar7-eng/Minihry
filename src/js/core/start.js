/* Samovy minihry 0.13.0 — start aplikace, parametry adresy, PWA registrace (modul, skládá scripts/build.js). */
bindControl();
bindSyncServer();
bindBoard();
bindParentId();
bindInstallPrompt();
bindUpdater();
/* Jazyk z adresy musí platit už při prvním vykreslení Domů, jinak
   se např. náhodná přezdívka tabulky vygeneruje česky i pro SK
   (regrese CI #21 / A3-L07, 0.19.3). */
try{
  var startLang=new URLSearchParams(location.search).get("lang");
  if(startLang==="sk"||startLang==="cs") lang=startLang;
}catch(e){}
applyLang();
show("home");
spustNahraduPolozek();
/* Náhledy přes adresu: index.html?hra=puzzle, ?lang=sk, ?vek=2-4, ?rodice=1 */
try{
  var params=new URLSearchParams(location.search);
  var v=params.get("vek");
  if(validAge(v)){ age=v; renderHome(); }
  if(params.get("rodice")==="1") openParentArea();
  var q=params.get("hra");
  var qv=params.get("variace");
  if(q && GAMES.some(function(g){return g.id===q;})){
    if(qv && (VARIATIONS[q]||[]).some(function(v){return v.id===qv;})) startGame(q,qv);
    else startGame(q);
  }
 }catch(e){}
/* PWA: service worker se registruje jen při nasazení přes http(s)
   spolu se sw.js. Samotný index.html (soubor, bez sw.js) funguje
   dál stejně — neúspěšná registrace se tiše ignoruje. */
try{
  if("serviceWorker" in navigator &&
     (location.protocol==="https:"||location.protocol==="http:")){
    navigator.serviceWorker.register("sw.js").catch(function(){});
  }
}catch(e){}
