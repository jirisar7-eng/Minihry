/* Samovy minihry 0.13.0 — PIN: obrazovka a klávesnice (modul, skládá scripts/build.js). */
function pinTitles(){
  if(pinMode==="setup") return [t("pinSetupTitle"),t("pinSetupSub")];
  if(pinMode==="confirm"||pinMode==="changeConfirm"||pinMode==="recoverConfirm") return [t("pinConfirmTitle"),t("pinConfirmSub")];
  if(pinMode==="change"||pinMode==="recover") return [t("pinChangeTitle"),t("pinChangeSub")];
  if(pinMode==="profileSwitch") return [t("pinProfileTitle"),t("pinProfileSub")];
  return [t("pinEnterTitle"),t("pinEnterSub")];
}
function updatePinTexts(){
  var titles=pinTitles();
  $("pin-title").textContent=titles[0];
  $("pin-sub").textContent=titles[1];
  $("pin-sam").src=SAM_HEAD;
  $("pin-forgot").classList.toggle("hidden",
    pinMode!=="enter" && pinMode!=="profileSwitch");
  renderPinDots();
  renderKeypad();
  if(Date.now()<pinLockedUntil) startPinLockCountdown();
}
function renderPinDots(){
  var dots=$("pin-dots").children;
  for(var i=0;i<4;i++) dots[i].classList.toggle("full", i<pinBuffer.length);
  liveSet($("pin-live"),tf("pinDigits",{n:pinBuffer.length}));
}
function pinMessage(msg,ok){
  var m=$("pin-msg");
  liveSet(m,msg||"");
  m.className="pin-msg"+(ok?" ok":"");
}
function renderKeypad(){
  var pad=$("keypad");
  var activeKey=document.activeElement && document.activeElement.dataset ?
    document.activeElement.dataset.pinKey : null;
  pad.innerHTML="";
  var locked=Date.now()<pinLockedUntil;
  ["1","2","3","4","5","6","7","8","9","","0","⌫"].forEach(function(key){
    var b=document.createElement("button");
    b.type="button"; b.className="key"+(key==="⌫"?" wide":"");
    b.textContent=key; b.dataset.pinKey=key;
    b.dataset.focusKey="pinkey:"+key;
    if(key===""){ b.disabled=true; b.style.visibility="hidden";
      b.setAttribute("aria-hidden","true"); b.tabIndex=-1; }
    if(key==="⌫") b.setAttribute("aria-label",t("pinDeleteLabel"));
    b.disabled = locked || pinBusy || key==="";
    b.addEventListener("click",function(){ pinKey(key); });
    pad.appendChild(b);
  });
  if(activeKey && document.activeElement===document.body){
    var again=pad.querySelector('[data-pin-key="'+activeKey+'"]');
    if(again && !again.disabled) focusEl(again);
  }
}
/* Fyzická klávesnice na PIN obrazovce: číslice, Backspace, Escape. */
document.addEventListener("keydown",function(ev){
  if(!screenVisible("pin")) return;
  if(ev.metaKey||ev.ctrlKey||ev.altKey) return;
  if(/^[0-9]$/.test(ev.key)){ ev.preventDefault(); pinKey(ev.key); }
  else if(ev.key==="Backspace"){ ev.preventDefault(); pinKey("⌫"); }
  else if(ev.key==="Escape"){ ev.preventDefault(); $("pin-back").click(); }
});
function openPin(mode){
  pinMode=mode; pinBuffer=""; pinFirst="";
  $("pin-reset-box").classList.add("hidden");
  if($("pin-recover-box")) $("pin-recover-box").classList.add("hidden");
  pinMessage("");
  updatePinTexts();
  show("pin");
}
function openParentArea(){
  parentPage = null;
  show("parent");
  renderParent();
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
  if(pinBusy||Date.now()<pinLockedUntil) return;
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
  if(pinMode==="setup"||pinMode==="change"||pinMode==="recover"){
    pinFirst=entered; pinBuffer="";
    pinMode=(pinMode==="setup")?"confirm"
      :(pinMode==="recover")?"recoverConfirm":"changeConfirm";
    updatePinTexts(); return;
  }
  if(pinMode==="confirm"||pinMode==="changeConfirm"||
     pinMode==="recoverConfirm"){
    var wasChange=(pinMode==="changeConfirm");
    var wasRecover=(pinMode==="recoverConfirm");
    if(entered!==pinFirst){
      pinBuffer=""; pinFirst="";
      pinMode=wasRecover?"recover":wasChange?"change":"setup";
      updatePinTexts(); pinMessage(t("pinMismatch")); return;
    }
    /* Nastavení nesmí přepsat PIN, který mezitím vznikl jinde;
       změna vyžaduje platnou rodičovskou relaci. Obnova přes
       účet (0.19.8) přepisuje PIN až po čerstvém přihlášení
       e-mail+heslo a platné session účtu. */
    if(!wasChange&&!wasRecover&&storedPinRaw()!==null){
      openPin("enter"); return; }
    if(wasChange&&!requireParent()){ openParentGate(); return; }
    if(wasRecover&&!(typeof idLoggedIn==="function"&&idLoggedIn())){
      openPin("enter"); return; }
    pinBusy=true; renderKeypad();
    savePin(entered).then(function(){
      pinBusy=false;
      pinBuffer=""; pinFirst=""; clearPinLock();
      setParentAuthed(storedPin());
      show("parent");
      if(pendingParentPage!==null){ parentPage=pendingParentPage;
        pendingParentPage=null; }
      renderParent();
      parentNote(wasRecover?t("pIdPinRecoverDone")
        :wasChange?t("pPinChanged"):"",true);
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
  pinBusy=true; renderKeypad();
  verifyPin(entered,rec).then(function(okPin){
    pinBusy=false;
    pinBuffer=""; renderPinDots();
    if(okPin){
      clearPinLock();
      /* Migrace starého záznamu na PBKDF2 (v2) po správném PINu.
         Když přepis selže, zůstává starý záznam a vstup platí dál. */
      var enter=function(){
        if(pinMode==="profileSwitch"){
          /* Správný PIN jen přepne profil, rodičovskou relaci
             neotevírá (0.16.7). */
          var targetId=pendingProfileSwitchId;
          pendingProfileSwitchId=null;
          if(targetId) switchProfile(targetId);
          show("home"); renderHome();
          return;
        }
        setParentAuthed(storedPin()||rec);
        show("parent");
        if(pendingParentPage!==null){ parentPage=pendingParentPage;
          pendingParentPage=null; }
        renderParent(); parentNote("");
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
        renderKeypad();
      }
    }
  });
}
