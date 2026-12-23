"""Game head: mesh, morph targets, eyes, lashes, brows, teeth, joined to the R2 body.
python head.py <face dir (head.npz hairs.npz)> <r2 plain glb> <out dir>      game space: metres, Y up, +Z front"""
import sys, os, cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.join(HERE, '../../../tools/rebirth/seolo')]
from express import Face, brows, lids, ax
from skin import warp_uv, ss
from glb import Glb, normals
from scipy.spatial import cKDTree
from scipy.sparse import csr_matrix, diags
N = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)
AT = np.array([0, 1.6135, .0805]); toy = lambda p: np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)       # rig -> game (vectors); positions add AT
tri = lambda q: np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
JOINTS = ['head', 'neck_01', 'spine_03', 'clavicle_l', 'clavicle_r', 'eye_l', 'eye_r']; JI = {n: i for i, n in enumerate(JOINTS)}


def mouth_targets(F):
    L = F.L0; o = {}
    for i in (57, 56, 58, 66, 65, 67): o[i] = (0, -8.4, None)
    for i in (55, 59): o[i] = (0, -5.2, None)
    for i in (48, 54, 60, 64): o[i] = (.9 * -np.sign(L[i][0]), -2.2, None)
    for i in (7, 8, 9): o[i] = (0, -8.6, None)
    for i in (5, 6, 10, 11): o[i] = (0, -5.8, None)
    jaw = o
    sg = lambda i: -np.sign(L[i][0])
    rnd = {48: (6.0, 0, 2.5), 54: (-6.0, 0, 2.5), 60: (6.0, 0, 2.5), 64: (-6.0, 0, 2.5)}; rnd.update({i: (sg(i) * abs(L[i][0]) * 230, .9, 4.2) for i in (49, 50, 51, 52, 53, 61, 62, 63)}); rnd.update({i: (sg(i) * abs(L[i][0]) * 230, -2.0, 4.0) for i in (55, 56, 57, 58, 59, 65, 66, 67)}); rnd = {k: v for k, v in rnd.items()}
    wide = {48: (-3.4, .5, -1.4), 54: (3.4, .5, -1.4), 60: (-3.4, .5, -1.4), 64: (3.4, .5, -1.4)}; wide.update({i: (0, .7, None) for i in (50, 51, 52, 61, 62, 63)}); wide.update({i: (0, -1.5, None) for i in (56, 57, 58, 65, 66, 67)})
    press = {i: (0, -.9, -1.2) for i in (50, 51, 52)}; press.update({i: (0, 1.0, -1.2) for i in (56, 57, 58)}); press.update({48: (0, -.3, None), 54: (0, -.3, None)})
    return jaw, rnd, wide, press


