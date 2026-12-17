/* Samovy minihry 0.13.0 — hra Omalovánky (modul, skládá scripts/build.js). */
/* ================= 7) Omalovánky ================= */
function gameOmalovanky(){
  var tpl=OMALOVANKY.filter(function(o){return o.id===currentVariation;})[0]||OMALOVANKY[0];
  var COLORS=[
    {c:"#D96A4E",cs:"Červená",sk:"Červená"},{c:"#3E7FB8",cs:"Modrá",sk:"Modrá"},
    {c:"#E9A820",cs:"Žlutá",sk:"Žltá"},{c:"#1F7A68",cs:"Zelená",sk:"Zelená"},
    {c:"#7A6FC2",cs:"Fialová",sk:"Fialová"},{c:"#E58BB1",cs:"Růžová",sk:"Ružová"},
    {c:"#8A5A33",cs:"Hnědá",sk:"Hnedá"},{c:"#F2C894",cs:"Tělová",sk:"Telová"},
    {c:"#7FC8E8",cs:"Světle modrá",sk:"Svetlomodrá"},{c:"#9BD17B",cs:"Světle zelená",sk:"Svetlozelená"},
    {c:"#F6E27A",cs:"Světle žlutá",sk:"Svetložltá"},{c:"#3A3A3A",cs:"Černá",sk:"Čierna"}
  ];
  var palette=COLORS.slice(0, settings.fewerObjects ? 6
    : (age==="2-4"?6:(age==="4-6"?8:12)));
  var color=palette[0].c, tool="fill", undoStack=[], painted=false;
  setTask(t("omalovankyTask"));
  setDots(0,1); feedback("");
  var body=$("game-body"); body.innerHTML="";
  var wrap=document.createElement("div"); wrap.className="color-wrap";
  var canvas=document.createElement("canvas");
  canvas.className="color-canvas"; canvas.width=900; canvas.height=600;
  canvas.setAttribute("aria-label",t("omalovankyCanvas")+": "+tpl.name[lang]);
  wrap.appendChild(canvas); body.appendChild(wrap);
  var ctx=null;
  try{ ctx=canvas.getContext("2d"); }catch(e){ ctx=null; }
  var img=new Image();
  img.onload=function(){
    canvas.height=Math.round(canvas.width*img.naturalHeight/img.naturalWidth);
    if(ctx){ ctx.fillStyle="#FFFFFF"; ctx.fillRect(0,0,canvas.width,canvas.height);
             ctx.drawImage(img,0,0,canvas.width,canvas.height); }
  };
  img.src=tpl.img;

  function snapshot(){
    if(!ctx) return;
    try{
      undoStack.push(ctx.getImageData(0,0,canvas.width,canvas.height));
      if(undoStack.length>6) undoStack.shift(); /* max 6 snímků (paměť) */
    }catch(e){}
  }
  function hexRgb(hex){
    return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
  }
  function floodFill(sx,sy,fillHex){
    if(!ctx) return false;
    var w=canvas.width,h=canvas.height;
    var data;
    try{ data=ctx.getImageData(0,0,w,h); }catch(e){ return false; }
    var px=data.data, i0=(sy*w+sx)*4;
    var tr=px[i0],tg=px[i0+1],tb=px[i0+2];
    if(tr+tg+tb<240) return false; /* černá linka se nevybarvuje */
    var f=hexRgb(fillHex);
    if(Math.abs(tr-f[0])<8&&Math.abs(tg-f[1])<8&&Math.abs(tb-f[2])<8) return true;
    function match(i){
      return Math.abs(px[i]-tr)<56&&Math.abs(px[i+1]-tg)<56&&Math.abs(px[i+2]-tb)<56
             && (px[i]+px[i+1]+px[i+2]>=240 || (tr+tg+tb<760));
    }
    var stack=[[sx,sy]], seen=new Uint8Array(w*h);
    while(stack.length){
      var cur=stack.pop(), x=cur[0], y=cur[1];
      while(x>=0 && match((y*w+x)*4) && !seen[y*w+x]) x--;
      x++;
      var up=false,down=false;
      while(x<w && match((y*w+x)*4) && !seen[y*w+x]){
        var i=(y*w+x)*4;
        px[i]=f[0]; px[i+1]=f[1]; px[i+2]=f[2]; px[i+3]=255;
        seen[y*w+x]=1;
        if(y>0){ var mu=match(((y-1)*w+x)*4)&&!seen[(y-1)*w+x];
          if(mu&&!up){ stack.push([x,y-1]); up=true; } else if(!mu) up=false; }
        if(y<h-1){ var md=match(((y+1)*w+x)*4)&&!seen[(y+1)*w+x];
          if(md&&!down){ stack.push([x,y+1]); down=true; } else if(!md) down=false; }
        x++;
      }
    }
    ctx.putImageData(data,0,0);
    return true;
  }
  var rectCache=null;
  function canvasRect(){
    if(!rectCache) rectCache=canvas.getBoundingClientRect();
    return rectCache;
  }
  try{ window.addEventListener("resize",function(){ rectCache=null; }); }catch(e){}
  function canvasPos(ev){
    var r=canvasRect();
    return {
      x:Math.max(0,Math.min(canvas.width-1,Math.floor((ev.clientX-r.left)/r.width*canvas.width))),
      y:Math.max(0,Math.min(canvas.height-1,Math.floor((ev.clientY-r.top)/r.height*canvas.height)))
    };
  }
  var drawing=false,last=null;
  canvas.addEventListener("pointerdown",function(ev){
    ev.preventDefault(); rectCache=null;
    var p=canvasPos(ev);
    if(tool==="fill"){
      snapshot();
      if(floodFill(p.x,p.y,color)){ painted=true; feedback(""); }
      else { undoStack.pop(); feedback(t("omalovankyLine"),false); }
    }else{
      snapshot(); drawing=true; last=p; painted=true;
      if(ctx){
        ctx.fillStyle=tool==="eraser"?"#FFFFFF":color;
        ctx.beginPath();
        ctx.arc(p.x,p.y,(age==="2-4"?20:14),0,Math.PI*2); ctx.fill();
      }
    }
  });
  canvas.addEventListener("pointermove",function(ev){
    if(!drawing||!ctx) return;
    ev.preventDefault();
    var p=canvasPos(ev);
    ctx.strokeStyle=tool==="eraser"?"#FFFFFF":color;
    ctx.lineWidth=age==="2-4"?40:28; ctx.lineCap="round"; ctx.lineJoin="round";
    ctx.beginPath(); ctx.moveTo(last.x,last.y); ctx.lineTo(p.x,p.y); ctx.stroke();
    last=p;
  });
  ["pointerup","pointercancel","pointerleave"].forEach(function(name){
    canvas.addEventListener(name,function(){ drawing=false; });
  });

  var pal=document.createElement("div"); pal.className="palette";
  palette.forEach(function(c){
    var b=document.createElement("button");
    b.type="button"; b.className="swatch"+(c.c===color?" on":"");
    b.style.background=c.c;
    b.setAttribute("aria-label",t("omalovankyColor")+c[lang]);
    b.setAttribute("aria-pressed",c.c===color?"true":"false");
    b.dataset.color=c.c;
    b.addEventListener("click",function(){
      color=c.c; if(tool==="eraser") tool="fill";
      pal.querySelectorAll(".swatch").forEach(function(s){
        s.classList.toggle("on",s.dataset.color===color);
        s.setAttribute("aria-pressed",s.dataset.color===color?"true":"false");
      });
      refreshTools();
    });
    pal.appendChild(b);
  });
  body.appendChild(pal);

  var tools=document.createElement("div"); tools.className="tool-row";
  function toolBtn(label,fn,cls){
    var b=document.createElement("button");
    b.type="button"; b.className="tool-btn"+(cls?" "+cls:""); b.textContent=label;
    b.addEventListener("click",fn); tools.appendChild(b); return b;
  }
  var fillBtn=toolBtn(t("omalovankyFill"),function(){ tool="fill"; refreshTools(); });
  var brushBtn=toolBtn(t("omalovankyBrush"),function(){ tool="brush"; refreshTools(); });
  var eraserBtn=toolBtn(t("omalovankyEraser"),function(){ tool="eraser"; refreshTools(); });
  toolBtn(t("omalovankyUndo"),function(){
    var prev=undoStack.pop();
    if(prev&&ctx) ctx.putImageData(prev,0,0);
  });
  toolBtn(t("omalovankyOther"),function(){ startGame("omalovanky"); });
  /* Hotový obrázek se ukládá do galerie výtvorů stejně jako ostatní
     tvoření: jen se souhlasem rodiče (saveCreation to vynucuje),
     jako malý náhled, jen v tomto zařízení. */
  function creationThumb(){
    try{
      var w=360;
      while(w>=180){
        var c=document.createElement("canvas");
        c.width=w; c.height=Math.round(w*canvas.height/canvas.width);
        var x=c.getContext("2d");
        if(!x) return null;
        x.fillStyle="#FFFFFF"; x.fillRect(0,0,c.width,c.height);
        x.drawImage(canvas,0,0,c.width,c.height);
        var url=c.toDataURL("image/jpeg",0.72);
        if(url.length<=MAX_CREATION_CHARS-500) return url;
        w=Math.round(w*0.75);
      }
    }catch(e){}
    return null;
  }
  toolBtn(t("omalovankyDoneBtn"),function(){
    var saved=false;
    if(painted){
      var thumb=creationThumb();
      if(thumb) saved=saveCreation("omalovanky",currentVariation,
        {img:thumb});
    }
    setDots(1,1);
    finish(t("doneOmalovanky")+(saved?" "+t("creationSaved"):""));
  },"finish");
  function refreshTools(){
    fillBtn.classList.toggle("on",tool==="fill");
    brushBtn.classList.toggle("on",tool==="brush");
    eraserBtn.classList.toggle("on",tool==="eraser");
    fillBtn.setAttribute("aria-pressed",tool==="fill"?"true":"false");
    brushBtn.setAttribute("aria-pressed",tool==="brush"?"true":"false");
    eraserBtn.setAttribute("aria-pressed",tool==="eraser"?"true":"false");
  }
  refreshTools();
  body.appendChild(tools);
  makeCanvasKeyboard(canvas,wrap,{
    cols:12,rows:8,
    colorName:function(){
      var c=palette.filter(function(x){return x.c===color;})[0];
      return c?c[lang]:color;
    },
    onAction:function(pt){
      var px=Math.floor(pt.x*canvas.width), py=Math.floor(pt.y*canvas.height);
      if(tool==="fill"){
        snapshot();
        if(floodFill(px,py,color)){ painted=true; feedback(""); }
        else{ undoStack.pop(); feedback(t("omalovankyLine"),false);
              return t("omalovankyLine"); }
      }else{
        snapshot(); painted=true;
        if(ctx){
          ctx.fillStyle=tool==="eraser"?"#FFFFFF":color;
          ctx.beginPath();
          ctx.arc(px,py,(age==="2-4"?20:14),0,Math.PI*2); ctx.fill();
        }
      }
      return t("canvasPainted");
    }
  });
}
