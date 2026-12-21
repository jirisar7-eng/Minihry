# Vydání Samových miniher — runbook pro alfa 0.1.0 (vnitřní 0.20.10)

**Rozhodnutí Jiřího 16. 12. 2026:** první vydání ponese veřejné
označení **alfa 0.1.0**, které odpovídá vnitřní verzi **0.20.10**.
Do dosažení vnitřní 0.20.10 se nic nevydává ani nenasazuje.
Aktuálně je lokálně **0.19.8 — kandidát na alfu** (39 kategorií,
582 variací CZ+SK, klient Synthesis ID, PIN brány, jednotná
rodičovská sekce, Účet rodiče podle kontraktu 18. 12. 2026);
na Gitu je 0.19.5
(commit 56d6e788, CI #23 zelené), 0.19.6–0.19.8 zatím
pushnuté nejsou. Server a Synthesis Control jsou připravené, výchozí
neaktivní; karta Miniher v rozcestníku Controlu je skrytá
„Připravujeme“.

**Obsah zatím není odborně ani právně ověřený.** Podle Jiřího
17. 12. 2026 revize alfu neblokují a proběhnou, pokud se najde
někdo, kdo s nimi pomůže; aplikace i web to musí pravdivě
uvádět bez slibu revize.

## Otevřená rozhodnutí Jiřího (brány vydání)

1. Krátký název na ploše telefonu (návrh „Samovy hry“).
2. Adresa webu/PWA (doména nebo cesta) a schválení nasazení.
3. Podpisový klíč APK pro veřejné vydání (uložený mimo repo,
   nikdy do chatu/Gitu/Notionu) a cesta distribuce APK.
4. Aktivace serveru a registrace v produkčním Controlu
   konkrétním balíčkem (nebo vydání bez serveru, jen lokálně).
5. Schválení konkrétní verze 0.20.10 a artefaktů k vydání.

## Co je připravené lokálně

- **PWA:** manifest (krátký název čeká na potvrzení), ikony
  192/512/maskable/apple-touch, service worker s odolným
  precache, offline hraní, tlačítko instalace v rodičích
  (vyžaduje nasazení přes https).
- **Offline soubor:** `dist/samovy-minihry-offline.html`.
- **Server:** modulární `server/` + `server/RUNBOOK.md`,
  výchozí neaktivní (bez aktivace API kromě healthz 404).
- **Ověření:** `npm run build && npm run catalog &&
  npm run verify:release`, `npm test`, `npm run test:etapa`,
  `npm run test:audit`, `npm run test:server`,
  `npm run test:klient-sync`.

## Postup vydání 0.20.10 (až po schválení Jiřího)

1. Zmrazit obsah, bump verze na 0.20.10 všude (aplikace,
   server, katalog, manifest, Android versionCode 2010),
   changelog CZ+SK, aktuální informace na všech stránkách.
2. Celé testy + audit + server testy zelené, vizuální QA
   mobil 412 + tablet 820, checklist na zařízení Jiřího
   (mobil + tablet) projitý a opravy zapracované.
3. Push na GitHub + zelené CI pro přesný commit vydání.
4. Vydávací balíček: `dist/` (web/PWA), offline soubor,
   APK podepsané vydávacím klíčem, případně serverový
   balíček; SHA-256 každého artefaktu zaznamenat.
5. Nasazení webu přes https na schválenou adresu se zálohou
   předchozího obsahu a návratem obnovením zálohy; příkazy
   pro Jiřího v jednom kopírovatelném bloku.
6. Případná aktivace serveru a Controlu podle
   `server/RUNBOOK.md`; zviditelnění karty v rozcestníku
   až po rozhodnutí v chatu Miniher.
7. Ověření zvenku: verze, manifest, ikony, service worker,
   offline, Domů CZ+SK, rodiče a PIN, stažení APK a jeho
   instalace. Teprve potom označit alfa 0.1.0 za vydanou.

iOS aplikace se nedělá, Apple zařízení používají web.
