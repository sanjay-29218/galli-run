"""Bake the measured relief of the mountains (src/range/) from Copernicus GLO-30.

In a venv: pip install numpy tifffile imagecodecs. Then, from the repo root:
  python3 scripts/mountains.py fetch  DIR      # 293 MB of tiles, kept as one mosaic (207 MB)
  python3 scripts/mountains.py grids  DIR CITY # kathmandu or pokhara: int16 grids and what can be seen
Then: node scripts/mountains.mjs DIR CITY      # wavelet packs, see src/range/codec.js
Delete DIR afterwards.

Heights are metres above the city's own zero, x east, z south in the city's own metres. The
earth's curve (with the usual bending of light) is NOT in the grids: the shader adds it.
"""
import json
import os
import sys
import urllib.request
import numpy as np

CITIES = {
    # lon0, lat0, metres per degree, height of zero, then grids [name, cell, x0, z0, w, h, keep-out of the finer grid]
    'kathmandu': dict(lon=85.309, lat=27.706, kx=98627.5, kz=110814.7, zero=1315, eyes=[(-3600, 13000, -4700, 6000), (15, 200, 1600)],
        grids=[['rim', 32, -20480, -20480, 1536, 1280], ['range', 64, -90112, -106496, 3200, 1344], ['far', 256, -126976, -118784, 1136, 704]]),
    'pokhara': dict(lon=83.9685, lat=28.2096, kx=98170.9, kz=110822.8, zero=794.5, eyes=[(-4000, 6000, -4000, 5000), (15, 200, 1600)],
        grids=[['rim', 32, -15360, -15360, 960, 960], ['range', 48, -36864, -55296, 1408, 1536]]),
}

# The radar model rounds the sharpest tips by up to 200 m. Known summits are drawn up to their
# surveyed height, within half a kilometre of the highest point the model has there.
SUMMITS = [(28.2563, 85.5172, 7227), (28.1739, 85.7794, 6966), (28.3925, 85.1272, 7422), (27.9560, 86.3360, 7134),
           (27.9881, 86.9250, 8849), (28.4950, 83.9494, 6993), (28.5181, 83.8061, 7219), (28.5358, 84.1217, 7937),
           (28.5497, 84.5597, 8163), (28.4367, 84.6403, 7893), (28.5956, 83.8203, 8091),
           (28.5850, 83.9900, 7555), (28.5400, 84.0800, 7525), (28.4900, 84.1900, 6983)]


def sharpen(mos):
    mos = np.array(mos)
    for lat, lon, true in SUMMITS:
        i, j = int((29-lat)*3600), int((lon-83)*3600)
        if i+45 > mos.shape[0] or j+45 > mos.shape[1]:
            continue  # a city's own smaller mosaic (scripts/pokhara/range.mjs)
        part = mos[i-22:i+23, j-22:j+23]
        a, b = np.unravel_index(part.argmax(), part.shape)
        i, j = i-22+a, j-22+b
        lack = true-mos[i, j]/7
        v, u = np.mgrid[-18:19, -18:19]
        away = np.hypot(v*30.9, u*27.2)/500
        mos[i-18:i+19, j-18:j+19] += np.rint(7*max(0, lack)*np.clip(1-away, 0, 1)**1.4).astype(np.uint16)
        print(lat, lon, true, 'lacked', round(lack))
    return mos


def fetch(folder):
    import tifffile
    base = 'https://copernicus-dem-30m.s3.amazonaws.com/'
    mos = np.zeros((7201, 14401), np.uint16)  # 83..87 E, 29..27 N, one seventh of a metre
    for a, north in enumerate((28, 27)):
        for b, east in enumerate((83, 84, 85, 86)):
            if (north, east) == (27, 83):
                continue
            n = f'Copernicus_DSM_COG_10_N{north}_00_E0{east}_00_DEM'
            path = f'{folder}/{n}.tif'
            ask = urllib.request.Request(f'{base}{n}/{n}.tif', headers={'User-Agent': 'map-build-script/1.0'})
            with urllib.request.urlopen(ask) as reply, open(path, 'wb') as f:
                f.write(reply.read())
            im = tifffile.imread(path)
            os.remove(path)
            mos[a*3600:(a+1)*3600, b*3600:(b+1)*3600] = np.rint(np.clip(im, 0, 9000)*7)
    mos[-1] = mos[-2]
    mos[:, -1] = mos[:, -2]
    np.save(f'{folder}/mosaic.npy', mos)


def blur(a, sigma):
    if sigma < .3:
        return a
    r = int(3*sigma+1)
    k = np.exp(-np.arange(-r, r+1)**2/(2*sigma*sigma))
    k = (k/k.sum()).astype(np.float32)
    for axis in (0, 1):
        pad = [(r, r) if i == axis else (0, 0) for i in (0, 1)]
        p = np.pad(a, pad, mode='edge')
        out = np.zeros_like(a)
        for i, w in enumerate(k):
            out += w*(p[i:i+a.shape[0]] if axis == 0 else p[:, i:i+a.shape[1]])
        a = out
    return a


