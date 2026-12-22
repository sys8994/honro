"""The papered room behind the open door: geometry, its own unwrap, and lamplight traced into the maps.
python room.py  packs hanji_* (left half) and the room (right half) into paper_col.png / paper_emi.png. House frame, metres."""
from parts import *
from strand import load, save_rgb, tile_noise, lin
from scipy import ndimage as ndi

X0, X1, YF, YB, Z0, Z1 = -1.95, .42, -1.17, .95, .575, 2.14        # inner faces; the door gap is at x -.63 … -.26
FLAME = np.array([-.70, .42, 1.105]); SIZE = 1024


def _box(L, W, H, bev=.008, seg=1): return plank(L, W, H, seg=seg, bev=bev, wob=.0015, end=bev, off=(0, 0))


def quilt(w, d, h, seed):
    """One fold of a quilt: a soft slab, round at the front, loosely sagging."""
    a = np.linspace(-np.pi / 2, np.pi / 2, 5); prof = np.concatenate([[(d / 2, -h / 2)], np.stack([-d / 2 + h / 2 - np.cos(a) * h / 2 * 1.15, np.sin(a) * h / 2], 1), [(d * .1, h / 2), (d / 2, h / 2 * .8)]]); xs = np.linspace(-w / 2, w / 2, 11)
    e = smooth(w / 2, w / 2 - .035, np.abs(xs)); G = np.stack([np.stack([0 * xs + x_, 0 * xs + y, z * (.35 + .65 * e)], 1) for x_, (y, z) in zip(np.zeros(len(prof)), prof)], 1); G[..., 0] = xs[:, None]; n = noise(G.reshape(-1, 3) * (1, .6, 1) + seed * 3.1, 7, seed, 2).reshape(G.shape[:2]); G[..., 1] += .010 * n - .012 * np.sin(xs * 9 + seed)[:, None] * (G[..., 1] < -d * .3); G[..., 2] += .005 * n
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(prof, axis=0), axis=1))]); return sheet(G, np.stack([np.broadcast_to(xs[:, None], G.shape[:2]), np.broadcast_to(L, G.shape[:2])], -1))


