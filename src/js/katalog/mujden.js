/* Samovy minihry 0.13.0 — katalog hry mujden (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.mujden = [
    V("RANO","🌅","Ráno","Ráno"),
    V("DEN","☀️","Celý den","Celý deň"),
    V("VECER","🌇","Večer","Večer"),
    V("HRANI","🧸","Hraní a učení","Hranie a učenie"),
    V("JIDLO","🥣","Jídlo během dne","Jedlo počas dňa"),
    V("CASTI","🕐","Části dne","Časti dňa"),
    V("ODPOLEDNE","🌤️","Odpoledne","Popoludnie",true),
    V("VENKU","🌳","Venku","Vonku",true),
    V("HYGIENA","🪥","Mytí a čištění","Umývanie a čistenie",true),
    V("VIKEND","🧸","Víkend doma","Víkend doma",true),
    V("SKOLA","🎒","Den ve škole","Deň v škole",true),
    V("SPORT","⚽","Sportovní den","Športový deň",true)
];
CATEGORY_RECORDS.push({id:"mujden",mechanic:"day-sequence",variations:VARIATION_RECORDS.mujden,minAge:3,maxAge:9, img:IMG.den, pos:"50% 30%", chip:"c-coral",
   name:{cs:"Můj den",sk:"Môj deň"},
   desc:{cs:"Ráno, poledne, večer",sk:"Ráno, poludnie, večer"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
