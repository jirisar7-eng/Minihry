/* Samovy minihry 0.13.0 — hra Hodiny (modul, skládá scripts/build.js). */
/* ================= Fáze 5b: čas, slova, den a třídění (0.8) =================
   Hodiny kreslí kód jako SVG, ručičky se počítají z času (malá
   ručička se mezi hodinami posouvá přesně o polovinu), takže
   obrázek vždy sedí odpovědi. Skládání slov má česká a slovenská
   slova zvlášť (slabiky se skládají přesně na slovo v daném
   jazyce). Můj den řadí jen jednoznačné části dne a denní režim.
   Kam to patří? třídí odpad podle barev košů shodných v CZ i SK
   (modrá papír, žlutá plast, zelená sklo) a věci na jejich místa;
   sporné případy (tetrapak, baterie, rozbité sklo) záměrně nejsou.
   Emoce, bezpečnostní situace a provoz se nedělají. */

/* ---------- Hodiny: analogové hodiny kreslené kódem ---------- */
function clockHands(hour,minute){
  /* Úhly od dvanáctky po směru hodinových ručiček. Malá ručička
     ujde za hodinu 30°, za půl hodiny přesně 15°. */
  return {hourAngle:((hour%12)+minute/60)*30, minuteAngle:minute*6};
}
function clockPoint(angle,length){
  var rad=angle*Math.PI/180;
  return [100+length*Math.sin(rad),100-length*Math.cos(rad)];
}
function clockSvg(hour,minute){
  var hands=clockHands(hour,minute);
  var hp=clockPoint(hands.hourAngle,52);
  var mp=clockPoint(hands.minuteAngle,76);
  var svg='<svg class="clock-svg" viewBox="0 0 200 200" role="img" '+
    'aria-label="'+t("hodinyAlt")+'" data-hour="'+hour+
    '" data-minute="'+minute+'">';
  svg+='<circle cx="100" cy="100" r="94" fill="#FFFFFF" '+
    'stroke="#E9A820" stroke-width="7"/>';
  for(var i=0;i<12;i++){
    var outer=clockPoint(i*30,88), inner=clockPoint(i*30,79);
    svg+='<line x1="'+outer[0].toFixed(1)+'" y1="'+outer[1].toFixed(1)+
      '" x2="'+inner[0].toFixed(1)+'" y2="'+inner[1].toFixed(1)+
      '" stroke="#5A726B" stroke-width="4" stroke-linecap="round"/>';
  }
  svg+='<line class="clock-hour-hand" x1="100" y1="100" x2="'+
    hp[0].toFixed(1)+'" y2="'+hp[1].toFixed(1)+
    '" stroke="#D96A4E" stroke-width="10" stroke-linecap="round"/>';
  svg+='<line class="clock-minute-hand" x1="100" y1="100" x2="'+
    mp[0].toFixed(1)+'" y2="'+mp[1].toFixed(1)+
    '" stroke="#1F7A68" stroke-width="7" stroke-linecap="round"/>';
  svg+='<circle cx="100" cy="100" r="8" fill="#18332E"/>';
  /* Čísla až nakonec, aby je ručička neschovala (hlavně 6 u půl). */
  for(var j=0;j<12;j++){
    var num=clockPoint(j*30,64);
    svg+='<text x="'+num[0].toFixed(1)+'" y="'+(num[1]+7).toFixed(1)+
      '" text-anchor="middle" font-size="21" font-weight="800" '+
      'fill="#18332E" stroke="#FFFFFF" stroke-width="3" '+
      'paint-order="stroke">'+(j===0?12:j)+"</text>";
  }
  svg+="</svg>";
  return svg;
}
function clockLabel(time){ return time.hour+":"+(time.minute<10?"0":"")+time.minute; }
function clockPool(varId){
  /* Časy variace: celé hodiny, půlhodiny, dopoledne/odpoledne
     (ručičkové hodiny ukazují 1–12, proto i odpovědi 1–12). */
  var hours=[1,2,3,4,5,6,7,8,9,10,11,12], pool=[];
  function add(hs,minutes){
    hs.forEach(function(h){ minutes.forEach(function(m){
      pool.push({hour:h,minute:m}); }); });
  }
  if(varId==="CELE") add(hours,[0]);
  else if(varId==="PUL") add(hours,[30]);
  else if(varId==="DOPOLEDNE"){ add([7,8,9,10,11],[0,30]);
    pool.push({hour:12,minute:0}); } /* 12:30 už je odpoledne */
  else if(varId==="ODPOLEDNE"){ add([1,2,3,4,5],[0,30]);
    pool.push({hour:6,minute:0}); }
  else if(varId==="RANO") add([6,7,8,9],[0,30]);
  else if(varId==="POLEDNE") add([11,12,1],[0,30]);
  else if(varId==="VECER") add([6,7,8],[0,30]);
  else if(varId==="CTVRTHODINY") add(hours,[15,45]);
  /* Nové úrovně 0.16.9: jen čtvrt, jen tři čtvrtě. */
  else if(varId==="CTVRT") add(hours,[15]);
  else if(varId==="TRI-CTVRT") add(hours,[45]);
  else add(hours,[0,30]); /* CELE-PUL i VYZVA */
  return pool;
}
function makeClockRound(varId,count,close,used){
  var pool=clockPool(varId).filter(function(x){
    return !(used||[]).some(function(u){
      return u.hour===x.hour&&u.minute===x.minute; });
  });
  var target=pick(pool.length?pool:clockPool(varId));
  function shifted(dh,dm){
    var total=((target.hour%12)*60+target.minute+dh*60+dm+720)%720;
    var h=Math.floor(total/60); if(h===0) h=12;
    return {hour:h,minute:total%60};
  }
  /* Rušivé časy: lehčí daleko (±2–3 h), těžší blízko (±30 min, ±1 h).
     Vždy jiný čas než cíl a navzájem různé, takže správná odpověď
     je právě jedna. */
  var candidates=close
    ? [shifted(0,30),shifted(0,-30),shifted(1,0),shifted(-1,0)]
    : [shifted(2,0),shifted(-2,0),shifted(3,0),shifted(-3,0),
       shifted(0,30),shifted(1,0)];
  /* U variací Celé/Půl/Čtvrthodiny drží rušivé časy stejné
     minuty jako cíl, ať variace učí jen svůj druh času. */
  if(varId==="CELE"||varId==="PUL"||varId==="CTVRTHODINY"||
     varId==="CTVRT"||varId==="TRI-CTVRT")
    candidates=candidates.filter(function(c){
      return c.minute===target.minute; })
      .concat([shifted(1,0),shifted(-1,0),shifted(2,0),shifted(-2,0)]);
  var options=[target];
  shuffle(candidates).forEach(function(c){
    if(options.length<count &&
       !options.some(function(o){
         return o.hour===c.hour&&o.minute===c.minute; }))
      options.push(c);
  });
  return {target:target,options:shuffle(options)};
}
/* Tradiční pojmenování času (čtvrt na čtyři, půl čtvrté,
   tři čtvrtě na čtyři; SK štvrť na štyri, pol štvrtej). */
