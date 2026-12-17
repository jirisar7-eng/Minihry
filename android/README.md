# Samovy minihry — Android (vnitřní testovací APK)

Tenký WebView obal nad stejným obsahem jako web/PWA (`dist/`).
První vnitřní APK 0.15.0 vytvořené 16. 12. 2026 na pokyn Jiřího;
alfa 0.1.0 = vnitřní 0.20.10 dál platí, tohle není vydání.

- `scripts/prepare-assets.sh` — build + kopie dist/ do assets
  (bez offline jedno-souboru; service worker v APK neběží,
  offline zajišťují samotné assets).
- Podpis: lokální debug klíč mimo repo (`.android/` v kořeni
  projektu, v .gitignore). Klíč nikdy do Gitu/Notionu/chatu.
- Žádná Android oprávnění; externí odkazy otevírá prohlížeč.
