# Samovy minihry — 0.19.8 kandidát na alfu (LOKÁLNÍ, nepushnutá)

Samostatná dětská aplikace propojená s **Bezpečně se Samem**. Název i výběr her schválil Jiří 15. 12. 2026. Tohle je verze **0.19.8 — kandidát na alfu 0.1.0, lokální, zatím nepushnutá na GitHub** (Účet rodiče (Synthesis ID) srovnaný podle kontraktu 18. 12. 2026 nad lokální 0.19.7 s jednotnou rodičovskou sekcí; na Gitu je 0.19.5, commit 56d6e788, CI #23 zelené). Celkem **39 kategorií, 582 pojmenovaných variací CZ+SK**; server, Synthesis Control i Synthesis ID backend jsou připravené, ale neaktivované. **Obsah zatím není odborně ani právně ověřený; revize proběhne, pokud se najde někdo, kdo s ní pomůže, a alfu neblokuje (Jiří 17. 12. 2026). Rozhodnutí Jiřího 16. 12. 2026: první vydání ponese veřejné označení alfa 0.1.0, které odpovídá vnitřní verzi 0.20.10; do té doby se nic nevydává ani nenasazuje.**

Repo projektu: https://github.com/jirisar7-eng/Minihry.git

## Struktura (každá funkce a každá hra zvlášť, malé soubory)

Zdroj je rozdělený do malých modulů — žádný textový zdrojový soubor
v `src/` nemá víc než 24 KiB (hlídá build). Obrázky a ikony jsou
soubory, ne base64 uvnitř kódu.

```
samovy-minihry/
├── src/
│   ├── html/          ← obrazovky (hlava, Domů, hra, Hotovo/PIN, rodiče)
│   ├── styles/        ← CSS po částech (základ, Domů, hra, PIN/rodiče, …)
│   ├── js/core/       ← jádro po funkcích (úložiště, nastavení, PIN,
│   │                    záloha, galerie, zvuk, přístupnost, navigace…)
│   ├── js/i18n/       ← texty cs.js a sk.js
│   ├── js/katalog/    ← jeden soubor na hru (variace + kategorie)
│   ├── js/games/      ← jeden soubor na každou hru (+ data/společné)
│   ├── js/data/       ← obrázky karet a omalovánek (cesty do assets/)
│   ├── pwa/           ← manifest a service worker (zdroj pro build)
│   └── poradi.json    ← pořadí modulů pro build (= původní pořadí kódu)
├── assets/            ← obrázky Sama, karet her a omalovánek (soubory)
├── icons/             ← PWA ikony (192, 512, maskable, apple-touch)
├── scripts/build.js   ← build bez závislostí: src/ -> dist/
├── scripts/generate-catalog.js ← catalog.json z dist/index.html
├── catalog.json       ← katalog pro budoucí Synthesis Control (data)
├── tests/             ← jsdom testy proti dist/ (run-tests + etapa-*)
├── .github/workflows/ ← CI (npm ci, build, test, etapové testy)
├── package.json + package-lock.json ← jen testy (jsdom), verze 0.16.30
├── dist/              ← výstup buildu (negeneruje se do repa, .gitignore)
└── README.md
```

## Build a otevření

```
npm ci
npm run build
```

Build složí `dist/`: `index.html` (CSS+JS vložené, obrázky jako
soubory v `dist/assets/` a `dist/icons/`), `manifest.webmanifest`,
`sw.js` (precache všech souborů aplikace; instalace service
workeru neselže na jednom chybějícím souboru), `catalog.json` a
`samovy-minihry-offline.html` — jeden offline soubor, do kterého
build obrázky vloží jako data URI.

- **Jeden soubor offline:** otevři `dist/samovy-minihry-offline.html`
  v prohlížeči (počítač, mobil, tablet) — bez serveru, bez instalace.
- **Web/PWA:** nasadit celou složku `dist/` přes https; service
  worker se registruje jen přes http/https a jeho selhání aplikaci
  neblokuje. Zatím nenasazené.
- Náhled konkrétní hry: `index.html?hra=bludiste`,
  `index.html?hra=vzory&variace=CISLA&vek=6-9` (věk: `2-4`, `4-6`,
  `6-9`), `index.html?lang=sk`, `index.html?rodice=1` (rovnou PIN).
- Testy: `npm test` (build + hlavní sada), `npm run test:etapa`
  (katalog / záloha+PIN / lokalizace+přístupnost), `npm run catalog`
  přegeneruje `catalog.json`.

## Kategorie, variace a konkrétní zadání

Každá hra je **kategorie** a pod ní jsou **variace** (témata/sady/úrovně). Po ťuknutí na hru si dítě vybere téma velkými kartami, nebo „Překvap mě“ (náhodná variace). Variace mají stabilní katalogová ID pro budoucí Synthesis Control a vazbu na pokrok:

- kategorie: `SYN-MINIHY-GAME-<HRA>` (např. `SYN-MINIHY-GAME-PEXESO`)
- variace: `SYN-MINIHY-GAME-<HRA>-<VARIACE>` (např. `SYN-MINIHY-GAME-PEXESO-ZVIRATA`)

**Variace ≠ konkrétní zadání.** V prototypu je **360 pojmenovaných variací (10 na každou z 36 kategorií, CZ+SK; 0.10 měla 320)**. Každá variace má vlastní obsahovou sadu nebo generátor a z ní se skládají desítky konkrétních zadání, takže dítě nehraje pořád totéž. Nové variace 0.9 jsou ve výběru tématu pod nadpisem „Další témata“ a označené štítkem „Nové“; původní témata zůstávají první pod „Známá témata“ a jejich katalogová ID se neměnila.

| Kategorie (věk) | Variace | Jak vznikají desítky konkrétních zadání |
| --- | --- | --- |
| Ťukni a najdi (2–6) | 10: Zvířata, Barvy, Tvary, Ovoce, Doprava, Příroda | každé téma má vlastní sadu položek; zadání i rušivé obrázky se losují, 5 kol na hru |
| Pexeso (3–9) | 10: Zvířata, Ovoce a jídlo, Doprava, Příroda, Hračky, Domov | z tématu se losují páry (3/6/8 podle věku) a pokaždé jinak zamíchají |
| Třídění do košíků (3–7) | 10: Zvířata/Doprava, Ovoce/Zelenina, Příroda/Domov, Oblečení/Hračky, Létá/Jezdí | každá dvojice košíků má vlastní sady; pořadí obrázků se losuje |
| Skládání obrázku (2–9) | 10 obrázků Sama (na cestě, spí, zpívá, s bubnem, kamínky, snídaně) | 3 obtížnosti mřížky (2×2 / 3×3 / 4×3) × náhodné zamíchání dílků |
| Počítej obrázky (4–8) | 10: Ovoce, Zvířata, Příroda, Hračky, Doprava, Tvary | počet i obrázek se losují v rozsahu podle věku |
| První písmena (5–9) | 10: Zvířata, Jídlo, Doprava, Příroda, Domov, Hračky | každé téma má vlastní slova CZ i SK; losuje se slovo i rušivá písmena |
| Omalovánky (2–9) | 10 předloh (Sam s míčem, Sam u boudy, Sam na procházce, Sam zblízka, Kočička, Motýl) | volné vybarvování — každé vybarvení je jiné; paleta a štětec podle věku |
| Bludiště (4–9) | 10: Zahrada, Les, Louka, Cesta domů | bludiště se generuje algoritmicky (vždy řešitelné), velikost podle věku |
| Najdi rozdíl (4–9) | 10 scén: Zahrada, Les, Rybník, Obloha, Farma, Domov | rozdíly (1–3 podle věku) se losují z prvků scény, 4 kola |
| Vzory a řady (5–9) | 10: Barvy, Tvary, Ovoce, Zvířata, Čísla, Velikosti | šablony vzorů (AB, AAB, ABB, ABC, AABB) × losované prvky; číselné řady generované |
| Čí je to stín? (2–9) | 10: Zvířata, Doprava, Příroda, Domov, Hračky, Tvary | sady 7–8 obrázků; cíl i rušivé odpovědi se losují (sady po 8 položkách) |
| Co k sobě patří? (3–9) | 10: Zvířata, Domov, Jídlo, Příroda, Doprava, Hračky | 7 kurátorovaných dvojic na téma, dvojice se nekříží (70 dvojic) |
| Kdo sem nepatří? (3–9) | 10: Zvířata, Jídlo, Doprava, Příroda, Domov, Barvy | 6 skupin na téma ve 3 úrovních, z každé 3 výběry dvojice (180 zadání) |
| Co se stalo? (3–9) | 10: Doma, Příroda, Zvířata, Jídlo, Cesta, Rok a počasí | 4 příběhy na téma (3 i 4 obrázky), zamíchané pořadí (40 příběhů) |
| Kdepak se schoval? (2–9) | 10 scén: Zahrada, Les, Rybník, Farma, Domov, Obloha | 9 obrázků na scénu, cíl i rozmístění se losují (90 cílů) |
| Nakresli si svět (2–9) | 10 témat: Zahrada, Les, Obloha, Domov, Zvířátka, Rybník | volné kreslení na čisté plátno — každá kresba je jiná; 3 štětce, barvy podle věku, guma, zpět, nový papír |
| Vytvoř si obrázek (2–9) | 10 pozadí: Zahrada, Les, Louka, Rybník, Obloha, Farma | 8 nálepek na pozadí (méně objektů: 6), přidání i přesun ťuknutím, odebrání, zpět; každá scéna jiná |
| Barevná mozaika (3–9) | 10 tvarů: Květina, Slunce, Domeček, Motýl, Ryba, Srdíčko | vyplňování podle vzoru (malý náhled vedle) i volně; špatná barva se jemně odmítne, bez trestu |
| Počasí a roční období (3–9) | 10: Jaro, Léto, Podzim, Zima, Počasí, Oblečení podle počasí | 6 kurátorovaných otázek na variaci (60 na kategorii), 5 kol, 2–3 odpovědi, vysvětlení po správné odpovědi CZ+SK |
| Naše zvířátka (3–9) | 10: Na farmě, V lese, U vody, Na louce, Ptáci, Zvířátka doma | 6 kurátorovaných otázek na variaci (60 na kategorii), 5 kol, 2–3 odpovědi, vysvětlení po správné odpovědi CZ+SK |
| Samův xylofon (2–9) | 10: Volné hraní, Stupnice, písničky Jaro/Déšť/Slunce/Večer | volné hraní bez hodnocení; písničky podle barev a hvězdičky vlastním tempem, přehrání písničky tlačítkem |
| Zopakuj rytmus (2–9) | 10 dvojic: Buben/zvonek, Dva tóny, Tleskání/buben, Kapky/bublinky, Klavír | vzor 2–5 ťuknutí podle věku/přístupnosti se generuje, 4 kola, tečky ukazují pořadí, čas se nehodnotí |
| Co slyšíš? (2–9) | 10 témat (Doma, Na zahradě, U vody, Večer, V lese a další) | 5 syntetizovaných zvuků na téma (50 přiřazení), 5 kol, 2–3 odpovědi s obrázkem a popiskem |
| Poznej nástroj (3–9) | 10 sad nástrojů | 16 nástrojů, stejná krátká melodie v jiném timbru (bicí jako rytmus), 5 kol, 2–3 odpovědi |
| Hodiny (5–9) | 10: Celé hodiny, Půlhodiny, Celé a půl, Dopoledne, Odpoledne, Velká výzva | analogové hodiny kreslené kódem (ručičky přesně podle času), 48 časů vč. čtvrthodin, rušivé časy blízko/daleko podle úrovně, 5 kol, 2–3 odpovědi, vysvětlení CZ+SK |
| Skládání slov (5–9) | 10: Zvířata, Jídlo, Domov, Příroda, Doprava, Hračky | 10 slov na téma zvlášť CZ a SK (100+100), slabiky pro mladší, písmena pro 6–9, rušivé dílky, 4 kola |
| Můj den (3–9) | 10: Ráno, Celý den, Večer, Hraní a učení, Jídlo během dne, Části dne | 40 řazení denního režimu (3–4 kroky) + 40 otázek co kdy děláme, střídají se, 4 kola, vysvětlení CZ+SK |
| Kam to patří? (3–9) | 10: Třídíme odpad, V kuchyni, V pokojíčku, V koupelně, Na zahradě, Nákup domů | 9 věcí na téma na 3 místa (90 věcí), barevné koše na odpad, 5 kol, 2–3 odpovědi, vysvětlení CZ+SK |
| Spoj tečky (4–9) | 10 tvarů: Domeček, Hvězda, Srdíčko, Strom, Autíčko, Rybička, Motýl, Slunce, Loďka, Květina | 2 obrázky na hru, rozložení bodů se losuje (zrcadlo/měřítko/posun), čísla i písmena |
| Klidné bubliny (2–9) | 10: Zvířata, Barvy, Čísla, Ovoce, Tvary, Doprava, Příroda, Hračky, Písmena, Jídlo | cíl i rušivé bubliny se losují ze sad, 5 kol, 3–6 bublin podle věku/přístupnosti |
| Samův obchůdek (5–9) | 10: Ovoce, Zelenina, Pečivo, Nápoje, Hračky, Škola, Oblečení, Květiny, Knihy, Sport | 6 věcí na téma, cena se losuje v rozsahu věci do 5/10/20, 4 kola |
| Tajné šifry (6–9) | 10: 5 témat (Zvířata, Jídlo, Příroda, Doprava, Domov) × obrázková a písmenná šifra | slova ze sad Skládání slov CZ i SK, klíč se losuje, 4 kola |
| Tvarový kouzelník (3–9) | 10 obrázků: Domeček, Strom, Autíčko, Loďka, Květina, Slunce, Rybička, Motýl, Vláček, Raketa | obrázek složený z 5–8 tvarů kódem (SVG obrysy), dílky se ťukají do obrysu stejného tvaru a barvy, 2 obrázky na hru (druhý v jiných barvách) |
| Co právě dělá? (4–9) | 10 témat: Doma, Venku, Zvířátka, Sport, Hudba, Jídlo, Škola, U vody, Na zahradě, Večer | 6 sloves na téma CZ i SK (60), obrázek → správné slovo, 5 kol, 2–3 odpovědi, vysvětlení po správné odpovědi |
| Najdi opak (4–9) | 10 dvojic: Velký/malý, Den/noc, Horký/studený, Rychlý/pomalý, Nahoře/dole, Otevřený/zavřený, Plný/prázdný, Světlý/tmavý, Dlouhý/krátký, Mokrý/suchý | 6 obrázkových příkladů na dvojici (3+3 obě strany), zadání vždy říká slovo, odpověď je jeho opak, 5 kol |
| Velký a malý (3–9) | 10 témat: Zvířátka, Ovoce, Doprava, Domov, Příroda, Hračky, Jídlo, Tvary, Množství, Velikosti | stejný obrázek v jasně odlišné velikosti (poměr ≥ 1,8) nebo počtu (rozdíl ≥ 2), větší/menší/víc/míň, 5 kol, 2–3 odpovědi |

## 0.15.0 (lokální): obsah a slovenština podle auditu

Vnitřní vývoj směrem k alfa 0.1.0 (vnitřní 0.20.10). **Nic není
pushnuté ani nasazené.** Žádné nové hry ani variace (dál
36 kategorií × 10 variací = 360, CZ+SK); ID, pokrok, PIN
i zálohy beze změny.

- **Čí je to stín? je znovu hratelná:** siluety jsou předem
  vyříznuté tvary předmětů s průhledným pozadím
  (`assets/pol-stin-*.webp`), ne ztmavený celý obrázek.
- **Obrázky:** 6 černých pozadí opravených na krémové; nové
  obrázky ve stylu Sama pro vážku, žalud, smyčec, xylofon,
  tamburínu, dřívka, kapesník, lepidlo, gumu, čelenku,
  píšťalku, hrábě, jogurt, láhev na vodu, celou dýni,
  vlaštovku, vránu, mláďata (štěně, kotě, tele, hříbě, jehně),
  botu bez loga, běžný autobus, srdíčko, zámek, sněhovou
  kouli, konev, jeden banán, rohlík, mouku, hrnec a další
  položky obchůdku/knih (leporelo, omalovánky, atlas, komiks…).
- **Fakta:** klavír a struny, ptáci vs. ryby a mořská zvířata,
  pitné sklo pryč ze zeleného koše, pelech, odpolední svačina,
  dopoledne bez 12:30, tradiční pojmenování času (čtvrt na
  čtyři / štvrť na štyri), kočka bez mléka, ceny obchůdku
  zvlášť v Kč a v eurech, CH jako jedno písmeno.
- **Slovenština:** klbko, krhla, krátke nohavice, ruksak,
  mušľa, popoludnia jednotně, desiata/olovrant podle času.
  Glosář pro rodilého mluvčího: `docs/slovencina-glosar.md`.
- Rodově neutrální pochvaly CZ i SK, aria popisky vzorů,
  rozdílu, pexesa a porovnávání, alt puzzle podle variace.

## 0.14.0 (lokální): Control rámec, párování, opravené obrázky

Vnitřní vývoj směrem k alfa 0.1.0 (vnitřní 0.20.10). **Nic není
pushnuté ani nasazené, žádný server není připojený.**

- **Opravené obrázky položek:** hodiny 🕐/🕒 ukazují přesně 1:00
  a 3:00, ☀️ bez obličeje vs. 🌞 s obličejem jsou jasně odlišné,
  🍊 je mandarinka s lístkem, 🐿️ je pruhovaná veverka zemní
  (chipmunk) s žaludem.
- **Synthesis Control — klientský rámec:** registrace projektu
  (`SYN-MINIHY`) v `catalog.json`, karta v rodičovské části za
  PINem, souhlasy zvlášť pro synchronizaci a anonymní statistiky.
  Přepínače her, variací a věkových kategorií z náhledu Controlu
  jsou vynucené v logice (Domů, `?hra=`, variace, Překvap mě,
  jiná záložka); serverová vynucenost přijde se serverovou částí.
- **Párování přes rodinné ID:** párovací kód s kontrolním znakem
  a platností 10 minut, jen za PINem, ověření platnosti lokálně.
  Skutečné propojení zařízení přijde se serverem; PIN se nikdy
  nesynchronizuje.
- **Příprava vydání:** tlačítko instalace PWA v rodičích (jen když
  ji prohlížeč nabídne), `npm run verify:release` a `VYDANI.md`
  s cestou k APK po schválení. APK se zatím nestaví.

## 0.13.0 (lokální): modularizace a GPT opravy

Žádné nové hry, variace ani funkce pro dítě (dál 36 kategorií /
360 variací) — zdroj rozdělený z jednoho 2,36 MB `index.html` do
malých modulů v `src/` (každá funkce a každá hra zvlášť, práh
24 KiB na textový zdrojový soubor hlídá build) a GPT opravy.
Chování, klíče `localStorage`, migrace, zálohy, ID her/variací,
CZ+SK i PIN pravidla zachované. **Nic není pushnuté ani nasazené.**

- **Build** `node scripts/build.js` (bez závislostí) skládá `dist/`
  pro web/PWA a volitelný jeden offline soubor
  `dist/samovy-minihry-offline.html`. Obrázky a PWA ikony jsou
  soubory (`assets/`, `icons/`), ne base64 v kódu.
- **Service worker** precachuje všechny soubory aplikace, ale
  každý zvlášť — jeden 404 instalaci neshodí; chybějící soubor se
  docachuje při prvním použití.
- **`package.json` i `package-lock.json` sjednocené na 0.13.0**;
  čistý checkout ověřený (`npm ci` + `npm test` mimo pracovní
  složku). CI workflow `.github/workflows/ci.yml`
  (npm ci → build → test → etapové testy).
- **Bezpečná obnova zálohy:** snapshot původních klíčů, zápis bez
  polykání chyb, zpětné čtení (read-back) a při selhání rollback
  na původní data s poctivou hláškou CZ+SK (i když selže samotný
  rollback). Fault-injection testy: selhání prvního/prostředního/
  posledního klíče, kvóta úložiště i read-back.
- **PIN zpevněný na PBKDF2-HMAC-SHA256** (100 000 iterací, záznam
  v2): nový PIN se ukládá rovnou tak, starý SHA-256 záznam se po
  prvním správném zadání sám migruje (špatný PIN nic nemění).
  Bez `crypto.subtle` (např. otevření ze souboru) počítá PBKDF2
  vlastní implementace se stejným výsledkem jako WebCrypto
  (ověřeno vektory i migrací v testech), jen pomaleji.
- Verze 0.13.0 sjednocená všude: title, patička, rodiče, README,
  `package.json`, `package-lock.json`, `catalog.json`, service
  worker. Stav ověření viz níže u testů.

## 0.11.2 (lokální): opravy testovací etapy A1/A2/A3/C

Žádné nové hry, variace ani funkce (dál 36 kategorií / 360 variací) — jen opravy nálezů testovací etapy. **Nic není pushnuté ani nasazené.**

- **Poškozený stav aplikaci neshodí.** Platný JSON špatného typu v `localStorage` (hry/pokrok/nastavení/kola/výtvory…) se při načtení sanitizuje na bezpečný výchozí stav; aplikace vždy nastartuje. Všechny hry vypnuté v úložišti se při startu znovu zapnou (invariant „aspoň jedna hra zapnutá“ platí i při načtení, ne jen v přepínači a importu).
- **Věk jen z whitelistu** (`2-4`, `4-6`, `6-9`) v záloze, `?vek=` i úložišti — `__proto__`, `constructor`, `toString` ani pole neprojdou.
- **Vlastní export je vždy importovatelný.** `makeBackup` sanitizuje `progressByVar`, `lastVariation` i `roundResults` (stale/neznámé záznamy se zahodí, cizí pole vč. `pin` do souboru neprojdou); import dál přísně odmítá neplatné záznamy, duplicitní ID výtvorů i výtvor s datem mimo rozsah (`at=1e20` už neukáže „Invalid Date“).
- **Poškozený PIN záznam** (neplatný JSON, `null`, špatný tvar) nenabídne nastavení nového PINu — brána jde do režimu zadání a cesta ven je jen reset se smazáním dat. Nový PIN se nenastaví ani přes PIN vzniklý mezitím v jiné záložce.
- **Rodičovská relace jen v paměti:** po návratu Domů (i do hry/Hotovo) a po 10 minutách bez rodičovské akce se znovu zamkne; každá citlivá akce revaliduje PIN záznam v úložišti (smazání/změna PINu v jiné záložce otevřené rodiče okamžitě odhlásí). Skrytá rodičovská tlačítka bez PINu nic neudělají — handlery kontrolují autorizaci, ne jen viditelnost. PIN dál není serverová ochrana; konzole/devtools vlastníka zařízení zůstávají hranicí klientské ochrany.
- **Stará relace po vypnutí hry jinde** hru nespustí ani nezapočítá pokrok: `storage` listener překreslí Domů a rozehranou vypnutou hru ukončí, start i zápis pokroku přepínače znovu načítají.
- **Jazyk CZ/SK bez smíšení:** přepnutí jazyka maže přechodnou rodičovskou hlášku v předchozím jazyce a rozehranou hru restartuje v novém jazyce (zadání, titul i odpovědi jednotně).
- **Dotykové cíle ≥48 px:** bludiště na úzkém displeji používá méně sloupců (320 px → 5, 390 px → 6), aby políčko mělo aspoň 48 px; šipky zůstávají doplněk. Mozaika má buňky i paletu 48 px.
- **Kompaktní herní layout:** lišta Zopakovat/Nápověda/Pauza text neořezává (ikona nad slovem, i SK a větší text), hlavní ovládání dotčených her (hodiny, šifry, bludiště, Co slyšíš?, omalovánky, mozaika vč. palety a nástrojů) je viditelné bez scrollu na 320×720, 412×915 i 1280×800; tečky pokroku a zpětná vazba můžou být pod ohybem. Paleta mozaiky má 6 barev v jedné řadě (barvy vzoru první) a nástroje mozaiky jsou sticky, aby byly vidět i u sedmiřádkového vzoru a většího textu — s větším textem se u mozaiky počítá s krátkým posunutím. Odpovědi hodin se na úzkém displeji vejdou do tlačítek.
- **Kdo sem nepatří** vysvětluje jen zobrazené obrázky (už nezmiňuje třetí, nezobrazenou položku skupiny).
- `catalog.json` přegenerovaný skriptem na verzi aplikace 0.11.2 (dál 36/360), verze cache service workeru 0.11.2. `package.json` má verzi 0.11.2; `package-lock.json` se záměrně neměnil (bod GPT GitHub auditu čeká na Jiřího schválení), takže v locku může dál být starší verze balíčku — na běh aplikace to nemá vliv, lock slouží jen testům.
- GPT GitHub audit opravy (ikony do repa, `package-lock`, částečná obnova zápisová fáze, CI, označení verze, zpevnění PINu) se v 0.11.2 **neimplementovaly** — implementované jsou až v 0.13.0 výše.

## 0.11.1 (lokální): záloha a obnova dat

Žádné nové hry ani variace (dál 36 kategorií / 360 variací) — jen lokální záloha a obnova v rodičovské části za PINem, karta **Záloha a obnova** (CZ+SK) před Synchronizací. Emoce, bezpečnostní situace i provoz se záměrně nedělaly, žádný mikrofon, volná AI, chat, reklamy ani sběr dat. **Nic není pushnuté ani nasazené.**

- **Export do souboru JSON** (`samovy-minihry-zaloha-RRRR-MM-DD.json`, formát `samovy-minihry-zaloha`, verze formátu 1, verze aplikace a datum exportu v souboru): nastavení (zvuk/předčítání, přístupnost, adaptace, ukládání výtvorů), jazyk, výchozí věk, přepínače všech her, pokrok po hrách i po variacích, poslední hraná variace, záznam kol a rodinné ID a ID zařízení. **Výtvory jsou v záloze jen tehdy, když je ukládání výtvorů zapnuté**; bez zapnutí v souboru vůbec nejsou. Export se skládá z vyjmenovaných polí, ne kopírováním `localStorage`.
- **PIN se nikdy neexportuje** — ani čitelně, ani hash, ani sůl, ani pauza po špatných PINech, session či jakékoli tajemství. Karta to rodiči říká poctivě: soubor obsahuje pokrok a případně výtvory dítěte, patří jen rodiči, nemá se nikam posílat a má se uložit na bezpečné místo; nic se nikam neposílá samo, soubor vznikne jen po ťuknutí na tlačítko. Texty o výtvorech a soukromí jsou podle toho upravené (výtvory se samy neposílají; do zálohy se dostanou jen se zapnutým ukládáním a ručním uložením zálohy rodičem).
- **Import/obnova ze souboru** s přísnou validací formátu a verze: cizí formát, novější verze formátu, záloha z novější aplikace, neznámá pole/hry/variace, poškozená data, všechny hry vypnuté, výtvory bez souhlasu v záloze, pole s PINem/tajemstvím i škodlivě upravené výtvory (HTML v barvě, obrázek mimo data URL) soubor odmítnou **celý a nic se nezmění**; moc velký soubor (nad 2 miliony znaků) také. Platná záloha se nejdřív jen načte a ukáže potvrzení s datem zálohy — přepsání nastavení, jazyka, věku, přepínačů, pokroku i výtvorů nastane až po „Ano, obnovit“, zrušení nic nemění. **PIN v zařízení zůstává při obnově stejný.** Záloha bez výtvorů obnoví i prázdnou galerii a vypnuté ukládání.
- Migrace z 0.11: uložená data se čtou beze změny (žádný nový klíč v `localStorage`), záloha jde uložit i obnovit hned. `catalog.json` přegenerovaný jen kvůli verzi aplikace (0.11.1, dál 36/360), verze cache service workeru 0.11.1.

## 0.11 (lokální): leštění z auditu + čtyři nové kategorie

Čtyři nové bezpečné kategorie, každá rovnou s 10 variacemi CZ+SK. Celkem **36 kategorií a 360 variací** (0.10.1: 32 a 320). Emoce, bezpečnostní situace i provoz se záměrně nedělaly, žádný mikrofon, volná AI, chat, reklamy ani sběr dat. **Nic není pushnuté ani nasazené.**

1. **Tvarový kouzelník** (3–9, SK Tvarový kúzelník) — poskládej obrázek z geometrických tvarů: obrys obrázku (domeček, strom, autíčko, loďka, květina, slunce, rybička, motýl, vláček, raketa) je složený z 5–8 tvarů kreslených kódem (SVG), dítě ťuká na dílky dole a dílek zapadne do obrysu stejného tvaru a barvy; špatný dílek se jemně odmítne. 2 obrázky na hru, druhý v jiných barvách.
2. **Co právě dělá?** (4–9, SK Čo práve robí?) — slovesa: obrázek → správné slovo z 2–3 možností. 10 témat × 6 sloves CZ i SK, v sadě jsou slovesa navzájem odlišná (právě jedna správná odpověď), 5 kol, vysvětlení po správné odpovědi.
3. **Najdi opak** (4–9, SK Nájdi opak) — 10 dvojic opačných slov (velký/malý, den/noc, horký/studený, rychlý/pomalý, nahoře/dole, otevřený/zavřený, plný/prázdný, světlý/tmavý, dlouhý/krátký, mokrý/suchý), ke každé 6 obrázkových příkladů obou stran. Zadání vždy říká slovo i s obrázkem, dítě ťukne na jeho opak; rušivé odpovědi jsou totéž slovo a slovo z jiné dvojice. 5 kol.
4. **Velký a malý** (3–9, SK Veľký a malý) — porovnávání velikostí a množství bez sporné fyziky: porovnává se jen to, co je na obrazovce vidět. Stejný obrázek v jasně odlišné velikosti (poměr aspoň 1,8) nebo v jasně odlišném počtu (rozdíl aspoň 2); úkoly větší/menší/víc/míň, 5 kol, 2–3 odpovědi. Variace Množství je jen o počtu, Velikosti jen o velikosti.

Leštění z auditu 0.10.1:

- **Zdvojené obrázky karet vyměněné.** Kam to patří? už nemá obrázek Kdepak se schoval? a Skládání slov už nemá obrázek Prvních písmen; zároveň se rozlišily i další sdílené karty (Bludiště/Zopakuj rytmus, Spoj tečky/Vzory a řady, Tajné šifry/Co se stalo?). Nové obrázky jsou výřezy z jiných schválených obrázků Sama (`assets/hra-*-0.11.webp`, žádné nové generování), vizuálně zkontrolované na screenshotu Domů; test hlídá, že všech 36 karet má navzájem odlišný obrázek. Karty nových her používají stejným způsobem schválené obrázky Sama (věnec z květin, Sam mává, západ slunce, řada kamínků od malého po velký).
- **Buňky mozaiky větší.** Vzory mají nejvýš 6 sloupců místo 8 a mřížka má větší plochu (na mobilu je vzor nad mřížkou, ne vedle ní). Naměřeno v prohlížeči: buňka 56×56 px na šířce 390 px a 45×45 px na šířce 320 px (dřív ~35 px).
- **Omalovánky do galerie výtvorů.** Hotový vybarvený obrázek se po ťuknutí na Hotovo ukládá jako malý náhled do galerie stejně jako kreslení, nálepky a mozaika — jen se souhlasem rodiče (`saveCreation` to vynucuje, výchozí vypnuto), jen v tomto zařízení, galerie jen za PINem. Bez vybarvení se nic neukládá.

Společné: každá nová hra má výběr variace + „Překvap mě“, společné ovládání (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, Hotovo / Hrát znovu / Domů, adaptaci i záznam kol a přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou). Nastavení z 0.10.1 se migruje beze změny, nové hry jsou výchozí zapnuté. `catalog.json` přegenerovaný na 36 kategorií / 360 variací, verze cache service workeru 0.11.

## 0.9 (lokální): 10 variací v každé kategorii

Žádné nové kategorie — rozšíření obsahu všech 28 kategorií z 162 na **280 variací** (118 nových, každá s vlastním obsahem CZ+SK a stabilním katalogovým ID; ID původních 162 variací se neměnila). Emoce, bezpečnostní situace i provoz se záměrně nedělaly, žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

| Kategorie | 0.8 | 0.9 | Nové variace 0.9 |
| --- | ---: | ---: | --- |
| Ťukni a najdi | 6 | 10 | Domov, Hračky, Jídlo, Oblečení (sady po 8) |
| Pexeso | 6 | 10 | Zelenina, Oblečení, Hudba, Počasí |
| Třídění do košíků | 5 | 10 | Ptáci/Ryby, Jídlo/Pití, Hudba/Sport, Kuchyně/Koupelna, Červené/Modré (12 položek na dvojici) |
| Skládání obrázku | 6 | 10 | Sam v zimě, Sam v listí, Sam u květin, Sam s deštníkem |
| Počítej obrázky | 6 | 10 | Zelenina, Oblečení, Hudba, Počasí |
| První písmena | 6 | 10 | Oblečení, Hudba, Počasí, Škola (8 slov CZ i SK) |
| Omalovánky | 6 | 10 | Domeček, Rybička, Autíčko, Slunce a květ (vlastní obrysové předlohy) |
| Bludiště | 4 | 10 | Rybník, Farma, Obloha, Zima, Podzim, Večer (vlastní paleta i tvar bludiště) |
| Najdi rozdíl | 6 | 10 | Louka, Zima, Kuchyně, Hřiště (scény po 9) |
| Vzory a řady | 6 | 10 | Jídlo, Doprava, Počasí, Hudba |
| Čí je to stín? | 6 | 10 | Jídlo, Oblečení, Hudba, Počasí (sady po 8) |
| Co k sobě patří? | 6 | 10 | Oblečení, Hudba, Počasí, Škola (7 dvojic) |
| Kdo sem nepatří? | 6 | 10 | Oblečení, Hudba, Počasí, Sport (6 skupin, 3 úrovně, vysvětlení) |
| Co se stalo? | 6 | 10 | Zahrada, Voda, Zima, Hudba (4 příběhy) |
| Kdepak se schoval? | 6 | 10 | Louka, Kuchyně, Zima, Hřiště (scény po 9) |
| Nakresli si svět | 6 | 10 | Farma, Zima, Večer, Moře (+ nápady na kreslení podle tématu u všech 10) |
| Vytvoř si obrázek | 6 | 10 | Domov, Zima, Moře, Hřiště (8 nálepek) |
| Barevná mozaika | 6 | 10 | Strom, Auto, Ptáček, Hvězda |
| Počasí a roční období | 6 | 10 | Den a noc, Obloha, Voda, Zahrada během roku (6 otázek) |
| Naše zvířátka | 6 | 10 | V moři, Mláďata, Hmyz, Zvířátka v zimě (6 otázek) |
| Samův xylofon | 6 | 10 | písničky Ráno, Louka, Voda, Hvězdička (vlastní melodie, tóny jen z 5 kamenů) |
| Zopakuj rytmus | 5 | 10 | Zvonek/tleskání, Buben/kapka, Klavír/zvonek, Tleskání/bublinka, Dva vyšší tóny |
| Co slyšíš? | 5 | 10 | Zvířátka, Kuchyně, Zvuky počasí, Ráno, Město (nové syntetizované zvuky: pejsek, kočička, kachna, budík, konvice, listí, sníh) |
| Poznej nástroj | 5 | 10 | Struny, Dechy a měchy, Rytmické nástroje, Koncert, Nové nástroje (nové timbry: banjo, harfa, akordeon, saxofon, maracas, djembe; celkem 16 nástrojů) |
| Hodiny | 6 | 10 | Ráno, Poledne, Večer, Čtvrthodiny (čtvrt i tři čtvrtě, vysvětlení CZ+SK) |
| Skládání slov | 6 | 10 | Oblečení, Hudba, Počasí, Škola (10 slov CZ i SK) |
| Můj den | 6 | 10 | Odpoledne, Venku, Hygiena, Víkend (4 řazení + 4 otázky) |
| Kam to patří? | 6 | 10 | Předsíň, Školní taška, Zvířátko doma, Knihovna (9 věcí na 3 místa) |
| **Celkem** | **162** | **280** | **+118 nových variací** |

Výběr variace zůstává přehledný pro dítě: „Překvap mě“ je velká zvýrazněná karta přes celou šířku nahoře, pod ní „Známá témata“ (původní variace) a „Další témata“ (nové, se štítkem „Nové“), stránka se posouvá dolů a zadání to dítěti říká. Karty mají text 18 px, společné ovládání (reproduktor, opakování, nápověda, pauza, ✕ Ukončit) i max. 3 odpovědi zůstávají. Migrace z 0.8: pokrok, pokrok po variacích, poslední variace, nastavení, jazyk, věk i rodičovské přepínače se čtou beze změny; vypnutá hra není spustitelná ani v nové variaci (otestováno). Při vizuální kontrole screenshotů opravené přetečení širokého bludiště přes okraj mobilu (sloupce se teď vždy vejdou) a tvar hvězdy v mozaice.


## Fáze 5c (0.10 lokální): tečky, bubliny, obchůdek, šifry

Čtyři nové kategorie, každá rovnou s 10 variacemi CZ+SK. Celkem **32 kategorií a 320 variací** (0.9: 28 a 280). Emoce, bezpečnostní situace i provoz se záměrně nedělaly, žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

1. **Spoj tečky** (4–9, SK Spoj bodky) — ťukej tečky v pořadí čísel (mladší, se zvýrazněnou další tečkou) nebo písmen (6–9 u poloviny tvarů; druhé kolo způsob přepne), čára se kreslí a obrázek se postupně odhaluje. 10 tvarů po 9–12 bodech, rozložení se losuje (zrcadlo, měřítko, posun), 2 obrázky na hru, špatná tečka jen jemně poradí, bez časového tlaku. „Méně objektů“ přepne písmena na čísla se zvýrazněním.
2. **Klidné bubliny** (2–9, SK Pokojné bubliny) — pomalé bubliny, ťukni tu se správným obrázkem, barvou, číslem nebo písmenem. Bubliny nikam neutíkají a žádný spěch není; jemné pohupování běží jen při vypnutém klidném režimu a bez omezení pohybu (klidný režim je výchozí zapnutý, takže výchozí stav je klidný). 10 témat, 5 kol, 3 bubliny pro 2–4 a „méně objektů“, 4 pro 4–6, 5–6 pro 6–9; cíl je v kole právě jednou.
3. **Samův obchůdek** (5–9, SK Samov obchodík) — počítání do 10/20 a zaplacení přesně mincemi na tác. CZ: koruny, mince 1/2/5/10 Kč, ceny do 5 (méně objektů/lehčí), 10 (mladší a polovina témat) nebo 20 (6–9 u druhé poloviny témat a těžší úroveň). SK: eura, jen skutečné mince 1 € a 2 € (5 € mince není), ceny do 10 €. Mince z tácu jde ťuknutím vrátit, všechny najednou také; mladším hra napoví, kolik chybí nebo přebývá, starší si rozdíl spočítají sami. 10 témat × 6 věcí, 4 kola. Žádné skutečné peníze ani nákupy.
4. **Tajné šifry** (6–9, SK Tajné šifry) — rozlušti slovo podle klíče ťukáním písmen v pořadí. 10 variací: 5 témat × obrázková šifra (znak = obrázek) a písmenná šifra (znak = jiné písmeno, nikdy totéž, které skrývá). Slova jsou ze sad Skládání slov zvlášť CZ a SK (3–6 písmen, „méně objektů“ do 4), klíč je jednoznačný (každý znak patří právě jednomu písmenu), rušivá písmena nejsou ve slově, 4 kola.

Společné: každá nová hra má výběr variace + „Překvap mě“, společné ovládání fáze 2 (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, Hotovo / Hrát znovu / Domů, adaptaci i záznam kol a přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou). Domů dál řadí hry vhodné pro zvolený věk první pod nadpisy „Hry pro tvůj věk“ / „Další hry“ (32 karet). Nastavení z 0.9 se migruje beze změny, nové hry jsou výchozí zapnuté. Karty nových her používají schválené obrázky Sama převzaté ze záchranáře, vizuálně zkontrolované na screenshotu Domů i ve hrách.

## Fáze 2 (0.4 lokální): společné základy

Žádné nové hry — společné základy pro všech 10 kategorií, podle auditu FÁZE 0 §6–7. Emoce/bezpečnostní situace se záměrně nedělaly (čekají na odborný rámec), žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

1. **Katalog her/variací jako data.** Kategorie a variace jsou sjednocené do jednoho katalogu `CATALOG`: každá kategorie má stabilní ID `SYN-MINIHY-GAME-…`, mechaniku (choice/memory/sorting/puzzle/counting/letters/coloring/maze/difference/pattern), věkový rozsah a variace jako datové záznamy s vlastním ID a profily obtížnosti (easier/base/harder). `GAMES` a `VARIATIONS` jsou z katalogu odvozené pohledy, ne druhý zdroj pravdy. Uložená data z 0.3.1 (jazyk, věk, přepínače her, pokrok, pokrok variací, poslední variace, PIN, sync ID) se čtou beze změny — migrace je otestovaná.
2. **Lokalizace CZ/SK přes klíče.** Všechny nové texty jdou přes lokalizační slovník; test hlídá, že klíče CZ a SK jsou přesně stejné a že v SK režimu nejsou české zbytky (a naopak) na Domů, ve hře, v rodičovské části ani v novém ovládání. Slovenština dál není ověřená rodilým mluvčím.
3. **Zvuk a předčítání zadání.** U zadání v každé hře je tlačítko reproduktoru; zadání přečte hlas zařízení přes `speechSynthesis`, česky (`cs-CZ`) nebo slovensky (`sk-SK`) podle jazyka, hlas se vybírá podle jazyka. **Výchozí stav: zvuk zapnutý, automatické čtení vypnuté** — reproduktor funguje hned, ale nic na dítě samo nepromluví; automatické čtení zadání (a pochval/závěru) zapíná rodič za PINem. Když zařízení hlas nebo `speechSynthesis` nemá, hra běží dál jen s textem a bez chyby. Nic se nenahrává, mikrofon se nepoužívá. **Neověřené: skutečný hlas na zařízení Jiřího a slovenský hlas** — ověřené je jen volání přes mock v testech.
4. **Nápověda / pauza / opakování zadání.** Společné ovládání ve všech hrách vč. výběru variace: 🔁 Zopakovat (zadání znovu textem i hlasem), 💡 Nápověda (jemný hint ke hře, bez trestu), ⏸ Pauza (klidná obrazovka přes hru, Pokračovat/Domů, hlas se zastaví).
5. **Přístupnost modulárně** (žádný jeden „autistický režim“), přepínače za PINem v rodičovské části hned pod jazykem a věkem: klidný režim (výchozí zapnutý), větší text, omezení pohybu/animací, méně objektů (2 odpovědi, méně karet pexesa, 1 rozdíl, menší bludiště, kratší paleta). `prefers-reduced-motion` zařízení se respektuje vždy, i bez přepínače.
6. **Jemná adaptivní obtížnost bez trestů.** Výsledky kol se zaznamenávají jen lokálně (`samovy-minihry-kola`), žádný žebříček ani srovnávání. Po opakovaném úspěchu hra na obrazovce Hotovo nabídne „o kousek těžší“, po obtížích nebo opakované nápovědě „o kousek lehčí“ — nikdy potají, dítě/rodič může odmítnout a rodič může adaptaci za PINem vypnout (vypnutá adaptace nic nezaznamenává). Úroveň (−1/0/+1 na hru) mění počet odpovědí (max. 3 vždy), páry pexesa, počet věcí k třídění, mřížku puzzle, rozsah počítání, velikost bludiště, počet rozdílů a šablony vzorů. Omalovánky se nehodnotí (tvoření bez správně/špatně). PIN se nikdy neukládá čitelně ani nesynchronizuje; záznam kol ani nastavení se nesynchronizují.

## Fáze 3 (0.5 lokální): nejvyšší přínos

Pět nových kategorií podle auditu FÁZE 0 §7 a kapitoly 07 (koncepty č. 4, 11, 5, 16 a 1). Celkem **15 kategorií a 87 variací** (0.4: 10 a 57). Emoce a bezpečnostní situace se záměrně nedělaly (odborný rámec), žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

1. **Čí je to stín?** (2–9) — velký černý stín obrázku, dítě ťukne na správný obrázek z 2–3 odpovědí podle věku/adaptace. 6 variací, sady 7–8 položek CZ+SK.
2. **Co k sobě patří?** (3–9) — sémantické párování (pejsek–kost, zámek–klíč, housenka–motýl). 6 variací × 7 dvojic; v rámci sady se žádné zadání ani odpověď neopakuje, takže jiná dvojice nemůže být druhou správnou odpovědí.
3. **Kdo sem nepatří?** (3–9) — vždy 3 obrázky: dva sdílejí vlastnost, jeden nepatří (se dvěma by řešení nebylo jednoznačné, proto tu „méně objektů“ počet nesnižuje, jen úroveň). 6 variací × 6 skupin ve 3 úrovních podle věku; po správné odpovědi hra vlastnost vysvětlí česky/slovensky, i hlasem při automatickém čtení.
4. **Co se stalo?** (3–9) — řazení příběhu ťukáním v pořadí (3 obrázky pro nejmenší, 4 pro 6–9), popisky CZ+SK, očíslované místo pro každý krok. Příběhy jsou příčinné proměny a děje s jasným pořadím (vejce–kuřátko–slepice, klíček–rostlina–květ, ráno–poledne–večer–noc), ne volné řazení bez jediné správné odpovědi. 6 variací × 4 příběhy, v jedné hře se příběh neopakuje.
5. **Kdepak se schoval?** (2–9) — scénová variace hledání: pojmenovaný obrázek v přehledné scéně 3×3 (pro 2–4 a „méně objektů“ 2×3), 6 scén × 9 obrázků, cíl je ve scéně právě jednou.

Společné: každá nová hra má výběr variace + „Překvap mě“, společné ovládání fáze 2 (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, klidnou zpětnou vazbu bez trestů, Hotovo / Hrát znovu / Domů, adaptaci i záznam kol a přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou). Domů řadí hry vhodné pro zvolený věk první a nově je odděluje nadpisy „Hry pro tvůj věk“ / „Další hry“, aby 15 karet zůstalo přehledných. Nastavení z 0.4 se migruje beze změny, nové hry jsou výchozí zapnuté. Karty nových her používají schválené obrázky Sama převzaté ze záchranáře (viz tabulka níže), každý vizuálně zkontrolovaný.

## Fáze 4 (0.6 lokální): kreativita a svět

Pět nových kategorií podle auditu FÁZE 0 §7 a kapitoly 07 (koncepty E kreativita a G svět). Celkem **20 kategorií a 117 variací** (0.5: 15 a 87). Emoce, bezpečnostní situace i provoz se záměrně nedělaly (odborný rámec), žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

1. **Nakresli si svět** (2–9) — čisté plátno s tématem (zahrada, les, obloha, domov, zvířátka, rybník), 3 štětce (pro nejmenší silnější), paleta podle věku/přístupnosti, guma, zpět, nový papír. Kreslí se prstem (pointer události), tahy se ukládají jako čáry, ne obrázek.
2. **Vytvoř si obrázek** (2–9) — pozadí scény + nálepky: ťuknutí na nálepku ji přidá, ťuknutí do scény ji přesune, jde odebrat i vrátit zpět. Max. 24 nálepek.
3. **Barevná mozaika** (3–9) — vyplňování tvaru barvami podle vzoru (malý náhled vzoru vedle mřížky, špatná barva se jemně odmítne bez trestu) i volně; pro 2–4 výchozí volný režim. Zpět i nový papír.
4. **Počasí a roční období** (3–9) a **Naše zvířátka** (3–9) — svět kolem nás s jednoduchými správnými fakty: 6 variací × 6 otázek na kategorii (72 otázek celkem), 5 kol bez opakování, 2–3 odpovědi s popisky, po správné odpovědi vysvětlení CZ+SK (i hlasem při automatickém čtení) a klidné tlačítko Další místo časovače.

**Ukládání výtvorů jen se souhlasem rodiče:** přepínač „Ukládat výtvory“ v rodičovské části za PINem, výchozí **vypnuto**. Bez zapnutí se výtvor po odchodu ze hry neukládá (vynucené v logice `saveCreation`, ne jen v UI). Se souhlasem se výtvor z kreslení/nálepek/mozaiky po ťuknutí na Hotovo uloží jen lokálně v tomto zařízení (`samovy-minihry-vytvory`, ID `SYN-MINIHY-CREATION-<uuid>`), nejvýš 12 výtvorů omezené velikosti (nejstarší se nahradí). Galerie s náhledy je jen v rodičovské části za PINem, mazání po jednom i všech s potvrzením, žádný export ani sdílení ven. Vypnutí přepínače ukládání zastaví, už uložené výtvory zůstanou, dokud je rodič nesmaže; reset zapomenutého PINu výtvory maže a ukládání vypne. Text o soukromí v rodičovské části to říká poctivě.

Společné: každá nová hra má výběr variace + „Překvap mě“, společné ovládání fáze 2 (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, Hotovo / Hrát znovu / Domů a přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou). Tvoření se nehodnotí (žádný záznam kol ani adaptace, stejně jako omalovánky), světové hry adaptaci i záznam kol mají. Domů dál řadí hry vhodné pro zvolený věk první pod nadpisy „Hry pro tvůj věk“ / „Další hry“ (20 karet). Nastavení z 0.5 se migruje beze změny, nové hry jsou výchozí zapnuté a ukládání výtvorů výchozí vypnuté. Karty nových her používají schválené obrázky Sama převzaté ze záchranáře (viz tabulka níže), každý vizuálně zkontrolovaný, žádná nebezpečí.

## Fáze 5a (0.7 lokální): zvukové hry

Čtyři nové kategorie podle auditu FÁZE 0 §3 (skupina I zvukové hry a koncept č. 14 „Kdo takhle dělá?“ ze skupiny C) a kapitoly 07. Celkem **24 kategorií a 138 variací** (0.6: 20 a 117). Emoce, bezpečnostní situace i provoz se záměrně nedělaly (odborný rámec), žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

**Zvuk se syntetizuje lokálně přes WebAudio** — žádné externí zvukové soubory, nic se nestahuje a nic se nenahrává. Hlasitost je klidná: obálka každého tónu má vrchol nejvýš 0,2 a za ní je kompresor, takže nevznikají náhlé hlasité zvuky. Zvuk nikdy nezačne sám od sebe, vždy až po ťuknutí dítěte; pauza, odchod ze hry i obrazovka Hotovo hrající zvuky zastaví. Zvuky zvířat a prostředí jsou **syntetizované napodobeniny** (pípání jako ptáček, šum jako déšť), ne skutečné nahrávky zvířat — aplikace to nikde netvrdí.

1. **Samův xylofon** (2–9) — barevné kameny do–do (pro 2–4 a „méně objektů“ 5 kamenů do–sol). Volné hraní bez hodnocení (žádný záznam kol ani adaptace, jako omalovánky) a písničky/stupnice podle barev: další tón ukazuje hvězdička, dítě ťuká vlastním tempem, špatný kámen jen jemně poradí, písnička jde přehrát tlačítkem i hrát znovu.
2. **Zopakuj rytmus** (2–9) — krátký vzor ze dvou obrázků (buben/zvonek, dva tóny, tleskání/buben, kapky/bublinky, klavír), délka 2–5 podle věku, „méně objektů“ a adaptace, 4 kola. Přehrání zvýrazní tečky i obrázky; dítě opakuje **pořadí** ťukáním podle teček, přesný čas se nehodnotí a žádný časový tlak není. Špatné ťuknutí vzor neresetuje.
3. **Co slyšíš?** (2–9) — syntetizované zvuky prostředí a zvířat (zvon, hodiny, kapka, klepání, telefon, ptáček, déšť, vítr, včela, vlny, potok, žabka, cvrček, sova) v 5 tématech po 5 zvucích, 5 kol, 2–3 odpovědi s obrázkem a popiskem, po správné odpovědi vysvětlení CZ+SK a klidné Další.
4. **Poznej nástroj** (3–9) — 10 nástrojů (klavír, xylofon, buben, zvon, flétna, housle, kytara, trumpeta, tamburína, dřívka) jako syntetizované timbry; hraje stejná krátká melodie v barvě nástroje (bicí jako rytmus), 5 sad od prvních nástrojů po všechny, 5 kol, 2–3 odpovědi.

**Vizuální alternativa ke zvuku vždy:** rodičovský přepínač zvuku platí i pro zvukové hry. Při vypnutém zvuku se AudioContext vůbec nevytvoří, hra ukáže hlášku „Zvuk je vypnutý. Hraj podle obrázků a nápovědy.“ a každá hra zůstává plně hratelná — xylofon podle barev a hvězdičky, rytmus podle teček, Co slyšíš? a Poznej nástroj podle obrázkové nápovědy, která je bez zvuku vidět hned (se zvukem si ji dítě může otevřít tlačítkem). Stejně se hra chová i na zařízení bez WebAudio. Společné: výběr variace + „Překvap mě“, společné ovládání fáze 2 (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, Hotovo / Hrát znovu / Domů, přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou), adaptace a záznam kol u rytmu/zvuků/nástrojů. Nastavení z 0.6 se migruje beze změny, nové hry jsou výchozí zapnuté a vypnutý zvuk zůstává vypnutý. **Neověřené: skutečný zvuk a jeho hlasitost na mobilu/tabletu Jiřího** — ověřená je syntéza přes mock WebAudio v testech a vizuální stránka screenshoty.

## Fáze 5b (0.8 lokální): čas, slova, den a třídění

Čtyři nové kategorie podle auditu FÁZE 0 a kapitoly 07. Celkem **28 kategorií a 162 variací** (0.7: 24 a 138). Emoce, bezpečnostní situace i provoz se záměrně nedělaly (odborný rámec), žádný mikrofon, volná AI, chat, reklamy ani sběr dat.

1. **Hodiny** (5–9, SK Hodiny) — poznávání celých hodin a půlhodin na analogových hodinách **kreslených přesně kódem** (SVG): malá ručička se u půlhodiny posouvá přesně mezi čísla, velká ukazuje na 12 (celá) nebo 6 (půl), čísla se kreslí až po ručičkách, aby je ručička neschovala. 6 variací podle obtížnosti (celé / půl / celé a půl / dopoledne / odpoledne / velká výzva s blízkými rušivými časy), 24 časů, 5 kol bez opakování, 2–3 odpovědi, po správné odpovědi vysvětlení CZ+SK („Malá ručička ukazuje na 3 a velká na 12. Je 3:00.“) a klidné Další. Pro nejmenší a lehčí úroveň jen celé hodiny.
2. **Skládání slov** (5–9, SK Skladanie slov) — poskládej slovo z dílků ťukáním v pořadí podle obrázku a popisku. 6 témat × 10 slov, **česká a slovenská slova zvlášť správně** (kočka/mačka, kolo/bicykel, tramvaj/električka; slabiky se v každém jazyce skládají přesně na dané slovo — hlídá test). Mladší skládají slabiky, 6–9 písmena; rušivé dílky nejsou součástí slova, takže jiná správná sestava nevznikne. Špatný dílek jen jemně odmítne, bez trestu; po složení vysvětlení se slabikami CZ+SK.
3. **Můj den** (3–9, SK Môj deň) — řazení denního režimu a částí dne (ráno–poledne–večer–noc, snídaně–oběd–svačina–večeře, večerní režim) střídavě s otázkami, co děláme ráno/v poledne/večer. 6 variací × 4 řazení (3 kroky pro nejmenší, 4 pro 6–9) a 4 otázky (24 + 24), pořadí je jednoznačné a po složení se ukáže celé; otázky mají vysvětlení CZ+SK.
4. **Kam to patří?** (3–9, SK Kam to patrí?) — třídění odpadu a věcí na správná místa. Odpad podle barev košů **shodných v CZ i SK** (modrá papír, žlutá plast, zelená sklo) a jen jednoznačné čisté věci (noviny, plastová láhev, sklenice); sporné případy (tetrapak, baterie, rozbité sklo, mastný papír) záměrně nejsou. Další témata: kuchyně, pokojíček, koupelna, zahrada, nákup domů — 9 věcí na 3 místa na téma (54 věcí), 5 kol, 2–3 barevná místa s popisky, vysvětlení CZ+SK. **Pravidla třídění v konkrétní obci se můžou lišit a revize pravidel odborníkem zatím neproběhla.**

Společné: každá nová hra má výběr variace + „Překvap mě“, společné ovládání fáze 2 (reproduktor, opakování, nápověda s vlastní radou, pauza), ✕ Ukončit, Hotovo / Hrát znovu / Domů, adaptaci i záznam kol a přepínač + pokrok v rodičovské části (vypnutá nová hra nespustitelná žádnou cestou). Domů dál řadí hry vhodné pro zvolený věk první pod nadpisy „Hry pro tvůj věk“ / „Další hry“ (28 karet). Nastavení z 0.7 se migruje beze změny, nové hry jsou výchozí zapnuté. Karty nových her používají schválené obrázky Sama převzaté ze záchranáře (viz tabulka níže), každý vizuálně zkontrolovaný.

## Co prototyp umí

- **Domů** v grafickém stylu Bezpečně se Samem (paleta a karty podle `DESIGN.md` záchranáře): pozdrav Sama, volba věku 2–4 / 4–6 / 6–9 (Sam se mění podle věku), mřížka 36 kategorií s ilustracemi a věkovým rozsahem — hry vhodné pro zvolený věk jsou první pod nadpisem „Hry pro tvůj věk“, ostatní pod „Další hry“ zůstávají viditelné (žádné zamykání). Patička Bez reklam · Funguje offline · Bezpečně se Samem.
- **36 plně hratelných her, každá s 10 variacemi** (viz tabulka výše). Nové v 0.11 jsou čtyři kategorie (viz výše), v 0.10 čtyři kategorie fáze 5c (viz výše), v 0.9 je 118 variací napříč všemi kategoriemi (viz výše), v 0.8 čtyři hry fáze 5b (viz výše), v 0.7 čtyři zvukové hry fáze 5a, v 0.6 pět her fáze 4, v 0.5 pět her fáze 3, v 0.3 přibyly:
  - **Omalovánky** — výběr z 10 předloh, paleta barev (pro nejmenší méně barev), vybarvování ťuknutím do plochy (flood-fill), malování prstem silným štětcem, guma, zpět, jiný obrázek, Hotovo. Žádné správně/špatně, jen pochvala.
  - **Bludiště** — doveď Sama domů ťukáním na sousední políčko nebo šipkami, stopa cesty, žádný čas ani trest za slepou uličku. Pro 2–4 velmi jednoduchá cesta, 4–6 menší, 6–9 větší bludiště.
  - **Najdi rozdíl** — dva obrázky pod sebou (na širší obrazovce vedle sebe), 1–3 rozdíly podle věku, 4 kola, průběh tečkami.
  - **Vzory a řady** — co bude dál, volba ze 3 možností (pro 2–4 ze 2), od jednoduchého střídání po číselné řady pro 6–9.
- Každá hra má viditelné **✕ Ukončit**, zadání jednou větou, průběh tečkami (kde to dává smysl), klidnou zpětnou vazbu (pochvala / „Zkus to znovu“, žádný trest) a závěrečnou obrazovku **Hotovo** s volbami Hrát znovu (stejná variace, nové zadání) a Domů.
- Pravidla jako v Samovi: žádné časové limity, blikání, reklamy, chat ani externí odkazy pro děti; velké dotykové plochy (min. 56 px), dětský text min. 17 px, max. 3 odpovědi, jedna věc na obrazovce, respektuje `prefers-reduced-motion`. Obsahové položky uvnitř her jsou obrázky ve stylu Sama (0.13.0); emoji zůstávají jen jako UI symboly (✕, ★, 🔊…) a tvary/barvy, které jsou samotnou látkou (vzory, tvarový kouzelník).
- Zvolený věk a jazyk se ukládají jen lokálně v prohlížeči (`localStorage`), žádná data se nikam neposílají. Uložené nastavení z 0.2 dál funguje — nové hry jsou výchozí zapnuté.
- **Slovenština kompletně:** celé rozhraní, všech 36 her i názvy variací slovensky (Samove minihry, Omaľovánky, Bludisko, Nájdi rozdiel, Vzory a rady, Čí je to tieň?, Čo k sebe patrí?, Kto sem nepatrí?, Čo sa stalo?, Kde sa schoval?, Nakresli si svet, Vytvor si obrázok, Farebná mozaika, Počasie a ročné obdobia, Naše zvieratká, Samov xylofón, Zopakuj rytmus, Čo počuješ?, Spoznaj nástroj, Hodiny, Skladanie slov, Môj deň, Kam to patrí?, Spoj bodky, Pokojné bubliny, Samov obchodík, Tajné šifry, Tvarový kúzelník, Čo práve robí?, Nájdi opak, Veľký a malý…), včetně slovenských slov v Prvních písmenech a Skládání slov a popisků/vysvětlení nových her. Přepíná se v rodičovské části, výchozí je čeština.
- **Rodičovská část za PINem:** při prvním použití si rodič nastaví 4místný PIN (zadává se dvakrát), potom se jím vstupuje. Velká číselná klávesnice, po 3 špatných pokusech krátká pauza. Uvnitř: jazyk CZ/SK, výchozí věk dítěte, zvuk a předčítání, přístupnost (klidný režim, větší text, omezení pohybu, méně objektů), adaptace obtížnosti, výtvory (souhlas s ukládáním + galerie + mazání), zapnutí/vypnutí všech 36 her (vypnutá hra na Domů není, aspoň jedna musí zůstat zapnutá — předzvěst přepínačů ze Synthesis Controlu), přehled pokroku po hrách (datově se ukládá i pokrok po variacích a poslední hraná variace), vynulování pokroku, změna PINu, záloha a obnova do souboru JSON (viz 0.11.1 výše; PIN v záloze nikdy není), synchronizace (viz níže) a O aplikaci s odkazem na Bezpečně se Samem (odkaz je jen tady, ne pro děti).
- **Synchronizace — jen lokální příprava:** serverová synchronizace zatím není připojená a data zůstávají v zařízení. V rodičovské části jde vytvořit rodinné ID (`SYN-MINIHY-FAMILY-<uuid>`) a ID zařízení (`SYN-MINIHY-DEVICE-<uuid>`), uložené lokálně, zobrazené zkráceně s kopírováním celého ID. Párování přes kód/QR a později účet Synthesis ID přijdou se serverovou částí po schválení Jiřího — párovací kód se zatím negeneruje a párování nefunguje.
- **PIN a soukromí:** PIN se nikdy neukládá v čitelné podobě — v `localStorage` je jen sůl a SHA-256 hash (`crypto.subtle`, záložně vlastní SHA-256 pro prostředí bez něj). PIN se nikdy nesynchronizuje. Zapomenutý PIN nejde zjistit ani obejít: nabídne se jen reset rodičovské části, který smaže PIN, nastavení her i pokrok (rodinné ID a ID zařízení zůstávají).

## Opravy 0.3.1 (fáze 1b: opravy a důkazy)

Žádné nové hry ani změna designu — jen opravy nálezů N1–N3 z auditu FÁZE 0 (15. 12. 2026, pořadí schválil Jiří):

- **N1 mrtvý kód pryč:** šest her (Ťukni, Pexeso, Třídění, Puzzle, Počítej, Písmena) bylo v souboru definovaných dvakrát; první sada (~306 řádků) byla přepsaná pozdějšími definicemi a nikdy se nevolala. Odstraněná, každá hra je definovaná právě jednou.
- **N2 přepínač vynucený v logice:** vypnutá hra šla spustit adresou `index.html?hra=pexeso`, protože `startGame` nekontroloval rodičovský přepínač. Teď `startGame` vypnutou (i neznámou) hru nespustí žádnou cestou — ani adresou, ani s parametrem variace, ani tlačítkem Hrát znovu — a klidně vrátí dítě na Domů. Platí i pro výběr variace vypnuté hry.
- **N3 testy v repu:** viz níže.

## 0.10.1 (lokální): kvalitativní audit a příprava vydání

Nezávislý audit kódu a obsahu 0.10 (bezpečnost, přístupnost, CZ/SK, jednoznačnost zadání vzorkem, výkon, mrtvý kód, konzistence katalogu/ID/verze) a příprava vydání. Žádné nové hry ani variace; emoce, bezpečnostní situace i provoz se záměrně nedělaly, žádný mikrofon, volná AI, chat, reklamy ani sběr dat. **Nic není pushnuté ani nasazené.**

Opravené nálezy (malé a bezpečné):

- `<title>` pořád říkal 0.9 — verze je teď konzistentně 0.10.1 v title, patičce, rodičovské části, `package.json`, `catalog.json` i názvu cache service workeru (hlídá test).
- Pauza po 3 špatných PINech šla obejít znovuotevřením aplikace (stav byl jen v paměti) — počet chyb a konec pauzy se teď ukládají lokálně a pauza drží i po reloadu (samotný PIN se dál ukládá jen jako sůl + SHA-256 hash a nikdy se nesynchronizuje).
- Dva texty 13 px (popisek věku, štítek karty) zvětšené na 15 px — v CSS už není žádný text pod 15 px.
- Hlášky PINu a rodičovské části byly korálové na bílé (kontrast 3,4 : 1) — teď červená `--danger` (5,2 : 1).
- Tabulka kategorií v tomto README měla u několika her zastaralé počty variací z doby před 0.9 (6/5 místo 10) — opraveno podle katalogu.

Ověřené bez nálezu: žádný `fetch`/XHR/WebSocket/mikrofon/kamera, jediný externí odkaz je v rodičovské části za PINem (Bezpečně se Samem); vypnutá hra není spustitelná žádnou cestou (`startGame`); výtvory se ukládají jen se souhlasem rodiče (vynucené v `saveCreation`, výchozí vypnuto, galerie jen za PINem); CZ/SK parita 325 klíčů vč. zástupných značek, SK texty bez českých ř/ě/ů; 352 katalogových ID jedinečných; dotykové plochy ovládání ≥ 48 px, viditelný focus, klidný režim výchozí zapnutý, omezení pohybu respektované, zvuk syntetizovaný s vrcholem ≤ 0,2 a kompresorem; `index.html` 2,14 MB (gzip ~1,43 MB). Mrtvý kód: žádná funkce definovaná a nikdy nepoužitá, žádné TODO/console.

Zaznamenané, záměrně neopravené (rozhodnutí/větší zásah):

- Karty her Kam to patří? a Kdepak se schoval? používají tentýž obrázek, stejně První písmena a Skládání slov (identické soubory v `assets/`) — nová grafika až po schválení Jiřího.
- Buňky mozaiky můžou být na úzkém telefonu ~35 px (mřížka vedle vzoru) — menší než doporučených 48 px; úprava rozložení je návrh, ne tichá změna.
- „Zapomněl jsem PIN“ resetuje rodičovskou část včetně pokroku a výtvorů (vědomý kompromis bez účtu/serveru, text to říká předem).
- 4místný PIN se solí a jedním SHA-256 je dětská brána na vlastním zařízení, ne ochrana proti dospělému s přístupem k úložišti prohlížeče.

Katalog pro budoucí Synthesis Control jako data: `catalog.json` (32 kategorií, 320 variací; ID, věk, mechanika, názvy a popisy CZ+SK) se generuje ze stejného zdroje pravdy v aplikaci příkazem `npm run catalog` (`scripts/generate-catalog.js`) a test ověřuje, že sedí s aplikací položku po položce. Aplikace `catalog.json` za běhu nečte a žádný server není připojený.

PWA příprava lokálně: `manifest.webmanifest` (název Samovy minihry, krátký název „Samovy hry“ — zatím nepotvrzený Jiřím), ikony ze Sama v `icons/` (192, 512, maskable 512, apple-touch 180) a `sw.js` (offline cache vlastních souborů, verze cache = verze aplikace, staré cache se mažou, externí požadavky se ignorují). `index.html` na manifest a ikony odkazuje relativně a service worker registruje jen přes http/https s tichým selháním — samotný soubor bez PWA souborů funguje dál stejně. Nic není nasazené; instalace na plochu a offline po nasazení nejsou ověřené.

## Testy

Automatizované průchody v `tests/run-tests.js` (jsdom, proti `dist/` výstupu buildu) ovládají hry přes DOM jako dítě — ťukají na karty, variace a odpovědi. Kryjí: katalog (36 her, 360 variací, jedinečná ID, mechanika/věk/profily obtížnosti), dohrání všech 36 her do Hotovo vč. uložení pokroku, variace a „Překvap mě“, řešitelnost 60 generovaných bludišť, PIN (nastavení, špatný i správný, uložení jen soli a hashe), přepínače her vč. regresních testů N2 (vypnutá hra adresou `?hra=…`, i se zapnutým zvukem/adaptací), migraci nastavení z 0.2 i z 0.3.1, slovenštinu vč. parity lokalizačních klíčů a kontroly českých zbytků v SK režimu (a naopak), synchronizační ID a fázi 2: zvuk zap/vyp, automatické čtení, SK hlas přes mock `speechSynthesis`, chování bez `speechSynthesis`, nápovědu/pauzu/opakování ve všech hrách, přístupnostní přepínače vč. méně objektů a adaptaci (nabídka těžší/lehčí, odmítnutí, vypnutá adaptace, záznam kol) a fázi 3: názvy CZ+SK, jednoznačnost generátorů (60 zadání na variaci u stínu/párování, všechny úrovně u nepatří, délky příběhů, cíl ve scéně právě jednou), věkové úrovně nových her, nápovědu/pauzu/✕ v nových hrách, vypnutou novou hru nespustitelnou adresou a migraci nastavení z 0.4 (nové hry výchozí zapnuté) a fázi 4: názvy CZ+SK, 72 světových otázek (právě jedna správná, vysvětlení CZ+SK, 40 generovaných kol na variaci), kreslení tahem/gumou/zpět, nálepky přidání/přesun/odebrání, mozaiku podle vzoru i volně vč. odmítnutí špatné barvy, vysvětlení + Další ve světě, ukládání výtvorů jen se souhlasem (bez souhlasu nic, limit 12, galerie jen za PINem, mazání jednoho i všech s potvrzením, přepínač), vypnutou novou hru nespustitelnou adresou a migraci nastavení z 0.5 a fázi 5a: názvy CZ+SK, data (tóny/písničky, vzory rytmu, 5×5 zvuků prostředí, 10 nástrojů, právě jedno řešení), syntézu přes mock WebAudio (tón xylofonu, vrcholy hlasitosti ≤ 0,2, přehrání rytmu/zvuku/nástroje, pauza zvuky zastaví), vypnutý zvuk jako vizuální alternativu (žádný AudioContext, dohrání všech 4 her podle obrázků/teček/nápovědy), chování bez WebAudio, SK, nápovědu/pauzu/✕ v nových hrách, vypnutou novou hru nespustitelnou adresou a migraci nastavení z 0.6 a fázi 5b: názvy CZ+SK, přesnost ručiček hodin vč. koncových bodů v DOM, generovaná zadání hodin všech 10 variací s právě jednou správnou odpovědí, slabiky skládající přesně slovo CZ i SK (10×10 slov), jednoznačnost řazení dne a otázek (40+40), třídění (90 věcí, právě jedno místo, barvy košů CZ+SK), věkové úrovně, SK dohrání, nápovědu/pauzu/✕, vypnutou hru nespustitelnou adresou, migraci nastavení z 0.7 a 0.9: přesně 10 variací v každé kategorii, 118 nových a 162 původních, názvy všech 280 variací CZ i SK, seskupený výběr variace se zvýrazněným „Překvap mě“ a štítky Nové (CZ i SK), vzorek nové variace z každé z 28 mechanik dohraný do Hotovo (max. 3 odpovědi), nápady na kreslení, čtvrthodiny vč. vysvětlení, přehrání nových zvuků a timbrů přes mock WebAudio a migraci z 0.8 (pokrok, pokrok variací, nastavení, vypnutá hra i v nové variaci) a fázi 5c: názvy CZ+SK, tečky (10 tvarů, body od sebe, čísla/písmena, méně objektů), bubliny (všech 10 variací, cíl právě jednou, počty podle věku), obchůdek (10×6 věcí, ceny do 5/10/20, CZ mince Kč a SK jen 1 €/2 €, přesná platba vždy existuje, vrácení mincí), šifry (všech 10 variací CZ i SK, jednoznačný klíč, dekódování sedí), vzorek všech 10 variací každé nové hry dohraný do Hotovo (40 her), nápovědu/pauzu/✕, vypnuté nové hry nespustitelné adresou a migraci z 0.9 a 0.11: názvy CZ+SK, tvarový (10 obrázků, dílky, 2. kolo jiné barvy), slovesa (10×6, právě jedna správná), opaky (10 dvojic, odpověď je opak), porovnávání (hodnoty jasně odlišné, právě jedna správná), všech 10 variací každé nové hry dohraných do Hotovo CZ i vzorek SK, odlišné obrázky všech 36 karet, mozaika nejvýš 6 sloupců, omalovánky do galerie jen se souhlasem a náhled za PINem, migraci z 0.10.1 a 0.11.1 zálohu a obnovu: karta za PINem s poctivým vysvětlením, export (formát/verze, nastavení/jazyk/věk/přepínače/pokrok i variace/ID, výtvory jen se zapnutým ukládáním, nikdy PIN/hash/sůl/session), export tlačítkem do souboru s datem v názvu, import round-trip přes UI vč. potvrzení a zrušení, PIN při obnově beze změny, 12 poškozených/cizích/škodlivých souborů odmítnutých bez ztráty dat, záloha bez výtvorů, SK karta i odmítnutí a migraci z 0.11. a 0.11.2 regresní opravy etapy: poškozené typy stavu, všechny hry vypnuté, věk whitelist, sanitizace exportu, duplicitní ID a datum výtvorů, poškozený PIN, skrytá rodičovská tlačítka bez PINu, revalidace rodičů, vypnutí hry v jiné záložce, přepnutí jazyka ve hře a vysvětlení Ne­patří jen ze zobrazených obrázků. a 0.13.0 modularizaci/GPT opravy (malé moduly a práh 24 KiB, 36 katalogových i herních souborů, dist/offline, odolný SW precache vč. simulovaného 404, fault-injection obnovy zálohy, PBKDF2 migrace i fallback). Celkem **546 kontrol** (0.11.2 měla 531, 0.11.1 měla 518, 0.11 měla 490, 0.10.1 měla 452, 0.10 měla 426, 0.9 měla 337, 0.8 měla 298, 0.7 měla 253, 0.6 měla 202, 0.5 měla 138, 0.4 měla 97, 0.3.1 měla 52).

Spuštění (čistý checkout, v Termuxu na telefonu stejně jako na počítači):

```
npm ci && npm test
npm run test:etapa
```

Stav ověření 0.3.1 (15. 12. 2026): `node --check` extrahovaného JS OK; testovací sada **52/52 OK** z čistého spuštění; regresní důkaz — stejná sada proti staré verzi 0.3 padá přesně na 10 kontrolách (6× N1, 2× N2, 2× verze) a zbytek prochází, takže testy opravy skutečně hlídají a chování her se nezměnilo. Screenshot Domů po opravách vizuálně zkontrolovaný, design beze změny.

Stav ověření 0.13.0 lokální (16. 12. 2026, Europe/Prague): `npm test` (build + hlavní sada) **546/546 OK** (0.11.2: 531/531; +15 kontrol modularizace/GPT oprav); etapové testy proti `dist/` bez FAIL — katalog A1 27/27 (360/360 variací CZ i SK), záloha/PIN A2 PASS 56 / FAIL 0 / INFO 6, lokalizace/přístupnost A3 57 PASS / 0 FAIL / 3 NOT TESTED (SK rodilým mluvčím, odečítač/skutečné zařízení, skutečný zvuk/hlas); čistý checkout mimo pracovní složku: `npm ci` + `npm test` 546/546; `npm run catalog` přegeneroval `catalog.json` na 0.13.0 (dál 36/360); dist ověřené přes lokální http (všech 55 precache souborů 200) a v headless Chromium: service worker aktivní, cache `samovy-minihry-0.13.0` 55 položek, offline reload ukazuje 36 karet; screenshoty Domů/her/rodičů mobil 412 a tablet 820 (`nahledy/modularizace-0.13.0/`) vizuálně zkontrolované. Skutečný mobil/tablet Jiřího (ťukání, skutečný zvuk/hlas, PIN na zařízení), slovenština rodilým mluvčím, instalace PWA a offline po nasazení ověřené nejsou. **0.13.0 není pushnutá ani nasazená; poslední pushnutá verze dál 0.11.1.**

Stav ověření 0.11.2 lokální (16. 12. 2026 ráno, Europe/Prague): testovací sada **531/531 OK** (0.11.1: 518/518; +13 regresních kontrol oprav etapy); etapa skripty po opravách bez FAIL — katalog A1 27/27 (360/360 variací CZ i SK), záloha/PIN A2 PASS 56 / FAIL 0 / INFO 6, lokalizace/přístupnost A3 57 PASS / 0 FAIL / 3 NOT TESTED (SK rodilým mluvčím, odečítač/skutečné zařízení, skutečný zvuk/hlas); `npm run catalog` přegeneroval `catalog.json` na verzi aplikace 0.11.2 (dál 36 kategorií / 360 variací); screenshoty headless Chromium dotčených obrazovek 320×720, 412×915 i 1280×800 (`nahledy/opravy-0.11.2/`, vč. SK, PINu a většího textu) vizuálně zkontrolované, hlavní ovládání nad ohybem a žádné dotykové cíle pod 48 px v měřených scénářích. Skutečný mobil/tablet Jiřího (ťukání, skutečný zvuk/hlas), slovenština rodilým mluvčím, instalace PWA a offline po nasazení ověřené nejsou. **0.11.2 není pushnutá ani nasazená; poslední pushnutá verze dál 0.11.1.**

Stav ověření 0.11.1 lokální (15. 12. 2026 pozdě večer, Europe/Prague): `node --check` extrahovaného JS, `sw.js` i testů OK; testovací sada **518/518 OK** (0.11: 490/490; +28 kontrol zálohy a obnovy); `npm run catalog` přegeneroval `catalog.json` na verzi aplikace 0.11.1 (dál 36 kategorií / 360 variací); screenshot rodičovské části se zálohou headless Chromium mobil 390×844 (`nahledy/rodice-zaloha-0.11.1-mobil.png`, vstup přes PIN jako rodič) vizuálně zkontrolovaný. Skutečný mobil/tablet Jiřího (vč. skutečného uložení a výběru souboru zálohy na Androidu), slovenština rodilým mluvčím, instalace PWA a offline po nasazení ověřené nejsou. **0.11.1 není pushnutá ani nasazená; poslední pushnutá verze dál 0.3.1.**

Stav ověření 0.11 lokální (15. 12. 2026 pozdě večer, Europe/Prague): `node --check` extrahovaného JS i `sw.js` OK; testovací sada **490/490 OK** (0.10.1: 452/452; +38 kontrol 0.11); `npm run catalog` přegeneroval `catalog.json` na 36 kategorií / 360 variací; screenshoty headless Chromium mobil 390×844 vizuálně zkontrolované — Domů vč. celého výpisu karet (`nahledy/domov-0.11-mobil.png`), výběr témat (`variace-tvarovy-0.11-mobil.png`) a každá nová hra i mozaika a omalovánky (`hra-tvarovy-0.11-mobil.png`, `hra-codela-0.11-mobil.png`, `hra-opak-0.11-mobil.png`, `hra-velkymaly-0.11-mobil.png`, `hra-mozaika-0.11-mobil.png`, `hra-mozaika-0.11-uzky.png` 320 px, `hra-omalovanky-0.11-mobil.png`); v prohlížeči přes CDP naměřená buňka mozaiky 56×56 px (390 px) a 45×45 px (320 px) a ověřené uložení vybarvené omalovánky do galerie se souhlasem (náhled ~26,5 tis. znaků) i to, že bez souhlasu se neuloží nic. Skutečný mobil/tablet Jiřího, slovenština rodilým mluvčím, instalace PWA a offline po nasazení ověřené nejsou. **0.11 není pushnutá ani nasazená; poslední pushnutá verze dál 0.3.1.**

Stav ověření 0.10.1 lokální (15. 12. 2026 23:26 Europe/Prague): `node --check` extrahovaného JS i `sw.js` OK; testovací sada **452/452 OK** (0.10: 426/426; +26 auditních kontrol: catalog.json proti aplikaci, manifest/ikony/SW staticky, žádný síťový/mikrofonní kód, PIN pauza po reloadu, min. velikost textu, kontrastní oprava, CZ/SK parita vč. značek, konzistence verze, velikost souboru); screenshoty headless Chromium mobil 390×844 vizuálně zkontrolované — Domů (`nahledy/domov-0.10.1-mobil.png`), PIN (`nahledy/pin-0.10.1-mobil.png`) a rodičovská část (`nahledy/rodice-0.10.1-mobil.png`). Skutečný mobil/tablet Jiřího, slovenština rodilým mluvčím, instalace PWA a offline po nasazení ověřené nejsou. **0.10.1 není pushnutá ani nasazená; poslední pushnutá verze dál 0.3.1.**

Stav ověření 0.10 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **426/426 OK** (0.9: 337/337); screenshoty headless Chromium mobil 390×844 vizuálně zkontrolované Sofií — Domů (`nahledy/domov-0.10-mobil.png`), výběr variací (`variace-tecky-0.10-mobil.png`) a každá nová hra (`hra-tecky-0.10-mobil.png`, `hra-bubliny-0.10-mobil.png`, `hra-obchudek-0.10-mobil.png`, `hra-sifry-0.10-mobil.png`, vč. SK bublin a obchůdku v eurech); při kontrole opravené oříznutí horní tečky a zkompaktněný obchůdek, aby mince byly vidět bez scrollování. Skutečný mobil/tablet Jiřího a slovenština rodilým mluvčím ověřené nejsou. **0.10 není pushnutá ani nasazená.**

Stav ověření 0.9 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **337/337 OK** (0.8: 298/298); screenshoty headless Chromium mobil 390×844 vizuálně zkontrolované Sofií — výběr variací s 10 kartami a seskupením (`nahledy/variace-0.9-mobil.png`, `variace-omalovanky-0.9-mobil.png`) a vzorek nových variací (`hra-hodiny-ctvrt-0.9-mobil.png`, `hra-kresleni-0.9-mobil.png`, `hra-omalovanky-0.9-mobil.png`, `hra-mozaika-0.9-mobil.png`, `hra-puzzle-0.9-mobil.png`, `hra-bludiste-0.9-mobil.png`); při kontrole opravené přetečení širokého bludiště a tvar hvězdy v mozaice. Skutečný mobil/tablet Jiřího, skutečný zvuk nových zvuků/timbrů a slovenština rodilým mluvčím ověřené nejsou. **0.9 není pushnutá ani nasazená.**

Stav ověření 0.8 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **298/298 OK** (před fází 5b: 253/253); screenshoty headless Chromium mobil 412×915 vizuálně zkontrolované Sofií — Domů (`nahledy/domov-0.8-mobil.png`, vč. kontroly karet nových her v celém výpisu) a každá nová hra (`nahledy/hra-hodiny-0.8-mobil.png`, `hra-slova-0.8-mobil.png`, `hra-mujden-0.8-mobil.png`, `hra-kamtopatri-0.8-mobil.png`); při kontrole opravené schovávání čísla 6 ručičkou u půlhodiny a vyměněná skleněná láhev (emoji šampaňského) za skleněný pohár. **0.8 není pushnutá ani nasazená.**

Stav ověření 0.7 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **253/253 OK** (před fází 5a: 202/202); screenshoty headless Chromium mobil 412×915 vizuálně zkontrolované Sofií — Domů (`nahledy/domov-0.7-mobil.png`, vč. kontroly karet nových her v celém výpisu) a každá nová hra (`nahledy/hra-xylofon-0.7-mobil.png`, `hra-rytmus-0.7-mobil.png`, `hra-slysim-0.7-mobil.png`, `hra-nastroj-0.7-mobil.png`); při kontrole opravené zdvojené „Písnička Písnička“ v zadání xylofonu. Skutečný zvuk na zařízení Jiřího ověřený není. **0.7 není pushnutá ani nasazená.**

Stav ověření 0.6 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **202/202 OK** (před fází 4: 138/138); screenshoty headless Chromium mobil 412×915 vizuálně zkontrolované Sofií — Domů (`nahledy/domov-0.6-mobil.png`, vč. kontroly karet nových her v celém výpisu) a každá nová hra (`nahledy/hra-kresleni-0.6-mobil.png`, `hra-nalepky-0.6-mobil.png`, `hra-mozaika-0.6-mobil.png`, `hra-pocasi-0.6-mobil.png`, `hra-zviratka-0.6-mobil.png`); při kontrole opravené rozložení mozaiky (vzor vedle mřížky, paleta i Hotovo bez scrollu) a zkompaktněná paleta/nástroje, aby Hotovo bylo vidět i u kreslení a nálepek. **0.6 není pushnutá ani nasazená.**

Stav ověření 0.5 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **138/138 OK** (před fází 3: 97/97); screenshoty headless Chromium mobil 412×915 vizuálně zkontrolované Sofií — Domů s 15 kartami a skupinami podle věku (`nahledy/domov-0.5-mobil.png`) a každá nová hra (`nahledy/hra-stin-0.5-mobil.png`, `hra-patri-0.5-mobil.png`, `hra-nepatri-0.5-mobil.png`, `hra-pribeh-0.5-mobil.png`, `hra-schoval-0.5-mobil.png`); při kontrole opravený výřez obrázku karty Co se stalo? (Sam byl oříznutý). **0.5 není pushnutá ani nasazená.**

Stav ověření 0.4 lokální (15. 12. 2026 večer, Europe/Prague): `node --check` extrahovaného JS OK; testovací sada **97/97 OK** (před fází 2: 52/52); screenshoty headless Chromium mobil 412×915 vizuálně zkontrolované Sofií — Domů (`nahledy/domov-0.4-mobil.png`), hra s reproduktorem/nápovědou (`nahledy/hra-zvuk-napoveda-0.4-mobil.png`), pauza (`nahledy/pauza-0.4-mobil.png`), rodičovské nastavení zvuku a přístupnosti (`nahledy/rodice-pristupnost-0.4-mobil.png`); při kontrole opravené zalomení ovládacího řádku (Pauza padala na druhý řádek). **0.4 není pushnutá ani nasazená.**

Neověřené dál: skutečný telefon/tablet Jiřího (vč. skutečného českého a slovenského hlasu `speechSynthesis` a skutečného zvuku zvukových her a jeho hlasitosti na jeho zařízeních), slovenština rodilým mluvčím, kopírování ID do schránky na zařízení, jiné prohlížeče, pauza/reset/změna PINu v automatizaci, výkon canvasu omalovánek a kreslení na zařízení, ťukací přesun nálepek a malé políčko mozaiky na skutečném dotykovém displeji, správnost světových faktů odbornou revizí (obsah je záměrně jednoduchý a bez revizního rizika, ale revize neproběhla), pravidla třídění odpadu v konkrétních obcích CZ/SK (hra používá jen shodné barvy košů a jednoznačné věci, revize neproběhla), přístupnost s reálnými dětmi.

## Převzaté obrázky (zdroj: Bezpečně se Samem)

Všechny obrázky v `assets/` jsou schválené ilustrace převzaté z `maly-zachranar-pwa/public/`, žádné nové se negenerovaly. Každý byl před použitím vizuálně zkontrolován, že tematicky sedí a neobsahuje nic o nebezpečí nebo zranění.

| Soubor v prototypu | Zdroj v Bezpečně se Samem | Použití |
| --- | --- | --- |
| `assets/sam-predskolni.webp` | `public/images/sam-predskolni.webp` | Sam na Domů pro věk 2–4 |
| `assets/sam-skolni.webp` | `public/images/sam-skolni.webp` | Sam na Domů pro věk 4–6 a na obrazovce Hotovo |
| `assets/sam-cely.webp` | `public/images/sam-cely.webp` | Sam na Domů pro věk 6–9 |
| `assets/sam-hlava.webp` | `public/images/sam-hlava.webp` | Sam u zadání v každé hře |
| `assets/hra-tukni.webp` | `public/learning-images/pt-spocitej-tecky.webp` | karta Ťukni a najdi |
| `assets/hra-pexeso.webp` | `public/learning-images/pt-vzor.webp` | karta Pexeso |
| `assets/hra-trideni.webp` | `public/learning-images/cd-rano.webp` | karta Třídění do košíků |
| `assets/hra-puzzle.webp` | `public/images/cesta-pokroku-den.webp` | karta Skládání obrázku + puzzle Sam na cestě |
| `assets/hra-pocitej.webp` | `public/learning-images/pt-vic-nebo-min.webp` | karta Počítej obrázky |
| `assets/hra-pismena.webp` | `public/learning-images/eh-tajemstvi.webp` | karta První písmena |
| `assets/hra-omalovanky.webp` | `public/learning-images/ro-kvety.webp` | karta Omalovánky (Sam mezi květinami) |
| `assets/hra-bludiste.webp` | `public/images/songs/pochod.webp` | karta Bludiště + puzzle Sam s bubnem |
| `assets/hra-rozdil.webp` | `public/learning-images/ro-leto.webp` | karta Najdi rozdíl (Sam v létě) |
| `assets/hra-vzory.webp` | `public/learning-images/pt-rada-cisel.webp` | karta Vzory a řady + puzzle Kamínky |
| `assets/puzzle-rano.webp` | `public/learning-images/cd-rano.webp` | puzzle Samova snídaně |
| `assets/puzzle-klidne.webp` | `public/images/songs/klidne-misto.webp` | puzzle Sam spí |
| `assets/puzzle-hymna.webp` | `public/images/songs/hymna.webp` | puzzle Sam zpívá |
| `assets/omalovanka-sam-micek.png` | `public/omalovanky/sam-micek.png` | předloha Sam s míčem |
| `assets/omalovanka-sam-bouda.png` | `public/omalovanky/sam-bouda.png` | předloha Sam u boudy |
| `assets/omalovanka-sam-cely.png` | `public/omalovanky/sam-cely.png` | předloha Sam na procházce |
| `assets/omalovanka-sam-hlava.png` | `public/omalovanky/sam-hlava.png` | předloha Sam zblízka |
| `assets/omalovanka-kocka.png` | `public/omalovanky/kocka.png` | předloha Kočička |
| `assets/omalovanka-motyl.png` | `public/omalovanky/motyl.png` | předloha Motýl |
| `assets/hra-stin.webp` | `public/learning-images/cd-vecer.webp` | karta Čí je to stín? (Sam při západu slunce) |
| `assets/hra-patri.webp` | `public/learning-images/ro-dest.webp` | karta Co k sobě patří? (Sam s deštníkem v dešti) |
| `assets/hra-nepatri.webp` | `public/learning-images/cd-den-po-pondeli.webp` | karta Kdo sem nepatří? (Sam u kalendáře) |
| `assets/hra-pribeh.webp` | `public/learning-images/cd-poradi-rana.webp` | karta Co se stalo? (Samovo ráno) |
| `assets/hra-schoval.webp` | `public/learning-images/ro-listi.webp` | karta Kdepak se schoval? (Sam v podzimním listí) |
| `assets/hra-kresleni.webp` | `public/learning-images/pt-ctverec-strany.webp` | karta Nakresli si svět (Sam u žlutého tvaru) |
| `assets/hra-nalepky.webp` | `public/learning-images/cd-poledne.webp` | karta Vytvoř si obrázek (Sam na louce v poledne) |
| `assets/hra-mozaika.webp` | `public/learning-images/pt-kruh.webp` | karta Barevná mozaika (Sam ve věnci z květin; kopie zmenšená na šířku 640 px) |
| `assets/hra-pocasi.webp` | `public/learning-images/ro-snih.webp` | karta Počasí a roční období (Sam ve sněhu) |
| `assets/hra-zviratka.webp` | `public/images/sam-cesta.webp` | karta Naše zvířátka (Sam mává) |
| `assets/hra-slysim.webp` | `public/learning-images/eh-zklidneni.webp` | karta Co slyšíš? (Sam se zavřenýma očima poslouchá v lese; kopie zmenšená na šířku 480 px) |
| `assets/hra-nastroj.webp` | `public/images/songs/klidne-misto.webp` | karta Poznej nástroj (Sam večer pod stromem, noty; kopie zmenšená na šířku 640 px) |
| (karta Samův xylofon) | `public/images/songs/hymna.webp` | už v souboru jako `IMG.hymna` (Sam zpívá, noty) |
| (karta Zopakuj rytmus) | `public/images/songs/pochod.webp` | už v souboru jako `IMG.pochod` (Sam s bubnem) |
| `assets/hra-hodiny.webp` | `public/learning-images/cd-hodiny-tri.webp` | karta Hodiny (Sam a troje nástěnné hodiny) |
| `assets/hra-slova.webp` | `public/learning-images/eh-tajemstvi.webp` | dřívější karta Skládání slov (stejný obrázek jako První písmena; od 0.11 nahrazená výřezem `hra-slova-0.11.webp`) |
| `assets/hra-mujden.webp` | `public/learning-images/pv-zaver.webp` | karta Můj den (Sam na louce pod sluncem) |
| `assets/hra-kamtopatri.webp` | `public/learning-images/ro-listi.webp` | dřívější karta Kam to patří? (stejný obrázek jako Kdepak se schoval?; od 0.11 nahrazená výřezem `hra-kamtopatri-0.11.webp`) |
| `assets/hra-*-0.11.webp` | výřezy ze schválených obrázků výše | od 0.11: karty Kam to patří? (stůl z Třídění), Skládání slov (tabulka z Kdo sem nepatří?), Bludiště (Sam v listí), Spoj tečky (barevné tečky), Tajné šifry (Sam s batohem), Tvarový kouzelník (věnec z květin), Co právě dělá? (Sam mává), Najdi opak (západ slunce), Velký a malý (kamínky od malého po velký); všechny vizuálně zkontrolované, žádné nové generování |

## Co je záměrně jen zástupné

- **Profily dětí a účty** — zatím nejsou; přijdou se Synthesis ID (společný rodičovský účet). Pokrok se ukládá jen lokálně v zařízení.
- **Synchronizace** — jen lokální rodinné ID a ID zařízení, žádná serverová část ani párování.
- **Bezpečně se Samem** v patičce — jen text, žádný odkaz pro děti; skutečný odkaz je jen v rodičovské části za PINem.
- **Odměny** — hvězdičky na obrazovce Hotovo jsou jen pochvala, nic se za ně neodemyká.
- **Výtvory** — galerie je jen v rodičovské části; ven se dostanou jen v záloze, kterou rodič za PINem sám uloží do souboru, a jen se zapnutým ukládáním výtvorů (0.11.1). Jiné sdílení ven záměrně není. Do galerie se ukládá kreslení, nálepky, mozaika a od 0.11 i omalovánky, vždy jen se souhlasem rodiče.
- **Hlas zařízení** — předčítání používá systémový hlas; kvalita a dostupnost českého/slovenského hlasu závisí na zařízení a není ověřená na telefonu/tabletu Jiřího.
- **Zvuky her** — syntetizované napodobeniny přes WebAudio, ne nahrávky; jak zní a jak jsou hlasité na telefonu/tabletu Jiřího, ověřené není. Písničky xylofonu jsou vlastní jednoduché melodie Sama, ne lidové písně.

## Další kroky

1. Jiří lokální 0.13.0 vyzkouší na mobilu a tabletu (hlavně build/dist a offline soubor, zálohu a obnovu ze souboru, PIN po migraci na PBKDF2, skutečný zvuk a hlas předčítání CZ i SK), připomínky ke hrám a grafice.
2. Push 0.13.0 do repa https://github.com/jirisar7-eng/Minihry.git až po schválení Jiřího (zatím jen lokálně; do repa patří `src/`, `assets/`, `icons/`, `scripts/`, `tests/`, `.github/`, `catalog.json`, `package*.json`, `README.md`, `.gitignore` — ne `dist/` ani `node_modules/`).
3. Rozhodnout technologii hotové aplikace (jedna platforma web/PWA/APK jako u Sama) a případné nasazení `dist/` přes https (PWA instalace a offline po nasazení zatím neověřené).
4. Připojení na Synthesis Control (projekt, přepínače her a variací podle katalogových ID) a Synthesis ID (nejdřív párování přes ID/kód/QR, později společný rodičovský účet, profily dětí, synchronizace pokroku jen se souhlasem; PIN se nikdy nesynchronizuje).
5. Další fáze podle auditu (další variace a hry, např. mapa pokladu; výběr schvaluje Jiří). Emoce/sociální a bezpečnostní situace až po odborném rámci.

## 0.15.1 (lokální): opravy ze screenshotu APK 0.15.0

Zpětná vazba Jiřího 16. 12. 2026 18:49–18:51 z prvního APK:
obrázky ve scéně byly zbytečně malé, některé špatně seříznuté,
obsah lezl do stavového řádku a řádek s hodinami má být barevně
odlišený (tmavší šedá).

- **Adaptivní velikost podle počtu:** scény (Kdepak se schoval?
  6/9, Najdi rozdíl), výběrové odpovědi (2/3/4), Počítej obrázky,
  Pexeso, nálepky i jedna velká položka — málo položek znamená
  výrazně větší obrázky a využitou plochu; cíle ≥48 px.
- **Obrázky položek vyčištěné:** úplná inventura 458 souborů
  `assets/pol-*.webp` — krémové pozadí odstraněné do průhledna,
  slivery z cizích dlaždic pryč, motiv normalizovaný s okrajem
  (nic se nedotýká hrany), `object-fit:contain` místo `cover`.
  Oříznuté hlavy (králíček, kočička, pejsek, prasátko, žabka,
  křeček, opička, myška, kravička, koník, panda, medvěd, vlk)
  nahrazené celými zvířátky ve stylu Sama; nový motýl a slunce
  bez obličeje a bez světlého pozadí. Siluety přegenerované
  z vyčištěných zdrojů. Skript: `scripts/oprava-obrazku.py`.
- **Stavový řádek:** tmavší šedá `#3F454A` se světlými
  hodinami/ikonami — Android téma (`statusBarColor`,
  `windowLightStatusBar=false`) + MainActivity, PWA
  `theme-color` sladěná. Obsah má horní safe-area odsazení
  (`env(safe-area-inset-top)` + minimum, `viewport-fit=cover`);
  v APK navíc odsazení o skutečné insety zařízení
  (statusBars + výřez), takže nadpis ani Ukončit nikdy nelezou
  do řádku s hodinami. Na Androidu 15+ systém barvu řádku
  ignoruje (edge-to-edge) — pruh drží šedé pozadí okna
  a čitelnost; chování na jiných telefonech NOT_VERIFIED.
- Verze 0.15.1 všude, vnitřní testovací APK
  `samovy-minihry-0.15.1.apk` (versionCode 1501). Nic pushnuté
  ani nasazené; alfa 0.1.0 = vnitřní 0.20.10 dál platí.

## 0.16.0 (lokální): přístupnost a výkon

Podle plánu cesty k alfě a auditů z 16. 12. 2026. Nic pushnuté
ani nasazené; alfa 0.1.0 = vnitřní 0.20.10 dál platí.

- **Fokus a oznamování:** změna obrazovky přesune fokus na nadpis,
  nové kolo na zadání (bez dvojího live oznamování), po překreslení
  se fokus vrací na ekvivalentní prvek (nastavení, přepínače her,
  galerie, mřížky), zakázaná dlaždice předá fokus dalšímu prvku.
  Živé hlášky se před zápisem čistí, proč-vysvětlení jsou
  `role=status`, pokrok je textově „Hotovo X z Y“, potvrzení jsou
  `alertdialog` s fokusem, při automatickém čtení je pauza před
  dalším kolem delší podle délky hlášky.
- **Pauza modální:** inertní je vše mimo overlay, Escape pokračuje,
  fokus se vrací na tlačítko Pauza.
- **Popisy:** bludiště souřadnice/stav/cesty + live pozice Sama,
  mozaika řádek/sloupec/cíl/vyplněno + popis vzoru, pexeso názvy
  CZ/SK a stav nalezeno (nalezené disabled), nálepky scéna
  `role=group`, počítání a rytmus `role=img/status`, puzzle
  a rozdíl pozice v názvu.
- **Canvas klávesnicí:** omalovánky i kreslení mají fokusovatelné
  plátno, instrukce CZ/SK, šipky + viditelný kurzor, mezerník/Enter
  akci a live oznámení pozice/barvy. Kreslení perem úsečkami mezi
  políčky, omalovánky bodově — plné tažení prstem klávesnice
  nenahradí (poctivě napsané rodičům v přístupnosti).
- **Kontrast, stavy, sémantika:** čipy věku, xylofon, age small
  i feedback ≥4,5:1 (spočítané poměry v CSS), `aria-pressed`
  všude u vybraného stavu, h2 názvy, sekce `aria-labelledby`,
  footer, hierarchie variací, 320 px pexeso i rodiče bez přetečení,
  velké cíle párovacího vstupu a odkazu na Sama (vč. upozornění
  na nové okno), `focus-visible` pro a/input/[tabindex], big-text
  dotáhnutý i na help lištu a drobné texty, PIN fyzickou
  klávesnicí (0–9/Backspace/Escape) s live počtem číslic,
  bubliny po ťuknutí stojí a animace běží transformem.
- **Výkon:** Domů prvních 6 karet eager, zbytek lazy, hero
  `fetchpriority=high`, obrázky položek `decoding=async`, variace
  a galerie lazy; service worker precache s omezenou souběžností
  (5) a oddělenou asset cache verzovanou otiskem obrázků
  (aktualizace textu nepřestahuje obrázky, offline zachované);
  observer položek zpracuje jen změněné uzly; rodiče se vykreslují
  až při otevření; Domů fragment + delegace; duplicitní assety
  `hra-pismena`, `hra-schoval` a `pol-1f407` (alias `pol-1f430`)
  build do dist/APK/precache nedává (zdroje zůstávají, odkaz na ně
  build odmítne); APK bez catalog/manifestu/PWA ikon; kreslení
  dokresluje jen segmenty s cache obdélníku, omalovánky undo max 6,
  bludiště překresluje jen starou/novou pozici. Žádné ztrátové
  zmenšení obrázků ani náhledy karet.

## 0.16.1 (lokální): oblíbené, nedávné a nástroje rodičů

Noční rozšíření podle Jiřího 16. 12. 2026 22:55. Nic pushnuté
ani nasazené.

- **Oblíbené hry:** hvězdička ve výběru témat (aria-pressed),
  sekce „Moje oblíbené“ nahoře na Domů. Jen v zařízení.
- **Nedávno hrané:** poslední 4 spuštěné hry na Domů (bez
  duplicit s oblíbenými); vypnuté hry rodičem se schovají.
- **Rodiče:** hledání her (bez diakritiky) v přepínačích,
  přehled pokroku ke stažení jako text (bez PINu a ID),
  stav připojení a changelog v „O aplikaci“.
- Texty CZ/SK v dodatkových modulech `i18n/cs-dodatek.js`
  a `sk-dodatek.js` (limit modulu 24 KiB).

## 0.16.2 (lokální): noční bezpečnostní a obsahový audit

Další noční kola podle Jiřího 16. 12. 2026 22:55. Nic pushnuté,
nasazené ani vydané; balík 150 her nesloučený, server nestavěný.

- **Bezpečnost:** výtvory z úložiště se sanitizují stejně jako
  import (poškozený záznam = žádné XSS v galerii), klávesnice PINu
  se během ověřování zamkne (žádné souběžné pokusy), reset PINu
  maže i oblíbené/nedávné/čas hraní/Control/párování/ID, service
  worker necachuje chybovou navigaci, APK pouští ven jen https
  odkazy a má explicitní WebView pojistky. Záloha fuzz (cizí pole,
  PIN/token, `__proto__`, SVG výtvor, novější verze) odmítnutá.
- **Přepínače:** všechna témata hry vypnutá = „Překvap mě“ zakázané
  a klidná hláška; vypnutá věková kategorie nejde vybrat a Domů
  přepne na povolenou; vypnutí věku v jiné záložce ukončí hru.
- **Obsah:** DOM průchod 360 variací CZ+SK, opakované průchody
  voleb (24×) našly jen nejednoznačné popisky Velký a malý při
  třech velikostech — prostřední je teď „střední/stredný“. i18n
  parita 427/427, v SK žádné české zbytky (ř/ě/ů), štítky věku
  sedí s katalogem, obrázky voleb existují.
- **Vizuál:** screenshoty všech 36 her 412 px + vzorek 320/820
  (`scripts/screenshoty-vsech-her.js`), kontaktní listy prohlédnuté;
  opravený malý náhled vzoru mozaiky a paleta u kraje na 320 px.
- **Funkce rodičů:** oblíbené a nedávné hry v záloze (starší záloha
  bez nich je nechá beze změny), dnešní čas hraní jen pro rodiče
  (dítěti se nic neukazuje, bez limitů) a tisk všech 10 omalovánek
  za PINem v prohlížeči.

## 0.16.3 (lokální): rodičovský průvodce a audit kandidáta alfy

Další noční kolo přípravy kandidáta alfy bez bran. Nic pushnuté,
nasazené ani vydané; balík 150 her nesloučený, server nestavěný.

- **Průvodce pro rodiče** jen za PINem (CZ+SK, modulárně
  `i18n/cs-pruvodce.js` + `sk-pruvodce.js`, render
  `core/rodice-pruvodce.js`, styly `styles/rodice-pruvodce.css`):
  9 sbalitelných sekcí — jak hrát, věk, přístupnost a zvuk, PIN,
  oblíbené/nedávné/hledání, čas hraní, tisk omalovánek, záloha
  a soukromí/bezpečí/offline. Texty popisují jen skutečné chování
  (žádná data ven, lokálně, bez reklam/chatu/AI/mikrofonu)
  a jsou označené jako návrh k odborné a právní revizi.
- **Nová auditní sada** `npm run test:audit`
  (`tests/audit-0-16-3.js`, 63 kontrol): průvodce před/po PINu
  CZ+SK, výkonnostní rozpočet (index/assety/precache/offline/APK
  assety, lazy/eager počty), offline SW simulace (install,
  activate, navigace online/404/offline, cache-first assety,
  cizí origin a POST bez zásahu), migrace dat 0.11/0.13/0.15,
  záloha tam/zpět vč. starých záloh a odmítnutí novější,
  i18n placeholdery a parita (448 klíčů), klávesnicový průchod
  všech 36 her, kontrast ≥ 4,5:1 a dotykové cíle ≥ 48 px z CSS.
- Revizní balíčky, checklist na zařízení a runbook vydání jsou
  v `~/workspace/goals/minihry-se-samem/files/` (jen podklady,
  nic se neprovádí).

## 0.16.4 (lokální): dětské profily pod rodičem a auditní kolo

Další noční kolo. Nic pushnuté, nasazené ani vydané; balík 150
her nesloučený, server nestavěný. Alfa 0.1.0 = vnitřní 0.20.10.

- **Dětské profily** (modulárně `core/profily-data.js`,
  `core/profily-domov.js`, `core/profily-rodice.js`,
  `styles/profily.css`, texty `i18n/cs-profily.js` +
  `sk-profily.js`): rodič za PINem vytvoří/upraví/smaže nejvýš
  6 profilů — jméno/přezdívka jen lokálně (nejvýš 24 znaků,
  vykreslovaná jen jako text), obrázek Sama (4 varianty), barva
  karty (6 barev ze Sama), věková kategorie. Dítě si na Domů
  vybírá velkou kartou bez PINu; žádný dětský login ani heslo.
- **Zvlášť per profil:** pokrok, pokrok variací, poslední
  variace, oblíbené, nedávné, čas hraní a adaptace (záznam kol).
  **Společné rodičovské:** přepínače her, jazyk, nastavení, PIN.
  Přepínače her/věku (rodič i Control náhled) profil neobejde.
- **Migrace bez ztráty:** dosavadní pokrok se při prvním spuštění
  přesune do výchozího profilu „Já“ (vč. oblíbených, času,
  adaptace a starého plochého pokroku variací z 0.8); aktivní
  profil se zrcadlí do původních klíčů úložiště.
- **Záloha/obnova profilů** vč. jmen a času hraní, přísná
  validace; starší záloha bez profilů vytvoří jeden výchozí
  profil. Reset PINu maže i profily, smazání profilu je jen za
  PINem s potvrzením, reset pokroku maže jen aktivní profil.
  Přepnutí profilu uprostřed hry i z jiné záložky hru klidně
  ukončí Domů. Průvodce má novou sekci Dětské profily (10 sekcí).
- **Auditní kolo** (`tests/audit-0-16-4.js`, 70 kontrol):
  simulované průchody všech 360 variací × 3 seedy (1080 startů,
  zadání/nápověda/ukončení, 272/360 zadání se mezi seedy liší),
  klávesnice profilů, kontrast barev karet ≥ 4,5:1, dotykové
  cíle, výkonnostní rozpočet (index ≤ 640 KiB). Screenshoty
  profilů a Domů 320/412/820 + SK (`nahledy-0.16.4/`,
  `scripts/screenshoty-0.16.4.js`) prohlédnuté, bez přetečení.
- Testy: `npm test` 643/643, `npm run test:audit` 70/70,
  etapové testy a `verify:release` viz report verze v cíli
  (`files/verze-0.16.4.md`). Vnitřní APK 0.16.4 (versionCode
  1604) jen lokálně; zařízení NOT_VERIFIED.

## 0.16.5 (lokální): výtvory per profil a rodičovský přehled

Další noční kolo. Nic pushnuté, nasazené ani vydané; balík 150
her nesloučený, server nestavěný. Alfa 0.1.0 = vnitřní 0.20.10.

- **Výtvory zvlášť per dětský profil** (modulárně
  `core/vytvory-data.js` + `core/vytvory-galerie.js`, styly
  `styles/vytvory-prehled.css`): ukládání dál jen se souhlasem
  rodiče za PINem a jen lokálně. Společné výtvory z doby před
  profily se migrují do aktivního/výchozího profilu bez ztráty
  (aktivní profil se dál zrcadlí do původního klíče). Galerie
  za PINem má výběr profilu s počty; jeden výtvor jde stáhnout
  jako obrázek (omalovánka JPG/PNG, ostatní SVG) jen za PINem,
  smazání jednoho i všech výtvorů se týká jen vybraného
  profilu. Smazání profilu maže i jeho výtvory, reset PINu
  maže výtvory všech profilů.
- **Limity proti zaplnění úložiště:** nejvýš 12 výtvorů na
  profil, 24 celkem a 720 000 znaků celkem (stejný celkový
  rozpočet jako dřívější společná galerie). Nejstarší výtvor
  téhož profilu ustoupí novému; výtvory sourozence se nikdy
  nemažou — když je celkové místo plné, nový výtvor se
  neuloží. Zápis se ověřuje zpětným čtením; při kvótě
  úložiště se vrátí původní stav a uložení poctivě selže
  (stejně uložení profilu ve formuláři).
- **Záloha/obnova:** nové pole `creationsByProfile` s přísnou
  validací (profily, unikátní ID, limity, konzistence
  s aktivním profilem, souhlas); starší záloha jen se
  společnými `creations` se obnoví do aktivního profilu,
  záloha bez výtvorů je maže jako dosud. Bez souhlasu záloha
  výtvory vůbec nenese.
- **Rodičovský přehled per profil** (modul
  `core/rodice-prehled.js`) jen za PINem: vyzkoušené
  kategorie (x/36) a témata (x/360), dohrané hry, čas dnes
  a za posledních 7 dní, oblíbené hry a počet výtvorů;
  rozepsané hrané kategorie. Stažení přehledu jako text
  obsahuje všechny kategorie per profil, bez PINu a ID.
  Žádné žebříčky ani srovnávání dětí; dítěti se přehled ani
  čas neukazuje. Čas po dnech (`playDays`, nejvýš 14 dní)
  se migruje ze staršího `playTime`.
- **Audit** (`tests/audit-0-16-5.js`): kvóta/chyby zápisu
  výtvorů i profilu, velká záloha u rozpočtu a odmítnutí nad
  limity, fuzz 120× poškozené profily+výtvory, přístupnost
  galerie (fokus, aria-pressed, cíle ≥ 48 px), výkon rodičů
  se 6 profily a 24 výtvory. Výkonnostní rozpočet indexu
  posunutý na 672 KiB (výtvory per profil + přehled; gzip
  cca 182 KiB, assety dál dominují).
- Testy: `npm test` 674/674, audit 78/78, etapa A1 27/27,
  A2 56/0, A3 57/0/3 NOT TESTED, `verify:release` OK,
  i18n 508/508. Screenshoty galerie a přehledu 320/412/820
  + SK (`nahledy-0.16.5/`) prohlédnuté bez přetečení.
  Vnitřní APK 0.16.5 (versionCode 1605, 8 315 762 B,
  SHA-256 26407037…) apksigner/aapt2 ověřená, žádná
  oprávnění; zařízení NOT_VERIFIED. Report verze v cíli
  (`files/verze-0.16.5.md`).

## 0.16.6 (lokální): tisk výtvoru a smazání všech dat

Další noční kolo. Nic pushnuté, nasazené ani vydané; balík 150
her nesloučený, server nestavěný. Alfa 0.1.0 = vnitřní 0.20.10.

- **Tisk výtvoru z galerie** jen za PINem: tlačítko Tisknout
  u každého výtvoru vytiskne jednu stránku s názvem, tématem,
  datem a jménem profilu (omalovánka jako obrázek, ostatní jako
  SVG ze sanitizovaných dat — XSS text nálepky se escapuje).
  V APK WebView tisk není, rodič může výtvor stáhnout jako
  obrázek; text u omalovánek to říká poctivě.
- **Smazání všech dat** (modul `core/rodice-smazani.js`) jen
  rodič za PINem a po potvrzení s varováním před nevratností
  a radou nejdřív uložit zálohu: smaže všechny klíče
  `samovy-minihry-*` kromě jazyka (PIN, profily, výtvory,
  pokrok, čas, nastavení, přepínače, párování, Control i ID)
  a vrátí aplikaci do stavu jako při prvním spuštění; rodič si
  pak nastaví nový PIN. Hodí se před předáním zařízení.
  Zrušení potvrzení nic nemaže, bez PINu smazání neproběhne.
- Průvodce a changelog CZ+SK aktualizované, i18n 514/514.
- Testy: `npm test` 683/683, audit 82/82 (nová sekce L: bez
  PINu nic, tisk XSS, smazání poškozených dat, nový PIN po
  smazání), etapa A1 27/27, A2 56/0, A3 57/0/3 NOT TESTED,
  `verify:release` OK. Screenshoty galerie se třemi tlačítky
  a smazání dat 320/412/820 + SK (`nahledy-0.16.6/`)
  prohlédnuté. Vnitřní APK 0.16.6 (versionCode 1606,
  8 315 762 B, SHA-256 1539e041…) apksigner/aapt2 ověřená,
  žádná oprávnění; zařízení NOT_VERIFIED. Report verze
  v cíli (`files/verze-0.16.6.md`).

## 0.16.7 (lokální): zámek přepnutí profilu

Další noční kolo. Nic pushnuté, nasazené ani vydané; balík 150
her nesloučený, server nestavěný. Alfa 0.1.0 = vnitřní 0.20.10.

- **Zámek přepnutí profilu** (nastavení `profileLock`, výchozí
  vypnutý): rodič ho zapne v části Dětské profily a přepnutí
  na jiný dětský profil na Domů pak chce rodičovský PIN, aby
  si sourozenci nepřepínali profily. Jiný profil má na kartě
  zámek 🔒. Správný PIN jen přepne profil a vrátí Domů —
  rodičovskou relaci neotevírá. Špatné PINy mají stejnou pauzu
  jako u rodičů, Zpět přepnutí zruší. Bez PINu v zařízení
  zámek neblokuje (není co ověřit).
- Záloha zámek nese v nastavení; starší záloha bez něj projde
  se zámkem vypnutým. Průvodce a changelog CZ+SK, i18n 517/517.
- Testy: `npm test` 693/693, audit 85/85 (nová sekce M: pauza
  po 3 špatných PINech, přepnutí neotevře relaci, zámek bez
  PINu neblokuje), etapa A1 27/27, A2 56/0, A3 57/0/3 NOT
  TESTED, `verify:release` OK. Screenshoty Domů se zámkem
  a přepínače v rodičích 320/412/820 + SK (`nahledy-0.16.7/`)
  prohlédnuté. Vnitřní APK 0.16.7 (versionCode 1607,
  8 315 762 B, SHA-256 1efbb9df…) apksigner/aapt2 ověřená,
  žádná oprávnění; zařízení NOT_VERIFIED. Report verze
  v cíli (`files/verze-0.16.7.md`).

## 0.16.8 (lokální): minifikace buildu a další přístupnost

- Build bezpečně minifikuje CSS/JS (komentáře, prázdné řádky,
  okrajové mezery; řádky kódu se nespojují, HTML se nemění):
  `dist/index.html` 687 426 B (0.16.7) → 587 875 B, rozpočet
  testů zpřísněn na 600 KiB. Zdroj v `src/` zůstává čitelný.
- `assets/pol-stin-2b2d.webp` se neodstraňuje: je to silueta
  oválu ⬭ ve hře Čí je to stín? (název se odvozuje z emoji,
  test to hlídá).
- Přístupnost: skip link „Přeskočit na obsah“, forced-colors
  (Windows režim vysokého kontrastu), větší mezery cílů,
  názvy pro hlasové ovládání začínají viditelným textem,
  tlačítko přečtení má viditelný popisek „Přečíst“.
- Testy 701/701, audit 92/92, etapa A1 27/27, A2 56 PASS,
  A3 57 PASS, verify OK, vnitřní APK 0.16.8.

## 0.16.9 (lokální): čtyři kategorie po 12 variacích

- Bludiště (Jarní cesta, K moři), Klidné bubliny (Zelenina,
  Počasí), Hodiny (Čtvrt hodiny, Tři čtvrtě) a Zopakuj rytmus
  (Dřívka a tamburína, Maracas a djembe) mají 12 témat; celkem
  36 kategorií / 368 variací CZ+SK, stabilní ID, nová témata
  pod „Další témata“ se štítkem Nové. Obrázky ve stylu Sama
  už existovaly, nové assety nebyly potřeba (u maracas/djembe
  opraveny horní slivery cizího motivu).
- Rodičovský přehled počítá témata dynamicky (368), průvodce
  CZ+SK aktualizován.
- Testy 707/707, audit 101/101, etapa A1 27/27, A2 56 PASS,
  A3 57 PASS, verify OK, vnitřní APK 0.16.9.

## 0.16.10 (lokální): profil do souboru, přístupnost per profil

- Rodič za PINem uloží jeden dětský profil do souboru
  (Uložit profil) a tlačítkem Načíst profil ze souboru ho
  přidá jako nový profil s novým ID — třeba na jiném zařízení.
  Soubor obsahuje jen ten profil (pokrok, oblíbené, čas,
  přístupnost, výtvory při zapnutém ukládání), nikdy PIN,
  ostatní profily ani ID zařízení/rodiny. Poškozený, cizí
  nebo novější soubor se odmítne bez změny dat; přidání
  chce potvrzení a při 6 profilech se odmítne.
- Nastavení přístupnosti (klidný režim, velký text, méně
  pohybu, méně objektů) má každý profil vlastní a přepíná
  se s profilem; v úpravě profilu jde zkopírovat současné
  nastavení. Starší data i zálohy bez přístupnosti per profil
  zdědí současné nastavení, chování se nemění.
- Testy 716/716, audit 108/108, etapa a verify viz report
  verze; vnitřní APK 0.16.10. Nic nepushnuté, nenasazené.

## 0.16.11 (lokální): další čtyři kategorie po 12 variacích

- Vzory a řady (Zelenina, Sport), Počítej obrázky (Jídlo,
  Domov), Spoj tečky (Raketa, Jablko) a Barevná mozaika
  (Loďka, Raketa) mají 12 témat; celkem 36 kategorií /
  376 variací CZ+SK, stabilní ID, nová témata pod „Další
  témata“ se štítkem Nové. Obrázky ve stylu Sama už
  existovaly, nové assety nebyly potřeba.
- Vizuální QA: uříznutý chléb v Počítej nahrazený
  croissantem, rozestupy teček rakety zvětšené, plachta
  mozaikové loďky modrá místo světle modré.
- Testy 723/723, audit 112/112, etapa A1 27/27, A2 56 PASS,
  A3 57 PASS, verify OK, vnitřní APK 0.16.11. Nic
  nepushnuté, nenasazené.

## 0.16.12 (lokální): další čtyři kategorie po 12 variacích

- Ťukni a najdi (Zelenina, Sport), Pexeso (Sport, Tvary),
  Třídění do košíků (Zima a léto, Škola a hřiště) a Čí je
  to stín? (Zelenina, Sport) mají 12 témat; celkem
  36 kategorií / 384 variací CZ+SK, stabilní ID, nová
  témata pod „Další témata“ se štítkem Nové.
- Siluety nových položek stínu vygenerované z obrázků
  ve stylu Sama (12 nových souborů pol-stin-*); sliver
  na obrázku kukuřice vyčištěný.
- Testy 728/728, audit 115/115, etapa A1 27/27, A2 56 PASS,
  A3 57 PASS, verify OK, vnitřní APK 0.16.12. Nic
  nepushnuté, nenasazené.

## 0.16.13–0.16.28 (lokální): všech 36 kategorií po 12 tématech

- 0.16.13: Co k sobě patří?, Kdo sem nepatří?, Kdepak se schoval?
  a Najdi rozdíl po 12 (392 variací). Testy 733/733, audit 118/118.
- 0.16.14: minifikace spojuje řádky, index 612 581 → 600 274 B.
  Testy 735/735, audit 120/120.
- 0.16.15: Velký a malý a Najdi opak po 12 (396). Testy 738/738,
  audit 122/122.
- 0.16.16: Tvarový kouzelník a Co právě dělá? po 12 (400).
  Testy 741/741, audit 124/124.
- 0.16.17: build odstraňuje odsazení HTML; Vytvoř si obrázek
  a Skládání obrázku po 12 (404). Testy 744/744, audit 126/126.
- 0.16.18: Samův xylofon a Poznej nástroj po 12 (408).
  Testy 747/747, audit 128/128.
- 0.16.19: Co slyšíš? a Nakresli si svět po 12 (412).
  Testy 750/750, audit 130/130.
- 0.16.20: CSS minifikace mezer; První písmena a Skládání slov
  po 12 (416). Testy 753/753, audit 132/132.
- 0.16.21: JS minifikace mezer za `, ; :` mimo řetězce a regex,
  index 604 128 → 601 713 B. Testy 755/755, audit 134/134.
- 0.16.22: Tajné šifry a Samův obchůdek po 12 (420).
  Testy 762/762, audit 136/136.
- 0.16.23: Co se stalo? a Omalovánky po 12 (424), nové SVG
  předlohy Sněhulák a Jablko. Testy 765/765, audit 138/138.
- 0.16.24: JS minifikace mezer před závorkami, index
  603 787 → 603 378 B. Testy 767/767, audit 140/140.
- 0.16.25: JS minifikace mezer kolem operátorů, index
  603 378 → 600 370 B. Testy 769/769, audit 142/142.
- 0.16.26: Počasí a roční období a Naše zvířátka po 12 (428).
  Testy 772/772, audit 144/144.
- 0.16.27: Můj den po 12 (430). Testy 774/774, audit 146/146.
- 0.16.28: Kam to patří? po 12 (432) — všech 36 kategorií má
  12 témat; JS minifikace mezer kolem `+ - * / %`, rozpočet
  indexu 600 KiB, index 610 062 B. Testy 776/776, audit 148/148,
  etapa A1 27/27, A2 56 PASS / 0 FAIL, A3 57 PASS / 0 FAIL,
  verify OK, vnitřní APK 0.16.28. Nic nepushnuté, nenasazené.

## 0.16.29 (lokální): finální noční ověření, oprava obrázků a README

- Nezávislé ověření 0.16.28 našlo horní slivery cizího motivu
  na 14 obrázcích položek (sendvič, růže, špagety, med, čaj,
  rybářský prut, prase, krabice, kladivo, ruka, pohovka,
  sazenička, rýže, hrnec) a 2 siluetách — vyčištěné, hlídá
  regresní test otisků souborů.
- README opravené: úvod uváděl zastaralých 400 variací, nadpisy
  sekcí 0.16.10–0.16.12 byly přepsané na 0.16.28 a sekce
  0.16.13–0.16.28 chyběly.
- Katalog dál 36 kategorií / 432 variací CZ+SK, i18n parita
  529/529, žádná síť/mikrofon/analytika, APK bez oprávnění.
  Nic nepushnuté, nenasazené, nevydané.

## 0.16.30 (lokální): opravy ze screenshotů Jiřího 17. 12. 2026

- Zvukové hry (Co slyšíš?, Poznej nástroj): po správné odpovědi se obrázková nápověda skrývá, text je jen jednou ve zpětné vazbě; obrázek položky v nápovědě i zpětné vazbě je větší (2em), ne malá emoji.
- Obrazovka Hotovo: hvězdy malé (44 px) v řadě vedle sebe (dřív dědily 170px z obrázku Sama a byly obří pod sebou), Sam v kulatém ořezu bez čtvercového pozadí, tlačítka Hrát znovu/Domů viditelná bez scrollu.
- Vytvoř si obrázek: nálepky výrazně menší (44 px), umístění uvnitř scény bez ořezu na okraji, limit 16, vybraná nálepka s malým obrysem.
- Pro rodiče: rozcestník témat, každé téma/nastavení na vlastní stránce (jedno téma na stránku), průvodce má vlastní rozcestník témat; CZ+SK, PIN pravidla beze změny.

## 0.17.0 (lokální): balík 150 her sloučený

Etapa 0.17 podle schváleného plánu k alfě; Jiří 17. 12. 2026
09:04 Europe/Prague zvolil „Pokračuj 0.17 — balík 150 her“.
Balík (`samovy-minihry-150/`, 15 motorů × 10 témat) je sloučený
do hlavní aplikace bez duplicitních kategorií:

- 12 motorů balíku (vyber správně, počítej, pexeso, třídění,
  vzor, řada, nepatří, písmenka, porovnávání, stín, bludiště,
  kreslení) je novými tématy pod existujícími kategoriemi
  (variace `BALIK-*`, Vzory a řady mají obě sady), 3 motory
  jsou nové kategorie: **Počítání do deseti**,
  **Zapamatuj si pořadí** a **Pravda, nebo ne?** (6–9 let).
- Celkem **39 kategorií a 582 pojmenovaných variací CZ+SK**
  (bylo 36/432, přibylo přesně 150 variací).
- Vadné generátory balíku opravené: třídění do dvou témat,
  nepatří z jiného tématu, řada ABCABC, bludiště vždy
  řešitelné (BFS), stín jako silueta obrázku položky.
- Obrázky položek ve stylu Sama: 85 emoji balíku už obrázek
  mělo, 8 chybějících dogenerováno (taxi, korál, kometa,
  budík, dalekohled, družice, astronaut, planeta) a 3 nové
  karty her se Samem.
- Profily, pokrok po variacích, přepínače her i témat
  (Control rámec) a PIN pravidla platí i pro balík; vypnutá
  hra ani téma nejdou spustit žádnou cestou. Žebříček je jen
  klidný rodičovský přehled per profil za PINem bez
  srovnávání, sdílení pokroku jen za PINem a bez jména dítěte.
- Rozpočet velikosti indexu zvýšený na 640 KiB kvůli obsahu
  balíku. Nic pushnuté ani nasazené; alfa 0.1.0 = 0.20.10 platí.

## 0.18.0 (lokální): server a Synthesis Control připravené

- Nová modulární serverová část `server/` (Node bez závislostí):
  registrace projektu pro Synthesis Control
  (`server/control-registration.json`, stav prepared, 44 přepínačů),
  přepínače her/variací/věků vynucené na serveru (vypnutá hra
  nejde spustit ani přímým požadavkem), párování přes rodinné ID
  jednorázovým kódem, synchronizace jen se souhlasem rodiče
  (pokrok, jazyk, výchozí věk, zapnuté hry; nikdy PIN, session,
  hesla ani tokeny), anonymní souhrnné statistiky, export a výmaz
  po odvolání souhlasu. Výchozí stav neaktivní: bez aktivace
  veřejné API kromě healthz vrací 404.
- Klient v rodičovské části za PINem CZ+SK: adresa serveru
  (výchozí prázdná, nic se neposílá), připojení, synchronizace,
  export a smazání dat ze serveru, párování přes server.
- Testy: `npm run test:server`, `npm run test:klient-sync`.
  Nasazovací balíček a runbook: `server/RUNBOOK.md`.
- Nic pushnuté, nenasazené ani aktivované; produkční Control
  se neměnil. Alfa 0.1.0 = 0.20.10 platí.

## 0.19.0 (lokální): kandidát na alfu 0.1.0

- Finální leštění kandidáta: aktuální informace na všech
  stránkách CZ+SK (verze 0.19.0, 39 kategorií a 582 témat,
  server/Control připravené a neaktivované, 12 omalovánek
  k tisku), pravdivé upozornění v průvodci, že obsah zatím
  není odborně ani právně ověřený a revize proběhne, pokud
  se najde pomoc (revize alfu neblokují, Jiří 17. 12. 2026).
- Changelog v rodičovské části aktualizovaný na 0.19.0 CZ+SK.
- Vizuální QA všech kategorií mobil 412 + tablet 820,
  přístupnost a výkon, celé testy + audit + server testy.
- Checklist testu na zařízení pro Jiřího a vydávací balíček
  s runbookem pro 0.20.10 (web/PWA/APK); adresa, podpisový
  klíč a krátký název zůstávají rozhodnutími Jiřího.
- Nic pushnuté, nenasazené, neaktivované ani nevydané.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.1 (lokální): týdenní tabulka soupeření

- Bezpečná verze veřejné tabulky podle Jiřího 17. 12. 2026
  12:40–12:41: bez svolení rodiče se dítě objeví pod
  automaticky vygenerovanou náhodnou přezdívkou. Změna oproti
  původnímu návrhu opt-in se souhlasem rodiče je vědomá a
  zaznamenaná; ochrana: ukládá se jen přezdívka, věková
  kategorie a body za dohrané hry (ne za rychlost), žádné
  jméno, fotka ani osobní údaje.
- Rodič za PINem může přezdívku změnit, tabulku vypnout a
  data ze serveru smazat. Dítě vidí svoje pořadí a okolí,
  ne seznam posledních. Body 10 za dohrání, stropy proti
  podvádění (20 dohrání denně, 1000 bodů týdně, 20 s mezi
  připsáními).
- Server: přepínač `leaderboard` v Control registraci
  (45 přepínačů, výchozí vypnutý), server výchozí neaktivní,
  bez adresy serveru se nic neposílá a body se počítají
  lokálně. CZ+SK.
- Nic pushnuté, nenasazené, neaktivované ani nevydané.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.2 (lokální): oprava CI #21

- Příčina pádu A3-L12: zadání „Ťukni na žabku.“ (stejně
  „sovu“) má v češtině i slovenštině shodnou šablonu i tvar,
  takže po restartu hry v SK mohlo zůstat doslova stejné a
  test mylně vyžadoval odlišný text. Regresní případ je nyní
  deterministický (konstantní náhoda, žabka před i po) a
  jednotný slovenský jazyk dokazuje titul, ukončení a
  popisky odpovědí.
- Současně opravena skutečná lokalizační vada tabulky
  z 0.19.1: náhodná přezdívka se generovala jen česky a
  při `?lang=sk` vznikla ještě před použitím jazyka z adresy,
  takže SK Domů mohlo ukázat české tvary (A3-L07). Přezdívky
  mají české i slovenské sady na klientu i serveru, jazyk
  z adresy platí od prvního vykreslení a server přijímá
  volitelné `lang: "cs"|"sk"` při joinu bez přezdívky.
- Nic nenasazené, neaktivované ani nevydané.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.3 (lokální): klient Synthesis ID

- Přihlášení rodiče e-mail+heslo přes `/api/v1/id/*`
  (`clientApp: samovy-minihry`), odhlášení, stav účtu, seznam
  session, odhlásit všude a změna hesla, vše jen za rodičovským
  PINem CZ+SK. Registrace v Minihrách nevzniká; bez přihlášení
  hry fungují dál jen lokálně.
- Session: Bearer token jen v localStorage aplikace (v APK
  soukromé úložiště WebView, `allowBackup=false`), nikdy
  v záloze ani synchronizovaném dokumentu. PIN, hesla ani
  tokeny se nikdy nesynchronizují.
- Sdílené profily jen z `shared/profiles_core` a společné
  nastavení z `shared/family_settings`; adresa a krizová karta
  v Minihrách nikdy nejsou a klient je nežádá. Mapování
  lokálních profilů na sdílené potvrzuje rodič (sloučit /
  převzít / ponechat lokálně), nikdy automaticky podle jména.
- Souhlasy per projekt za PINem: `shared_profiles`,
  `sync:samovy-minihry`, `cross_app_unlock`; chybějící souhlas
  i vypnutý přepínač znamenají klidný lokální režim, odvolání
  maže na serveru jen data daného rozsahu.
- Sync `progress`/`badges`/`app_settings` ve scope
  `samovy-minihry` podle allowlistu fáze 4, verzování a 409
  s monotónním sloučením, offline fronta bez duplikace.
  Čtení odemčení `GET /api/v1/id/unlocks`: jen klíče her
  profilu, trvalé, bez tlaku.
- Nic pushnuté, nenasazené, neaktivované ani nevydané.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.5 (lokální): přihlášení a rozcestník rodičů

- Opravený rozbitý formulář přihlášení Synthesis ID ze
  screenshotu Jiřího z mobilu: popisek nad polem, pole na plnou
  šířku, tlačítko pod formulářem (i změna hesla za PINem).
- Adresa serveru Synthesis ID předvyplněná výchozí
  `https://zachranar.tatovacesta.cz`, editovatelná; samotná
  adresa nic neposílá, požadavky jdou až po přihlášení.
- Přihlášení Synthesis ID je viditelné přímo na Domů
  (zvýrazněná karta se stavem účtu) a **bez rodičovského
  PINu** (Jiří 17. 12. 2026 22:22). Souhlasy, sdílené
  profily, změna hesla, session a odhlásit všude dál jen
  za PINem v rodičovské části.
- Rozcestník Pro rodiče seskupený do kategorií (Jiří
  17. 12. 2026 22:21): Dítě a hry, Nastavení, Účet a
  propojení, Zabezpečení a data, Aplikace; Synthesis ID
  zvýrazněné nahoře se stavem přihlášení. Každé téma dál
  vlastní stránka, CZ+SK.
- Nic pushnuté ani nenasazené bez schválení Jiřího.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.6 (lokální): PIN brány a opravy GPT auditu

- Pravidlo Jiřího 17. 12. 2026 22:52 pro všechny projekty:
  za PINem musí být jen věci, které je potřeba chránit.
  Sekce pro rodiče mají vypadat stejně napříč projekty se
  Samem (22:53); Bezpečně se Samem je vzor, Minihry jsou
  zjednodušená podoba se stejnými kategoriemi.
- Bez PINu: průvodce, jazyk, výchozí věk, zvuk a
  předčítání, přístupnost, omalovánky k tisku, O aplikaci
  a přihlášení Synthesis ID na Domů.
- Za PINem dál: dětské profily, zapínání her, obtížnost,
  pokrok a čas hraní, výtvory, týdenní tabulka, souhlasy
  a sdílené profily Synthesis ID, synchronizace, Control
  a párování, PIN, záloha a obnova, smazání dat a
  aktualizace aplikace. Citlivá data se bez PINu ani
  nevykreslí; chráněná témata mají v rozcestníku zámek.
- GPT audit C-20261217-19 ověřený v kódu a opravený:
  POST /v1/leaderboard už nemění existující záznam bez
  tokenu vlastníka (409), strop počtu záznamů tabulky a
  úklid neaktivních, X-Forwarded-For jen při explicitním
  MINIHY_TRUST_PROXY=1 za důvěryhodnou proxy, CI spouští
  i serverové, klient-sync a updater testy, README aktuální.
- Nic pushnuté ani nenasazené bez schválení Jiřího.
  Alfa 0.1.0 = vnitřní 0.20.10 platí.

## 0.19.7 (lokální): jednotná rodičovská sekce

- Rodičovská sekce srovnaná podle návrhu jednotné rodičovské
  sekce (17. 12. 2026) nad lokální 0.19.6: pět kategorií ve
  stejném pořadí jako v Matematice se Samem (Dítě a hry,
  Nastavení, Účet a propojení, Zabezpečení a data, Aplikace),
  pořadí položek určuje kategorie, zpět vždy „← Zpět“ CZ+SK.
- Bez PINu: jazyk, zvuk a předčítání, přístupnost, průvodce,
  omalovánky k tisku, aktualizace aplikace vč. stažení
  a instalace (Jiří 18. 12. 2026 06:18; ověření SHA-256
  a systémová instalace Androidu dál platí) a O aplikaci.
  Výchozí věk je omezení obsahu, proto nově za PINem.
- Účet se všude jmenuje **Účet rodiče (Synthesis ID)**
  (SK Účet rodiča) a v rozcestníku je jen jednou, v kategorii
  Účet a propojení se stavem přihlášení; zvýrazněné dvojí
  Synthesis ID nahoře je odstraněné. Přihlášení na Domů dál
  bez PINu, souhlasy/profily/heslo/zařízení za PINem.
- Adresa serveru je pevná a rodiči se neukazuje: pole adresy
  u přihlášení i v Synchronizaci jsou pryč, dříve uložená jiná
  adresa se ignoruje. Synchronizace a týdenní tabulka se dál
  samy na síť nerozjedou — aktivují se až vědomým připojením
  rodiče za PINem se souhlasem; server dál neaktivovaný.
- Texty CZ+SK aktuální vč. changelogu. Nic pushnuté,
  nemergnuté ani nenasazené bez schválení Jiřího (push
  0.19.6 i 0.19.7 čeká). Alfa 0.1.0 = 0.20.10 platí.

## 0.19.8 (lokální): Účet rodiče podle kontraktu

- Účet rodiče (Synthesis ID) srovnaný podle společného
  kontraktu 18. 12. 2026 nad lokální 0.19.7: zapomenuté
  heslo a ověření e-mailu znovu bez PINu, obnova PINu přes
  účet čerstvým heslem (bez účtu jen smazání dat zařízení
  s dvojím potvrzením), export účtu bez údajů Bezpečně se
  Samem, smazání celého účtu, odhlásit všude, e-mail se bez
  PINu neukazuje, věta o registraci se řídí přepínačem.
  Texty CZ+SK vč. changelogu.
- APK 0.19.8 (versionCode 1908) a updater metadata jsou na
  soubory.tatovacesta.cz ve vlně SYN-VLNA-2026-12-02
  (ověřeno 22. 12. 2026); na Gitu je dál 0.19.5 na mainu
  (56d6e788) a 0.19.8 na auditní větvi
  audit/gpt-20261221-minihry-0.19.8 (a625124), merge do
  mainu čeká na schválení Jiřího. Alfa 0.1.0 = 0.20.10 platí.
