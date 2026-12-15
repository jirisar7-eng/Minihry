# Samovy minihry — prototyp 0.3.1

Samostatná dětská aplikace propojená s **Bezpečně se Samem**. Název i výběr her schválil Jiří 15. 12. 2026 („Další hry teď“, „Každá kategorie bude mít desítky variací.“). Tohle je hratelný prototyp verze 0.3.1 — nic z něj zatím neběží v produkci.

Repo projektu: https://github.com/jirisar7-eng/Minihry.git

## Struktura složky (připravená k nahrání do repa celá)

```
samovy-minihry/
├── index.html      ← celá aplikace v jednom souboru (HTML + CSS + JS, obrázky vložené uvnitř)
├── assets/         ← zdrojové kopie obrázků Sama, karet her a omalovánek (aplikace je nepotřebuje)
├── nahledy/        ← screenshoty prototypu (můžou zůstat i mimo repo)
├── tests/          ← automatizované průchody (jsdom), spouští se přes npm test
├── package.json    ← jen pro testy (jsdom jako devDependency)
└── README.md
```

## Jak prototyp otevřít

Stačí otevřít samotný `index.html` v prohlížeči — na počítači, mobilu i tabletu. Obrázky jsou vložené přímo v souboru, takže žádná instalace, žádný server a funguje offline.

Na telefonu: stáhni si `index.html` z GitHubu a otevři ho v prohlížeči. Po zapnutí GitHub Pages půjde prototyp otevřít i přímo z GitHubu.

Pro náhled konkrétní hry jde použít adresu s parametrem, např. `index.html?hra=bludiste`, `index.html?hra=vzory&variace=CISLA&vek=6-9` (věk: `2-4`, `4-6`, `6-9`), `index.html?lang=sk` (slovenština) nebo `index.html?rodice=1` (rovnou PIN).

## Kategorie, variace a konkrétní zadání

Každá hra je **kategorie** a pod ní jsou **variace** (témata/sady/úrovně). Po ťuknutí na hru si dítě vybere téma velkými kartami, nebo „Překvap mě“ (náhodná variace). Variace mají stabilní katalogová ID pro budoucí Synthesis Control a vazbu na pokrok:

- kategorie: `SYN-MINIHY-GAME-<HRA>` (např. `SYN-MINIHY-GAME-PEXESO`)
- variace: `SYN-MINIHY-GAME-<HRA>-<VARIACE>` (např. `SYN-MINIHY-GAME-PEXESO-ZVIRATA`)

**Variace ≠ konkrétní zadání.** V prototypu je 57 pojmenovaných variací (4–6 na hru, CZ+SK). Z každé variace generátor/výběr skládá mnoho konkrétních zadání, takže dítě nehraje pořád totéž — desítky zadání na kategorii vznikají kombinací témat a generování, ne ručním kurátorováním desítek sad:

| Kategorie (věk) | Variace | Jak vznikají desítky konkrétních zadání |
| --- | --- | --- |
| Ťukni a najdi (2–6) | 6: Zvířata, Barvy, Tvary, Ovoce, Doprava, Příroda | každé téma má vlastní sadu položek; zadání i rušivé obrázky se losují, 5 kol na hru |
| Pexeso (3–9) | 6: Zvířata, Ovoce a jídlo, Doprava, Příroda, Hračky, Domov | z tématu se losují páry (3/6/8 podle věku) a pokaždé jinak zamíchají |
| Třídění do košíků (3–7) | 5: Zvířata/Doprava, Ovoce/Zelenina, Příroda/Domov, Oblečení/Hračky, Létá/Jezdí | každá dvojice košíků má vlastní sady; pořadí obrázků se losuje |
| Skládání obrázku (2–9) | 6 obrázků Sama (na cestě, spí, zpívá, s bubnem, kamínky, snídaně) | 3 obtížnosti mřížky (2×2 / 3×3 / 4×3) × náhodné zamíchání dílků |
| Počítej obrázky (4–8) | 6: Ovoce, Zvířata, Příroda, Hračky, Doprava, Tvary | počet i obrázek se losují v rozsahu podle věku |
| První písmena (5–9) | 6: Zvířata, Jídlo, Doprava, Příroda, Domov, Hračky | každé téma má vlastní slova CZ i SK; losuje se slovo i rušivá písmena |
| Omalovánky (2–9) | 6 předloh (Sam s míčem, Sam u boudy, Sam na procházce, Sam zblízka, Kočička, Motýl) | volné vybarvování — každé vybarvení je jiné; paleta a štětec podle věku |
| Bludiště (4–9) | 4: Zahrada, Les, Louka, Cesta domů | bludiště se generuje algoritmicky (vždy řešitelné), velikost podle věku |
| Najdi rozdíl (4–9) | 6 scén: Zahrada, Les, Rybník, Obloha, Farma, Domov | rozdíly (1–3 podle věku) se losují z prvků scény, 4 kola |
| Vzory a řady (5–9) | 6: Barvy, Tvary, Ovoce, Zvířata, Čísla, Velikosti | šablony vzorů (AB, AAB, ABB, ABC, AABB) × losované prvky; číselné řady generované |

