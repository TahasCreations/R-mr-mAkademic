#!/bin/sh
# macOS / Linux: kurulum klasöründe "sh uygulama/baslat.sh" ile başlatın.
cd "$(dirname "$0")/.." || exit 1
command -v node >/dev/null || { echo "Node.js bulunamadi: https://nodejs.org"; exit 1; }
[ -f config.json ] || cp uygulama/config.ornek.json config.json
node uygulama/guncelleme.js >/dev/null 2>&1
node uygulama/server.js
