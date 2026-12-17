/* Samovy minihry 0.13.0 — katalog hry tukni (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.tukni = [
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("BARVY","🎨","Barvy","Farby"),
    V("TVARY","🔷","Tvary","Tvary"),
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("DOPRAVA","🚗","Doprava","Doprava"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("DOMOV","🏠","Domov","Domov",true),
    V("HRACKY","⚽","Hračky","Hračky",true),
    V("JIDLO","🍞","Jídlo","Jedlo",true),
    V("OBLECENI","👕","Oblečení","Oblečenie",true),
    V("ZELENINA","🥕","Zelenina","Zelenina",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"tukni",mechanic:"choice",variations:VARIATION_RECORDS.tukni,minAge:2,maxAge:6, img:"assets/hra-tukni.webp", pos:"50% 82%", chip:"",
   name:{cs:"Ťukni a najdi",sk:"Ťukni a nájdi"},
   desc:{cs:"Zvířata, barvy a tvary",sk:"Zvieratá, farby a tvary"},
   age:{cs:"2–6 let",sk:"2–6 rokov"}});
