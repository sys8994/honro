"""Texel painter of the stones: photo rock, grime, lichen, moss and soil laid in world space, true normals for three.js."""
from stone import *


def srgb8(*c): return lin(np.array(c, np.float32) / 255)


def tint(c, tone, keep=.6):
    """photo colour moved to a tone (sRGB 0-255): keeps its light and dark and part of its hue changes"""
    m = c.mean(0); q = c / m; l = lum(q)[:, None]; return (l + (q - l) * keep) * srgb8(*tone)


def mix(a, b, w): w = w[:, None] if a.ndim > 1 and w.ndim == 1 else w; return a * (1 - w) + b * w


ROCK = dict(
    granite=dict(base=('rock_boulder_dry', 1., .62, .80), second=('rock_08', 1.1, .5), grain=('rock_01', .55, .55), frac=('rock_face_04', 1.15, .034), tone=(118, 113, 105)),
    schist=dict(base=('rock_boulder_dry', .9, .35, .45), second=('rock_surface', 1., .4), grain=('rock_01', .5, .4), frac=('dark_rock', .52, .020), tone=(104, 105, 104)),
)


def moss_layer(st, P, W, px, seed, base, slope, rough, hl):
    """algae stain -> film -> tufts -> cushions"""
    g, Q = st.g, P + 7; n0, n1, n2 = Noise(seed), Noise(seed + 1), Noise(seed + 2)
    height = hl
    if st.score is not None:
        s = g.sample(st.score, P); fine = n1.fbm(Q, 60., 3); mid = n2.fbm(Q, 17., 3); MT, MS = photo.project(photo.load('Moss001', min(1400, px * 1.2), .55), P, W, seed + 4, 1.); mh = MT[:, 3]; s2 = s + .34 * (mid - .5) * 2 * .6 + .30 * (fine - .5) + .16 * (mh - .5)
        stain = smooth(s2, -.95, -.12); base = mix(base, base * np.array([.50, .52, .38], np.float32), .80 * stain); film = smooth(s2, -.46, -.04) * smooth(fine + .25 * (mh - .5), .40, .62); core = smooth(s2, -.05, .06); mo = np.maximum(core, .72 * film)
        hu = n0.fbm(Q, 3.6, 4); hv = n1.fbm(Q, 11., 3); w = np.clip((s + .1) / .9, 0, 1); mc = mix(np.broadcast_to(srgb8(86, 82, 48), P.shape), np.broadcast_to(srgb8(112, 98, 54), P.shape), .85 * smooth(hu, .50, .64)); mc = mix(mc, np.broadcast_to(srgb8(72, 58, 40), P.shape), .75 * smooth(hv + .10 * (1 - w), .55, .68)); mc = mc * np.clip(.30 + 1.25 * mh, .3, 1.7)[:, None] * np.clip(lum(MT) / lum(MT).mean(), .4, 2.)[:, None] ** .5
        th = g.sample(st.th, P); mc *= (.72 + .28 * smooth(th, .004, .020))[:, None]; base = mix(base, mc, mo); slope = slope * (1 - .75 * core)[:, None] + MS * .95 * mo[:, None]; rough = mix(rough, np.full_like(rough, .96), mo); height = height * (1 - mo) + .0030 * mo * (.4 + mh)
    return base, slope, rough, height


