"""Bake from the local Copernicus N27 E085 tile. Run from the repo root.
In a disposable venv install numpy scipy tifffile imagecodecs, then run this file.
"""
import json
import subprocess

# An incremental bake for a new, isolated level site when only the previous
# valley raster is available. Run from the root with --platform "place name".
# Keep the other sites, river banks and every distant sample exactly as baked.
def platform(name):
    import math
    import statistics
    import struct
    from pathlib import Path
    points = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
import {places} from './src/places/index.js'
import {valley} from './scripts/load.mjs'
const site=places.find(p=>p.name===process.argv[1])
if(!site||site.draped)throw Error('Expected a level site')
const [x,z]=site.at
const water=valley().shapes.filter(([k,r])=>k===1&&r.length>=100).flatMap(([,r])=>{
  const ps=[]
  for(let i=0;i<r.length;i+=2)if(Math.hypot(r[i]/10-x,r[i+1]/10-z)<800)ps.push([r[i]/10,r[i+1]/10])
  return ps
})
console.log(JSON.stringify({x,z,r:site.radius,water,near:places.filter(p=>p!==site&&!p.draped).map(p=>[...p.at,p.radius])}))
""", name]))
    file = Path('data/terrain.bin')
    src = file.read_bytes()
    w, d, step = 568, 384, 32
    h = []
    delta = memoryview(src)[2*d:].cast('b')
    for j, first in enumerate(struct.unpack_from('<384h', src)):
        h.append(first)
        for v in delta[j*(w-1):(j+1)*(w-1)]:
            h.append(h[-1]+v)

    def coord(k):
        return (k%w*step-4352, k//w*step-5504)

    def distance(k):
        x,z = coord(k)
        return math.hypot(x-points['x'], z-points['z'])

    # Lock all vertices of every grid cell intersecting the platform.
    patch = [k for k in range(w*d) if distance(k)<points['r']+400]
    field, free = [], set()
    for k in patch:
        x,z = coord(k)
        dx,dz = abs(x-points['x']),abs(z-points['z'])
        level = math.hypot(max(0,dx-step),max(0,dz-step)) <= points['r']
        locked = (any(abs(x-u)<=step and abs(z-v)<=step for u,v in points['water']) or
                  any(math.hypot(x-u,z-v)<=r+48 for u,v,r in points['near']))
        if level:
            assert not locked, 'touching sites require the full bake'
            field.append(k)
        elif not locked and distance(k)<points['r']+340:
            free.add(k)
    height = round(statistics.median(h[k] for k in field))
    if all(h[k]==height for k in field):
        print('Already level',name)
        return
    for k in field:
        h[k] = height
    # Relax both triangles against the same 9.7% cap as the full bake.
    # Relax only the three vertices contributing to the excessive grade.
    triangles = [(k,k-1,k+w) for k in patch]+[(k,k+1,k-w) for k in patch]
    for turn in range(1800):
        worst = 0
        for c,a,b in triangles:
            dx,dz = h[a]-h[c], h[b]-h[c]
            norm = math.hypot(dx,dz)
            if norm<=.097*step*32:
                continue
            worst = max(worst,norm)
            excess = (1-.097*step*32/norm)*.29
            if a in free:
                h[a] -= dx*excess
            if b in free:
                h[b] -= dz*excess
            if c in free:
                h[c] += (dx+dz)*excess
        if worst<.0972*step*32:
            break
    h = list(map(round,h))
    grade = max(math.hypot(h[a]-h[c], h[b]-h[c]) for c,a,b in triangles)/(step*32)
    print(name,len(field),'vertices, level',height/32,'m, steepest grade',grade)
    assert grade < .10, 'site too steep for incremental bake'
    file.write_bytes(struct.pack('<384h',*h[::w])+bytes((h[k]-h[k-1])%256 for k in range(w*d) if k%w))

import sys
if len(sys.argv)==3 and sys.argv[1]=='--platform':
    platform(sys.argv[2])
    sys.exit()

import numpy as np
from scipy import ndimage as nd
import tifffile

step = 32
z, x = np.mgrid[-5504:6784:32, -4352:13824:32]
# Point samples (GeoTIFF RasterPixelIsPoint, tie point 85E 28N).
dem = tifffile.imread('research/valley.tif')
rows = (.294 + z/110814.7)*3600
cols = (.309 + x/98627.5)*3600
surface = nd.map_coordinates(dem, (rows, cols), order=1).astype(float)
# Remove rooftop and canopy spikes before smoothing. Opening preserves slopes.
opened = nd.grey_opening(surface, size=5)
low = nd.percentile_filter(surface, 20, size=5)
base = nd.gaussian_filter(.55*opened + .45*low, 108/step)

# Import the actual water rings and platform definitions. The airport radius is
# a streaming bound stretching all the way to Patan. Use its perimeter instead.
metadata = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', '''
import {places} from './src/places/index.js'
import {airport} from './src/places/airport.js'
import {valley} from './scripts/load.mjs'
const field=[]
for(let z=-800;z<3500;z+=16)for(let x=3776;x<6200;x+=16)if(airport.bare(x,z))field.push([x,z])
console.log(JSON.stringify({
  field, sites:places.filter(p=>p!==airport&&!p.draped).map(({at,radius,name})=>[...at,radius,name]),
  water:valley().shapes.filter(([k])=>k===1).map(([,r])=>r)
}))
''']))

def mask(points):
    j, i = np.rint((np.asarray(points).T - [[x.min()], [z.min()]])/step).astype(int)
    result = np.zeros_like(x, bool)
    valid = (j >= 0) & (j < x.shape[1]) & (i >= 0) & (i < x.shape[0])
    result[i[valid], j[valid]] = True
    return result

def soften(d, width):
    t = np.clip(d/width, 0, 1)
    return t*t*(3-2*t)

def distance(area):
    return nd.distance_transform_edt(~area)*step

# Rasterise both banks. Filter along the channel, without averaging in the
# adjacent hills. Small isolated ponds use their own local low water level.
rivers, ponds = [], []
for ring in metadata['water']:
    p = np.reshape(ring, (-1, 2))*.1
    stream = np.ptp(p, axis=0).max() > 350
    for a,b in zip(p, np.roll(p, 1, axis=0)):
        n = int(np.linalg.norm(a-b)/14)+1
        (rivers if stream else ponds).extend(a+(b-a)*t/n for t in range(n))

def water(points, spread, width):
    m = mask(points)
    floor = np.minimum(base, nd.minimum_filter(low, 3))
    def blur(q):
        return nd.gaussian_filter(q, spread/step)
    bed = blur(m*floor)/np.maximum(1e-10, blur(m.astype(float)))
    return bed + (base-bed)*soften(distance(m)-32, width)

base = water(ponds, 70, 90)
base = water(rivers, 280, 210)
# Merge touching grounds so overlapping courtyards share a single datum.
airfield = distance(mask(metadata['field'])) <= 72
platforms = airfield.copy()
sway = None
for u,v,r,name in metadata['sites']:
    disk = np.hypot(x-u, z-v)
    platforms |= disk <= r+48
    if name == 'Swayambhunath':
        # The temple model supplies the entire climb from the eastern stair.
        sway = disk <= r+48
        foot = np.percentile(low[(disk>r) & (disk<r+90)], 25)

groups, count = nd.label(distance(platforms) <= step, np.ones((3,3)))
# Lower sharp ridges first, so a hilltop ground is not left standing above its slopes.
ridge = -np.hypot(*np.mgrid[-1:2,-1:2])*.082*step
for _ in range(150):
    base = nd.grey_erosion(base, structure=ridge)
initial = base.copy()
for i in range(1, count+1):
    area = (groups == i) & platforms
    height = foot if np.any(area & sway) else np.median(initial[area])
    if np.any(area & airfield):
        # The tile slopes down towards the south. A single level at
        # the lower quartile allows room for the rivers on both sides.
        height = np.percentile(initial[area], 25)
    weight = soften(distance(area), 300)
    weight[platforms & ~area] = 1
    base = height + (base-height)*weight

# Project onto grade limits. Each grid triangle has two orthogonal edges.
# Diffuse excess slope into neighbours, holding the platforms fixed.
fixed = base.copy()
# Cut overly steep ridges (mainly beyond the playable boundary) down
# to the lower envelope of cones before the finer relaxation.
cone = -np.hypot(*np.mgrid[-1:2,-1:2])*.082*step
river = distance(mask(rivers)) <= 48
river_cone = cone*.09
for _ in range(150):
    clipped = nd.grey_erosion(base, structure=cone)
    clipped[platforms] = fixed[platforms]
    if np.array_equal(base, clipped):
        break
    base = clipped
# The converse fills steep depressions around the level airfield.
for _ in range(100):
    clipped = nd.grey_dilation(base, structure=cone)
    clipped[river] = nd.grey_dilation(base, structure=river_cone)[river]
    clipped[platforms] = fixed[platforms]
    if np.array_equal(base, clipped):
        break
    base = clipped
limit = np.where(river, .008, .094)*step
for k in range(700):
    if k%10 == 0 and k < 160:
        base = nd.gaussian_filter(base, .52)
        base[platforms] = fixed[platforms]
    if k == 630:
        limit.fill(.097*step)
    for field in (base, base[::-1,::-1]):
        reverse = field is not base
        cap = (limit[::-1,::-1] if reverse else limit)[:-1,1:]
        c = field[:-1,1:]
        dx, dz = field[:-1,:-1]-c, field[1:,1:]-c
        excess = np.maximum(0, 1-cap/np.maximum(.001, np.sqrt(dx*dx+dz*dz)))*.19
        field[:-1,:-1] -= dx*excess
        field[1:,1:] -= dz*excess
        c += (dx+dz)*excess
        base[platforms] = fixed[platforms]

# Relative to the central square. One int16 first sample per row, followed
# by signed byte steps in 1/32 m units. No image decoder at runtime.
h = np.rint(base*32).astype(int)
h -= h[-z.min()//step, -x.min()//step]
diff = np.diff(h, axis=1)
print('range', h.min()/32, h.max()/32, 'delta', diff.min(), diff.max(), 'platforms', count)
assert abs(diff).max() <= 127
with open('data/terrain.bin', 'wb') as f:
    f.write(h[:,0].astype('<i2').tobytes())
    f.write(diff.astype('i1').tobytes())
for p in [(318,-151),(-1835,-990),(-3000,3250),(5400,-4000),(4200,2400),(400,1450),(400,2000),(1585,3627)]:
    print(p, h[mask([p])]/32)
