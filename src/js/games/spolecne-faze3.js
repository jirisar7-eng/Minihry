/* Samovy minihry 0.12.0 — společné pro hry fáze 3 (modul, skládá scripts/build.js). */
/* ================= Fáze 3: nejvyšší přínos (0.5) =================
   Pět nových kategorií podle auditu FÁZE 0 §7 a kapitoly 07:
   Čí je to stín?, Co k sobě patří?, Kdo sem nepatří?, Co se stalo?,
   Kdepak se schoval? (scénová variace hledání).
   Obsah je katalog dat: každá variace má kurátorovanou sadu a
   generátor z ní skládá desítky konkrétních zadání. Řešení je vždy
   jednoznačné (hlídají testy): možnosti se neopakují, správná
   odpověď je mezi nimi právě jednou, dvojice se nekříží a u
   „nepatří“ sdílejí ostatní obrázky jednu pojmenovanou vlastnost.
   Položka obsahu: [emoji, český popisek, slovenský popisek]. */
function itemName(it){ return lang==="sk" ? it[2] : it[1]; }
