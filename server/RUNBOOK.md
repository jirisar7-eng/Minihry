# Samovy minihry server 0.19.3 — runbook nasazení a aktivace

**Brána:** nasazení, aktivace (`MINIHY_ACTIVE=1`), zapnutí `sync`/`stats`
v Controlu i registrace/změna projektu v Synthesis Controlu se dělají jen
po výslovném schválení Jiřího pro konkrétní verzi a balíček. Schválení
jedné části se nepřenáší na další. Do té doby server běží jen lokálně
a v produkčním Controlu zůstává projekt `prepared`/inactive.

## Balíček

Server potřebuje vedle složky `server/` i `catalog.json` (čte
`../catalog.json` vzhledem ke složce `server/`). Balíček proto obsahuje
`catalog.json` + `server/` bez `server/data/` (data patří jen na server,
nikdy do balíčku ani Gitu) a bez tajemství. Před nasazením se spočítá
SHA-256 balíčku a Jiří schvaluje konkrétní balíček podle hashe.

## Postup po schválení

1. **Záloha před změnou:** na serveru zazálohovat datový soubor
   (`MINIHY_DATA`), `control.json` a konfiguraci prostředí (hodnoty
   tajemství se nevypisují do chatu ani logů, záloha zůstává na serveru
   s omezenými právy). Poznamenat čas zálohy a verzi běžícího balíčku.
2. **Nasazení neaktivně:** rozbalit balíček, nastavit prostředí
   (`MINIHY_DATA` mimo balíček, `MINIHY_HOST`/`MINIHY_PORT`,
   případně `MINIHY_CORS_ORIGIN` na přesný origin webu/aplikace,
   `MINIHY_ADMIN_TOKEN` jen v prostředí serveru), `MINIHY_ACTIVE`
   nenastavovat. Spustit a ověřit: `/healthz` vrací `active:false`,
   `/v1/control` vrací 404.
3. **Registrace v Controlu:** projekt `samovy-minihry` (catalogId
   `SYN-MINIHY`) podle `control-registration.json` — 45 přepínačů,
   status `prepared`, sync/stats vypnuté. Ověřit počet a výchozí stavy
   zpětným čtením v Controlu.
4. **Aktivace (samostatné schválení):** nastavit `MINIHY_ACTIVE=1`,
   restartovat, ověřit `/healthz` (`active:true`, verze 0.19.3)
   a `/v1/control` (39 her, 582 variací, sync/stats stále vypnuté).
5. **Zapnutí sync/stats (samostatné schválení):** v Controlu i
   v `control.json` nastavit `sync`/`stats` na `true` (soubor se čte
   při každém požadavku, restart není potřeba). Ověřit `/v1/control`
   a teprve pak pouštět klienty.
6. **Ověření po nasazení:** healthz, control, start hry s testovacím
   zařízením Jiřího (vytvoření rodiny → párování druhého zařízení →
   sync PUT/GET → export → DELETE testovací rodiny), statistiky
   anonymně + admin přehled, rate limit 429, neaktivní cesty po
   případném vypnutí. Výsledek zapsat do Notionu (stránka projektu +
   checklist) s časem v Europe/Prague a hashem balíčku.

## Návrat (rollback)

- Rychlé vypnutí veřejného API: odebrat `MINIHY_ACTIVE` (nebo nastavit
  jinou hodnotu než `1`) a restartovat — zůstane jen `/healthz`.
- Vypnutí sync/stats bez restartu: `sync`/`stats` v `control.json`
  na `false` (a stejně v Controlu).
- Návrat balíčku: nasadit předchozí balíček; datový soubor má
  `schema: 1` a je zpětně čitelný touto verzí. Obnovu dat ze zálohy
  dělat jen při poškození a po schválení — obnovení starší zálohy
  ztratí synchronizace od času zálohy.
- Po rollbacku znovu ověřit `/healthz` a `/v1/control` a zapsat stav
  do Notionu.

## Příkazy

Jeden kopírovatelný blok. Balení a testy z kořene projektu
`samovy-minihry/`; ověřovací `curl` příkazy po nasazení s `BASE`
nastaveným na skutečnou adresu serveru (admin token se do příkazů
ani historie shellu nepíše — pro `GET /v1/stats` se použije proměnná
prostředí nastavená mimo tento blok):

```bash
node tests/server-0-18.js
node server/scripts/generuj-registraci.js
tar --exclude='server/data' -czf /tmp/samovy-minihry-server-0.19.3.tar.gz catalog.json server
sha256sum /tmp/samovy-minihry-server-0.19.3.tar.gz
BASE=http://127.0.0.1:8318
curl -s "$BASE/healthz"; echo
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/v1/control"
curl -s "$BASE/v1/control" | head -c 400; echo
curl -s -H "Authorization: Bearer $MINIHY_ADMIN_TOKEN" "$BASE/v1/stats"; echo
```

## Otevřené body před produkcí (NOT_VERIFIED)

- Reverzní proxy / HTTPS před serverem: rate limit per IP používá
  `X-Forwarded-For` jen při `MINIHY_TRUST_PROXY=1`, což se smí
  zapnout výhradně za vlastní důvěryhodnou proxy, která hlavičku
  přepisuje; jinak se věří jen adrese socketu. Otestovat naživo
  před produkcí (GPT audit C-20261217-19).
- Tabulka má provozní strop `MINIHY_BOARD_MAX_ENTRIES`
  (výchozí 10000) a maže záznamy neaktivní přes rok.
- Automatická synchronizace přepínačů ze Synthesis Controlu do
  `control.json` zatím neexistuje; soubor se udržuje ručně podle
  Controlu.
- Klientská část (aplikace) server zatím nepoužívá; párování, sync
  a statistiky v aplikaci jsou lokální příprava.
- Jedna instance + JSON soubor: zálohování datového souboru a jeho
  obnova nejsou otestované na produkčním prostředí.
- Odborná/právní revize synchronizace a statistik (souhlasy, výmaz,
  export) čeká stejně jako u zbytku projektu.