var CLOCK_NEXT_CS=["jednu","dvě","tři","čtyři","pět","šest","sedm",
  "osm","devět","deset","jedenáct","dvanáct"];
var CLOCK_NEXT_SK=["jednu","dve","tri","štyri","päť","šesť","sedem",
  "osem","deväť","desať","jedenásť","dvanásť"];
var CLOCK_HALF_CS=["jedné","druhé","třetí","čtvrté","páté","šesté",
  "sedmé","osmé","deváté","desáté","jedenácté","dvanácté"];
var CLOCK_HALF_SK=["jednej","druhej","tretej","štvrtej","piatej",
  "šiestej","siedmej","ôsmej","deviatej","desiatej","jedenástej",
  "dvanástej"];
function clockWhy(time){
  var next=time.hour===12?1:time.hour+1;
  var nextName=(lang==="sk"?CLOCK_NEXT_SK:CLOCK_NEXT_CS)[next-1];
  var halfName=(lang==="sk"?CLOCK_HALF_SK:CLOCK_HALF_CS)[next-1];
  if(time.minute===0)
    return tf("hodinyWhyWhole",{h:time.hour,time:clockLabel(time)});
  if(time.minute===15)
    return tf("hodinyWhyQuarter",
      {h:time.hour,num:3,trad:nextName,time:clockLabel(time)});
  if(time.minute===45)
    return tf("hodinyWhyThreeQuarter",
      {trad:nextName,time:clockLabel(time)});
  return tf("hodinyWhyHalf",
    {h:time.hour,next:next,trad:halfName,time:clockLabel(time)});
}
function gameHodiny(){
  var round=0,total=5,used=[];
  function closeDistractors(){
    return currentVariation==="VYZVA"||currentVariation==="CTVRTHODINY"||
      diffLevel()>0||
      (age==="6-9"&&!settings.fewerObjects);
  }
  function next(){
    if(round>=total){ finish(t("doneHodiny")); return; }
    setDots(round,total); feedback("");
    setTask(t("hodinyTask"));
    /* Pro nejmenší a lehčí úroveň jen celé hodiny, i když si dítě
       vybralo půlhodiny — variace zůstává, obtížnost se přizpůsobí. */
    var varId=currentVariation;
    if((age==="2-4"||diffLevel()<0)&&
       (varId==="PUL"||varId==="CELE-PUL"||varId==="VYZVA"||
        varId==="CTVRTHODINY"||varId==="CTVRT"||varId==="TRI-CTVRT"))
      varId="CELE";
    var r=makeClockRound(varId,optionCount(),closeDistractors(),used);
    used.push(r.target);
    var body=$("game-body"); body.innerHTML="";
    var pic=document.createElement("div"); pic.className="big-picture";
    pic.innerHTML=clockSvg(r.target.hour,r.target.minute);
    body.appendChild(pic);
    var wrap=document.createElement("div"); wrap.className="choices";
    r.options.forEach(function(opt){
      var b=document.createElement("button");
      b.type="button"; b.className="choice num";
      b.textContent=clockLabel(opt);
      b.setAttribute("aria-label",clockLabel(opt));
      b.addEventListener("click",function(){
        if(lock) return;
        if(opt.hour===r.target.hour&&opt.minute===r.target.minute){
          lock=true; b.classList.add("correct"); recordResult(true);
          feedback(pick(t("praise")),true);
          showWhy(body,clockWhy(r.target));
          if(settings.autoRead) speak(clockWhy(r.target));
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
