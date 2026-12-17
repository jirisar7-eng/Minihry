/* Samovy minihry 0.13.0 — katalog hry bubliny (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.bubliny = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("BARVY","🎨","Barvy","Farby"),
    V("CISLA","🔢","Čísla","Čísla"),
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("TVARY","🔷","Tvary","Tvary"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("HRACKY","🧸","Hračky","Hračky"),
    V("PISMENA","🔤","Písmena","Písmená"),
    V("JIDLO","🍞","Jídlo","Jedlo"),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("POCASI","🌈","Počasí","Počasie",true)
];
CATEGORY_RECORDS.push({id:"bubliny",mechanic:"bubble-choice",variations:VARIATION_RECORDS.bubliny,minAge:2,maxAge:9, img:IMG.klidne, pos:"50% 35%", chip:"c-lilac",
   name:{cs:"Klidné bubliny",sk:"Pokojné bubliny"},
   desc:{cs:"Najdi správnou bublinu",sk:"Nájdi správnu bublinu"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