def pieces():
    """[(V, F, metric UV, image, tint, texels per metre)], in the house frame."""
    out = []; r = RNG(4)
    def add(g, M, img, tint, dens, uv=1.):
        F = g[1] if isinstance(g[1], list) else [g[1]]; F = np.concatenate([f if f.shape[1] == 3 else np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]]) for f in F]); out.append((xform(M, g[0]), F, g[2] * uv, img, np.asarray(tint, float), dens))
    def plane(a, b, d, nu, nv, img, tint, dens): a, b, d = map(np.array, (a, b, d)); u, v = np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv), indexing='ij'); G = a + (b - a) * u[..., None] + (d - a) * v[..., None]; add(sheet(G, np.stack([u * np.linalg.norm(b - a), v * np.linalg.norm(d - a)], -1)), np.eye(4), img, tint, dens)
    plane((X0, YB, Z0), (X1, YB, Z0), (X0, YB, Z1), 5, 5, 'wall', (1, 1, 1), 238); plane((X0, YF, Z0), (X0, YB, Z0), (X0, YF, Z1), 5, 5, 'wall', (.96, .96, .96), 150); plane((X1, YB, Z0), (X1, YF, Z0), (X1, YB, Z1), 5, 5, 'wall', (.95, .95, .95), 120)
    plane((X0, YF, Z0), (X1, YF, Z0), (X0, YB, Z0), 5, 5, 'floor', (1, 1, 1), 200); plane((X0, YB, Z1), (X1, YB, Z1), (X0, YF, Z1), 5, 5, 'wall', (.8, .75, .68), 70)
    cx, cy = -1.30, .735; dark = (.42, .25, .17)                                                                       # 반닫이 chest with iron plates
    add(_box(.80, .36, .44, .012), T(cx, cy, Z0 + .28), 'wood', dark, 150, 1.); add(_box(.86, .41, .035, .010), T(cx, cy, Z0 + .515), 'wood', dark, 150); [add(_box(.10, .06, .06), T(cx + s * .33, cy - .13, Z0 + .03), 'wood', dark, 80) for s in (-1, 1)]
    for x, z, w, h in ((0, .40, .16, .11), (-.36, .44, .06, .10), (.36, .44, .06, .10), (-.36, .10, .06, .08), (.36, .10, .06, .08), (-.2, .285, .05, .09), (.2, .285, .05, .09)): add(_box(w, .008, h, .002), T(cx + x, cy - .183, Z0 + z), 'iron', (.075, .062, .052), 150)
    z = Z0 + .533                                                                                                       # quilts folded on the chest
    for col, n, w, h in (((.72, .66, .55), 3, .80, .040), ((.17, .20, .27), 3, .76, .042), ((.36, .15, .11), 2, .78, .040), ((.70, .60, .42), 2, .70, .034)):
        for k in range(n): add(quilt(w * r.uniform(.98, 1.01), .36, h, int(z * 1000)), T(cx + r.normal(0, .006), cy - .005 + r.normal(0, .006), z + h / 2) @ rot('z', r.normal(0, .012)), 'cloth', np.array(col) * r.uniform(.9, 1.05), 210, 2.); z += h * .93
        z += .004
    for x in (-.17, .18): g = _box(.27, .13, .115, .035, 3); add(g, T(cx + x, cy - .03, z + .056) @ rot('z', r.normal(0, .06)), 'cloth', (.66, .60, .50), 180, 2.)
    lx, ly = FLAME[:2]                                                                                                  # 등잔대: turned stand, saucer arm, porcelain cup
    p = spline(np.array([(.002, 0), (.098, .0), (.104, .012), (.098, .028), (.070, .034), (.030, .044), (.017, .060), (.0135, .10), (.022, .118), (.0225, .130), (.013, .150), (.0115, .26), (.013, .36), (.022, .378), (.0225, .392), (.013, .408), (.0125, .425), (.046, .440), (.048, .450), (.002, .452)]), 44); add(lathe(p, 18, u=(0, .3), v=np.linspace(0, .6, 44)), T(lx, ly, Z0), 'wood', (.30, .16, .09), 170)
    q = spline(np.array([(.002, .0), (.024, .0), (.031, .020), (.034, .040), (.030, .044), (.026, .030), (.002, .028)]), 16); add(lathe(q, 18, u=(0, .2), v=np.linspace(0, .1, 16)), T(lx, ly, Z0 + .452), 'plain', (.62, .56, .46), 170)
    return out


def charts(P, dens_k=1.):
    """Atlas UVs: every piece keeps its metric layout; faces are grouped by connected UV patch and shelf-packed."""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    C = []
    for i, (V, F, U, img, tint, d) in enumerate(P):
        sc = 1.
        n = len(V); g = coo_matrix((np.ones(len(F) * 2), (np.r_[F[:, 0], F[:, 0]], np.r_[F[:, 1], F[:, 2]])), (n, n)); _, lab = connected_components(g, False); used = np.unique(lab[F[:, 0]])
        for l in used:
            idx = np.where(lab == l)[0]; e1 = V[F[lab[F[:, 0]] == l]]; u1 = U[F[lab[F[:, 0]] == l]]; a3 = np.linalg.norm(np.cross(e1[:, 1] - e1[:, 0], e1[:, 2] - e1[:, 0]), axis=1).sum(); d1, d2 = u1[:, 1] - u1[:, 0], u1[:, 2] - u1[:, 0]; a2 = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]).sum(); k = np.sqrt(a3 / max(a2, 1e-12)); uv = U[idx] * k; uv = uv - uv.min(0); rot90 = uv[:, 1].max() > uv[:, 0].max() * 1.0
            if rot90: uv = uv[:, ::-1]
            C.append(dict(piece=i, idx=idx, uv=uv * d * dens_k, wh=np.ceil(uv.max(0) * d * dens_k).astype(int) + 4))
    C.sort(key=lambda c: -c['wh'][1]); x = y = h = 0
    for c in C:
        w, hh = c['wh']
        if x + w > SIZE: x = 0; y += h; h = 0
        c['at'] = (x, y); x += w; h = max(h, hh)
    return C, y + h


