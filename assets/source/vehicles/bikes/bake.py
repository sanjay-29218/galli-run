# Blender -b --factory-startup --python bake.py -- <out folder> <levels> <bike>...
import sys, os, time, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
from kit import Kit
a = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(a[0], exist_ok=True)
import json
for name in a[2:]:
    json.dump({'pivots': importlib.import_module(name).PIVOTS}, open(f'{a[0]}/{name}.json', 'w'))
    for q in map(int, a[1].split(',')):
        t = time.time()
        k = Kit(name, q)
        importlib.import_module(name).build(k)
        t1 = time.time()
        k.bake([40, 28, 16, 12][q])
        k.save(f'{a[0]}/{name}-{q}')
        print('  built %.1f s, shaded %.1f s' % (t1 - t, time.time() - t1), flush=True)
