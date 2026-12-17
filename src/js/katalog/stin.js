/* Samovy minihry 0.13.0 — katalog hry stin (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.stin = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("DOMOV","🏠","Domov","Domov"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("TVARY","🔷","Tvary","Tvary"),
    V("JIDLO","🍞","Jídlo","Jedlo",true),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"stin",mechanic:"shadow",variations:VARIATION_RECORDS.stin,minAge:2,maxAge:9, img:IMG.stin, pos:"50% 35%", chip:"c-lilac",
   name:{cs:"Čí je to stín?",sk:"Čí je to tieň?"},
   desc:{cs:"Poznej obrázek podle stínu",sk:"Spoznaj obrázok podľa tieňa"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
