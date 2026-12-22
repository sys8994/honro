"""Simulated garments -> low meshes with hems + 2k cloth atlas (weave, seams, stitching, dye variation, fold normals, AO)."""
from clothlib import *
from raster import *
import robe, trousers, sleeves, skirt
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from PIL import Image
S = 2048
GREEN, OLIVE, IVORY, CHAR = [np.array(c, np.float32) / 255 for c in ((55, 66, 57), (80, 77, 55), (204, 190, 170), (54, 51, 48))]
HL = dict(robe=.0193, trousers=.0270, sleeves=.0155, skirt=.0262)


def load():
    """[(garment name, Garment, simulated positions)]"""
    out = []
    for n, m in (('robe', robe), ('trousers', trousers), ('sleeves', sleeves), ('skirt', skirt)):
        G = m.garment(); G = G[0]; d = np.load(f'{WORK}/sim_{n}.npz'); assert len(d['Y']) == len(G.used), (n, len(d['Y']), len(G.used)); G.F = d['F']; Y = d['Y'] if n == 'sleeves' else shape(d['Y'], n); out.append((n, G, slim_side(Y, G.R[:, :2]) if n == 'robe' else Y))
    return out


def arm_polar(p, s):
    """position along the upper arm, angle and radius around it (s = side)"""
    A, d = robe.A0, robe.arm; q = p * [s, 1, 1] - A; t = q @ d; e1 = unit(np.array([0, 1., 0]) - d * d[1]); e2 = np.cross(d, e1); r = q - np.outer(t, d); return t, np.arctan2(r @ e2, r @ e1), np.linalg.norm(r, axis=1), e1, e2


def tuck_sleeves(GS):
    """under-sleeves stay inside the robe sleeve up to its hem. Returns, per vertex, the distance beyond the hem (negative = covered)"""
    d = {n: (G, Y) for n, G, Y in GS}; G, Y = d['robe']; T = bvh(Y, G.F); us, X = d['sleeves']; out = np.zeros(len(X)); back = G.P[0]; fr = {1: G.P[1], -1: G.P[2]}; per = G.unpack(Y)
    for s, k in ((1, 'L'), (-1, 'R')):
        e = np.r_[per[0][back.ids['end' + k]], per[1 if s > 0 else 2][fr[s].ids['end' + k]]]; te, ae, _, e1, e2 = arm_polar(e, s); o = np.argsort(ae); bins = np.linspace(-np.pi, np.pi, 37); hem = np.array([te[abs((ae - b + np.pi) % (2 * np.pi) - np.pi) < .35].min() if (abs((ae - b + np.pi) % (2 * np.pi) - np.pi) < .35).any() else te.min() for b in bins]); hem = gaussian_filter(hem[:-1], 1., mode='wrap'); hem = np.r_[hem, hem[:1]]
        m = np.where(np.sign(X[:, 0]) == s)[0]; t, a, r, _, _ = arm_polar(X[m], s); over = t - np.interp(a, bins, hem); out[m] = over; rr = r.copy()
        for i in np.where(over < .012)[0]:
            c = robe.A0 + robe.arm * t[i]; di = np.cos(a[i]) * e1 + np.sin(a[i]) * e2; h = T.ray_cast(Vector(c * [s, 1, 1]), Vector(di * [s, 1, 1]), .16)
            if h[0] is not None: rr[i] = min(rr[i], max(.036, h[3] - .007 * smoothstep(.012, -.004, over[i])))
        dr = np.zeros((len(X), 1)); dr[m, 0] = rr - r; dr = np.minimum(dr, smooth(dr, us.F, 3, .5)); X[m] += (dr[m] * (np.outer(np.cos(a), e1) + np.outer(np.sin(a), e2))) * [s, 1, 1]
    return out


def covered(v, n, f, tree, reach, erode=1):
    """vertices hidden below another layer (outward ray hits it), shrunk by some rings"""
    c = np.array([tree.ray_cast(Vector(p + m * .0008), Vector(m), reach)[0] is not None for p, m in zip(v, n)])
    for _ in range(erode): k = c.copy(); np.logical_and.at(k, f.reshape(-1), np.repeat(c[f].all(1), 3)); c = k
    return c


