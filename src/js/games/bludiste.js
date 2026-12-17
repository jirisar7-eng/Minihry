/* Samovy minihry 0.13.0 — hra Bludiště (modul, skládá scripts/build.js). */
/* ================= 8) Bludiště ================= */
function generateMaze(cols,rows){
  /* walls[y][x] = [nahoru, doprava, dolů, doleva] */
  var walls=[],visited=[];
  for(var y=0;y<rows;y++){ walls.push([]); visited.push([]);
    for(var x=0;x<cols;x++){ walls[y].push([true,true,true,true]); visited[y].push(false); } }
  var stack=[[0,0]]; visited[0][0]=true;
  var DIRS=[[0,-1,0,2],[1,0,1,3],[0,1,2,0],[-1,0,3,1]];
  while(stack.length){
    var cur=stack[stack.length-1], cx=cur[0], cy=cur[1];
    var options=DIRS.filter(function(d){
      var nx=cx+d[0],ny=cy+d[1];
      return nx>=0&&ny>=0&&nx<cols&&ny<rows&&!visited[ny][nx];
    });
    if(!options.length){ stack.pop(); continue; }
    var d=pick(options), nx=cx+d[0], ny=cy+d[1];
    walls[cy][cx][d[2]]=false; walls[ny][nx][d[3]]=false;
    visited[ny][nx]=true; stack.push([nx,ny]);
  }
  return walls;
}
function solveMaze(walls,cols,rows){
  var prev={},seen={},queue=[[0,0]];
  seen["0,0"]=true;
  var DIRS=[[0,-1,0],[1,0,1],[0,1,2],[-1,0,3]];
  while(queue.length){
    var cur=queue.shift(),cx=cur[0],cy=cur[1];
    if(cx===cols-1&&cy===rows-1){
      var path=[],k=cx+","+cy;
      while(k){ var p=k.split(","); path.unshift([+p[0],+p[1]]); k=prev[k]; }
      return path;
    }
    DIRS.forEach(function(d){
      if(walls[cy][cx][d[2]]) return;
      var nx=cx+d[0],ny=cy+d[1],key=nx+","+ny;
      if(nx<0||ny<0||nx>=cols||ny>=rows||seen[key]) return;
      seen[key]=true; prev[key]=cx+","+cy; queue.push([nx,ny]);
    });
  }
  return null;
}
function gameBludiste(){
  var THEMES={
    ZAHRADA:{wall:"#1F7A68",bg:"#F4FAF7"},
    LES:{wall:"#14594C",bg:"#E7F2EA"},
    LOUKA:{wall:"#7FB069",bg:"#FBF7E8"},
    "CESTA-DOMU":{wall:"#D96A4E",bg:"#FDF3EC"},
    /* Nové cesty 0.9 mají i jiný tvar bludiště (široké/vysoké),
       generátor z nich skládá pokaždé jiné řešitelné bludiště. */
    RYBNIK:{wall:"#3E7FB8",bg:"#EAF4FB",dc:2,dr:-1},
    FARMA:{wall:"#B7791F",bg:"#FFF6DE",dc:1,dr:0},
    OBLOHA:{wall:"#7A6FC2",bg:"#F0EEFB",dc:-1,dr:2},
    ZIMA:{wall:"#5B8DB8",bg:"#F2F8FC",dc:0,dr:1},
    PODZIM:{wall:"#C26A2E",bg:"#FDF0E2",dc:2,dr:0},
    VECER:{wall:"#4A4E8F",bg:"#ECECF6",dc:-1,dr:1},
    /* Nové cesty 0.16.9: jarní (čtvercové) a k moři (široké). */
    JARO:{wall:"#C2517D",bg:"#FDF0F5",dc:1,dr:1},
    MORE:{wall:"#1D6FA5",bg:"#E8F4FB",dc:2,dr:1}
  };
  var theme=THEMES[currentVariation]||THEMES.ZAHRADA;
  var size=age==="2-4"?4:(age==="4-6"?6:8);
  size += diffLevel();
  if(settings.fewerObjects) size -= 1;
  size = Math.max(4, Math.min(9, size));
  var cols=Math.max(4,Math.min(8,size+(theme.dc||0)));
  var rows=Math.max(4,Math.min(9,size+(theme.dr||0)));
  /* Dotykový cíl políčka aspoň 48 px i na 320 px: na úzkém
     displeji se bludiště zúží (320 px → 5 sloupců, 390 px → 6),
     šipky jsou jen doplněk, ne náhrada (A3-P04/P05). */
  var vw=window.innerWidth||1024;
  var contentW=Math.min(vw,760)-24;
  var maxCols=Math.max(4,Math.floor((contentW-13)/51));
  cols=Math.min(cols,maxCols);
  rows=Math.min(rows,cols+1);
  var walls=generateMaze(cols,rows);
  var solution=solveMaze(walls,cols,rows);
  var pos={x:0,y:0}, trail={"0,0":true}, steps=0;
  setTask(t("bludisteTask"));
  setDots(0,1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var grid=document.createElement("div"); grid.className="maze";
  grid.style.gridTemplateColumns="repeat("+cols+",1fr)";
  grid.setAttribute("role","group");
  grid.setAttribute("aria-label",t("bludisteTask"));
  body.appendChild(grid);
  var live=document.createElement("div");
  live.className="sr-only"; live.setAttribute("aria-live","polite");
  live.setAttribute("role","status");
  body.appendChild(live);
  function pathNames(x,y){
    var names=[],w=walls[y][x];
    if(!w[0]) names.push(t("bludisteUp"));
    if(!w[1]) names.push(t("bludisteRight"));
    if(!w[2]) names.push(t("bludisteDown"));
    if(!w[3]) names.push(t("bludisteLeft"));
    return names;
  }
  function announcePos(){
    liveSet(live,tf("bludisteLive",{y:pos.y+1,x:pos.x+1,
      gy:rows,gx:cols,paths:pathNames(pos.x,pos.y).join(", ")}));
  }
  function canMove(dx,dy){
    var dir=dy===-1?0:(dx===1?1:(dy===1?2:3));
    return !walls[pos.y][pos.x][dir];
  }
  var cells=[];
  function paintCell(b,x,y){
    b.style.background=theme.bg;
    var w=walls[y][x];
    b.style.borderTop=w[0]?"5px solid "+theme.wall:"1px solid var(--border)";
    b.style.borderRight=w[1]?"5px solid "+theme.wall:"1px solid var(--border)";
    b.style.borderBottom=w[2]?"5px solid "+theme.wall:"1px solid var(--border)";
    b.style.borderLeft=w[3]?"5px solid "+theme.wall:"1px solid var(--border)";
    var state;
    b.classList.remove("here","goal","path");
    if(x===pos.x&&y===pos.y){
      b.textContent="🐶"; b.classList.add("here"); state=t("bludisteHere")+
        ". "+tf("bludistePaths",{x:pathNames(x,y).join(", ")});
    }else if(x===cols-1&&y===rows-1){
      b.textContent="🏠"; b.classList.add("goal"); state=t("bludisteGoal");
    }else if(trail[x+","+y]){
      b.textContent="·"; b.classList.add("path"); state=t("bludisteTrail");
    }else{ b.textContent=""; state=t("bludisteEmpty"); }
    b.setAttribute("aria-label",
      tf("bludistePos",{y:y+1,x:x+1})+", "+state);
  }
  /* Buňky se staví jednou; pohyb překreslí jen starou a novou
     pozici Sama (dílčí update, fokus i DOM zůstávají). */
  for(var yy=0;yy<rows;yy++){ cells.push([]);
    for(var xx=0;xx<cols;xx++){
      (function(x,y){
        var b=document.createElement("button");
        b.type="button"; b.className="maze-cell";
        b.dataset.x=x; b.dataset.y=y;
        b.dataset.focusKey="maze:"+x+","+y;
        paintCell(b,x,y);
        b.addEventListener("click",function(){
          var dx=x-pos.x,dy=y-pos.y;
          if(Math.abs(dx)+Math.abs(dy)===1) move(dx,dy);
        });
        cells[y].push(b); grid.appendChild(b);
      })(xx,yy);
    }
  }
  function move(dx,dy){
    if(lock) return;
    if(!canMove(dx,dy)){ recordResult(false); feedback(t("tryAgain"),false); return; }
    var oldX=pos.x,oldY=pos.y;
    pos.x+=dx; pos.y+=dy; steps++;
    trail[pos.x+","+pos.y]=true;
    feedback("");
    paintCell(cells[oldY][oldX],oldX,oldY);
    paintCell(cells[pos.y][pos.x],pos.x,pos.y);
    announcePos();
    if(pos.x===cols-1&&pos.y===rows-1){
      lock=true; setDots(1,1); recordResult(true); praise();
      setTimeout(function(){ lock=false; finish(t("doneBludiste")); },1000);
    }
  }
  announcePos();
  var arrows=document.createElement("div"); arrows.className="maze-arrows";
  [["⬆️","bludisteUp",0,-1],["⬅️","bludisteLeft",-1,0],
   ["⬇️","bludisteDown",0,1],["➡️","bludisteRight",1,0]].forEach(function(a){
    var b=document.createElement("button");
    b.type="button"; b.className="maze-arrow"; b.textContent=a[0];
    b.setAttribute("aria-label",t(a[1]));
    b.addEventListener("click",function(){ move(a[2],a[3]); });
    arrows.appendChild(b);
  });
  body.appendChild(arrows);
  /* pro testy a ověření řešitelnosti */
  grid.dataset.solution=solution?solution.map(function(p){return p[0]+","+p[1];}).join(";"):"";
}
