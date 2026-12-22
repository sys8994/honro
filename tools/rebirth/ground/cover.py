"""Ground cover geometry: cards and small meshes on the shared RB_foliage_cover atlas."""
from common import *
import bpy, json, math, re
import rb_common as rb
REG = json.load(open(TMP + '/cover_regions.json')); tau = math.tau
UPV = np.array([0, 0, 1.])
LIFT, LITTER = .0145, .0030                      # lowest point of what lies on the ground: the engine sinks rooted kinds by 12 mm, but lays leaves, needles and twigs 6 mm above the soil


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

    def blade(s, reg, root, yaw, w, h, lean, bend, segs, hue, ao=(.45, 1.), sway=1., fold=0., taper=1., up=.7, flip=False, out=None, cols=2, power=2., floor=None):
        """arched single card starting at root; lean/bend in radians along the yaw direction. The front face is the side that looks up.
        out: horizontal direction away from the plant; then the normal is up blended with it, the same for the whole card, so that a mass of cards shades like one soft surface"""
        d = np.array([math.cos(yaw), math.sin(yaw), 0]); side = np.array([-d[1], d[0], 0]); p = np.array(root, float); P = []; ts = np.linspace(0, 1, segs + 1)
        for i, t in enumerate(ts):
            a = lean + bend * t; k = w * .5 * (1 + (taper - 1) * t); up_ = np.array([0, 0, math.cos(a)]) + d * math.sin(a); nrm = np.cross(side, up_); nrm = nrm if nrm[2] > 0 or math.cos(a) < 0 else -nrm
            P.append([p + side * k * x + nrm * fold * k * abs(x) for x in np.linspace(-1, 1, cols)]); p = p + up_ * (h / segs)
        P, a_, w_ = np.array(P), ao[0] + (ao[1] - ao[0]) * np.minimum(1, ts * 1.4), sway * ts ** power
        if floor is not None: P[..., 2] = np.maximum(P[..., 2], floor)
        N = None if out is None else np.broadcast_to(unit(UPV * up + np.asarray(out, float) * (1 - up)), P.shape); s.grid(P, reg, a_, w_, hue, up if N is None else 0, flip, normals=N)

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
        """triangles whose winding agrees with the stored normals (front face = lit side), so that viewers which flip the normal of back faces shade them right"""
        V, N = np.array(s.v, float), np.array([unit(n) for n in s.n]); F, U, k = [], [], 0
        for f in s.f:
            u = s.uv[k:k + len(f)]; k += len(f)
            for j in range(1, len(f) - 1): F.append((f[0], f[j], f[j + 1])); U.append((u[0], u[j], u[j + 1]))
        F, U = np.array(F), np.array(U); T = V[F]; c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); keep = np.linalg.norm(c, axis=1) > 1e-10; F, U, c = F[keep], U[keep], c[keep]; bad = (c * N[F].mean(1)).sum(1) < 0; F[bad] = F[bad][:, ::-1]; U[bad] = U[bad][:, ::-1]
        ob = rb.mesh_object(name, V, F, U.reshape(-1, 2), np.clip(np.array(s.c), 0, 1), mat); ob.data.normals_split_custom_set_from_vertices([tuple(n) for n in N]); return ob


