/* Samovy minihry 0.13.0 — hra Nakresli si svět (modul, skládá scripts/build.js). */
/* ---------- Nakresli si svět: čisté plátno ---------- */
var DRAW_BG={ZAHRADA:"#F2F9EC",LES:"#EDF6EE",OBLOHA:"#EEF6FD",
             DOMOV:"#FFF6EC",ZVIRATA:"#FFF9EE",RYBNIK:"#EAF5FA",
             FARMA:"#FFF8E8",ZIMA:"#F2F8FC",VECER:"#ECECF6",MORE:"#E8F6F8",
             PODZIM:"#FFF4E4",KUCHYN:"#FFF6EC"};
/* Nápady na kreslení podle tématu: z každé sady se losují 3,
   tlačítko Jiný nápad losuje znovu — desítky kombinací na téma. */
var DRAW_IDEAS={
  ZAHRADA:[["🌻","Slunečnice","Slnečnica"],["🦋","Motýl","Motýľ"],["🌳","Strom","Strom"],["🏠","Domeček","Domček"],["🐰","Králíček","Králik"],["🌈","Duha","Dúha"]],
  LES:[["🌲","Borovice","Borovica"],["🦉","Sova","Sova"],["🍄","Houba","Huba"],["🦊","Liška","Líška"],["🦔","Ježek","Ježko"],["🌙","Měsíc","Mesiac"]],
  OBLOHA:[["☀️","Slunce","Slnko"],["☁️","Mrak","Oblak"],["🌈","Duha","Dúha"],["🎈","Balón","Balón"],["⭐","Hvězda","Hviezda"],["✈️","Letadlo","Lietadlo"]],
  DOMOV:[["🏠","Domeček","Domček"],["🛏️","Postel","Posteľ"],["💡","Lampa","Lampa"],["📚","Kniha","Kniha"],["🐱","Kočička","Mačička"],["☕","Hrnek","Hrnček"]],
  ZVIRATA:[["🐶","Pejsek","Psík"],["🐱","Kočička","Mačička"],["🐰","Králíček","Králik"],["🐸","Žabka","Žabka"],["🦋","Motýl","Motýľ"],["🦉","Sova","Sova"]],
  RYBNIK:[["🐟","Ryba","Ryba"],["🦆","Kachna","Kačica"],["🐸","Žabka","Žabka"],["⛵","Plachetnice","Plachetnica"],["☀️","Slunce","Slnko"],["🌿","Rákosí","Trstina"]],
  FARMA:[["🐮","Kráva","Krava"],["🐷","Prasátko","Prasiatko"],["🐔","Slepice","Sliepka"],["🚜","Traktor","Traktor"],["🏠","Domeček","Domček"],["🌻","Slunečnice","Slnečnica"]],
  ZIMA:[["⛄","Sněhulák","Snehuliak"],["🌲","Stromeček","Stromček"],["❄️","Vločka","Vločka"],["🧣","Šála","Šál"],["🏠","Domeček","Domček"],["⭐","Hvězda","Hviezda"]],
  VECER:[["🌙","Měsíc","Mesiac"],["⭐","Hvězda","Hviezda"],["🦉","Sova","Sova"],["🏠","Domeček","Domček"],["💡","Lampa","Lampa"],["🛏️","Postel","Posteľ"]],
  MORE:[["🌊","Vlny","Vlny"],["🐟","Ryba","Ryba"],["⛵","Plachetnice","Plachetnica"],["☀️","Slunce","Slnko"],["🐚","Mušle","Mušľa"],["🏖️","Pláž","Pláž"]],
  PODZIM:[["🍂","Listí","Lístie"],["🍄","Houba","Huba"],["🎃","Dýně","Tekvica"],["🦔","Ježek","Ježko"],["🍎","Jablko","Jablko"],["🌳","Strom","Strom"]],
  KUCHYN:[["🍎","Jablko","Jablko"],["🍞","Chléb","Chlieb"],["🧀","Sýr","Syr"],["🥛","Mléko","Mlieko"],["☕","Hrnek","Hrnček"],["🍳","Pánev","Panvica"]]
};
function gameKresleni(){
  var bg=DRAW_BG[currentVariation]||"#FFFFFF";
  var palette=creativePalette(settings.fewerObjects?6:(age==="2-4"?6:(age==="4-6"?8:12)));
  var color=palette[5].c, eraser=false;
  var scale=age==="2-4"?1.5:1;
  var widths=[Math.round(8*scale),Math.round(18*scale),Math.round(34*scale)];
  var width=widths[1];
  var strokes=[], history=[], drawing=null, totalPoints=0;
  setTask(tf("kresleniTask",{x:variationName("kresleni",currentVariation)}));
  setDots(0,1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var wrap=document.createElement("div"); wrap.className="color-wrap";
  var canvas=document.createElement("canvas");
  canvas.className="draw-canvas"; canvas.width=900; canvas.height=600;
  canvas.setAttribute("aria-label",t("kresleniCanvas"));
  canvas.dataset.strokes="0";
  wrap.appendChild(canvas); body.appendChild(wrap);
  var ideaRow=document.createElement("div"); ideaRow.className="idea-row";
  body.appendChild(ideaRow);
  function renderIdeas(){
    ideaRow.innerHTML="";
    var lab=document.createElement("span"); lab.className="idea-label";
    lab.textContent=t("kresleniIdea"); ideaRow.appendChild(lab);
    sample(DRAW_IDEAS[currentVariation]||DRAW_IDEAS.ZAHRADA,3)
      .forEach(function(idea){
        var chip=document.createElement("span"); chip.className="idea-chip";
        chip.textContent=idea[0]+" "+(lang==="sk"?idea[2]:idea[1]);
        ideaRow.appendChild(chip);
      });
    var other=document.createElement("button");
    other.type="button"; other.className="tool-btn";
    other.textContent=t("kresleniOtherIdea");
    other.addEventListener("click",renderIdeas);
    ideaRow.appendChild(other);
  }
  renderIdeas();
  var ctx=null;
  try{ ctx=canvas.getContext("2d"); }catch(e){ ctx=null; }
  function redraw(){
    canvas.dataset.strokes=String(strokes.length);
    if(!ctx) return;
    ctx.fillStyle=bg; ctx.fillRect(0,0,canvas.width,canvas.height);
    strokes.forEach(function(st){
      ctx.strokeStyle=st.color; ctx.fillStyle=st.color;
      ctx.lineWidth=st.width; ctx.lineCap="round"; ctx.lineJoin="round";
      if(st.points.length===1){
        ctx.beginPath();
        ctx.arc(st.points[0][0]*canvas.width,st.points[0][1]*canvas.height,
                st.width/2,0,Math.PI*2); ctx.fill();
        return;
      }
      ctx.beginPath();
      st.points.forEach(function(p,i){
        var x=p[0]*canvas.width,y=p[1]*canvas.height;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.stroke();
    });
  }
  function drawSegment(st,from,to){
    if(!ctx) return;
    ctx.strokeStyle=st.color; ctx.fillStyle=st.color;
    ctx.lineWidth=st.width; ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.beginPath();
    ctx.moveTo(from[0]*canvas.width,from[1]*canvas.height);
    ctx.lineTo(to[0]*canvas.width,to[1]*canvas.height);
    ctx.stroke();
  }
  function drawDot(st,p){
    if(!ctx) return;
    ctx.fillStyle=st.color;
    ctx.beginPath();
    ctx.arc(p[0]*canvas.width,p[1]*canvas.height,st.width/2,0,Math.PI*2);
    ctx.fill();
  }
  function snapshot(){
    history.push(JSON.stringify(strokes));
    if(history.length>20) history.shift();
  }
  var rectCache=null;
  try{ window.addEventListener("resize",function(){ rectCache=null; }); }catch(e){}
  function pos(ev){
    if(!rectCache) rectCache=canvas.getBoundingClientRect();
    var r=rectCache;
    var w=r.width||canvas.width, h=r.height||canvas.height;
    return [Math.max(0,Math.min(1,(ev.clientX-(r.left||0))/w)),
            Math.max(0,Math.min(1,(ev.clientY-(r.top||0))/h))];
  }
  function round3(v){ return Math.round(v*1000)/1000; }
  canvas.addEventListener("pointerdown",function(ev){
    ev.preventDefault(); rectCache=null;
    if(strokes.length>=80) return;
    snapshot();
    var p=pos(ev);
    drawing={color:eraser?bg:color,width:eraser?width*2:width,
             points:[[round3(p[0]),round3(p[1])]]};
    strokes.push(drawing); totalPoints++;
    canvas.dataset.strokes=String(strokes.length);
    drawDot(drawing,drawing.points[0]);
  });
  canvas.addEventListener("pointermove",function(ev){
    if(!drawing) return;
    ev.preventDefault();
    if(totalPoints>=2500 || drawing.points.length>=300) return;
    var p=pos(ev), last=drawing.points[drawing.points.length-1];
    if(Math.abs(p[0]-last[0])+Math.abs(p[1]-last[1])<0.006) return;
    var np=[round3(p[0]),round3(p[1])];
    drawing.points.push(np); totalPoints++;
    drawSegment(drawing,last,np); /* jen nový segment, ne celé plátno */
  });
  ["pointerup","pointercancel","pointerleave"].forEach(function(name){
    canvas.addEventListener(name,function(){ drawing=null; });
  });
  renderPalette(body,palette,color,function(c){ color=c; eraser=false; refreshTools(); });
  var tools=toolRow(body);
  var brushBtns=[t("brushThin"),t("brushMedium"),t("brushThick")].map(function(label,i){
    var b=addToolBtn(tools,"",function(){ width=widths[i]; eraser=false; refreshTools(); });
    b.innerHTML='<span class="brush-dot" style="width:'+(6+i*7)+'px;height:'+(6+i*7)+'px"></span>'+label;
    b.dataset.brush=String(i);
    return b;
  });
  var eraserBtn=addToolBtn(tools,t("omalovankyEraser"),function(){
    eraser=!eraser; refreshTools();
  });
  addToolBtn(tools,t("omalovankyUndo"),function(){
    var prev=history.pop();
    if(prev!==undefined){
      strokes=JSON.parse(prev);
      totalPoints=strokes.reduce(function(a,st){ return a+st.points.length; },0);
      redraw();
    }
  });
  addToolBtn(tools,t("newPaper"),function(){
    snapshot(); strokes=[]; totalPoints=0; redraw(); feedback("");
  });
  addToolBtn(tools,t("omalovankyDoneBtn"),function(){
    var saved=strokes.length>0 && saveCreation("kresleni",currentVariation,
      {bg:bg,strokes:strokes});
    setDots(1,1);
    finish(t("doneKresleni")+(saved?" "+t("creationSaved"):""));
  },"finish");
  function refreshTools(){
    brushBtns.forEach(function(b,i){
      b.classList.toggle("on",!eraser&&width===widths[i]);
      b.setAttribute("aria-pressed",
        (!eraser&&width===widths[i])?"true":"false");
    });
    eraserBtn.classList.toggle("on",eraser);
    eraserBtn.setAttribute("aria-pressed",eraser?"true":"false");
  }
  refreshTools();
  redraw();
  var kbStroke=null;
  makeCanvasKeyboard(canvas,wrap,{
    cols:12,rows:8,penToggle:true,
    colorName:function(){
      if(eraser) return t("omalovankyEraser");
      var c=palette.filter(function(x){return x.c===color;})[0];
      return c?c[lang]:color;
    },
    onAction:function(pt,kind){
      if(kind==="dot"){
        if(strokes.length>=80) return "";
        snapshot();
        var st={color:eraser?bg:color,width:eraser?width*2:width,
                points:[[round3(pt.x),round3(pt.y)]]};
        strokes.push(st); totalPoints++;
        canvas.dataset.strokes=String(strokes.length);
        drawDot(st,st.points[0]);
        return t("canvasPainted");
      }
      if(!kbStroke){
        if(strokes.length>=80) return "";
        snapshot();
        kbStroke={color:eraser?bg:color,width:eraser?width*2:width,
                  points:[[round3(pt.x),round3(pt.y)]]};
        strokes.push(kbStroke); totalPoints++;
        canvas.dataset.strokes=String(strokes.length);
        drawDot(kbStroke,kbStroke.points[0]);
        return t("canvasPenOn");
      }
      kbStroke=null;
      return t("canvasPenOff");
    },
    onSegment:function(from,to){
      if(!kbStroke) return;
      var np=[round3(to.x),round3(to.y)];
      kbStroke.points.push(np); totalPoints++;
      drawSegment(kbStroke,[from.x,from.y],np);
    }
  });
}
