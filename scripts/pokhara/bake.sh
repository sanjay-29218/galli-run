set -eu
run=scripts/pokhara/run
$run scripts/pokhara/poi.mjs
$run scripts/prepare.mjs
$run scripts/passages-check.mjs --bake
$run scripts/facades.mjs --map
$run src/dressing-layout.js
$run scripts/straits.mjs
# Free roam has no story lane numbers to bake.
$run src/land-use.js
$run src/land-layout.js
$run scripts/shops.mjs
$run scripts/pokhara/terrain.mjs
$run scripts/far-land.mjs
$run scripts/pokhara/cover.mjs
$run scripts/pokhara/range.mjs checks/dem; rm -rf checks/dem
