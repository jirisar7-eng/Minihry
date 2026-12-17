/* Samovy minihry 0.17.0 — katalog balíku 150 her (modul).
   15 motorů × 10 témat: 12 motorů se sloučilo jako nová témata
   pod existující kategorie (žádné duplicitní kategorie),
   3 motory jsou nové kategorie. Celkem +150 variací. */
var BALIK_THEME_META = [
  {id:"ZVIRATA",icon:"🐶",cs:"Zvířata",sk:"Zvieratá"},
  {id:"FARMA",icon:"🐮",cs:"Na farmě",sk:"Na farme"},
  {id:"LES",icon:"🌲",cs:"V lese",sk:"V lese"},
  {id:"MORE",icon:"🐠",cs:"U moře",sk:"Pri mori"},
  {id:"DOPRAVA",icon:"🚗",cs:"Doprava",sk:"Doprava"},
  {id:"JIDLO",icon:"🍎",cs:"Jídlo",sk:"Jedlo"},
  {id:"OVOCE-ZELENINA",icon:"🥕",cs:"Ovoce a zelenina",sk:"Ovocie a zelenina"},
  {id:"PRIRODA",icon:"🌻",cs:"Příroda",sk:"Príroda"},
  {id:"DOMOV",icon:"🏠",cs:"Domov",sk:"Domov"},
  {id:"VESMIR",icon:"🚀",cs:"Ve vesmíru",sk:"Vo vesmíre"},
];
function balikVariations(prefix,suffixCs,suffixSk){
  return BALIK_THEME_META.map(function(m){
    return V(prefix+m.id,m.icon,m.cs+suffixCs,m.sk+suffixSk,true);
  });
}
VARIATION_RECORDS.tukni.push.apply(VARIATION_RECORDS.tukni,balikVariations("BALIK-","",""));
VARIATION_RECORDS.pocitej.push.apply(VARIATION_RECORDS.pocitej,balikVariations("BALIK-","",""));
VARIATION_RECORDS.pexeso.push.apply(VARIATION_RECORDS.pexeso,balikVariations("BALIK-","",""));
VARIATION_RECORDS.trideni.push.apply(VARIATION_RECORDS.trideni,balikVariations("BALIK-","",""));
VARIATION_RECORDS.nepatri.push.apply(VARIATION_RECORDS.nepatri,balikVariations("BALIK-","",""));
VARIATION_RECORDS.pismena.push.apply(VARIATION_RECORDS.pismena,balikVariations("BALIK-","",""));
VARIATION_RECORDS.velkymaly.push.apply(VARIATION_RECORDS.velkymaly,balikVariations("BALIK-","",""));
VARIATION_RECORDS.stin.push.apply(VARIATION_RECORDS.stin,balikVariations("BALIK-","",""));
VARIATION_RECORDS.bludiste.push.apply(VARIATION_RECORDS.bludiste,balikVariations("BALIK-","",""));
VARIATION_RECORDS.kresleni.push.apply(VARIATION_RECORDS.kresleni,balikVariations("BALIK-","",""));
VARIATION_RECORDS.vzory.push.apply(VARIATION_RECORDS.vzory,
  balikVariations("BALIK-VZOR-"," – vzor"," – vzor")
    .concat(balikVariations("BALIK-RADA-"," – řada"," – rad")));
VARIATION_RECORDS.pocitani = balikVariations("BALIK-","","");
CATEGORY_RECORDS.push({id:"pocitani",mechanic:"math-choice",variations:VARIATION_RECORDS.pocitani,minAge:6,maxAge:9, img:"assets/hra-pocitani.webp", pos:"50% 50%", chip:"",
   name:{cs:"Počítání do deseti",sk:"Počítanie do desať"},
   desc:{cs:"Sčítání a odčítání s obrázky",sk:"Sčítanie a odčítanie s obrázkami"},
   age:{cs:"6–9 let",sk:"6–9 rokov"}});
VARIATION_RECORDS.poradi = balikVariations("BALIK-","","");
CATEGORY_RECORDS.push({id:"poradi",mechanic:"memory-sequence",variations:VARIATION_RECORDS.poradi,minAge:6,maxAge:9, img:"assets/hra-poradi.webp", pos:"50% 50%", chip:"",
   name:{cs:"Zapamatuj si pořadí",sk:"Zapamätaj si poradie"},
   desc:{cs:"Obrázky bliknou, ty je zopakuj",sk:"Obrázky bliknú, ty ich zopakuj"},
   age:{cs:"6–9 let",sk:"6–9 rokov"}});
VARIATION_RECORDS.pravda = balikVariations("BALIK-","","");
CATEGORY_RECORDS.push({id:"pravda",mechanic:"true-false",variations:VARIATION_RECORDS.pravda,minAge:6,maxAge:9, img:"assets/hra-pravda.webp", pos:"50% 50%", chip:"",
   name:{cs:"Pravda, nebo ne?",sk:"Pravda, alebo nie?"},
   desc:{cs:"Je to pravda? Rozhodni klidně",sk:"Je to pravda? Rozhodni pokojne"},
   age:{cs:"6–9 let",sk:"6–9 rokov"}});
