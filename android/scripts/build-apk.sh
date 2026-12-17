#!/bin/sh
# Ruční build APK bez Gradle daemonu (v tomto prostředí daemon
# nedokáže komunikovat s klientem): aapt2 -> javac -> d8 ->
# zipalign -> apksigner. Vyžaduje JAVA_HOME, ANDROID_HOME
# (platforms/android-35 + build-tools/35.0.0) a lokální klíč.
set -eu
cd "$(dirname "$0")/.."
BT="$ANDROID_HOME/build-tools/35.0.0"
AJ="$ANDROID_HOME/platforms/android-35/android.jar"
OUT="${1:-/tmp/samovy-minihry-0.16.30.apk}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/gen" "$WORK/classes"
sh scripts/prepare-assets.sh
"$BT/aapt2" compile --dir app/src/main/res -o "$WORK/res.zip"
"$BT/aapt2" link -o "$WORK/unsigned.apk" -I "$AJ" \
  --manifest app/src/main/AndroidManifest.xml \
  -A app/src/main/assets --java "$WORK/gen" "$WORK/res.zip" \
  --min-sdk-version 26 --target-sdk-version 35 \
  --version-code 1630 --version-name 0.16.30
"$JAVA_HOME/bin/javac" -encoding UTF-8 -source 17 -target 17 -cp "$AJ" \
  -d "$WORK/classes" $(find "$WORK/gen" app/src/main/java -name "*.java")
"$BT/d8" --lib "$AJ" --min-api 26 --output "$WORK" \
  $(find "$WORK/classes" -name "*.class")
(cd "$WORK" && zip -q unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$WORK/unsigned.apk" "$WORK/aligned.apk"
"$BT/apksigner" sign \
  --ks ../.android/samovy-minihry-debug.keystore \
  --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" "$WORK/aligned.apk"
echo "APK: $OUT ($(stat -c%s "$OUT") B)"
