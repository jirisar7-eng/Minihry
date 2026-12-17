/* Samovy minihry 0.13.0 — hra Spoj tečky (modul, skládá scripts/build.js). */
/* ============================================================
   Fáze 5c (0.10): Spoj tečky, Klidné bubliny, Samův obchůdek,
   Tajné šifry. Bez časového tlaku, trestů, reklam i sběru dat;
   emoce/bezpečnost/provoz se záměrně nedělají.
   ============================================================ */

/* ---------- Spoj tečky: pořadí čísel/písmen, obrázek se odhalí ---------- */
/* Tvar: body obrysu v ploše 100×80; variace s písmeny platí pro
   6–9 let, mladší vždy spojují čísla. Rozložení (zrcadlo, měřítko,
   posun) se losuje, takže stejný tvar není pokaždé stejný. */
var TECKY_SHAPES={
  DOMECEK:{emoji:"🏠",name:{cs:"Domeček",sk:"Domček"},letters:false,
    points:[[50,6],[78,32],[68,32],[68,70],[60,48],[40,48],[32,70],[32,32],[22,32]]},
  HVEZDA:{emoji:"⭐",name:{cs:"Hvězda",sk:"Hviezda"},letters:false,
    points:[[50,6],[59,30],[85,30],[64,45],[72,70],[50,55],[28,70],[36,45],[15,30],[41,30]]},
  SRDICKO:{emoji:"❤️",name:{cs:"Srdíčko",sk:"Srdiečko"},letters:false,
    points:[[50,72],[26,52],[14,34],[20,16],[36,10],[50,24],[64,10],[80,16],[86,34],[74,52]]},
  STROM:{emoji:"🌳",name:{cs:"Strom",sk:"Strom"},letters:false,
    points:[[50,6],[68,26],[56,26],[76,46],[60,46],[60,70],[40,70],[40,46],[24,46],[44,26],[32,26]]},
  AUTICKO:{emoji:"🚗",name:{cs:"Autíčko",sk:"Autíčko"},letters:false,
    points:[[16,56],[20,42],[34,38],[45,26],[62,26],[74,38],[86,46],[84,58],[66,58],[58,67],[44,67],[36,58]]},
  RYBICKA:{emoji:"🐟",name:{cs:"Rybička",sk:"Rybička"},letters:true,
    points:[[18,40],[38,24],[62,22],[78,34],[88,18],[88,62],[78,46],[62,58],[38,56]]},
  MOTYL:{emoji:"🦋",name:{cs:"Motýl",sk:"Motýľ"},letters:true,
    points:[[50,30],[70,14],[86,22],[74,40],[84,56],[64,68],[50,54],[36,68],[16,56],[26,40],[14,22],[30,14]]},
  SLUNCE:{emoji:"☀️",name:{cs:"Slunce",sk:"Slnko"},letters:true,
    points:[[50,13],[64,17],[73,27],[77,40],[73,54],[64,63],[50,67],[37,63],[27,54],[23,40],[27,27],[37,17]]},
  LODKA:{emoji:"⛵",name:{cs:"Loďka",sk:"Loďka"},letters:true,
    points:[[50,8],[50,42],[74,42],[86,52],[74,68],[28,68],[16,52],[40,52],[28,42]]},
  KVETINA:{emoji:"🌻",name:{cs:"Květina",sk:"Kvet"},letters:true,
    points:[[50,10],[66,17],[72,33],[64,49],[50,56],[50,72],[36,49],[28,33],[34,17]]},
  RAKETA:{emoji:"🚀",name:{cs:"Raketa",sk:"Raketa"},letters:true,
    points:[[50,6],[64,22],[64,44],[80,60],[64,60],[64,73],[36,73],[36,60],[20,60],[36,44],[36,22]]},
  JABLKO:{emoji:"🍎",name:{cs:"Jablko",sk:"Jablko"},letters:false,
    points:[[50,22],[62,14],[70,24],[82,34],[78,56],[64,72],[50,66],[36,72],[22,56],[18,34],[30,24],[38,14]]}
};
function teckyLabels(count,useLetters){
  var out=[];
  for(var i=0;i<count;i++)
    out.push(useLetters?String.fromCharCode(65+i):String(i+1));
  return out;
}
function makeTeckyRound(varId,useLetters,layout){
  var shape=TECKY_SHAPES[varId]||TECKY_SHAPES.DOMECEK;
  var lay=layout||pick([
    {mirror:false,scale:1,dx:0,dy:0},
    {mirror:true,scale:1,dx:0,dy:0},
    {mirror:false,scale:0.88,dx:0,dy:2},
    {mirror:true,scale:0.9,dx:0,dy:-2},
    {mirror:false,scale:0.94,dx:-3,dy:0},
    {mirror:true,scale:0.94,dx:3,dy:0}]);
  var points=shape.points.map(function(p){
    var x=lay.mirror?100-p[0]:p[0];
    return [50+(x-50)*lay.scale+(lay.dx||0),
            40+(p[1]-40)*lay.scale+(lay.dy||0)];
  });
  return {shape:shape,points:points,layout:lay,
          labels:teckyLabels(points.length,!!useLetters),
          useLetters:!!useLetters};
}
function gameTecky(){
  var shape=TECKY_SHAPES[currentVariation]||TECKY_SHAPES.DOMECEK;
  var round=0,total=2;
  function lettersFor(r){
    /* Písmena jen pro 6–9 (a ne při méně objektech / lehčí úrovni);
       druhé kolo pro 6–9 přepne na druhý způsob, ať je to pestřejší. */
    if(age!=="6-9"||settings.fewerObjects||diffLevel()<0) return false;
    return r===0?!!shape.letters:!shape.letters;
  }
  function next(){
    if(round>=total){ finish(t("doneTecky")); return; }
    setDots(round,total); feedback("");
    var r=makeTeckyRound(currentVariation,lettersFor(round));
    setTask(t(r.useLetters?"teckyTaskLetter":"teckyTaskNum"));
    var body=$("game-body"); body.innerHTML="";
    var stage=document.createElement("div"); stage.className="dot-stage";
    var reveal=document.createElement("div"); reveal.className="dot-reveal";
    reveal.setAttribute("aria-hidden","true");
    reveal.textContent=r.shape.emoji; reveal.style.opacity="0.07";
    stage.appendChild(reveal);
    var svgWrap=document.createElement("div");
    svgWrap.innerHTML='<svg class="dot-lines" viewBox="0 0 100 80" '+
      'preserveAspectRatio="none" aria-hidden="true">'+
      '<polyline fill="none" stroke="#1F7A68" stroke-width="3" '+
      'stroke-linejoin="round" stroke-linecap="round" '+
      'vector-effect="non-scaling-stroke" points=""/></svg>';
    var line=svgWrap.querySelector("polyline");
    stage.appendChild(svgWrap.firstChild);
    var step=0,wrongThisStep=false;
    var highlightNext=age!=="6-9"||settings.fewerObjects||diffLevel()<0;
    var btns=[];
    function refresh(){
      var donePts=r.points.slice(0,step);
      if(step>=r.points.length) donePts=r.points.concat([r.points[0]]);
      line.setAttribute("points",donePts.map(function(p){
        return p[0].toFixed(1)+","+p[1].toFixed(1); }).join(" "));
      reveal.style.opacity=String(0.07+0.93*(step/r.points.length));
      btns.forEach(function(b,i){
        b.classList.toggle("done",i<step);
        b.classList.toggle("next",highlightNext&&i===step);
      });
    }
    r.points.forEach(function(p,i){
      var b=document.createElement("button");
      b.type="button"; b.className="dot-btn";
      b.dataset.order=i;
      b.style.left=p[0]+"%"; b.style.top=(p[1]/80*100)+"%";
      b.textContent=r.labels[i];
      b.setAttribute("aria-label",tf("teckyDot",{x:r.labels[i]}));
      b.addEventListener("click",function(){
        if(lock||i<step) return;
        if(i===step){
          step++; wrongThisStep=false; recordResult(true); refresh();
          if(step>=r.points.length){
            lock=true; praise();
            var why=showWhy(body,tf("teckyWhy",
              {x:r.shape.name[lang],emoji:r.shape.emoji}));
            if(settings.autoRead) speak(why.textContent);
            var tools=toolRow(body);
            var nextBtn=addToolBtn(tools,t("worldNext"),function(){
              lock=false; round++; next();
            },"finish");
            nextBtn.classList.add("world-next");
            if(nextBtn.focus) nextBtn.focus();
          }else{
            feedback(tf("teckyNext",{x:r.labels[step]}),true);
          }
        }else{
          if(!wrongThisStep){ wrongThisStep=true; recordResult(false); }
          b.classList.add("wrong");
          feedback(tf("teckyWrong",{x:r.labels[i],y:r.labels[step]}),false);
          setTimeout(function(){ b.classList.remove("wrong"); },700);
        }
      });
      btns.push(b); stage.appendChild(b);
    });
    body.appendChild(stage);
    refresh();
  }
  next();
}
