/* Samovy minihry 0.13.0 — katalog hry puzzle (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.puzzle = [
    V("SAM-NA-CESTE","🐶","Sam na cestě","Sam na ceste"),
    V("SAM-SPI","🌙","Sam spí","Sam spí"),
    V("SAM-ZPIVA","🎵","Sam zpívá","Sam spieva"),
    V("SAM-S-BUBNEM","🥁","Sam s bubnem","Sam s bubnom"),
    V("KAMINKY","🪨","Kamínky u Sama","Kamienky pri Samovi"),
    V("SAMOVA-SNIDANE","🍎","Samova snídaně","Samove raňajky"),
    V("SAM-V-ZIME","❄️","Sam v zimě","Sam v zime",true),
    V("SAM-V-LISTI","🍂","Sam v listí","Sam v lístí",true),
    V("SAM-U-KVETIN","🌸","Sam u květin","Sam pri kvetoch",true),
    V("SAM-S-DESNIKEM","☂️","Sam s deštníkem","Sam s dáždnikom",true),
    V("SAM-V-LETE","☀️","Sam v létě","Sam v lete",true),
    V("SAMUV-DEN","🌻","Samův den","Samov deň",true)
];
CATEGORY_RECORDS.push({id:"puzzle",mechanic:"puzzle",variations:VARIATION_RECORDS.puzzle,minAge:2,maxAge:9, img:"assets/hra-puzzle.webp", pos:"50% 50%", chip:"c-accent",
   name:{cs:"Skládání obrázku",sk:"Skladanie obrázka"},
   desc:{cs:"Puzzle podle věku",sk:"Puzzle podľa veku"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
