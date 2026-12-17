/* Samovy minihry 0.13.0 — katalog hry kamtopatri (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.kamtopatri = [
    V("ODPAD","♻️","Třídíme odpad","Triedime odpad"),
    V("KUCHYN","🍽️","V kuchyni","V kuchyni"),
    V("POKOJ","🧸","V pokojíčku","V izbičke"),
    V("KOUPELNA","🛁","V koupelně","V kúpeľni"),
    V("ZAHRADA","🌻","Na zahradě","V záhrade"),
    V("NAKUP","🛒","Nákup domů","Nákup domov"),
    V("PREDSIN","🚪","V předsíni","V predsieni",true),
    V("SKOLNI-TASKA","🎒","Školní taška","Školská taška",true),
    V("ZVIRATKO-DOMA","🐶","Zvířátko doma","Zvieratko doma",true),
    V("KNIHOVNA","📚","Knihovna a stůl","Knižnica a stôl",true),
    V("SKLEP","🧺","Ve sklepě","V pivnici",true),
    V("AUTO","🚗","Na cestu autem","Na cestu autom",true)
];
CATEGORY_RECORDS.push({id:"kamtopatri",mechanic:"sorting-places",variations:VARIATION_RECORDS.kamtopatri,minAge:3,maxAge:9, img:IMG.kamtopatri, pos:"50% 35%", chip:"",
   name:{cs:"Kam to patří?",sk:"Kam to patrí?"},
   desc:{cs:"Odpad a věci na své místo",sk:"Odpad a veci na svoje miesto"},
   age:{cs:"3–9 let",sk:"3–9 rokov"}});
