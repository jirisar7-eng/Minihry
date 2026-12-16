/* Samovy minihry 0.13.0 — hra Pexeso (modul, skládá scripts/build.js). */
/* ================= 2) Pexeso (variace) ================= */
function gamePexeso(){
  var SETS = {
    ZVIRATA:["🐶","🐱","🐰","🐷","🐸","🦋","🐢","🦉","🦊","🐼"],
    OVOCE:["🍎","🍌","🍐","🍓","🍇","🍊","🍉","🍒","🥕","🧀"],
    DOPRAVA:["🚗","🚌","🚲","✈️","🚂","⛵","🚁","🚜","🛴","🚀"],
    PRIRODA:["🌻","🌳","☀️","⭐","☁️","🌈","🍄","🌷","❄️","🍂"],
    HRACKY:["⚽","🧸","🪁","🎲","🪀","🎈","🧩","🛴","🖍️","📚"],
    DOMOV:["🏠","🛏️","🪑","🚪","🛋️","🪴","🕰️","🧺","🛁","📚"],
    ZELENINA:["🥕","🍅","🥒","🌽","🥦","🍆","🧅","🥔","🫑","🧄"],
    OBLECENI:["👕","👖","🧦","🧢","🧣","🧤","👟","👗","🩳","🥾"],
    HUDBA:["🎹","🎸","🎻","🎺","🥁","🔔","🪈","🎵","🎧","🪕"],
    POCASI:["☀️","🌧️","❄️","🌈","☁️","⭐","🌙","🍂","💨","🌦️"]
  };
  var pairs = age==="2-4" ? 3 : (age==="4-6" ? 6 : 8);
  pairs += diffLevel()*2;
  if(settings.fewerObjects) pairs -= 2;
  pairs = Math.max(3, Math.min(10, pairs));
  var faces=SETS[currentVariation]||SETS.ZVIRATA;
  var chosen=sample(faces,pairs);
  var deck=shuffle(chosen.concat(chosen));
  var found=0, first=null, busy=false;
  setTask(t("pexesoTask"));
  setDots(0,pairs); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var grid=document.createElement("div"); grid.className="memory";
  grid.style.gridTemplateColumns="repeat("+(pairs<=3?3:4)+",1fr)";
  deck.forEach(function(face){
    var b=document.createElement("button");
    b.type="button"; b.className="mem-card"; b.textContent="🐾";
    b.setAttribute("aria-label",t("memCardLabel"));
    b.dataset.face=face;
    b.addEventListener("click",function(){
      if(busy||b.classList.contains("open")) return;
      b.classList.add("open"); b.textContent=face;
      b.setAttribute("aria-label",face);
      if(!first){ first=b; return; }
      if(first.dataset.face===face){
        recordResult(true);
        first.classList.add("matched"); b.classList.add("matched");
        first=null; found++; setDots(found,pairs); praise();
        if(found>=pairs) setTimeout(function(){ finish(t("donePexeso")); },1000);
      }else{
        recordResult(false);
        busy=true; feedback(t("tryAgain"),false);
        var a=first; first=null;
        setTimeout(function(){
          [a,b].forEach(function(c){ c.classList.remove("open"); c.textContent="🐾";
            c.setAttribute("aria-label",t("memCardLabel")); });
          busy=false;
        },1000);
      }
    });
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
