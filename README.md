# Samovy minihry — prototyp

Samostatná dětská aplikace propojená s **Bezpečně se Samem**. Název i výběr šesti her schválil Jiří 15. 12. 2026. Tohle je první hratelný prototyp — nic z něj zatím neběží v produkci.

Repo projektu: https://github.com/jirisar7-eng/Minihry.git

## Struktura složky (připravená k nahrání do repa celá)

```
samovy-minihry/
├── index.html      ← celá aplikace v jednom souboru (HTML + CSS + JS, obrázky vložené uvnitř)
├── assets/         ← zdrojové kopie obrázků Sama a karet her (WebP, převzaté ze Sama; aplikace je nepotřebuje)
├── nahledy/        ← screenshoty prototypu (můžou zůstat i mimo repo)
└── README.md
```

## Jak prototyp otevřít

Stačí otevřít samotný `index.html` v prohlížeči — na počítači, mobilu i tabletu. Obrázky jsou vložené přímo v souboru, takže žádná instalace, žádný server a funguje offline.

Na telefonu: stáhni si `index.html` z GitHubu a otevři ho v prohlížeči. Po zapnutí GitHub Pages půjde prototyp otevřít i přímo z GitHubu.

Pro náhled konkrétní hry jde použít adresu s parametrem, např. `index.html?hra=puzzle` nebo `index.html?hra=pexeso&vek=2-4` (věk: `2-4`, `4-6`, `6-9`).

## Co prototyp umí

- **Domů** v grafickém stylu Bezpečně se Samem (paleta a karty podle `DESIGN.md` záchranáře): pozdrav Sama, volba věku 2–4 / 4–6 / 6–9 (Sam se mění podle věku — předškolní/školní/celý), mřížka šesti her s ilustracemi, patička Bez reklam · Funguje offline · Bezpečně se Samem.
- **Šest plně hratelných her:**
  1. **Ťukni a najdi** — zvířata, barvy a tvary podle zadání (5 kol).
  2. **Pexeso** — 3 / 6 / 8 párů podle věku.
  3. **Třídění do košíků** — ťukni na obrázek, pak na správný košík (zvířata vs. dopravní prostředky).
  4. **Skládání obrázku** — puzzle z ilustrace Sama na cestě, dílky se prohazují ťuknutím; 2×2 / 3×3 / 4×3 podle věku, s náhledem hotového obrázku.
  5. **Počítej obrázky** — přesný počet obrázků, rozsah 1–3 / 2–6 / 4–10 podle věku.
  6. **První písmena** — obrázek a slovo s vynechaným prvním písmenem, česká slova.
- Každá hra má viditelné **✕ Ukončit**, zadání jednou větou, průběh tečkami, klidnou zpětnou vazbu (pochvala / „Zkus to znovu“, žádný trest) a závěrečnou obrazovku **Hotovo** s volbami Hrát znovu a Domů.
- Pravidla jako v Samovi: žádné časové limity, blikání, reklamy, chat ani externí odkazy pro děti; velké dotykové plochy (min. 56 px), dětský text min. 17 px, max. 3 odpovědi, jedna věc na obrazovce, respektuje `prefers-reduced-motion`. Uvnitř her jsou emoji jen tam, kde nesou přesnou odpověď (zvířata, počítání, písmena).
- Zvolený věk se ukládá jen lokálně v prohlížeči (`localStorage`), žádná data se nikam neposílají.

## Převzaté obrázky (zdroj: Bezpečně se Samem)

Všechny obrázky v `assets/` jsou schválené ilustrace převzaté z `maly-zachranar-pwa/public/`, žádné nové se negenerovaly:

| Soubor v prototypu | Zdroj v Bezpečně se Samem | Použití |
| --- | --- | --- |
| `assets/sam-predskolni.webp` | `public/images/sam-predskolni.webp` | Sam na Domů pro věk 2–4 |
| `assets/sam-skolni.webp` | `public/images/sam-skolni.webp` | Sam na Domů pro věk 4–6 a na obrazovce Hotovo |
| `assets/sam-cely.webp` | `public/images/sam-cely.webp` | Sam na Domů pro věk 6–9 |
| `assets/sam-hlava.webp` | `public/images/sam-hlava.webp` | Sam u zadání v každé hře |
| `assets/hra-tukni.webp` | `public/learning-images/pt-spocitej-tecky.webp` | karta Ťukni a najdi |
| `assets/hra-pexeso.webp` | `public/learning-images/pt-vzor.webp` | karta Pexeso |
| `assets/hra-trideni.webp` | `public/learning-images/cd-rano.webp` | karta Třídění do košíků |
| `assets/hra-puzzle.webp` | `public/images/cesta-pokroku-den.webp` | karta Skládání obrázku + samotné puzzle |
| `assets/hra-pocitej.webp` | `public/learning-images/pt-vic-nebo-min.webp` | karta Počítej obrázky |
| `assets/hra-pismena.webp` | `public/learning-images/eh-tajemstvi.webp` | karta První písmena |

Každý obrázek byl před použitím vizuálně zkontrolován, že tematicky sedí ke hře a neobsahuje nic o nebezpečí nebo zranění.

## Co je záměrně jen zástupné

- **Pro rodiče** — tlačítko zatím jen vysvětlí, že rodičovská část bude za PINem. PIN, nastavení a profily v prototypu nejsou.
- **Bezpečně se Samem** v patičce — jen text, žádný odkaz (děti nemají z aplikace odcházet; propojení se vyřeší v hotové verzi přes rodičovskou část).
- **Zvuk a předčítání** — zatím žádné; zadání je jen textem.
- **Slovenština** — prototyp je česky; SK verze (Samove minihry) přijde s hotovou aplikací.
- **Pokrok a odměny** — hvězdičky na obrazovce Hotovo jsou jen pochvala, nic se neukládá ani nepočítá.

## Další kroky

1. Jiří prototyp vyzkouší na mobilu a tabletu, připomínky ke hrám a grafice.
2. Push do repa https://github.com/jirisar7-eng/Minihry.git (po schválení).
3. Rozhodnout technologii hotové aplikace (jedna platforma web/PWA/APK jako u Sama) a napojení na Synthesis Control jako samostatný projekt.
4. Rodičovská část za PINem, profily dětí, předčítání zadání, CZ+SK.
5. Další hry z druhé vlny: omalovánky, bludiště, najdi rozdíl, vzory a řady, kvízy, zvuky zvířat.
