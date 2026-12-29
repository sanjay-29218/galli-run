# Mechanical parts the newer machines share. Each bike still chooses its own sizes,
# angles, metals and layout.
from kit import *


def axis(F, RF, back=.03, rake=27):
    """Points on the fork line: at(y) -> (y, z)."""
    t = math.tan(math.radians(rake))
    return lambda y, off=0.: (y, F - back - (y - RF) * t + off)


def cast_wheel(k, z, r, tyre, rim, name, arms=5, mat='enamel', hub=(.036, .05), twist=.10, stripe=None):
    """Cast alloy wheel with tapering, slightly swept arms."""
    k.part = name
    at = (0, r, z)
    k.tyre(at, r, tyre)
    b, w = r - tyre[1], rim[0]
    d = rim[1]
    k.spin([(b + .005, -w), (b + .010, -w - .003), (b + .010, -w + .004), (b - .002, -w + .008), (b - d, -w * .55), (b - d - .004, 0), (b - d, w * .55), (b - .002, w - .008), (b + .010, w - .004), (b + .010, w + .003), (b + .005, w)], at, mat, n=56, sharp=40)
    if stripe:
        for s in (-1, 1):
            k.spin([(b + .0065, s * (w + .0036)), (b + .0025, s * (w + .0024))], at, stripe, n=56)
    k.spin([(0, -hub[1]), (hub[0], -hub[1]), (hub[0], -hub[1] + .01), (hub[0] * 1.25, -.012), (hub[0] * 1.25, .012), (hub[0], hub[1] - .01), (hub[0], hub[1]), (0, hub[1])], at, mat, n=28, sharp=30)
    for i in range(arms):
        a = 2 * pi * i / arms
        rings = []
        for t in ([0, .25, .6, 1] if k.Q == 0 else [0, 1]):
            R = hub[0] * .95 + (b - d + .004 - hub[0] * .95) * t
            q = a + twist * t
            half = .021 - .010 * sin(t * pi * .8)
            thick = .021 - .008 * t
            o = rounded([(-half, -thick), (half, -thick), (half, thick), (-half, thick)], .006, 3 if k.Q == 0 else 1) if k.Q == 0 else [(-half, -thick), (half, -thick), (half, thick), (-half, thick)]
            rings.append([(x, r + R * sin(q) + u * cos(q), z + R * cos(q) - u * sin(q)) for u, x in o])
        k.grid(rings, mat, close=True, sharp=40)


def brake(k, side, z, r, R, inner, x, carrier='enamel'):
    k.rotor(side * x, (0, r, z), R, inner)
    for i in range(5 if k.Q == 0 else 0):
        a = 2 * pi * i / 5
        k.tube([(side * (x - .004), r + .03 * sin(a), z + .03 * cos(a)), (side * (x - .001), r + inner * 1.03 * sin(a + .3), z + inner * 1.03 * cos(a + .3))], .006, carrier, m=8)


def forks(k, line, RF, F, x=.098, lower=(.026, 'polished'), upper=(.0205, 'chrome'), split=.60, top=.96, gaiter=False, yokes=(.66, .92), yoke='enamel'):
    """lower/upper = (radius, metal). A larger upper radius makes an upside-down fork."""
    def side(s):
        p = lambda y: (x, *line(y))
        k.tube([p(RF - .012), p(split)], lower[0], lower[1], m=18)
        k.tube([p(split - .02), p(top)], upper[0], upper[1], m=18)
        k.blob((x, RF - .004, F - .014), (.024, .032, .034), lower[1], p=2.6)
        k.spin([(0, -.014), (.012, -.014), (.012, .010), (.009, .014), (0, .014)], (x + .028, RF, F), 'steel', n=12)
        if gaiter and k.Q < 2:
            a, b = np.array(p(split - .012)), np.array(p(yokes[0] - .03))
            d = b - a
            L = np.linalg.norm(d)
            n = 12 if k.Q == 0 else 5
            prof = []
            for i in range(n):
                prof += [(.0265, L * i / n), (.034, L * (i + .5) / n)]
            k.spin(prof + [(.0265, L)], a, 'rubber', axis=tuple(d / L), n=20, sharp=20)
        elif lower[0] > upper[0]:
            k.tube([p(split - .012), p(split + .006)], lower[0] + .003, 'plastic', m=18)
    k.both(side)
    for i, y in enumerate(yokes):
        k.box((0, y, line(y)[1] - .02), (2 * x + .052, .028, .072), yoke, .011, rx=.45)