def buried(p, q, x, nn, items):
    """skirt triangles above mid-thigh that lie well under another panel (never seen: the layers there share their weights)"""
    others = [a for n, a in items if n == 'skirt' and a is not p]; T = bvh(np.concatenate([a._X for a in others]), np.concatenate([a.f + k for a, k in zip(others, np.cumsum([0] + [len(a._X) for a in others[:-1]]))])); out_ = unit(x * [1, 0, 1]); up = np.where((nn * out_).sum(1, keepdims=True) < 0, -nn, nn)
    c = (x[:, 1] > .74) & np.array([T.ray_cast(Vector(a + b * .0006), Vector(b), .035)[0] is not None for a, b in zip(x, up)])
    for _ in range(2): k = c.copy(); np.logical_and.at(k, q.f.reshape(-1), np.repeat(c[q.f].all(1), 3)); c = k
    return c[q.f].all(1)


def pack(sizes, pad=8):
    """shelf packing with free 90 degree turns -> px per metre, [(x, y, turned)]"""
    def fit(k):
        it = []
        for i, (w, h) in enumerate(sizes): w, h = w * k + 2 * pad, h * k + 2 * pad; t = h > w; it.append((min(w, h), max(w, h), i, t))
        it.sort(reverse=True); pos = [None] * len(sizes); shelves = []; y = 0
        for h, w, i, t in it:
            for s in shelves:
                if s[2] + w <= S and h <= s[1]: pos[i] = (s[2] + pad, s[0] + pad, t); s[2] += w; break
            else:
                if y + h > S or w > S: return None
                shelves.append([y, h, w]); pos[i] = (pad, y + pad, t); y += h
        return pos
    lo, hi = 200., 2000.
    for _ in range(24):
        m = (lo + hi) / 2; lo, hi = (m, hi) if fit(m) else (lo, m)
    return lo, fit(lo)


def ao(pts, nrm, tree, n=32, dist=.11, seed=0):
    """open share of the hemisphere: folds of the same sheet and the body, never another layer (layers move apart)"""
    rng = np.random.default_rng(seed); d = rng.normal(size=(n, 3)); d = unit(d); out = np.ones(len(pts))
    for i, (p, m) in enumerate(zip(pts, nrm)):
        o = Vector(p + m * .0035); h = 0.
        for k in d:
            q = m * 1.02 + k; r = tree.ray_cast(o, Vector(q / np.linalg.norm(q)), dist)
            if r[0] is not None: h += 1 - (r[3] / dist) ** 1.0 * .6
        out[i] = 1 - h / n
    return out


def hem(uv, X, N, ids, p, depth=.011, thick=.0022):
    """turned-under edge: outer edge, thickness, inner fold. Returns extra verts and faces for an ordered boundary run"""
    ids = np.array(ids); E = X[ids]; n = N[ids]; t = unit(np.gradient(E, axis=0)); U = uv[ids]; tu = unit(np.gradient(U, axis=0)); inw = np.stack([-tu[:, 1], tu[:, 0]], 1); c = p.uv.mean(0)
    # inward direction in the pattern, then the matching 3-D direction from the neighbourhood of the edge
    q = U + inw * depth
    tree = p._bt; good = np.array([(lambda r: np.hypot(r[0][0] - a[0], r[0][1] - a[1]))(tree.find_nearest(Vector((a[0], a[1], 0)))) for a in q]); inw = inw * (1 if np.median(good) < depth * .3 else -1); q = U + inw * depth
    D = p.sample(q, p._X) - E; D = D - t * (D * t).sum(1, keepdims=True); D = unit(D)
    r1 = E - n * thick * .5 - D * thick * .5; r2 = E - n * thick; ni = unit(p.sample(q, p._n)); r3 = p.sample(q, p._X) - ni * thick * 1.7; e_ = r3 - E; over_ = (e_ * n).sum(1) + thick * 1.1; r3 = r3 - n * np.maximum(over_, 0)[:, None]        # the fold follows the cloth and never rises above the edge plane
    V = np.concatenate([E, r1, r2, r3]); k = len(ids); nn = np.concatenate([unit(n * .75 - D * .6), -D, unit(-n - D * .3), -n]); UV = np.concatenate([U, U + inw * thick * .5, U + inw * thick, q])
    f = quads_to_tris(np.array([(r * k + i, r * k + i + 1, (r + 1) * k + i + 1, (r + 1) * k + i) for r in range(3) for i in range(k - 1)])); return V, nn, UV, f


