#!/usr/bin/env bash
# Package our existing launcher artwork at the platform resource sizes.
set -eu
cd "$(dirname "$0")/.."
trap 'rm -f "$art"' EXIT
art=$(mktemp --suffix=.png)
python - "$art" <<'PY'
from pathlib import Path
import shutil, sys
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("chromium"))
    p=b.new_page(viewport={"width":1024,"height":1024})
    p.set_content("<style>body{margin:0;background:#263322}</style>"+Path("icon.svg").read_text())
    p.screenshot(path=sys.argv[1])
    b.close()
PY
for file in android/app/src/main/res/*/*.png ios/App/App/Assets.xcassets/*/*.png; do
  read -r width height <<<"$(identify -format '%w %h' "$file")"
  size=$width
  case "$file" in
    *plash*) size=$(( (width < height ? width : height) / 4 )) ;;
    *foreground*) size=$((width*2/3)) ;;
  esac
  convert -background '#263322' "$art" \
    -resize "${size}x${size}" -gravity center -extent "${width}x${height}" -alpha off -strip "PNG24:$file"
done