def fork_point(line, x):
    return lambda y, off=0.: (x, *line(y, off))


def handles(k, path, a, b, r=.011, bar='enamel', mirror='oval', stalk=.17, lever='polished', guard=None, blocks=True):
    """path: right half of the bar from the middle outwards, (x, y, z); a, b: grip ends."""
    if path:
        k.tube([(-x, y, z) for x, y, z in path[::-1]] + path, r, bar, n=44, m=14)
    def grip(s):
        A, Bb = np.array(a, float), np.array(b, float)
        L = np.linalg.norm(Bb - A)
        d = (Bb - A) / L
        rib = [(0, 0), (.0195, 0), (.0195, .006)]
        for i in range(8 if k.Q == 0 else 1):
            o = .012 + i * .0125
            rib += [(.0165, o), (.0165, o + .0085), (.0152, o + .0095)]
        rib += [(.0168, L - .006), (.0185, L), (.018, L + .010), (.010, L + .012), (0, L + .012)]
        k.spin(rib, A, 'rubber', axis=tuple(d), n=18, sharp=45)
        yaw = math.atan2(-d[2], d[0])
        k.tube([A - d * .052, A - d * .004], .0195, 'plastic', m=14)
        k.box(A - d * .026 + (0, .006, -.014), (.038, .030, .024), 'plastic', .006, ry=yaw)
        if k.Q == 0:
            k.box(A - d * .026 + (0, .010, -.028), (.013, .008, .006), 'piping', .002, ry=yaw)
        lev = A - d * .038
        k.box(lev + (0, 0, .024), (.028, .020, .032), 'enamel', .005, ry=yaw)
        k.tube([lev + (.006, .001, .038), lev + (.045, .002, .054), lev + d * .11 + (0, .002, .040), lev + d * .155 + (0, .001, .046)], [.0055, .0065, .006, .0055], lever, n=16, m=10, squash=1.35)
        if mirror:
            c = lev + np.array((.075, stalk, -.045))
            k.tube([lev + (0, .008, .010), lev + (.018, stalk * .45, .006), c + (-.02, -.028, .018)], [.0062, .0056, .005], 'enamel', n=16, m=10)
            if mirror == 'round':
                k.spin([(0, -.026), (.022, -.023), (.041, -.013), (.050, -.001), (.0515, .004), (.0485, .006)], c, 'plastic', axis=(.10, .06, -1), n=32)
                k.spin([(.0488, .0042), (0, .0042)], c, 'mirror', axis=(.10, .06, -1), n=28)
            else:
                o = rounded([(-.036, -.062), (-.030, .058), (.034, .068), (.040, -.044)], [.026, .022, .026, .03], 4 if k.Q == 0 else 2)
                m = len(o)
                rings = [[(c[0] + x * q, c[1] + y * q, c[2] + z + x * .12) for y, x in o] for z, q in ((.030, .35), (.022, .78), (.006, 1), (-.004, 1.0), (-.004, .93))]
                k.grid(rings, 'plastic', close=True, sharp=45)
                k.put([(c[0] + x * .93, c[1] + y * .93, c[2] - .0035 + x * .12) for y, x in o], [tuple(range(m))], 'mirror', turn=False)
        if guard:
            g = [A - d * .05 + (0, -.004, .05), A + d * .02 + (0, -.004, .085), A + d * .09 + (0, -.004, .068), Bb + d * .022 + (0, 0, .012)]
            p = smooth(g, 12 if k.Q == 0 else 5)
            rows = []
            for i, q in enumerate(p):
                t = i / (len(p) - 1)
                h = .030 + .016 * sin(pi * min(1, t * 1.2)) - .016 * t
                rows.append([q + (0, h, -.012), q + (0, h * .4, .006), q + (0, -h * .5, .006), q + (0, -h, -.008), q + (0, -h * .5, .001), q + (0, h * .4, .001)])
            k.grid(rows, guard, close=True, caps=True, sharp=50)
    k.both(grip)