def grid(mos, city, cell, x0, z0, w, h):
    lon = city['lon']+(x0+cell*np.arange(w+1))/city['kx']
    lat = city['lat']-(z0+cell*np.arange(h+1))/city['kz']
    u = np.clip((lon-83)*3600, 0, mos.shape[1]-1.001)
    v = np.clip((29-lat)*3600, 0, mos.shape[0]-1.001)
    a, b = int(v.min()), min(mos.shape[0], int(v.max())+2)
    c, d = int(u.min()), min(mos.shape[1], int(u.max())+2)
    part = blur(mos[a:b, c:d].astype(np.float32)/7, .36*cell/30 if cell > 40 else .25)
    v, u = v-a, u-c
    i, j = v.astype(int), u.astype(int)
    f, g = (v-i)[:, None].astype(np.float32), (u-j)[None].astype(np.float32)
    top = part[i][:, j]*(1-g)+part[i][:, j+1]*g
    low = part[i+1][:, j]*(1-g)+part[i+1][:, j+1]*g
    return top*(1-f)+low*f-city['zero']


def seen(city, out, n=1.0):
    """How open each place lies to the eyes: rays from many places and heights over the city,
    walked outwards. 1 in full view, less where a rise of a few milliradians hides it."""
    (xa, xb, za, zb), heights = city['eyes']
    grids = [(g, a) for g, a in out]
    def height(x, z):
        got = np.full(x.shape, -400, np.float32)
        for (name, cell, x0, z0, w, h), a in reversed(grids):
            i, j = np.rint((z-z0)/cell).astype(int), np.rint((x-x0)/cell).astype(int)
            ok = (i >= 0) & (i <= h) & (j >= 0) & (j <= w)
            got[ok] = a[i[ok], j[ok]]
        return got
    views = [np.full(a.shape, 9., np.float32) for _, a in grids]
    spots = [(xa+(xb-xa)*i, za+(zb-za)*j) for i, j in ((0, 0), (1, 0), (0, 1), (1, 1), (.4, .5))]
    dist = [600.]
    while dist[-1] < 215000:
        dist.append(dist[-1]+max(48, dist[-1]*.0032))
    dist = np.array(dist)
    turn = np.arange(0, 2*np.pi, .0022)
    drop = dist**2/(2*6371000*1.15)
    for x, z in spots:
        # Azimuth by distance, once per place; every eye height reads the same table.
        px, pz = x+np.sin(turn)[:, None]*dist, z-np.cos(turn)[:, None]*dist
        table = height(px, pz)-drop
        ground = float(height(np.array([x]), np.array([z]))[0])
        for up in heights:
            angle = (table-ground-up)/dist
            crest = np.maximum.accumulate(angle, axis=1)
            short = crest-angle
            for (g, _), view in zip(grids, views):
                name, cell, x0, z0, w, h = g
                i, j = np.rint((pz-z0)/cell).astype(int), np.rint((px-x0)/cell).astype(int)
                ok = (i >= 0) & (i <= h) & (j >= 0) & (j <= w) & (short < .02)
                np.minimum.at(view, (i[ok], j[ok]), short[ok])
    return views


if __name__ == '__main__':
    job, folder = sys.argv[1:3]
    if job == 'fetch':
        fetch(folder)
    else:
        city = CITIES[sys.argv[3]]
        mos = sharpen(np.load(f'{folder}/mosaic.npy', mmap_mode='r'))
        out = [(g, grid(mos, city, *g[1:])) for g in city['grids']]
        # Slow, and only wanted anew when the grids move.
        masks = [f'{folder}/{sys.argv[3]}-{g[0]}.seen' for g, _ in out]
        views = [None]*len(out) if all(map(os.path.exists, masks)) else seen(city, out)
        for (g, a), view in zip(out, views):
            name, cell, x0, z0, w, h = g
            np.rint(a*4).astype('<i2').tofile(f'{folder}/{sys.argv[3]}-{name}.i16')
            if view is None:
                continue
            # Coarse mask of 16 x 16 cells: the most open place in and around it, 0 hidden, 255 in view.
            m = np.pad(view[:h, :w], ((16, 16), (16, 16)), constant_values=9)
            m = m.reshape((h+32)//16, 16, (w+32)//16, 16).min((1, 3))
            m = np.min([np.roll(m, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)], 0)[1:-1, 1:-1]
            mask = np.rint(255*np.clip(1-m/.006, 0, 1)).astype(np.uint8)
            print(name, a.shape, 'heights', a.min(), a.max(), 'in view', (mask > 0).mean())
            mask.tofile(f'{folder}/{sys.argv[3]}-{name}.seen')
        json.dump([dict(name=g[0], cell=g[1], x0=g[2], z0=g[3], w=g[4], h=g[5]) for g in city['grids']], open(f'{folder}/{sys.argv[3]}.json', 'w'))
