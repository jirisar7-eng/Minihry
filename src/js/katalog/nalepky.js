/* Samovy minihry 0.13.0 — katalog hry nalepky (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.nalepky = [
    V("ZAHRADA","🌻","Zahrada","Záhrada"),
    V("LES","🌲","Les","Les"),
    V("LOUKA","🌼","Louka","Lúka"),
    V("RYBNIK","🐟","Rybník","Rybník"),
    V("OBLOHA","☀️","Obloha","Obloha"),
    V("FARMA","🐷","Farma","Farma"),
    V("DOMOV","🏠","Domov","Domov",true),
    V("ZIMA","⛄","Zima","Zima",true),
    V("MORE","🌊","U moře","Pri mori",true),
    V("HRISTE","⚽","Hřiště","Ihrisko",true),
    V("PODZIM","🍂","Podzim","Jeseň",true),
    V("KUCHYN","🍽️","Kuchyně","Kuchyňa",true)
];
CATEGORY_RECORDS.push({id:"nalepky",mechanic:"stickers",variations:VARIATION_RECORDS.nalepky,minAge:2,maxAge:9, img:IMG.nalepky, pos:"50% 30%", chip:"c-coral",
   name:{cs:"Vytvoř si obrázek",sk:"Vytvor si obrázok"},
   desc:{cs:"Nálepky na pozadí",sk:"Nálepky na pozadie"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
