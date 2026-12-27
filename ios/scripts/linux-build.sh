#!/usr/bin/env bash
# linux-build.sh <out>: puts the extension in dist/unpacked into the iPhone and iPad app on Linux, and
# writes <out>/NoCookieBanners.app, unsigned: a release build for a device. Needs Swift, XcodeGen and
# xtool, and in XTL_XCODE_APP the part of Xcode xtool builds with; .github/workflows/ios.yml sets them up.
set -euo pipefail

[ $# = 1 ] || { echo "usage: $0 <out>" >&2; exit 2; }
mkdir -p "$1"
out=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."
: "${XTL_XCODE_APP:?names the Xcode.app xtool builds with}"
fail() { echo "linux-build.sh: $*" >&2; exit 1; }
[ -f ../dist/unpacked/manifest.json ] || fail "dist/unpacked has no extension: run npm run build first"

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
log=$tmp/log
# Xcode's copypng compresses each PNG it copies. xtool has no such tool, so this only copies.
mkdir "$tmp/bin"
cat > "$tmp/bin/copypng" <<'SH'
#!/bin/sh
# copypng [options] <input> <output>
while [ $# -gt 2 ]; do shift; done
exec cp "$1" "$2"
SH
chmod +x "$tmp/bin/copypng"

xcodegen generate --quiet --spec project.yml
start=$SECONDS
rm -rf xtool
if ! PATH="$tmp/bin:$PATH" timeout --signal=KILL --foreground 15m \
  xtool dev build --triple arm64-apple-ios --configuration release > "$log" 2>&1; then
  # This repository's logs are public and Apple's SDK isn't: only errors, and none of the SDK's own lines.
  tr '\r' '\n' < "$log" | awk -v sdk="$XTL_XCODE_APP" '
    index($0, sdk) { shown = 0; next }
    /^[^\/ ][^ ]*:[0-9]+:[0-9]+: / { shown = 0; next } # A declaration in a module: SwiftUI.View:2:16:
    !/^ *[0-9]* *\|/ && /error:|Error:/ { shown = 20 } # Not where a code snippet repeats the message.
    /warning:|^(.\[2K)?\[[0-9.]+%\]/ { shown = 0 }
    shown-- > 0' | head -300 >&2
  fail "xtool failed, after $((SECONDS - start)) s"
fi
app=$(realpath "$(tr '\r' '\n' < "$log" | sed -n 's/^Wrote to //p' | tail -1)")
[ -d "$app" ] || fail "xtool named no app"
echo "Built $(basename "$app") in $((SECONDS - start)) s."

# Safari gets exactly the files Chrome does.
(cd ../dist/unpacked && find . -type f) | while IFS= read -r file; do
  cmp "../dist/unpacked/$file" "$app/PlugIns/NoCookieBannersExtension.appex/$file" ||
    fail "the app's extension doesn't have dist/unpacked/${file#./} as it is"
done

rm -rf "$out/NoCookieBanners.app"
cp -R "$app" "$out/NoCookieBanners.app"
