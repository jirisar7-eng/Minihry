/* Samovy minihry 0.13.0 — katalog hry codela (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.codela = [
    V("DOMA","🏠","Doma","Doma"),
    V("VENKU","🌳","Venku","Vonku"),
    V("ZVIRATKA","🐶","Zvířátka","Zvieratká"),
    V("SPORT","⚽","Sport","Šport"),
    V("HUDBA","🎵","Hudba","Hudba"),
    V("JIDLO","🍎","Jídlo","Jedlo"),
    V("SKOLA","🎒","Škola","Škola"),
    V("VODA","💧","U vody","Pri vode"),
    V("ZAHRADA","🌻","Na zahradě","V záhrade"),
    V("VECER","🌙","Večer","Večer"),
    V("ZIMA","⛄","V zimě","V zime",true),
    V("LETO","☀️","V létě","V lete",true)
];
CATEGORY_RECORDS.push({id:"codela",mechanic:"verb-choice",variations:VARIATION_RECORDS.codela,minAge:4,maxAge:9, img:IMG.codela, pos:"50% 25%", chip:"c-sky",
   name:{cs:"Co právě dělá?",sk:"Čo práve robí?"},
   desc:{cs:"Co se na obrázku děje?",sk:"Čo sa na obrázku deje?"},
   age:{cs:"4–9 let",sk:"4–9 rokov"}});
