/* Samovy minihry 0.13.0 — zvuk: barvy tónů a zvuky prostředí (modul, skládá scripts/build.js). */
function playTimbre(kind,freq,delay){
  delay=delay||0;
  if(kind==="klavir"){
    tone(freq,{type:"triangle",dur:0.9,delay:delay,vol:0.18});
    tone(freq*2,{type:"sine",dur:0.5,delay:delay,vol:0.06});
  }else if(kind==="xylofon"){
    tone(freq*2,{type:"sine",dur:0.45,delay:delay,vol:0.15});
    tone(freq*6,{type:"sine",dur:0.15,delay:delay,vol:0.03});
  }else if(kind==="zvon"){
    tone(freq,{type:"sine",dur:1.4,delay:delay,vol:0.16});
    tone(freq*2.76,{type:"sine",dur:0.8,delay:delay,vol:0.05});
    tone(freq*5.4,{type:"sine",dur:0.35,delay:delay,vol:0.02});
  }else if(kind==="fletna"){
    tone(freq,{type:"sine",dur:0.75,delay:delay,vol:0.15,
               attack:0.09,vibrato:true});
    tone(freq*2,{type:"sine",dur:0.6,delay:delay,vol:0.03,attack:0.09});
  }else if(kind==="housle"){
    tone(freq,{type:"sawtooth",dur:0.85,delay:delay,vol:0.09,
               attack:0.16,vibrato:true,lowpass:1800});
  }else if(kind==="kytara"){
    tone(freq,{type:"triangle",dur:0.8,delay:delay,vol:0.17});
    tone(freq*3,{type:"sine",dur:0.25,delay:delay,vol:0.04});
  }else if(kind==="trumpeta"){
    tone(freq,{type:"sawtooth",dur:0.7,delay:delay,vol:0.08,
               attack:0.06,lowpass:1400});
    tone(freq*2,{type:"sawtooth",dur:0.6,delay:delay,vol:0.03,
                 attack:0.06,lowpass:2000});
  }else if(kind==="buben"){
    noiseSound({dur:0.18,delay:delay,vol:0.14,freq:900});
    tone(150,{type:"sine",dur:0.25,delay:delay,vol:0.16,slideTo:65});
  }else if(kind==="tamburina"){
    noiseSound({dur:0.28,delay:delay,vol:0.09,filter:"highpass",freq:4500});
    noiseSound({dur:0.18,delay:delay+0.07,vol:0.06,filter:"highpass",freq:6000});
  }else if(kind==="drivka"){
    tone(820,{type:"square",dur:0.07,delay:delay,vol:0.07,lowpass:2400});
    noiseSound({dur:0.05,delay:delay,vol:0.05,filter:"bandpass",freq:1800,q:2});
  }else if(kind==="tlesk"){
    [0,0.035,0.08].forEach(function(d){
      noiseSound({dur:0.09,delay:delay+d,vol:0.1,
                  filter:"bandpass",freq:1500,q:1.2});
    });
  }else if(kind==="banjo"){
    tone(freq,{type:"triangle",dur:0.45,delay:delay,vol:0.16});
    tone(freq*2,{type:"sine",dur:0.2,delay:delay,vol:0.05});
  }else if(kind==="harfa"){
    tone(freq,{type:"sine",dur:1.0,delay:delay,vol:0.14});
    tone(freq*1.5,{type:"sine",dur:0.8,delay:delay+0.08,vol:0.05});
  }else if(kind==="akordeon"){
    tone(freq,{type:"sawtooth",dur:0.8,delay:delay,vol:0.07,attack:0.08,lowpass:1200});
    tone(freq*1.5,{type:"sawtooth",dur:0.8,delay:delay,vol:0.04,attack:0.08,lowpass:1200});
  }else if(kind==="saxofon"){
    tone(freq,{type:"sawtooth",dur:0.8,delay:delay,vol:0.08,attack:0.07,vibrato:true,lowpass:1100});
  }else if(kind==="maracas"){
    noiseSound({dur:0.16,delay:delay,vol:0.09,filter:"highpass",freq:5500});
    noiseSound({dur:0.14,delay:delay+0.16,vol:0.07,filter:"highpass",freq:6500});
  }else if(kind==="djembe"){
    noiseSound({dur:0.14,delay:delay,vol:0.1,freq:700});
    tone(190,{type:"sine",dur:0.3,delay:delay,vol:0.17,slideTo:85});
  }else if(kind==="kapka"){
    tone(freq||880,{type:"sine",dur:0.28,delay:delay,vol:0.14,
                    slideTo:(freq||880)*0.45});
  }else{
    tone(freq||440,{dur:0.6,delay:delay,vol:0.15});
  }
  return settings.sound;
}
/* Zvuky prostředí a zvířat: syntetizované napodobeniny. */
function playEnvSound(id){
  if(!settings.sound) return false;
  if(id==="zvon"){ playTimbre("zvon",659.25,0); playTimbre("zvon",659.25,0.55); }
  else if(id==="hodiny"){
    for(var i=0;i<4;i++)
      tone(i%2?1250:950,{type:"square",dur:0.045,delay:i*0.42,vol:0.045,lowpass:2600});
  }
  else if(id==="kapka"){
    playTimbre("kapka",980,0); playTimbre("kapka",880,0.5);
    playTimbre("kapka",1040,1.0);
  }
  else if(id==="klepani"){
    [0,0.32,0.64].forEach(function(d){
      tone(210,{type:"sine",dur:0.12,delay:d,vol:0.16,slideTo:120});
      noiseSound({dur:0.06,delay:d,vol:0.07,freq:700});
    });
  }
  else if(id==="telefon"){
    [0,0.5].forEach(function(d){
      tone(1046,{type:"sine",dur:0.32,delay:d,vol:0.09});
      tone(1318,{type:"sine",dur:0.32,delay:d,vol:0.07});
    });
  }
  else if(id==="ptacek"){
    [0,0.28,0.56].forEach(function(d,i){
      tone(2400+i*250,{type:"sine",dur:0.16,delay:d,vol:0.08,
                       slideTo:3100+i*200});
    });
  }
  else if(id==="dest"){
    noiseSound({dur:1.7,vol:0.11,freq:1600,attack:0.25});
    noiseSound({dur:1.7,vol:0.05,filter:"highpass",freq:3500,attack:0.3});
  }
  else if(id==="vitr"){
    noiseSound({dur:1.8,vol:0.1,freq:420,attack:0.55});
    noiseSound({dur:1.8,delay:0.25,vol:0.05,freq:650,attack:0.7});
  }
  else if(id==="vcela"){
    tone(185,{type:"sawtooth",dur:1.3,vol:0.05,attack:0.2,lowpass:700,vibrato:true});
  }
  else if(id==="vlny"){
    noiseSound({dur:1.1,vol:0.11,freq:750,attack:0.45});
    noiseSound({dur:1.1,delay:0.9,vol:0.09,freq:650,attack:0.45});
  }
  else if(id==="potok"){
    noiseSound({dur:1.7,vol:0.08,filter:"bandpass",freq:1100,q:0.7,attack:0.25});
    playTimbre("kapka",760,0.35); playTimbre("kapka",690,0.9);
  }
  else if(id==="zabka"){
    [0,0.45].forEach(function(d){
      tone(150,{type:"square",dur:0.22,delay:d,vol:0.06,lowpass:500,slideTo:110});
    });
  }
  else if(id==="cvrcek"){
    for(var j=0;j<6;j++)
      tone(4200,{type:"sine",dur:0.07,delay:j*0.22,vol:0.035});
  }
  else if(id==="sova"){
    tone(392,{type:"sine",dur:0.38,vol:0.12,attack:0.08,slideTo:370});
    tone(392,{type:"sine",dur:0.5,delay:0.55,vol:0.12,attack:0.08,slideTo:349});
  }
  else if(id==="pes"){
    [0,0.42].forEach(function(d){
      tone(320,{type:"square",dur:0.16,delay:d,vol:0.07,lowpass:900,slideTo:150});
      noiseSound({dur:0.1,delay:d,vol:0.06,freq:900});
    });
  }
  else if(id==="kocka"){
    tone(720,{type:"sine",dur:0.42,vol:0.1,attack:0.08,vibrato:true,slideTo:520});
    tone(860,{type:"sine",dur:0.4,delay:0.55,vol:0.09,attack:0.08,vibrato:true,slideTo:600});
  }
  else if(id==="kachna"){
    [0,0.4].forEach(function(d){
      tone(230,{type:"square",dur:0.2,delay:d,vol:0.06,lowpass:650,slideTo:160});
    });
  }
  else if(id==="budik"){
    for(var b=0;b<4;b++)
      tone(1568,{type:"sine",dur:0.14,delay:b*0.3,vol:0.07});
  }
  else if(id==="konvice"){
    tone(1750,{type:"sine",dur:1.1,vol:0.05,attack:0.3,slideTo:2150});
    noiseSound({dur:1.1,vol:0.04,filter:"highpass",freq:4000,attack:0.3});
  }
  else if(id==="listi"){
    [0,0.35,0.7].forEach(function(d){
      noiseSound({dur:0.32,delay:d,vol:0.07,filter:"bandpass",freq:2600,q:0.8,attack:0.08});
    });
  }
  else if(id==="snih"){
    [0,0.45,0.9].forEach(function(d){
      noiseSound({dur:0.18,delay:d,vol:0.1,freq:520,attack:0.02});
    });
  }
  else{ return false; }
  return true;
}
function soundOffNote(body){
  if(settings.sound) return null;
  var note=document.createElement("div");
  note.className="sound-note"; note.textContent="🔇 "+t("soundOffNote");
  body.appendChild(note);
  return note;
}
