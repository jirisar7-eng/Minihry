/* Samovy minihry 0.13.0 — katalog hry tvarovy (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.tvarovy = [
    V("DOMECEK","🏠","Domeček","Domček"),
    V("STROM","🌳","Strom","Strom"),
    V("AUTICKO","🚗","Autíčko","Autíčko"),
    V("LODKA","⛵","Loďka","Loďka"),
    V("KVETINA","🌻","Květina","Kvet"),
    V("SLUNCE","☀️","Slunce","Slnko"),
    V("RYBICKA","🐟","Rybička","Rybička"),
    V("MOTYL","🦋","Motýl","Motýľ"),
    V("VLACEK","🚂","Vláček","Vláčik"),
    V("RAKETA","🚀","Raketa","Raketa"),
    V("SNEHULAK","⛄","Sněhulák","Snehuliak",true),
    V("JABLKO","🍎","Jablko","Jablko",true)
];
CATEGORY_RECORDS.push({id:"tvarovy",mechanic:"shape-build",variations:VARIATION_RECORDS.tvarovy,minAge:3,maxAge:9, img:IMG.tvarovy, pos:"50% 50%", chip:"c-lilac",
   name:{cs:"Tvarový kouzelník",sk:"Tvarový kúzelník"},
   desc:{cs:"Poskládej obrázek z tvarů",sk:"Poskladaj obrázok z tvarov"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
