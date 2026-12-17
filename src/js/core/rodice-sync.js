/* Samovy minihry 0.13.0 — rodičovská část: hlášky a synchronizační ID (modul, skládá scripts/build.js). */
/* ================= Rodičovská část ================= */
function parentNote(msg,ok){
  var n=$("parent-note");
  liveSet(n,msg||"");
  n.className="parent-note"+(ok?" ok":"");
  var m=$("id-note");
  if(m){ liveSet(m,msg||""); m.className=n.className; }
}
/* Synchronizace: jen lokální příprava ID, žádná serverová část */
function newUuid(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,function(c){
    var r=Math.random()*16|0, v=c==="x"?r:(r&0x3|0x8);
    return v.toString(16);
  });
}
function shortId(id){
  if(!id) return "";
  var parts=id.split("-");
  return parts.slice(0,3).join("-")+"-"+parts[3].slice(0,8)+"…";
}
function validSyncId(v,prefix){
  var re=new RegExp("^"+prefix+
    "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-"+
    "[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$");
  return typeof v==="string"&&re.test(v);
}
function renderSyncIds(){
  var fam=storeGet("samovy-minihry-family-id",null);
  var dev=storeGet("samovy-minihry-device-id",null);
  var has=validSyncId(fam,"SYN-MINIHY-FAMILY-")&&
    validSyncId(dev,"SYN-MINIHY-DEVICE-");
  $("sync-ids").classList.toggle("hidden",!has);
  $("sync-create").classList.toggle("hidden",has);
  $("sync-copy-family").classList.toggle("hidden",!has);
  $("sync-copy-device").classList.toggle("hidden",!has);
  if(has){
    $("sync-family-id").textContent=shortId(fam);
    $("sync-family-id").title=fam;
    $("sync-device-id").textContent=shortId(dev);
    $("sync-device-id").title=dev;
  }
}
function copyText(text){
  function done(){ parentNote(t("pSyncCopied"),true); }
  function fail(){ parentNote(t("pSyncCopyFail"),false); }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(fail);
  }else{
    try{
      var ta=document.createElement("textarea");
      ta.value=text; document.body.appendChild(ta);
      ta.select(); document.execCommand("copy");
      document.body.removeChild(ta); done();
    }catch(e){ fail(); }
  }
}
$("sync-create").addEventListener("click",function(){
  if(!requireParent()) return;
  if(!validSyncId(storeGet("samovy-minihry-family-id",null),
      "SYN-MINIHY-FAMILY-"))
    storeSet("samovy-minihry-family-id","SYN-MINIHY-FAMILY-"+newUuid());
  if(!validSyncId(storeGet("samovy-minihry-device-id",null),
      "SYN-MINIHY-DEVICE-"))
    storeSet("samovy-minihry-device-id","SYN-MINIHY-DEVICE-"+newUuid());
  renderSyncIds();
});
$("sync-copy-family").addEventListener("click",function(){
  if(!requireParent()) return;
  var v=storeGet("samovy-minihry-family-id","");
  if(validSyncId(v,"SYN-MINIHY-FAMILY-")) copyText(v);
});
$("sync-copy-device").addEventListener("click",function(){
  if(!requireParent()) return;
  var v=storeGet("samovy-minihry-device-id","");
  if(validSyncId(v,"SYN-MINIHY-DEVICE-")) copyText(v);
});
