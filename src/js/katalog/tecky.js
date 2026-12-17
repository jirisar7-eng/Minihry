/* Samovy minihry 0.13.0 — katalog hry tecky (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.tecky = [
    V("DOMECEK","🏠","Domeček","Domček"),
    V("HVEZDA","⭐","Hvězda","Hviezda"),
    V("SRDICKO","❤️","Srdíčko","Srdiečko"),
    V("STROM","🌳","Strom","Strom"),
    V("AUTICKO","🚗","Autíčko","Autíčko"),
    V("RYBICKA","🐟","Rybička","Rybička"),
    V("MOTYL","🦋","Motýl","Motýľ"),
    V("SLUNCE","☀️","Slunce","Slnko"),
    V("LODKA","⛵","Loďka","Loďka"),
    V("KVETINA","🌻","Květina","Kvet"),
    V("RAKETA","🚀","Raketa","Raketa",true),
    V("JABLKO","🍎","Jablko","Jablko",true)
];
CATEGORY_RECORDS.push({id:"tecky",mechanic:"dot-connect",variations:VARIATION_RECORDS.tecky,minAge:4,maxAge:9, img:IMG.tecky, pos:"50% 50%", chip:"c-sky",
   name:{cs:"Spoj tečky",sk:"Spoj bodky"},
   desc:{cs:"Spoj čísla a písmena",sk:"Spoj čísla a písmená"},
   age:{cs:"4–9 let",sk:"4–9 rokov"}});
