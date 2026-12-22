"""drywall_v1..3: every stone is a closed body with its own grid, mesh and texels, so that nothing bleeds from one stone to the next.
Both ends of every variant follow the same toothed line (EDGE): modules placed 2.6 m apart interlock in any order."""
from stonepaint import *
BODY, TOP = .435, .55
FOOT = -.255
EDGE = [(FOOT, .115, .070), (.115, .275, -.045), (.275, BODY, .085), (BODY, TOP, -.055)]      # z range of the end stones and shift of the end line
face_y = lambda z: .236 - .055 * max(z, 0) / BODY                                            # the faces lean inwards


def turn(r, tilt): q, _ = np.linalg.qr(np.eye(3) + r.normal(0, tilt, (3, 3))); return q * np.sign(np.diag(q))


class Block(Stone):
    """one stone: box with rounded edges, cut by random planes"""
    def __init__(s, r, c, half, tilt=.04, rr=.05, facets=5, cut=(.80, .96), h=.0072, kind='face', rough=1.):
        s.c, s.half, s.R, s.kind = np.array(c, float), np.array(half, float), turn(r, tilt), kind; s.rr = min(rr, s.half.min() * .94); s.cuts = []; s.o = {}; s.soil = s.score = None; s.seed = int(r.integers(1 << 30))
        for _ in range(facets): n = r.normal(0, 1, 3) / s.half ** .5; n /= np.linalg.norm(n); s.cuts.append((n, np.linalg.norm(n * s.half) * r.uniform(*cut)))
        ext = np.abs(s.R) @ s.half + .032; h = (.0072, .0086, .0100)[int(np.searchsorted((.12, .19), s.half.max()))]; g = s.g = Grid(s.c - ext, s.c + ext, h); p = np.stack(np.broadcast_arrays(g.X - s.c[0], g.Y - s.c[1], g.Z - s.c[2]), -1) @ s.R; q = np.abs(p) - (s.half - s.rr); d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - s.rr
        for n, k in s.cuts: d = smax(d, p @ n - k, min(.020, s.half.min() * .40))
        b = float(s.half.min()); s.f = (d + (g.noise(max(.10, b * 1.6), s.seed % 9973, min(.0065, b * .075)) + g.noise(.045, s.seed % 9967, min(.0028, b * .04))) * rough).astype(np.float32); s.area = 8 * (s.half[0] * s.half[1] + s.half[1] * s.half[2] + s.half[0] * s.half[2])

    def ao(s, P, N): return s.wall.ao(P, N)


