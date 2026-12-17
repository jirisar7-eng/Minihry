/* Samovy minihry 0.13.0 — katalog hry rozdil (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.rozdil = [
    V("ZAHRADA","🌻","Zahrada","Záhrada"),
    V("LES","🌲","Les","Les"),
    V("RYBNIK","🐟","Rybník","Rybník"),
    V("OBLOHA","☀️","Obloha","Obloha"),
    V("FARMA","🐷","Farma","Farma"),
    V("DOMOV","🏠","Domov","Domov"),
    V("LOUKA","🌼","Louka","Lúka",true),
    V("ZIMA","⛄","Zima","Zima",true),
    V("KUCHYN","🍽️","Kuchyně","Kuchyňa",true),
    V("HRISTE","⚽","Hřiště","Ihrisko",true),
    V("MORE","🌊","Moře","More",true),
    V("PODZIM","🍂","Podzim","Jeseň",true)
];
CATEGORY_RECORDS.push({id:"rozdil",mechanic:"difference",variations:VARIATION_RECORDS.rozdil,minAge:4,maxAge:9, img:IMG.leto, pos:"50% 30%", chip:"c-sky",
   name:{cs:"Najdi rozdíl",sk:"Nájdi rozdiel"},
   desc:{cs:"Co je na obrázku jinak?",sk:"Čo je na obrázku inak?"},
   age:{cs:"4–9 let",sk:"4–9 rokov"}});
