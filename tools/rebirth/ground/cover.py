"""Ground cover geometry: cards and small meshes on the shared RB_foliage_cover atlas."""
from common import *
import bpy, json, math
import rb_common as rb
REG = json.load(open(TMP + '/cover_regions.json')); tau = math.tau
UPV = np.array([0, 0, 1.])


def unit(v): v = np.asarray(v, float); return v / max(1e-9, np.linalg.norm(v))


class Build:
    """accumulates verts (blender axes, z up), explicit normals, uv and foliage data colours (AO, sway, hue)"""
    def __init__(s): s.v, s.n, s.c, s.f, s.uv = [], [], [], [], []

    def add(s, v, n, c, f, uv):
        b = len(s.v); s.v += list(v); s.n += list(n); s.c += list(c)
        for q in f: s.f.append([b + i for i in q]); s.uv += [uv[i] for i in q]

    def tris(s): return sum(len(f) - 2 for f in s.f)

    def grid(s, P, reg, ao, sway, hue, up=.7, flip=False, uvbox=None, normals=None):
        """P (rows, cols, 3) rows along v; ao/sway scalars or (rows,) or (rows, cols)"""
        R, C = P.shape[:2]; u0, v0, u1, v1 = (uvbox or REG[reg][:4]); f = []
        du = np.gradient(P, axis=1) if C > 1 else 0; dv = np.gradient(P, axis=0); N = np.cross(du, dv) if normals is None else normals
        N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-9); N = np.where(N[..., 2:] < 0, -N, N) if up else N
        N = N * (1 - up) + UPV * up; N /= np.linalg.norm(N, axis=-1, keepdims=True)
        full = lambda a: np.broadcast_to(np.asarray(a, float).reshape((-1, 1)) if np.ndim(a) == 1 else a, (R, C))
        ao, sw = full(ao), full(sway); uu = np.linspace(u1 if flip else u0, u0 if flip else u1, C); vv = np.linspace(v0, v1, R)
        uv = [(uu[j], vv[i]) for i in range(R) for j in range(C)]; c = [(ao[i, j], sw[i, j], hue) for i in range(R) for j in range(C)]
        for i in range(R - 1):
            for j in range(C - 1): a = i * C + j; f.append((a, a + 1, a + C + 1, a + C))
        s.add(P.reshape(-1, 3), N.reshape(-1, 3), c, f, uv)

    def blade(s, reg, root, yaw, w, h, lean, bend, segs, hue, ao=(.45, 1.), sway=1., fold=0., taper=1., up=.7, flip=False, z0=None, cols=2, power=2.):
        """arched card starting at root; lean/bend in radians along the yaw direction"""
        d = np.array([math.cos(yaw), math.sin(yaw), 0]); side = np.array([-d[1], d[0], 0]); p = np.array(root, float); P = []; ts = np.linspace(0, 1, segs + 1)
        for i, t in enumerate(ts):
            a = lean + bend * t; k = w * .5 * (1 + (taper - 1) * t); up_ = -d * math.sin(a) * 0 + np.array([0, 0, math.cos(a)]) + d * math.sin(a); nrm = np.cross(side, up_)
            row = [p + side * k * x + nrm * fold * k * (1 - abs(x)) for x in np.linspace(-1, 1, cols)]; P.append(row); p = p + up_ * (h / segs)
        s.grid(np.array(P), reg, ao[0] + (ao[1] - ao[0]) * np.minimum(1, ts * 1.4), sway * ts ** power, hue, up, flip)

    def tube(s, pts, rad, sides, reg, ao=1., hue=.5, caps=True, vrange=(0, 1), sway=0.):
        """bark tube; texture runs along u of the region"""
        pts = np.array(pts, float); u0, v0, u1, v1 = REG[reg][:4]; n = len(pts); T = np.gradient(pts, axis=0); ref = unit(np.cross(unit(T[0]), [.3, .2, 1])); V, N, C, F, UV = [], [], [], [], []
        L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]); L = L / L[-1]
        for i in range(n):
            t = unit(T[i]); a = unit(ref - t * (ref @ t)); b = np.cross(t, a); ref = a; r = rad[i] if np.ndim(rad) else rad
            for j in range(sides + 1):
                g = tau * j / sides; d = a * math.cos(g) + b * math.sin(g); V.append(pts[i] + d * r); N.append(d); C.append((ao if d[2] > -.2 else ao * .7, sway * L[i], hue)); UV.append((u0 + (u1 - u0) * (vrange[0] + (vrange[1] - vrange[0]) * L[i]), v0 + (v1 - v0) * (.05 + .9 * abs(1 - 2 * j / sides))))
        for i in range(n - 1):
            for j in range(sides): a = i * (sides + 1) + j; F.append((a, a + 1, a + sides + 2, a + sides + 1))
        if caps and sides >= 4: F.append(tuple(range(sides - 1, -1, -1))); k = (n - 1) * (sides + 1); F.append(tuple(k + j for j in range(sides)))
        s.add(V, N, C, F, UV)

    def object(s, name, mat):
        V, F = np.array(s.v), s.f; C = np.clip(np.array(s.c), 0, 1); ob = rb.mesh_object(name, V, F, s.uv, C, mat)
        ob.data.normals_split_custom_set_from_vertices([tuple(unit(n)) for n in s.n]); return ob


