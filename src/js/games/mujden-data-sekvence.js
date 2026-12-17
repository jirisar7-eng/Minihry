/* Samovy minihry 0.13.0 — data hry Můj den: sekvence (modul, skládá scripts/build.js). */
/* ---------- Můj den: řazení dne a co kdy děláme ---------- */
/* Kroky [emoji, CZ, SK] v jednoznačném pořadí částí dne a režimu. */
function DS(steps){ return {steps:steps}; }
var DAY_SEQUENCES={
  RANO:[
    DS([["🌅","Vstávám","Vstávam"],["🥣","Snídaně","Raňajky"],
        ["🧸","Hraní","Hranie"]]),
    DS([["😴","Spím","Spím"],["🌅","Vstávám","Vstávam"],
        ["🥣","Snídaně","Raňajky"]]),
    DS([["🌅","Vstávám","Vstávam"],["👕","Oblékám se","Obliekam sa"],
        ["🥣","Snídaně","Raňajky"],["🎒","Odcházím","Odchádzam"]]),
    DS([["🌙","Noc","Noc"],["🌅","Ráno","Ráno"],
        ["☀️","Dopoledne","Dopoludnie"],["🌞","Poledne","Poludnie"]])],
  DEN:[
    DS([["🌅","Ráno","Ráno"],["🌞","Poledne","Poludnie"],
        ["🌇","Večer","Večer"]]),
    DS([["🥣","Snídaně","Raňajky"],["🍲","Oběd","Obed"],
        ["🍽️","Večeře","Večera"]]),
    DS([["🌅","Ráno","Ráno"],["☀️","Dopoledne","Dopoludnie"],
        ["🌞","Poledne","Poludnie"],["🌇","Večer","Večer"]]),
    DS([["🥣","Snídaně","Raňajky"],["🍲","Oběd","Obed"],
        ["🍎","Odpolední svačina","Popoludňajší olovrant"],["🍽️","Večeře","Večera"]])],
  VECER:[
    DS([["🍽️","Večeře","Večera"],["🛁","Koupání","Kúpanie"],
        ["🪥","Čistím si zuby","Čistím si zuby"],["🛏️","Postel","Posteľ"]]),
    DS([["🌇","Večer","Večer"],["🌙","Noc","Noc"],
        ["😴","Spím","Spím"]]),
    DS([["🍽️","Večeře","Večera"],["🛁","Koupání","Kúpanie"],
        ["📖","Pohádka","Rozprávka"],["🛏️","Spánek","Spánok"]]),
    DS([["🌤️","Odpoledne","Popoludnie"],["🌇","Večer","Večer"],
        ["🌙","Noc","Noc"],["😴","Spím","Spím"]])],
  HRANI:[
    DS([["🥣","Snídaně","Raňajky"],["🎨","Malování","Maľovanie"],
        ["🍲","Oběd","Obed"]]),
    DS([["🎒","Odcházím z domu","Odchádzam z domu"],
        ["🧸","Hraju si","Hrám sa"],["🏠","Jdu domů","Idem domov"]]),
    DS([["🌅","Ráno vstávám","Ráno vstávam"],
        ["🧸","Dopoledne si hraju","Dopoludnia sa hrám"],
        ["🍲","Oběd","Obed"],["🌳","Odpoledne venku","Popoludnia vonku"]]),
    DS([["🌳","Hraní venku","Hranie vonku"],
        ["🧼","Myju si ruce","Umývam si ruky"],
        ["🍽️","Večeře","Večera"],["📖","Pohádka","Rozprávka"]])],
  JIDLO:[
    DS([["🥣","Snídaně","Raňajky"],["🍲","Oběd","Obed"],
        ["🍽️","Večeře","Večera"]]),
    DS([["🍲","Oběd","Obed"],["🍎","Odpolední svačina","Popoludňajší olovrant"],
        ["🍽️","Večeře","Večera"]]),
    DS([["🥣","Snídaně","Raňajky"],["🍲","Oběd","Obed"],
        ["🍎","Odpolední svačina","Popoludňajší olovrant"],["🍽️","Večeře","Večera"]]),
    DS([["🥣","Snídaně","Raňajky"],
        ["🍌","Dopolední svačina","Dopoludňajšia desiata"],
        ["🍲","Oběd","Obed"],["🍽️","Večeře","Večera"]])],
  CASTI:[
    DS([["🌅","Ráno","Ráno"],["☀️","Dopoledne","Dopoludnie"],
        ["🌞","Poledne","Poludnie"]]),
    DS([["🌞","Poledne","Poludnie"],["🌤️","Odpoledne","Popoludnie"],
        ["🌇","Večer","Večer"]]),
    DS([["🌅","Ráno","Ráno"],["🌞","Poledne","Poludnie"],
        ["🌇","Večer","Večer"],["🌙","Noc","Noc"]]),
    DS([["☀️","Dopoledne","Dopoludnie"],["🌞","Poledne","Poludnie"],
        ["🌤️","Odpoledne","Popoludnie"],["🌇","Večer","Večer"]])],
  ODPOLEDNE:[
    DS([["🍲","Oběd","Obed"],["🍎","Odpolední svačina","Popoludňajší olovrant"],["🍽️","Večeře","Večera"]]),
    DS([["🌳","Hraní venku","Hranie vonku"],["🍎","Odpolední svačina","Popoludňajší olovrant"],["🍽️","Večeře","Večera"]]),
    DS([["🌞","Poledne","Poludnie"],["🌤️","Odpoledne","Popoludnie"],["🌇","Večer","Večer"],["🌙","Noc","Noc"]]),
    DS([["🍲","Oběd","Obed"],["🧸","Hraní","Hranie"],["🍽️","Večeře","Večera"],["📖","Pohádka","Rozprávka"]])],
  VENKU:[
    DS([["👕","Oblékám se","Obliekam sa"],["🚪","Odcházím","Odchádzam"],["🌳","Hraju si venku","Hrám sa vonku"]]),
    DS([["🌳","Hraní venku","Hranie vonku"],["🧼","Myju si ruce","Umývam si ruky"],["🍎","Odpolední svačina","Popoludňajší olovrant"]]),
    DS([["🌅","Ráno","Ráno"],["🥣","Snídaně","Raňajky"],["🌳","Venku","Vonku"],["🍲","Oběd","Obed"]]),
    DS([["⚽","Hřiště","Ihrisko"],["🏠","Domů","Domov"],["🍽️","Večeře","Večera"],["🛁","Koupání","Kúpanie"]])],
  HYGIENA:[
    DS([["🌅","Vstávám","Vstávam"],["🪥","Čistím si zuby","Čistím si zuby"],["🥣","Snídaně","Raňajky"]]),
    DS([["🛁","Koupání","Kúpanie"],["👕","Pyžamo","Pyžamo"],["📖","Pohádka","Rozprávka"]]),
    DS([["🌅","Ráno vstávám","Ráno vstávam"],["💧","Umývám si obličej","Umývam si tvár"],["🥣","Snídaně","Raňajky"],["🚪","Odcházím","Odchádzam"]]),
    DS([["🍽️","Večeře","Večera"],["🛁","Koupání","Kúpanie"],["🪥","Čistím si zuby","Čistím si zuby"],["🛏️","Postel","Posteľ"]])],
  VIKEND:[
    DS([["🥣","Snídaně","Raňajky"],["🧸","Hraní","Hranie"],["🍲","Oběd","Obed"]]),
    DS([["🌳","Procházka","Prechádzka"],["🍲","Oběd","Obed"],["🛋️","Odpočinek","Odpočinok"]]),
    DS([["🌅","Ráno vstávám","Ráno vstávam"],["🥣","Snídaně","Raňajky"],["🧸","Hraní doma","Hranie doma"],["🍽️","Večeře","Večera"]]),
    DS([["🥣","Snídaně","Raňajky"],["🌳","Procházka","Prechádzka"],["🍲","Oběd","Obed"],["📖","Pohádka večer","Rozprávka večer"]])]
,
  SKOLA:[
    DS([["🥣","Snídaně","Raňajky"],["🎒","Batoh","Ruksak"],["🏫","Škola","Škola"]]),
    DS([["🏫","Škola","Škola"],["🍲","Oběd","Obed"],["🏠","Domů","Domov"]]),
    DS([["🌅","Vstávám","Vstávam"],["🥣","Snídaně","Raňajky"],["🏫","Škola","Škola"],["🍲","Oběd","Obed"]]),
    DS([["🏫","Škola","Škola"],["🌳","Hraní venku","Hranie vonku"],["🍽️","Večeře","Večera"],["📖","Pohádka","Rozprávka"]])],
  SPORT:[
    DS([["👕","Sportovní oblečení","Športové oblečenie"],["⚽","Hra s míčem","Hra s loptou"],["💧","Voda","Voda"]]),
    DS([["🏃","Běh","Beh"],["🏁","Cíl","Cieľ"],["🏅","Medailie","Medaila"]]),
    DS([["🥣","Snídaně","Raňajky"],["🚲","Kolo","Bicykel"],["🍲","Oběd","Obed"],["🧼","Mytí rukou","Umývanie rúk"]]),
    DS([["⚽","Fotbal","Futbal"],["🧼","Sprcha","Sprcha"],["🍽️","Večeře","Večera"],["🛏️","Postel","Posteľ"]])]
};
