/* Samovy minihry 0.13.0 — katalog hry slova (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.slova = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("DOMOV","🏠","Domov","Domov"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("SKOLA","🎒","Škola","Škola",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"slova",mechanic:"word-build",variations:VARIATION_RECORDS.slova,minAge:5,maxAge:9, img:IMG.slova, pos:"50% 50%", chip:"c-accent",
   name:{cs:"Skládání slov",sk:"Skladanie slov"},
   desc:{cs:"Poskládej slovo z dílků",sk:"Poskladaj slovo z dielikov"},
   age:{cs:"5–9 let",sk:"5–9 rokov"}});
