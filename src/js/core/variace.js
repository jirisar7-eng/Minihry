/* Samovy minihry 0.13.0 — výběr variace (tématu) (modul, skládá scripts/build.js). */
/* ================= Variace: společné ================= */
var currentVariation = null;
function variationName(gameId,varId){
  var v=(VARIATIONS[gameId]||[]).filter(function(x){return x.id===varId;})[0];
  return v?v.name[lang]:varId;
}
function renderVariationPicker(game){
  setTask(t("chooseTheme"));
  setDots(0,0); feedback("");
  var body=$("game-body"); body.innerHTML="";
  /* 10 témat: „Překvap mě“ velké nahoře, známá témata a pod nadpisem
     další (nová) témata — dítě scrolluje, nic není schované. */
  var top=document.createElement("div"); top.className="var-grid";
  var surprise=document.createElement("button");
  surprise.type="button"; surprise.className="var-card surprise";
  surprise.innerHTML='<span class="var-emoji">🎲</span><span>'+t("surprise")+"</span>";
  var allowedNow=controlAllowedVariations(game.id);
  if(!allowedNow.length){
    surprise.disabled=true;
    surprise.setAttribute("aria-disabled","true");
  }
  surprise.addEventListener("click",function(){
    var allowed=controlAllowedVariations(game.id);
    if(allowed.length) startGame(game.id, pick(allowed).id);
  });
  top.appendChild(surprise);
  var fav=document.createElement("button");
  fav.type="button"; fav.className="var-card favorite-toggle";
  function paintFav(){
    var on=isFavorite(game.id);
    fav.setAttribute("aria-pressed",on?"true":"false");
    fav.setAttribute("aria-label",t("favoriteOn")+": "+
      t(on?"favoriteRemove":"favoriteAdd"));
    fav.innerHTML='<span class="var-emoji" aria-hidden="true">'+
      (on?"⭐":"☆")+'</span><span>'+t("favoriteOn")+"</span>";
  }
  paintFav();
  fav.addEventListener("click",function(){
    toggleFavorite(game.id); paintFav(); renderHome();
  });
  top.appendChild(fav);
  body.appendChild(top);
  function heading(text){
    var h=document.createElement("h3"); h.className="var-heading";
    h.textContent=text; body.appendChild(h);
  }
  function gridFor(list){
    var grid=document.createElement("div"); grid.className="var-grid";
    list.forEach(function(v){
      var b=document.createElement("button");
      b.type="button"; b.className="var-card";
      b.dataset.variation=variationCatalogId(game.id,v.id);
      b.setAttribute("aria-label",v.name[lang]);
      if(game.id==="omalovanky"){
        var tpl=OMALOVANKY.filter(function(o){return o.id===v.id;})[0];
        b.innerHTML='<img loading="lazy" decoding="async" src="'+(tpl?tpl.img:"")+'" alt=""><span>'+v.name[lang]+"</span>";
      }else{
        b.innerHTML='<span class="var-emoji">'+v.emoji+"</span><span>"+v.name[lang]+"</span>";
      }
      if(v.isNew){
        var badge=document.createElement("span");
        badge.className="var-badge"; badge.textContent=t("varNew");
        b.appendChild(badge);
      }
      b.addEventListener("click",function(){ startGame(game.id,v.id); });
      grid.appendChild(b);
    });
    body.appendChild(grid);
  }
  var allowed=controlAllowedVariations(game.id);
  if(!allowed.length){
    var none=document.createElement("p");
    none.className="muted"; none.setAttribute("role","status");
    none.textContent=t("varNone");
    body.appendChild(none);
    return;
  }
  var known=allowed.filter(function(v){ return !v.isNew; });
  var more=allowed.filter(function(v){ return v.isNew; });
  if(more.length&&known.length){
    heading(t("varKnown")); gridFor(known);
    heading(t("varMore")); gridFor(more);
  }else{
    heading(t("varThemes")); gridFor(allowed);
  }
}