# ------------------------------------------------------------------ grass
def tuft(seed, regs, radius, w, h, n, segs, lean, bend, lod, seeds=0, comb=.0):
    """cards on a jittered disc, leaning outwards and with the wind; lod1 keeps a wider subset of the same cards"""
    r = np.random.default_rng(seed); b = Build(); cards = []
    for i in range(n):
        q = radius * math.sqrt((i + .5) / n) * r.uniform(.85, 1.1); a = i * 2.39996 + r.normal(0, .25)
        cards.append((q, a, regs[r.integers(len(regs))], r.uniform(.70, 1.10), r.uniform(.78, 1.15), r.normal(0, .9), r.random(), r.random() < .5, r.uniform(*lean), r.uniform(*bend), i))
    keep = cards if lod == 0 else cards[::max(1, round(n / lod))][:lod]
    for q, a, g, kw, kh, dy, hue, fl, le, be, i in keep:
        f = q / radius; hh = h * kh * (1.05 - .30 * f * f); ww = w * kw * (1 if lod == 0 else 1.45)
        o = np.array([math.cos(a + dy), math.sin(a + dy)]) * (.25 + .9 * f) + np.array([comb, comb * .3]); k = min(1.12, np.hypot(*o)); yw = math.atan2(o[1], o[0])
        b.blade(g, (q * math.cos(a), q * math.sin(a), -.012), yw, ww, hh, le * (.25 + k), be * (.3 + .8 * k), segs if lod == 0 else max(1, segs - 1), hue, ((.46 if lod == 0 else .66) + .2 * f, 1.), 1., up=.78 if lod == 0 else .86, flip=fl, out=(math.cos(a) * f, math.sin(a) * f, 0))
    for i in range(seeds):
        a = r.uniform(0, tau); q = radius * r.uniform(.1, .5); H = h * r.uniform(1.1, 1.35); g = f'seed{i % 2}'
        if lod == 0 or i < 1: b.blade(g, (q * math.cos(a), q * math.sin(a), 0), a, H * REG[g][4], H, .05, r.uniform(.2, .55), 2 if lod == 0 else 1, r.random(), (.6, 1.), up=.70, out=(math.cos(a), math.sin(a), 0))
    return b


# ------------------------------------------------------------------ dead leaves
KINDS = {k: [i for i in range(20) if REG[f'leaf{i}'][5] == k] for k in ('oak', 'zel', 'map')}
SIZE = {'oak': (.095, .135), 'zel': (.058, .082), 'map': (.070, .098)}


def dead_leaf(b, r, p, kind, lod, lift=0., ao=1., wide=False):
    """one curled leaf resting on its lowest point"""
    g = f'leaf{KINDS[kind][r.integers(len(KINDS[kind]))]}'; L = r.uniform(*SIZE[kind]); W = L * REG[g][4]; yaw = r.uniform(0, tau); curl, tip, twist, hue, roll, pitch = r.uniform(.4, 1.9) * (1 if r.random() < .8 else -.8), r.uniform(-.2, 1.1), r.normal(0, .35), r.random(), r.normal(0, .16), r.normal(0, .12)
    rows, cols = (4, 3) if lod == 0 else (2, 3 if wide else 2); P = np.zeros((rows, cols, 3)); e = np.array([math.cos(yaw), math.sin(yaw), 0]); s_ = np.array([-e[1], e[0], 0])
    for a_ in range(rows):
        t = a_ / (rows - 1); y = (t - .5) * L
        for c_ in range(cols):
            u = c_ / (cols - 1) * 2 - 1; ww = W * .5; ca = abs(curl) * (.6 + .6 * t); x = math.sin(u * ca) / max(ca, .3) * ww; z = math.copysign(1, curl) * (1 - math.cos(u * ca)) / max(ca, .3) * ww + tip * (t - .35) ** 2 * L * .55 + twist * u * (t - .5) * ww
            P[a_, c_] = np.array([p[0], p[1], 0]) + e * y * (1 - .1 * abs(tip)) + s_ * x + UPV * (z + roll * x + pitch * y)
    P[..., 2] += LIFT + lift - P[..., 2].min(); b.grid(P, g, ao, .0, hue, up=.35)


