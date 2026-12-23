"""Hair cards from the H04 strands.  python hair.py <h04 hair.npz> <face dir> <out dir>
Strands are clustered into the locks they were combed into; each lock becomes a ribbon that follows its mean curve, with painted strands."""
import sys, os, cv2, numpy as np
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d
AT = np.array([0, 1.6135, .0805]); toy = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)
N = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12); ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
#        strands        cards  points per card, atlas family, width factor, max half width, lift
SETS = [('base_36', 620, 9, 'full', 1.55, .0105, 0), ('olock_40', 250, 12, 'lock', 1.7, .0085, 0), ('mlock_40', 210, 12, 'lock', 1.7, .0075, 0), ('mlocktw_40', 34, 12, 'thin', 1.9, .0045, 0), ('lock_40', 170, 13, 'lock', 1.75, .0065, 0), ('locktw_40', 60, 13, 'thin', 1.9, .0042, 0),
        ('knot_40', 250, 10, 'full', 1.6, .0085, 0), ('knotfly_40', 14, 10, 'wisp', 1.6, .0016, 0), ('side_12', 90, 5, 'comb', 1.9, .0060, .0006), ('nape_40', 46, 13, 'thin', 2.0, .0050, 0), ('baby_10', 190, 5, 'comb', 1.9, .0065, .0004), ('stray_30', 60, 10, 'wisp', 2.3, .0045, 0)]
CELLS = {'full': [(0, 4)], 'lock': [(4, 4)], 'thin': [(8, 3)], 'wisp': [(11, 2)], 'comb': [(13, 3)]}; COLS = 16