def main(face, r2, out):
    os.makedirs(out, exist_ok=True); F = Face(face + '/head.npz'); M, D = F.M, F.D; n = M.n; H = np.load(face + '/hairs.npz'); L = D['lm68']
    skq = M.quads[M.faces_of('skin')]; skuv = M.quad_uvs[M.faces_of('skin')]; Vr = D['v'].copy(); used = np.unique(skq); Vr[used] = D['sv'][:n][used]
    # ------------------------------------------------ expressions
    jaw, rnd, wide, press = mouth_targets(F); low = [slice(200, 350)]; eyes = [slice(0, 200)]; free = {None: 5.}; free.update({i: .8 for i in range(48, 68)}); free.update({i: .8 for i in range(3, 14)})
    E = {'focus': F.solve({**brows(-2.0, -1.35, 0, .95), **lids(-.80, .55)}, only=eyes), 'raise': F.solve({**brows(3.0, 3.2, 2.2, -.4), **lids(.7, 0)}, only=eyes), 'lookUp': F.solve(lids(1.9, .5), only=eyes), 'lookDown': F.solve(lids(-3.6, -.9), only=eyes),
         'jaw': F.solve(jaw, free, 1.4, low), 'round': F.solve(rnd, free, 1.4, low), 'wide': F.solve(wide, free, 1.2, low), 'press': F.solve(press, free, 1.2, low), 'soft': F.solve({**{48: (-1.3, 1.5, -.5), 54: (1.3, 1.5, -.5)}, **brows(1.1, .8, .2, -.6), **lids(-.2, .5)}, {**free, None: 5.}, 1.2)}
    blink = F.solve(lids(-5.4, .9), only=eyes); DV, DS = {}, {}
    for k, e in {**E, 'blink': blink}.items(): F.report(k, e); dv, ds = F.delta(e); d = dv.copy(); d[used] = ds[:n][used]; DV[k] = d
    # lids: close exactly, never through the ball
    sock = M.mask('eye_sockets'); ext = M.mask('skin_exterior'); q = M.quads; ed = np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]); rim = np.unique(np.concatenate([ed[ext[ed[:, 0]] & sock[ed[:, 1]], 0], ed[ext[ed[:, 1]] & sock[ed[:, 0]], 1]]))
    BALL = {}; RIM = {}
    for s, nm, c0, c1 in ((-1, 'right_eye', 36, 39), (1, 'left_eye', 45, 42)):
        ex = Vr[M.mask(nm, 'eye_exteriors')]; pu = Vr[M.mask(nm, 'eye_interiors', 'pupils')].mean(0); c = ex.mean(0); scl = ex[ex[:, 1] > np.percentile(ex[:, 1], 35)]; A_ = np.c_[2 * scl, np.ones(len(scl))]; sol = np.linalg.lstsq(A_, (scl ** 2).sum(1), rcond=None)[0]; c = sol[:3]; r = np.sqrt(sol[3] + c @ c); BALL[s] = (c, r, pu)
        o, i = L[c0], L[c1]; rr = rim[np.linalg.norm(Vr[rim] - (o + i) / 2, axis=1) < .03]; e = N(i - o); h = (Vr[rr] - o) @ e; z = Vr[rr][:, 2] - (o[2] + (i[2] - o[2]) * np.clip(h / np.linalg.norm(i - o), 0, 1)); RIM[s] = (rr, h, z); print(nm, 'centre', c.round(4), 'r', r.round(5), 'pupil', pu.round(4), 'rim', len(rr))
    apex = {s: cKDTree(Vr[M.mask(nm, 'eye_exteriors')]) for s, nm in ((-1, 'right_eye'), (1, 'left_eye'))}
    def clear(P, gap, proud=1.):
        """keep skin outside the eyeball; proud = share of the cornea's height (the game draws the ball back as the lids shut)"""
        P = P.copy()
        for s, nm in ((-1, 'right_eye'), (1, 'left_eye')):
            c, r, _ = BALL[s]; ex = Vr[M.mask(nm, 'eye_exteriors')]; u = N(ex - c); rad = np.linalg.norm(ex - c, axis=1); t = cKDTree(u); d = P - c; k = np.where((np.linalg.norm(d, axis=1) < r + .004) & (d[:, 1] < -.001) & ext)[0]
            w, j = t.query(N(d[k]), k=4); g = 1 / (w + 1e-3); R_ = (rad[j] * g).sum(1) / g.sum(1); R_ = np.minimum(R_, r) + np.maximum(R_ - r, 0) * proud + gap; now = np.linalg.norm(d[k], axis=1); m = now < R_; P[k[m]] = c + d[k[m]] * (R_[m] / now[m])[:, None]
        return P
    B = Vr + DV['blink']
    for s in (-1, 1):
        rr, h, z = RIM[s]; up, lo = rr[z > .0002], rr[z < -.0002]
        for _ in range(3):
            P = B[lo]; k = np.argsort(P[:, 0]); zl = lambda x: np.interp(x, P[k, 0], P[k, 2]); g = B[up][:, 2] - zl(B[up][:, 0]) + .0001; print('lid gap mm', (g * 1000).min().round(2), (g * 1000).max().round(2), end=' ')
            near, j = cKDTree(Vr[up]).query(Vr); w = np.exp(-(near / .0055) ** 2) * (Vr[:, 2] > Vr[up][j][:, 2] - .0012) * (np.abs(Vr[:, 1] - Vr[up][j][:, 1]) < .012); w[lo] = 0; B[:, 2] -= w * g[j]
        print()
    # one even sheet over the ball: relax the moved skin, hold its rim
    eq = ed[ext[ed[:, 0]] & ext[ed[:, 1]]]; deg = np.maximum(np.bincount(eq.ravel(), minlength=n), 1)[:, None]; hold = np.ones(n); hold[rim] = 0; relax = ss(np.linalg.norm(B - Vr, axis=1), .0006, .0022)[:, None] * hold[:, None]
    for _ in range(14):
        B = clear(B, .00035, .4); m = np.zeros_like(B); np.add.at(m, eq[:, 0], B[eq[:, 1]]); np.add.at(m, eq[:, 1], B[eq[:, 0]]); B = B + (m / deg - B) * relax * .5
    B = clear(B, .0002, .4); DV['blink'] = B - Vr; mid = clear(Vr + DV['blink'] * .5, .0004); DV['blinkMid'] = mid - (Vr + DV['blink'] * .5)
    for k in ('lookDown', 'focus'): DV[k] = clear(Vr + DV[k], .0003) - Vr
    NAMES = ['blink', 'blinkMid', 'lookUp', 'lookDown', 'focus', 'raise', 'soft', 'jaw', 'round', 'wide', 'press']
    # ------------------------------------------------ neck joined to the R2 chest
    g2 = Glb(r2); mesh = {m['name']: m for m in g2.js['meshes']}; prim = {g2.js['materials'][p['material']]['name']: p for p in mesh['Seolo | skinned body']['primitives']}; get = lambda p, a: g2.acc(p['attributes'][a]).astype(float)
    bp = prim['RB_skin_seolo']; bv, bn = get(bp, 'POSITION'), get(bp, 'NORMAL'); bw = np.zeros((len(bv), len(JOINTS))); jn = [g2.js['nodes'][j]['name'] for j in g2.js['skins'][0]['joints']]; bj, bwt = g2.acc(bp['attributes']['JOINTS_0'], False), get(bp, 'WEIGHTS_0')
    for c in range(4):
        for i_, nme in enumerate(jn):
            if nme in JI: k = bj[:, c] == i_; bw[k, JI[nme]] += bwt[k, c]
    P0 = toy(Vr) + AT; P = P0.copy(); chest = (bv[:, 1] < 1.50) & (bv[:, 1] > 1.355) & (np.abs(bv[:, 0]) < .13) & (bv[:, 2] > -.02); ct = cKDTree(bv[chest])
    sk = np.zeros(n, bool); sk[used] = True; y = P0[:, 1]; bot = y[used].min(); t = ss(y, 1.478, 1.432); lowr = sk & (y < 1.478) & (np.linalg.norm(P0 - AT, axis=1) > .05)
    X = P0.copy(); st = np.clip((1.440 - y) / (1.440 - bot), 0, 1); X[:, 1] = np.where(y < 1.440, 1.440 - st * .078, y); X[:, 0] *= 1 - .30 * st                                 # the lower rim runs down under the collar
    fr = lowr & (P0[:, 2] > -.028); d, i = ct.query(X[fr], k=5); w = 1 / (d + .0015) ** 2; w /= w.sum(1, keepdims=True); hit, hn = (bv[chest][i] * w[..., None]).sum(1), N((bn[chest][i] * w[..., None]).sum(1)); Y = X[fr] - hn * ((X[fr] - hit) * hn).sum(1, keepdims=True)
    bk = np.clip((P0[fr][:, 2] + .028) / .03, 0, 1); a = (t[fr] * bk)[:, None]; P[fr] = X[fr] * (1 - a) + Y * a
    # behind, the neck disappears inside the collar: slimmer than the cloth
    col = get(prim['RB_cloth_seolo_trim'], 'POSITION'); col = col[(col[:, 1] > 1.36) & (np.abs(col[:, 0]) < .13) & (np.abs(col[:, 2]) < .14)]; ck = lowr & ~fr; axis = np.array([0, 0, -.018]); th = lambda p: np.arctan2(p[:, 0], p[:, 2] + .018)
    X[ck, 0] = X[ck, 0]; rad = np.hypot(X[:, 0], X[:, 2] + .018); cth, crad = th(col), np.hypot(col[:, 0], col[:, 2] + .018)
    for j in np.where(sk & (y < 1.478) & (P0[:, 2] < .02))[0]:
        dt = np.abs((cth - np.arctan2(X[j, 0], X[j, 2] + .018) + np.pi) % (2 * np.pi) - np.pi); near = (dt < .22) & (np.abs(col[:, 1] - X[j, 1]) < .016)
        if near.sum() < 3: near = (dt < .22) & (np.abs(col[:, 1] - max(X[j, 1], 1.42)) < .03)
        if near.any():
            lim = np.percentile(crad[near], 5) - .005; k = min(1, lim / max(rad[j], 1e-6)); k = 1 - (1 - k) * ss(X[j, 1], 1.478, 1.462); f_ = 1 - ss(P0[j, 2], -.028, .0); Q = np.array([X[j, 0] * k, X[j, 1], (X[j, 2] + .018) * k - .018]); P[j] = P[j] * (1 - f_) + Q * f_
    ids = used; rm = np.full(n, -1); rm[ids] = np.arange(len(ids)); f = rm[skq]; e2 = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 3]], f[:, [3, 0]]]); Ad = csr_matrix((np.ones(len(e2)), (e2[:, 0], e2[:, 1])), (len(ids),) * 2); Ad = ((Ad + Ad.T) > 0).astype(float); La = diags(1 / np.asarray(Ad.sum(1)).ravel()) @ Ad
    zone = (ss(y[ids], 1.495, 1.470) * (np.linalg.norm(P0[ids] - AT, axis=1) > .05))[:, None]; q_ = P[ids]
    for _ in range(14): q_ = q_ + zone * .5 * (La @ q_ - q_)
    P[ids] = q_
    # smoothing pushed the nape out again: the last word belongs to the cloth, all round its back and up to the collar's edge.
    # The collar has no vertices between its two edges, so its faces are asked, with rays from the axis of the neck
    TR, CW, CP = [], [], []
    for nme, p_ in prim.items():
        if not nme.startswith('RB_cloth'): continue
        c_, i_ = get(p_, 'POSITION'), g2.acc(p_['indices'], False).astype(int).reshape(-1, 3); k = c_[i_]; TR.append(k[(k[..., 1].max(1) > 1.36) & (k[..., 1].min(1) < 1.53) & (np.abs(k[..., 0]).max(1) < .16)])
        w_, cj, cwt = np.zeros((len(c_), len(JOINTS))), g2.acc(p_['attributes']['JOINTS_0'], False), get(p_, 'WEIGHTS_0')
        for c in range(4):
            for q, jj in enumerate(jn):
                if jj in JI: k = cj[:, c] == q; w_[k, JI[jj]] += cwt[k, c]
        CW.append(w_); CP.append(c_)
    TR, CW, CP = np.concatenate(TR), np.concatenate(CW), np.concatenate(CP); ea, eb = TR[:, 1] - TR[:, 0], TR[:, 2] - TR[:, 0]
    def wall(a, h):
        d_ = np.array([np.sin(a), 0, np.cos(a)]); pv = np.cross(d_, eb); de = (ea * pv).sum(1); de = np.where(np.abs(de) < 1e-12, 1e-12, de); t_ = np.array([0, h, -.018]) - TR[:, 0]; u_ = (t_ * pv).sum(1) / de; qv = np.cross(t_, ea); v_ = (qv @ d_) / de; r_ = (eb * qv).sum(1) / de
        k = (u_ >= 0) & (v_ >= 0) & (u_ + v_ <= 1) & (r_ > .02); return r_[k].min() if k.any() else np.inf
    grid = np.linspace(-np.pi, np.pi, 73); crest = np.array([col[np.abs((cth - a + np.pi) % (2 * np.pi) - np.pi) < .20, 1].max(initial=1.36) for a in grid]); hold_ = np.zeros(n); cand = np.where(sk & (y < 1.53) & (P[:, 2] < .012) & (np.linalg.norm(P0 - AT, axis=1) > .05))[0]
    for j in cand:
        a_, h, r0 = np.arctan2(P[j, 0], P[j, 2] + .018), P[j, 1], np.hypot(P[j, 0], P[j, 2] + .018); top_ = np.interp(a_, grid, crest); g_ = ss(h, top_ + .020, top_ + .002) * (1 - ss(P[j, 2], -.004, .012)); hold_[j] = g_
        if g_ <= 0: continue
        h = min(h, top_ - .003); lim = min(wall(a_ + da, h + dh) for da in (-.1, 0, .1) for dh in (-.006, 0, .006)) - .005; k = 1 - (1 - min(1, lim / max(r0, 1e-6))) * g_; P[j, 0] *= k; P[j, 2] = (P[j, 2] + .018) * k - .018
    print('collar crest', crest.min().round(3), crest.max().round(3), 'held inside', int((hold_ > .5).sum()))
    # ------------------------------------------------ weights
    s_ = y + .42 * np.clip(P0[:, 2] + .01, -.05, .06); hd = ss(s_, 1.478, 1.556); inner = np.linalg.norm(P0 - (AT + [0, -.03, -.02]), axis=1) < .062; hd = np.where(inner, 1, hd); W = np.zeros((n, len(JOINTS))); W[:, 0] = hd; W[:, 1] = 1 - hd
    d, i = ct.query(P, k=6); w = 1 / (d + .003) ** 2; w /= w.sum(1, keepdims=True); wb = (bw[chest][i] * w[..., None]).sum(1); wb /= np.maximum(wb.sum(1, keepdims=True), 1e-6); a = ss(P[:, 1], 1.470, 1.430)[:, None]; W = W * (1 - a) + wb * a; w_ = W[ids]
    for _ in range(10): w_ = w_ + zone * .5 * (La @ w_ - w_)
    W[ids] = w_ / w_.sum(1, keepdims=True)
    d, i = cKDTree(CP).query(P, k=4); w = 1 / (d + .003) ** 2; w /= w.sum(1, keepdims=True); wc = (CW[i] * w[..., None]).sum(1); wc /= np.maximum(wc.sum(1, keepdims=True), 1e-6); W = W * (1 - hold_[:, None]) + wc * hold_[:, None]          # under the collar the skin moves with it
    # ------------------------------------------------ skin primitive, split along uv seams
    corner = skq.reshape(-1); uv = warp_uv(skuv.reshape(-1, 2)); key, first, inv = np.unique(np.c_[corner, np.round(uv, 5)], axis=0, return_index=True, return_inverse=True); vid = corner[first]; Q = inv.reshape(-1).reshape(skq.shape); fs = tri(skq); ft = tri(Q)
    nr = lambda Pp: normals(Pp, fs); n0 = nr(P); sc = AT + toy(np.array([0, 0, 0.]))
    # what the hair cap covers is not drawn; the inside of the mouth stays
    S = dict(v=P[vid], n=n0[vid], uv=uv[first], f=ft, W=W[vid]); T = {}
    for k in NAMES: dd = toy(DV[k]) * (hd[:, None] ** .5 if k == 'jaw' else 1); T[k] = (dd[vid], (nr(P + dd) - n0)[vid])
    S['vid'] = vid; parts = {'skin': (S, T)}
    zero = lambda m: {k: (np.zeros((m, 3)), np.zeros((m, 3))) for k in NAMES}
    # ------------------------------------------------ eyes: one shell per eye, the iris is drawn inside it by the shader
    ev, en, eu, ef, ew = [], [], [], [], []; c_ = 0; BO = {}
    for s, nm, jnm in ((1, 'left_eye', 'eye_l'), (-1, 'right_eye', 'eye_r')):
        qe = M.quads[M.faces_of(nm, 'eye_exteriors')]; u = np.unique(qe); r_ = np.full(n, -1); r_[u] = np.arange(len(u)); fe = tri(r_[qe]); X = P0[u]; c, r, pu = BALL[s]; cg = toy(c) + AT; pg = toy(pu) + AT; ax_ = N(pg - cg); front = ((X - cg) @ ax_) > -.002; fe = fe[front[fe].any(1)]; nn = normals(X, fe); nn = nn * np.sign(((X - cg) * nn).sum(1).mean()); fl = np.cross(X[fe[:, 1]] - X[fe[:, 0]], X[fe[:, 2]] - X[fe[:, 0]]); fe = fe if ((fl * (X[fe].mean(1) - cg)).sum(1) > 0).mean() > .5 else fe[:, ::-1]; k = np.unique(fe); r2_ = np.full(len(u), -1); r2_[k] = np.arange(len(k))
        ev.append(X[k]); en.append(nn[k]); eu.append(np.stack([(X[k] - pg)[:, 0] / .034 + .5, (X[k] - pg)[:, 1] / .034 + .5], 1)); ef.append(r2_[fe] + c_); w = np.zeros((len(k), len(JOINTS))); w[:, JI[jnm]] = 1; ew.append(w); c_ += len(k); BO[jnm] = cg; print(jnm, 'centre', cg.round(4), 'pupil', pg.round(4), 'cornea height mm', ((np.linalg.norm(X - cg, axis=1).max() - r) * 1000).round(2))
    parts['eye'] = (dict(v=np.concatenate(ev), n=np.concatenate(en), uv=np.concatenate(eu), f=np.concatenate(ef), W=np.concatenate(ew)), None)
    # ------------------------------------------------ helpers for things that ride on the skin
    ride = cKDTree(P0[ids]); headw = lambda m: np.eye(len(JOINTS))[[0]].repeat(m, 0)
    def carried(root, k=4):
        d, i = ride.query(root, k=k); w = 1 / (d + 3e-4); w /= w.sum(1, keepdims=True); return {nm: (toy(DV[nm])[ids][i] * w[..., None]).sum(1) for nm in NAMES}
    # tear ducts
    dq = D['duct_q']; X = toy(D['duct_v']) + AT; fd = tri(dq); nn = normals(X, fd); half = len(X) // 2; cs = np.where(np.arange(len(X))[:, None] < half, X[:half].mean(0), X[half:].mean(0)); sgn = np.sign(((X - cs) * nn).sum()); fd = fd if sgn > 0 else fd[:, ::-1]; k = X[fd].mean(1)[:, 2] > cs[fd[:, 0], 2] - .0009; fd = fd[k]; ku = np.unique(fd); r_ = np.full(len(X), -1); r_[ku] = np.arange(len(ku)); parts['duct'] = (dict(v=X[ku], n=(nn * sgn)[ku], uv=np.tile([.03, .97], (len(ku), 1)), f=r_[fd], W=headw(len(ku))), zero(len(ku)))
    # moist line where the lower lid meets the ball
    mv, mn, mf, mroot = [], [], [], []; o_ = 0
    for s in (1, -1):
        rr, h, z = RIM[s]; lo = rr[z < -.0002]; lo = lo[np.argsort(P0[lo][:, 0])]; c, r, _ = BALL[s]; cg = toy(c) + AT; A_ = P0[lo]; out_ = N(A_ - cg); a0 = A_ + np.array([0, .00012, 0]) + out_ * .0001; b0 = cg + N(A_ + [0, .00075, 0] - cg) * (np.linalg.norm(A_ - cg, axis=1, keepdims=True) - .0006); mm_ = (a0 + b0) / 2 - out_ * .00022 + [0, -.0001, 0]; m = len(lo); V_ = np.concatenate([a0, mm_, b0]); q_ = np.concatenate([np.stack([np.arange(m - 1) + j * m, np.arange(1, m) + j * m, np.arange(1, m) + (j + 1) * m, np.arange(m - 1) + (j + 1) * m], 1) for j in (0, 1)]); ff = tri(q_); nn = normals(V_, ff); up_ = np.sign((nn @ np.array([0, .6, .8])).sum()); ff = ff if up_ > 0 else ff[:, ::-1]; mv.append(V_); mn.append(N(nn * up_ + out_.repeat(3, 0).reshape(-1, 3) * 0)); mf.append(ff + o_); o_ += len(V_); mroot.append(np.tile(A_, (3, 1)))
    V_ = np.concatenate(mv); cr = carried(np.concatenate(mroot)); parts['wet'] = (dict(v=V_, n=np.concatenate(mn), uv=np.tile([.03, .97], (len(V_), 1)), f=np.concatenate(mf), W=headw(len(V_))), {k: (cr[k], np.zeros_like(V_)) for k in NAMES})
    # ------------------------------------------------ lashes and brows: cards with the strands painted in
    AW, AH = 2048, 1024; SS_ = 2; atlas = np.zeros((AH * SS_, AW * SS_), np.float32); cv, cn, cu, cf, cr_, cx = [], [], [], [], [], []; o_ = 0
    def paint(x, y, r):                                                           # polylines in atlas pixels, r in pixels
        for a, b, rr in zip(x, y, r):
            for j in range(len(a) - 1):
                w = max(rr[j] + rr[j + 1], .9) * SS_; t_ = max(1, int(round(w))); c = min(1, w / t_ * min(1, (rr[j] + rr[j + 1]) * SS_ / .9)); cv2.line(tmp, (int(a[j] * SS_ * 16), int(b[j] * SS_ * 16)), (int(a[j + 1] * SS_ * 16), int(b[j + 1] * SS_ * 16)), float(c), t_, cv2.LINE_AA, 4)
    rows = []
    for s in (1, -1):
        for key_, box in (('lashu', (8 if s > 0 else 1032, 8, 1008, 236)), ('lashl', (8 if s > 0 else 1032, 260, 1008, 120))):
            Hp, Hr = toy(H[key_ + '_p']) + AT, H[key_ + '_r']; k = np.sign(Hp[:, 0, 0]) == s; Hp, Hr = Hp[k], Hr[k]; o = np.argsort(Hp[:, 0, 0]); Hp, Hr = Hp[o], Hr[o]; x = Hp[:, 0, 0]; x0, x1 = x[0] - .0012, x[-1] + .0012; nc = 26
            gx = np.linspace(x0, x1, nc); sm = lambda A: np.stack([np.interp(gx, x, np.convolve(np.pad(A[:, c], 5, 'reflect', reflect_type='odd'), np.ones(11) / 11, 'valid')) for c in range(3)], 1)
            root = sm(Hp[:, 0]); mid_ = sm(Hp[:, 5]); tip = root + (sm(Hp[:, -1]) - root) * 1.18; mid_ = root + (mid_ - root) * 1.09; nr_ = 5
            if key_ == 'lashu': root = root + [0, .00005, .00030]; mid_ = mid_ + [0, -.00045, .0003]; tip = tip + [0, -.0002, .0002]          # seen from the front they darken the lid edge
            tt = np.linspace(0, 1, nr_)[:, None, None]; G_ = root * (1 - tt) ** 2 + 2 * (mid_ * 2 - (root + tip) / 2) * tt * (1 - tt) + tip * tt ** 2; ln = np.linalg.norm(tip - root, axis=1)
            bx, by, bw_, bh = box; tmp = np.zeros_like(atlas); fx = lambda q: (q - x0) / (x1 - x0) * bw_ + bx; spread = np.linalg.norm(np.gradient(root, axis=0), axis=1) / (x1 - x0) * (nc - 1)
            # strand point -> (position along the lid at its height on the card, height)
            tk = np.linspace(0, 1, Hp.shape[1]); tipx = np.interp(x, gx, tip[:, 0] - root[:, 0]); lenr = np.linalg.norm(Hp[:, -1] - Hp[:, 0], axis=1) / np.interp(x, gx, ln); yy = tk[None] * np.minimum(lenr, 1)[:, None]; xx = Hp[:, :, 0] - tipx[:, None] * yy
            paint(fx(xx), by + bh - 3 - yy * (bh - 8), Hr / np.mean(ln) * bh * .9); a_ = cv2.resize(tmp, (AW, AH), interpolation=cv2.INTER_AREA); rows.append(a_)
            u_ = np.linspace(bx, bx + bw_, nc) / AW; v_ = 1 - np.interp(np.linspace(0, 1, nr_), [0, 1], [by + bh - 3, by + 5]) / AH; idx = np.arange(nr_ * nc).reshape(nr_, nc); qf = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
            V_ = G_.reshape(-1, 3); cv.append(V_); cn.append(N(np.tile([0, .35, .94], (len(V_), 1)))); cu.append(np.stack([np.tile(u_, nr_), np.repeat(v_, nc)], 1)); cf.append(tri(qf) + o_); o_ += len(V_); cr_.append(np.tile(root, (nr_, 1))); cx.append(np.full(len(V_), 1 if key_ == 'lashu' else -1))
    # brows: two shells that follow the skin
    bs = D['sv']; bsq = tri(D['sq']); st_ = cKDTree(toy(bs[np.unique(D['sq'])]) + AT); us = np.unique(D['sq']); bnr = np.zeros((len(bs), 3)); bnr[:] = normals(bs, bsq); bnr = toy(bnr)
    for s in (1, -1):
        Hp, Hr = toy(H['brow_p']) + AT, H['brow_r']; k = np.sign(Hp[:, 0, 0]) == s; Hp, Hr = Hp[k], Hr[k]; x0, x1 = Hp[..., 0].min() - .001, Hp[..., 0].max() + .001; xs = np.linspace(x0, x1, 33); mz = [np.median(Hp[np.abs(Hp[..., 0] - a) < .0025][:, 1]) if (np.abs(Hp[..., 0] - a) < .0025).any() else np.nan for a in xs]; mz = np.array(mz); ok = ~np.isnan(mz); pf = np.polyfit(xs[ok], mz[ok], 4); hh = max(.004, np.percentile(np.abs(Hp[..., 1] - np.polyval(pf, Hp[..., 0])), 99.7) + .0006); print('brow', s, 'half height mm', (hh * 1000).round(1))
        box = (8 if s > 0 else 1032, 400, 1008, 600); bx, by, bw_, bh = box; tmp = np.zeros_like(atlas); X_, Y_ = Hp[..., 0], Hp[..., 1] - np.polyval(pf, Hp[..., 0]); scx, scy = bw_ / (x1 - x0), bh / (2 * hh); rs = np.random.default_rng(4).random(len(Hp)); nx_, ny_ = 33, 9
        for lay, (lift, part) in enumerate(((.00012, slice(None)), (.00055, slice(0, None, 3)))):
            if lay == 0: paint(((X_ - x0) * scx + bx)[part], (by + bh / 2 - Y_ * scy)[part], (Hr * scx)[part] * 1.1); rows.append(cv2.resize(tmp, (AW, AH), interpolation=cv2.INTER_AREA))
            gx, gy = np.meshgrid(np.linspace(x0, x1, nx_), np.linspace(-1, 1, ny_)); yy = np.polyval(pf, gx) + gy * hh; xy = np.stack([gx, yy], -1).reshape(-1, 2); sp = (toy(bs[us]) + AT); kk = sp[:, 2] > AT[2] - .055; t2 = cKDTree(sp[kk][:, :2]); d, i = t2.query(xy, k=6); w = 1 / (d + 4e-4) ** 2; w /= w.sum(1, keepdims=True); zz = (sp[kk][i][..., 2] * w).sum(1); nn = N((bnr[us][kk][i] * w[..., None]).sum(1)); V_ = np.c_[xy, zz] + nn * lift; idx = np.arange(nx_ * ny_).reshape(ny_, nx_); qf = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
            cv.append(V_); cn.append(nn); cu.append(np.stack([(np.linspace(bx, bx + bw_, nx_)[None].repeat(ny_, 0) / AW).ravel() + (.0012 if lay else 0), 1 - (by + bh / 2 - gy.ravel() * bh / 2) / AH], 1)); cf.append(tri(qf) + o_); o_ += len(V_); cr_.append(V_); cx.append(np.zeros(len(V_)))
    al = np.clip(np.maximum.reduce(rows), 0, 1); V_, Rt, kx = np.concatenate(cv), np.concatenate(cr_), np.concatenate(cx); Tn = {}; cr = carried(Rt)
    for k in NAMES:                                                               # lashes swing down with the closing lid
        a = {'blink': np.radians(38), 'lookDown': np.radians(17), 'focus': np.radians(4)}.get(k, 0) * (kx > 0); rel = V_ - Rt; ca, sa = np.cos(a), np.sin(a); rot = np.stack([rel[:, 0], rel[:, 1] * ca - rel[:, 2] * sa, rel[:, 1] * sa + rel[:, 2] * ca], 1); Tn[k] = (cr[k] + rot - rel, np.zeros_like(V_))
    parts['strand'] = (dict(v=V_, n=np.concatenate(cn), uv=np.concatenate(cu), f=np.concatenate(cf), W=headw(len(V_))), Tn); cv2.imwrite(out + '/strand.png', np.dstack([np.full((AH, AW), c, np.uint8) for c in (21, 19, 20)] + [(al * 255).astype(np.uint8)]))
    # ------------------------------------------------ teeth and tongue
    tv, tnm, tuv, tf, tt_ = [], [], [], [], {k: [] for k in NAMES}; o_ = 0
    for nm, cell in (('upper_teeth_and_gums', 0), ('lower_teeth_and_gums', 1), ('tongue', 2)):
        qf = M.quads[M.faces_of(nm)]; u = np.unique(qf); r_ = np.full(n, -1); r_[u] = np.arange(len(u)); X = P0[u]; ff = tri(r_[qf]); nn = normals(X, ff); c = X.mean(0); sg = np.sign(((X - c) * nn).sum()); nn *= sg; ff = ff if sg > 0 else ff[:, ::-1]; fn_ = nn[ff].mean(1); cen = X[ff].mean(1); keep = (fn_[:, 2] > .05) | (nm == 'tongue') & (fn_[:, 1] > .2); keep &= cen[:, 2] > np.percentile(X[:, 2], 30); ff = ff[keep]; ku = np.unique(ff); r2_ = np.full(len(u), -1); r2_[ku] = np.arange(len(ku)); ff = r2_[ff]
        gum = M.mask('gums')[u][ku] if 'gums' in M.group_names else np.zeros(len(ku), bool); tv.append(X[ku]); tnm.append(nn[ku]); tuv.append(np.where((gum | (cell == 2))[:, None], [[.03, .97]], [[.97, .03]])); tf.append(ff + o_); o_ += len(ku)
        for k in NAMES: tt_[k].append(toy(DV[k])[u][ku])
    V_ = np.concatenate(tv); parts['teeth'] = (dict(v=V_, n=np.concatenate(tnm), uv=np.concatenate(tuv).astype(float), f=np.concatenate(tf), W=headw(len(V_))), {k: (np.concatenate(tt_[k]), np.zeros_like(V_)) for k in NAMES})
    sv = {'names': NAMES, 'joints': JOINTS, 'eye_l': BO['eye_l'], 'eye_r': BO['eye_r']}
    for k, (d, t) in parts.items():
        for a, b in d.items(): sv[f'{k}|{a}'] = b
        if t:
            for a, (dp, dn) in t.items(): sv[f'{k}|t|{a}'] = np.stack([dp, dn]).astype(np.float32)
        print(k, len(d['v']), 'verts', len(d['f']), 'tris')
    np.savez(out + '/head_game.npz', **sv)


if __name__ == '__main__': main(*sys.argv[1:4])
