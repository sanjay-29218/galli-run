#!/bin/sh
# Takes every place picture again and packs the two sheets. Run on the Mac, at
# the very end, once the models have settled, after a fresh build:
#   sh scripts/place-pictures.sh [shots folder]
# GALLI_OUT names the build. Each photographing run holds a slot for under a minute.
set -e
cd "$(dirname "$0")/.."
export GALLI_OUT="${GALLI_OUT:-checks/map/game.html}" HEAVY_MAX_WAIT=3600 GALLI_LIMIT=80
shots="${1:-checks/map/final-shots}"
heavy="$HOME/.local/bin/heavy"
[ -x "$heavy" ] || heavy=env
rm -rf "$shots"
for run in 1 2 3 4 5 6 7 8; do
  out=$("$heavy" node scripts/place-pictures.mjs "$shots")
  echo "$out"
  case "$out" in *"left 0"*) node scripts/place-pictures.mjs "$shots" --pack; exit 0 ;; esac
done
echo 'Some places are still unphotographed.' >&2
exit 1
