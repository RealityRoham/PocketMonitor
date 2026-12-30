#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build
archive="${ELECTRON_ZIP:-build/electron.zip}"
if [ ! -f "$archive" ]; then
 curl -fL --retry 3 https://github.com/electron/electron/releases/download/v45.8.3/electron-v45.8.3-win32-x64.zip -o "$archive"
fi
echo "ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600  $archive" | sha256sum -c
npm --prefix apps/desktop ci --ignore-scripts --no-audit
npm --prefix scripts ci --ignore-scripts --no-audit
php -d phar.readonly=0 scripts/agent.php
cp build/PocketMonitorAgent.phar apps/desktop/
rm -rf build/portable
unzip -qo "$archive" -d build/portable
rm build/portable/resources/default_app.asar
node scripts/icon.mjs
cp -R apps/desktop build/portable/resources/app
cp LICENSE THIRD_PARTY_NOTICES.md build/portable/resources/app/
python3 scripts/uninstall.py
rm -f build/PocketMonitor-Portable.zip
(cd build/portable && zip -q -1 -r ../PocketMonitor-Portable.zip .) &
zip_pid=$!
makensis -V2 scripts/setup.nsi
wait "$zip_pid"