# ------------------------------------------------------------------ layout of one face: lowest free place first, sizes at random
def face_layout(r, side, big):
    """skyline packing in (x, z): list of (x0, x1, z0, z1, end)"""
    dx = .01; x = np.arange(-1.40, 1.40, dx) + dx / 2; H = np.full(len(x), FOOT); out = []; joints = []
    lim = lambda z: next((e for a, b, e in EDGE if z < b - .004), EDGE[-1][2])
    def free(z): e = lim(z); return (x > -1.3 + e) & (x < 1.3 + e)
    ends = {-1: 0, 1: 0}; spots = [r.uniform(-1.0, -.45), r.uniform(-.1, .25), r.uniform(.55, .9)][:big]
    for k in range(400):
        best = None
        for s in (-1, 1):                         # end stones go in as soon as their bed is ready
            if ends[s] > 2: continue
            z0, z1, e = EDGE[ends[s]]; w = r.uniform(.20, .36) if ends[s] != 1 else r.uniform(.17, .27); X = s * 1.3 + e; a, b = (X, X + w) if s < 0 else (X - w, X); m = (x > a) & (x < b)
            if H[m].max() <= z0 + .02: best = (a, b, z0, z1, s); ends[s] += 1; break
        if best: a, b, z0, z1, s = best; out.append((a, b, z0, z1, s)); m = (x > a) & (x < b); H[m] = z1; joints += [(a, z0, z1), (b, z0, z1)]; continue
        m = np.zeros(len(x), bool)
        for i, X in enumerate(x): m[i] = X > -1.3 + max(lim(H[i]), -.02) and X < 1.3 + min(lim(H[i]), .02)
        T = np.where(m & (H < BODY - .045), H, 9.)
        if T.min() > 8: break
        i = int(T.argmin()); a = b = i; tol = .012
        while a > 0 and T[a - 1] < T[i] + tol: a -= 1
        while b < len(x) - 1 and T[b + 1] < T[i] + tol: b += 1
        gap = (b - a + 1) * dx; X0 = x[a] - dx / 2; z0 = float(T[a:b + 1].max()); low = z0 < -.02
        if gap < .055 and not low: H[a:b + 1] = min([H[q] for q in (a - 1, b + 1) if 0 <= q < len(x)] + [BODY]); continue      # wedge stones fill it later
        if low and any(X0 < s < X0 + gap for s in spots): w = r.uniform(.40, .55); h = r.uniform(.150, .205) - z0
        else: w = r.choice([r.uniform(.13, .19), r.uniform(.19, .30), r.uniform(.28, .38)], p=[.30, .48, .22]); h = r.uniform(.42, .85) * w if w > .2 else r.uniform(.6, 1.15) * w; h = min(max(h, .065), .185) if not low else r.uniform(.055, .150) - z0
        if gap - w < .12: w = gap if gap < .42 else gap * r.uniform(.4, .6)
        X1 = X0 + w
        if r.random() < .5 and gap > w + .01: X1 = X0 + gap; X0 = X1 - w
        for J, u0, u1 in joints:                  # a joint must not run on through the next course
            if abs(X1 - J) < .035 and abs(u1 - z0) < .03 and X1 < x[b] - .05: X1 += .055
        z1 = z0 + h
        for q in (a - 1, b + 1):                  # break the course line
            if 0 <= q < len(x) and abs(H[q] - z1) < .022: z1 += r.choice([-.035, .035])
        if z1 > BODY - .065: z1 = BODY + r.uniform(-.012, .012)
        if z1 - z0 < .045: z1 = z0 + .05
        q = (x > X0) & (x < X1); out.append((X0, X1, z0, z1, 0)); H[q] = z1; joints += [(X0, z0, z1), (X1, z0, z1)]
    return out


def drywall_blocks(v):
    r = np.random.default_rng([4915, 4926, 4937][v]); B = []; big = [3, 2, 3][v]; gap = .0035
    lay = {s: face_layout(r, s, big) for s in (-1, 1)}
    def put(a, b, z0, z1, y, dp, **k):
        ang = k.pop('ang', r.random() < .36); B.append(Block(r, [(a + b) / 2, y, (z0 + z1) / 2], [max((b - a) / 2 - gap, .02), dp, max((z1 - z0) / 2 - gap * .4, .02)], tilt=k.pop('tilt', .030), rr=r.uniform(.012, .022) if ang else r.uniform(.038, .070), facets=7 if ang else 5, cut=(.76, .94) if ang else (.84, .98), **k))
    for s, L in lay.items():
        for a, b, z0, z1, end in L:
            zc = (z0 + z1) / 2; f = face_y(zc) + r.normal(0, .009)
            if end and s > 0 and abs(z0 - EDGE[1][0]) > .01: continue                       # end stones of the first and third course run through the wall
            if end and abs(z0 - EDGE[1][0]) > .01: put(a, b, z0, z1, r.normal(0, .004), f - .004, tilt=.022, kind='end'); continue
            dp = r.uniform(.095, .118) if not end else (f + .012) / 2; put(a, b, z0, z1, s * (f - dp), dp, kind='end' if end else 'face')
    X, e = -1.3 + EDGE[3][2], 1.3 + EDGE[3][2]; W = r.uniform(.30, .50, [6, 7, 6][v]); W *= (e - X) / W.sum(); hs = r.uniform(.043, .056, len(W))
    for w, h in zip(W, hs): B.append(Block(r, [X + w / 2, r.normal(0, .010), BODY + h * .94 + r.uniform(-.004, .010)], [w / 2 - .004, r.uniform(.175, .215), h], tilt=.030, rr=h * r.uniform(.45, .9), facets=7, cut=(.80, .96), kind='cap')); X += w
    # wedge stones: the widest holes of each face get one that fits; none near the open ends, where nothing would hold it
    for s in (-1, 1):
        xs, zs = np.arange(-1.09, 1.09, .012), np.arange(.02, BODY + .03, .012); GX, GZ = np.meshgrid(xs, zs, indexing='ij'); yy = np.array([face_y(z) for z in zs]); P = np.stack([GX, s * (np.broadcast_to(yy, GX.shape) - .030), GZ], -1).reshape(-1, 3); D = np.full(len(P), .045)
        for b in B: D = np.minimum(D, b.g.sample(b.f, P) + 9 * ((P < b.g.lo) | (P > b.g.lo + b.g.h * (np.array(b.g.shape) - 1))).any(1))
        for _ in range(13):
            k = int(D.argmax()); q = min(D[k], .034)
            if q < .011: break
            e = np.array([r.uniform(1.0, 1.7), 1.5, r.uniform(.9, 1.15)]) * (q + .002); b = Block(r, P[k] - [0, s * (1.2 * q + .004), 0], e, tilt=.28, rr=q * .7, facets=6, cut=(.76, .94), kind='wedge', rough=.6); B.append(b); D = np.minimum(D, np.linalg.norm((P - P[k]) / (e * [1, 1, 1]), axis=1) * q - q)
    bank = Bank(v)
    for k in range([5, 7, 6][v]):                 # rolled off, bedded in the soil at the foot
        s = r.choice([-1, 1]); q = r.uniform(.040, .085); x, y = r.uniform(-1.05, 1.05), s * r.uniform(.24, .28); B.append(Block(r, [x, y, max(float(bank(np.array([x]), np.array([y]))[0]) + q * .3, -.040)], q * np.array([r.uniform(.8, 1.3), r.uniform(.7, 1.), r.uniform(.55, .8)]), tilt=.7, rr=q * r.uniform(.3, .6), facets=7, cut=(.74, .94), kind='loose'))
    return B


