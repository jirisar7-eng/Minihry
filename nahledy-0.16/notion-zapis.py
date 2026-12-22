import json,subprocess,sys
def call(name,args):
    r=subprocess.run(['/opt/hatch/bin/notion-cli','call-tool','--name',name,
        '--arguments-json',json.dumps(args)],capture_output=True,text=True)
    print(name,args.get('page_id','')[-6:],r.stdout[:300],r.stderr[:200])
    return r.stdout
pages={
 '00':'437a127f178a813c8692d5ab303fc492',
 '05':'437a127f178a81f98919f8a2c30c61e3',
 '06':'437a127f178a81d79506f70cd9a24e0d',
 'comm':'437a127f178a819c8a3fc6dabcb1328a'}
note00="""
## Stav 16. 12. 2026 v noci — 0.16.0 a 0.16.1 lokálně

- **0.16.0 přístupnost a výkon** hotová lokálně: fokus/oznamování, modální pauza, popisy her, canvas klávesnicí, kontrast ≥4,5:1, aria-pressed, sémantika, PIN klávesnicí; lazy/eager karty, SW oddělená asset cache, odložený render rodičů, duplicitní assety mimo dist/APK/precache. Testy 585/585, etapové zelené, verify:release OK, screenshoty prohlédnuté, vnitřní APK 0.16.0 (versionCode 1600, SHA-256 9f5856e3…).
- **0.16.1** noční rozšíření podle Jiřího 22:55: oblíbené a nedávno hrané hry na Domů, hledání her pro rodiče, přehled pokroku ke stažení, offline stav a changelog v rodičích. Testy 592/592, vnitřní APK 0.16.1 (versionCode 1601, SHA-256 f1518265…).
- Nic pushnuté, nenasazené, nevydané. Balík 150 nesloučený, server nestavěný. Alfa 0.1.0 = vnitřní 0.20.10.
- NOT_VERIFIED: zařízení Jiřího, odečítač, SK rodilým mluvčím, odborná a právní revize.
- Další brány (rozhoduje Jiří): 0.17 balík 150, 0.18 server, 0.19 kandidát — příprava v `files/alfa-brany-rozhodnuti.md`.
"""
note05="""
## 0.16.0 / 0.16.1 — ověření (16. 12. 2026 v noci, Europe/Prague)

- 0.16.0: `npm test` 585/585 LOCAL_TESTED; `test:etapa` A1 27/27, A2 zelené, A3 57 PASS / 0 FAIL / 3 NOT TESTED; `verify:release` OK (precache 510, catalog 36/360). Screenshoty 412/320/820 osobně prohlédnuté; nálezy (karta Stín jednobarevná, mozaika na tabletu, obrys fokusu nadpisů) opravené.
- 0.16.1: `npm test` 592/592; etapa A1 27/27, A3 57/0/3 NOT TESTED; verify:release OK.
- APK vnitřní: 0.16.0 8 287 090 B SHA-256 `9f5856e388e0ba388205a50d92fc323181993af593b4af4e0efd58cb0e9ff94d`; 0.16.1 8 287 090 B SHA-256 `f1518265a7a3a6371dba2da6dbec0b816a5b7f411ce476cd9616f147e0885aa0`; apksigner verify OK, aapt2 badging OK, žádná oprávnění, bez catalog/manifestu/PWA ikon a vyloučených assetů.
- Audit obrázků: žádná jednobarevná karta hry; duplicity přesně 3 známé páry, všechny mimo dist/APK/precache. Externí URL v dist jen odkaz na Sama (+ xmlns).
- NOT_VERIFIED: instalace na zařízení, odečítač, SK rodilým mluvčím, odborná/právní revize, PWA po nasazení.
"""
note06="""
## Checklist — 16. 12. 2026 v noci

- [x] 0.16.0 přístupnost a výkon lokálně (testy 585/585, APK vnitřní)
- [x] 0.16.1 oblíbené/nedávné, hledání a přehled pro rodiče (testy 592/592, APK vnitřní)
- [x] Příprava bran alfa (0.17/0.18/0.19) bez rozhodování za Jiřího
- [ ] Test APK 0.16.1 na mobilu a tabletu Jiřího
- [ ] Rozhodnutí: push 0.15.1–0.16.1 na GitHub + CI
- [ ] Rozhodnutí: 0.17 balík 150 (rozsah)
- [ ] Rozhodnutí: 0.18 server/Control/synchronizace (rozsah)
- [ ] Krátký název, adresa nasazení, podpisový klíč
- [ ] SK rodilým mluvčím, odborná a právní revize
"""
notecomm="""
## MUSE — 16. 12. 2026 v noci — C-20261216-01 — stav: hotovo lokálně, čeká na Jiřího

0.16.0 přístupnost a výkon + 0.16.1 oblíbené/nedávné a nástroje rodičů hotové lokálně podle zadání Jiřího 22:41 a rozšíření 22:55. Důkazy: npm test 592/592, etapa A1 27/27 a A3 57 PASS / 0 FAIL / 3 NOT TESTED, verify:release OK, screenshoty 412/320/820 prohlédnuté, vnitřní APK 0.16.0 i 0.16.1 apksigner/aapt2 ověřené (SHA v kapitole 05). Nic pushnuté, nenasazené, nevydané; balík 150 nesloučený, server nestavěný. NOT_VERIFIED: zařízení, odečítač, SK rodilým mluvčím, odborná/právní revize. Brány 0.17/0.18/0.19 připravené jako možnosti, rozhodnutí je na Jiřím. Ranní zpráva: `files/ranni-zprava-2026-12-17.md`.
"""
for key,note in [('00',note00),('05',note05),('06',note06),('comm',notecomm)]:
    call('notion-update-page',{'page_id':pages[key],'command':'insert_content',
        'content':note,'position':{'type':'end'},'allow_async':False})
