/* Samovy minihry 0.13.0 — katalog hry sifry (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.sifry = [
    V("ZVIRATA-OBRAZKY","🐶","Zvířata – obrázky","Zvieratá – obrázky"),
    V("ZVIRATA-PISMENA","🔤","Zvířata – písmena","Zvieratá – písmená"),
    V("JIDLO-OBRAZKY","🍎","Jídlo – obrázky","Jedlo – obrázky"),
    V("JIDLO-PISMENA","🔤","Jídlo – písmena","Jedlo – písmená"),
    V("PRIRODA-OBRAZKY","🌻","Příroda – obrázky","Príroda – obrázky"),
    V("PRIRODA-PISMENA","🔤","Příroda – písmena","Príroda – písmená"),
    V("DOPRAVA-OBRAZKY","🚗","Doprava – obrázky","Doprava – obrázky"),
    V("DOPRAVA-PISMENA","🔤","Doprava – písmena","Doprava – písmená"),
    V("DOMOV-OBRAZKY","🏠","Domov – obrázky","Domov – obrázky"),
    V("DOMOV-PISMENA","🔤","Domov – písmena","Domov – písmená"),
    V("ZELENINA-OBRAZKY","🥕","Zelenina – obrázky","Zelenina – obrázky",true),
    V("SPORT-PISMENA","🔤","Sport – písmena","Šport – písmená",true)
];
CATEGORY_RECORDS.push({id:"sifry",mechanic:"cipher-word",variations:VARIATION_RECORDS.sifry,minAge:6,maxAge:9, img:IMG.sifry, pos:"50% 88%", chip:"c-coral",
   name:{cs:"Tajné šifry",sk:"Tajné šifry"},
   desc:{cs:"Rozlušti tajné slovo",sk:"Rozlúšti tajné slovo"},
   age:{cs:"6–9 let",sk:"6–9 rokov"}});
