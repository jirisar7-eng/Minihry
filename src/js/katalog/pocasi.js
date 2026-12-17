/* Samovy minihry 0.13.0 — katalog hry pocasi (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.pocasi = [
    V("JARO","🌸","Jaro","Jar"),
    V("LETO","☀️","Léto","Leto"),
    V("PODZIM","🍂","Podzim","Jeseň"),
    V("ZIMA","❄️","Zima","Zima"),
    V("POCASI","🌦️","Počasí","Počasie"),
    V("OBLECENI","🧣","Oblečení podle počasí","Oblečenie podľa počasia"),
    V("DEN-NOC","🌙","Den a noc","Deň a noc",true),
    V("OBLOHA","☁️","Obloha","Obloha",true),
    V("VODA","💧","Voda v přírodě","Voda v prírode",true),
    V("ZAHRADA-ROK","🌻","Rok na zahradě","Rok v záhrade",true),
    V("LES","🌲","Počasí v lese","Počasie v lese",true),
    V("MORE","🌊","Počasí u moře","Počasie pri mori",true)
];
CATEGORY_RECORDS.push({id:"pocasi",mechanic:"world-choice",variations:VARIATION_RECORDS.pocasi,minAge:3,maxAge:9, img:IMG.pocasi, pos:"50% 30%", chip:"c-sky",
   name:{cs:"Počasí a roční období",sk:"Počasie a ročné obdobia"},
   desc:{cs:"Jaro, léto, podzim, zima",sk:"Jar, leto, jeseň, zima"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
