/* Samovy minihry 0.16.0 — ovládání plátna klávesnicí (modul).
   Šipky posouvají viditelný kurzor po mřížce, mezerník/Enter provede
   akci (vybarvení / bod / zapnutí pera). Tažení prstem klávesnice
   nenahrazuje plně: u kreslení pero kreslí úsečky mezi políčky,
   u omalovánek se maluje bodově — rodičům to říká text přístupnosti. */
function makeCanvasKeyboard(canvas,wrap,opts){
  var cols=opts.cols||12, rows=opts.rows||8;
  var cx=Math.floor(cols/2), cy=Math.floor(rows/2), pen=false, used=false;
  canvas.tabIndex=0;
  canvas.setAttribute("role","img");
  var hintId="canvas-keys-"+Math.random().toString(36).slice(2,8);
  var hint=document.createElement("p");
  hint.className="canvas-keys-hint"; hint.id=hintId;
  hint.textContent=t("canvasKeysHint");
  canvas.setAttribute("aria-describedby",hintId);
  var status=document.createElement("div");
  status.className="sr-only"; status.setAttribute("aria-live","polite");
  status.setAttribute("role","status");
  var cursor=document.createElement("div");
  cursor.className="canvas-cursor hidden"; cursor.setAttribute("aria-hidden","true");
  wrap.classList.add("canvas-keyboard-wrap");
  wrap.appendChild(cursor); wrap.appendChild(hint); wrap.appendChild(status);
  function place(){
    cursor.style.left=((cx+0.5)/cols*100)+"%";
    cursor.style.top=((cy+0.5)/rows*100)+"%";
  }
  function announce(extra){
    var msg=tf("canvasPos",{x:cx+1,cols:cols,y:cy+1,rows:rows});
    if(opts.colorName) msg+=", "+t("omalovankyColor")+opts.colorName();
    if(extra) msg+=". "+extra;
    liveSet(status,msg);
  }
  function point(){ return {x:(cx+0.5)/cols,y:(cy+0.5)/rows,cx:cx,cy:cy}; }
  canvas.addEventListener("focus",function(){
    cursor.classList.remove("hidden"); place();
    if(!used){ used=true; announce(t("canvasKeysHint")); }
    else announce();
  });
  canvas.addEventListener("blur",function(){
    if(!pen) cursor.classList.add("hidden");
  });
  canvas.addEventListener("pointerdown",function(){
    cursor.classList.add("hidden");
  });
  canvas.addEventListener("keydown",function(ev){
    var dx=0,dy=0;
    if(ev.key==="ArrowLeft") dx=-1;
    else if(ev.key==="ArrowRight") dx=1;
    else if(ev.key==="ArrowUp") dy=-1;
    else if(ev.key==="ArrowDown") dy=1;
    else if(ev.key===" "||ev.key==="Enter"){
      ev.preventDefault(); used=true;
      cursor.classList.remove("hidden"); place();
      var before=point();
      var msg=opts.onAction(before,ev.key==="Enter"?"dot":"toggle");
      if(opts.penToggle && ev.key===" ") pen=!pen;
      announce(msg||t("canvasPainted"));
      return;
    }else return;
    ev.preventDefault(); used=true;
    cursor.classList.remove("hidden");
    var from=point();
    cx=Math.max(0,Math.min(cols-1,cx+dx));
    cy=Math.max(0,Math.min(rows-1,cy+dy));
    place();
    if(pen && opts.onSegment) opts.onSegment(from,point());
    announce(pen?t("canvasPenOn"):"");
  });
  place();
  return {announce:announce,status:status,
          isPen:function(){ return pen; }};
}
