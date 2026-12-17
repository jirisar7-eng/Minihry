/* Samovy minihry 0.13.0 — katalog hry trideni (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.trideni = [
    V("ZVIRATA-DOPRAVA","🐶","Zvířata a doprava","Zvieratá a doprava"),
    V("OVOCE-ZELENINA","🍎","Ovoce a zelenina","Ovocie a zelenina"),
    V("PRIRODA-DOMOV","🌻","Příroda a domov","Príroda a domov"),
    V("OBLECENI-HRACKY","👕","Oblečení a hračky","Oblečenie a hračky"),
    V("LETA-JEZDI","✈️","Létá a jezdí","Lieta a jazdí"),
    V("PTACI-RYBY","🐦","Ptáci a ryby","Vtáky a ryby",true),
    V("JIDLO-PITI","🍞","Jídlo a pití","Jedlo a pitie",true),
    V("HUDBA-SPORT","🎵","Hudba a sport","Hudba a šport",true),
    V("KUCHYN-KOUPELNA","🍽️","Kuchyně a koupelna","Kuchyňa a kúpeľňa",true),
    V("CERVENE-MODRE","🔴","Červené a modré","Červené a modré",true),
    V("ZIMA-LETO","❄️","Zima a léto","Zima a leto",true),
    V("SKOLA-HRISTE","🎒","Škola a hřiště","Škola a ihrisko",true)
];
CATEGORY_RECORDS.push({id:"trideni",mechanic:"sorting",variations:VARIATION_RECORDS.trideni,minAge:3,maxAge:7, img:"assets/hra-trideni.webp", pos:"50% 50%", chip:"c-coral",
   name:{cs:"Třídění do košíků",sk:"Triedenie do košíkov"},
   desc:{cs:"Kam co patří?",sk:"Kam čo patrí?"},
   age:{cs:"3–7 let",sk:"3–7 rokov"}});
