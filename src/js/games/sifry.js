/* Samovy minihry 0.13.0 — hra Tajné šifry (modul, skládá scripts/build.js). */
/* ---------- Tajné šifry: obrázková a písmenná šifra s klíčem ---------- */
var SIFRY_THEMES={
  "ZVIRATA-OBRAZKY":{set:"ZVIRATA",mode:"picture"},
  "ZVIRATA-PISMENA":{set:"ZVIRATA",mode:"letter"},
  "JIDLO-OBRAZKY":{set:"JIDLO",mode:"picture"},
  "JIDLO-PISMENA":{set:"JIDLO",mode:"letter"},
  "PRIRODA-OBRAZKY":{set:"PRIRODA",mode:"picture"},
  "PRIRODA-PISMENA":{set:"PRIRODA",mode:"letter"},
  "DOPRAVA-OBRAZKY":{set:"DOPRAVA",mode:"picture"},
  "DOPRAVA-PISMENA":{set:"DOPRAVA",mode:"letter"},
  "DOMOV-OBRAZKY":{set:"DOMOV",mode:"picture"},
  "DOMOV-PISMENA":{set:"DOMOV",mode:"letter"},
  "ZELENINA-OBRAZKY":{set:"ZELENINA",mode:"picture"},
  "SPORT-PISMENA":{set:"SPORT",mode:"letter"}
};
var SIFRY_SYMBOLS=["⭐","🌙","☀️","🍎","🐶","🐱","🌸","🍄","🚗","⚽","🎈","🔔","🍓","🦋","🐢","🌻"];
var SIFRY_LETTERS="ABCDEFGHJKLMNPRSTUVXYZ".split("");
function makeCipherRound(varId,language,distractors,used,minLen,maxLen){
  var theme=SIFRY_THEMES[varId]||SIFRY_THEMES["ZVIRATA-OBRAZKY"];
  var pool=(WORD_SETS[theme.set]||WORD_SETS.ZVIRATA).filter(function(e){
    var w=e.word[language];
    return splitLetters(w).length>=(minLen||3)&&
      splitLetters(w).length<=(maxLen||6)&&
      !(used||[]).some(function(u){ return u===e; });
  });
  if(!pool.length)
    pool=(WORD_SETS[theme.set]||WORD_SETS.ZVIRATA).filter(function(e){
      var n=splitLetters(e.word[language]).length;
      return n>=3&&n<=6; });
  var entry=pick(pool);
  var word=entry.word[language];
  var letters=splitLetters(word);
  var distinct=[];
  letters.forEach(function(ch){
    if(distinct.indexOf(ch)===-1) distinct.push(ch); });
  /* Klíč: každý znak patří právě jednomu písmenu a naopak, takže
     rozluštění je jednoznačné. Písmenná šifra nikdy nepoužije
     totéž písmeno, které skrývá. */
  var key={},symbols;
  if(theme.mode==="picture"){
    symbols=sample(SIFRY_SYMBOLS,distinct.length);
  }else{
    symbols=shuffle(SIFRY_LETTERS.filter(function(ch){
      return distinct.every(function(d){ return d.toUpperCase()!==ch; });
    })).slice(0,distinct.length);
  }
  distinct.forEach(function(ch,i){ key[ch]=symbols[i]; });
  var extraPool="aeioumnprstvlk".split("").filter(function(ch){
    return letters.indexOf(ch)===-1; });
  var extra=shuffle(extraPool).slice(0,distractors||0);
  return {entry:entry,word:word,letters:letters,mode:theme.mode,
          key:key,sequence:letters.map(function(ch){ return key[ch]; }),
          tiles:shuffle(letters.concat(extra))};
}
function gameSifry(){
  var round=0,total=4,used=[];
  function next(){
    if(round>=total){ finish(t("doneSifry")); return; }
    setDots(round,total); feedback("");
    var easy=settings.fewerObjects||diffLevel()<0;
    var r=makeCipherRound(currentVariation,lang,easy?1:2,used,
      diffLevel()>0&&!easy?5:3,easy?4:6);
    used.push(r.entry);
    setTask(t(r.mode==="picture"?"sifryTaskPicture":"sifryTaskLetter"));
    var body=$("game-body"); body.innerHTML="";
    var seq=document.createElement("div"); seq.className="cipher-seq";
    var slots=r.sequence.map(function(sym){
      var slot=document.createElement("div"); slot.className="cipher-slot";
      slot.innerHTML='<span class="cipher-sym">'+sym+"</span>"+
        '<span class="cipher-letter"></span>';
      seq.appendChild(slot);
      return slot;
    });
    body.appendChild(seq);
    var keyBox=document.createElement("div"); keyBox.className="cipher-key";
    var keyTitle=document.createElement("div");
    keyTitle.className="cipher-key-title"; keyTitle.textContent=t("sifryKey");
    keyBox.appendChild(keyTitle);
    shuffle(Object.keys(r.key)).forEach(function(ch){
      var card=document.createElement("div"); card.className="cipher-key-card";
      card.innerHTML=r.key[ch]+"<small>= "+ch+"</small>";
      keyBox.appendChild(card);
    });
    body.appendChild(keyBox);
    var tiles=document.createElement("div"); tiles.className="word-tiles";
    var step=0;
    r.tiles.forEach(function(ch){
      var b=document.createElement("button");
      b.type="button"; b.className="word-tile cipher-tile";
      b.textContent=ch;
      b.setAttribute("aria-label",tf("sifryTile",{x:ch}));
      b.addEventListener("click",function(){
        if(lock||b.disabled) return;
        if(ch===r.letters[step]){
          b.disabled=true; focusAfterDisable(b); b.classList.add("used");
          slots[step].classList.add("filled");
          slots[step].querySelector(".cipher-letter").textContent=ch;
          step++; feedback(pick(t("praise")),true);
          if(step>=r.letters.length){
            lock=true; recordResult(true);
            var why=showWhy(body,tf("sifryWhy",{x:r.word,emoji:r.entry.emoji}));
            if(settings.autoRead) speak(why.textContent);
            var tools=toolRow(body);
            var nextBtn=addToolBtn(tools,t("worldNext"),function(){
              lock=false; round++; next();
            },"finish");
            nextBtn.classList.add("world-next");
            if(nextBtn.focus) nextBtn.focus();
          }
        }else{
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      tiles.appendChild(b);
    });
    body.appendChild(tiles);
  }
  next();
}
