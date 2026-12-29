#!/bin/bash
# From project root, with Blender on PATH or BLENDER set. Supply one or more model names.
set -eu
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
src=$(cd "$(dirname "$0")" && pwd)
out=${OUT:-checks/pro-scooters/packs}
mkdir -p "$out" "$out/raw"
"${BLENDER:-blender}" -b --factory-startup -t 1 --python-exit-code 1 --python-expr "import sys;sys.path.insert(0,'$src')" --python "$src/../bikes/bake.py" -- "$out/raw" 0,1,2,3 "$@"
node "$src/../bikes/pack.mjs" "$out/raw" "$out" "$@"
for name in "$@"; do mv "$out/bikes-$name.glb" "$out/scooters-$name.glb"; done