def layout_():
    P = pieces(); k = 1.
    while True:
        C, h = charts(P, k)
        if h <= SIZE - 136: break
        k *= .97
    A = [np.zeros((len(p[0]), 2)) for p in P]
    for c in C: A[c['piece']][c['idx']] = c['uv'] + np.array(c['at']) + 2
    return P, A, k                                                  # atlas pixels in the right half, y up


def ember(U):
    """Unit square → cell of the ember map in the free strip above the room."""
    return np.stack([.5 + (3 + 250 * U[:, 0]) / SIZE / 2, (SIZE - 130 + 124 * U[:, 1]) / SIZE], 1)


def add(o, p):
    """Room into o (material RB_plaster_glow), flame into p (house paper)."""
    P, A, k = layout_(); cn = lambda a: np.stack([.5 + a[:, 0] / SIZE / 2, a[:, 1] / SIZE], 1)
    for (V, F, U, img, tint, d), a in zip(P, A): o.add('RB_plaster_glow', (V, F, cn(a)), col=1., occ=False)
    q = spline(np.array([(.0015, -.004), (.0075, .004), (.0105, .016), (.0085, .032), (.004, .050), (.0005, .066)]), 11); g = lathe(q, 9); hot = np.array([.5 + (SIZE - 20) / SIZE / 2, (SIZE - 20) / SIZE]); p.add('Warm hanji paper', (g[0] + (.004, 0, 0) * (g[0][:, 2:] / .06) ** 2, g[1], np.broadcast_to(hot, (len(g[0]), 2))), T(*(FLAME - (0, 0, .055))))


