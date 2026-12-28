#!/bin/bash
# Testa, monta e publica em criativelucas.github.io/experiencia (ramo gh-pages). uso: scripts/publicar.sh
set -e
cd "$(dirname "$0")/.."
npm test >/dev/null && npx vite build >/dev/null && touch dist/.nojekyll
T=$(mktemp -d); cp -R dist/. "$T/"; N=$(git config user.name); E=$(git config user.email); R=$(git remote get-url origin)
cd "$T" && git init -q -b gh-pages && git config user.name "$N" && git config user.email "$E" && git add -A && git commit -q -m "publica o site" && git push -q -f "$R" gh-pages
rm -rf "$T"; echo "enviado; o GitHub leva cerca de 1 minuto"
