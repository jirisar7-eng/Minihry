/* Samovy minihry 0.13.0 — katalog hry pribeh (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.pribeh = [
    V("DOMOV","🏠","Doma","Doma"),
    V("PRIRODA","🌻","Příroda","Príroda"),
    V("ZVIRATA","🐶","Zvířata","Zvieratá"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("CESTA","🚗","Cesta","Cesta"),
    V("ROK","🍂","Rok a počasí","Rok a počasie"),
    V("ZAHRADA","🌻","Na zahradě","V záhrade",true),
    V("VODA","💧","U vody","Pri vode",true),
    V("ZIMA","❄️","V zimě","V zime",true),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("SKOLA","🎒","Ve škole","V škole",true),
    V("SPORT","⚽","Sport","Šport",true)
];
CATEGORY_RECORDS.push({id:"pribeh",mechanic:"sequencing",variations:VARIATION_RECORDS.pribeh,minAge:3,maxAge:9, img:IMG.pribeh, pos:"50% 72%", chip:"c-coral",
   name:{cs:"Co se stalo?",sk:"Čo sa stalo?"},
   desc:{cs:"Seřaď příběh od začátku",sk:"Zoraď príbeh od začiatku"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
