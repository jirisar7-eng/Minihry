/* Samovy minihry 0.13.0 — PIN: pauza po špatných pokusech (modul, skládá scripts/build.js). */
/* ================= PIN =================
   PIN se nikdy neukládá čitelně: v localStorage je jen sůl a
   PBKDF2-HMAC-SHA256 hash (crypto.subtle, záložně vlastní
   implementace; starý SHA-256 záznam se migruje, viz pin-hash.js).
   PIN se nikdy nesynchronizuje. */
var pinMode = "enter"; /* setup | confirm | enter | change | changeConfirm | profileSwitch | recover | recoverConfirm (0.19.8 obnova přes účet) */
var pendingProfileSwitchId = null; /* cíl přepnutí profilu za PINem (0.16.7) */
var pinBuffer = "";
var pinFirst = "";
var pinFails = 0;
var pinLockedUntil = 0;
var pinLockTimer = null;
var pinBusy = false; /* ověřování/ukládání běží: další klávesy ne */
/* Pauza po špatných PINech přežije i znovuotevření aplikace:
   počet chyb a konec pauzy se ukládají lokálně (samotný PIN ne). */
(function(){
  var lock=storeGetObj("samovy-minihry-pin-lock");
  var fails=backupInt(lock.fails,1000);
  pinFails=(fails===null?0:fails);
  pinLockedUntil=(typeof lock.until==="number"&&isFinite(lock.until))
    ? lock.until : 0;
})();
function savePinLock(){
  storeSet("samovy-minihry-pin-lock",{fails:pinFails,until:pinLockedUntil});
}
function clearPinLock(){
  pinFails=0; pinLockedUntil=0;
  storeRemove("samovy-minihry-pin-lock");
}
function startPinLockCountdown(){
  if(pinLockTimer) clearInterval(pinLockTimer);
  var tick=function(){
    var left=Math.ceil((pinLockedUntil-Date.now())/1000);
    if(left<=0){
      clearInterval(pinLockTimer); pinLockTimer=null;
      pinLockedUntil=0; savePinLock();
      pinMessage(""); renderKeypad(); return;
    }
    pinMessage(tf("pinLocked",{n:left}));
  };
  tick();
  pinLockTimer=setInterval(tick,500);
}
