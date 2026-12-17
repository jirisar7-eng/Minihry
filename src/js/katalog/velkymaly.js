/* Samovy minihry 0.13.0 — katalog hry velkymaly (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.velkymaly = [
    V("ZVIRATKA","🐶","Zvířátka","Zvieratká"),
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("DOMOV","🏠","Domov","Domov"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("JIDLO","🍞","Jídlo","Jedlo"),
    V("TVARY","🔷","Tvary","Tvary"),
    V("MNOZSTVI","🔢","Množství","Množstvo"),
    V("VELIKOSTI","🐘","Velikosti","Veľkosti"),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"velkymaly",mechanic:"compare-size",variations:VARIATION_RECORDS.velkymaly,minAge:3,maxAge:9, img:IMG.velkymaly, pos:"50% 60%", chip:"c-accent",
   name:{cs:"Velký a malý",sk:"Veľký a malý"},
   desc:{cs:"Porovnávej velikost a množství",sk:"Porovnávaj veľkosť a množstvo"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
