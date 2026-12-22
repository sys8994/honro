"""Lower robe: ivory, olive and green panels with uneven hems, pleated into the sash and draped over the trousers."""
from clothlib import *
H = .0125; Y0 = 1.095
# name: layer, angle range at the waist (deg; 0 = front, + = his left), hem flare range, [hem drop at the left..right edge], fullness
DEF = dict(
    ivF=(0, (-40, 34), (-42, 34), (.505, .535, .495), 1.20), ivB=(0, (158, 226), (150, 232), (.520, .575, .535), 1.25),
    olR=(1, (-122, -40), (-126, -34), (.575, .520, .470), 1.25), olL=(1, (112, 192), (104, 196), (.560, .610, .555), 1.28),
    grFR=(2, (-112, -13), (-114, -34), (.440, .490, .400), 1.26), grFL=(2, (-19, 100), (12, 104), (.440, .545, .505), 1.26), grBL=(2, (88, 184), (92, 172), (.500, .470, .430), 1.28), grBR=(2, (176, 262), (186, 258), (.470, .530, .475), 1.28))
RW = lambda a, r: np.stack([(.147 + r) * np.sin(a), (.102 + r) * np.cos(a) + .008], -1)                 # belt line
def ring(a0, a1, r, rad=RW):
    a = np.radians(np.linspace(a0, a1, 80)); p = rad(a, r); return np.linalg.norm(np.diff(p, axis=0), axis=1).sum()
def panel(k):
    L, (a0, a1), (b0, b1), (d0, dm, d1), full = DEF[k]; w0 = ring(a0, a1, .004) * full; w1 = ring(b0, b1, .135 if k not in ('ivF', 'grFR') else .095) * 1.08 * (full - .06); n = 40; t = np.linspace(0, 1, n); rng = np.random.default_rng(len(k) + L * 7 + int(abs(a0)))
    hem = np.interp(t, [0, .5, 1], [d0, dm, d1]); x = np.linspace(-w1 / 2, w1 / 2, n); hem = hem + .010 * np.sin(t * 5 + rng.uniform(0, 6)) + .003 * np.sin(t * 17 + rng.uniform(0, 6)); q = np.linspace(0, 1, 12)
    lft = np.c_[-w0 / 2 + (-w1 / 2 + w0 / 2) * q ** 1.15, -hem[0] * q]; rgt = np.c_[w0 / 2 + (w1 / 2 - w0 / 2) * q ** 1.15, -hem[-1] * q]
    return Panel(k, [('left', lft), ('hem', np.c_[x, -hem]), ('right', rgt[::-1]), ('waist', np.array([[w0 / 2, 0], [-w0 / 2, 0]]))], H, .030), (w0, w1, hem)
def radius_table(tv, tf, bv, bf):
    """free radius around the trousers per (height, angle), widening downwards"""
    from scipy.ndimage import gaussian_filter, maximum_filter
    t = [bvh(tv, tf), bvh(bv, bf)]; ys = np.linspace(Y0, .45, 34); an = np.radians(np.arange(0, 360, 6)); R = np.zeros((34, 60))
    for i, y in enumerate(ys):
        for j, a in enumerate(an):
            d = np.array([np.sin(a), 0, np.cos(a)]); o = np.array([0, y, -.004])
            for k in t:
                h = k.ray_cast(Vector(o + d * .6), Vector(-d), .6)
                if h[0] is not None: R[i, j] = max(R[i, j], .6 - h[3])
    dx, dz = np.sin(an) / .147, np.cos(an) / .102; k_ = -.012 / .102; qa, qb, qc = dx ** 2 + dz ** 2, 2 * dz * k_, k_ ** 2 - 1; base = (-qb + np.sqrt(qb ** 2 - 4 * qa * qc)) / (2 * qa); R = np.maximum(R + .004, base[None] + np.interp(Y0 - ys, [0, .10, .22, .40, .62], [0, .034, .066, .096, .118])[:, None]); R = maximum_filter(R, (3, 5), mode=('nearest', 'wrap')); R = np.maximum.accumulate(R, 0); R = gaussian_filter(R, (1.5, 1.5), mode=('nearest', 'wrap')); R[0] = base + .002; return ys, an, R