# ------------------------------------------------------------------ grass
def tuft(seed, regs, radius, w, h, n, segs, lean, bend, lod, seeds=0, comb=.0):
    """cards on a jittered disc, all leaning outwards; lod1 keeps a wider subset of the same cards"""
    r = np.random.default_rng(seed); b = Build(); cards = []
    for i in range(n):
        q = radius * math.sqrt((i + .5) / n) * r.uniform(.85, 1.1); a = i * 2.39996 + r.normal(0, .25)
        cards.append((q, a, regs[r.integers(len(regs))], r.uniform(.78, 1.12), r.uniform(.82, 1.15), r.normal(0, .8), r.random(), r.random() < .5, r.uniform(*lean), r.uniform(*bend), i))
    keep = cards if lod == 0 else cards[::max(1, round(n / lod))][:lod]
    for q, a, g, kw, kh, dy, hue, fl, le, be, i in keep:
        f = q / radius; hh = h * kh * (1.05 - .30 * f * f); ww = w * kw * (1 if lod == 0 else 1.55)
        o = np.array([math.cos(a + dy), math.sin(a + dy)]) * (.25 + .9 * f) + np.array([comb, comb * .3]); k = min(1.35, np.hypot(*o)); yw = math.atan2(o[1], o[0])   # outward lean + a common wind-combed direction
        b.blade(g, (q * math.cos(a), q * math.sin(a), -.012), yw, ww, hh, le * (.25 + k), be * (.3 + .8 * k), segs if lod == 0 else max(1, segs - 1), hue, (.42 + .2 * f, 1.), 1., flip=fl, cols=2)
    for i in range(seeds):
        a = r.uniform(0, tau); q = radius * r.uniform(.1, .5)
        if lod == 0 or i < 1: b.blade(f'seed{i % 2}', (q * math.cos(a), q * math.sin(a), 0), a, h * .145 * (1 if lod == 0 else .9), h * r.uniform(1.1, 1.35), .05, r.uniform(.2, .55), 3 if lod == 0 else 1, r.random(), (.6, 1.))
    return b