if __name__ == '__main__':
    import time; t0 = time.time(); GS = load(); over = tuck_sleeves(GS); bv, bf, BODY = body(); BODY = shape(BODY, 'body'); RT_ = bvh(GS[0][2], GS[0][1].F); 
    def own_ao(n, G, Y, Ns):
        if n != 'skirt': return ao(Y, Ns, bvh(np.r_[Y, BODY], np.r_[G.F, bf + len(Y)]))
        out = np.ones(len(Y)); k = np.repeat(np.arange(len(G.P)), [len(p.f) for p in G.P])
        for i in range(len(G.P)): f = G.F[k == i]; u = np.unique(f); out[u] = ao(Y[u], Ns[u], bvh(np.r_[Y, BODY], np.r_[f, bf + len(Y)]))
        return out
    items = []                                                          # one per panel
    for n, G, Y in GS:
        Ns = normals(Y, G.F); Ys = smooth(Y, G.F, 3, .5); A = own_ao(n, G, Y, Ns); curv = ((smooth(Y, G.F, 6, .6) - Y) * Ns).sum(1); per = G.unpack(Y); pn = G.unpack(Ns); ps = G.unpack(Ys); pa = G.unpack(A[:, None]); pc = G.unpack(curv[:, None])
        ov = G.unpack(over[:, None]) if n == 'sleeves' else [None] * len(per)
        for p, o_ in zip(G.P, ov): p._over = o_
        for p, x, xn, xs, xa, xc in zip(G.P, per, pn, ps, pa, pc): p._X = xs; p._hi = x; p._n = xn; p._ao = xa[:, 0]; p._c = xc[:, 0]; p._bt = p.tree(); items.append((n, p))
        print(n, 'ao', A.mean().round(2), f'{time.time() - t0:.0f}s', flush=True)
    lo = [p.uv.min(0) for _, p in items]; size = [np.ptp(p.uv, axis=0) for _, p in items]; ppm, pos = pack(size); print('px per metre', round(ppm))
    def to_uv(i, uv):
        x, y, turn = pos[i]; q = (uv - lo[i]) * ppm; w, h = size[i] * ppm
        if turn: px = np.stack([x + q[:, 1], y + q[:, 0]], 1)           # rotate: v -> x, u -> down
        else: px = np.stack([x + q[:, 0], y + h - q[:, 1]], 1)
        return np.stack([px[:, 0] / S, 1 - px[:, 1] / S], 1)
    # ------------------------------------------------ low meshes
    out = {k: [] for k in ('v', 'n', 'uv', 'f', 'kind', 'pat', 'pid')}; o = 0; bake = []; OV = []; pid = 0; idx = {n: 0 for n, *_ in GS}
    FREE = dict(back=['neck', 'endL', 'endR'], frontL=['neck', 'endL'], frontR=['neck', 'endR'], legL=[], legR=[], usL=[], usR=[])
    for n, G, Y in GS:
        P = G.P; L = []; seams = {'robe': robe.SEAMS, 'trousers': [((0, 'inB'), (0, 'inF'), True), ((1, 'inB'), (1, 'inF'), True), ((0, 'riseF'), (1, 'riseF'), False), ((0, 'riseB'), (1, 'riseB'), False)], 'sleeves': sleeves.SEAMS, 'skirt': []}[n]
        for p in P:
            if n == 'sleeves': lq = sleeves.low_panel(p.name); uv, f, ids = lq.uv, lq.f, lq.ids
            else: uv, f, ids = triangulate(p.segs, HL[n], 3, fine=('hem',) if n in ('skirt', 'trousers') else (), band=(p.uv[:, 1].min(), p.uv[:, 1].min() + .115, .0125) if n == 'trousers' else None)
            X = p.sample(uv, p._X); X = X + (lambda g: g[1] * g[0][:, None] * .0125)(gathers(X)) if n == 'trousers' else X; q = Panel.__new__(Panel); q.uv, q.f, q.ids = uv, f, ids; c = np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]); hn = p.sample(uv[f].mean(1), p._n)
            if (c * hn).sum() < 0: q.f = f[:, ::-1]
            q.X = X; L.append(q)
        g = Garment(L, seams); X = g.pack([q.X for q in L]); N = normals(X, g.F); XP, NP = g.unpack(X), g.unpack(N)
        for p, q, x, nn in zip(P, L, XP, NP):
            i = [a for _, a in items].index(p); base = o; k = list(idx).index(n); out['v'].append(x); out['n'].append(nn); out['uv'].append(to_uv(i, q.uv)); out['f'].append(q.f + o); out['pat'].append(q.uv); out['kind'].append(np.full(len(x), k)); out['pid'].append(np.full(len(x), pid)); bake.append((to_uv(i, q.uv), x, nn, q.f)); y_ = x[q.f][:, :, 1]
            drop = (y_ > 1.070).all(1) if n == 'skirt' else (y_ > 1.0).all(1) if n == 'trousers' else (y_ < 1.080).all(1) & (abs(q.uv[q.f][:, :, 0]) < robe.SW).all(1) if n == 'robe' else np.zeros(len(q.f), bool); out['f'][-1] = q.f[~drop] + o; o += len(x)
            if n == 'skirt': out['f'][-1] = q.f[~(drop | buried(p, q, x, nn, items))] + o - len(x)
            OV.append(p.sample(q.uv, p._over)[:, 0] if n == 'sleeves' else np.zeros(len(x)))
            for e in FREE.get(p.name, ['left', 'right', 'hem']):
                V, hn, U, f = hem(q.uv, x, nn, q.ids[e], p); out['v'].append(V); out['n'].append(hn); out['uv'].append(to_uv(i, U)); out['pat'].append(U); out['kind'].append(np.full(len(V), k)); out['pid'].append(np.full(len(V), pid)); OV.append(np.full(len(V), .09))
                fn = np.cross(V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]); f = f[:, ::-1] if (fn * hn[f].sum(1)).sum() < 0 else f; out['f'].append(f + o); o += len(V)
            pid += 1
    out = {k: np.concatenate(v) for k, v in out.items()}; print('low tris', len(out['f']), [(n, int((out['kind'][out['f'][:, 0]] == i).sum())) for i, n in enumerate(idx)], f'{time.time() - t0:.0f}s', flush=True)
    # the reduced robe has longer chords than the simulated one: tuck the under-sleeves once more, against what is really exported
    ovl = np.concatenate(OV); rf_ = out['f'][out['kind'][out['f'][:, 0]] == 0]; TL = bvh(out['v'], rf_); us_ = np.where((out['kind'] == 2) & (ovl < .015))[0]
    for s in (1, -1):
        k = us_[np.sign(out['v'][us_][:, 0]) == s]; t, a, r, e1, e2 = arm_polar(out['v'][k], s); n_in = 0
        for i, j in enumerate(k):
            best = r[i]; gap = .010 * smoothstep(.015, -.006, ovl[j]) + .001
            for da in (-.16, 0, .16):
                for dt in (-.010, 0, .010):
                    di = (np.cos(a[i] + da) * e1 + np.sin(a[i] + da) * e2) * [s, 1, 1]; h = TL.ray_cast(Vector((robe.A0 + robe.arm * (t[i] + dt)) * [s, 1, 1]), Vector(di), .12)
                    if h[0] is not None: best = min(best, max(.034, h[3] - gap))
            if best < r[i]: out['v'][j] += (np.cos(a[i]) * e1 + np.sin(a[i]) * e2) * [s, 1, 1] * (best - r[i]); n_in += 1
        print('under-sleeve vertices tucked', n_in)
    np.savez(f'{WORK}/cloth_over.npz', over=ovl); np.savez(f'{WORK}/cloth.npz', names=np.array([p.name for _, p in items]), **out)
    # ------------------------------------------------ atlas
    col = np.zeros((S, S, 3), np.float32); col[:] = GREEN; hgt = np.zeros((S, S), np.float32); rough = np.full((S, S), .85, np.float32); occ = np.ones((S, S), np.float32); cover = np.zeros((S, S), bool)
    lin = np.asarray(Image.open(next(f'{SRC}/tex/rough_linen/diffuse.{e}' for e in ('jpg', 'png') if os.path.exists(f'{SRC}/tex/rough_linen/diffuse.{e}'))).convert('L').resize((1024, 1024), 3), np.float32) / 255; lin = (lin - gaussian_filter(lin, 40, mode='wrap')) / lin.std()
    def weave(H, W, seed):
        rng = np.random.default_rng(seed); oy, ox = rng.integers(0, 1024, 2); return lin[np.ix_((np.arange(H) + oy) % 1024, (np.arange(W) + ox) % 1024)]
    mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
    for i, (n, p) in enumerate(items):
        x, y, turn = pos[i]; w, h = size[i] * ppm; W, H = int(np.ceil(w)) + 14, int(np.ceil(h)) + 14                              # local canvas with 7 px margin, row 0 = top of the pattern
        px = lambda q: np.stack([(q[:, 0] - lo[i][0]) * ppm + 7, h - (q[:, 1] - lo[i][1]) * ppm + 7], 1); quv = px(p.uv) / [W, H]; quv[:, 1] = 1 - quv[:, 1]
        at = np.c_[p._ao, p._c, p._X]; im, mk = raster(quv[p.f], at[p.f], (W, H), pad=1.); im = dilate(im, mk, 0); w_ = gaussian_filter(mk.astype(np.float32), .008 * ppm); AO, cv = gaussian_filter(im[..., 0] * mk, .008 * ppm) / np.maximum(w_, .02), im[..., 1]
        def dist(names):
            m = np.ones((H, W), bool)
            for e in names:
                if e in p.ids:
                    q = resample2(px(p.uv[p.ids[e]]), .5); j = np.round(q - .5).astype(int); m[np.clip(j[:, 1], 0, H - 1), np.clip(j[:, 0], 0, W - 1)] = False
            return distance_transform_edt(m) / ppm if (~m).any() else np.full((H, W), 9., np.float64)
        def arcpos(names):                                                # running length along the nearest edge (for stitches)
            m = np.ones((H, W), bool); a = np.zeros((H, W))
            for e in names:
                if e in p.ids: q = resample2(px(p.uv[p.ids[e]]), .5); j = np.round(q - .5).astype(int); jj = (np.clip(j[:, 1], 0, H - 1), np.clip(j[:, 0], 0, W - 1)); m[jj] = False; a[jj] = np.arange(len(q)) * .5 / ppm
            iy, ix = distance_transform_edt(m, return_distances=False, return_indices=True); return a[iy, ix]
        base = GREEN if n == 'robe' or p.name.startswith('gr') else OLIVE if p.name.startswith('ol') else CHAR if n == 'trousers' else IVORY; dark = base * (.62 if base is not IVORY else .74); seed = 40 + i
        f1, f2, f3 = noise2((H, W), 170, seed), noise2((H, W), 42, seed + 50), noise2((H, W), 7, seed + 90, 3); wv = weave(H, W, seed)
        c = np.broadcast_to(base, (H, W, 3)) * (1 + .10 * f1 + .06 * f2 + .035 * f3)[..., None]; hue = np.array([1.05, 1.0, .93], np.float32); c = c * (1 + (hue - 1) * (f2 * 1.2)[..., None]); c = c * (1 + np.clip(wv, -2.2, 2.2) * (.050 if base is not IVORY else .030))[..., None]
        ridge = np.clip(-cv / .0022, -1, 1); c = mix(c, base * 1.32 + .02, np.clip(ridge, 0, 1) * .20 * (1 + f3)); c = mix(c, dark, np.clip(-ridge, 0, 1) * .16)
        hh = np.clip(wv, -2.5, 2.5) * .00011 + f3 * .00010; rr = .86 + .05 * f2 - .02 * wv
        # free edges: folded hem with running stitch
        free = FREE.get(p.name, ['left', 'right', 'hem']); de = dist(free); s = arcpos(free)
        if free:
            hm = smoothstep(.0135, .0125, de); hh = hh + hm * .0007 - np.exp(-((de - .0132) / .0008) ** 2) * .0005; st = np.exp(-((de - .0105) / .00085) ** 2) * smoothstep(.0, .12, (s / .0062) % 1) * smoothstep(.62, .50, (s / .0062) % 1); c = mix(c, base * 1.20 + .015 if base is not IVORY else base * .82, st * .85); hh = hh + st * .0004 - np.exp(-((de - .0105) / .0016) ** 2) * .0003
            c = mix(c, base * 1.30 + .03 if base is not IVORY else base * .80, smoothstep(.0028, .0008, de) * (.45 + .4 * f3)); c = c * (1 - .10 * np.exp(-((de - .0142) / .0016) ** 2))[..., None]
        sm = [e for e in p.ids if e not in free and e not in ('waist', 'top') and not (e.startswith('hem') and n == 'trousers')]; ds = dist(sm); s2 = arcpos(sm)
        if sm: hh = hh - np.exp(-(ds / .0011) ** 2) * .0010 + np.exp(-((ds - .0035) / .0025) ** 2) * .00045; c = c * (1 - .28 * np.exp(-(ds / .0013) ** 2))[..., None]; st = np.exp(-((ds - .0060) / .0008) ** 2) * smoothstep(0, .12, (s2 / .0062) % 1) * smoothstep(.62, .5, (s2 / .0062) % 1); c = mix(c, base * 1.18 + .01 if base is not IVORY else base * .84, st * .7); hh = hh + st * .0003
        if n == 'robe':                                                      # lapel band along the neckline
            ah = robe.armhole(np.stack([(np.mgrid[0:H, 0:W][1] - 7) / ppm + lo[i][0], (h - (np.mgrid[0:H, 0:W][0] - 7)) / ppm + lo[i][1]], 2).reshape(-1, 2)).reshape(H, W); hh = hh - np.exp(-(ah / .0012) ** 2) * .0010 + np.exp(-((ah - .0035) / .0024) ** 2) * .0005; c = c * (1 - .26 * np.exp(-(ah / .0014) ** 2))[..., None]        # armhole seam
            dn = dist(['neck']); bd = smoothstep(.0395, .0385, dn); hh = hh + bd * .0008 - np.exp(-((dn - .0400) / .0011) ** 2) * .0011; c = c * (1 - .10 * bd - .24 * np.exp(-((dn - .0400) / .0013) ** 2))[..., None]; a = arcpos(['neck']); st = np.exp(-((dn - .0365) / .0008) ** 2) * smoothstep(0, .12, (a / .0062) % 1) * smoothstep(.62, .5, (a / .0062) % 1); c = mix(c, base * 1.22 + .02, st * .85); hh = hh + st * .0003
        yy, xx = np.mgrid[0:H, 0:W]; U = np.stack([(xx - 7) / ppm + lo[i][0], (h - (yy - 7)) / ppm + lo[i][1]], 2)
        if n == 'skirt':                                                     # dust and damp towards the hem
            dh = dist(['hem']); g = smoothstep(.17, .0, dh + .05 * f1 + .03 * f2); c = mix(c, np.array([.36, .30, .235]) if base is not IVORY else np.array([.52, .43, .33]), g * .42); rr = rr + .05 * g
        if n == 'trousers':
            g = smoothstep(-.62, -.90, U[..., 1] + .05 * f1); c = mix(c, np.array([.34, .29, .235]), g * .38)
            # knee patch with running stitches
            if p.name == 'legL': cx, cy, a_, b_ = .100, -.560, .052, .060
            else: cx, cy, a_, b_ = .060, -.500, .046, .040
            sg = 1 if p.uv[p.ids['inF'], 0].mean() > 0 else -1; du, dv = U[..., 0] - cx * sg, U[..., 1] - cy; q = np.maximum(abs(du + .06 * dv) / a_, abs(dv - .05 * du) / b_) + .03 * f2; e = (1 - q) * a_; pt = smoothstep(0, .0012, e); c = mix(c, base * np.array([1.22, 1.16, 1.06]) * (1 + .06 * f2 + .05 * np.clip(wv.T[:H, :W], -2, 2) if wv.T.shape[0] >= H and wv.T.shape[1] >= W else 1 + .06 * f2)[..., None], pt * .9); hh = hh + pt * .0007
            st = np.exp(-((e - .0045) / .0009) ** 2) * smoothstep(0, .12, ((du + dv) / .0064) % 1) * smoothstep(.62, .5, ((du + dv) / .0064) % 1); c = mix(c, base * 1.30 + .03, st * .85); hh = hh + st * .0004; c = c * (1 - .25 * np.exp(-(e / .0014) ** 2))[..., None]
            g = gathers(im[..., 2:5])[0]; ev = smoothstep(.328, .346, im[..., 3]) * smoothstep(.45, .37, im[..., 3]); hh = hh + g * .0034; c = c * (1 - .24 * ev * smoothstep(-.05, -.62, g))[..., None]; c = mix(c, base * 1.25 + .01, ev * smoothstep(.16, .36, g) * .30); hh = hh - np.exp(-((im[..., 3] - .333) / .0022) ** 2) * .0012      # drawstring line
        # composite
        m = np.zeros((H, W), bool); im2, m = raster(quv[p.f], at[p.f], (W, H), pad=6.)
        def put(dst, a):
            a = np.swapaxes(a[::-1], 0, 1) if turn else a; mm = m[::-1].T if turn else m; Y0, X0 = y - 7, x - 7; ys0, xs0 = max(0, -Y0), max(0, -X0); hh_, ww_ = a.shape[:2]; y1, x1 = min(S, Y0 + hh_), min(S, X0 + ww_); sub = dst[Y0 + ys0:y1, X0 + xs0:x1]; mm = mm[ys0:y1 - Y0, xs0:x1 - X0]; sub[mm] = a[ys0:y1 - Y0, xs0:x1 - X0][mm]
        x, y = int(round(x)), int(round(y)); put(col, c); put(hgt, hh); put(rough, rr); put(occ, AO); put(cover, np.ones((H, W), bool))
    print('painted', f'{time.time() - t0:.0f}s', flush=True)
    # fold normals: high-resolution simulated normals against the low mesh, both in atlas space
    hi = np.zeros((S, S, 3), np.float32); hm = np.zeros((S, S), bool)
    for i, (n, p) in enumerate(items): im, m = raster(to_uv(i, p.uv)[p.f], p._n[p.f], S, pad=1.5); hi[m] = im[m]; hm |= m
    ln = np.linalg.norm(hi, axis=2, keepdims=True); hi = hi / np.maximum(ln, 1e-6); B = np.zeros((S, S, 3), np.float32); B[..., 2] = 1
    for uv, x, nn, f in bake: N, m = bake_normal(uv[f], x, nn, f, hi, hm); B[m] = N[m]
    B = dilate(B, cover & (B[..., 2] < 1), 10); D = height_normal(hgt, ppm); out_n = blend_normal(B, D); out_n[~cover] = [0, 0, 1]
    k = cover; col = dilate(col, k, 14); occ = dilate(occ, k, 14); rough = dilate(rough, k, 14)
    cav = np.clip(1 + (hgt - gaussian_filter(hgt, 5)) * 500, .6, 1); save(f'{WORK}/cloth_color.png', np.clip(col, .10, .93)); save(f'{WORK}/cloth_normal.png', out_n * .5 + .5); save(f'{WORK}/cloth_orm.png', np.stack([np.clip(occ * 1.12, .55, 1) * np.clip(cav, .8, 1), np.clip(rough, .5, 1), 0 * occ], 2)); print('done', f'{time.time() - t0:.0f}s')
    quick(f'{WORK}/v_cloth.glb', [('c', {k: out[k] for k in ('v', 'n', 'uv', 'f')}, dict(color=f'{WORK}/cloth_color.png', normal=f'{WORK}/cloth_normal.png', orm=f'{WORK}/cloth_orm.png', ao=True, double=True)), ('b', dict(v=bv, f=bf), (.55, .38, .28))])