def bake():
    P, A, k = layout_(); print('room texel scale', round(k, 2)); n = SIZE; Pw, Nw, Al, M = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 3), np.float32), np.zeros((n, n, 3), np.float32), np.zeros((n, n), bool)
    han = load(OUTT + 'hanji_plain.png'); han = han / han.mean((0, 1)) * lin((206, 190, 158)); wd = load(OUTT + 'wood_col.png'); wd = wd / wd.mean() * .85; cl = load(OUTT + 'cloth_col.png'); cl = cl / cl.mean((0, 1)); st = tile_noise(1024, 3, 5, 4)
    def sample(im, uv, per): m = im.shape[0]; ij = np.floor((uv / per % 1.) * m).astype(int) % m; return im[m - 1 - ij[:, 1], ij[:, 0]]
    def albedo(img, uv, tint):
        if img == 'wall':
            c = sample(han, uv, 1.); s = np.minimum(np.abs((uv[:, 0] + .13) % .62 - .31), np.abs((uv[:, 1] + .2) % .86 - .43)); s1 = np.abs((uv[:, 0] + .13) % .62 - .05) < .012; s2 = np.abs((uv[:, 1] + .2) % .86 - .05) < .010; c = c * np.where(s1 | s2, .84, 1)[:, None] * (.80 + .32 * sample(st[..., None], uv, 2.4)) * (1 - .30 * np.exp(-uv[:, 1:] / .16))    # overlapping sheets, soiled low down
        elif img == 'floor': s = (np.abs(uv[:, 0] % .72 - .02) < .010) | (np.abs(uv[:, 1] % .82 - .02) < .010); c = lin((222, 176, 112)) * (.72 + .5 * sample(st[..., None], uv, 1.7)) * np.where(s, .72, 1)[:, None] * (.8 + .2 * sample(han[..., :1] / han[..., :1].mean(), uv, 1.))
        elif img == 'wood': c = sample(wd, uv, 1.1)
        elif img == 'cloth': c = sample(cl, uv, 1.)
        else: c = np.ones((len(uv), 3))
        return c * tint
    tris = [];
    for (V, F, U, img, tint, d), a in zip(P, A):
        fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); _, inv = np.unique(np.round(V * 2e4).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); acc = np.zeros((inv.max() + 1, 3)); [np.add.at(acc, inv[F[:, j]], fn) for j in range(3)]; N = norm(acc)[inv]; tris.append(V[F].reshape(-1, 9))
        for f in F:
            q = a[f]; lo = np.maximum(np.floor(q.min(0) - 2), 0).astype(int); hi = np.minimum(np.ceil(q.max(0) + 2), n - 1).astype(int); xx, yy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); xx, yy = xx.ravel(), yy.ravel(); e1, e2 = q[1] - q[0], q[2] - q[0]; det = e1[0] * e2[1] - e1[1] * e2[0]
            if abs(det) < 1e-9: continue
            px, py = xx + .5 - q[0, 0], yy + .5 - q[0, 1]; s = (px * e2[1] - py * e2[0]) / det; t = (e1[0] * py - e1[1] * px) / det; g = 1.6 / max(np.sqrt(abs(det)), 1.6); ins = (s >= -1e-6) & (t >= -1e-6) & (s + t <= 1 + 1e-6); near = (s >= -g) & (t >= -g) & (s + t <= 1 + g) & ~ins & ~M[yy, xx]; w = ins | near
            if not w.any(): continue
            s, t, x_, y_ = np.clip(s[w], -.2, 1.2), np.clip(t[w], -.2, 1.2), xx[w], yy[w]; b = np.stack([1 - s - t, s, t], 1); Pw[y_, x_] = b @ V[f]; Nw[y_, x_] = b @ N[f]; Al[y_, x_] = albedo(img, b @ U[f], tint); M[y_, x_] = ins[w] | M[y_, x_]
    ok = (np.abs(Nw).sum(-1) > 0); p, nn = np.ascontiguousarray(Pw[ok], np.float32), np.ascontiguousarray(norm(Nw[ok]), np.float32); tri = np.ascontiguousarray(np.concatenate(tris), np.float32); m = len(p); so = WORK + '/c/ao.so'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(HERE + '/ao.c'): subprocess.check_call(['gcc', '-O3', '-ffast-math', '-fopenmp', '-shared', '-fPIC', '-o', so, HERE + '/ao.c', '-lm'])
    lib = ctypes.CDLL(so); fp = ctypes.POINTER(ctypes.c_float); f = lambda a: a.ctypes.data_as(fp); occ, dr = np.zeros(m, np.float32), np.zeros(m, np.float32); L = np.ascontiguousarray(FLAME + (0, 0, .012), np.float32)
    lib.ao(len(tri), f(tri), m, f(p), f(nn), 48, ctypes.c_float(.6), ctypes.c_float(.003), f(occ), 2); lib.lamp(len(tri), f(tri), m, f(p), f(nn), f(L), ctypes.c_float(.020), 24, ctypes.c_float(.003), f(dr), 2)
    d = np.linalg.norm(p - L, axis=1); E = .20 * np.minimum(dr, 9.) ** 1.3 + occ ** 1.4 * (.014 + .34 * np.exp(-d / .50)); fl = (p[:, 2] < Z0 + .004)[:, None]; warm = np.where(fl, (2.5, 1.08, .28), (1., .33, .070)); col = np.zeros((n, n, 3)); em = np.zeros((n, n, 3)); x = Al[ok] * E[:, None] * warm * 1.35
    m_ = x.max(1, keepdims=True); em[ok] = x / np.maximum(m_, 1e-6) * (1 - np.exp(-m_)) * .92; col[ok] = Al[ok] * (.10 + .16 * occ[:, None]) * (1., .86, .70); em[n - 40:, n - 40:] = (1., .82, .42); col[n - 40:, n - 40:] = .8; ok[n - 40:, n - 40:] = True
    h = load(OUTT + 'ember_emi.png')[::-1]; em[n - 132:n - 4, :256] = h.reshape(128, 2, 256, 2, -1).mean((1, 3))[..., :3]; col[n - 132:n - 4, :256] = .03; ok[n - 132:n - 4, :256] = True
    fill = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True); em, col = em[fill[0], fill[1]], col[fill[0], fill[1]]
    for k_, im in (('col', col), ('emi', em)): save_rgb(OUTT + f'paper_{k_}.png', np.concatenate([load(OUTT + f'hanji_{k_}.png'), im[::-1]], 1))
    print('room texels used', round(float(M.mean()), 2))


OUTT = TX
if __name__ == '__main__': bake()