def build_all(mat):
    obs = []
    def put(key, *lods):
        if re.match('leaves|needles|twigs', key):
            for b in lods: b.v = [np.asarray(p) - UPV * (LIFT - LITTER) for p in b.v]
        for i, b in enumerate(lods): o = b.object(f'{key}__lod{i}', mat); obs.append(o)
        print(key, [b.tris() for b in lods])
    # short: 26 cards x 4 tris, lod1 7 x 4
    mixes = [(['g_short0', 'g_short1'], 0), (['g_short1', 'g_short0', 'g_short2'], 1), (['g_short0', 'g_short2'], 2), (['g_short2', 'g_short1'], 3)]
    for i, (g, s) in enumerate(mixes):
        cb = [.2, .5, .35, .1][i]; a = (40 + s, g, .132, .150, [.145, .16, .125, .175][i], 13, 2, (.05, .35), (.1, .5)); put(f'grass_short_v{i + 1}', tuft(*a, 0, 0, cb), tuft(*a, 7, 0, cb))
    mid = [(['g_mid0', 'g_mid1'], .33, 0), (['g_mid1', 'g_mid0'], .38, 1), (['g_mid0', 'g_mid1', 'g_dry1'], .30, 0), (['g_mid1', 'g_dry0', 'g_mid0'], .36, 0)]
    for i, (g, h, sd) in enumerate(mid):
        a = (60 + i, g, .13, .205, h, 11, 3, (.0, .24), (.2, .95)); cb = [.55, .3, .8, .45][i]; put(f'grass_mid_v{i + 1}', tuft(*a, 0, sd, cb), tuft(*a, 4, min(sd, 1), cb))
    for i, (g, h, sd) in enumerate([(['g_dry0', 'g_dry1'], .34, 2), (['g_dry1', 'g_dry0', 'g_dry0'], .30, 1)]):
        a = (80 + i, g, .14, .205, h, 10, 3, (.05, .45), (.4, 1.5)); put(f'grass_dry_v{i + 1}', tuft(*a, 0, sd, .7), tuft(*a, 4, min(sd, 1), .7))
    # ---- forbs
    def leaf(b, reg, root, yaw, w, h, lean, bend, segs, hue, cols=3, fold=.25, **k): b.blade(reg, root, yaw, w, h, lean, bend, segs, hue, cols=cols, fold=fold if cols > 2 else 0, up=k.pop('up', .74), **k)
    def stalk(b, p0, p1, w, hue, sway=(0, .5)):
        """stem of one tall triangle"""
        d = np.asarray(p1) - p0; s = unit(np.cross(d, [.3, .8, .5])) * w; n = unit(np.cross(s, d)); n = unit((n if n[2] > 0 else -n) + UPV); u0, v0, u1, v1 = REG['stem'][:4]; V = [p0 - s, p0 + s, np.asarray(p1)]; f = (0, 1, 2) if np.cross(V[1] - V[0], V[2] - V[0]) @ n > 0 else (0, 2, 1)
        b.add(V, [n] * 3, [(.55, sway[0], hue), (.55, sway[0], hue), (.9, sway[1], hue)], [f], [(u0, v0), (u0 + .05, v0), (u0 + .025, v1)])
    def bed(b, r, n, radius, lod, kinds=('zel', 'oak', 'zel', 'map')):
        """dead leaves caught at the foot of a herb"""
        for i in range(n): a = i * 2.4 + r.normal(0, .4); q = radius * r.uniform(.55, 1.); dead_leaf(b, r, (q * math.cos(a), q * math.sin(a)), kinds[i % len(kinds)], 1, .004 * i, .62, wide=lod == 0)
    def wort(lod):                              # mugwort: leafy stems
        r = np.random.default_rng(7); b = Build()
        for k in range(3):
            a = k * 2.2 + .4; H = [.27, .22, .17][k]; base = np.array([math.cos(a), math.sin(a), 0]) * .05; tip = base * 1.9 + [0, 0, H]; hue = .1 + .45 * r.random()
            if lod == 0: b.tube([base - [0, 0, .01], tip], [.0028, .0012], 3, 'stem', .8, hue, False, sway=.8)
            else: stalk(b, base - [0, 0, .01], tip, .0034, hue, (0, .8))
            n = [11, 9, 7][k] if lod == 0 else [6, 5, 4][k]
            for i in range(n):
                t = (i + .5) / n; p = base + (tip - base) * t; y = i * 2.4 + a; s = (1.15 - .55 * t) * (1 if lod == 0 else 1.45)
                leaf(b, f'worm{int(r.random() < .30 + .35 * (1 - t))}', p, y + r.normal(0, .3), .064 * s, .104 * s, .75 - .40 * t + r.normal(0, .1), .9 - .4 * t, 2 if lod == 0 else 1, hue, cols=2, ao=(.45 + .35 * t, .70 + .30 * t), sway=.5 + .5 * t)
        bed(b, r, 3 if lod == 0 else 1, .075, lod); return b
    def viola(lod):                             # violet leaves on their stalks, low and dull
        r = np.random.default_rng(12); b = Build(); n = 12 if lod == 0 else 8
        for i in range(n):
            f = (i + .5) / n; y = i * 2.4 + r.normal(0, .2); L = .028 + .070 * f; a = 1.05 * f + .12; p0 = np.array([.006 * math.cos(y), .006 * math.sin(y), 0]); d = np.array([math.cos(y), math.sin(y), 0]); p1 = p0 + d * L * math.sin(a) + UPV * L * math.cos(a) * 1.05; hue = .35 * r.random(); stalk(b, p0, p1, .0016 if lod == 0 else .0022, hue)
            s = r.uniform(.85, 1.15) * (1 if lod == 0 else 1.15); leaf(b, f'viola{int(r.random() < .45)}', p1 - UPV * .002, y + r.normal(0, .15), .046 * s, .058 * s, .80 + .35 * f, .75, 2 if lod == 0 else 1, hue, cols=3 if lod == 0 else 2, fold=.28, ao=(.50 + .30 * f, .85 + .15 * f), sway=.6, floor=LIFT)
        bed(b, r, 4 if lod == 0 else 2, .080, lod); return b
    def rosette(lod):                           # frost-bitten dandelion, flat on the ground
        r = np.random.default_rng(21); b = Build(); n = 9 if lod == 0 else 7; bed(b, r, 4 if lod == 0 else 2, .085, lod, ('zel', 'map', 'zel'))
        for i in range(n):
            y = i * 2.4 + r.normal(0, .18); f = (i + .5) / n; g = 'dand' if r.random() < .55 else 'dand1'; h = r.uniform(.115, .165) * (.72 + .38 * (1 - f)); w = h * .30 * r.uniform(.9, 1.15)
            leaf(b, g, (.004 * math.cos(y), .004 * math.sin(y), LIFT + .004 + .006 * f), y, w, h, 1.42 - .62 * f, .25 + .50 * f + r.normal(0, .08), 3 if lod == 0 else 2, .30 * r.random(), cols=3 if lod == 0 else 2, fold=.22, ao=(.45, .95), sway=.25, floor=LIFT)
        return b
    def daisy(lod):                             # white mountain chrysanthemum
        r = np.random.default_rng(33); b = Build(); n = 6 if lod == 0 else 5
        for i in range(n):
            y = i * 2.4; H = r.uniform(.17, .29); d = np.array([math.cos(y), math.sin(y), 0]); p0 = d * .03; p1 = d * .03 + d * H * .28 * r.uniform(.6, 1.3) + UPV * H; hue = r.random(); stalk(b, p0, p1, .0022, hue, (0, 1))
            nn = unit(d * r.uniform(.1, .7) + UPV); e1 = unit(np.cross(nn, [0, 1, .1])); e2 = np.cross(nn, e1); R = r.uniform(.019, .025); a0 = r.uniform(0, 6); k = 3 if lod == 0 else 2; P = np.zeros((k, k, 3))
            for a_ in range(k):
                for c_ in range(k): u, v = c_ / (k - 1) * 2 - 1, a_ / (k - 1) * 2 - 1; q = e1 * (u * math.cos(a0) - v * math.sin(a0)) + e2 * (u * math.sin(a0) + v * math.cos(a0)); P[a_, c_] = p1 + q * R * 1.05 + nn * (.004 * (u * u + v * v) + (.0 if (u or v) else .001))
            b.grid(P, f'daisy{i % 3}', 1., 1., hue, up=.35, normals=np.broadcast_to(nn, P.shape))
        m = 18 if lod == 0 else 9
        for i in range(m): y = i * 2.4 + .5; f = i / m; leaf(b, f'worm{int(r.random() < .3)}', (.014 * math.cos(y), .014 * math.sin(y), .010 + .09 * f), y, .052, .092 * (1.1 - .3 * f), 1.10 - .7 * f, .7, 2 if lod == 0 else 1, .1 + .4 * r.random(), cols=2, ao=(.45, .92), sway=.4, floor=LIFT)
        bed(b, r, 3 if lod == 0 else 1, .080, lod); return b
    for i, fn in enumerate((wort, viola, rosette, daisy)): put(f'forb_v{i + 1}', fn(0), fn(1))
    # ---- ferns: narrow fronds that rise, arch over and hang at the tip; one or two are dead
    for v in range(2):
        def fern(lod):
            r = np.random.default_rng(50 + v); b = Build(); n = 8
            for i in range(n):
                y = i * 2.4 + r.normal(0, .18); f = i / (n - 1); dead = i in ((7,), (6, 7))[v]; L = r.uniform(.34, .41) * (.80 + .20 * f); g = 'fern3' if dead else (('fern0', 'fern0', 'fern1'), ('fern1', 'fern2', 'fern1'))[v][r.integers(3)]; le = .10 + .42 * f + r.normal(0, .05) + (.35 if dead else 0); be = r.uniform(1.25, 1.75) + .30 * f; hue = .15 + .5 * r.random(); fl = r.random() < .5
                if lod and i == 3: continue
                b.blade(g, (.012 * math.cos(y), .012 * math.sin(y), .002), y, L * REG[g][4] * (1.12 if lod == 0 else 1.2), L, le, be, 6 if lod == 0 else 4, hue, (.42, 1.), .8, fold=-.30 if lod == 0 else 0, up=.62, flip=fl, cols=3 if lod == 0 else 2, floor=LIFT)
            return b
        put(f'fernlet_v{v + 1}', fern(0), fern(1))
    # ---- fallen leaves
    def litter(v, lod, n, mix):
        r = np.random.default_rng(90 + v); b = Build(); pts = []; heaps = [np.array([.17 * math.cos(a), .17 * math.sin(a)]) * r.uniform(.5, 1.2) for a in (r.uniform(0, 2), r.uniform(2.5, 5))]
        for i in range(n):
            for _ in range(40):
                q = .33 * math.sqrt(r.random()); a = r.uniform(0, tau); p = np.array([q * math.cos(a), q * math.sin(a)]) if r.random() < .45 else heaps[r.integers(2)] + r.normal(0, .062, 2)      # loose heaps and single leaves between them
                if np.hypot(*p) < .35 and all(np.hypot(*(p - o)) > .040 for o in pts): break
            pts.append(p); dead_leaf(b, np.random.default_rng([90 + v, i]), p, mix[r.integers(len(mix))], lod, .010 * sum(np.hypot(*(p - o)) < .075 for o in pts[:-1]), .72 + .28 * min(1, i / n + .3), wide=i % 4 == 0)
        return b
    mixes = [['oak', 'oak', 'zel'], ['oak', 'map', 'zel'], ['zel', 'map', 'zel', 'oak'], ['zel', 'zel', 'oak']]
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
        r = np.random.default_rng(120 + v); b = Build(); g = f'needles{v}'; k = 4 if lod == 0 else 3; S = [.64, .54][v]; nz = Noise(8 + v); X, Y = np.meshgrid(np.linspace(-.5, .5, k), np.linspace(-.5, .5, k)); asp = REG[g][4]
        Z = LIFT + .024 * nz(np.stack([X * 3 + 4, Y * 3 + 4, X * 0], -1)) * (1 - np.clip(np.hypot(X, Y) * 2, 0, 1) ** 2); b.grid(np.stack([X * S, Y * S / asp, Z], -1), g, .9, 0., r.random(), up=.5)
        for i in range([4, 4][v] if lod == 0 else 2):      # single clumps lying across
            a = r.uniform(0, tau); q = r.uniform(.05, .22); y = r.uniform(0, tau); d, e = np.array([math.cos(y), math.sin(y), 0]), np.array([-math.sin(y), math.cos(y), 0]); c = np.array([q * math.cos(a), q * math.sin(a), LIFT + .007]); G = f'nclump{(i + v) % 4}'; L = r.uniform(.10, .13); w = L * REG[G][4]
            b.grid(np.array([[c + d * L * t + e * w * u + UPV * (.010 * math.sin(math.pi * (t + .5)) + .008 * u * (i % 2 * 2 - 1)) for u in (-.5, .5)] for t in ((-.5, 0, .5) if lod == 0 else (-.5, .5))]), G, 1., 0., r.random(), up=.5)
        cone(b, np.array([.13, -.09, .017 + LIFT]), 1.1 + v, lod); (cone(b, np.array([-.17, .12, .014 + LIFT]), 3.9, 0, .85) if v == 0 and lod == 0 else None); return b
    for v in range(2): put(f'needles_v{v + 1}', needles(v, 0), needles(v, 1))
    # ---- twigs
    def twigs(v, lod):
        r = np.random.default_rng(140 + v); b = Build()
        def stick(p, yaw, L, rad, sides, segs, reg, el=0., tip=.30, keep=None):
            """tapering, gently bent, with a kink where a side shoot left; both tiers follow the same path, lod1 with `keep` pieces of it (0: left out)"""
            q = np.array(p, float); a = yaw; pts = [q.copy()]; turn_ = r.normal(0, .10)
            for i in range(segs): turn_ += r.normal(0, .16); a += turn_ * .55 + (r.normal(0, .22) if i in (2, 4) else 0); q = q + np.array([math.cos(a), math.sin(a), el * (1 - .6 * i / segs) + r.normal(0, .03)]) * L / segs; pts.append(q.copy())
            t = np.linspace(0, 1, segs + 1); R = rad * (1 - (1 - tip) * t ** .85) * (1 + r.normal(0, .05, segs + 1)); pts = np.array(pts); pts[:, 2] = np.maximum(pts[:, 2], 0) + R * .9 + LIFT - .001; j = np.arange(segs + 1) if keep is None else np.linspace(0, segs, keep + 1).round().astype(int); q = r.random(), (r.uniform(0, .25), r.uniform(.7, 1)); (b.tube(pts[j], R[j], sides, reg, .9, q[0], sides >= 4, q[1]) if keep != 0 else None); return pts
        n = [2, 1, 3][v]
        for i in range(n):
            yaw = r.uniform(0, tau); L = [.52, .72, .40][v] * r.uniform(.8, 1.1); rad = [.0070, .0125, .0055][v]; c = np.array([r.normal(0, .07), r.normal(0, .07), 0]); p0 = c - np.array([math.cos(yaw), math.sin(yaw), 0]) * L / 2
            pts = stick(p0, yaw, L, rad, [4, 5, 3][v] if lod == 0 else 3, [6, 7, 4][v], f'twig{(i + v) % 2}', keep=2 if lod else None)
            for k in range([1, 3, 1][v]): j = min(len(pts) - 2, 1 + k * 2); d = pts[j + 1] - pts[j]; stick(pts[j] * [1, 1, 0], math.atan2(d[1], d[0]) + (1 if (k + i) % 2 else -1) * r.uniform(.5, .85), L * r.uniform(.25, .42), rad * .52, 3, 3, f'twig{(i + v) % 2}', .10, .35, None if lod == 0 else 1 if v == 1 and k == 0 else 0)
        for i in range([5, 4, 6][v] if lod == 0 else [3, 3, 2][v]):      # flakes of pine bark, curled
            r = np.random.default_rng([240 + v, i]); a, q = r.uniform(0, tau), .28 * math.sqrt(r.random()); h = r.uniform(.045, .095); g = f'flake{(i + v) % 4}'; w = h * REG[g][4] * r.uniform(.8, 1.1); yaw = r.uniform(0, tau); e, s_ = np.array([math.cos(yaw), math.sin(yaw), 0]), np.array([-math.sin(yaw), math.cos(yaw), 0]); cu = r.uniform(.25, .60) * r.choice([1, 1, -1]); us, ts = ((-1, 0, 1), (-1, 1)) if lod == 0 else ((-1, 1), (-1, 1)); P = np.array([[np.array([q * math.cos(a), q * math.sin(a), .003]) + e * h * .5 * t + s_ * w * .5 * u + UPV * (abs(cu) * w * .5 * ((1 - u * u) if cu > 0 else u * u) + .003 * t * r.normal(0, 1)) for u in us] for t in ts]); P[..., 2] += LIFT - P[..., 2].min(); b.grid(P, g, .9, 0., r.random(), up=.35)
        return b
    for v in range(3): put(f'twigs_v{v + 1}', twigs(v, 0), twigs(v, 1))
    # ---- moss cushions
    def moss(v, lod):
        """low cushion with a lumpy top; the alpha outline breaks it up into tufts, the rim touches the soil"""
        g = ['moss', 'moss1'][v]; k = 10 if lod == 0 else 5; S = [.46, .44][v]; nz = Noise(30 + v); X, Y = np.meshgrid(np.linspace(-.5, .5, k), np.linspace(-.5, .5, k)); r = np.hypot(X, Y * [1, 1.22][v]) * 2; q = np.stack([X * 4 + 5, Y * 4 + 5, X * 0], -1); lump = nz(q); Z = np.clip(1 - r ** 2.2, 0, 1) ** .8 * (.020 + .024 * lump) + .013 - .022 * np.clip(r - .80, 0, 1); b = Build(); P = np.stack([X * S, Y * S, Z], -1); b.grid(P, g, 1., 0., .5, up=.35); b.c = [(float(np.clip(.62 + .38 * min(1, (z - .012) / .018), 0, 1)), 0, .5) for z in Z.ravel()]; return b
    for v in range(2): put(f'moss_v{v + 1}', moss(v, 0), moss(v, 1))
    # ---- mushrooms
    def shroom(lod):
        r = np.random.default_rng(180); b = Build(); u0, v0, u1, v1 = REG['mush'][:4]; uv = lambda x, y: (u0 + (u1 - u0) * x, v0 + (v1 - v0) * y)
        for i, (x, y, H, R, n, full) in enumerate([(0, 0, .058, .033, 12, 1), (.038, .020, .038, .023, 12, 0), (-.030, .028, .029, .017, 8, 0), (.013, -.036, .020, .012, 6, 0)][:4 if lod == 0 else 3]):
            n = n if lod == 0 else 6; tl = np.array([r.normal(0, .16), r.normal(0, .16), 1]); H += .010; top = np.array([x, y, 0]) + tl * H; V, N, C, F, UV = [], [], [], [], []
            prof = [(1., -.16, .60), (.90, .16, .70), (.52, .42, .88)] if full and lod == 0 else [(1., -.12, .6), (.66, .34, .82)]; m = len(prof)
            for k, (q, z, t) in enumerate(prof):
                e = np.array([prof[max(0, k - 1)][:2], prof[min(m - 1, k + 1)][:2]]); d2 = (e[0] - e[1]) if k < m - 1 else np.array([q, z - .52]); nr, nz_ = (-d2[1], d2[0]); nr, nz_ = (abs(nr), abs(nz_))
                for j in range(n + 1): g = tau * j / n; d = np.array([math.cos(g), math.sin(g), 0]); V.append(top + d * R * q * (1 + .05 * math.sin(3 * g + i)) + UPV * R * z); N.append(unit(d * nr + UPV * nz_)); C.append((1, 0, .5)); UV.append(uv(j / n, .42 + (t - .6) * 1.4))
            for k in range(m - 1):
                for j in range(n): a = k * (n + 1) + j; F.append((a, a + 1, a + n + 2, a + n + 1))
            k = len(V); V.append(top + UPV * R * .52); N.append(UPV); C.append((1, 0, .5)); UV.append(uv(.5, .97)); a = (m - 1) * (n + 1); F += [(a + j, a + j + 1, k) for j in range(n)]
            if lod == 0 and i < 2:                    # gills: shallow cone with normals of its own
                k = len(V); V += [V[j] for j in range(n + 1)] + [top + UPV * R * .02]; N += [unit(-UPV + np.array([math.cos(tau * j / n), math.sin(tau * j / n), 0]) * .3) for j in range(n + 1)] + [-UPV]; C += [(.62, 0, .5)] * (n + 1) + [(.4, 0, .5)]; UV += [uv(j / n, .36) for j in range(n + 1)] + [uv(.5, .22)]; F += [(k + j + 1, k + j, k + n + 1) for j in range(n)]
            p = [6, 4, 4, 3][i] if lod == 0 else 3; k = len(V)
            for t, q in ((-.15, 1.15), (1., .8)):
                for j in range(p + 1): g = tau * j / p; d = np.array([math.cos(g), math.sin(g), 0]); V.append(np.array([x, y, 0]) + tl * H * t + d * R * .24 * q); N.append(d); C.append((.75, 0, .5)); UV.append(uv(j / p, .03 + .28 * max(0, t)))
            for j in range(p): F.append((k + j, k + j + 1, k + p + 2 + j, k + p + 1 + j))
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
    for o in obs:                               # contract: the winding agrees with the stored normals
        me = o.data; me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); V = np.array([v.co for v in me.vertices]); L = np.array([t.loops for t in me.loop_triangles]); N = np.array([n.vector for n in me.corner_normals])[L].mean(1); c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); A = np.linalg.norm(c, axis=1); bad = A[(c * N).sum(1) < 0].sum() / A.sum(); assert bad < .05, (o.name, bad)
    for o in obs: o.data.name = o.name
    out = OUT + '/cover.glb' if '--test' not in sys.argv else TMP + '/cover_test.glb'; rb.export_glb(out, obs, quality=88); plain_floats(out)
