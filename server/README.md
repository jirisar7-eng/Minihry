# Samovy minihry — server 0.19.1

Serverová část Samových miniher: rodiny a párování zařízení, synchronizace
postupu, přepínače Synthesis Controlu, anonymní souhrnné statistiky a týdenní tabulku soupeření.
Čistý Node.js (jen standardní knihovna, CommonJS, žádné závislosti).

**Stav: prepared / neaktivní.** Bez `MINIHY_ACTIVE=1` server vrací kromě
`GET /healthz` na vše 404. V `control.json` jsou `sync`, `stats` i `leaderboard` výchozí
vypnuté. Nasazení, aktivace i zapnutí sync/stats jsou brány po výslovném
schválení Jiřího — postup je v `RUNBOOK.md`. Nic z toho se nedělá automaticky.

## Lokální spuštění a testy

Všechny příkazy v jednom bloku (spouští se z kořene projektu
`samovy-minihry/`; server se ukončí Ctrl+C):

```bash
node tests/server-0-19-1.js && node tests/server-tabulka-0-19-1.js
node server/scripts/generuj-registraci.js
node server/server.js
# v druhém terminálu: curl -s http://127.0.0.1:8318/healthz
# aktivní jen lokálně, s dočasnými daty a sync/stats zapnutými v dočasném controlu:
printf '{"sync":true,"stats":true}\n' > /tmp/minihy-control.json
MINIHY_ACTIVE=1 MINIHY_DATA=/tmp/minihy-data.json MINIHY_CONTROL_FILE=/tmp/minihy-control.json node server/server.js
```

## Proměnné prostředí

| Proměnná | Výchozí | Význam |
| --- | --- | --- |
| `MINIHY_ACTIVE` | (nenastaveno) | Jen přesně `1` aktivuje veřejné API; jinak vše kromě `/healthz` vrací 404. |
| `MINIHY_HOST` | `127.0.0.1` | Adresa, na které server poslouchá. |
| `MINIHY_PORT` | `8318` | Port. |
| `MINIHY_DATA` | `server/data/minihy-data.json` | Cesta k datovému JSON souboru (atomický zápis). |
| `MINIHY_CONTROL_FILE` | `server/control.json` | Přepínače projektu; čte se při každém požadavku. |
| `MINIHY_CATALOG_FILE` | `../catalog.json` | Katalog her (39 kategorií, 582 variací). |
| `MINIHY_CORS_ORIGIN` | (nenastaveno) | Jediný povolený CORS origin, přesná shoda. Wildcard se nikdy nepoužívá; `*` se ignoruje. |
| `MINIHY_ADMIN_TOKEN` | (nenastaveno) | Bearer token pro `GET /v1/stats`. Bez něj endpoint vrací 404. Hodnota patří jen do prostředí serveru, nikdy do Gitu, chatu ani Notionu. |
| `MINIHY_RATE_LIMIT` | `120` | Max. požadavků na IP za okno (mimo `/healthz`). |
| `MINIHY_RATE_WINDOW_MS` | `60000` | Délka rate-limit okna v ms. |
| `MINIHY_PAIR_RATE_LIMIT` | `10` | Max. pokusů o párování na IP za okno. |

Rate limit se počítá z IP připojení; `X-Forwarded-For` se záměrně
nedůvěřuje. Za reverzní proxy by všichni sdíleli jeden limit — před
produkčním nasazením za proxy je potřeba tohle rozhodnout (viz RUNBOOK).

## API

Vše JSON, limit těla 256 KiB, security hlavičky, `Cache-Control: no-store`.
Chyby mají tvar `{error, message}`. Autorizace je `Authorization: Bearer
<deviceToken>`; token je vázaný na rodinu a zařízení a vrací se jen jednou
při vytvoření rodiny / spárování — ukládá se jen jeho SHA-256 hash.

| Metoda a cesta | Autorizace | Popis |
| --- | --- | --- |
| `GET /healthz` | — | `{ok, version:"0.19.1", active}`; jediný endpoint i v neaktivním stavu. |
| `GET /v1/control` | — | Přepínače projektu: `games` (39), `variations` (582 dle catalogId), `ages` (`2-4`, `4-6`, `6-9`), `sync`, `stats`. |
| `POST /v1/families` | — | `{deviceId:"SYN-MINIHY-DEVICE-<uuid>", consentSync:true, consentStats:bool}` → 201 `{familyId, deviceId, deviceToken, …}`. Vyžaduje zapnutý `sync` v Controlu, jinak 403. |
| `POST /v1/pairing-codes` | Bearer | Vytvoří párovací kód `XXXX-XXXX-C` (abeceda bez záměnných znaků + kontrolní znak), platnost 10 minut, jednorázový, uložený jen hash. Nový kód ruší předchozí nepoužitý. |
| `POST /v1/pair` | — | `{code, deviceId}` → `{familyId, deviceId, deviceToken}`. Špatný/expirovaný/použitý kód 401, zařízení jiné rodiny 409, přísnější rate limit. |
| `POST /v1/games/start` | Bearer | `{gameId, variationCatalogId?, age}` → `{allowed:true}`. Vypnutá hra/variace/věk/sync 403, neznámá hra 404, neznámá variace či věk 422. |
| `GET /v1/sync` | Bearer | `{document}` nebo `{document:null}`. Vyžaduje zapnutý sync i souhlas rodiny. |
| `PUT /v1/sync` | Bearer | `{document}` → sloučený `{document}` (viz níže). |
| `POST /v1/consent` | Bearer | `{consentSync, consentStats}`. Odvolání sync souhlasu maže sync dokument. Funguje i při vypnutém sync přepínači. |
| `GET /v1/export` | Bearer | Všechna data rodiny bez hashů tokenů a párovacích kódů. |
| `DELETE /v1/family` | Bearer | Smaže rodinu vč. zařízení, dokumentu a párovacích kódů; token pak vrací 401. |
| `POST /v1/stats` | — | `{gameId, event:"completed"}` anonymní souhrnný počet, jen při zapnutém `stats`. Jakékoli ID zařízení/rodiny v těle → 422. |
| `GET /v1/stats` | admin Bearer | Souhrnné počty per hra. Jen s `MINIHY_ADMIN_TOKEN` (timing-safe porovnání), jinak 401/404. |
| `GET /v1/leaderboard?age=&profileKey=` | — | Týdenní tabulka věkové kategorie: top 10 + vlastní pořadí a okolí (ne seznam posledních). Jen při zapnutém `leaderboard`. |
| `POST /v1/leaderboard` | — | `{profileKey:uuid, age, nickname?}` → záznam + token (jen jednou). Bez přezdívky se vygeneruje náhodná (Jiří 17. 12. 2026). Ukládá se jen přezdívka + věk + body + hash tokenu. |
| `POST /v1/leaderboard/points` | Bearer token tabulky | `{profileKey, gameId}` → +10 bodů za dohrání, stropy 20/den, 1000/týden, 20 s mezi připsáními. |
| `PUT /v1/leaderboard` | Bearer token tabulky | `{profileKey, nickname?, age?}` změna přezdívky rodičem. |
| `DELETE /v1/leaderboard?profileKey=` | Bearer token tabulky | Smaže záznam tabulky. |

