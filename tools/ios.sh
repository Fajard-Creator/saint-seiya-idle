#!/usr/bin/env bash
# macOS, Xcode 16+, CocoaPods, Node 22 e Python 3. Sem credenciais.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 tools/build_web.py
root="$PWD"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
cp -R "$root/.build/web" www
npm init -y >/dev/null
npm install --ignore-scripts --no-audit --no-fund @capacitor/core@7.4.3 @capacitor/ios@7.4.3 @capacitor/cli@7.4.3
cat >capacitor.config.json <<'JSON'
{"appId":"br.com.fajard.kleos","appName":"KLEOS","webDir":"www","ios":{"contentInset":"never","scrollEnabled":false}}
JSON
./node_modules/.bin/cap add ios
icons=ios/App/App/Assets.xcassets/AppIcon.appiconset
sips -z 1024 1024 www/assets/icones/kleos-512.png --out "$icons/kleos.png"
cat >"$icons/Contents.json" <<'JSON'
{"images":[{"idiom":"universal","platform":"ios","size":"1024x1024","filename":"kleos.png"}],"info":{"version":1,"author":"xcode"}}
JSON
xcodebuild -quiet -workspace ios/App/App.xcworkspace -scheme App -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$tmp/build" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO build
mkdir Payload
mv build/Build/Products/Release-iphoneos/App.app Payload/
test -x Payload/App.app/App
diff -q www/index.html Payload/App.app/public/index.html
test -f Payload/App.app/public/js/ascensao/modo3d.js
diff -qr www/assets Payload/App.app/public/assets
lipo Payload/App.app/App -verify_arch arm64
plutil -lint Payload/App.app/Info.plist
zip -qry KLEOS.ipa Payload
unzip -tq KLEOS.ipa
mv KLEOS.ipa "$root/.build/"
