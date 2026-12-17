# Vydání Samových miniher — příprava (lokální)

**Rozhodnutí Jiřího 16. 12. 2026:** první vydání ponese veřejné
označení **alfa 0.1.0**, které odpovídá vnitřní verzi **0.20.10**.
Do dosažení vnitřní 0.20.10 se nic nevydává ani nenasazuje;
0.16.29 je vnitřní vývoj směrem k 0.20.10 (přístupnost a výkon podle auditu 16. 12. 2026; předtím obsah a slovenština, glosář pro rodilého mluvčího v `docs/slovencina-glosar.md`).

## Co je připravené lokálně

- **PWA:** manifest (název, krátký název „Samovy hry“ — potvrzení
  Jiřího dál čeká), ikony 192/512/maskable/apple-touch, service
  worker s odolným precache (souběžnost 5, oddělená asset cache
  verzovaná otiskem obrázků), offline hraní,
  tlačítko instalace v rodičovské části (ukáže se, jen když
  prohlížeč instalaci nabídne; vyžaduje nasazení přes https).
- **Offline soubor:** `dist/samovy-minihry-offline.html` — jeden
  soubor se všemi obrázky, funguje bez serveru.
- **Ověření:** `npm run build && npm run catalog &&
  npm run verify:release` zkontroluje manifest, rozměry ikon,
  precache proti souborům, catalog.json i offline soubor.

## APK (vnitřní testovací; veřejné až po schválení konkrétní verze)

Vnitřní testovací APK se staví lokálně přes `android/scripts/`
(WebView obal nad dist/, bez catalog/manifestu/PWA ikon, žádná
oprávnění) — to není vydání. Veřejná cesta po schválení: nasadit `dist/` přes
https na schválenou adresu → TWA balíček (Bubblewrap) nad PWA →
podpisový klíč uložený mimo repo → `assetlinks.json` na doméně →
test na mobilu a tabletu. Potřebuje: adresu/doménu, rozhodnutí
o krátkém názvu, podpisový klíč a výslovné schválení Jiřího
pro konkrétní verzi a artefakt. iOS aplikace se nedělá, Apple
zařízení používají web.

## Brány před alfa 0.1.0 (vnitřní 0.20.10)

Test na mobilu a tabletu Jiřího, slovenština rodilým mluvčím,
odborná a právní revize, rozhodnutí o balíku 150 her a krátkém
názvu, adresa a schválení nasazení. Synthesis Control a serverová
synchronizace jsou zatím jen klientský rámec bez serveru.
