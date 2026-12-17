/* Samovy minihry 0.13.0 — katalog hry rytmus (variace + kategorie) (modul, skládá scripts/build.js). */
VARIATION_RECORDS.rytmus = [
    V("BUBEN-ZVONEK","🥁","Buben a zvonek","Bubon a zvonček"),
    V("DVA-TONY","🎵","Dva tóny","Dva tóny"),
    V("TLESK-BUBEN","👏","Tleskání a buben","Tleskanie a bubon"),
    V("KAPKY","💧","Kapky a bublinky","Kvapky a bublinky"),
    V("KLAVIR","🎹","Klavír","Klavír"),
    V("ZVONEK-TLESK","🔔","Zvonek a tleskání","Zvonček a tleskanie",true),
    V("BUBEN-KAPKA","💧","Buben a kapka","Bubon a kvapka",true),
    V("KLAVIR-ZVONEK","🎹","Klavír a zvonek","Klavír a zvonček",true),
    V("TLESK-KAPKA","👏","Tleskání a kapka","Tleskanie a kvapka",true),
    V("DVA-TONY-VYS","🎵","Dva vyšší tóny","Dva vyššie tóny",true),
    V("DRIVKA-TAMBURINA","🥢","Dřívka a tamburína","Drievka a tamburína",true),
    V("MARACAS-DJEMBE","🪇","Maracas a djembe","Maracas a djembe",true)
];
CATEGORY_RECORDS.push({id:"rytmus",mechanic:"rhythm-repeat",variations:VARIATION_RECORDS.rytmus,minAge:2,maxAge:9, img:IMG.pochod, pos:"50% 50%", chip:"c-coral",
   name:{cs:"Zopakuj rytmus",sk:"Zopakuj rytmus"},
   desc:{cs:"Ťukej podle teček",sk:"Ťukaj podľa bodiek"},
   age:{cs:"2–9 let",sk:"2–9 rokov"}});