def blinker(k, at, root, face=1, body='plastic', shape='oval'):
    """One amber indicator on a stalk; put it in both()."""
    k.tube([root, at], .0075, 'rubber', m=10)
    z = face
    if shape == 'square':
        k.box((at[0] + .02, at[1], at[2]), (.062, .046, .036), body, .008)
        k.box((at[0] + .02, at[1], at[2] + z * .021), (.054, .038, .014), 'amber', .005)
        return
    k.spin([(0, -z * .034), (.012, -z * .031), (.021, -z * .018), (.0245, 0)], at, body, axis=(0, 0, 1), n=20)
    k.spin([(.0245, 0), (.0215, z * .012), (.012, z * .019), (0, z * .021)], at, 'amber', axis=(0, 0, 1), n=20)


def number_plate(k, y, z, w=.20, h=.11, slope=.12, front=False):
    s = 1 if front else -1
    k.box((0, y, z), (w + .012, h + .012, .005), 'plastic', .002, rx=slope)
    a, b = z + s * .0035 - slope * h / 2, z + s * .0035 + slope * h / 2
    X = w / 2 * (1 if front else -1)
    k.quad((-X, y - h / 2, a), (X, y - h / 2, a), (X, y + h / 2, b), (-X, y + h / 2, b), 'plate-a')