def soil_layer(st, P, W, px, seed, base, slope, rough):
    """soil bank, splash and the damp foot"""
    g, o, Q = st.g, st.o, P + 7; n0, n1, n2 = Noise(seed), Noise(seed + 1), Noise(seed + 2)
    sh = smooth(.055 + .07 * (n0.fbm(Q, 4.5, 4) - .5) * 2 - P[:, 2], -.03, .07) * o.get('splash', .8); LT, LS = photo.project(photo.load('forrest_ground_01', min(1000, px)), P, W, seed + 6, 1.); LV, VS = photo.project(photo.load('forest_leaves_04', min(1000, px)), P, W, seed + 8, .8); q = smooth(n2.fbm(Q, 5.5, 4) + .22 * (LV[:, 3] - .5), .44, .54); q = q * o.get('litter', .6 if st.soil is not None else 0.); so = tint(LT[:, :3], (68, 60, 51), .35); le = tint(LV[:, :3], (84, 71, 57), .40); sc_ = mix(so, le, q); ss = LS * (1 - q[:, None]) + VS * q[:, None] * .9
    k = np.zeros(len(P), np.float32)
    if st.soil is not None: k = smooth(g.sample(st.soil, P) + .5 * (n1.fbm(Q, 32., 3) - .5) * 2, -.35, .35)
    damp = smooth(.20 + .16 * (n2.fbm(Q, 3., 3) - .5) * 2 - P[:, 2], -.03, .18) * o.get('damp', 1.); base = mix(base, base * np.array([.52, .49, .45], np.float32), .85 * damp * (1 - k)); rough = rough - .16 * damp * (1 - k); base = mix(base, sc_ * (.75 + .25 * smooth(LT[:, 3], .2, .7))[:, None], np.maximum(k, .62 * sh * (1 - k))); slope = slope * (1 - k)[:, None] + ss * k[:, None]; rough = mix(rough, np.full_like(rough, .94), k)
    return base, slope, rough


