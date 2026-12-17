/* Samovy minihry 0.13.0 — katalog hry kresleni (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.kresleni = [
    V("ZAHRADA","🌻","Zahrada","Záhrada"),
    V("LES","🌲","Les","Les"),
    V("OBLOHA","☀️","Obloha","Obloha"),
    V("DOMOV","🏠","Domov","Domov"),
    V("ZVIRATA","🐶","Zvířátka","Zvieratká"),
    V("RYBNIK","🐟","Rybník","Rybník"),
    V("FARMA","🐮","Farma","Farma",true),
    V("ZIMA","❄️","Zima","Zima",true),
    V("VECER","🌙","Večer","Večer",true),
    V("MORE","🌊","U moře","Pri mori",true),
    V("PODZIM","🍂","Podzim","Jeseň",true),
    V("KUCHYN","🍽️","Kuchyně","Kuchyňa",true)
];
CATEGORY_RECORDS.push({id:"kresleni",mechanic:"drawing",variations:VARIATION_RECORDS.kresleni,minAge:2,maxAge:9, img:IMG.kresleni, pos:"50% 35%", chip:"c-accent",
   name:{cs:"Nakresli si svět",sk:"Nakresli si svet"},
   desc:{cs:"Štětce, barvy a guma",sk:"Štetce, farby a guma"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
