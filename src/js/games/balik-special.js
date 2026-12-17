/* Samovy minihry 0.17.0 — balík 150: pexeso, pořadí, bludiště,
   kreslení (modul). Klidné tempo, bez časového limitu. */
function balikMemory(){
  setDots(0,1); feedback("");
  setTask(t("balikMemory"));
  var pairs = sample(balikItems(currentVariation),6);
  var deck = shuffle(pairs.concat(pairs));
  var open = [], matched = 0;
  var body = $("game-body"); body.innerHTML = "";
  var grid = document.createElement("div");
  grid.className = "balik-memory";
  deck.forEach(function(item,idx){
    var b = document.createElement("button");
    b.type = "button"; b.className = "balik-card";
    b.dataset.i = idx;
    b.dataset.face = item.emoji;
    b.innerHTML = '<span aria-hidden="true">❓</span>';
    b.setAttribute("aria-label",t("balikCardHidden"));
    b.addEventListener("click",function(){
      if(lock || open.indexOf(idx)>=0 ||
         b.classList.contains("correct")) return;
      b.innerHTML = '<span class="emoji" aria-hidden="true">' +
        item.emoji + "</span>";
      b.setAttribute("aria-label",item.label[lang]);
      open.push(idx);
      if(open.length<2) return;
      var x = open[0], y = open[1];
      if(deck[x]===deck[y]){
        matched++; recordResult(true); praise();
        [x,y].forEach(function(k){
          grid.children[k].classList.add("correct"); });
        open = [];
        setDots(matched,6);
        if(matched===6)
          setTimeout(function(){ finish(t("doneBalik")); },
            roundDelay(700,""));
      }else{
        recordResult(false);
        feedback(t("tryAgain"),false);
        lock = true;
        setTimeout(function(){
          [x,y].forEach(function(k){
            grid.children[k].innerHTML =
              '<span aria-hidden="true">❓</span>';
            grid.children[k].setAttribute("aria-label",
              t("balikCardHidden"));
          });
          open = []; lock = false;
        },900);
      }
    });
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
var BALIK_SIMON_SEQ = [];
function balikSimon(){
  setDots(0,1); feedback("");
  setTask(t("balikSimonWatch"));
  var pads = sample(balikItems(currentVariation),4);
  var seq = [], i;
  for(i=0;i<4;i++) seq.push(Math.floor(Math.random()*4));
  BALIK_SIMON_SEQ = seq.slice();
  var step = 0, playing = true;
  var body = $("game-body"); body.innerHTML = "";
  var grid = document.createElement("div");
  grid.className = "balik-simon";
  var btns = pads.map(function(item,idx){
    var b = document.createElement("button");
    b.type = "button"; b.className = "balik-pad";
    b.innerHTML = '<span class="emoji" aria-hidden="true">' +
      item.emoji + "</span>";
    b.setAttribute("aria-label",item.label[lang]);
    b.addEventListener("click",function(){
      if(playing || lock) return;
      b.classList.add("balik-lit");
      setTimeout(function(){
        b.classList.remove("balik-lit"); },350);
      if(idx===seq[step]){
        step++; setDots(step,seq.length);
        if(step===seq.length){
          recordResult(true); praise();
          setTimeout(function(){ finish(t("doneBalik")); },
            roundDelay(700,""));
        }
      }else{
        recordResult(false);
        feedback(t("tryAgain"),false);
        step = 0; setDots(0,seq.length);
        setTimeout(show,900);
      }
    });
    grid.appendChild(b);
    return b;
  });
  body.appendChild(grid);
  var tools = document.createElement("div");
  tools.className = "balik-tools";
  var replay = document.createElement("button");
  replay.type = "button"; replay.className = "balik-tool";
  replay.textContent = t("balikSimonReplay");
  replay.addEventListener("click",function(){
    if(!playing) show(); });
  tools.appendChild(replay);
  body.appendChild(tools);
  function show(){
    playing = true; step = 0;
    setTask(t("balikSimonWatch"));
    seq.forEach(function(s,k){
      setTimeout(function(){
        btns[s].classList.add("balik-lit");
        setTimeout(function(){
          btns[s].classList.remove("balik-lit"); },500);
      },650*(k+1));
    });
    setTimeout(function(){
      playing = false;
      setTask(t("balikSimonTurn"));
    },650*(seq.length+1));
  }
  show();
}
function balikMaze(){
  setDots(0,1); feedback("");
  setTask(t("balikMaze"));
  var N = 6, pos = 0, walls = {};
  /* Stěny nesmí odříznout cíl: ověří se dosažitelnost BFS,
     jinak se stěny losují znovu. */
  function reachable(w){
    var seen = {0:true}, queue = [0];
    while(queue.length){
      var cur = queue.shift();
      if(cur===N*N-1) return true;
      var r = Math.floor(cur/N), c = cur%N;
      [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].forEach(function(p){
        if(p[0]<0||p[1]<0||p[0]>=N||p[1]>=N) return;
        var k = p[0]*N+p[1];
        if(!w[k] && !seen[k]){ seen[k]=true; queue.push(k); }
      });
    }
    return false;
  }
  do{
    walls = {};
    while(Object.keys(walls).length<9){
      var w = 1 + Math.floor(Math.random()*(N*N-2));
      if(w!==N*N-1) walls[w] = true;
    }
  }while(!reachable(walls));
  var item = pick(balikItems(currentVariation));
  var body = $("game-body");
  function draw(){
    body.innerHTML = "";
    var grid = document.createElement("div");
    grid.className = "balik-maze";
    for(var i=0;i<N*N;i++){
      (function(idx){
        var b = document.createElement("button");
        b.type = "button";
        b.className = "balik-cell" +
          (walls[idx] ? " balik-wall" : "") +
          (idx===N*N-1 ? " balik-goal" : "");
        b.innerHTML = idx===pos
          ? '<span class="emoji" aria-hidden="true">🐶</span>'
          : idx===N*N-1
            ? '<span class="emoji" aria-hidden="true">' +
              item.emoji + "</span>"
            : walls[idx]
              ? '<span class="emoji" aria-hidden="true">🌲</span>'
              : "";
        var r = Math.floor(idx/N)+1, c = idx%N+1;
        b.setAttribute("aria-label",
          tf("balikCell",{r:r,c:c}) +
          (idx===pos ? " – Sam" : idx===N*N-1
            ? " – " + item.label[lang]
            : walls[idx] ? " – " + t("balikWall") : ""));
        b.addEventListener("click",function(){
          if(lock) return;
          var r1 = Math.floor(pos/N), c1 = pos%N;
          var r2 = Math.floor(idx/N), c2 = idx%N;
          if(Math.abs(r1-r2)+Math.abs(c1-c2)===1 &&
             !walls[idx]){
            pos = idx;
            if(pos===N*N-1){
              recordResult(true); praise();
              setTimeout(function(){
                finish(t("doneBalik")); },roundDelay(700,""));
            }else draw();
          }else feedback(t("tryAgain"),false);
        });
        grid.appendChild(b);
      })(i);
    }
    body.appendChild(grid);
  }
  draw();
}
function balikDraw(){
  setDots(0,1); feedback("");
  var item = pick(balikItems(currentVariation));
  setTask(tf("balikDraw",{x:item.label[lang]}));
  var body = $("game-body"); body.innerHTML = "";
  var pic = document.createElement("div");
  pic.className = "big-picture balik-prompt";
  pic.innerHTML = '<span class="emoji" aria-hidden="true">' +
    item.emoji + "</span>";
  body.appendChild(pic);
  var canvas = document.createElement("canvas");
  canvas.className = "balik-canvas";
  canvas.width = 640; canvas.height = 440;
  canvas.setAttribute("aria-label",t("balikCanvas"));
  body.appendChild(canvas);
  var ctx = canvas.getContext && canvas.getContext("2d");
  var color = "#e2543e", drawing = false;
  if(ctx){ ctx.lineWidth = 12; ctx.lineCap = "round"; }
  function point(e){
    var r = canvas.getBoundingClientRect();
    return [(e.clientX-r.left)*640/r.width,
            (e.clientY-r.top)*440/r.height];
  }
  canvas.addEventListener("pointerdown",function(e){
    if(!ctx) return;
    drawing = true;
    var p = point(e);
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(p[0],p[1]);
  });
  canvas.addEventListener("pointermove",function(e){
    if(!drawing || !ctx) return;
    var p = point(e);
    ctx.lineTo(p[0],p[1]); ctx.stroke();
  });
  ["pointerup","pointerleave"].forEach(function(ev){
    canvas.addEventListener(ev,function(){ drawing = false; });
  });
  var tools = document.createElement("div");
  tools.className = "balik-tools";
  ["#e2543e","#f2a007","#2e9e5b","#2b7de0","#8b5cf6","#17352c"]
    .forEach(function(c){
      var b = document.createElement("button");
      b.type = "button"; b.className = "balik-color";
      b.style.background = c;
      b.setAttribute("aria-label",t("balikColor") + " " + c);
      b.addEventListener("click",function(){ color = c; });
      tools.appendChild(b);
    });
  var clear = document.createElement("button");
  clear.type = "button"; clear.className = "balik-tool";
  clear.textContent = t("balikClear");
  clear.addEventListener("click",function(){
    if(ctx) ctx.clearRect(0,0,640,440); });
  tools.appendChild(clear);
  var done = document.createElement("button");
  done.type = "button"; done.className = "balik-tool";
  done.textContent = t("balikDone");
  done.addEventListener("click",function(){
    recordResult(true);
    finish(t("doneBalik"));
  });
  tools.appendChild(done);
  body.appendChild(tools);
}
