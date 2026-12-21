/* Samovy minihry 0.13.0 — rodičovská relace a uložení PINu (modul, skládá scripts/build.js). */
var parentAuthed=false;
var parentAuthHash=null;
var parentAuthAt=0;
var PARENT_TIMEOUT_MS=10*60*1000;
function setParentAuthed(rec){
  parentAuthed=!!rec;
  parentAuthHash=rec?rec.hash:null;
  parentAuthAt=Date.now();
}
function clearParentAuth(){
  parentAuthed=false; parentAuthHash=null; parentAuthAt=0;
}
function requireParent(){
  if(!parentAuthed) return false;
  var rec=storedPin();
  if(!rec||rec.hash!==parentAuthHash||
     Date.now()-parentAuthAt>PARENT_TIMEOUT_MS){
    clearParentAuth();
    if(screenVisible("parent")){
      if(typeof parentPage!=="undefined") parentPage=null;
      if(typeof renderParent==="function") renderParent();
    }
    return false;
  }
  parentAuthAt=Date.now();
  return true;
}
function savePin(pin){
  var salt=newSalt();
  return hashPinPbkdf2(pin,salt,PIN_PBKDF2_ITER).then(function(hash){
    storeSet("samovy-minihry-pin",
      {v:2,algo:"pbkdf2-sha256",iter:PIN_PBKDF2_ITER,
       salt:salt,hash:hash});
  });
}
