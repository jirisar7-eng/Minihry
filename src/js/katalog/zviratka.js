/* Samovy minihry 0.13.0 — katalog hry zviratka (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.zviratka = [
    V("FARMA","🐮","Na farmě","Na farme"),
    V("LES","🦉","V lese","V lese"),
    V("VODA","🐟","U vody","Pri vode"),
    V("LOUKA","🐝","Na louce","Na lúke"),
    V("PTACI","🐦","Ptáci","Vtáky"),
    V("DOMA","🐶","Zvířátka doma","Zvieratká doma"),
    V("MORE","🐳","V moři","V mori",true),
    V("MLADATA","🐣","Mláďata","Mláďatá",true),
    V("HMYZ","🐞","Hmyz","Hmyz",true),
    V("ZIMA","🦊","Zvířátka v zimě","Zvieratká v zime",true),
    V("SAVANA","🦁","Na savaně","Na savane",true),
    V("POLARNI","🐧","U polárního kruhu","Pri polárnom kruhu",true)
];
CATEGORY_RECORDS.push({id:"zviratka",mechanic:"world-choice",variations:VARIATION_RECORDS.zviratka,minAge:3,maxAge:9, img:IMG.zviratka, pos:"50% 30%", chip:"",
   name:{cs:"Naše zvířátka",sk:"Naše zvieratká"},
   desc:{cs:"Kde zvířátka žijí?",sk:"Kde zvieratká žijú?"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
