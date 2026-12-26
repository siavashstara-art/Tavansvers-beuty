#!/usr/bin/env bash
set -euo pipefail

# Prepares a Capacitor Android project in CI while preserving hardened
# Gradle signing config, ProGuard rules, and HTTPS-only network security policy.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OVERLAY_DIR="${ROOT_DIR}/android-overlay"
ANDROID_DIR="${ROOT_DIR}/android"

if [ ! -d "${ROOT_DIR}/dist" ]; then
  echo "[error] dist/ missing. Run 'npm run build' first." >&2
  exit 1
fi

echo "[1/4] Installing Capacitor Android tooling (CI ephemeral)..."
npm install --no-save @capacitor/core@^7.0.0 @capacitor/cli@^7.0.0 @capacitor/android@^7.0.0

if [ ! -f "${ANDROID_DIR}/gradlew" ]; then
  echo "[2/4] Generating Capacitor Android wrapper..."
  if [ -d "${ANDROID_DIR}" ]; then
    rm -rf "${ANDROID_DIR}"
  fi
  npx cap add android
else
  echo "[2/4] Existing Gradle wrapper detected; keeping android/."
fi

echo "[3/4] Applying hardened Gradle, ProGuard, and Network Security overlays..."
cp -f "${OVERLAY_DIR}/app/build.gradle" "${ANDROID_DIR}/app/build.gradle"
cp -f "${OVERLAY_DIR}/app/proguard-rules.pro" "${ANDROID_DIR}/app/proguard-rules.pro"
mkdir -p "${ANDROID_DIR}/app/src/main/res/xml"
cp -f "${OVERLAY_DIR}/app/src/main/res/xml/network_security_config.xml" \
      "${ANDROID_DIR}/app/src/main/res/xml/network_security_config.xml"

MANIFEST_FILE="${ANDROID_DIR}/app/src/main/AndroidManifest.xml"
if [ -f "${MANIFEST_FILE}" ] && ! grep -q "android:networkSecurityConfig" "${MANIFEST_FILE}"; then
  python3 -c '
import pathlib, re
p = pathlib.Path("'"${MANIFEST_FILE}"'")
text = p.read_text(encoding="utf-8")
updated = re.sub(r"<application\b", "<application android:networkSecurityConfig=\"@xml/network_security_config\"", text, count=1)
p.write_text(updated, encoding="utf-8")
'
fi

echo "[4/4] Syncing web dist/ assets into Capacitor Android..."
npx cap sync android

chmod +x "${ANDROID_DIR}/gradlew"
echo "[OK] Android project ready for Gradle APK/AAB build."
