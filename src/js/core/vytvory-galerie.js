/* Samovy minihry 0.12.0 — výtvory a galerie za PINem (modul, skládá scripts/build.js). */
/* ================= Výtvory (fáze 4) =================
   Ukládání jen se souhlasem rodiče (settings.saveCreations, výchozí
   vypnuto, přepínač za PINem) a jen lokálně v tomto zařízení.
   Žádný export ani sdílení ven, galerie jen v rodičovské části.
   Nejvýš 12 výtvorů, každý omezený velikostí; nejstarší se nahradí.
   Bez souhlasu saveCreation nic neuloží (vynucené tady, ne jen v UI). */
var MAX_CREATIONS = 12;
var MAX_CREATION_CHARS = 60000;
function loadCreations(){
  var list=storeGet("samovy-minihry-vytvory",[]);
  if(!Array.isArray(list)) return [];
  return list.filter(function(c){
    return isPlainObject(c)&&typeof c.id==="string"&&
      typeof c.game==="string"&&isPlainObject(c.data);
  });
}
function saveCreation(gameId,varId,data){
  if(!settings.saveCreations) return false;
  if(!gameId || !data) return false;
  refreshEnabledGames();
  if(!enabledGames[gameId]) return false;
  var rec={id:"SYN-MINIHY-CREATION-"+newUuid(),game:gameId,
           variation:varId||null,at:Date.now(),data:data};
  if(JSON.stringify(rec).length>MAX_CREATION_CHARS) return false;
  var list=loadCreations();
  list.push(rec);
  while(list.length>MAX_CREATIONS) list.shift();
  storeSet("samovy-minihry-vytvory",list);
  return true;
}
function deleteCreation(id){
  /* Maže jen první výtvor s daným ID (duplicitní ID v úložišti
     nesmí smazat oba). */
  var list=loadCreations();
  for(var i=0;i<list.length;i++){
    if(list[i].id===id){ list.splice(i,1); break; }
  }
  storeSet("samovy-minihry-vytvory",list);
}
function creationPreview(rec){
  var box=document.createElement("div");
  box.className="creation-preview";
  var d=isPlainObject(rec.data)?rec.data:{};
  if(rec.game==="kresleni" && Array.isArray(d.strokes)){
    var svg='<svg viewBox="0 0 100 67" aria-hidden="true">'+
      '<rect x="0" y="0" width="100" height="67" fill="'+(d.bg||"#FFFFFF")+'"/>';
    d.strokes.forEach(function(st){
      if(!isPlainObject(st)||!Array.isArray(st.points)) return;
      var pts=st.points.filter(function(p){
        return Array.isArray(p)&&typeof p[0]==="number"&&
          typeof p[1]==="number";
      }).map(function(p){
        return (p[0]*100).toFixed(1)+","+(p[1]*67).toFixed(1);
      }).join(" ");
      svg+='<polyline points="'+pts+'" fill="none" stroke="'+st.color+
        '" stroke-width="'+Math.max(1,(st.width||18)/9)+
        '" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    box.innerHTML=svg+"</svg>";
  }else if(rec.game==="nalepky" && Array.isArray(d.stickers)){
    var scene=(typeof STICKER_SCENES!=="undefined"&&STICKER_SCENES[rec.variation])||null;
    if(scene) box.style.background=scene.bg;
    d.stickers.forEach(function(st){
      if(!isPlainObject(st)||typeof st.e!=="string") return;
      var el=document.createElement("span");
      el.className="mini-sticker"; el.textContent=st.e;
      el.style.left=st.x+"%"; el.style.top=st.y+"%";
      box.appendChild(el);
    });
  }else if(rec.game==="omalovanky" && typeof d.img==="string" &&
      d.img.indexOf("data:image/")===0){
    var im=document.createElement("img");
    im.src=d.img; im.alt="";
    box.appendChild(im);
  }else if(rec.game==="mozaika" && Array.isArray(d.fills)){
    var grid=document.createElement("div");
    grid.className="mini-mosaic";
    grid.style.gridTemplateColumns="repeat("+(d.cols||8)+",1fr)";
    d.fills.forEach(function(f){
      var cell=document.createElement("span");
      if(f) cell.style.background=f;
      grid.appendChild(cell);
    });
    box.appendChild(grid);
  }
  return box;
}
function renderCreations(){
  var host=$("parent-gallery"); if(!host) return;
  var list=loadCreations();
  $("p-creations-count").textContent=tf("pCreationsCount",{n:list.length});
  $("creations-delete-all").classList.toggle("hidden",list.length===0);
  host.innerHTML="";
  if(!list.length){
    var empty=document.createElement("p");
    empty.className="muted"; empty.textContent=t("galleryEmpty");
    host.appendChild(empty);
    return;
  }
  var gallery=document.createElement("div"); gallery.className="gallery";
  list.slice().reverse().forEach(function(rec){
    var card=document.createElement("div"); card.className="creation";
    card.dataset.creation=rec.id;
    card.appendChild(creationPreview(rec));
    var meta=document.createElement("div"); meta.className="creation-meta";
    var game=catalogGame(rec.game);
    var when="";
    try{
      var atDate=new Date(rec.at);
      if(!isNaN(atDate.getTime()))
        when=atDate.toLocaleDateString(lang==="sk"?"sk-SK":"cs-CZ");
    }catch(e){}
    meta.textContent=(game?game.name[lang]:rec.game)+
      (rec.variation?" · "+variationName(rec.game,rec.variation):"")+
      (when?" · "+when:"");
    card.appendChild(meta);
    var del=document.createElement("button");
    del.type="button"; del.className="btn danger";
    del.textContent=t("creationDelete");
    del.addEventListener("click",function(){
      if(!requireParent()) return;
      deleteCreation(rec.id); renderCreations();
      parentNote(t("creationDeleted"),true);
    });
    card.appendChild(del);
    gallery.appendChild(card);
  });
  host.appendChild(gallery);
}
