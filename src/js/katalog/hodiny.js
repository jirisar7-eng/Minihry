/* Samovy minihry 0.13.0 — katalog hry hodiny (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.hodiny = [
    V("CELE","🕐","Celé hodiny","Celé hodiny"),
    V("PUL","🕜","Půlhodiny","Polhodiny"),
    V("CELE-PUL","🕧","Celé a půl","Celé a pol"),
    V("DOPOLEDNE","🌅","Dopoledne","Dopoludnie"),
    V("ODPOLEDNE","🌤️","Odpoledne","Popoludnie"),
    V("VYZVA","⭐","Velká výzva","Veľká výzva"),
    V("RANO","🌄","Ranní hodiny","Ranné hodiny",true),
    V("POLEDNE","☀️","Kolem poledne","Okolo poludnia",true),
    V("VECER","🌇","Večerní hodiny","Večerné hodiny",true),
    V("CTVRTHODINY","🕒","Čtvrthodiny","Štvrťhodiny",true),
    V("CTVRT","🕒","Čtvrt hodiny","Štvrť hodiny",true),
    V("TRI-CTVRT","🕰️","Tři čtvrtě","Tri štvrte",true)
];
CATEGORY_RECORDS.push({id:"hodiny",mechanic:"clock-choice",variations:VARIATION_RECORDS.hodiny,minAge:5,maxAge:9, img:IMG.hodiny, pos:"50% 35%", chip:"c-sky",
   name:{cs:"Hodiny",sk:"Hodiny"},
   desc:{cs:"Kolik je hodin?",sk:"Koľko je hodín?"},
   age:{cs:"5–9 let",sk:"5–9 rokov"}});
