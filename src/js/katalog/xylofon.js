/* Samovy minihry 0.13.0 — katalog hry xylofon (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.xylofon = [
    V("VOLNE","🎵","Volné hraní","Voľné hranie"),
    V("STUPNICE","🌈","Stupnice","Stupnica"),
    V("JARO","🌸","Písnička Jaro","Pesnička Jar"),
    V("DEST","🌧️","Písnička Déšť","Pesnička Dážď"),
    V("SLUNCE","☀️","Písnička Slunce","Pesnička Slnko"),
    V("VECER","🌙","Písnička Večer","Pesnička Večer"),
    V("RANO","🌅","Písnička Ráno","Pesnička Ráno",true),
    V("LOUKA","🌼","Písnička Louka","Pesnička Lúka",true),
    V("VODA","💧","Písnička Voda","Pesnička Voda",true),
    V("HVEZDICKA","⭐","Písnička Hvězdička","Pesnička Hviezdička",true),
    V("LES","🌲","Písnička Les","Pesnička Les",true),
    V("MORE","🌊","Písnička Moře","Pesnička More",true)
];
CATEGORY_RECORDS.push({id:"xylofon",mechanic:"music-freeplay",variations:VARIATION_RECORDS.xylofon,minAge:2,maxAge:9, img:IMG.hymna, pos:"50% 35%", chip:"c-accent",
   name:{cs:"Samův xylofon",sk:"Samov xylofón"},
   desc:{cs:"Barevné kameny a písničky",sk:"Farebné kamene a pesničky"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
