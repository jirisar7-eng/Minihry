/* Samovy minihry 0.13.0 — hra Najdi rozdíl (modul, skládá scripts/build.js). */
/* ================= 9) Najdi rozdíl ================= */
function gameRozdil(){
  var SCENES={
    ZAHRADA:{bg:"linear-gradient(#DFF2EC,#F6EFD8)",items:["☀️","🌳","🌻","🦋","🐶","🌷","🍄","🐰","🌈"]},
    LES:{bg:"linear-gradient(#DCEFE2,#EFF6EC)",items:["🌲","🦉","🍄","🦊","🌿","🐿️","🌰","🦔","🌙"]},
    RYBNIK:{bg:"linear-gradient(#D9EEF9,#EAF7F1)",items:["☀️","🦆","🐟","🌿","🐸","⛵","🦢","🌻","☁️"]},
    OBLOHA:{bg:"linear-gradient(#DCEEFF,#FFF6DE)",items:["☀️","☁️","✈️","🎈","🦋","⭐","🌈","🕊️","🪁"]},
    FARMA:{bg:"linear-gradient(#FFF3D6,#EAF4DE)",items:["🏠","🐷","🐮","🐔","🌻","🚜","🐶","🌳","☀️"]},
    DOMOV:{bg:"linear-gradient(#FDEBE6,#FFF8EE)",items:["🏠","🛋️","🪴","📚","🕰️","🧸","🪟","🐱","💡"]},
    LOUKA:{bg:"linear-gradient(#FFF6DE,#EAF4DE)",items:["☀️","🌼","🦋","🐝","🐞","🌷","🐰","🌳","🌈"]},
    ZIMA:{bg:"linear-gradient(#EAF4FB,#FFFFFF)",items:["⛄","🌲","❄️","🧣","🧤","🐰","⭐","🏠","🌙"]},
    KUCHYN:{bg:"linear-gradient(#FFF3E2,#FDEBE6)",items:["🍎","🍞","🧀","🥛","🍽️","☕","🍳","🪴","🕰️"]},
    HRISTE:{bg:"linear-gradient(#DFF2EC,#FFF6DE)",items:["⚽","🛝","🌳","☀️","🧸","🎈","🚲","🌻","🦋"]},
    MORE:{bg:"linear-gradient(#D9EEF9,#FFF6DE)",items:["🌊","⛵","🐟","🦀","🐚","☀️","🏖️","🦆","🌈"]},
    PODZIM:{bg:"linear-gradient(#FFF3D6,#FDEBE6)",items:["🍂","🍄","🌰","🦔","🎃","🌳","☁️","🐿️","🍎"]}
  };
  var ALTS=["⭐","🎈","🍎","🦋","🌷","🐢","🍄","⚽","🌙","🐞"];
  var scene=SCENES[currentVariation]||SCENES.ZAHRADA;
  var positions=[[18,22],[50,18],[82,22],[18,52],[50,50],[82,52],[18,82],[50,84],[82,82]];
  var round=0,total=4;
  function diffCount(){
    if(settings.fewerObjects) return 1;
    var base=age==="2-4"?1:(age==="4-6"?(round%2?2:1):(round%2?3:2));
    return Math.max(1, Math.min(3, base+diffLevel()));
  }
  function next(){
    if(round>=total){ finish(t("doneRozdil")); return; }
    setDots(round,total); feedback("");
    var n=diffCount();
    setTask(n===1?t("rozdilTask"):tf("rozdilTaskMany",{n:n}));
    var diffIdx=sample(scene.items.map(function(_,i){return i;}),n);
    var changed={};
    var altPool=shuffle(ALTS.filter(function(a){
      return scene.items.indexOf(a)===-1; }));
    diffIdx.forEach(function(i,idx){ changed[i]=altPool[idx%altPool.length]; });
    var found={};
    var body=$("game-body"); body.innerHTML="";
    var wrap=document.createElement("div"); wrap.className="diff-scenes";
    [0,1].forEach(function(side){
      var sc=document.createElement("div"); sc.className="diff-scene pocet-"+scene.items.length;
      sc.style.background=scene.bg;
      var lab=document.createElement("span"); lab.className="scene-label";
      lab.textContent=side===0?t("rozdilFirst"):t("rozdilSecond");
      sc.appendChild(lab);
      scene.items.forEach(function(emoji,i){
        var b=document.createElement("button");
        b.type="button"; b.className="diff-item";
        b.style.left=positions[i][0]+"%"; b.style.top=positions[i][1]+"%";
        b.textContent=(side===1&&changed[i])?changed[i]:emoji;
        b.setAttribute("aria-label",tf("rozdilItemPos",
          {y:Math.floor(i/3)+1,x:(i%3)+1,
           side:side===0?t("rozdilFirst"):t("rozdilSecond")}));
        b.dataset.index=i; b.dataset.side=side;
        b.addEventListener("click",function(){
          if(lock||found[i]) return;
          if(side===0){ feedback(t("rozdilTask"),false); return; }
          if(changed[i]){
            found[i]=true; recordResult(true);
            wrap.querySelectorAll('.diff-item[data-index="'+i+'"]').forEach(function(el){
              el.classList.add("found");
              el.setAttribute("aria-label",tf("rozdilFoundItem",
                {y:Math.floor(i/3)+1,x:(i%3)+1,
                 side:+el.dataset.side===0?t("rozdilFirst"):t("rozdilSecond")}));
            });
            if(Object.keys(found).length>=n){
              lock=true; praise(); round++;
              setTimeout(function(){ lock=false; next(); },roundDelay(1000,$("feedback").textContent));
            }else{
              feedback(t("rozdilFound"),true);
            }
          }else{
            if(!b.dataset.tried){ b.dataset.tried="1"; recordResult(false); }
            feedback(t("tryAgain"),false);
          }
        });
        sc.appendChild(b);
      });
      wrap.appendChild(sc);
    });
    body.appendChild(wrap);
  }
  next();
}
