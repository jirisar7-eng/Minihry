/* Samovy minihry 0.12.0 — zvuk: WebAudio syntéza (modul, skládá scripts/build.js). */
/* ================= Fáze 5a: zvukové hry (0.7) =================
   Zvuk se syntetizuje lokálně přes WebAudio, žádné externí soubory,
   žádný mikrofon. Hlasitost je klidná: obálka každého tónu má vrchol
   nejvýš 0,2 a za ní je kompresor, takže nevznikají náhlé hlasité
   zvuky. Rodičovský přepínač zvuku platí i tady: při vypnutém zvuku
   se AudioContext vůbec nevytvoří a každá hra má vizuální alternativu
   (barevné kameny a značka dalšího tónu, tečky rytmu, obrázková
   nápověda), takže žádná hra není bez zvuku nehratelná. Zvuky zvířat
   a prostředí jsou syntetizované napodobeniny, ne skutečné nahrávky. */
var audioCtx=null, audioMaster=null, activeSources=[], soundToken=0;
function ensureAudio(){
  if(!settings.sound) return null;
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(!AC) return null;
    if(!audioCtx){
      audioCtx=new AC();
      audioMaster=audioCtx.createGain();
      audioMaster.gain.value=0.6;
      if(audioCtx.createDynamicsCompressor){
        var comp=audioCtx.createDynamicsCompressor();
        audioMaster.connect(comp); comp.connect(audioCtx.destination);
      }else{
        audioMaster.connect(audioCtx.destination);
      }
    }
    if(audioCtx.state==="suspended"&&audioCtx.resume) audioCtx.resume();
    return audioCtx;
  }catch(e){ return null; }
}
function stopSounds(){
  soundToken=(soundToken||0)+1;
  if(!activeSources) activeSources=[];
  activeSources.slice().forEach(function(s){
    try{ s.stop(); }catch(e){}
  });
  activeSources=[];
}
function trackSource(src){
  activeSources.push(src);
  src.onended=function(){
    var i=activeSources.indexOf(src);
    if(i>=0) activeSources.splice(i,1);
  };
}
function envelope(ctx,delay,dur,vol,attack){
  var g=ctx.createGain();
  var t0=ctx.currentTime+delay;
  var peak=Math.min(0.2,vol||0.15);
  g.gain.setValueAtTime(0.0001,t0);
  g.gain.exponentialRampToValueAtTime(peak,t0+(attack||0.02));
  g.gain.exponentialRampToValueAtTime(0.0001,t0+Math.max(dur,0.05));
  g.connect(audioMaster);
  return g;
}
function tone(freq,opts){
  opts=opts||{};
  var ctx=ensureAudio(); if(!ctx) return false;
  try{
    var delay=opts.delay||0, dur=opts.dur||0.6;
    var osc=ctx.createOscillator();
    osc.type=opts.type||"sine";
    var t0=ctx.currentTime+delay;
    osc.frequency.setValueAtTime(freq,t0);
    if(opts.slideTo)
      osc.frequency.exponentialRampToValueAtTime(opts.slideTo,t0+dur);
    if(opts.vibrato&&ctx.createOscillator){
      var lfo=ctx.createOscillator(), lg=ctx.createGain();
      lfo.frequency.value=5; lg.gain.value=freq*0.006;
      lfo.connect(lg); lg.connect(osc.frequency);
      lfo.start(t0); lfo.stop(t0+dur+0.05); trackSource(lfo);
    }
    var out=envelope(ctx,delay,dur,opts.vol,opts.attack);
    if(opts.lowpass&&ctx.createBiquadFilter){
      var f=ctx.createBiquadFilter();
      f.type="lowpass"; f.frequency.value=opts.lowpass;
      osc.connect(f); f.connect(out);
    }else{
      osc.connect(out);
    }
    osc.start(t0); osc.stop(t0+dur+0.05);
    trackSource(osc);
    return true;
  }catch(e){ return false; }
}
function noiseSound(opts){
  opts=opts||{};
  var ctx=ensureAudio(); if(!ctx) return false;
  try{
    var delay=opts.delay||0, dur=opts.dur||0.5;
    var len=Math.max(1,Math.floor(ctx.sampleRate*dur));
    var buf=ctx.createBuffer(1,len,ctx.sampleRate);
    var data=buf.getChannelData(0);
    for(var i=0;i<len;i++) data[i]=Math.random()*2-1;
    var src=ctx.createBufferSource(); src.buffer=buf;
    var out=envelope(ctx,delay,dur,opts.vol,opts.attack||0.03);
    if(ctx.createBiquadFilter){
      var f=ctx.createBiquadFilter();
      f.type=opts.filter||"lowpass";
      f.frequency.value=opts.freq||800;
      if(opts.q) f.Q.value=opts.q;
      src.connect(f); f.connect(out);
    }else{
      src.connect(out);
    }
    var t0=ctx.currentTime+delay;
    src.start(t0); src.stop(t0+dur+0.05);
    trackSource(src);
    return true;
  }catch(e){ return false; }
}
/* Timbry nástrojů: stejná krátká melodie, jiná barva zvuku. */
