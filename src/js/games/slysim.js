/* Samovy minihry 0.12.0 — hra Co slyšíš? (modul, skládá scripts/build.js). */
function gameSlysim(){
  gameSoundChoice({
    pools:ENV_POOLS,items:ENV_SOUNDS,
    taskKey:"slysimTask",doneKey:"doneSlysim",
    play:function(id){ stopSounds(); playEnvSound(id); }
  });
}
