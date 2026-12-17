/* Samovy minihry 0.16.0 — fokus a živé hlášky (modul).
   Pravidla: po změně obrazovky fokus na nadpis, po novém kole na
   zadání (jen když fokus jinak zmizel / byl na zadání), po překreslení
   zpět na ekvivalentní prvek, po zakázání dlaždice na další logický
   prvek. Živé hlášky se před zápisem vyčistí, aby odečítač oznámil
   i opakovaný stejný text; nadpis/zadání nejsou live (žádné dvojí
   oznamování). */
function focusEl(el){
  if(!el) return false;
  if(el.tabIndex<0 && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName))
    el.setAttribute("tabindex","-1");
  try{ el.focus({preventScroll:true}); }
  catch(e){ try{ el.focus(); }catch(e2){ return false; } }
  return document.activeElement===el;
}
function liveSet(el,msg){
  if(!el) return;
  el.textContent="";
  void el.offsetWidth; /* vynutit překreslení mezi vyčištěním a zápisem */
  el.textContent=msg||"";
}
function focusKeyOf(el){
  if(!el || el===document.body) return null;
  if(el.dataset && el.dataset.focusKey) return el.dataset.focusKey;
  if(el.id) return "id:"+el.id;
  if(el.dataset && el.dataset.setting) return "setting:"+el.dataset.setting;
  if(el.dataset && el.dataset.gameToggle) return "game:"+el.dataset.gameToggle;
  if(el.dataset && el.dataset.creationDelete)
    return "creation:"+el.dataset.creationDelete;
  if(el.dataset && el.dataset.lang) return "lang:"+el.dataset.lang;
  if(el.dataset && el.dataset.age && el.closest && el.closest("#parent-age-seg"))
    return "page:"+el.dataset.age;
  return null;
}
function findFocusKey(key){
  if(!key) return null;
  if(key.indexOf("id:")===0) return document.getElementById(key.slice(3));
  var all=document.querySelectorAll("[data-focus-key],[data-setting]," +
    "[data-game-toggle],[data-creation-delete],[data-lang]");
  for(var i=0;i<all.length;i++)
    if(focusKeyOf(all[i])===key) return all[i];
  if(key.indexOf("page:")===0)
    return document.querySelector(
      '#parent-age-seg button[data-age="'+key.slice(5)+'"]');
  return null;
}
/* Překreslení, které maže fokusovaný prvek: po něm fokus na
   ekvivalent; když ekvivalent zmizel (smazaná galerie), na další
   povolené tlačítko v téže oblasti, jinak na nadpis oblasti. */
function withFocusRestore(fn,fallbackEl){
  var active=document.activeElement;
  var key=focusKeyOf(active);
  var container=active && active.closest ?
    active.closest(".parent-card,#screen-parent,#game-body,section") : null;
  var result=fn();
  if(!key) return result;
  if(document.activeElement && document.activeElement!==document.body &&
     document.contains(document.activeElement)) return result;
  var next=findFocusKey(key);
  if(next && !next.disabled && !next.classList.contains("hidden")){
    focusEl(next); return result;
  }
  if(container && document.contains(container)){
    var btns=container.querySelectorAll(
      "button:not([disabled]),a[href],input:not([disabled])");
    for(var i=0;i<btns.length;i++){
      if(btns[i].offsetParent!==null || btns[i]===document.activeElement){
        focusEl(btns[i]); return result;
      }
    }
    var head=container.querySelector("h2,h3");
    if(head){ focusEl(head); return result; }
  }
  if(fallbackEl) focusEl(fallbackEl);
  return result;
}
/* Dlaždice se po použití zakáže (slova, šifry, tvary, příběh, den,
   pexeso): fokus nesmí spadnout na body — další povolený prvek
   v mřížce, jinak předchozí, jinak zadání. */
function focusAfterDisable(el){
  if(!el || document.activeElement!==el) return;
  var scope=(el.closest && (el.closest("#game-body")||el.parentNode)) ||
    document;
  var items=Array.prototype.slice.call(scope.querySelectorAll(
    "button:not([disabled]),a[href],input:not([disabled]),[tabindex='0']"))
    .filter(function(x){ return x!==el && !x.classList.contains("hidden"); });
  var all=Array.prototype.slice.call(scope.querySelectorAll("button,a,input"));
  var idx=all.indexOf(el);
  var after=items.filter(function(x){ return all.indexOf(x)>idx; })[0];
  var before=items.filter(function(x){ return all.indexOf(x)<idx; }).pop();
  focusEl(after||before||$("task-text"));
}
function roundDelay(base,spoken){
  if(settings.autoRead && settings.sound && spoken)
    return Math.max(base,Math.min(3200,700+String(spoken).length*55));
  return base;
}

var confirmReturnFocus=null;
function openConfirm(boxId){
  confirmReturnFocus=document.activeElement;
  var box=$(boxId); if(!box) return;
  box.classList.remove("hidden");
  focusEl(box);
}
function closeConfirm(boxId){
  var box=$(boxId); if(box) box.classList.add("hidden");
  if(confirmReturnFocus && document.contains(confirmReturnFocus) &&
     !confirmReturnFocus.classList.contains("hidden"))
    focusEl(confirmReturnFocus);
  confirmReturnFocus=null;
}
