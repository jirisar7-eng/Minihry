/* Samovy minihry 0.13.0 — PIN: obrazovka a klávesnice (modul, skládá scripts/build.js). */
function pinTitles(){
  if(pinMode==="setup") return [t("pinSetupTitle"),t("pinSetupSub")];
  if(pinMode==="confirm"||pinMode==="changeConfirm") return [t("pinConfirmTitle"),t("pinConfirmSub")];
  if(pinMode==="change") return [t("pinChangeTitle"),t("pinChangeSub")];
  return [t("pinEnterTitle"),t("pinEnterSub")];
}
function updatePinTexts(){
  var titles=pinTitles();
  $("pin-title").textContent=titles[0];
  $("pin-sub").textContent=titles[1];
  $("pin-sam").src=SAM_HEAD;
  $("pin-forgot").classList.toggle("hidden", pinMode!=="enter");
  renderPinDots();
  renderKeypad();
  if(Date.now()<pinLockedUntil) startPinLockCountdown();
}
function renderPinDots(){
  var dots=$("pin-dots").children;
  for(var i=0;i<4;i++) dots[i].classList.toggle("full", i<pinBuffer.length);
}
function pinMessage(msg,ok){
  var m=$("pin-msg");
  m.textContent=msg||"";
  m.className="pin-msg"+(ok?" ok":"");
}
function renderKeypad(){
  var pad=$("keypad"); pad.innerHTML="";
  var locked=Date.now()<pinLockedUntil;
  ["1","2","3","4","5","6","7","8","9","","0","⌫"].forEach(function(key){
    var b=document.createElement("button");
    b.type="button"; b.className="key"+(key==="⌫"?" wide":"");
    b.textContent=key;
    if(key===""){ b.disabled=true; b.style.visibility="hidden"; }
    if(key==="⌫") b.setAttribute("aria-label",t("pinDeleteLabel"));
    b.disabled = locked || key==="";
    b.addEventListener("click",function(){ pinKey(key); });
    pad.appendChild(b);
  });
}
function openPin(mode){
  pinMode=mode; pinBuffer=""; pinFirst="";
  $("pin-reset-box").classList.add("hidden");
  pinMessage("");
  updatePinTexts();
  show("pin");
}
function openParentGate(){
  clearParentAuth();
  /* Poškozený PIN záznam není „žádný PIN“: vede na zadání PINu
     a reset se smazáním dat, ne na nastavení nového bez smazání
     (A2-P14). Nastavení jen když klíč opravdu chybí. */
  if(storedPinRaw()!==null) openPin("enter");
  else openPin("setup");
}
function pinKey(key){
  if(Date.now()<pinLockedUntil) return;
  pinMessage("");
  if(key==="⌫"){ pinBuffer=pinBuffer.slice(0,-1); renderPinDots(); return; }
  if(pinBuffer.length>=4) return;
  pinBuffer+=key; renderPinDots();
  if(pinBuffer.length===4){
    var entered=pinBuffer;
    setTimeout(function(){ pinComplete(entered); },180);
  }
}
function pinComplete(entered){
  if(pinMode==="setup"||pinMode==="change"){
    pinFirst=entered; pinBuffer="";
    pinMode=(pinMode==="setup")?"confirm":"changeConfirm";
    updatePinTexts(); return;
  }
  if(pinMode==="confirm"||pinMode==="changeConfirm"){
    var wasChange=(pinMode==="changeConfirm");
    if(entered!==pinFirst){
      pinBuffer=""; pinFirst="";
      pinMode=wasChange?"change":"setup";
      updatePinTexts(); pinMessage(t("pinMismatch")); return;
    }
    /* Nastavení nesmí přepsat PIN, který mezitím vznikl jinde;
       změna vyžaduje platnou rodičovskou relaci. */
    if(!wasChange&&storedPinRaw()!==null){ openPin("enter"); return; }
    if(wasChange&&!requireParent()){ openParentGate(); return; }
    savePin(entered).then(function(){
      pinBuffer=""; pinFirst=""; clearPinLock();
      setParentAuthed(storedPin());
      show("parent"); renderParent();
      parentNote(wasChange?t("pPinChanged"):"",true);
    });
    return;
  }
  /* enter: poškozený záznam se chová jako špatný PIN, cesta ven
     je jen reset se smazáním dat (Zapomněl jsem PIN). */
  var rec=storedPin();
  if(!rec){
    pinBuffer=""; renderPinDots();
    pinFails++;
    if(pinFails>=3){
      pinFails=0;
      pinLockedUntil=Date.now()+20000;
      savePinLock(); renderKeypad(); startPinLockCountdown();
    }else{
      savePinLock();
      pinMessage(t("pinWrong"));
    }
    return;
  }
  verifyPin(entered,rec).then(function(okPin){
    pinBuffer=""; renderPinDots();
    if(okPin){
      clearPinLock();
      /* Migrace starého záznamu na PBKDF2 (v2) po správném PINu.
         Když přepis selže, zůstává starý záznam a vstup platí dál. */
      var enter=function(){
        setParentAuthed(storedPin()||rec);
        show("parent"); renderParent(); parentNote("");
      };
      if(rec.v===2) enter();
      else savePin(entered).then(enter,enter);
    }else{
      pinFails++;
      if(pinFails>=3){
        pinFails=0;
        pinLockedUntil=Date.now()+20000;
        savePinLock();
        renderKeypad();
        startPinLockCountdown();
      }else{
        savePinLock();
        pinMessage(t("pinWrong"));
      }
    }
  });
}
