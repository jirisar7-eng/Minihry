/* Samovy minihry 0.13.0 — katalog hry bludiste (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.bludiste = [
    V("ZAHRADA","🌻","Zahrada","Záhrada"),
    V("LES","🌲","Les","Les"),
    V("LOUKA","🌼","Louka","Lúka"),
    V("CESTA-DOMU","🏠","Cesta domů","Cesta domov"),
    V("RYBNIK","🦆","U rybníka","Pri rybníku",true),
    V("FARMA","🐮","Na farmě","Na farme",true),
    V("OBLOHA","☁️","Pod oblohou","Pod oblohou",true),
    V("ZIMA","❄️","Zimní cesta","Zimná cesta",true),
    V("PODZIM","🍂","Podzimní cesta","Jesenná cesta",true),
    V("VECER","🌙","Večerní cesta","Večerná cesta",true),
    V("JARO","🌸","Jarní cesta","Jarná cesta",true),
    V("MORE","🌊","K moři","K moru",true)
];
CATEGORY_RECORDS.push({id:"bludiste",mechanic:"maze",variations:VARIATION_RECORDS.bludiste,minAge:4,maxAge:9, img:IMG.bludiste, pos:"50% 40%", chip:"",
   name:{cs:"Bludiště",sk:"Bludisko"},
   desc:{cs:"Doveď Sama domů",sk:"Doveď Sama domov"},
   age:{cs:"4–9 let",sk:"4–9 rokov"}});