def build_all(mat):
    obs = []
    def put(key, *lods):
        for i, b in enumerate(lods): o = b.object(f'{key}__lod{i}', mat); obs.append(o)
        print(key, [b.tris() for b in lods])
    # short: 26 cards x 4 tris, lod1 7 x 4
    mixes = [(['g_short0', 'g_short1'], 0), (['g_short1', 'g_short0', 'g_short2'], 1), (['g_short0', 'g_short2'], 2), (['g_short2', 'g_short1'], 3)]
    for i, (g, s) in enumerate(mixes):
        a = (40 + s, g, .165, .125, [.145, .16, .125, .175][i], 27, 2, (.05, .35), (.1, .5)); put(f'grass_short_v{i + 1}', tuft(*a, 0), tuft(40 + s, g, .165, .125, a[4], 27, 2, (.05, .35), (.1, .5), 14, 0, [.2, .5, .35, .1][i]))
    mid = [(['g_mid0', 'g_mid1'], .33, 0), (['g_mid1', 'g_mid0'], .38, 1), (['g_mid0', 'g_mid1', 'g_dry1'], .30, 0), (['g_mid1', 'g_dry0', 'g_mid0'], .36, 0)]
    for i, (g, h, sd) in enumerate(mid):
        a = (60 + i, g, .13, .19, h, 22, 3, (.0, .24), (.2, .95)); cb = [.55, .3, .8, .45][i]; put(f'grass_mid_v{i + 1}', tuft(*a, 0, sd, cb), tuft(*a, 8, min(sd, 1), cb))
    for i, (g, h, sd) in enumerate([(['g_dry0', 'g_dry1'], .34, 2), (['g_dry1', 'g_dry0', 'g_dry0'], .30, 1)]):
        a = (80 + i, g, .14, .19, h, 21, 3, (.05, .45), (.4, 1.5)); put(f'grass_dry_v{i + 1}', tuft(*a, 0, sd, .7), tuft(*a, 8, min(sd, 1), .7))
    # ---- forbs
    def leaf(b, reg, root, yaw, w, h, lean, bend, segs, hue, cols=3, fold=.25, **k): b.blade(reg, root, yaw, w, h, lean, bend, segs, hue, cols=cols, fold=-fold, up=k.pop('up', .55), **k)
    def wort(lod):                              # mugwort: leafy stems
        r = np.random.default_rng(7); b = Build()
        for k in range(3 if lod == 0 else 3):
            a = k * 2.2 + .4; H = [.27, .22, .17][k]; base = np.array([math.cos(a), math.sin(a), 0]) * .05; tip = base * 1.9 + [0, 0, H]; hue = r.random()
            if lod == 0: b.tube([base - [0, 0, .01], (base + tip) / 2 + [0, .004, 0], tip], [.0028, .0024, .0012], 3, 'stem', .8, hue, False, sway=.8)
            n = [9, 8, 6][k] if lod == 0 else [4, 3, 3][k]
            for i in range(n):
                t = (i + .7) / n; p = base + (tip - base) * t; y = i * 2.4 + a; s = (1.05 - .55 * t) * (1 if lod == 0 else 1.45)
                leaf(b, f'worm{i % 2}', p, y + r.normal(0, .3), .070 * s, .105 * s, .65 - .35 * t + r.normal(0, .1), .9 - .4 * t, 2, hue, cols=2, ao=(.55 + .3 * t, .75 + .25 * t), sway=.5 + .5 * t)
        return b
    def viola(lod):
        r = np.random.default_rng(12); b = Build(); n = 13 if lod == 0 else 9
        for i in range(n):
            f = (i + .5) / n; y = i * 2.4 + r.normal(0, .2); L = .03 + .075 * f; a = 1.0 * f + .12; p0 = np.array([.006 * math.cos(y), .006 * math.sin(y), 0]); d = np.array([math.cos(y), math.sin(y), 0]); p1 = p0 + d * L * math.sin(a) + UPV * L * math.cos(a) * 1.05; hue = r.random()
            if lod == 0: side = np.array([-d[1], d[0], 0]) * .0016; b.grid(np.array([[p0 - side, p0 + side], [p1 - side, p1 + side]]), 'stem', (.5, .8), (0, .5), hue, uvbox=(REG['stem'][0], REG['stem'][1], REG['stem'][0] + .05, REG['stem'][3]))
            s = r.uniform(.85, 1.15); leaf(b, f'viola{int(r.random() < .35)}', p1 - UPV * .002, y + r.normal(0, .15), .046 * s, .056 * s, .75 + .35 * f, .7, 3 if lod == 0 and i % 2 else 2, hue, cols=3 if lod == 0 else 2, fold=.28, ao=(.6 + .3 * f, 1), sway=.6)
        return b
    def rosette(lod):                           # dandelion / hawkbit rosette with one leafy sprig
        r = np.random.default_rng(21); b = Build(); n = 11 if lod == 0 else 7
        for i in range(n):
            y = i * 2.4 + r.normal(0, .15); f = i / n; g = ['lance0', 'dand', 'lance1', 'dand'][i % 4]; h = r.uniform(.12, .17) * (1.1 - .35 * f); w = h * REG[g][4] * 1.15
            leaf(b, g, (0, 0, .004), y, w, h, 1.0 - .55 * f, .75, 3 if lod == 0 else 2, r.random(), cols=3 if lod == 0 and i % 3 == 0 else 2, ao=(.5, 1), sway=.35)
        for i in range(3 if lod == 0 else 2):
            y = i * 2.1 + 1; leaf(b, f'sprig{i % 2}', (.03 * math.cos(y), .03 * math.sin(y), 0), y, .075, .16, .15, .5, 3 if lod == 0 else 2, r.random(), cols=2 if lod else 3, ao=(.6, 1), sway=.7)
        return b
    def daisy(lod):                             # white mountain chrysanthemum
        r = np.random.default_rng(33); b = Build(); n = 6 if lod == 0 else 5
        for i in range(n):
            y = i * 2.4; H = r.uniform(.17, .29); d = np.array([math.cos(y), math.sin(y), 0]); p0 = d * .03; p1 = d * .03 + d * H * .28 * r.uniform(.6, 1.3) + UPV * H; pm = (p0 + p1) / 2 + UPV * .015 - d * .006; hue = r.random(); s = np.array([-d[1], d[0], 0]) * .0016
            b.grid(np.array([[p0 - s, p0 + s], [pm - s, pm + s], [p1 - s, p1 + s]] if lod == 0 else [[p0 - s, p0 + s], [p1 - s, p1 + s]]), 'stem', (.5, .8, 1) if lod == 0 else (.5, 1), (0, .4, 1) if lod == 0 else (0, 1), hue, uvbox=(REG['stem'][0], REG['stem'][1], REG['stem'][0] + .05, REG['stem'][3]))
            nn = unit(d * r.uniform(.1, .7) + UPV); e1 = unit(np.cross(nn, [0, 1, .1])); e2 = np.cross(nn, e1); R = r.uniform(.019, .025); a0 = r.uniform(0, 6)
            P = np.zeros((3, 3, 3)) if lod == 0 else np.zeros((2, 2, 3)); k = P.shape[0]
            for a_ in range(k):
                for c_ in range(k):
                    u, v = c_ / (k - 1) * 2 - 1, a_ / (k - 1) * 2 - 1; q = e1 * (u * math.cos(a0) - v * math.sin(a0)) + e2 * (u * math.sin(a0) + v * math.cos(a0)); P[a_, c_] = p1 + q * R * 1.05 + nn * (.004 * (u * u + v * v) + (.0 if (u or v) else .001))
            b.grid(P, f'daisy{i % 3}', 1., 1., hue, up=.35, normals=np.broadcast_to(nn, P.shape))
        m = 10 if lod == 0 else 5
        for i in range(m):
            y = i * 2.4 + .5; f = i / m; leaf(b, f'worm{i % 2}', (.012 * math.cos(y), .012 * math.sin(y), .05 * f), y, .055, .095 * (1.1 - .3 * f), 1.05 - .7 * f, .7, 2, r.random(), cols=2 if (lod or i % 2) else 3, ao=(.5, .95), sway=.4)
        return b
    for i, fn in enumerate((wort, viola, rosette, daisy)): put(f'forb_v{i + 1}', fn(0), fn(1))
    # ---- ferns
    for v in range(2):
        def fern(lod):
            r = np.random.default_rng(50 + v); b = Build(); n = 8
            for i in range(n):
                y = i * tau / n * (1 if v == 0 else 1.0) + r.normal(0, .22); L = r.uniform(.27, .36) * (1 if i % 3 else .75); g = f'fern{int(r.random() < (.25 if v == 0 else .7))}'
                b.blade(g, (.012 * math.cos(y), .012 * math.sin(y), 0), y, L * .47, L, r.uniform(.12, .42) if i % 3 else .1, r.uniform(1.1, 1.6), 6 if lod == 0 else 3, r.random(), (.45, 1.), .8, fold=-.22, cols=3 if lod == 0 else 2, up=.5, flip=r.random() < .5)
            return b
        put(f'fernlet_v{v + 1}', fern(0), fern(1))
    # ---- fallen leaves
    kinds = {k: [i for i in range(20) if REG[f'leaf{i}'][5] == k] for k in ('oak', 'zel', 'map')}
    size = {'oak': (.105, .145), 'zel': (.060, .085), 'map': (.075, .10)}
    def litter(v, lod, n, mix):
        r = np.random.default_rng(90 + v); b = Build(); pts = []
        for i in range(n):
            for _ in range(40):
                q = .33 * math.sqrt(r.random()); a = r.uniform(0, tau); p = np.array([q * math.cos(a), q * math.sin(a)])
                if all(np.hypot(*(p - o)) > .065 for o in pts): break
            pts.append(p); k = mix[r.integers(len(mix))]; g = f'leaf{kinds[k][r.integers(len(kinds[k]))]}'; L = r.uniform(*size[k]); W = L * REG[g][4]; yaw = r.uniform(0, tau)
            curl, tip, twist, hue, lie = r.uniform(.5, 2.0), r.uniform(-.2, 1.1), r.normal(0, .35), r.random(), r.normal(0, .16); tl = r.normal(0, .18); rows, cols = (4, 3) if lod == 0 else (2, 3 if i % 4 == 0 else 2); P = np.zeros((rows, cols, 3)); e = np.array([math.cos(yaw), math.sin(yaw), 0]); s_ = np.array([-e[1], e[0], 0])
            for a_ in range(rows):
                t = a_ / (rows - 1); y = (t - .5) * L
                for c_ in range(cols):
                    u = c_ / (cols - 1) * 2 - 1; ww = W * .5; ca = curl * (.6 + .6 * t); x = math.sin(u * ca) / max(ca, .3) * ww; z = (1 - math.cos(u * ca)) / max(ca, .3) * ww + tip * (t - .35) ** 2 * L * .55 + twist * u * (t - .5) * ww
                    P[a_, c_] = np.array([p[0], p[1], 0]) + e * y * (1 - .1 * abs(tip)) + s_ * x + UPV * (z + lie * x + tl * y)
            P[..., 2] += .003 - P[..., 2].min() + (.012 * r.random() if i > n * .6 else 0)
            b.grid(P, g, .72 + .28 * min(1, i / n + .3), .0, hue, up=.35)
        return b
    mixes = [['oak', 'oak', 'zel'], ['oak', 'map', 'zel'], ['map', 'map', 'zel'], ['zel', 'zel', 'oak']]
    for v in range(4): n = [15, 16, 17, 18][v]; put(f'leaves_v{v + 1}', litter(v, 0, n, mixes[v]), litter(v, 1, n, mixes[v]))
    # ---- needles + cones
    def cone(b, p, yaw, lod, s=1.):
        n, m = (6, 4) if lod == 0 else (4, 2); u0, v0, u1, v1 = REG['cone'][:4]; ax = np.array([math.cos(yaw), math.sin(yaw), .12]); ax = unit(ax); e1 = unit(np.cross(ax, UPV)); e2 = np.cross(e1, ax); H = .046 * s; prof = [.62, 1., .82, .10] if lod == 0 else [.85, .55]; ts = [0.02, .36, .70, 1.] if lod == 0 else [.05, .9]; V, N, C, F, UV = [], [], [], [], []
        for i in range(m):
            for j in range(n + 1): g = tau * j / n; d = e1 * math.cos(g) + e2 * math.sin(g); V.append(p + ax * (ts[i] - .4) * H + d * prof[i] * .0175 * s); N.append(unit(d + ax * (ts[i] - .4) * .8)); C.append((1. if d[2] > -.3 else .6, 0, .5))
        # planar uv from both sides
        for i in range(m):
            for j in range(n + 1): UV.append((u0 + (u1 - u0) * (.5 + .44 * prof[i] * math.cos(tau * j / n)), v0 + (v1 - v0) * (.06 + .86 * ts[i])))
        for i in range(m - 1):
            for j in range(n): a = i * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
        F.append(tuple(range(n - 1, -1, -1))) if lod == 0 else None
        b.add(V, N, C, F, UV)
    def needles(v, lod):
        r = np.random.default_rng(120 + v); b = Build(); g = f'needles{v}'; k = 5 if lod == 0 else 3; S = .70 if v == 0 else .62
        nz = Noise(8 + v); X, Y = np.meshgrid(np.linspace(-.5, .5, k), np.linspace(-.5, .5, k)); asp = REG[g][4]; xs, ys = X * S, Y * S / asp
        Z = .004 + .022 * nz(np.stack([X * 3 + 4, Y * 3 + 4, X * 0], -1)) * (1 - np.clip(np.hypot(X, Y) * 2, 0, 1) ** 2); b.grid(np.stack([xs, ys, Z], -1), g, .85, 0., r.random(), up=.5)
        if lod == 0:                            # second smaller layer gives depth
            a = 1.3; Q = np.stack([xs * .55, ys * .55, Z + .010 + .012 * r.random(Z.shape)], -1)[::2, ::2]; Q = np.stack([Q[..., 0] * math.cos(a) - Q[..., 1] * math.sin(a) + .05, Q[..., 0] * math.sin(a) + Q[..., 1] * math.cos(a), Q[..., 2]], -1); b.grid(Q, f'needles{1 - v}', 1., 0., r.random(), up=.5)
        cone(b, np.array([.12, -.08, .020]), 1.1 + v, lod); (cone(b, np.array([-.16, .13, .017]), 3.9, 0, .85) if v == 0 and lod == 0 else None); return b
    for v in range(2): put(f'needles_v{v + 1}', needles(v, 0), needles(v, 1))
    # ---- twigs
    def twigs(v, lod):
        r = np.random.default_rng(140 + v); b = Build()
        def stick(p, yaw, L, rad, sides, segs, reg, el=0.):
            pts = []; q = np.array(p, float); a = yaw
            for i in range(segs + 1): pts.append(q.copy()); a += r.normal(0, .32); q = q + np.array([math.cos(a), math.sin(a), el + r.normal(0, .05)]) * L / segs
            pts = np.array(pts); pts[:, 2] = np.maximum(pts[:, 2], rad * .6); b.tube(pts, np.linspace(rad, rad * .45, segs + 1), sides, reg, .9, r.random(), sides >= 4, (r.uniform(0, .3), r.uniform(.6, 1))); return pts
        n = [2, 1, 3][v]
        for i in range(n):
            yaw = r.uniform(0, tau); L = [.55, .72, .42][v] * r.uniform(.8, 1.1); rad = [.0075, .012, .006][v]; c = np.array([r.normal(0, .07), r.normal(0, .07), rad * .8]); p0 = c - np.array([math.cos(yaw), math.sin(yaw), 0]) * L / 2
            pts = stick(p0, yaw, L, rad, [4, 5, 3][v] if lod == 0 else 3, 5 if lod == 0 else 2, f'twig{(i + v) % 2}')
            for k in range([2, 4, 1][v] if lod == 0 else (1 if v == 1 else 0)): j = 1 + (k % 4) * (len(pts) - 2) // 4; stick(pts[j], yaw + (1 if k % 2 else -1) * r.uniform(.5, .95), L * r.uniform(.22, .42), rad * .5, 3, 2 if lod == 0 else 1, f'twig{(i + v) % 2}', .18)
        for i in range([4, 4, 5][v] if lod == 0 else [2, 3, 2][v]):
            a, q = r.uniform(0, tau), .28 * math.sqrt(r.random()); w, h = r.uniform(.02, .04), r.uniform(.04, .085); yaw = r.uniform(0, tau); e, s_ = np.array([math.cos(yaw), math.sin(yaw), 0]), np.array([-math.sin(yaw), math.cos(yaw), 0]); cu = r.uniform(.2, .5); g = f'bark{i % 2}'; u0, v0, u1, v1 = REG[g][:4]; du, dv = (u1 - u0) * .3, (v1 - v0) * .55; a0, b0 = u0 + r.uniform(0, .65) * (u1 - u0), v0 + r.uniform(0, .4) * (v1 - v0)
            P = np.array([[np.array([q * math.cos(a), q * math.sin(a), .004]) + e * h * (t - .5) + s_ * w * (u * .5) * (1 - .25 * abs(t - .5)) + UPV * (cu * w * (1 - u * u) * .7 + .004 * r.random()) for u in ((-1, 0, 1) if lod == 0 else (-1, 1))] for t in (0, 1)]); b.grid(P, g, .9, 0., r.random(), up=.35, uvbox=(a0, b0, a0 + du, b0 + dv))
        return b
    for v in range(3): put(f'twigs_v{v + 1}', twigs(v, 0), twigs(v, 1))
    # ---- moss cushions
    def moss(v, lod):
        r = np.random.default_rng(160 + v); b = Build(); u0, v0, u1, v1 = REG['moss'][:4]; nz = Noise(30 + v)
        domes = [(0, 0, .17, .045), (.10, .07, .10, .034)] if v == 0 else [(-.06, .02, .13, .038), (.09, -.04, .12, .05), (.02, .12, .08, .026)]
        for x, y, R, H in domes:
            n = 10 if lod == 0 else 6; rings = [.42, .74, 1.0] if lod == 0 else [1.0]; a0 = r.uniform(0, 6); V = [np.array([x, y, H])]; N = [UPV]; C = [(1, 0, .5)]; UV = [((u0 + u1) / 2, (v0 + v1) / 2)]; F = []
            for ri, t in enumerate(rings):
                for j in range(n):
                    g = tau * j / n; k = R * t * (1 + .16 * (nz(np.array([math.cos(g) * 1.3 + 3 + x * 9, math.sin(g) * 1.3 + 3, 1.])) - .5) * 2); z = H * (1 - t ** 2.4) - (.006 if t == 1. else 0) + H * .25 * (nz(np.array([x * 20 + math.cos(g) * t * 3 + 8, math.sin(g) * t * 3 + 8, 5.])) - .5) * (t < 1)
                    V.append(np.array([x + k * math.cos(g), y + k * math.sin(g), z])); N.append(unit(np.array([math.cos(g) * t * .8, math.sin(g) * t * .8, 1.]))); C.append((1 - .4 * t ** 3, 0, .5)); q = .47 * t; UV.append(((u0 + u1) / 2 + (u1 - u0) * q * math.cos(g + a0), (v0 + v1) / 2 + (v1 - v0) * q * math.sin(g + a0)))
            for j in range(n):
                F.append((0, 1 + j, 1 + (j + 1) % n))
                for ri in range(len(rings) - 1): a = 1 + ri * n; F.append((a + j, a + n + j, a + n + (j + 1) % n, a + (j + 1) % n))
            b.add(V, N, C, F, UV)
            m = [16, 8][v] if lod == 0 else 4
            for j in range(m):
                g = tau * j / m + r.normal(0, .15); t = r.uniform(.45, .98) if j % 3 == 0 else r.uniform(.85, 1.0); k = R * t; z = H * (1 - t ** 2.4) - .006; f0, f1, f2, f3 = REG['fringe'][:4]; a = r.uniform(0, .75); w = R * .62; P = np.array([[np.array([x + k * math.cos(g), y + k * math.sin(g), z]) + np.array([-math.sin(g), math.cos(g), 0]) * w * (u - .5) + (np.array([math.cos(g), math.sin(g), 0]) * .012 + UPV * .026 * r.uniform(.8, 1.2)) * t_ for u in (0, 1)] for t_ in (0, 1)])
                b.grid(P, 'fringe', (.65, 1.), (0, .1), r.random(), up=.7, uvbox=(f0 + (f2 - f0) * a, f1 + .004, f0 + (f2 - f0) * (a + .22), f3))
        return b
    for v in range(2): put(f'moss_v{v + 1}', moss(v, 0), moss(v, 1))
    # ---- mushrooms
    def shroom(lod):
        r = np.random.default_rng(180); b = Build(); u0, v0, u1, v1 = REG['mush'][:4]; uv = lambda x, y: (u0 + (u1 - u0) * x, v0 + (v1 - v0) * y)
        for i, (x, y, H, R) in enumerate([(0, 0, .055, .030), (.035, .018, .036, .021), (-.028, .026, .028, .016), (.012, -.034, .020, .012)][:4 if lod == 0 else 3]):
            n = 7 if lod == 0 else 5; tl = np.array([r.normal(0, .18), r.normal(0, .18), 1]); top = np.array([x, y, 0]) + tl * H; V, N, C, F, UV = [], [], [], [], []
            prof = [(1.0, -.10, .60), (.86, .20, .75), (.45, .42, .92)] if lod == 0 else [(1., -.05, .6), (.6, .35, .85)]
            for q, z, t in prof:
                for j in range(n + 1): g = tau * j / n; d = np.array([math.cos(g), math.sin(g), 0]); V.append(top + d * R * q * (1 + .06 * math.sin(3 * g + i)) + UPV * R * z); N.append(unit(d * q + UPV * (.35 + .8 * (1 - q)))); C.append((1, 0, .5)); UV.append(uv(j / n, .42 + (t - .6) * 1.4))
            for k in range(len(prof) - 1):
                for j in range(n): a = k * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
            k = len(V); V.append(top + UPV * R * .5); N.append(UPV); C.append((1, 0, .5)); UV.append(uv(.5, .97)); a = (len(prof) - 1) * (n + 1); F += [(a + j, a + j + 1, k) for j in range(n)]
            k = len(V); V.append(top + UPV * R * .02); N.append(-UPV); C.append((.5, 0, .5)); UV.append(uv(.5, .30)); F += [(j + 1, j, k) for j in range(n)] if lod == 0 else []
            m = 4 if lod == 0 else 3; k = len(V)
            for t, q in ((-.1, 1.15), (1., .8)):
                for j in range(m + 1): g = tau * j / m; d = np.array([math.cos(g), math.sin(g), 0]); V.append(np.array([x, y, 0]) + tl * H * t + d * R * .26 * q); N.append(d); C.append((.75, 0, .5)); UV.append(uv(j / m, .03 + .28 * max(0, t)))
            for j in range(m): F.append((k + j, k + j + 1, k + m + 2 + j, k + m + 1 + j))
            b.add(V, N, C, F, UV)
        return b
    put('mushroom_v1', shroom(0), shroom(1)); return obs


if __name__ == '__main__':
    rb.reset(); bpy.context.scene.render.threads_mode = 'FIXED'; bpy.context.scene.render.threads = 2
    mat = rb.pbr_material('RB_foliage_cover', TMP + '/cover_color.png', TMP + '/cover_normal.png', TMP + '/cover_orm.png', alpha_clip=.45, double=True)
    nt = mat.node_tree; al = nt.nodes['Principled BSDF'].inputs['Alpha']; lk = al.links[0]; frm = lk.from_socket; nt.links.remove(lk)   # -> glTF MASK
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .45; nt.links.new(frm, gt.inputs[0]); nt.links.new(gt.outputs[0], al)
    obs = build_all(mat)
    if os.path.exists(TMP + '/wood_done.blend'):
        with bpy.data.libraries.load(TMP + '/wood_done.blend') as (a, b): b.objects = list(a.objects)
        for o in b.objects: bpy.context.scene.collection.objects.link(o); obs.append(o)
    rb.export_glb(OUT + '/cover.glb', obs, quality=88)