def atlas(out, W=2048, H=1024):
    """16 columns of painted strands, root at the top; rgb = strand tone, depth inside the lock, highlight shift; alpha = cover"""
    q = 2; rng = np.random.default_rng(11); cw = W * q // COLS; hh = H * q; tone, dep, shf, al = (np.zeros((hh, W * q), np.float32) for _ in range(4)); y = np.linspace(-.01, 1.0, 40)
    for c in range(COLS):
        fam = next(k for k, v in CELLS.items() for a, n in v if a <= c < a + n); n, spread, r0, tipv, bend = {'full': (190, .47, 1.75, .30, .05), 'lock': (120, .43, 1.75, .55, .09), 'thin': (46, .38, 1.6, .60, .14), 'wisp': (9, .40, 1.25, .75, .28), 'comb': (34, .47, 1.35, .75, .12)}[fam]
        L = np.zeros((4, hh, cw), np.float32)
        for i in range(n):
            z = i / n; x0 = rng.uniform(-1, 1); x0 = np.sign(x0) * abs(x0) ** (.85 if fam in ('full', 'comb') else 1.15) * spread; ln = 1 - rng.random() ** 1.6 * tipv * (.5 + .9 * abs(x0) / spread) / 1.4
            if fam == 'comb': ln = rng.uniform(.35, 1.)
            if fam in ('lock', 'thin'): ln = 1 - (.04 + .62 * rng.random() ** 1.3) * (.30 + .70 * abs(x0) / spread)      # locks end in a point
            y0 = {'full': .16, 'lock': .05, 'thin': .05, 'wisp': .03, 'comb': .30}[fam] * rng.random() ** 1.5
            conv = {'full': .82, 'lock': .22, 'thin': .16, 'wisp': .9, 'comb': 1.05}[fam]; wv = bend * np.array([rng.normal() * .5, rng.normal() * .35, rng.normal() * .2]); t = y / ln; x = x0 * (1 + (conv - 1) * np.clip(y, 0, 1) ** 1.5) + wv[0] * y ** 2 * .3 + .010 * np.sin(y * 5 + rng.uniform(0, 6)) * wv[1] * 8 + .006 * np.sin(y * 13 + rng.uniform(0, 6)) * wv[2] * 8
            keep = (t <= 1) & (y >= y0 - .02); X, Y, T = (x[keep] + .5) * cw, y[keep] * hh, t[keep]
            if keep.sum() < 3: continue
            r = r0 * q * rng.uniform(.7, 1.25) * (1 - (.9 if fam in ('lock', 'thin') else .75) * np.clip(T, 0, 1) ** 2.2) * np.clip(.35 + (y[keep] - y0) / .06, .35, 1); to = np.clip(.5 + rng.normal() * .17 + (z - .5) * .25, .05, 1); de = .25 + .75 * z; sh = rng.random()
            for j in range(len(X) - 1):
                a, b = (int(X[j] * 16), int(Y[j] * 16)), (int(X[j + 1] * 16), int(Y[j + 1] * 16)); th = max(1, int(round(r[j] * 1.3)))
                for k, v in enumerate((to, de, sh)): cv2.line(L[k], a, b, float(v), th + 1, cv2.LINE_8, 4)
                cv2.line(L[3], a, b, float(min(1, r[j] * 1.3 / th)), th, cv2.LINE_AA, 4)
        if fam == 'full': core = np.clip(1.5 - np.abs(np.linspace(-1, 1, cw)) * 1.72, 0, 1)[None] * (np.clip((.86 - np.linspace(0, 1, hh)) / .12, 0, 1) * np.clip((np.linspace(0, 1, hh) - .13) / .10, 0, 1))[:, None]; m = L[3] < core; L[0][m & (L[0] == 0)] = .30; L[1][m & (L[1] == 0)] = .16; L[3] = np.maximum(L[3], core)
        e = np.abs(np.linspace(-1, 1, cw)); L[3] *= np.clip((1 - e) / .05, 0, 1)[None]
        for A, k in ((tone, 0), (dep, 1), (shf, 2), (al, 3)): A[:, c * cw:(c + 1) * cw] = L[k]
    f = lambda a: cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA); a = f(al); col = []
    for A in (tone, dep, shf):                                                   # colours bleed under the transparent texels
        s = f(A * (al > .01)); w = f((al > .01).astype(np.float32)); v = np.where(w > .02, s / np.maximum(w, .02), 0); acc, ww = v.copy(), (w > .02).astype(np.float32)
        for sg in (2, 6, 20): b, bw = cv2.GaussianBlur(v * (w > .02), (0, 0), sg), cv2.GaussianBlur((w > .02).astype(np.float32), (0, 0), sg); k = (ww < .5) & (bw > .002); acc[k] = (b / np.maximum(bw, .002))[k]; ww[k] = 1
        col.append(acc)
    cv2.imwrite(out + '/hair.png', (np.dstack([col[2], col[1], col[0], a]).clip(0, 1) * 255 + .5).astype(np.uint8)); print('atlas', W, H)


def resample(P, k):
    """equal arc length, k points"""
    d = np.linalg.norm(np.diff(P, axis=1), axis=2); s = np.concatenate([np.zeros((len(P), 1)), np.cumsum(d, 1)], 1); L = s[:, -1:]; s = s / np.maximum(L, 1e-9); t = np.linspace(0, 1, k); out = np.zeros((len(P), k, 3))
    for i in range(len(P)): out[i] = np.stack([np.interp(t, s[i], P[i, :, c]) for c in range(3)], 1)
    return out, L[:, 0]