def paint_stone(st, tx, m, dens, seed):
    """m: texel subset (indices into the texel table) of one stone. returns linear colour, world normal, roughness, occlusion, relief height for slopes"""
    g, o = st.g, st.o; R = ROCK[o.get('rock', 'granite')]; ax = o.get('axes', photo.AX); P0 = tx.P[m]; P = g.project(st.f, st.G, P0); N = g.normals(st.G, P); M = g.normals(st.Gm, P); W = photo.weights(g.normals(st.Gw, P)); n0, n1, n2 = Noise(seed), Noise(seed + 1), Noise(seed + 2); Q = P + 7; px = dens * 1.25
    ids = st.ids(P) if hasattr(st, 'ids') else None; sh = np.random.default_rng(seed + 3).uniform(-3, 3, (400, 3)).astype(np.float32); Pt = P + sh[ids] if ids is not None else P; ph = lambda name, sc, sd: photo.project(photo.load(name, min(1100, px * sc)), Pt, W, seed * 7 + sd, sc, ax)
    ao = st.ao(P, N); ao = ao / (o.get('ao_ref') or np.percentile(ao, 95)); ao = np.clip(ao, 0, 1); conv = g.sample(st.c2, P); edge = smooth(conv, .0015, .0060); crack = smooth(-conv, .0012, .0060)
    # ---- rock
    nm, sc, keep, k = R['base']; A, S = ph(nm, sc, 1); base = tint(A[:, :3], o.get('tone', R['tone']), keep); slope = S * k; rel = lum(A) / lum(A).mean()
    nm, sc, k = R['second']; B, S2 = ph(nm, sc, 2); v = smooth(n0.fbm(Q, 1.7, 4), .42, .60); base = mix(base, tint(B[:, :3], np.array(o.get('tone', R['tone'])) * (.93, .93, .92), keep * .8), .75 * v); slope += (S2 * k - slope * .4) * v[:, None]
    nm, sc, k = R['grain']; C, S3 = ph(nm, sc, 3); gr = lum(C) / lum(C).mean(); base *= np.clip(gr, .5, 1.7)[:, None] ** .8; slope += S3 * k
    sp = n1(Q, 150.) * .6 + n2(Q, 290.) * .4; base *= (1 + .30 * (sp - .5))[:, None]; mica = smooth(n0(Q, 210.), .80, .90); base *= (1 - .38 * mica)[:, None]
    nm, sc, amp = R['frac']; a, dim = photo.load(nm, px * sc); key = ('hp', nm, int(px * sc)); s0 = 3.0 * g.h * a.shape[0] / (dim * sc)
    if key not in photo._c: h = a[..., 3]; hp = h - ndi.gaussian_filter(h, s0 * .45, mode='wrap'); q = a.shape[0] / dim; photo._c[key] = (np.dstack([a[..., :3], hp, (np.roll(hp, -1, 1) - np.roll(hp, 1, 1)) * q / 2, (np.roll(hp, 1, 0) - np.roll(hp, -1, 0)) * q / 2]).astype(np.float32), dim)
    fr, S4 = photo.project(photo._c[key], Pt if o.get('own_relief') else P, W, o['disp_seed'], sc, ax); slope -= -S4 * (amp / sc); fc = smooth(-fr[:, 3], .015, .09); base *= (1 - .42 * fc)[:, None]
    warm = smooth(n1.fbm(Q, 1.25, 4), .50, .66) * o.get('warm', .5); base *= 1 + warm[:, None] * (np.array([1.13, .99, .82], np.float32) - 1)
    if o.get('rock') == 'schist': b = st.bed(P); lam = n2.fbm(np.stack([Q[:, 0] * .5, Q[:, 1] * .5, b * 16], 1), 2.2, 4); side = 1 - smooth(np.abs(M @ st.dip), .55, .85); base *= (1 + (.62 * (lam - .5)) * side)[:, None]; rust = smooth(lam, .60, .72) * side * smooth(n0.fbm(Q, 2.6, 3), .45, .6); base = mix(base, base * np.array([1.30, .94, .62], np.float32), .55 * rust)
    if ids is not None: tn = np.random.default_rng(seed + 4); T_ = np.array(o.get('tones', [(1, 1, 1), (1.12, 1.04, .93), (.78, .79, .80), (.92, .86, .78), (1.16, 1.14, 1.10), (.84, .80, .73)]), np.float32)[tn.integers(6, size=400)] * tn.uniform(.86, 1.12, (400, 1)).astype(np.float32); base *= T_[ids]
    base *= (1 + .16 * edge)[:, None]; dirt = np.clip(.75 * crack + .55 * (1 - smooth(ao, .30, .85)), 0, 1); base = mix(base, base * np.array([.46, .41, .34], np.float32), dirt)
    if hasattr(st, 'core'): k_ = smooth(g.sample(st.core, P), -.004, .006); base = mix(base, tint(photo.project(photo.load('forrest_ground_01', min(1000, px)), P, W, seed + 12, .8)[0][:, :3], (40, 34, 28), .4), k_)      # earth and rubble behind the joints
    # rain streaks below edges and a dark algae film on the damp side
    sd = math.radians(o['side']); u = np.array([math.cos(sd), math.sin(sd), 0], np.float32); steep = smooth(1 - np.abs(M[:, 2]), .35, .8); st1 = smooth(n2.fbm(Q * np.array([1, 1, .10], np.float32), 6.5, 4), .50, .70) * steep; film = smooth(.55 * (M @ u) + 1.1 * (n1.fbm(Q, 2.2, 4) - .5) * 2 + .25 * (1 - ao), .25, .95) * steep; base = mix(base, base * np.array([.60, .60, .56], np.float32), np.clip(.55 * st1 + .60 * film, 0, .8)); rough = .84 - .05 * np.clip(rel - 1, -1, 1) - .05 * film
    # ---- lichen: rosettes scattered over dry faces, broken by the photo relief
    from scipy.spatial import cKDTree
    L = o.get('lichen', .5); r = np.random.default_rng(seed + 9); cand = P[r.integers(len(P), size=6000)]; cN = Noise(seed + 5).fbm(cand + 7, 1.9, 3); cand = cand[(cand[:, 2] > .12) & (cN > .62 - .20 * L) & (g.sample(st.score, cand) < -.10)] if st.score is not None else cand[cand[:, 2] > .1]
    if hasattr(st, 'core'): cand = cand[g.sample(st.core, cand) < -.012]
    cand = cand[: int((30 + 380 * L) * o.get('spread', 1.))]
    if len(cand) > 4:
        rad = np.exp(r.normal(math.log(.012), .70, len(cand))).clip(.004, .080); kind = r.random(len(cand)); wob = P + .010 * np.stack([n0.fbm(Q, 48., 2) - .5, n1.fbm(Q, 48., 2) - .5, n2.fbm(Q, 48., 2) - .5], 1) * 2; d, j = cKDTree(cand).query(wob, 3, workers=2); t = d / rad[j]; b = t.argmin(1); t = np.take_along_axis(t, b[:, None], 1)[:, 0]; j = np.take_along_axis(j, b[:, None], 1)[:, 0]; sp2 = n0.fbm(Q, 95., 3); mk = smooth(1 - t + .9 * (sp2 - .5), .0, .16) * (1 - .55 * smooth(.55 - t, 0, .35) * smooth(sp2, .46, .58)); rim = np.exp(-((t - .86) / .12) ** 2); pal = np.where((kind[j] < .16)[:, None], srgb8(150, 128, 66), np.where((kind[j] < .42)[:, None], srgb8(128, 132, 104), srgb8(158, 158, 146))); lc = pal * (.42 + .80 * sp2 + .22 * rim)[:, None]; base = mix(base, lc, .62 * mk * (.55 + .9 * sp2).clip(0, 1)); rough = mix(rough, np.full_like(rough, .93), mk); hl = .0011 * mk
    else: hl = 0 * rough
    base, slope, rough, height = moss_layer(st, P, W, px, seed, base, slope, rough, hl); base, slope, rough = soil_layer(st, P, W, px, seed, base, slope, rough)
    return np.clip(base, .010, .62), N, slope, np.clip(rough, .5, 1), ao, height


