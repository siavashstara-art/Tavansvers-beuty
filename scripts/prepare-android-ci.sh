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

echo "[1/4] Installing Capacitor 7 Android tooling & plugins..."
npm install --no-audit --no-fund \
  @capacitor/core@^7.0.0 \
  @capacitor/android@^7.0.0 \
  @capacitor/filesystem@^7.0.0 \
  @capacitor/share@^7.0.0
npm install --no-audit --no-fund -D @capacitor/cli@^7.0.0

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

echo "[4/4] Syncing web dist/ assets and Capacitor plugins into Android..."
npx cap sync android

# Verify Filesystem and Share plugins were genuinely registered for APK build
SETTINGS_FILE="${ANDROID_DIR}/capacitor.settings.gradle"
PLUGINS_JSON="${ANDROID_DIR}/app/src/main/assets/capacitor.plugins.json"
for plugin in "capacitor-filesystem" "capacitor-share"; do
  if [ ! -f "${SETTINGS_FILE}" ] || ! grep -q "${plugin}" "${SETTINGS_FILE}"; then
    echo "[error] Missing plugin in capacitor.settings.gradle: ${plugin}" >&2
    exit 1
  fi
done
if [ -f "${PLUGINS_JSON}" ]; then
  for cls in "FilesystemPlugin" "SharePlugin"; do
    if ! grep -q "${cls}" "${PLUGINS_JSON}"; then
      echo "[error] Missing plugin class in capacitor.plugins.json: ${cls}" >&2
      exit 1
    fi
  done
fi

chmod +x "${ANDROID_DIR}/gradlew"
echo "[OK] Android project ready with @capacitor/filesystem and @capacitor/share."