def cluster(p, ncard, seed):
    P = toy(p.astype(float)) + AT; P = P[np.random.default_rng(seed).permutation(len(P))[:26000]]; R, Ln = resample(P, 13); X = R[:, ::2].reshape(len(R), -1) * np.repeat(np.linspace(1.25, 1., 7), 3)[None]
    return P, Ln, kmeans2(X, min(ncard, len(X) // 3), minit='++', seed=5, iter=14)[1]


def main(src, face, out):
    os.makedirs(out, exist_ok=True); H = np.load(src); D = np.load(face + '/head.npz'); us = np.unique(D['sq']); skin = toy(D['sv'][us]) + AT; from raster import normals as rn; sn = toy(rn(D['sv'], np.concatenate([D['sq'][:, [0, 1, 2]], D['sq'][:, [0, 2, 3]]])))[us]; st = cKDTree(skin)
    atlas(out); rng = np.random.default_rng(2); C0 = np.array([0, 1.640, -.010]); KN = np.median(toy(H['knot_40_p'].astype(float)).reshape(-1, 3), 0) + AT; allp = np.concatenate([toy(H[k + '_p'][:, ::3]).reshape(-1, 3)[::5] + AT for k, *_ in SETS[:7]]); V, NN, UV, FC, CO, TG, LOD = [], [], [], [], [], [], []; o = 0
    # outer surface of the hair mass, for the shade inside it
    def sph(p, c): d = p - c; r = np.linalg.norm(d, axis=-1); return np.stack([np.arctan2(d[..., 0], d[..., 2]), np.arcsin(np.clip(d[..., 1] / np.maximum(r, 1e-6), -1, 1))], -1), r
    def shell(pts, c, nb=48):
        a, r = sph(pts, c); i = ((a[:, 0] / np.pi + 1) / 2 * nb).astype(int) % nb; j = np.clip(((a[:, 1] / np.pi + .5) * nb / 2).astype(int), 0, nb // 2 - 1); g = np.zeros((nb // 2, nb)); 
        for key in np.unique(j * nb + i): m = (j * nb + i) == key; g[key // nb, key % nb] = np.percentile(r[m], 93)
        g = np.where(g == 0, np.nan, g); g = np.where(np.isnan(g), np.nanmedian(g), g); g = cv2.GaussianBlur(np.tile(g, (1, 3)).astype(np.float32), (0, 0), 1.0)[:, nb:2 * nb]
        def f(p): a, r = sph(p, c); x = ((a[..., 0] / np.pi + 1) / 2 * nb - .5) % nb; y = np.clip((a[..., 1] / np.pi + .5) * nb / 2 - .5, 0, nb // 2 - 1); return cv2.remap(np.concatenate([g, g[:, :1]], 1), x.astype(np.float32).reshape(-1, 1), y.astype(np.float32).reshape(-1, 1), cv2.INTER_LINEAR).reshape(r.shape) - r
        return f
    kp = allp[np.linalg.norm(allp - KN, axis=1) < .055]; inside, insidek = shell(allp[np.linalg.norm(allp - KN, axis=1) > .05], C0), shell(kp, KN, 32)
    with Pool(min(4, os.cpu_count())) as pool: groups = dict(zip([a[0] for a in SETS], pool.starmap(cluster, [(H[a[0] + '_p'], a[1], i) for i, a in enumerate(SETS)], chunksize=1)))
    for name, ncard, npt, fam, wf, wmax, lift in SETS:
        P, Ln, lab = groups[name]; made = 0
        for c in np.unique(lab):
            m = lab == c
            if m.sum() < 2 or name.startswith('knot') and np.linalg.norm(P[m] - KN, axis=2).max(1).mean() > .058: continue      # no band across the crown
            Q, _ = resample(P[m], npt); mean = np.median(Q, 0) if m.sum() > 4 else Q.mean(0); mean = gaussian_filter1d(mean, .6, axis=0, mode='nearest'); lens = Ln[m]; T = N(np.gradient(mean, axis=0)); ctr = KN if name.startswith('knot') else C0; outw = N(mean - ctr if name.startswith('knot') else (mean - C0) * [1, .75 if mean[:, 1].mean() > 1.6 else .15, 1])
            nr = N(outw - (outw * T).sum(1, keepdims=True) * T); bi = np.cross(T, nr); off = Q - mean; a, b = (off * bi).sum(2), (off * nr).sum(2); an = np.zeros(npt); ang = .5 * np.arctan2(2 * (a * b).mean(), (a * a).mean() - (b * b).mean()); ang = np.clip(ang, -.9, .9) if abs(ang) < 1.2 else 0.; side = N(bi * np.cos(ang) + nr * np.sin(ang)); nr = N(np.cross(side, T)); nr *= np.sign((nr * outw).sum())
            wd = np.sqrt(((off * side).sum(2) ** 2).mean(0)) * wf + .0009; wd = gaussian_filter1d(np.clip(wd, .0014, wmax), 1.2, mode='nearest'); kfam = fam
            if fam in ('lock',) and m.sum() < 12: kfam = 'thin'
            tpr = np.ones(npt)
            if kfam in ('lock', 'thin'): tpr = np.interp(np.linspace(0, 1, npt), [0, .7, 1], [1, 1, .42])
            wd = wd * tpr; thick = np.sqrt((((off * nr).sum(2)) ** 2).mean(0)); mean = mean + nr * (lift + np.minimum(thick * .5, .0018)[:, None])
            d, i = st.query(mean); g = ((mean - skin[i]) * sn[i]).sum(1); need = np.clip((.0011 if name in ('baby_10', 'side_12') else .0022) - g, 0, .004) * (d < .012); mean = mean + sn[i] * need[:, None]        # never under the skin
            c0, cn = CELLS[kfam][0]; cell = c0 + rng.integers(cn); mir = rng.random() < .5; u0, u1 = (cell + .012) / COLS, (cell + .988) / COLS; u0, u1 = (u1, u0) if mir else (u0, u1); ncol = 3 if wd.max() > .0032 and kfam != 'comb' and name != 'base_36' else 2
            us_ = np.linspace(-1, 1, ncol); bulge = np.array([(1 - u * u) for u in us_]); G_ = mean[:, None] + side[:, None] * (us_[None, :, None] * wd[:, None, None]) + nr[:, None] * (bulge[None, :, None] - .4) * wd[:, None, None] * .42; tilt = .72 if kfam != 'comb' else .2; n_ = N(nr[:, None] + side[:, None] * us_[None, :, None] * tilt)
            v = 1 - (.012 + .976 * np.linspace(0, 1, npt)); uv = np.stack([np.broadcast_to(u0 + (u1 - u0) * (us_ + 1) / 2, (npt, ncol)), np.broadcast_to(v[:, None], (npt, ncol))], -1); idx = np.arange(npt * ncol).reshape(npt, ncol); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); f = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
            fn = np.cross(G_.reshape(-1, 3)[f[:, 1]] - G_.reshape(-1, 3)[f[:, 0]], G_.reshape(-1, 3)[f[:, 2]] - G_.reshape(-1, 3)[f[:, 0]]); f = f if (fn * n_.reshape(-1, 3)[f[:, 0]]).sum() > 0 else f[:, ::-1]
            p = G_.reshape(-1, 3); dep = insidek(p) if name.startswith('knot') else inside(p); ao = 1 - .66 * ss(dep, .0015, .015); ao *= .55 + .45 * ss(np.linalg.norm(p - KN, axis=1), .018, .034) if not name.startswith('knot') else 1; dn = np.linalg.norm(p - C0, axis=1)
            tone = np.clip(.5 + rng.normal() * .16, .15, .9); free = ss(st.query(p)[0], .010, .045) * np.repeat(np.linspace(0, 1, npt), ncol) ** 1.4 * (0 if name.startswith('knot_') or name == 'base_36' else 1)
            V.append(p); NN.append(n_.reshape(-1, 3)); UV.append(uv.reshape(-1, 2)); FC.append(f + o); CO.append(np.stack([ao, np.full(len(p), tone), free], 1)); TG.append(np.repeat(T, ncol, 0)); LOD.append(np.full(len(f), {'comb': 2, 'wisp': 2, 'thin': 1}.get(kfam, 0) if made % 2 or kfam in ('comb', 'wisp') else 0)); o += len(p); made += 1
        print(name, len(H[name + '_p']), 'strands ->', made, 'cards')
    V, F = np.concatenate(V), np.concatenate(FC); print(len(V), 'verts', len(F), 'tris'); np.savez(out + '/hair_game.npz', v=V, n=np.concatenate(NN), uv=np.concatenate(UV), f=F, c=np.concatenate(CO), t=np.concatenate(TG), lod=np.concatenate(LOD))


if __name__ == '__main__': main(*sys.argv[1:4])