# ------------------------------------------------------------------ soil bank
class Bank:
    """height of the soil along both feet: a steep narrow wedge, so that on a slope the foundation stones show and no plinth; uneven along the wall, the same section at both ends"""
    def __init__(s, v): s.v = v; s.n = Noise(700 + v)
    def __call__(s, X, Y):
        q = np.stack(np.broadcast_arrays(X + 9., Y + 5., 0. * X), -1).astype(np.float32); inn = smooth(1.28 - np.abs(X), 0, .30); n = (s.n.fbm(q * [1, .3, 1], 2.6, 3) - .5) * 2 * inn; fine = (s.n.fbm(q + 3, 11., 3) - .5) * 2 * (.25 + .75 * inn); d = np.maximum(np.abs(Y) - .175, 0)
        return .030 + .20 * n - 1.7 * d + fine * .012 - .12 * smooth(np.abs(X), 1.30, 1.40)
    def mesh(s, name='bank'):
        x = np.concatenate([[-1.40, -1.35], np.linspace(-1.30, 1.30, 27), [1.35, 1.40]]); V, F = [], []
        for sd in (-1, 1):
            y = np.array([.10, .180, .205, .235, .265, .30, .335]) * sd; b = len(V); X, Y = np.meshgrid(x, y, indexing='ij'); Z = s(X, Y); V += list(np.stack([X, Y, Z], -1).reshape(-1, 3)); m = len(y)
            for i in range(len(x) - 1):
                for j in range(m - 1): a = b + i * m + j; f = (a, a + m, a + m + 1, a + 1); f = f if sd > 0 else f[::-1]; F += [(f[0], f[1], f[2]), (f[0], f[2], f[3])]
        return np.array(V, np.float32), np.array(F)

    def normal(s, P): e = .012; X, Y = P[:, 0], P[:, 1]; n = np.stack([(s(X - e, Y) - s(X + e, Y)) / (2 * e), (s(X, Y - e) - s(X, Y + e)) / (2 * e), np.ones(len(P))], 1); return (n / np.linalg.norm(n, axis=1, keepdims=True)).astype(np.float32)


CORE = (1.13, .10, .40)                           # half length, half depth, top of the dark earth inside


