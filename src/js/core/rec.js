/* Samovy minihry 0.13.0 — předčítání (speechSynthesis) (modul, skládá scripts/build.js). */
function speak(text){
  if(!settings.sound || !text) return false;
  try{
    var synth=window.speechSynthesis;
    if(!synth || typeof SpeechSynthesisUtterance==="undefined") return false;
    synth.cancel();
    var u=new SpeechSynthesisUtterance(text);
    u.lang = lang==="sk" ? "sk-SK" : "cs-CZ";
    u.rate = 0.95;
    try{
      var voices=synth.getVoices ? synth.getVoices() : [];
      var prefix=lang==="sk" ? "sk" : "cs";
      var voice=voices.filter(function(v){
        return v.lang && v.lang.toLowerCase().indexOf(prefix)===0;
      })[0];
      if(voice) u.voice=voice;
    }catch(e){}
    synth.speak(u);
    return true;
  }catch(e){ return false; }
}
function stopSpeech(){
  try{
    if(window.speechSynthesis) window.speechSynthesis.cancel();
  }catch(e){}
}
function repeatTask(){
  /* Opakování zadání: text znovu na očích + hlas, když je zvuk zapnutý. */
  var box=$("hint-box");
  box.textContent=currentTaskText;
  box.classList.remove("hidden");
  speak(currentTaskText);
}
