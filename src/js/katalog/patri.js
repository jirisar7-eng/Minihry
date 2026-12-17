/* Samovy minihry 0.13.0 — katalog hry patri (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.patri = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("DOMOV","🏠","Domov","Domov"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("OBLECENI","🧣","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("SKOLA","🎒","Škola","Škola",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"patri",mechanic:"pairing",variations:VARIATION_RECORDS.patri,minAge:3,maxAge:9, img:IMG.patri, pos:"50% 35%", chip:"c-sky",
   name:{cs:"Co k sobě patří?",sk:"Čo k sebe patrí?"},
   desc:{cs:"Najdi správnou dvojici",sk:"Nájdi správnu dvojicu"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
