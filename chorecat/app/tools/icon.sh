#!/bin/zsh
# Redraws the app icon. Needs Google Chrome.
cd ${0:a:h}; T=$(mktemp -d); node ../../ink/icon.js $T/i.html
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --no-first-run --user-data-dir=$T/c --hide-scrollbars --window-size=1024,1024 --screenshot=$T/i.png file://$T/i.html 2>/dev/null
sips -s format jpeg -s formatOptions 100 $T/i.png --out $T/i.jpg >/dev/null; sips -s format png $T/i.jpg --out ../Sources/Assets.xcassets/AppIcon.appiconset/icon.png >/dev/null   # drops the see-through layer, which app icons may not have
