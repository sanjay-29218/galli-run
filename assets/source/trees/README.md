# Kathmandu vegetation

Run `node scripts/trees.mjs` from the repository root. The generator builds all
sprays, flowers and fronds from paths and a seeded random stream. It rasterises
eight azimuths per species from the same procedural meshes as the game. No
photograph or third-party tree mesh is used for the foliage.

The bark tile is a resized WebP of Charlotte Baglioni's
[Japanese Camphor Bark](https://polyhaven.com/a/japanese_camphor_bark)
(Poly Haven, [CC0](https://polyhaven.com/license)). The script downloads the
1K Diffuse JPEG with User-Agent `map-build-script/1.0`, verifies the published
MD5 d7196246d2e0d368f1b983e27b98a582 and converts it in memory. To rebuild
only the foliage offline, pass `--foliage` with the existing bark tile in place.
