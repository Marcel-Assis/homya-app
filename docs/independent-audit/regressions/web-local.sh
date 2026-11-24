#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
export NODE_PATH="${NODE_PATH:-/workspace/.homya-web-tests/node_modules}"
audit="$PWD/docs/independent-audit"
scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT
cp -R testes-web "$scratch/"
ln -s -- "$PWD/src" "$scratch/src"
ln -s -- "$(realpath "$1")" "$scratch/dist"
case "$2" in
  telas|rolagem) ;;
  *) exit 2 ;;
esac
node --require "$audit/regressions/offline-chromium.cjs" "$scratch/testes-web/$2.js" "${@:3}"
