/* Samovy minihry 0.13.0 — katalog hry obchudek (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.obchudek = [
    V("OVOCE","🍎","Ovoce","Ovocie"),
    V("ZELENINA","🥕","Zelenina","Zelenina"),
    V("PECIVO","🍞","Pečivo","Pečivo"),
    V("NAPOJE","🥛","Nápoje","Nápoje"),
    V("HRACKY","⚽","Hračky","Hračky"),
    V("SKOLA","🎒","Škola","Škola"),
    V("OBLECENI","🧢","Oblečení","Oblečenie"),
    V("KVETINY","🌻","Květiny","Kvety"),
    V("KNIHY","📚","Knihy","Knihy"),
    V("SPORT","🏸","Sport","Šport"),
    V("HUDBA","🎵","Hudba","Hudba",true),
    V("ZVIRATA","🐶","Pro zvířátka","Pre zvieratká",true)
];
CATEGORY_RECORDS.push({id:"obchudek",mechanic:"shop-counting",variations:VARIATION_RECORDS.obchudek,minAge:5,maxAge:9, img:IMG.rano, pos:"50% 35%", chip:"c-accent",
   name:{cs:"Samův obchůdek",sk:"Samov obchodík"},
   desc:{cs:"Zaplať přesně mincemi",sk:"Zaplať presne mincami"},
   age:{cs:"5–9 let",sk:"5–9 rokov"}});
