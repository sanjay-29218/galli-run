set -eu
mkdir -p research/osm/pokhara
for lon in 083 084; do
  tile=Copernicus_DSM_COG_10_N28_00_E${lon}_00_DEM
  out=research/osm/pokhara/$lon.tif
  if [ ! -s "$out" ]; then
    curl -fsSL --retry 3 -A map-build-script/1.0 "https://copernicus-dem-30m.s3.amazonaws.com/$tile/$tile.tif" -o "$out.part"
    mv "$out.part" "$out"
  fi
done
