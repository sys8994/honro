"""rotten log and stump (CC0 scans) + modelled pine roots on one atlas -> wood_done.blend (material RB_bark_root)"""
from lods import *
S = 1536; FIT = .872; RU0, RU1 = .884, .998       # scan charts use 0..FIT, the root bark strip the last column (repeats along v)
# key, scan, object, tris lod0, lod1
ITEMS = [('log_v1', 'dead_tree_trunk_02', 0, 1480, 390), ('stump_v1', 'tree_stump_01', 0, 1480, 390)]


def opts(name): return [dict(tone=(102, 94, 84), scan=.45, wood=1, moss=.80, soil=.03, lichen=0, wet=.4), dict(tone=(100, 92, 82), scan=.45, wood=1, moss=.52, soil=.05, lichen=0, wet=.4)]


def shape(key, V):
    lo, hi = V.min(0), V.max(0)
    if key.startswith('log'): V = V - (lo + hi) / 2; V *= 2.2 / (hi - lo).max(); V[:, 2] *= 1.05; V[:, 2] -= np.percentile(V[:, 2], 12) + .02; return V
    V = V - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0]; V *= 1.12 / (hi - lo)[:2].max(); r = np.hypot(V[:, 0], V[:, 1]); V[:, 2] -= np.percentile(V[r > .45][:, 2], 50); V[:, 2] *= 1.45; V[:, 2] -= .22 * smooth(r, .43, .60); return V


def build():
    rb.reset(); threads(); sets = {a: raw(a) for a in {i[1] for i in ITEMS}}; pairs = []
    for key, a, n, t0, _ in ITEMS:
        V, F, uv = list(sets[a].values())[n]; hi = to_object('hi_' + key, shape(key, V), F, uv); drop_crumbs(hi, .1); lo = drop_crumbs(decimated(hi, f'{key}__lod0', t0), .05)
        if key.startswith('log'): select([lo]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(75), island_margin=.004, area_weight=.6); bpy.ops.object.mode_set(mode='OBJECT')
        else: unwrap(lo, 5, top=.8, closed=False)
        pairs.append((hi, a, lo))
    lows = [p[2] for p in pairs]; pack(lows, [1, .9])
    for o in lows: L = o.data.uv_layers.active.data; a = np.empty(len(L) * 2, np.float32); L.foreach_get('uv', a); L.foreach_set('uv', a * FIT)
    return pairs, lows


# ------------------------------------------------------------------ roots
def bark_strip(col, nor, rou):
    """fibrous root bark, worn pale along the crest, damp soil and moss at the ground line; 1.28 m per repeat"""
    import paint
    x0, x1 = int(RU0 * S) - 3, S; yy, xx = np.mgrid[0:S, x0:x1]; k = (xx - RU0 * S) / ((RU1 - RU0) * S); L = 1.28; W = .17; u, v = (k * W).ravel(), (yy / S).ravel(); px = S / L
    c, _ = paint.tex('japanese_cedar_bark', px_m=1000); h, _ = paint.tex('japanese_cedar_bark', 'displacement', 1000); m, _ = paint.tex('Moss001', px_m=900, size=.5); C = paint.samp(c, u / .62 + .13, v); H = paint.samp(h, u / .62 + .13, v); M = paint.samp(m, u / .32, v * 4)
    e = np.abs(k.ravel() - .5) * 2; a = v * 2 * np.pi; Q = np.stack([np.cos(a) * L / 6.28, np.sin(a) * L / 6.28, u], 1) + 5; n = Noise(8).fbm(Q, 7., 4); n2 = Noise(9).fbm(Q, 26., 3); C = C / C.mean(0) * paint.srgb8(94, 80, 66) * .55 + lum(C)[:, None] / lum(C).mean() * paint.srgb8(98, 88, 77) * .45
    worn = smooth(.62 - e + .5 * (n - .5), .1, .5)[:, None]; C = C * (1 - .38 * worn) + paint.srgb8(132, 115, 94) * (.75 + .5 * n2[:, None]) * .38 * worn; so = smooth(e + 1.1 * (n - .5) + .3 * (n2 - .5), .50, .80)[:, None]; C = C * (1 - so * .85) + paint.srgb8(66, 56, 45) * (.7 + .6 * n2[:, None]) * so * .85
    mo = smooth(n + .25 * (n2 - .5) + .10 * e, .60, .68)[:, None] * (1 - so); C = C * (1 - mo) + M / M.mean(0) * paint.srgb8(84, 88, 45) * mo; hh = ((H * .006 * (1 - mo[:, 0] * .7) + mo[:, 0] * (.004 + .003 * n2) + n2 * .002).reshape(xx.shape)); gx = np.gradient(hh, axis=1) * S * (RU1 - RU0) / W; gy = (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) / 2 * px
    N = np.dstack([-gx, gy, np.ones_like(gx)]); N /= np.linalg.norm(N, axis=-1, keepdims=True); col[:, x0:x1] = np.clip(C, .012, .5).reshape(*xx.shape, 3); nor[:, x0:x1] = N; rou[:, x0:x1] = (.80 - .12 * worn + .14 * mo + .08 * so).reshape(xx.shape)


