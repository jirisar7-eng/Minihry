/* Samovy minihry 0.13.0 — katalog hry pismena (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.pismena = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","☀️","Příroda","Príroda"),
    V("DOMOV","🏠","Domov","Domov"),
    V("HRACKY","⚽","Hračky a sport","Hračky a šport"),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("SKOLA","🎒","Škola","Škola",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"pismena",mechanic:"letters",variations:VARIATION_RECORDS.pismena,minAge:5,maxAge:9, img:"assets/hra-slova.webp", pos:"50% 32%", chip:"",
   name:{cs:"První písmena",sk:"Prvé písmená"},
   desc:{cs:"Co začíná na A?",sk:"Čo sa začína na A?"},
   age:{cs:"5–9 let",sk:"5–9 rokov"}}  );