class Wall(Stone):
    """union of the blocks on one coarse grid (occlusion, far shells, resting height of leaves) plus the blocks themselves for the near tiers"""
    def __init__(s, v):
        s.v, s.blocks, s.bank = v, drywall_blocks(v), Bank(v); g = Grid((-1.46, -.56, -.29), (1.46, .56, .66), .0112); f = g.full(9.); s.idv = np.zeros(g.shape, np.int16); tone = np.array([(124, 119, 111), (121, 116, 108), (125, 119, 109)][v], float); r = np.random.default_rng(80 + v)
        super().__init__(f'drywall_v{v + 1}', g, f, side=[90, 270, 90][v], lichen=.55, warm=.55, disp_seed=60 + v, tone=tone, own_relief=True, box=.06, coarse=2, splash=.6, fine=.6)
        for i, b in enumerate(s.blocks):
            b.wall = s; b.key = f'{s.key} stone {i}'; b.ids = lambda P, i=i: np.full(len(P), i % 400); b.o = dict(side=s.o['side'], lichen=.55, spread=min(1., b.area / 9.), warm=.55, disp_seed=60 + v, tone=tone, own_relief=True, splash=.6, fine=.55, damp=.9, ao_ref=.92, litter=.25)
            b.relief([('rock_face_04', 60 + i, .60, .011 * min(1, b.half.min() / .05)), ('rock_boulder_dry', 61 + i, .8, .005 * min(1, b.half.min() / .05))], fade=(-.30, -.24)); b.moss({'cap': .34, 'face': .20, 'end': .16, 'wedge': .05, 'loose': .10}[b.kind] + [.06, .12, 0][v], b.o['side'], 3400 + 71 * v + i, thick=.8); b.finish()
            a = np.maximum(np.ceil((b.g.lo - g.lo) / g.h).astype(int), 0); e = np.minimum(np.floor((b.g.lo + b.g.h * (np.array(b.g.shape) - 1) - g.lo) / g.h).astype(int) + 1, g.shape); sl = tuple(slice(p, q) for p, q in zip(a, e)); P = np.stack(np.meshgrid(*(g.ax[k][sl[k]] for k in range(3)), indexing='ij'), -1); w = b.g.sample(b.f, P.reshape(-1, 3)).reshape(P.shape[:3]); m = w < s.f[sl]; s.f[sl] = np.where(m, w, s.f[sl]); s.idv[sl] = np.where(m, i, s.idv[sl])
        core = np.maximum(np.maximum(np.abs(g.X) - CORE[0], np.abs(g.Y) - CORE[1]), np.maximum(g.Z - CORE[2], -g.Z - .24)); s.core = np.minimum(s.f, .3) - core; s.f = smin(np.minimum(s.f, .3), core, .006); X, Y = np.meshgrid(g.ax[0], g.ax[1], indexing='ij'); fs = ((g.Z - s.bank(X, Y).astype(np.float32)[..., None]) * .82); fs = np.maximum(fs, np.maximum(np.abs(g.X) - 1.39, np.abs(g.Y) - .485)); s.soil = np.clip((s.f - fs) / .02, -1, 1).astype(np.float32); s.f = smin(s.f, fs, .008).astype(np.float32); s.score = g.full(-3.); s.th = g.full(0.)
        for b in s.blocks:                        # moss of the far shell comes from the stones
            i, P = b.g.band(b.f, .02); q = tuple(np.clip(np.round((P - g.lo) / g.h).astype(int), 0, np.array(g.shape) - 1).T); np.maximum.at(s.score, q, b.score.ravel()[i]); np.maximum.at(s.th, q, b.th.ravel()[i])
        s.finish()

    def ids(s, P): q = np.clip(np.round((P - s.g.lo) / s.g.h).astype(int), 0, np.array(s.g.shape) - 1); return s.idv[tuple(q.T)].astype(int) % 400

    def hidden(s, i, P):
        """deep enough inside a neighbour, the soil or the core to be invisible"""
        h = (P[:, 2] < s.bank(P[:, 0], P[:, 1]) - .012) & (np.abs(P[:, 1]) < .45) & (np.abs(P[:, 0]) < 1.33); h |= (np.abs(P[:, 0]) < CORE[0] - .01) & (np.abs(P[:, 1]) < CORE[1] - .01) & (P[:, 2] < CORE[2] - .01) & (P[:, 2] > -.24); lo, hi = P.min(0), P.max(0)
        for j, b in enumerate(s.blocks):
            a, e = b.g.lo, b.g.lo + b.g.h * (np.array(b.g.shape) - 1)
            if j == i or (a > hi).any() or (e < lo).any(): continue
            m = ((P > a) & (P < e)).all(1); h[m] |= b.g.sample(b.f, P[m]) < -.005
        return h

    def build(s, tris):
        """near mesh: closed stones, faces nobody can see removed; returns the object"""
        raw = []
        for i, b in enumerate(s.blocks): V, Q = surface_nets(b.g, manifold(ndi.gaussian_filter(b.f, .7), b.g.h)); o = mesh('raw', V, Q); clean(o, (), None, .05); V, F, _ = arr(o); h = s.hidden(i, V); T = V[F]; a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; vis = a[~h[F].all(1)].sum(); raw.append((o, vis, a.sum()))
        BV, BF = s.bank.mesh(); keep = [k for k in range(len(raw)) if raw[k][1] > .0010]; w = {k: raw[k][1] ** .72 for k in keep}; free = tris - len(BF) - 12; VV, FF, LL, PP = [], [], [], []; base = lab = 0; s.area_ = {k: raw[k][1] for k in keep}
        for k in range(len(raw)):
            o, vis, tot = raw[k]
            if k in w:
                want = free * w[k] / sum(w.values()); n = max(24, int(want * min(3., tot / vis) * .94)); q = decimate(o, n, 'part'); clean(q, (), FOOT + .004, .05); orient(q, s.blocks[k].g, s.blocks[k].f, .01); V, F, _ = arr(q); m = ~s.hidden(k, V)[F].all(1); c = V[F].mean(1); m |= ~s.hidden(k, c); F = F[m]; u, inv = np.unique(F, return_inverse=True); q2 = mesh('part2', V[u], inv.reshape(-1, 3)); L = unfold(q2, charts(q2, 3 if vis > .012 else 2, buried=-9, flat=.25)); V, F, _ = arr(q2); VV.append(V); FF.append(F + base); LL.append(L + lab); PP.append(np.full(len(F), k)); base += len(V); lab += L.max() + 1; bpy.data.objects.remove(q); bpy.data.objects.remove(q2)
            bpy.data.objects.remove(o)
        half = np.array([1, 1, 1]) * CORE; cv = np.array([[x * CORE[0], y * CORE[1], z] for x in (-1, 1) for y in (-1, 1) for z in (-.02, CORE[2])], np.float32); cf = np.array([(0, 1, 3), (0, 3, 2), (4, 6, 7), (4, 7, 5), (0, 4, 5), (0, 5, 1), (2, 3, 7), (2, 7, 6), (1, 5, 7), (1, 7, 3)]); VV += [BV, cv]; FF += [BF + base, cf + base + len(BV)]; LL += [np.where(BV[BF[:, 0], 1] < 0, 0, 1) + lab, np.array([0, 0, 1, 1, 2, 2, 3, 3, 4, 4]) + lab + 2]; PP += [np.full(len(BF), -1), np.full(len(cf), -2)]
        V, F, s.part = np.concatenate(VV), np.concatenate(FF), np.concatenate(PP); assert len(np.unique(s.part)) == len(keep) + 2 and len(F) > .8 * tris, 'stones are missing'; o = mesh(s.key + '__lod0', V, F); V2, F2, _ = arr(o); assert (F2 == F).all(); seams(o, F, np.concatenate(LL)); s.vpart = np.zeros(len(V), int); s.vpart[F.ravel()] = np.repeat(s.part, 3); return o

    def open_faces(s, o):
        """how far the sky reaches every face: joints need fewer texels"""
        V, F, _ = arr(o); T = V[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12); return s.ao(T.mean(1), n.astype(np.float32))

    def vertex_normals(s, V, part=None):
        part = s.vpart if part is None else part; N = np.tile(np.array([0, 0, 1.], np.float32), (len(V), 1))
        for k in np.unique(part):
            m = part == k
            if k >= 0: b = s.blocks[k]; N[m] = b.g.normals(b.g.grad(b.f, .010 / b.g.h), b.g.project(b.f, b.G, V[m], 2))
            elif k == -1: N[m] = s.bank.normal(V[m])
            else: q = V[m] * [0, 1, .2]; N[m] = q / np.linalg.norm(q, axis=1, keepdims=True)
        return N

    def owner(s, V):
        """part of every vertex of a decimated copy: the surface it lies on"""
        best = np.abs(V[:, 2] - s.bank(V[:, 0], V[:, 1])) + .004 + 9 * (np.abs(V[:, 1]) < .19); out = np.full(len(V), -1); c = np.maximum(np.maximum(np.abs(V[:, 0]) - CORE[0], np.abs(V[:, 1]) - CORE[1]), V[:, 2] - CORE[2]); m = np.abs(c) < .002; out[m] = -2; best[m] = .002
        for j in s.area_:
            b = s.blocks[j]; m = ((V > b.g.lo) & (V < b.g.lo + b.g.h * (np.array(b.g.shape) - 1))).all(1); d = np.full(len(V), 9.); d[m] = np.abs(b.g.sample(b.f, V[m])); m = d < best; out[m] = j; best[m] = d[m]
        return out


