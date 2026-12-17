/* Samovy minihry 0.16.1 — nástroje rodičů: hledání her, přehled
   pokroku ke stažení, stav připojení (modul). Vše jen za PINem,
   přehled neobsahuje PIN ani ID zařízení. */
function normalizeSearch(s){
  return String(s||"").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g,"");
}
function filterParentGames(){
  var q=normalizeSearch($("p-search").value);
  var shown=0;
  document.querySelectorAll("#parent-games .toggle-row")
    .forEach(function(row){
      var name=row.querySelector("span").textContent;
      var hit=!q || normalizeSearch(name).indexOf(q)>=0;
      row.classList.toggle("hidden",!hit);
      if(hit) shown++;
    });
  $("p-search-none").classList.toggle("hidden",shown>0);
  $("p-search-none").textContent=shown?t("pSearchNone"):t("pSearchNone");
}
$("p-search").addEventListener("input",function(){
  if(!requireParent()){ $("p-search").value=""; return; }
  filterParentGames();
});
$("progress-export").addEventListener("click",function(){
  if(!requireParent()) return;
  var blob=new Blob([progressSummaryText()],
    {type:"text/plain;charset=utf-8"});
  var a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="samovy-minihry-pokrok.txt";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(a.href); },1000);
});
function paintOfflineState(){
  var el=$("p-offline"); if(!el) return;
  el.textContent=t(navigator.onLine===false?"pOfflineOff":"pOfflineOn");
}
window.addEventListener("online",paintOfflineState);
window.addEventListener("offline",paintOfflineState);