### Sync dokument a merge

```text
document = {
  schema: 1,
  language: "cs" | "sk",
  defaultAge: "2-4" | "4-6" | "6-9",
  enabledGames: [gameId, ...],
  progress: { gameId: { done: int, variations: { variationCatalogId: int }, updatedAt? } },
  tombstones: [ { gameId, updatedAt } ],
  updatedAt: ISO čas (volitelný, jinak čas serveru)
}
```

- `done` je nezáporné celé číslo a při merge jen roste (maximum obou
  stran, i per variace); starší zápis postup nikdy nesníží.
- Tombstone maže progress hry a brání vzkříšení zápisem, jehož
  `progress[gameId].updatedAt` není novější než tombstone. Novější hraní
  po smazání hru legitimně vrací.
- Skaláry (`language`, `defaultAge`, `enabledGames`) bere novější
  dokument podle `updatedAt`.
- Progress pro neznámou hru/variaci → 422, pro vypnutou → 403.
  `enabledGames`/`defaultAge` jsou preference: neznámá hodnota → 422,
  vypnutá se toleruje (start hry přepínače vynucuje zvlášť), aby vypnutí
  hry nezablokovalo celou synchronizaci.
- Zakázaná pole kdekoli v těle (`pin`, `session`, `password`, `heslo`,
  `token`, `apiKey`, `secret` a odvozeniny) → 422. PIN, session, tokeny
  ani API klíče se nikdy nesynchronizují.
- Přísná validace typů, délek a neznámých polí všude → 422.

### Statistiky a souhlas

Statistiky jsou jen souhrnné počty dokončení per hra, bez jakýchkoli ID.
Server anonymní požadavek nemůže svázat se souhlasem konkrétní rodiny —
klient smí `POST /v1/stats` posílat jen se souhlasem `consentStats`
rodiče a při zapnutém přepínači `stats`.

## Soubory

- `server.js` — vstup, čte prostředí, poslouchá na `MINIHY_HOST:MINIHY_PORT`.
- `src/config.js` — konfigurace z prostředí, výchozí neaktivní.
- `src/store.js` — JSON úložiště, atomický zápis (tmp + rename, práva 0600).
  Rozbitý datový soubor shodí start (fail closed). Jedna instance serveru;
  víc instancí nad jedním souborem není podporovaných.
- `src/katalog.js` — čte `../../catalog.json`, indexuje hry a variace.
- `src/control.js` — přepínače z `control.json`; chybějící hra/variace/věk
  = zapnutá, `sync`/`stats` jen při výslovném `true`. Rozbitý soubor → 503
  (fail closed), nikdy tiché zapnutí.
- `src/validace.js` — přísná validace, zakázaná pole, sync dokument.
- `src/auth.js` — device tokeny (jen hashe), párovací kódy.
- `src/rate-limit.js` — rate limit per IP.
- `src/sync-merge.js` — monotónní merge a tombstones.
- `src/statistiky.js` — anonymní souhrnné počty.
- `src/app.js` — HTTP handler a routing; `createApp(options)` /
  `createServer(options)` pro testy (vč. injekce času a limitů).
- `control.json` — výchozí přepínače: hry a věky zapnuté, `variations: {}`
  (vše zapnuté), `sync`/`stats` vypnuté.
- `control-registration.json` — registrace pro Synthesis Control
  (projekt `samovy-minihry`, catalogId `SYN-MINIHY`, status `prepared`,
  45 přepínačů = 39 her + 3 věky + sync + stats + leaderboard), generovaná skriptem
  `scripts/generuj-registraci.js` z `catalog.json`. Variace nejsou mezi
  45 přepínači; vypínají se v `control.json` klíčem `variations`.
- `../tests/server-0-18.js` — testy s vlastními dočasnými daty.

Přepínače zatím nejsou napojené na API Synthesis Controlu: `control.json`
je lokální soubor, jehož obsah má odpovídat stavu v Controlu. Automatická
synchronizace přepínačů z Controlu je další krok po schválení.