## Co prototyp umí

- **Domů** v grafickém stylu Bezpečně se Samem (paleta a karty podle `DESIGN.md` záchranáře): pozdrav Sama, volba věku 2–4 / 4–6 / 6–9 (Sam se mění podle věku), mřížka deseti kategorií s ilustracemi a věkovým rozsahem — hry vhodné pro zvolený věk jsou první, ostatní zůstávají viditelné (žádné zamykání). Patička Bez reklam · Funguje offline · Bezpečně se Samem.
- **Deset plně hratelných her** (viz tabulka výše). Nové v 0.3:
  - **Omalovánky** — výběr ze 6 předloh, paleta barev (pro nejmenší méně barev), vybarvování ťuknutím do plochy (flood-fill), malování prstem silným štětcem, guma, zpět, jiný obrázek, Hotovo. Žádné správně/špatně, jen pochvala.
  - **Bludiště** — doveď Sama domů ťukáním na sousední políčko nebo šipkami, stopa cesty, žádný čas ani trest za slepou uličku. Pro 2–4 velmi jednoduchá cesta, 4–6 menší, 6–9 větší bludiště.
  - **Najdi rozdíl** — dva obrázky pod sebou (na širší obrazovce vedle sebe), 1–3 rozdíly podle věku, 4 kola, průběh tečkami.
  - **Vzory a řady** — co bude dál, volba ze 3 možností (pro 2–4 ze 2), od jednoduchého střídání po číselné řady pro 6–9.
- Každá hra má viditelné **✕ Ukončit**, zadání jednou větou, průběh tečkami (kde to dává smysl), klidnou zpětnou vazbu (pochvala / „Zkus to znovu“, žádný trest) a závěrečnou obrazovku **Hotovo** s volbami Hrát znovu (stejná variace, nové zadání) a Domů.
- Pravidla jako v Samovi: žádné časové limity, blikání, reklamy, chat ani externí odkazy pro děti; velké dotykové plochy (min. 56 px), dětský text min. 17 px, max. 3 odpovědi, jedna věc na obrazovce, respektuje `prefers-reduced-motion`. Uvnitř her jsou emoji jen tam, kde nesou přesnou odpověď (zvířata, počítání, písmena, scény rozdílů).
- Zvolený věk a jazyk se ukládají jen lokálně v prohlížeči (`localStorage`), žádná data se nikam neposílají. Uložené nastavení z 0.2 dál funguje — nové hry jsou výchozí zapnuté.
- **Slovenština kompletně:** celé rozhraní, všech deset her i názvy variací slovensky (Samove minihry, Omaľovánky, Bludisko, Nájdi rozdiel, Vzory a rady…), včetně slovenských slov v Prvních písmenech. Přepíná se v rodičovské části, výchozí je čeština.
- **Rodičovská část za PINem:** při prvním použití si rodič nastaví 4místný PIN (zadává se dvakrát), potom se jím vstupuje. Velká číselná klávesnice, po 3 špatných pokusech krátká pauza. Uvnitř: jazyk CZ/SK, výchozí věk dítěte, zapnutí/vypnutí všech deseti her (vypnutá hra na Domů není, aspoň jedna musí zůstat zapnutá — předzvěst přepínačů ze Synthesis Controlu), přehled pokroku po hrách (datově se ukládá i pokrok po variacích a poslední hraná variace), vynulování pokroku, změna PINu, synchronizace (viz níže) a O aplikaci s odkazem na Bezpečně se Samem (odkaz je jen tady, ne pro děti).
- **Synchronizace — jen lokální příprava:** serverová synchronizace zatím není připojená a data zůstávají v zařízení. V rodičovské části jde vytvořit rodinné ID (`SYN-MINIHY-FAMILY-<uuid>`) a ID zařízení (`SYN-MINIHY-DEVICE-<uuid>`), uložené lokálně, zobrazené zkráceně s kopírováním celého ID. Párování přes kód/QR a později účet Synthesis ID přijdou se serverovou částí po schválení Jiřího — párovací kód se zatím negeneruje a párování nefunguje.
- **PIN a soukromí:** PIN se nikdy neukládá v čitelné podobě — v `localStorage` je jen sůl a SHA-256 hash (`crypto.subtle`, záložně vlastní SHA-256 pro prostředí bez něj). PIN se nikdy nesynchronizuje. Zapomenutý PIN nejde zjistit ani obejít: nabídne se jen reset rodičovské části, který smaže PIN, nastavení her i pokrok (rodinné ID a ID zařízení zůstávají).

