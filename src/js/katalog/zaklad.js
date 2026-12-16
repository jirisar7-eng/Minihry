/* Samovy minihry 0.13.0 — katalog: základ (Synthesis ID) (modul, skládá scripts/build.js). */
/* ============================================================
   Katalog kategorií a variací (Synthesis ID)
   Hra = kategorie: SYN-MINIHY-GAME-<HRA>
   Variace (téma):  SYN-MINIHY-GAME-<HRA>-<VARIACE>
   Variace jsou kurátorovaná témata; konkrétní zadání z nich
   vznikají generováním (náhodný výběr, pořadí, obtížnost),
   takže každá kategorie dává desítky různých zadání.
   ============================================================ */
function V(id,emoji,cs,sk,isNew){ return {id:id,emoji:emoji,name:{cs:cs,sk:sk},isNew:!!isNew}; }
var VARIATION_RECORDS = {};
var CATEGORY_RECORDS = [];
