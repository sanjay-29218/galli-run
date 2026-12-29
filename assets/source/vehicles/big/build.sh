#!/bin/bash
# From the project root. Run art.mjs once to generate the sheet proof.
set -eu
d=checks/pro-big
src=assets/source/vehicles
if ! [ -s "$d/art.json" ]; then
  echo "Run node $src/big/art.mjs for the sign proof first." >&2
  exit 1
fi
[ "$#" -gt 0 ] || set -- pipal neel bijuli makar sindhu
for n in "$@"; do
  case $n in pipal|neel|bijuli|makar|sindhu) ;; *) echo "Unknown vehicle $n" >&2;exit 1;; esac
done
mkdir -p "$d"/input/{cars,big}
cp "$src"/cars/{pack.mjs,coach.py,carlib.py} "$d/input/cars/"
cp "$src"/big/{bake.mjs,occupants.mjs,body.py,studio.py,verify.mjs} "$d/input/big/"
AWAY_FETCH=' ' checks/tools/away pro-big "set -e
MESH_ONLY=1 ~/galli-away/pro-scooters-tools/blender -t 2 -b --python-exit-code 1 --python $d/input/big/studio.py -- $d $*
node $d/input/big/bake.mjs $d $*
for n in $*; do
  rm -f assets/runtime/cars-\$n-mesh.glb assets/runtime/cars-\$n-mesh-detail.webp $d/\$n-mesh.bin $d/\$n-mesh.json $d/\$n-mesh-detail.raw
  cp $d/big-\$n.glb assets/runtime/
done
cp $d/big-art.webp assets/runtime/
node $d/input/big/verify.mjs
GALLI_SIZES=1 node scripts/build.mjs > $d/build.log
grep -E 'Before Play|Standalone|big-|cabin' $d/build.log"
for i in "$@";do cp "$d/big-$i.glb" assets/runtime/;done
cp "$d/big-art.webp" assets/runtime/
