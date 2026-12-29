# Runs a bike's script without Blender: finds mistakes and counts triangles in a second.
import sys, types, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
class Vector(np.ndarray):
    def __new__(c, v): return np.asarray(v, float).view(c)
    x = property(lambda s: float(s[0])); y = property(lambda s: float(s[1])); z = property(lambda s: float(s[2]))
    def normalized(s): return s / np.linalg.norm(s)
    def dot(s, o): return float(np.dot(s, o))
    def cross(s, o): return Vector(np.cross(s, o))
class Euler:
    def __init__(s, r): s.r = r
    def to_matrix(s):
        c = [math.cos(v) for v in s.r]; n = [math.sin(v) for v in s.r]
        return (np.array([[c[2], -n[2], 0], [n[2], c[2], 0], [0, 0, 1]]) @ np.array([[c[1], 0, n[1]], [0, 1, 0], [-n[1], 0, c[1]]]) @ np.array([[1, 0, 0], [0, c[0], -n[0]], [0, n[0], c[0]]])).view(Vector)
for n in ('bpy', 'bmesh'): sys.modules[n] = types.ModuleType(n)
mu = sys.modules['mathutils'] = types.ModuleType('mathutils'); mu.Vector, mu.Euler = Vector, Euler
bv = sys.modules['mathutils.bvhtree'] = types.ModuleType('b'); bv.BVHTree = None
import kit, importlib
for name in sys.argv[1:]:
    for q in (0, 1, 2, 3):
        k = kit.Kit(name, q); wrong = set(); line = {}; count = {}; box = []
        def put(v, f, mat, sharp=38, bevel=0, seg=2, sub=0, uv=None, weighted=False, turn=True):
            if k.tilt is not None: v = [k.tilt[0] @ np.array(tuple(p), float) + k.tilt[1] for p in v]
            f = kit.outward(v, f) if turn else f; v = np.array([tuple(p) for p in v], float)
            assert np.isfinite(v).all(), mat
            assert uv is None or len(uv) == len(v), ('uv', mat, len(uv), len(v))
            assert max(map(max, f)) < len(v) and mat in kit.M, mat
            c = v.mean(0); vol = sum(np.dot(v[p[0]] - c, np.cross(v[p[i]] - c, v[p[i + 1]] - c)) for p in f for i in range(1, len(p) - 1))
            if q == 0 and vol < -1e-9 and mat != 'decal':
                fr = sys._getframe(1)
                while not fr.f_code.co_filename.endswith(name + '.py'): fr = fr.f_back
                wrong.add((mat, fr.f_lineno))
            t = sum(len(p) - 2 for p in f)
            if bevel and q < 2: t += len(f[-1]) * 2 * (1 if q or bevel < .007 else min(seg, 2) if bevel < .013 else 3)
            fr = sys._getframe(1)
            while not fr.f_code.co_filename.endswith(name + '.py'): fr = fr.f_back
            line[fr.f_lineno] = line.get(fr.f_lineno, 0) + t
            count[mat] = count.get(mat, 0) + t; box.append((v.min(0), v.max(0)))
        k.put = put
        importlib.import_module(name).build(k)
        lo, hi = np.min([b[0] for b in box], 0), np.max([b[1] for b in box], 0)
        print(name, q, 'about', sum(count.values()), 'triangles; box', lo.round(3), hi.round(3))
        if wrong: print('  inside out:', sorted(wrong, key=lambda w: w[1]))
        if q == 0: print('  ', sorted(count.items(), key=lambda c: -c[1])[:10])
        print('   by line', sorted(line.items(), key=lambda c: -c[1])[:26 if q < 2 else 14])
