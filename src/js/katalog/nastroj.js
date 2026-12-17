/* Samovy minihry 0.13.0 — katalog hry nastroj (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.nastroj = [
    V("ZACATEK","🎵","První nástroje","Prvé nástroje"),
    V("KLAVESY","🎹","Klávesy a struny","Klávesy a struny"),
    V("BICI","🥁","Bicí nástroje","Bicie nástroje"),
    V("MELODIE","🎻","Melodické nástroje","Melodické nástroje"),
    V("VSECHNY","🎺","Všechny nástroje","Všetky nástroje"),
    V("STRUNY","🎸","Strunné nástroje","Strunové nástroje",true),
    V("DECHY","🎺","Dechové nástroje","Dychové nástroje",true),
    V("RYTMUS-NASTROJE","🪇","Rytmické nástroje","Rytmické nástroje",true),
    V("KONCERT","🎼","Na koncertě","Na koncerte",true),
    V("NOVE-NASTROJE","🪕","Nové nástroje","Nové nástroje",true),
    V("MALY-KONCERT","🎼","Malý koncert","Malý koncert",true),
    V("OBLIBENE","⭐","Oblíbené nástroje","Obľúbené nástroje",true)
];
CATEGORY_RECORDS.push({id:"nastroj",mechanic:"instrument-choice",variations:VARIATION_RECORDS.nastroj,minAge:3,maxAge:9, img:IMG.nastroj, pos:"50% 45%", chip:"c-lilac",
   name:{cs:"Poznej nástroj",sk:"Spoznaj nástroj"},
   desc:{cs:"Klavír, buben, zvon…",sk:"Klavír, bubon, zvon…"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
