# Modelling kit for the two-wheelers. Metres, x = rider's left, y up, +z ahead.
# Every call adds one finished piece; `Kit.Q` is the detail level
# (0 the player's bike, 1 traffic nearby, 2 middle distance).
import bpy, bmesh, math, json, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

MATS = ['paint', 'panel', 'chrome', 'polished', 'cast', 'enamel', 'plastic', 'tyre', 'rubber', 'seat', 'piping',
        'headlamp', 'red', 'amber', 'decal', 'badge', 'disc', 'gold', 'mirror', 'steel', 'skin', 'shirt', 'helmet',
        'trousers', 'visor', 'dark', 'finned', 'drl', 'screen', 'pillion', 'shawl', 'topi', 'case', 'rack']
M = {n: i for i, n in enumerate(MATS)}
PARTS = ['body', 'fork', 'wheel_F', 'wheel_R', 'kickstand']
pi, sin, cos = math.pi, math.sin, math.cos
RECTS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'decals.json')))


def smooth(points, n, closed=False):
    """n points along a centripetal Catmull-Rom curve through `points`."""
    p = np.array(points, float)
    if len(p) == 2 and not closed:
        return p[0] + (p[1] - p[0]) * np.linspace(0, 1, n)[:, None]
    if closed:
        p = np.vstack([p[-1], p, p[0], p[1]])
    else:
        p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    k = np.concatenate([[0], np.cumsum(np.maximum(1e-6, np.linalg.norm(np.diff(p[:, :3], axis=0), axis=1)) ** .5)])
    out = []
    for t in np.linspace(k[1], k[-2], n, endpoint=not closed):
        i = min(len(p) - 3, max(1, np.searchsorted(k, t, 'right') - 1))
        a = [p[i - 1 + j] for j in range(4)]
        q = [k[i - 1 + j] for j in range(4)]
        L = lambda u, v, x, y: ((y - t) * u + (t - x) * v) / (y - x)
        b1, b2, b3 = L(a[0], a[1], q[0], q[1]), L(a[1], a[2], q[1], q[2]), L(a[2], a[3], q[2], q[3])
        c1, c2 = L(b1, b2, q[0], q[2]), L(b2, b3, q[1], q[3])
        out.append(L(c1, c2, q[1], q[2]))
    return np.array(out)


def table(keys, x):
    """Monotone cubic through rows (x, a, b, ...)."""
    k = np.array(sorted(keys), float)
    X, Y = k[:, 0], k[:, 1:]
    h = np.diff(X)[:, None]
    d = np.diff(Y, axis=0) / h
    m = np.zeros_like(Y)
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(X) - 1):
        same = d[i - 1] * d[i] > 0
        w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        with np.errstate(divide='ignore', invalid='ignore'):
            m[i] = np.where(same, (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]), 0)
    x = float(np.clip(x, X[0], X[-1]))
    i = min(len(X) - 2, max(0, np.searchsorted(X, x, 'right') - 1))
    t = (x - X[i]) / h[i][0]
    return ((1 + 2 * t) * (1 - t) ** 2 * Y[i] + t * (1 - t) ** 2 * h[i] * m[i]
            + t * t * (3 - 2 * t) * Y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1])


def rounded(points, r, n=4):
    """Round the corners of a polygon; r may be a list."""
    out, c = [], len(points)
    for i in range(c):
        p, a, b = (np.array(points[j % c], float) for j in (i, i - 1, i + 1))
        R = r[i] if hasattr(r, '__len__') else r
        u, v = a - p, b - p
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        d = min(R, lu * .48, lv * .48)
        s, e = p + u / lu * d, p + v / lv * d
        for t in np.linspace(0, 1, n):
            out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * p + t * t * e))
    return out


def circle(cy, cz, r, n=24):
    return [(cy + r * sin(2 * pi * i / n), cz + r * cos(2 * pi * i / n)) for i in range(n)]


def outward(verts, faces):
    """Turn a piece whose faces look inwards; flat pictures keep the order they were given."""
    v = np.array([tuple(p) for p in verts], float)
    v -= v.mean(0)
    vol = sum(float(np.cross(v[list(p[1:-1])] - v[p[0]], v[list(p[2:])] - v[p[0]]).sum(0) @ v[p[0]]) for p in faces)
    return [tuple(p)[::-1] for p in faces] if vol < -1e-9 else faces


def thin(p, r, tol):
    """Drop path points a straight run would miss by less than tol."""
    keep = {0, len(p) - 1}
    todo = [(0, len(p) - 1)]
    while todo:
        a, b = todo.pop()
        if b - a < 2:
            continue
        d = p[b] - p[a]
        q = p[a + 1:b] - p[a]
        t = np.clip(q @ d / max(1e-12, d @ d), 0, 1)
        e = np.linalg.norm(q - t[:, None] * d, axis=1) + np.abs(r[a + 1:b] - (r[a] + (r[b] - r[a]) * t))
        i = int(np.argmax(e))
        if e[i] > tol:
            keep.add(a + 1 + i)
            todo += [(a, a + 1 + i), (a + 1 + i, b)]
    return sorted(keep)


