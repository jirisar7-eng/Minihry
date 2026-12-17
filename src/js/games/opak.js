/* Samovy minihry 0.13.0 — hra Najdi opak (modul, skládá scripts/build.js). */
/* ---------- Najdi opak: dvojice slov s obrázky ---------- */
/* Variace = jedna dvojice opačných slov; příklady [emoji, strana]
   ukazují obě strany. Zadání vždy říká slovo, odpověď je jeho opak. */
var OPAK_SETS={
  "VELKY-MALY":{words:{cs:["velký","malý"],sk:["veľký","malý"]},
    examples:[["🐘",0],["🦒",0],["🐳",0],["🐭",1],["🐜",1],["🐞",1]]},
  "DEN-NOC":{words:{cs:["den","noc"],sk:["deň","noc"]},
    examples:[["☀️",0],["🌅",0],["🐓",0],["🌙",1],["🦉",1],["⭐",1]]},
  "HORKY-STUDENY":{words:{cs:["horký","studený"],sk:["horúci","studený"]},
    examples:[["🔥",0],["🍲",0],["☀️",0],["❄️",1],["🧊",1],["⛄",1]]},
  "RYCHLY-POMALY":{words:{cs:["rychlý","pomalý"],sk:["rýchly","pomalý"]},
    examples:[["🐇",0],["🚗",0],["✈️",0],["🐢",1],["🐌",1],["🐛",1]]},
  "NAHORE-DOLE":{words:{cs:["nahoře","dole"],sk:["hore","dole"]},
    examples:[["☁️",0],["🎈",0],["🦅",0],["🐜",1],["🪨",1],["🐌",1]]},
  "OTEVRENY-ZAVRENY":{words:{cs:["otevřený","zavřený"],
      sk:["otvorený","zatvorený"]},
    examples:[["🫘",0],["☂️",0],["🪟",0],["🫚",1],["🌂",1],["🔒",1]]},
  "PLNY-PRAZDNY":{words:{cs:["plný","prázdný"],sk:["plný","prázdny"]},
    examples:[["🔋",0],["🥛",0],["🫃",0],["🪫",1],["🫄",1],["🧺",1]]},
  "SVETLY-TMAVY":{words:{cs:["světlý","tmavý"],sk:["svetlý","tmavý"]},
    examples:[["💡",0],["☀️",0],["⚪",0],["🌑",1],["🌙",1],["⚫",1]]},
  "DLOUHY-KRATKY":{words:{cs:["dlouhý","krátký"],sk:["dlhý","krátky"]},
    examples:[["🐍",0],["🫆",0],["🛤️",0],["🫅",1],["🧤",1],["🐛",1]]},
  "MOKRY-SUCHY":{words:{cs:["mokrý","suchý"],sk:["mokrý","suchý"]},
    examples:[["💧",0],["☔",0],["🌊",0],["☀️",1],["🏜️",1],["🍂",1]]},
  "TEZKY-LEHKY":{words:{cs:["těžký","lehký"],sk:["ťažký","ľahký"]},
    examples:[["🪨",0],["🐘",0],["🧱",0],["🪶",1],["🎈",1],["🍂",1]]},
  "VYSOKY-NIZKY":{words:{cs:["vysoký","nízký"],sk:["vysoký","nízky"]},
    examples:[["🦒",0],["🌲",0],["🏠",0],["🐜",1],["🍄",1],["🐢",1]]}
};
function makeOpakRound(varId,example,count){
  var set=OPAK_SETS[varId]||OPAK_SETS["VELKY-MALY"];
  var side=example[1];
  var prompt={emoji:example[0],
    word:{cs:set.words.cs[side],sk:set.words.sk[side]}};
  var correct={word:{cs:set.words.cs[1-side],sk:set.words.sk[1-side]},
    correct:true};
  var same={word:prompt.word,correct:false};
  var others=Object.keys(OPAK_SETS).filter(function(k){ return k!==varId; });
  var otherSet=OPAK_SETS[pick(others)];
  var other={word:{cs:otherSet.words.cs[side],sk:otherSet.words.sk[side]},
    correct:false};
  var options=[correct,same];
  if(count>2) options.push(other);
  return {prompt:prompt,correct:correct,options:shuffle(options)};
}
function gameOpak(){
  var set=OPAK_SETS[currentVariation]||OPAK_SETS["VELKY-MALY"];
  var examples=sample(set.examples,Math.min(5,set.examples.length));
  var round=0,total=examples.length;
  function next(){
    if(round>=total){ finish(t("doneOpak")); return; }
    setDots(round,total); feedback("");
    var r=makeOpakRound(currentVariation,examples[round],optionCount());
    setTask(tf("opakTask",{x:r.prompt.word[lang]}));
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML='<span class="emoji" aria-hidden="true">'+
      r.prompt.emoji+'</span><div class="word">'+r.prompt.word[lang]+"</div>";
    body.appendChild(pic);
    var wrap=document.createElement("div"); wrap.className="choices";
    r.options.forEach(function(opt){
      var b=document.createElement("button");
      b.type="button"; b.className="choice world";
      b.innerHTML='<span class="choice-word">'+opt.word[lang]+"</span>";
      b.setAttribute("aria-label",opt.word[lang]);
      b.addEventListener("click",function(){
        if(lock) return;
        if(opt.correct){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          var why=showWhy(body,tf("opakWhy",{x:r.prompt.word[lang],
            y:r.correct.word[lang]}));
          if(settings.autoRead) speak(why.textContent);
          var tools=toolRow(body);
          var nextBtn=addToolBtn(tools,t("worldNext"),function(){
            lock=false; round++; next();
          },"finish");
          nextBtn.classList.add("world-next");
          if(nextBtn.focus) nextBtn.focus();
        }else{
          if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
          b.classList.add("wrong"); feedback(t("tryAgain"),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      wrap.appendChild(b);
    });
    body.appendChild(wrap);
  }
  next();
}