NP, LAY = 17, dict(ivF=0, ivB=0, olR=1, olL=1, grFR=2, grFL=3, grBL=2, grBR=3)
def place(p, k, dims, tab):
    """cone with pleats that are nested between the layers (one global wave); u from -w/2 (angle a0) to w/2 (a1)"""
    from scipy.interpolate import RegularGridInterpolator
    L, (a0, a1), (b0, b1), _, full = DEF[k]; w0, w1, hem = dims; v = -p.uv[:, 1]; s = np.clip(v / hem.max(), 0, 1.0); w = w0 + (w1 - w0) * s ** 1.15; q = p.uv[:, 0] / w + .5; A0 = np.radians((a0 + (a1 - a0) * q) * (1 - s) + (b0 + (b1 - b0) * q) * s)
    ys, an, R = tab; f = RegularGridInterpolator((ys[::-1], np.r_[an, 2 * np.pi]), np.c_[R, R[:, :1]][::-1], bounds_error=False, fill_value=None); y = Y0 - v * .97; ph = A0 + .17 * np.sin(2 * A0 + 1) + .08 * np.sin(5 * A0) + .045 * np.sin(9 * A0 + 2); vary = .72 + .30 * np.sin(3 * A0 + .7) + .22 * np.sin(7 * A0 + 2.) ; amp = np.clip(vary, .25, 1.25) * 2 * np.sqrt(full - 1) / NP * np.interp(v, [0, .06, .5], [.095, .15, .24]) * .80
    r = f(np.stack([np.clip(y, ys[-1], ys[0]), A0 % (2 * np.pi)], 1)) + .003 + np.interp(v, [0, .04, .13], [.0024, .0030, .0075]) * LAY[k] + amp * (1 + np.sin(NP * ph)) * np.interp(v, [0, .05, .12], [.25, .5, 1]); a = A0 + np.cos(NP * ph) * amp * .35 / r
    X = np.stack([r * np.sin(a), y, r * np.cos(a) - .004], 1); return X
def garment(tab=None):
    P, X = [], []
    if tab is None: tab = (np.array([Y0, .45]), np.radians(np.arange(0, 360, 6)), np.full((2, 60), .2))
    for k in DEF: p, d = panel(k); P.append(p); X.append(place(p, k, d, tab))
    fix_winding(P, X, lambda c: np.c_[c[:, 0] * 0, c[:, 1], c[:, 2] * 0]); return Garment(P), X
if __name__ == '__main__':
    bv, bf, BODY = body(); tv, tf = load_sim('trousers', raw=True); cv, cf = decimate(tv, tf, 4500); bb, bbf = decimate(BODY, bf, 1500, (BODY[:, 1] > .75) & (BODY[:, 1] < 1.2) & (abs(BODY[:, 0]) < .27)); G, xs = garment(radius_table(tv, tf, BODY, bf[(BODY[bf][:, :, 1] > .7).all(1) & (BODY[bf][:, :, 1] < 1.2).all(1) & (abs(BODY[bf][:, :, 0]) < .26).all(1)])); X = G.pack(xs); print('verts', len(X))
    pin = G.pack([(-p.uv[:, 1] < .055).astype(float) for p in G.P]) > .5; cn = normals(cv, cf); cv = cv + cn * 0
    quick(f'{WORK}/v_sk0.glb', [(k, dict(v=x, f=p.f), dict(base=((.55, .48, .39, 1), (.12, .13, .07, 1), (.09, .12, .10, 1))[DEF[k][0]], double=True)) for k, p, x in zip(DEF, G.P, G.unpack(X))] + [('t', dict(v=cv, f=cf), (.05, .045, .04))])
    Y = simulate(X, G.F, rest=G.R, pin=pin * 1., colliders=[(cv, cf, .003), (bb, bbf, .003)], frames=int(os.environ.get('FR', 45)), mass=.26, tension=20, shear=6, bend=2.0, gap=.004, self_gap=.0032, friction=6, quality=6, damping=12, air=2.5, log='skirt'); save_sim('skirt', G, Y)
    quick(f'{WORK}/v_sk.glb', [(k, dict(v=x, f=p.f), dict(base=((.55, .48, .39, 1), (.12, .13, .07, 1), (.09, .12, .10, 1))[DEF[k][0]], double=True)) for k, p, x in zip(DEF, G.P, G.unpack(Y))] + [('t', dict(v=tv, f=tf), dict(base=(.05, .045, .04, 1), double=True)), ('b', dict(v=bv, f=bf), (.6, .45, .36))])