class Kit:
    plain = False
    tilt = None      # (rotation, origin) for pieces built upright and then leant

    def lean(self, degrees, at):
        """Lean everything that follows forward about the x axis through `at`; no arguments to stop."""
        a = math.radians(degrees)
        self.tilt = (np.array([[1, 0, 0], [0, cos(a), -sin(a)], [0, sin(a), cos(a)]]), np.array(at, float))

    def __init__(self, name, Q):
        # Level 3 is what `distant` builds.
        self.name, self.Q, self.far, self.pieces, self.part, self.flip = name, min(Q, 2), Q == 3, [], 'body', 1

    # -- plumbing ---------------------------------------------------------
    def n(self, hero, low=3):
        return max(low, int(round(hero * [1, .42, .2][self.Q])))

    def round(self, r, most):
        """Sides a circle of radius r needs before its corners show."""
        tol = [.0006, .0034, .012][self.Q]
        need = pi / math.acos(max(-.5, 1 - tol / max(r, tol)))
        return int(max([6, 4, 3][self.Q], min(most, math.ceil(need))))

    def put(self, verts, faces, mat, sharp=38, bevel=0, seg=2, sub=0, uv=None, weighted=False, turn=True):
        if self.tilt is not None:
            R, at = self.tilt
            verts = [R @ np.array(tuple(p), float) + at for p in verts]
        if turn:
            faces = outward(verts, faces)
        if self.Q:
            # What nobody can make out at that distance is left away.
            v = np.array([tuple(p) for p in verts], float)
            if np.linalg.norm(v.max(0) - v.min(0)) < [0, .034, 0 if self.plain else .11][self.Q]:
                return
        me = bpy.data.meshes.new('p')
        me.from_pydata([tuple(map(float, v)) for v in verts], [], [list(map(int, f)) for f in faces])
        if uv is not None:
            lay = me.uv_layers.new(name='uv')
            for l in me.loops:
                lay.data[l.index].uv = uv[l.vertex_index]
        me.validate()
        ob = bpy.data.objects.new('p', me)
        bpy.context.scene.collection.objects.link(ob)
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        if sub and self.Q < 2:
            m = ob.modifiers.new('s', 'SUBSURF')
            m.levels = m.render_levels = max(1, sub - self.Q)
        if bevel and self.Q < 2:
            m = ob.modifiers.new('b', 'BEVEL')
            m.width, m.segments, m.limit_method, m.angle_limit = bevel, (1 if bevel < .007 else min(seg, 2) if bevel < .013 else 3) if self.Q == 0 else 1, 'ANGLE', math.radians(32)
            m.harden_normals = False
            weighted = True
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        done = bpy.data.meshes.new_from_object(ev)
        done.set_sharp_from_angle(angle=math.radians(sharp if not (bevel and self.Q < 2) else 62))
        if weighted:
            ob2 = bpy.data.objects.new('w', done)
            bpy.context.scene.collection.objects.link(ob2)
            w = ob2.modifiers.new('w', 'WEIGHTED_NORMAL')
            w.keep_sharp, w.weight = True, 80
            done = bpy.data.meshes.new_from_object(ob2.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            bpy.data.objects.remove(ob2)
        self.take(done, mat)
        bpy.data.objects.remove(ob)
        bpy.data.meshes.remove(done)

    def take(self, me, mat):
        me.calc_loop_triangles()
        nt = len(me.loop_triangles)
        if not nt:
            return
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get('co', co)
        co = co.reshape(-1, 3)
        lv = np.empty(len(me.loops), np.int32)
        me.loops.foreach_get('vertex_index', lv)
        nr = np.empty(len(me.loops) * 3, np.float32)
        me.corner_normals.foreach_get('vector', nr)
        nr = nr.reshape(-1, 3)
        tl = np.empty(nt * 3, np.int32)
        me.loop_triangles.foreach_get('loops', tl)
        uv = np.zeros((len(me.loops), 2), np.float32)
        if me.uv_layers:
            u = np.empty(len(me.loops) * 2, np.float32)
            me.uv_layers[0].data.foreach_get('uv', u)
            uv = u.reshape(-1, 2)
        P, N, U = co[lv[tl]].copy(), nr[tl].copy(), uv[tl].copy()
        if self.flip < 0:
            P[:, 0] *= -1
            N[:, 0] *= -1
            order = np.arange(len(P)).reshape(-1, 3)[:, ::-1].ravel()
            P, N, U = P[order], N[order], U[order]
        self.pieces.append((M[mat], PARTS.index(self.part), P, N, U))

    def both(self, make):
        for s in (1, -1):
            self.flip = s
            make(s)
        self.flip = 1

    def grid(self, rows, mat, close=False, caps=False, uv=None, **k):
        """Skin a list of rings (each a list of points)."""
        a, b = len(rows), len(rows[0])
        v = [p for r in rows for p in r]
        f = []
        for i in range(a - 1):
            for j in range(b if close else b - 1):
                j2 = (j + 1) % b
                f.append((i * b + j, i * b + j2, (i + 1) * b + j2, (i + 1) * b + j))
        if caps:
            f.append(tuple(range(b - 1, -1, -1)))
            f.append(tuple((a - 1) * b + j for j in range(b)))
        self.put(v, f, mat, uv=uv, **k)

    # -- shapes -----------------------------------------------------------
    def spin(self, profile, at, mat, axis=(1, 0, 0), n=32, uv=False, sharp=34, squash=1, arc=None):
        """Revolve (radius, along) pairs round an axis through `at`."""
        n = self.round(max(r for r, _ in profile), n)
        w = Vector(axis).normalized()
        u = Vector((0, 0, 1)) if abs(w.z) < .9 else Vector((0, 1, 0))
        u = (u - w * u.dot(w)).normalized()
        t = w.cross(u)
        if self.Q == 2 and len(profile) > 6:
            profile = profile[::2] + ([profile[-1]] if len(profile) % 2 == 0 else [])
        rows, coords = [], []
        a0, a1 = arc or (0, 2 * pi)
        steps = n + 1
        for i in range(steps):
            a = a0 + (a1 - a0) * i / n
            d = u * cos(a) + t * sin(a) * squash
            rows.append([tuple(Vector(at) + d * r + w * h) for r, h in profile])
            coords += [(i / n, j / (len(profile) - 1)) for j in range(len(profile))]
        # Weld the seam unless texture coordinates have to wrap there.
        if not uv and not arc:
            rows = rows[:-1]
            b = len(profile)
            v = [p for r in rows for p in r]
            f = [(i * b + j, i * b + j + 1, ((i + 1) % n) * b + j + 1, ((i + 1) % n) * b + j) for i in range(n) for j in range(b - 1)]
            self.put(v, f, mat, sharp=sharp)
        else:
            f = [(i * len(profile) + j, i * len(profile) + j + 1, (i + 1) * len(profile) + j + 1, (i + 1) * len(profile) + j)
                 for i in range(n) for j in range(len(profile) - 1)]
            self.put([p for r in rows for p in r], f, mat, sharp=sharp, uv=coords if uv else None)

    def tube(self, path, r, mat, n=12, m=10, caps=True, bend=True, squash=1):
        """A bent pipe. r is a radius or a list along the path."""
        p = smooth(path, 2 if len(path) == 2 and not hasattr(r, '__len__') else max(n, 12) * 2) if bend else np.array(path, float)
        m = self.round(float(np.max(r)), m)
        c = len(p)
        if hasattr(r, '__len__'):
            r = np.interp(np.linspace(0, 1, c), np.linspace(0, 1, len(r)), r)
        else:
            r = np.full(c, r)
        if bend:
            keep = thin(p, r, [.0007, .0045, .014][self.Q])
            p, r, c = p[keep], r[keep], len(keep)
        e = np.diff(p, axis=0)
        e /= np.maximum(1e-9, np.linalg.norm(e, axis=1))[:, None]
        t = np.vstack([e[:1], e[:-1] + e[1:], e[-1:]])
        t /= np.linalg.norm(t, axis=1)[:, None]
        ref = np.array([1., 0, 0]) if abs(t[0][0]) < .8 else np.array([0, 1., 0])
        u = np.cross(t[0], ref)
        u /= np.linalg.norm(u)
        rows = []
        for i in range(c):
            u = u - t[i] * u.dot(t[i])
            u /= np.linalg.norm(u)
            v = np.cross(t[i], u)
            rows.append([p[i] + (u * cos(2 * pi * j / m) * squash + v * sin(2 * pi * j / m)) * r[i] for j in range(m)])
        self.grid(rows, mat, close=True, caps=caps, sharp=50)

    def coil(self, a, b, R, r, turns, mat):
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        u = np.cross(d, [1., 0, 0])
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        n = turns * [10, 5, 3][self.Q]
        path = [a + (b - a) * i / n + (u * cos(2 * pi * turns * i / n) + v * sin(2 * pi * turns * i / n)) * R for i in range(n + 1)]
        q, self.Q = self.Q, self.Q
        self.tube(path, r, mat, m=4 if q == 0 else 3, bend=False)

    def plate(self, outline, x0, x1, mat, bevel=.004, seg=2, dome=0, at=None, inset=0):
        """Extrude a (y, z) outline sideways from x0 to x1 (x1 is the visible face)."""
        o = list(outline)
        area = sum(o[i][1] * o[(i + 1) % len(o)][0] - o[(i + 1) % len(o)][1] * o[i][0] for i in range(len(o)))
        if (area > 0) != (x1 < x0):
            o = o[::-1]
        c = np.mean(o, axis=0)
        n = len(o)
        rows = [[(x0, y, z) for y, z in o], [(x1, y, z) for y, z in o]]
        v = rows[0] + rows[1]
        f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n - 1, -1, -1))]
        if dome and self.Q < 2:
            for k, (s, h) in enumerate([(.80, .55), (.42, .93)]):
                v += [(x1 + (x1 - x0) / abs(x1 - x0) * dome * h, c[0] + (y - c[0]) * s, c[1] + (z - c[1]) * s) for y, z in o]
                b0, b1 = (k + 1) * n, (k + 2) * n
                f += [(b0 + i, b0 + (i + 1) % n, b1 + (i + 1) % n, b1 + i) for i in range(n)]
            f.append(tuple(3 * n + i for i in range(n)))
        else:
            f.append(tuple(n + i for i in range(n)))
        self.put(v, f, mat, bevel=bevel, seg=seg)

    def box(self, at, size, mat, bevel=.004, seg=2, rx=0, rz=0, ry=0, uv=None):
        from mathutils import Euler
        q = Euler((rx, ry, rz)).to_matrix()
        s = [Vector((x, y, z)) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]
        v = [Vector(at) + q @ Vector((p.x * size[0], p.y * size[1], p.z * size[2])) for p in s]
        f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        self.put(v, f, mat, bevel=min(bevel, min(size) * .45), seg=seg)

    def blob(self, at, size, mat, n=20, m=12, p=2):
        """Superellipsoid."""
        n, m = self.n(n, 6), self.n(m, 4)
        g = lambda c: math.copysign(abs(c) ** (2 / p), c)
        rows = [[(at[0] + size[0] * g(cos(b)) * g(sin(a)), at[1] + size[1] * g(sin(b)), at[2] + size[2] * g(cos(b)) * g(cos(a)))
                 for a in [2 * pi * i / n for i in range(n)]] for b in [pi * (j / m - .5) * .998 for j in range(m + 1)]]
        self.grid(rows, mat, close=True, caps=True, sharp=70)

    def fin(self, y, h, w, d, cz, r, mat):
        """A cooling fin: a thin rounded plate whose faces run dark towards the barrel."""
        c = 4 if self.Q == 0 else 2
        o = rounded([(-d, -w), (-d, w), (d, w), (d, -w)], r, c)
        i = [(z * .66, x * .66) for z, x in o]
        n = len(o)
        v = [(x, yy, cz + z) for yy, ring in ((y, i), (y, o), (y + h, o), (y + h, i)) for z, x in ring]
        self.put(v, [(e * n + j, e * n + (j + 1) % n, (e + 1) * n + (j + 1) % n, (e + 1) * n + j) for e in range(4 if False else 3) for j in range(n)] + [(3 * n + j, 3 * n + (j + 1) % n, (j + 1) % n, j) for j in range(n)], mat, sharp=30)

    def bolt(self, at, axis=(1, 0, 0), r=.007, h=.006, mat='steel'):
        if self.Q:
            return
        a = Vector(axis).normalized()
        self.spin([(r * 1.35, 0), (r * 1.35, h * .3), (r, h * .3), (r, h * .85), (r * .8, h), (0, h)], Vector(at), mat, axis=a, n=6, sharp=20)

    def fender(self, at, R, half, drop, a0, a1, mat, n=44, m=14, p=2.6, tip=(.9, .9), lip=.004, taper=None):
        """A pressed-steel mudguard round the axle; angles in degrees from straight ahead, upwards."""
        n, m = self.n(n * .7, 6), self.n(m * .75, 4)
        g = lambda c, q: math.copysign(abs(c) ** (2 / q), c)
        rows, uvs = [], []
        th = .0028
        for i in range(n + 1):
            t = i / n
            a = math.radians(a0 + (a1 - a0) * t)
            # Rounded tongue at both ends: the skirt pulls in over the last bit.
            e = min(1, (1 - (1 - min(1, t / .09)) ** 2) ** .5 + .0) if tip[0] < 1 else 1
            f = min(1, (1 - (1 - min(1, (1 - t) / .09)) ** 2) ** .5) if tip[1] < 1 else 1
            k = max(.001, min(e + (1 - e) * tip[0], f + (1 - f) * tip[1]))
            wide = half * (taper(t) if taper else 1)
            ring = []
            for side, off in ((1, 0), (-1, th)):
                for j in range(m + 1):
                    b = (j / m - .5) * pi * side
                    x = (wide - off) * g(sin(b), p) * k
                    r = R - off - drop * k * (1 - g(cos(b), p))
                    # Rolled bead on the edge.
                    if side > 0 and j in (0, m):
                        x += math.copysign(lip, x)
                    ring.append((x, at[1] + r * sin(a), at[2] + r * cos(a)))
                    uvs.append((t, j / m if side > 0 else 0))
            rows.append(ring)
        self.grid(rows, mat, close=True, caps=True, sharp=50, uv=uvs)

    def loft(self, keys, mat, axis='z', n=40, m=36, p=(2.4, 2.8), ends=True, uv=None, hold=False):
        """Body lofted along z. keys: (z, top, bottom, half width, height of the widest line 0..1).
        Returns surface(t, a) for things laid on it."""
        z0, z1 = min(k[0] for k in keys), max(k[0] for k in keys)
        g = lambda c, q: math.copysign(abs(c) ** (2 / q), c)

        def surface(t, a):
            z = z0 + (z1 - z0) * t
            top, bot, w, mid = table(keys, z)
            c = bot + (top - bot) * mid
            q = p[0] if sin(a) > 0 else p[1]
            return np.array([w * g(cos(a), q), c + (top - c if sin(a) > 0 else c - bot) * g(sin(a), q), z])
        n, m = self.n(n * .68, 6), 4 * round(self.n(m * .74, 8) / 4)
        # Pack rings towards both ends, where the body curls in.
        ts = [(1 - cos(pi * i / n)) / 2 * .5 + .5 * i / n for i in range(n + 1)]
        rows = []
        for t in ts:
            ring = [surface(t, 2 * pi * j / m) for j in range(m)]
            rows.append(ring)
        if hold:
            return surface
        if not uv:
            self.grid(rows, mat, close=True, caps=True, sharp=60)
            return surface
        m -= m % 4
        for s in (1, -1):
            turn = [(-pi / 2 + pi * j / (m // 2)) if s > 0 else (pi / 2 + pi * j / (m // 2)) for j in range(m // 2 + 1)]
            half = [[surface(t, a) for a in turn] for t in ts]
            for r in half:
                r[0][0] = r[-1][0] = 0
            self.grid(half, mat, sharp=60, uv=[uv(q, s) for r in half for q in r])
        return surface

    def pad(self, surface, t, a, size, lift, mat, tilt=0, p=2.6, ribs=0, n=22, side=1, edge=.22, uv=None):
        """A cushion or badge following a lofted surface: centre (t, a), half sizes in t and radians."""
        n = self.n(n, 6)
        f = lambda T, A: np.array(surface(T, A)) * np.array([side, 1, 1])
        rows, uvs = [], []
        for i in range(n + 1):
            row = []
            for j in range(n + 1):
                x, y = i / n * 2 - 1, j / n * 2 - 1
                # Square grid to a superellipse, concentric.
                m = max(abs(x), abs(y), 1e-6)
                L = max(1e-6, (abs(x / m) ** p + abs(y / m) ** p) ** (1 / p))
                X, Y = x / L, y / L
                r = m
                u, v = X * cos(tilt) - Y * sin(tilt), X * sin(tilt) + Y * cos(tilt)
                T, A = t + u * size[0], a + v * size[1]
                q = f(T, A)
                nr = np.cross(f(T + .004, A) - f(T - .004, A), f(T, A + .01) - f(T, A - .01))
                nr /= max(1e-9, np.linalg.norm(nr))
                if nr[0] * side < 0:
                    nr = -nr
                h = lift * min(1, max(0, (1 - r) / edge)) ** .5
                if ribs and r < .72:
                    h -= lift * .45 * (.5 + .5 * cos(Y * ribs * pi)) * min(1, (.72 - r) / .1)
                row.append(q + nr * (h - .0012 * (r > .995)))
                uvs.append((.5 + .5 * X, .5 + .5 * Y))
            rows.append(row)
        if side < 0:
            rows = rows[::-1]
            uvs = [uvs[(n - i) * (n + 1) + j] for i in range(n + 1) for j in range(n + 1)]
        # Outward faces.
        e1, e2 = np.array(rows[n // 2 + 1][n // 2]) - rows[n // 2][n // 2], np.array(rows[n // 2][n // 2 + 1]) - rows[n // 2][n // 2]
        if np.cross(e2, e1)[0] * side < 0:
            rows = [r[::-1] for r in rows]
            uvs = [uvs[i * (n + 1) + n - j] for i in range(n + 1) for j in range(n + 1)]
        self.grid(rows, mat, sharp=70, uv=[self.rect(uv, *c) for c in uvs] if uv else None)

    def rect(self, name, u, v):
        """Place (0..1, 0..1, v up) inside a named picture of the decal sheet."""
        x, y, w, h = RECTS['rects'][name]
        S, H = RECTS['size']
        return ((x + 1 + u * (w - 2)) / S, (y + 1 + (1 - v) * (h - 2)) / H)

    def lens(self, at, w, h, mat='headlamp', r=.02, dome=.012, tilt=0):
        """A rounded rectangular lamp glass facing +z (or -z for a negative dome)."""
        o = rounded([(-h, -w), (-h, w), (h, w), (h, -w)], r, 4 if self.Q == 0 else 2)
        n, v, uv, f = len(o), [], [], []
        for i, (q, d) in enumerate(((1, 0), (.93, .55), (.6, .9), (.05, 1))):
            for j, (y, x) in enumerate(o):
                v.append((at[0] + x * q, at[1] + y * q, at[2] + dome * d + tilt * y * q))
                uv.append((j / n, i / 3))
        for i in range(3):
            f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
        f.append(tuple(3 * n + j for j in range(n)))
        self.put(v, f[::1] if dome > 0 else [q[::-1] for q in f], mat, uv=uv, sharp=50, turn=False)

    def quad(self, a, b, c, d, name, mat='decal', turned=False):
        """Flat picture: a lower left, b lower right, c upper right, d upper left, seen from the front."""
        self.put([a, b, c, d], [(3, 2, 1, 0) if turned else (0, 1, 2, 3)], mat, uv=[self.rect(name, *q) for q in ((0, 0), (1, 0), (1, 1), (0, 1))])

    # -- assemblies -------------------------------------------------------
    def spoked(self, z, r, tyre, rim, hub, spokes=36, name='wheel_F', knobs=0, black=False, block='road'):
        """Laced wheel. tyre = (half width, height), rim = (half width, depth), hub = (radius, half width)."""
        self.part = name
        at = (0, r, z)
        self.tyre(at, r, tyre, knobs)
        b = r - tyre[1]
        w, d = rim
        m = 'enamel' if black else 'chrome'
        self.spin([(b + .004, -w), (b + .008, -w - .002), (b + .009, -w + .003), (b - .002, -w + .006), (b - d, -w * .52), (b - d - .003, 0), (b - d, w * .52),
                   (b - .002, w - .006), (b + .009, w - .003), (b + .008, w + .002), (b + .004, w)], at, m, n=56, sharp=40)
        R, h = hub
        self.spin([(.012, -h - .012), (.02, -h - .012), (.022, -h), (R, -h), (R, -h + .006), (R * .62, -h + .011), (R * .5, 0), (R * .62, h - .011), (R, h - .006), (R, h), (.022, h), (.02, h + .012), (.012, h + .012)],
                  at, 'cast', n=28, sharp=30)
        self.lace(at, b - d - .001, R * .9, h - .003, spokes if self.Q < 2 else 12)

    def lace(self, at, r1, r0, h, count):
        """Crossed spokes from the hub flanges to the rim, as thin rods."""
        k = 4 if self.Q == 0 else 3
        v, f = [], []
        for i in range(count):
            s = 1 if i % 2 else -1
            a = 2 * pi * i / count
            b = a + (1 if (i // 2) % 2 else -1) * (.62 if self.Q < 2 else .3)
            p = np.array([s * h, at[1] + r0 * sin(b), at[2] + r0 * cos(b)])
            q = np.array([s * .006, at[1] + r1 * sin(a), at[2] + r1 * cos(a)])
            d = (q - p) / np.linalg.norm(q - p)
            u = np.cross(d, [1., 0, 0])
            u /= np.linalg.norm(u)
            w = np.cross(d, u)
            o = len(v)
            stops = [(0, .0019), (.9, .0019), (.9, .0036), (1, .0036)] if self.Q == 0 else [(0, .0022), (1, .0022)]
            for t, R in stops:
                v += [p + (q - p) * t + (u * cos(2 * pi * j / k) + w * sin(2 * pi * j / k)) * R for j in range(k)]
            for e in range(len(stops) - 1):
                f += [(o + e * k + j, o + e * k + (j + 1) % k, o + (e + 1) * k + (j + 1) % k, o + (e + 1) * k + j) for j in range(k)]
        self.put(v, f, 'steel', sharp=80, turn=False)

    def tyre(self, at, r, size, knobs=0):
        """uv.x runs round the tyre, uv.y across: the shader cuts the tread and the lettering band."""
        w, h = size
        prof = []
        n = 13 if self.Q == 0 else 9 if self.Q == 1 else 7
        for j in range(n):
            b = (j / (n - 1) - .5) * 2 * 2.18
            # Round crown, bulging wall, bead tucked into the rim.
            x = w * sin(b) * (1 if abs(b) < 1.4 else .985)
            y = r - h * .47 + h * .47 * cos(b) if abs(b) < pi / 2 else r - h * .47 - h * .53 * (abs(b) - pi / 2) / (2.18 - pi / 2) * 1.02
            if abs(b) > 1.9:
                x *= .86
            prof.append((y, x))
        self.spin(prof, at, 'tyre', n=72, uv=True, sharp=70)
        if knobs and self.Q < 2:
            rows = [(-.62, .5), (0, 0), (.62, .5)] if self.Q == 0 else [(-.45, .5), (.45, 0)]
            count = knobs if self.Q == 0 else knobs // 2
            v, f = [], []
            for i in range(count):
                for side, phase in rows:
                    a = 2 * pi * (i + phase) / count
                    da = 2 * pi / count * .29
                    o = len(v)
                    for lift, sc in ((-.004, 1.06), (.0095, .88)):
                        for u, t in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                            b = side + u * .25 * sc
                            R = r - h * .47 + (h * .47 + lift) * cos(b)
                            X = (w + lift) * sin(b)
                            v.append((X, at[1] + R * sin(a + t * da * sc), at[2] + R * cos(a + t * da * sc)))
                    f += [(o + 4, o + 5, o + 6, o + 7)] + [(o + j, o + (j + 1) % 4, o + 4 + (j + 1) % 4, o + 4 + j) for j in range(4)]
            self.put(v, f, 'rubber', sharp=30)

    def rotor(self, x, at, r, inner, mat='disc'):
        """Drilled brake disc; the shader reads its holes from uv."""
        n = self.n(48, 12)
        for side in (1, -1):
            v, uv, f = [], [], []
            for i in range(n):
                a = 2 * pi * i / n
                for R in (inner, r):
                    v.append((x + side * .002, at[1] + R * sin(a), at[2] + R * cos(a)))
                    uv.append((.5 + R * cos(a), .5 + R * sin(a)))
            for i in range(n):
                q = (2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n))
                f.append(q if side < 0 else q[::-1])
            self.put(v, f, mat, uv=uv)
        self.spin([(r, -.002), (r, .002)], (x, at[1], at[2]), 'steel', n=48)

    def shock(self, a, b, R=.026, wire=.0042, turns=9, spring='chrome', can=None):
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        L = np.linalg.norm(d)
        ax = tuple(d / L)
        self.spin([(0, -.012), (R * .55, -.012), (R * .6, .01), (R * 1.12, .014), (R * 1.16, .02), (R * 1.16, .06), (R * 1.05, .064), (0, .064)], a, 'chrome' if spring == 'chrome' else 'enamel', axis=ax, n=20)
        self.spin([(R * .42, .05), (R * .42, L * .96)], a, 'steel', axis=ax, n=12)
        self.spin([(R * .7, L * .55), (R * .72, L * .93), (R * 1.1, L * .93), (R * 1.1, L * .955), (R * .5, L * .96), (R * .5, L + .012), (0, L + .012)], a, 'enamel', axis=ax, n=16)
        if self.Q < 2:
            self.coil(a + d * (.066 / L), a + d * .93, R, wire, turns, spring)
        else:
            self.spin([(R, .06), (R, L * .93)], a, spring, axis=ax, n=16)

    def plug(self, at, axis, r, mat='cast', h=.01):
        self.spin([(r, 0), (r, h * .7), (r * .86, h), (0, h)], at, mat, axis=axis, n=20)

    def distant(self, front, back, rf, rb, tank, seat, engine, bar, tail, pipe=None, paint='paint', lamp=None, width=.05, seatmat='seat'):
        """The whole machine in about 200 triangles. tank, seat, engine, tail: (y0, y1, z0, z1, half width)."""
        def block(b, mat, uv=None):
            y0, y1, z0, z1, w = b
            v = [(x * w, y, z) for x in (-1, 1) for y in (y0, y1) for z in (z0, z1)]
            self.put(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, sharp=20)
        self.plain = True
        for part, z, r in (('wheel_F', front, rf), ('wheel_R', back, rb)):
            self.part = part
            n = 10
            rings = [[(x, r + R * sin(2 * pi * i / n), z + R * cos(2 * pi * i / n)) for i in range(n)] for x, R in ((-width, r - .03), (0, r), (width, r - .03), (0, r - .085), (-width, r - .03))]
            self.grid(rings, 'tyre', close=True, turn=False)
        self.part = 'fork'
        for s in (-.09, .09):
            self.put([(s - .025, rf, front - .02), (s + .025, rf, front - .02), (s + .025, bar[0] - .04, bar[1] + .1), (s - .025, bar[0] - .04, bar[1] + .1), (s, rf, front - .07), (s, bar[0] - .04, bar[1] + .05)],
                     [(0, 1, 2, 3), (1, 4, 5, 2), (4, 0, 3, 5)], 'enamel')
        block((bar[0] - .014, bar[0] + .014, bar[1] - .014, bar[1] + .014, .36), 'plastic')
        if lamp:
            block(lamp, 'enamel')
        self.part = 'body'
        block(tank, paint); block(seat, seatmat); block(engine, 'cast'); block(tail, paint)
        block((rb + .02, rb + .07, back, engine[2] + .05, .08), 'enamel')
        self.put([(0, tank[0], tank[3] - .1), (0, tank[0] + .06, tank[3]), (0, engine[0], engine[3] + .04), (0, engine[0], engine[3])], [(0, 1, 2, 3)], 'enamel', turn=False)
        if pipe:
            a, b, r = pipe
            self.tube([a, b], r, 'chrome', m=4, bend=False)
        return self

    # -- output -----------------------------------------------------------
    def bake(self, rays=40, reach=.42):
        """Weld, then light each vertex by how much open sky it sees."""
        mat = np.concatenate([np.full(len(p[2]), p[0], np.uint8) for p in self.pieces])
        part = np.concatenate([np.full(len(p[2]), p[1], np.uint8) for p in self.pieces])
        P, N, U = (np.concatenate([p[i] for p in self.pieces]) for i in (2, 3, 4))
        # Halves meet on the centre line with one normal.
        mid = (np.abs(P[:, 0]) < 1e-5) & (mat == M['badge'])
        N[mid, 0] = 0
        N[mid] /= np.maximum(1e-6, np.linalg.norm(N[mid], axis=1))[:, None]
        # Drop slivers that rounding would collapse anyway.
        T = P.reshape(-1, 3, 3)
        keep = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) > 2e-9
        keep = np.repeat(keep, 3)
        P, N, U, mat, part = P[keep], N[keep], U[keep], mat[keep], part[keep]
        key = np.column_stack([np.round(P * 1e4), np.round(N * 90), np.round(U * 4096), mat, part]).astype(np.int32)
        _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
        index = index.reshape(-1).astype(np.int32)
        P, N, U, mat, part = P[first], N[first], U[first], mat[first], part[first]
        tri = index.reshape(-1, 3)
        ao = np.ones(len(P), np.float32)
        g = np.random.default_rng(5)
        k = np.arange(rays) + .5
        ph, rr = k * pi * (3 - 5 ** .5), np.sqrt(k / rays)
        dirs = np.column_stack([rr * np.cos(ph), rr * np.sin(ph), np.sqrt(1 - rr * rr)])
        turning = np.isin(part, (2, 3))
        for group, others in [(turning, turning), (~turning, np.ones(len(P), bool))]:
            if not group.any():
                continue
            t = tri[(others & (mat != M['decal']))[tri].all(axis=1)]
            tree = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], t.tolist(), all_triangles=True)
            for i in np.nonzero(group)[0]:
                n = Vector(N[i].tolist()).normalized()
                u = n.orthogonal().normalized()
                w = n.cross(u)
                o = Vector(P[i].tolist()) + n * .0022
                shut = 0
                for a, b, c in dirs:
                    hit = tree.ray_cast(o, u * a + w * b + n * c, reach)
                    if hit[0] is not None:
                        shut += 1 - (hit[3] / reach) ** .7 * .8
                ao[i] = 1 - shut / rays
        self.high = np.where(np.isin(part, (2, 3)), .30, P[:, 1])
        self.data = dict(P=P, N=N, U=U, mat=mat, part=part, ao=ao, tri=tri)
        return self.data

    def save(self, path):
        d = self.data
        head = dict(name=self.name, q=3 if self.far else self.Q, v=len(d['P']), t=len(d['tri']))
        blob = b''.join([d['P'].astype('<f4').tobytes(), d['N'].astype('<f4').tobytes(), d['U'].astype('<f4').tobytes(),
                         np.column_stack([d['mat'], d['part'], np.round(d['ao'] * 255).astype(np.uint8), np.clip(np.round(self.high * 180), 0, 255).astype(np.uint8)]).astype(np.uint8).tobytes(),
                         d['tri'].astype('<u4').tobytes()])
        h = json.dumps(head).encode()
        h += b' ' * (-(len(h) + 4) % 4)
        open(path + '.mesh', 'wb').write(len(h).to_bytes(4, 'little') + h + blob)
        print(self.name, self.Q, len(d['tri']), 'triangles', len(d['P']), 'vertices', flush=True)