def root(rnd, start, yaw, length, r0, r1, humps, wander, dive=False):
    """centre line of one root: points, radius; dives under the soil at both ends unless it forks from another root"""
    n = 60; s = np.linspace(0, 1, n); ph = rnd.uniform(0, 6.28, 5); a = yaw + wander * (np.sin(s * 5.1 + ph[0]) * .5 + np.sin(s * 11 + ph[1]) * .42 + np.sin(s * 23 + ph[3]) * .22) - wander * .5 * np.sin(ph[0]); d = length / (n - 1); x = start[0] + np.cumsum(np.cos(a)) * d; y = start[1] + np.cumsum(np.sin(a)) * d
    r = (r0 + (r1 - r0) * s ** .8) * (1 + .16 * np.sin(s * 17 + ph[2]) + .12 * np.sin(s * 31 + ph[3])); z = -r * .30 + humps * np.sin(s * np.pi * 2.6 + ph[4]) * (1 - s * .4) - smooth(s, .74, 1.) * (r1 + .04) - (1 - smooth(s, 0., .14)) * (r0 * .9 if dive else 0.); return np.stack([x, y, z], 1), r


def tube(P, R, seg, sides, seed, v0):
    """open lower side: the arc covers the visible top 230 degrees"""
    t = np.linspace(0, 1, seg + 1); g = np.linspace(0, 1, len(P)); C = np.stack([np.interp(t, g, P[:, k]) for k in range(3)], 1); r = np.interp(t, g, R); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); Sd = np.cross(np.array([0, 0, 1.]), T); Sd /= np.linalg.norm(Sd, axis=1, keepdims=True); U = np.cross(T, Sd); nz = Noise(seed); V, UV, N = [], [], []; run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))])
    for i in range(seg + 1):
        for j in range(sides + 1):
            f = j / sides; a = math.radians(-115 + 230 * f); d = Sd[i] * math.sin(a) + U[i] * math.cos(a) * .82; k = 1 + .55 * (nz(np.array([C[i, 0] * 13 + 9, C[i, 1] * 13 + 9, j * 1.7 + 3])) - .5); V.append(C[i] + d * r[i] * k); N.append(d); UV.append((RU0 + .004 + (RU1 - RU0 - .008) * f, v0 + run[i] / 1.28))
    F = []
    for i in range(seg):
        for j in range(sides): a = i * (sides + 1) + j; b = a + sides + 1; F += [(a, a + 1, b + 1), (a, b + 1, b)]
    return np.array(V), np.array(F), np.array(UV), np.array(N)


def roots(i, mat):
    rnd = np.random.default_rng([31, 47][i]); lines = []
    if i == 0:
        M = root(rnd, (-.80, -.10), .10, 1.80, .066, .032, .020, 1.15, True); lines = [M] + [root(rnd, M[0][q][:2], y, l, .044, .015, .014, 1.2) for q, y, l in ((12, .85, .85), (22, -.80, .80), (36, .75, .55), (46, -.6, .40))]
    else:
        M = root(rnd, (-.80, .16), -.22, 1.20, .070, .036, .016, 1.2, True); lines = [M, root(rnd, (-.74, -.24), .20, 1.65, .050, .022, .022, 1.1, True)] + [root(rnd, M[0][q][:2], y, l, .042, .014, .014, 1.2) for q, y, l in ((18, .60, .85), (42, -.6, .60))]
    out = []
    for lod in range(2):
        V, F, UV, N = [], [], [], []; b = 0
        for j, (P, R) in enumerate(lines):
            big = j == 0 or (i == 1 and j == 1); v, f, u, n = tube(P, R, ((20 if i == 0 else 16) if big else 10, 9 if big else 5)[lod], ((7 if i == 0 else 6) if big else 5, 4 if big and i == 0 else 3)[lod], 60 + 10 * i + j, .23 * j); f = f if np.cross(v[f[0][1]] - v[f[0][0]], v[f[0][2]] - v[f[0][0]]).dot(n[f[0][0]]) > 0 else f[:, ::-1]; V.append(v); F.append(f + b); UV.append(u); N.append(n); b += len(v)
        V, F, UV, N = map(np.concatenate, (V, F, UV, N)); ob = rb.mesh_object(f'roots_v{i + 1}__lod{lod}', V, F, UV[F].reshape(-1, 2), None, mat); ob.data.polygons.foreach_set('use_smooth', [True] * len(F)); out.append(ob)
    vertex_ao(out, rays=40, dist=.16, floor=.45); return out


def main():
    import paint, rocks_field_finish as ff
    if 'paint' not in sys.argv: pairs, lows = build(); res, ids = bake(pairs, S, cage=.04, dist=.12); np.savez(TMP + '/wood_bake.npz', ids=ids, **res); bpy.data.libraries.write(TMP + '/wood.blend', set(lows)); print('saved', flush=True)
    rb.reset(); threads(); obs = load_blend(TMP + '/wood.blend'); d = np.load(TMP + '/wood_bake.npz'); res = {k: d[k] for k in ('color', 'normal', 'pos', 'wn', 'ao')}; ff.S = S; dens = ff.density(obs['log_v1__lod0']); print('wood density %.0f' % dens, flush=True)
    atlas = [np.array(a) for a in paint.paint(res, d['ids'], dens, opts(''))]; bark_strip(*atlas); mat = rb.pbr_material('RB_bark_root', *paint.write_set('wood', *atlas, 768)); out = []
    for key, _, _, _, t1 in ITEMS: c = chain(obs[f'{key}__lod0'], key, [t1], mat); vertex_ao(c, dist=.4, floor=.45); out += c
    out += roots(0, mat) + roots(1, mat)
    for o in out: V = arrays(o); print(o.name, len(o.data.polygons), V.min(0).round(2), V.max(0).round(2))
    bpy.data.libraries.write(TMP + '/wood_done.blend', set(out)); rb.export_glb(TMP + '/wood.glb', out)


if __name__ == '__main__': main()
