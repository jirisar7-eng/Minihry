/* Samovy minihry 0.13.0 — katalog hry pexeso (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.pexeso = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("OVOCE","🍎","Ovoce a jídlo","Ovocie a jedlo"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("DOMOV","🏠","Domov","Domov"),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("SPORT","⚽","Sport","Šport",true),
    V("TVARY","⭐","Tvary","Tvary",true)
];
CATEGORY_RECORDS.push({id:"pexeso",mechanic:"memory",variations:VARIATION_RECORDS.pexeso,minAge:3,maxAge:9, img:"assets/hra-pexeso.webp", pos:"50% 50%", chip:"c-sky",
   name:{cs:"Pexeso",sk:"Pexeso"},
   desc:{cs:"Najdi stejné obrázky",sk:"Nájdi rovnaké obrázky"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
