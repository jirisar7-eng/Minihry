/* Samovy minihry 0.13.0 — katalog hry schoval (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.schoval = [
    V("ZAHRADA","🌻","Zahrada","Záhrada"),
    V("LES","🌲","Les","Les"),
    V("RYBNIK","🐟","Rybník","Rybník"),
    V("FARMA","🐷","Farma","Farma"),
    V("DOMOV","🏠","Domov","Domov"),
    V("OBLOHA","☀️","Obloha","Obloha"),
    V("LOUKA","🌼","Louka","Lúka",true),
    V("KUCHYN","🍽️","Kuchyně","Kuchyňa",true),
    V("ZIMA","⛄","Zima","Zima",true),
    V("HRISTE","⚽","Hřiště","Ihrisko",true),
    V("MORE","🌊","Moře","More",true),
    V("PODZIM","🍂","Podzim","Jeseň",true)
];
CATEGORY_RECORDS.push({id:"schoval",mechanic:"scene-search",variations:VARIATION_RECORDS.schoval,minAge:2,maxAge:9, img:IMG.schoval, pos:"50% 35%", chip:"",
   name:{cs:"Kdepak se schoval?",sk:"Kde sa schoval?"},
   desc:{cs:"Hledej obrázek ve scéně",sk:"Hľadaj obrázok v scéne"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
