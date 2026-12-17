/* Samovy minihry 0.13.0 — katalog hry vzory (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.vzory = [
    V("BARVY","🎨","Barvy","Farby"),
    V("TVARY","🔷","Tvary","Tvary"),
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("CISLA","🔢","Čísla","Čísla"),
    V("VELIKOSTI","🐘","Velikosti","Veľkosti"),
    V("JIDLO","🍎","Jídlo","Jedlo",true),
    V("DOPRAVA","🚗","Doprava","Doprava",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"vzory",mechanic:"pattern",variations:VARIATION_RECORDS.vzory,minAge:5,maxAge:9, img:IMG.rada, pos:"50% 50%", chip:"c-lilac",
   name:{cs:"Vzory a řady",sk:"Vzory a rady"},
   desc:{cs:"Co bude dál?",sk:"Čo bude ďalej?"},
   age:{cs:"5–9 let",sk:"5–9 rokov"}});
