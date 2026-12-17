/* Samovy minihry 0.13.0 — katalog hry nepatri (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.nepatri = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("DOMOV","🏠","Domov","Domov"),
    V("BARVY","🎨","Barvy","Farby"),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("SPORT","⚽","Sport","Šport",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SKOLA","🎒","Škola","Škola",true)
];
CATEGORY_RECORDS.push({id:"nepatri",mechanic:"odd-one-out",variations:VARIATION_RECORDS.nepatri,minAge:3,maxAge:9, img:IMG.nepatri, pos:"50% 50%", chip:"c-accent",
   name:{cs:"Kdo sem nepatří?",sk:"Kto sem nepatrí?"},
   desc:{cs:"Který obrázek je jiný?",sk:"Ktorý obrázok je iný?"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