def cylinder(k, at, tilt, half=(.080, .084), base=.0, height=.13, fins=8, head=.075, barrel='finned', top='cast', cover='cast', r=.022, square=True):
    """One air-cooled pot, leant forward by `tilt` degrees, with its head and rocker cover."""
    k.lean(tilt, at)
    w, d = half
    if k.Q == 2:
        k.box((0, base + height / 2, 0), (2 * w - .01, height, 2 * d - .01), barrel, 0)
        k.box((0, base + height + head / 2, 0), (2 * w, head, 2 * d), top, 0)
    else:
        k.spin([(min(w, d) * .70, 0), (min(w, d) * .70, height + .01)], (0, base, 0), 'dark', axis=(0, 1, 0), n=20)
        n = fins if k.Q == 0 else max(3, fins // 2)
        for i in range(n):
            k.fin(base + .008 + i * (height - .012) / n, .0040 if k.Q == 0 else .007, w, d, 0, r, barrel)
        k.box((0, base + height + head * .34, 0), (2 * w * .84, head * .68, 2 * d * .84), top, .008)
        for i in range(3 if k.Q == 0 else 2):
            k.fin(base + height + .006 + i * head * .24, .0045, w * 1.03, d * 1.03, 0, r, top)
        k.box((0, base + height + head * .84, 0), (2 * w * .80, head * .36, 2 * d * .92), cover, .012, 3)
        if k.Q == 0:
            k.both(lambda s: [k.bolt((w * .62, base + height + head * 1.02, z), (0, 1, 0), .0052, .006) for z in (-d * .7, d * .7)])
        k.tube([(w * .8, base + height + head * .35, -.01), (w * 1.25, base + height + head * .42, -.02)], .009, 'plastic', m=10)
    k.tilt = None


def case(k, outline, half, mat='cast', covers=(), bolts=(), r=.03, seg=3):
    """Crankcase (y, z outline) and its side covers: (side, outline or (y, z, r), depth, metal, dome)."""
    fine = k.Q == 0
    k.plate(rounded(outline, r, 5 if fine else 2), -half, half, mat, .010, seg)
    for side, o, x0, x1, m, dome in covers:
        shape = circle(o[0], o[1], o[2], 26 if fine else 12) if len(o) == 3 and not hasattr(o[0], '__len__') else rounded(o, r, 4 if fine else 2)
        def one(s):
            k.plate(shape, x0, x1, m, .008, 3, dome=dome)
        k.flip = side
        one(side)
        k.flip = 1
    if fine:
        for side, x, y, z in bolts:
            k.flip = side
            k.bolt((x, y, z), (1, 0, 0), .0045, .005)
        k.flip = 1


def silencer(k, a, b, prof, mat='chrome', squash=1, end='dark', n=32):
    """prof: (0..1 along a-b, radius)."""
    a, b = np.array(a, float), np.array(b, float)
    L = np.linalg.norm(b - a)
    d = tuple((b - a) / L)
    k.spin([(r, t * L) for t, r in prof], a, mat, axis=d, n=n, sharp=30, squash=squash)
    r = prof[-1][1]
    k.spin([(r, L), (r * .8, L + .002), (r * .62, L - .03), (0, L - .03)], a, end, axis=d, n=18, squash=squash)


def peg(k, y, z, x=.192, root=.09, back=False):
    k.tube([(root, y, z), (x - .04, y, z)], .010, 'enamel', m=10)
    if back:
        k.tube([(x - .045, y, z), (x + .04, y, z)], .0150, 'rubber', m=12)
    else:
        k.box((x, y + .002, z), (.094, .022, .036), 'rubber', .008)


def stands(k, x=.10, y=.25, z=-.08, reach=.24):
    if k.Q > 1:
        return
    k.part = 'kickstand'
    k.tube([(x, y, z), (x + (reach - x) * .55, y * .42, z - .015), (reach, .012, z - .03)], .0085, 'enamel', m=9)
    k.box((reach + .006, .006, z - .031), (.050, .008, .036), 'enamel', .003)
    k.part = 'body'


def side_uv(k, name, z0, z1, y0, y1, left=None):
    """Side view projection: ahead is right on the right flank, left on the left one."""
    def uv(q, s):
        u, v = (q[2] - z0) / (z1 - z0), (q[1] - y0) / (y1 - y0)
        return k.rect(name, u, v) if s < 0 else k.rect(left or name, 1 - u, v)
    return uv


def shell(k, outline, x, mat='paint', thick=.010, bow=.0, art=None, bevel=.004, taper=None):
    """A thin moulded panel beside the bike. x: function (y, z) -> distance from the centre line.
    art = (picture, z0, z1, y0, y1) prints it; words read from the front on both sides."""
    o = rounded(outline, .014, 4 if k.Q == 0 else 2)
    c = np.mean(o, axis=0)
    n = len(o)
    scales = (1, .72, .38) if k.Q == 0 else (1, .5)
    def side(s):
        v = [(x(y, z) - thick, y, z) for y, z in o] + [(x(y, z) - .003, y, z) for y, z in o]
        inset = .987
        for q in scales:
            q = q * inset
            v += [(x(c[0] + (y - c[0]) * q, c[1] + (z - c[1]) * q) + bow * (1 - q * q), c[0] + (y - c[0]) * q, c[1] + (z - c[1]) * q) for y, z in o]
        f = [(e * n + i, e * n + (i + 1) % n, (e + 1) * n + (i + 1) % n, (e + 1) * n + i) for e in range(1 + len(scales)) for i in range(n)]
        f += [tuple(range(n))[::-1], tuple((1 + len(scales)) * n + i for i in range(n))]
        uv = None
        if art:
            pic, z0, z1, y0, y1 = art
            uv = [k.rect(pic, *(lambda u, w: (min(1, max(0, u)), min(1, max(0, w))))(((p[2] - z0) / (z1 - z0)) if s < 0 else 1 - (p[2] - z0) / (z1 - z0), (p[1] - y0) / (y1 - y0))) for p in v]
        k.put(v, f, mat, uv=uv, sharp=44)
    k.both(side)
