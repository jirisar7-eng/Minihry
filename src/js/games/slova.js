/* Samovy minihry 0.13.0 — hra Skládání slov (modul, skládá scripts/build.js). */
/* CH je v češtině i slovenštině jedno písmeno, ne C+H. */
function splitLetters(word){
  var out=[],i=0;
  while(i<word.length){
    if((word[i]==="c"||word[i]==="C")&&
       (word[i+1]==="h"||word[i+1]==="H")){
      out.push(word.slice(i,i+2)); i+=2;
    }else{ out.push(word[i]); i++; }
  }
  return out;
}
function wordParts(entry,language,mode){
  if(mode==="letters") return splitLetters(entry.word[language]);
  return entry.syllables[language].slice();
}
function makeWordRound(varId,language,mode,distractors,used){
  var pool=(WORD_SETS[varId]||WORD_SETS.ZVIRATA).filter(function(e){
    var parts=wordParts(e,language,mode);
    /* Slabikový režim potřebuje aspoň 2 slabiky, písmenkový slovo
       do 7 písmen, ať se dlaždice vejdou na obrazovku. */
    if(mode==="syllables"&&parts.length<2) return false;
    if(mode==="letters"&&(parts.length<3||parts.length>7)) return false;
    return !(used||[]).some(function(u){ return u===e; });
  });
  var entry=pick(pool);
  var parts=wordParts(entry,language,mode);
  /* Rušivé dílky nejsou součástí slova, takže jiná správná
     sestava nevznikne. */
  var extraPool=mode==="letters"
    ? "aeioumnprstvlk".split("")
    : ["ma","pa","ko","ra","lo","na","ta","mi","so","va"];
  var extra=shuffle(extraPool.filter(function(x){
    return parts.indexOf(x)===-1; })).slice(0,distractors||0);
  var tiles=shuffle(parts.concat(extra));
  if(tiles.length>1&&tiles.slice(0,parts.length).join("")===parts.join(""))
    tiles.reverse();
  return {entry:entry,parts:parts,tiles:tiles};
}
function gameSlova(){
  var round=0,total=4,used=[];
  function mode(){
    if(settings.fewerObjects||diffLevel()<0||age!=="6-9")
      return "syllables";
    return "letters";
  }
  function next(){
    if(round>=total){ finish(t("doneSlova")); return; }
    setDots(round,total); feedback("");
    setTask(t("slovaTask"));
    var distractors=settings.fewerObjects||diffLevel()<0?0:
      (age==="6-9"||diffLevel()>0?2:1);
    var r=makeWordRound(currentVariation,lang,mode(),distractors,used);
    used.push(r.entry);
    var placed=0;
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<span class="emoji" role="img" aria-label="'+
      r.entry.word[lang]+'">'+r.entry.emoji+
      '</span><div class="pair-caption">'+r.entry.word[lang]+"</div>";
    body.appendChild(pic);
    var slots=document.createElement("div"); slots.className="word-slots";
    var slotEls=r.parts.map(function(){
      var s=document.createElement("span"); s.className="word-slot";
      s.textContent="·"; slots.appendChild(s); return s;
    });
    body.appendChild(slots);
    var tray=document.createElement("div"); tray.className="word-tiles";
    r.tiles.forEach(function(part){
      var b=document.createElement("button");
      b.type="button"; b.className="word-tile";
      b.textContent=part.toUpperCase();
      b.dataset.part=part;
      b.setAttribute("aria-label",part);
      b.addEventListener("click",function(){
        if(lock||b.disabled) return;
        if(part===r.parts[placed]){
          b.disabled=true; focusAfterDisable(b); b.classList.add("used");
          slotEls[placed].textContent=part.toUpperCase();
          slotEls[placed].classList.add("filled");
          placed++; recordResult(true);
          if(placed>=r.parts.length){
            lock=true;
            var why=tf("slovaWhy",{word:r.entry.word[lang].toUpperCase(),
              parts:r.entry.syllables[lang].join("-")});
            feedback(why,true);
            if(settings.autoRead) speak(why);
            var tools=toolRow(body);
            var nextBtn=addToolBtn(tools,t("worldNext"),function(){
              lock=false; round++; next();
            },"finish");
            nextBtn.classList.add("world-next");
            if(nextBtn.focus) nextBtn.focus();
          }else{
            feedback(t("slovaGood"),true);
          }
        }else{
          if(b.dataset.triedStep!==String(placed)){
            b.dataset.triedStep=String(placed); recordResult(false);
          }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      tray.appendChild(b);
    });
    body.appendChild(tray);
  }
  next();
}