## Opravy 0.3.1 (fáze 1b: opravy a důkazy)

Žádné nové hry ani změna designu — jen opravy nálezů N1–N3 z auditu FÁZE 0 (15. 12. 2026, pořadí schválil Jiří):

- **N1 mrtvý kód pryč:** šest her (Ťukni, Pexeso, Třídění, Puzzle, Počítej, Písmena) bylo v souboru definovaných dvakrát; první sada (~306 řádků) byla přepsaná pozdějšími definicemi a nikdy se nevolala. Odstraněná, každá hra je definovaná právě jednou.
- **N2 přepínač vynucený v logice:** vypnutá hra šla spustit adresou `index.html?hra=pexeso`, protože `startGame` nekontroloval rodičovský přepínač. Teď `startGame` vypnutou (i neznámou) hru nespustí žádnou cestou — ani adresou, ani s parametrem variace, ani tlačítkem Hrát znovu — a klidně vrátí dítě na Domů. Platí i pro výběr variace vypnuté hry.
- **N3 testy v repu:** viz níže.

## Testy

Automatizované průchody v `tests/run-tests.js` (jsdom) ovládají hry přes DOM jako dítě — ťukají na karty, variace a odpovědi. Kryjí: katalog (10 her, 57 variací, jedinečná ID), dohrání všech 10 her do Hotovo vč. uložení pokroku, variace a „Překvap mě“, řešitelnost 60 generovaných bludišť, PIN (nastavení, špatný i správný, uložení jen soli a hashe), přepínače her vč. regresních testů N2 (vypnutá hra adresou `?hra=…`), migraci nastavení z 0.2, slovenštinu a synchronizační ID. Celkem **52 kontrol**.

Spuštění jedním příkazem (po prvním `npm install`), v Termuxu na telefonu stejně jako na počítači:

```
npm install && npm test
```

Stav ověření 0.3.1 (15. 12. 2026): `node --check` extrahovaného JS OK; testovací sada **52/52 OK** z čistého spuštění; regresní důkaz — stejná sada proti staré verzi 0.3 padá přesně na 10 kontrolách (6× N1, 2× N2, 2× verze) a zbytek prochází, takže testy opravy skutečně hlídají a chování her se nezměnilo. Screenshot Domů po opravách vizuálně zkontrolovaný, design beze změny.

Neověřené dál: skutečný telefon/tablet Jiřího, slovenština rodilým mluvčím, kopírování ID do schránky na zařízení, jiné prohlížeče, pauza/reset/změna PINu v automatizaci, výkon canvasu omalovánek na zařízení.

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

## Co je záměrně jen zástupné

- **Profily dětí a účty** — zatím nejsou; přijdou se Synthesis ID (společný rodičovský účet). Pokrok se ukládá jen lokálně v zařízení.
- **Synchronizace** — jen lokální rodinné ID a ID zařízení, žádná serverová část ani párování.
- **Bezpečně se Samem** v patičce — jen text, žádný odkaz pro děti; skutečný odkaz je jen v rodičovské části za PINem.
- **Zvuk a předčítání** — zatím žádné; zadání je jen textem.
- **Odměny** — hvězdičky na obrazovce Hotovo jsou jen pochvala, nic se za ně neodemyká.

## Další kroky

1. Jiří prototyp 0.3.1 vyzkouší na mobilu a tabletu (nové hry, variace, synchronizační ID), připomínky ke hrám a grafice.
2. Push do repa https://github.com/jirisar7-eng/Minihry.git (po schválení).
3. Rozhodnout technologii hotové aplikace (jedna platforma web/PWA/APK jako u Sama).
4. Připojení na Synthesis Control (projekt, přepínače her a variací podle katalogových ID) a Synthesis ID (nejdřív párování přes ID/kód/QR, později společný rodičovský účet, profily dětí, synchronizace pokroku jen se souhlasem; PIN se nikdy nesynchronizuje).
5. Zvuk a předčítání zadání, další variace a hry (kvízy, zvuky zvířat…).