def paint_wall(st, tx, m, dens, seed):
    """each part on its own: texels never see the colour of a neighbour"""
    part = st.part[tx.t[m] - tx.base[tx.i[m[0]]]]; n = len(m); C, N, S = (np.zeros((n, 3), np.float32) for _ in range(3)); R, A, H = (np.zeros(n, np.float32) for _ in range(3))
    for k in np.unique(part):
        q = np.flatnonzero(part == k); mm = m[q]; P = tx.P[mm]
        if k >= 0: r = paint_stone(st.blocks[k], tx, mm, dens, seed)
        elif k == -1:
            nn = st.bank.normal(P); W = photo.weights(nn); g1, g2 = Noise(seed + 1), Noise(seed + 2); px = dens * 1.25; LT, LS = photo.project(photo.load('forrest_ground_01', min(1000, px)), P, W, seed + 6, .8); LV, VS = photo.project(photo.load('forest_leaves_04', min(1000, px)), P, W, seed + 8, .8); w = smooth(g1.fbm(P + 7, 4.5, 4) + .22 * (LV[:, 3] - .5), .47, .57) * .85; ao = np.clip(st.ao(P, nn) / .95, 0, 1); c = mix(tint(LT[:, :3], (94, 84, 72), .4), tint(LV[:, :3], (106, 91, 73), .5), w) * (.72 + .5 * g2.fbm(P + 7, 9., 3))[:, None]; ao = np.maximum(ao, .55); r = c * (.62 + .38 * ao)[:, None], nn, LS * (1 - w[:, None]) + VS * w[:, None] * .8, np.full(len(P), .94, np.float32), ao, 0 * ao
        else: nn = tx.N[mm]; L, _ = photo.project(photo.load('forrest_ground_01', min(1000, dens)), P, photo.weights(nn), 3, .8); ao = np.clip(st.ao(P, nn), 0, 1); r = tint(L[:, :3], (52, 45, 38), .4), nn, 0 * nn, np.full(len(P), .95, np.float32), ao, 0 * ao
        C[q], N[q], S[q], R[q], A[q], H[q] = r
    return C, N, S, R, A, H


