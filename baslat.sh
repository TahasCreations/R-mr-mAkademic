#!/bin/sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js bulunamadi: https://nodejs.org"; exit 1; }
node server.js