def bake(stones, obs, size, name, orm=1024, seed=50, painter=None):
    """paint one atlas for a list of finished stones; writes the three maps, returns their paths"""
    t0 = time.time(); ns = [smooth_normals(st, o) for st, o in zip(stones, obs)]
    for o, n in zip(obs, ns): o_normals[o.name] = n
    tx = Texels(obs, size, ns); print('   texels %.2f M, table %.0f s' % (len(tx.t) / 1e6, time.time() - t0), flush=True); n = len(tx.t); C, N, S = (np.zeros((n, 3), np.float32) for _ in range(3)); R, A, H = (np.zeros(n, np.float32) for _ in range(3)); V, F, uv = arr(obs[0]); a3, a2 = areas(V, F, uv); dens = float(np.median(np.sqrt(np.abs(a2) / np.maximum(a3, 1e-12)))) * size
    for i, st in enumerate(stones):
        m = np.flatnonzero(tx.i == i); far = getattr(st, 'far', False)
        if far: V, F, uv = arr(obs[i]); a3, a2 = areas(V, F, uv); tx.P[m] = st.hit(tx.P[m], tx.N[m])
        C[m], N[m], S[m], R[m], A[m], H[m] = (painter or paint_stone)(st, tx, m, float(np.median(np.sqrt(np.abs(a2) / np.maximum(a3, 1e-12)))) * size if far else dens, seed + 13 * getattr(st, 'slot', i)); print('   %s mean sRGB %s, %.0f s' % (st.key, np.round(srgb(C[m].mean(0)) * 255).astype(int), time.time() - t0), flush=True)
    G = S + tx.slope(H); G -= N * (G * N).sum(1)[:, None]; k = np.linalg.norm(G, axis=1, keepdims=True); G *= np.minimum(1, 1.6 / np.maximum(k, 1e-6)); W = N - G; W /= np.linalg.norm(W, axis=1, keepdims=True); E = tx.encode(W)
    col, nor, rou, occ = (dilate_fill(tx.full(x), tx.mask) for x in (C, E, R, A)); r2, a2 = resize(rou, orm, orm), resize(occ, orm, orm); f = [f'{TMP}/{name}_{k}.png' for k in ('color', 'normal', 'orm')]; save(f[0], srgb(col)); save(f[1], nor * .5 + .5); save(f[2], np.dstack([np.clip(.25 + .75 * a2, 0, 1), r2, 0 * r2])); return f
