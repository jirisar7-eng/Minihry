/* Samovy minihry 0.13.0 — katalog hry omalovanky (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.omalovanky = [
    V("SAM-MICEK","⚽","Sam s míčkem","Sam s loptou"),
    V("SAM-BOUDA","🏠","Sam u boudy","Sam pri búde"),
    V("SAM-PROCHAZKA","🌳","Sam na procházce","Sam na prechádzke"),
    V("SAM-HLAVA","🐶","Sam zblízka","Sam zblízka"),
    V("KOCKA","🐱","Kočička","Mačička"),
    V("MOTYL","🦋","Motýl a květiny","Motýľ a kvety"),
    V("DOMECEK","🏠","Domeček","Domček",true),
    V("RYBICKA","🐟","Rybička","Rybička",true),
    V("AUTICKO","🚗","Autíčko","Autíčko",true),
    V("SLUNCE-KVET","🌻","Slunce a květina","Slnko a kvet",true),
    V("SNEHULAK","⛄","Sněhulák","Snehuliak",true),
    V("JABLKO","🍎","Jablko","Jablko",true)
];
CATEGORY_RECORDS.push({id:"omalovanky",mechanic:"coloring",variations:VARIATION_RECORDS.omalovanky,minAge:2,maxAge:9, img:IMG.kvety, pos:"50% 30%", chip:"c-coral",
   name:{cs:"Omalovánky",sk:"Omaľovánky"},
   desc:{cs:"Vybarvi Sama a kamarády",sk:"Vyfarbi Sama a kamarátov"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
