/* Samovy minihry 0.13.0 — katalog hry slysim (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.slysim = [
    V("DOMA","🏠","Doma","Doma"),
    V("ZAHRADA","🌻","Na zahradě","V záhrade"),
    V("VODA","🌊","U vody","Pri vode"),
    V("VECER","🌙","Večer","Večer"),
    V("LES","🌲","V lese","V lese"),
    V("ZVIRATA","🐶","Zvířátka","Zvieratká",true),
    V("KUCHYN","🍽️","V kuchyni","V kuchyni",true),
    V("POCASI-ZVUKY","🌧️","Zvuky počasí","Zvuky počasia",true),
    V("RANO","🌅","Ráno doma","Ráno doma",true),
    V("MESTO","🏙️","Ve městě","V meste",true),
    V("PODZIM","🍂","Na podzim","Na jeseň",true),
    V("FARMA","🐮","Na farmě","Na farme",true)
];
CATEGORY_RECORDS.push({id:"slysim",mechanic:"sound-choice",variations:VARIATION_RECORDS.slysim,minAge:2,maxAge:9, img:IMG.slysim, pos:"50% 30%", chip:"c-sky",
   name:{cs:"Co slyšíš?",sk:"Čo počuješ?"},
   desc:{cs:"Poznej zvuk podle obrázku",sk:"Spoznaj zvuk podľa obrázka"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
