#!/bin/sh
# Zkopíruje dist/ do Android assets: jen index.html + assets/.
# Bez catalog.json, manifestu a PWA ikon (v APK je nepotřebuje;
# odkazy na ně se z kopie index.html odstraní, ať nic nechybí).
# Offline jedno-soubor ani service worker v APK neběží.
set -eu
cd "$(dirname "$0")/../.."
npm run build
rm -rf android/app/src/main/assets/app
mkdir -p android/app/src/main/assets/app
cp -R dist/assets android/app/src/main/assets/app/
sed -e '/rel="manifest"/d' -e '/rel="icon"/d' -e '/rel="apple-touch-icon"/d' \
  dist/index.html > android/app/src/main/assets/app/index.html
echo "assets připravené: $(find android/app/src/main/assets/app -type f | wc -l) souborů"
