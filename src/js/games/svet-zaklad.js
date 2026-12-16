/* Samovy minihry 0.13.0 — svět kolem nás: základ dat (modul, skládá scripts/build.js). */
/* ---------- Svět kolem nás: počasí a zvířátka ---------- */
/* Otázka: emoji, otázka CZ/SK, 3 možnosti [emoji, popisek CZ, SK,
   1 = správná], vysvětlení CZ/SK. Jednoznačné, jednoduché fakty. */
function WQ(e,cs,sk,options,whyCs,whySk){
  return {emoji:e,q:{cs:cs,sk:sk},options:options,why:{cs:whyCs,sk:whySk}};
}
var WORLD_SETS = {};
