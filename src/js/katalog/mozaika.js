/* Samovy minihry 0.13.0 — katalog hry mozaika (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.mozaika = [
    V("KVET","🌷","Květina","Kvet"),
    V("SLUNCE","☀️","Slunce","Slnko"),
    V("DOMECEK","🏠","Domeček","Domček"),
    V("MOTYL","🦋","Motýl","Motýľ"),
    V("RYBA","🐟","Ryba","Ryba"),
    V("SRDCE","❤️","Srdíčko","Srdiečko"),
    V("STROM","🌳","Strom","Strom",true),
    V("AUTO","🚗","Autíčko","Autíčko",true),
    V("PTACEK","🐦","Ptáček","Vtáčik",true),
    V("HVEZDA","⭐","Hvězda","Hviezda",true),
    V("LODKA","⛵","Loďka","Loďka",true),
    V("RAKETA","🚀","Raketa","Raketa",true)
];
CATEGORY_RECORDS.push({id:"mozaika",mechanic:"mosaic",variations:VARIATION_RECORDS.mozaika,minAge:3,maxAge:9, img:IMG.mozaika, pos:"50% 50%", chip:"c-lilac",
   name:{cs:"Barevná mozaika",sk:"Farebná mozaika"},
   desc:{cs:"Vyplň tvar barvami",sk:"Vyplň tvar farbami"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
