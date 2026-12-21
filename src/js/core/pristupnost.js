/* Samovy minihry 0.13.0 — přístupnost a vykreslení nastavení (modul, skládá scripts/build.js). */
function systemReduceMotion(){
  try{
    return !!(window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }catch(e){ return false; }
}
function applySettings(){
  document.body.classList.toggle("calm", !!settings.calm);
  document.body.classList.toggle("big-text", !!settings.bigText);
  document.body.classList.toggle("reduce-motion",
    !!settings.reduceMotion || systemReduceMotion());
  document.body.classList.toggle("fewer-objects", !!settings.fewerObjects);
  var sb=$("speak-btn");
  if(sb){
    /* Viditelný popisek vedle ikony: název pro hlasové
       ovládání začíná viditelným textem (0.16.8). */
    sb.innerHTML = '<span aria-hidden="true">' +
      (settings.sound ? "🔊" : "🔇") + '</span> <span>' +
      t("speakShort") + "</span>";
    sb.setAttribute("aria-label",
      settings.sound ? t("speakTask") : t("speakTaskOff"));
  }
  if(!settings.sound){ stopSpeech();
    if(typeof stopSounds==="function") stopSounds(); }
}
function renderSettings(){
  return withFocusRestore(function(){ renderSettingsInner(); });
}
function renderSettingsInner(){
  var groups={sound:$("parent-sound-settings"),
              access:$("parent-access-settings"),
              adapt:$("parent-adapt-settings"),
              creations:$("parent-creations-settings"),
              profiles:$("parent-profiles-settings")};
  Object.keys(groups).forEach(function(g){ if(groups[g]) groups[g].innerHTML=""; });
  SETTING_DEFS.forEach(function(def){
    var host=groups[def.group]; if(!host) return;
    var row=document.createElement("div"); row.className="toggle-row";
    var text=document.createElement("span");
    var name=document.createElement("span"); name.textContent=t(def.label);
    var note=document.createElement("small");
    note.className="muted"; note.style.display="block";
    note.style.fontWeight="600"; note.textContent=t(def.note);
    text.appendChild(name); text.appendChild(note);
    var btn=document.createElement("button");
    btn.type="button"; btn.dataset.setting=def.key;
    btn.dataset.focusKey="setting:"+def.key;
    btn.className="toggle"+(settings[def.key]?" on":"");
    btn.textContent=settings[def.key]?t("gameOn"):t("gameOff");
    btn.setAttribute("aria-pressed", settings[def.key]?"true":"false");
    btn.setAttribute("aria-label",
      (settings[def.key]?t("gameOn"):t("gameOff")) + ": " + t(def.label));
    btn.addEventListener("click",function(){
      if(def.group!=="sound" && def.group!=="access" &&
         !requireParent()) return;
      settings[def.key]=!settings[def.key];
      /* Přístupnost patří aktivnímu profilu (0.16.10). */
      if(def.group==="access" && typeof activeProfile==="function"){
        var ap=activeProfile();
        if(ap){ ap.data.access=currentAccess(); saveProfiles(); }
      }
      saveSettings(); applySettings(); renderSettings(); renderHome();
    });
    row.appendChild(text); row.appendChild(btn); host.appendChild(row);
  });
}

/* Předčítání: jen výstup přes speechSynthesis, žádný mikrofon ani
   nahrávání. Bez hlasu / bez speechSynthesis tiše vrátí false a hra
   běží dál s textem. Hlas se vybírá podle jazyka (cs/sk). */
