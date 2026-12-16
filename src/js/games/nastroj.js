/* Samovy minihry 0.12.0 — hra Poznej nástroj (modul, skládá scripts/build.js). */
function gameNastroj(){
  gameSoundChoice({
    pools:INSTRUMENT_POOLS,items:INSTRUMENTS,
    taskKey:"nastrojTask",doneKey:"doneNastroj",
    play:function(id){
      stopSounds();
      if(id==="buben"||id==="tamburina"||id==="drivko"||
         id==="maracas"||id==="djembe"){
        [0,0.45,0.9].forEach(function(d){ playTimbre(id==="drivko"?"drivka":id,0,d); });
      }else{
        [261.63,329.63,392.00].forEach(function(f,i){
          playTimbre(id,f,i*0.42);
        });
      }
    }
  });
}
