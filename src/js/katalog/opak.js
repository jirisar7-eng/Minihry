/* Samovy minihry 0.13.0 — katalog hry opak (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.opak = [
    V("VELKY-MALY","🐘","Velký a malý","Veľký a malý"),
    V("DEN-NOC","☀️","Den a noc","Deň a noc"),
    V("HORKY-STUDENY","🔥","Horký a studený","Horúci a studený"),
    V("RYCHLY-POMALY","🐇","Rychlý a pomalý","Rýchly a pomalý"),
    V("NAHORE-DOLE","☁️","Nahoře a dole","Hore a dole"),
    V("OTEVRENY-ZAVRENY","📖","Otevřený a zavřený","Otvorený a zatvorený"),
    V("PLNY-PRAZDNY","🔋","Plný a prázdný","Plný a prázdny"),
    V("SVETLY-TMAVY","💡","Světlý a tmavý","Svetlý a tmavý"),
    V("DLOUHY-KRATKY","🐍","Dlouhý a krátký","Dlhý a krátky"),
    V("MOKRY-SUCHY","💧","Mokrý a suchý","Mokrý a suchý"),
    V("TEZKY-LEHKY","🪨","Těžký a lehký","Ťažký a ľahký",true),
    V("VYSOKY-NIZKY","🦒","Vysoký a nízký","Vysoký a nízky",true)
];
CATEGORY_RECORDS.push({id:"opak",mechanic:"opposite-choice",variations:VARIATION_RECORDS.opak,minAge:4,maxAge:9, img:IMG.opak, pos:"50% 40%", chip:"c-coral",
   name:{cs:"Najdi opak",sk:"Nájdi opak"},
   desc:{cs:"Velký–malý, den–noc…",sk:"Veľký–malý, deň–noc…"},
   age:{cs:"4–9 let",sk:"4–9 rokov"}});
