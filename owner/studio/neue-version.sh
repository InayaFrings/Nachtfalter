#!/bin/sh
# Fashion-Studio: neue Versionsnummer setzen (vor jedem Veröffentlichen). Ändert build.txt, STUDIO_BUILD in studio.js und alle ?v= in index.html.
cd "$(dirname "$0")" || exit 1
B=$(node -e 'console.log(Date.now().toString(16).slice(-10))')
printf '%s\n' "$B" > build.txt
sed -i '' "s/const STUDIO_BUILD = '[0-9a-f]*'/const STUDIO_BUILD = '$B'/" studio.js
sed -i '' "s/?v=[0-9a-f]*\"/?v=$B\"/g" index.html
echo "Studio-Version $B"