def finish_tier(st, q, mat, N, V):
    ao = .60 + .40 * st.ao(V, N) ** .8; C = np.ones((len(V), 4), np.float32); C[:, :3] = ao[:, None]; a = q.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', C.ravel()); q.data.color_attributes.active_color_index = 0; q.data.color_attributes.render_color_index = 0; q.data.materials.clear(); q.data.materials.append(mat); set_normals(q, N); return q


def wall_chain(st, o, tris1, mat, ready):
    """lod0, lod1 (same texels, decimated stones) and the far shells"""
    V, F, _ = arr(o); out = [finish_tier(st, o, mat, o_normals[o.name], V)]; q = decimate(o, tris1, st.key + '__lod1'); bpy.context.view_layer.update()
    for a in list(q.data.color_attributes): q.data.color_attributes.remove(a)
    fit, e = fit_box(q, *visible_box(V, F)); V1, F1, _ = arr(q); N = st.vertex_normals(V1, st.owner(V1)); T = V1[F1]; fn = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); bad = ((fn * N[F1].mean(1)).sum(1) < 0).mean(); print('   %s %d tris, box error %.3f, faces against their normal %.3f' % (q.name, len(F1), e, bad), flush=True); out.append(finish_tier(st, q, mat, N, V1)); far = ready[f'{st.key}__lod2']; out.append(finish_tier(st, far, mat, o_normals[far.name], arr(far)[0])); return out
