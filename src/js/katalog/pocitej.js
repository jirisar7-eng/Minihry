/* Samovy minihry 0.13.0 — katalog hry pocitej (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.pocitej = [
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("TVARY","⭐","Tvary","Tvary"),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("OBLECENI","🧦","Oblečení","Oblečenie",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("POCASI","🌦️","Počasí","Počasie",true),
    V("JIDLO","🥐","Jídlo","Jedlo",true),
    V("DOMOV","🏠","Domov","Domov",true)
];
CATEGORY_RECORDS.push({id:"pocitej",mechanic:"counting",variations:VARIATION_RECORDS.pocitej,minAge:4,maxAge:8, img:"assets/hra-pocitej.webp", pos:"50% 50%", chip:"c-lilac",
   name:{cs:"Počítej obrázky",sk:"Počítaj obrázky"},
   desc:{cs:"Kolik toho je?",sk:"Koľko ich je?"},
   age:{cs:"4–8 let",sk:"4–8 rokov"}});
