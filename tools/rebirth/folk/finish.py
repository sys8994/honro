"""From pieces to a model: weights, hidden cloth taken away, few triangles, one sheet of cloth per person, tiers for the distance, glTF."""
import copy, json, os
from trim import *
from head import SHEET, linear, srgb, spill
from kit import raster
from PIL import Image
from scipy.ndimage import gaussian_filter
import meshoptimizer as mo


# ---------------------------------------------------------------- weights
def smooth_rows(W, T, n, amount=.5, hold=None):
    from scipy.sparse import coo_matrix
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]]); m = len(W); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)).tocsr(); A.data[:] = 1; d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)
    for _ in range(n): V = W * (1 - amount) + amount * (A @ W) / d[:, None]; W = V if hold is None else np.where(hold[:, None], W, V)
    return W


def cloth_weights(fit, d, n=14, only=None, frame=None):
    """from the body that lay under the cloth while the arms were still open"""
    f = frame if frame is not None else min(fit.w.settle + 3, len(d['path']) - 1); V = fit.w.V[min(f, fit.w.frames)][:BODY_N]; W = fit.b.W[:BODY_N]; k = np.ones(BODY_N, bool) if only is None else only; D, I = cKDTree(V[k]).query(d['path'][f], k=10); w = 1 / np.maximum(D, .004) ** 2; w /= w.sum(1, keepdims=True); W = np.einsum('vk,vkj->vj', w, W[k][I]); W = smooth_rows(W, d['T'], n); return W / W.sum(1, keepdims=True)


def hang(fit, P, W, waist, knee=.0, share=.62, wide=.10, hems=None):
    """cloth hanging from the waist: goes with the thighs the lower it hangs, a little with the shins; rigs with hem bones carry it on those"""
    rig = fit.rig; ix = rig.idx; y = P[:, 1]; k = smooth(waist - y, -.02, .10) * (1 - smooth(W[:, [ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1), .05, .35)); k = k[:, None]; H = np.zeros_like(W)
    if hems and 'hem00' in ix:
        rows = [np.array([rig.rest[ix[f'hem{r}{i}']] for i in range(8)]) for r in range(3) if f'hem{r}0' in ix]; B = fit.w.rig.skin(fit.w.b); rows = [np.stack([(B[ix[f'hem{r}{i}']] @ np.r_[rows[r][i], 1])[:3] for i in range(8)]) for r in range(len(rows))]; cz = np.mean([q[:, 2].mean() for q in rows]); an = np.arctan2(P[:, 0] - rows[0][:, 0].mean(), P[:, 2] - cz) % (2 * np.pi); s = an / (np.pi / 4); i0 = np.floor(s).astype(int) % 8; f = smooth(s - np.floor(s), 0, 1); hs = [q[:, 1].mean() for q in rows]; top = waist; ys = [top] + hs; lev = np.clip(np.interp(-y, [-q for q in ys], np.arange(len(ys))), 0, len(hs)); l0 = np.floor(lev).astype(int); fl = lev - l0
        for l, w in ((l0, 1 - fl), (np.minimum(l0 + 1, len(hs)), fl)):
            for i, wi in ((i0, 1 - f), ((i0 + 1) % 8, f)):
                for v in range(len(P)):
                    if l[v] == 0: H[v, ix['hips']] += w[v] * wi[v]
                    else: H[v, ix[f'hem{l[v] - 1}{i[v]}']] += w[v] * wi[v]
    else:
        M = fit.w.rig.skin(fit.w.b); hip, kn = (M[ix['thighL']] @ np.r_[rig.rest[ix['thighL']], 1])[1], (M[ix['shinL']] @ np.r_[rig.rest[ix['shinL']], 1])[1]; t = share * smooth(hip + .06 - y, 0, .30); L = smooth(P[:, 0], -wide, wide); s = .42 * smooth(kn - y, -.10, .35) if knee else 0 * y; s = s * knee
        for sd, l in (('L', L), ('R', 1 - L)): H[:, ix['thigh' + sd]] += t * (1 - s) * l; H[:, ix['shin' + sd]] += t * s * l
        H[:, ix['hips']] += 1 - t
    return W * (1 - k) + H * k


# ---------------------------------------------------------------- what cannot be seen
def hidden(P, N, tri, rays, dist=.05, need=1., margin=2, own=None):
    """triangles covered on every side by the pieces in `rays`"""
    c = P[tri].mean(1); n = unit(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]])); s = np.sign((n * N[tri].mean(1)).sum(1)); n = n * np.where(s == 0, 1, s)[:, None]; u = unit(np.cross(n, [.31, .9, .27])); w = np.cross(n, u); hits = np.zeros(len(tri)); D = [n] + [unit(n + .9 * (np.cos(a) * u + np.sin(a) * w)) for a in np.arange(6) * np.pi / 3]
    for d in D: t, h = rays.cast(c + n * .0005, d, 0, dist); hits += h >= 0
    hid = hits >= need * len(D); vis = np.zeros(len(P), bool); vis[tri[~hid]] = True
    for _ in range(margin): vis[tri[vis[tri].any(1)]] = True
    return ~vis[tri].any(1)


def compact(p, keep=None):
    t = p.tri if keep is None else p.tri[keep]; u = np.unique(t); m = np.full(len(p.P), -1); m[u] = np.arange(len(u)); p.tri = m[t]
    for k in ('P', 'N', 'uv', 'W', 'dye', 'hi_ao', 'moves'):
        v = getattr(p, k, None)
        if isinstance(v, np.ndarray) and len(v) == len(m): setattr(p, k, v[u])
        elif isinstance(v, dict): setattr(p, k, {a: b[u] for a, b in v.items()})
    return p


def fewer(P, tri, target, attr=None, w=None, err=.02, lock=None, border=False):
    """triangles chosen again among the same vertices"""
    import ctypes as C; from meshoptimizer.simplifier import lib; F = lib.meshopt_simplifyWithAttributes; F.restype = C.c_size_t; ptr = lambda a: a.ctypes.data_as(C.c_void_p); F.argtypes = [C.c_void_p, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_void_p, C.c_size_t, C.c_float, C.c_uint, C.c_void_p]
    I = np.ascontiguousarray(tri, np.uint32).ravel(); P = np.ascontiguousarray(P, np.float32); dst = np.zeros(len(I), np.uint32); A = np.zeros((len(P), 1), np.float32) if attr is None else np.ascontiguousarray(attr, np.float32); w = np.asarray([0.] if w is None else w, np.float32); L = None if lock is None else np.ascontiguousarray(lock, np.uint8)
    n = F(ptr(dst), ptr(I), len(I), ptr(P), len(P), 12, ptr(A), A.strides[0], ptr(w), len(w), None if L is None else ptr(L), int(target) * 3, err, mo.SIMPLIFY_ERROR_ABSOLUTE | (mo.SIMPLIFY_LOCK_BORDER if border else 0), None); return dst[:n].reshape(-1, 3).astype(int)


def relax(P, T, n=2, a=.35, hold=None): return smooth_rows(P, T, n, a, hold)


def cloth_piece(name, d, W, dye, part='coat', cover=None, tris=2600, stuff='cloth', keep=None, dist=.05, margin=2, gather=None):
    """the drape as a piece: front and back become two charts; `hi` keeps every fold for the bake"""
    v = relax(d['v'], d['T'], 2, .30); N = vertex_normals(v, d['T']); T, C, F = d['T'], d['C'], d['front']; k = np.ones(len(T), bool) if keep is None else keep
    if cover is not None: k &= ~hidden(v, N, T, cover, dist, margin=margin)
    T, C, F = T[k], C[k], F[k]; key = np.c_[T.reshape(-1), np.round(C.reshape(-1, 2) / 1e-5).astype(np.int64), np.repeat(F, 3)]; u, i, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); vi = u[:, 0]; uv = C.reshape(-1, 2)[i].copy(); fr = u[:, 3].astype(bool); uv[:, 1] *= -1; uv[~fr, 0] *= -1; tri = inv.reshape(-1, 3); p = piece(name, v[vi], tri, uv, W[vi], dye, part, stuff, N=N[vi]); p.sheet = np.where(fr, 0, 1); p.hi = Box(P=p.P, N=p.N, uv=p.uv, tri=p.tri, sheet=p.sheet)
    lo = fewer(p.P, p.tri, tris, p.N, [.012] * 3, err=.02); p.lo = lo; return p


# ---------------------------------------------------------------- the sheet of cloth
def charts(ps):
    """connected pieces of every piece's map: (piece, triangles)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components; out = []
    for i, p in enumerate(ps):
        t = p.tri; n = len(p.P); e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]]]); _, l = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)
        for q in np.unique(l[t[:, 0]]): out.append((i, np.nonzero(l[t[:, 0]] == q)[0]))
    return out


def pack(ps, size=1024, pad=3, grid=8):
    """places every chart: tries scales until all fit.  Sets p.at, the final map in 0..1"""
    ch = charts(ps); G = size // grid; items = []
    for i, k in ch:
        p = ps[i]; u = np.unique(p.tri[k]); q = p.uv[u] * dict(wood=.45, straw=.6, leather=.8, metal=.9).get(p.stuff, 1.); items.append((i, k, u, q - q.min(0)))
    area = sum(np.prod(q.max(0) + .004) for *_, q in items); s = np.sqrt(size * size / area) * 1.25; order = np.argsort([-max(q.max(0)) * 1. - .3 * min(q.max(0)) for *_, q in items])
    while True:
        occ = np.zeros((G, G), bool); occ[int(.96 * G) - 1:int(.96 * G) + 2, G // 2 - 1:G // 2 + 2] = True; put = {}; ok = True
        for o in order:
            i, k, u, q = items[o]; best = None; t = ps[i].tri[k]; m = np.full(len(ps[i].P), -1); m[u] = np.arange(len(u))
            for rot in (0, 1):
                r = q[:, ::-1] if rot else q; px = r * s + pad; w, h = (int(q_) for q_ in np.ceil((px.max(0) + pad) / grid))
                if w > G or h > G: continue
                if len(k) > 60: id_, _ = raster(px[m[t]] / grid * 4, w * 4, h * 4); mk = id_.reshape(h, 4, w, 4).__ge__(0).any((1, 3)); a = np.zeros((h + 2, w + 2), bool); a[1:-1, 1:-1] = mk; mk = (a[1:-1, 1:-1] | a[:-2, 1:-1] | a[2:, 1:-1] | a[1:-1, :-2] | a[1:-1, 2:]) if pad / grid > .3 else mk
                else: mk = np.ones((h, w), bool)
                from scipy.signal import fftconvolve
                free = fftconvolve(occ.astype(np.float32), mk[::-1, ::-1].astype(np.float32), 'valid') < .5; ys, xs = np.nonzero(free)
                if not len(ys): continue
                c = np.maximum(ys + h, 0) * 1.0 + xs * .002 + (ys + h > 0) * 0; j = c.argmin()
                if best is None or c[j] < best[0]: best = (c[j], ys[j], xs[j], mk, px, rot)
            if best is None: ok = False; break
            _, y, x, mk, px, rot = best; occ[y:y + mk.shape[0], x:x + mk.shape[1]] |= mk; put[o] = (px + [x * grid, y * grid])
        if ok: break
        s *= .95
    for p in ps: p.at = np.zeros((len(p.P), 2))
    for o, px in put.items(): i, k, u, _ = items[o]; ps[i].at[u] = px / size
    return s


def bake(ps, size=1024, occl=None, seed=5, dirt=.55, floor=0., normal=1.):
    """neutral colour (the dye travels in the vertices) and folds.  Pieces with `hi` give their fine shape to the low mesh"""
    S = size; col = np.ones((S, S, 3), np.float32) * .8; nor = np.zeros((S, S, 3), np.float32); nor[..., 2] = 1; mask = np.zeros((S, S), bool); rng = np.random.default_rng(seed); g = lambda sx, sy, m='wrap': (lambda q: ((q - q.mean()) / q.std()).astype(np.float32))(gaussian_filter(rng.normal(size=(S, S)).astype(np.float32), (sy, sx), mode=m)); fine_h, fine_v, blot, blot2 = g(9, .55), g(.55, 9), g(38, 38), g(7, 7); grain = g(.6, .6)
    for p in ps:
        tri = p.tri; uv = p.at[tri] * S; i, b = raster(uv, S, S); m = i >= 0; T = tri[i[m]]; B = b[m]; f = lambda x: np.einsum('kj,kja->ka', B, x[T]) if x.ndim == 2 else (B * x[T]).sum(1); pos = f(p.P); N = unit(f(p.N)); ao = f(p.ao); loc = f(p.uv); lo = getattr(p, 'lo', None)
        if lo is not None and len(lo) < len(tri):
            j, c = raster(p.at[lo] * S, S, S); j, c = j[m], c[m]; k = j >= 0; Tl = lo[np.maximum(j, 0)]; Nl = unit(np.einsum('kj,kja->ka', c, p.N[Tl])); e1, e2 = p.P[Tl[:, 1]] - p.P[Tl[:, 0]], p.P[Tl[:, 2]] - p.P[Tl[:, 0]]; q = p.at[Tl]; d1, d2 = q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]; Tu = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; Tv = (e2 * d1[:, :1] - e1 * d2[:, :1]) / det; Tu = unit(Tu - Nl * (Tu * Nl).sum(1, keepdims=True)); Tv = unit(Tv - Nl * (Tv * Nl).sum(1, keepdims=True)); n = np.stack([(N * Tu).sum(1), -(N * Tv).sum(1), (N * Nl).sum(1)], 1) * [normal, normal, 1]; n[~k] = [0, 0, 1]; n[:, 2] = np.maximum(n[:, 2], .15); nor[m] = unit(n)
        jj, ii = np.nonzero(m); wear = np.zeros(len(pos)); tone = np.ones(len(pos)) * .86; tint = np.ones((len(pos), 3)); s = p.stuff
        if s in ('cloth', 'hemp', 'silk'):
            k = dict(cloth=1., hemp=1.5, silk=.35)[s]; tone += k * (.030 * fine_h[jj, ii] + .030 * fine_v[jj, ii] + .016 * grain[jj, ii] + .040 * blot[jj, ii] + .022 * blot2[jj, ii]); bump = .10 * k * grain[jj, ii]; nor[jj, ii, 0] += bump * .5; nor[jj, ii, 1] += .05 * k * fine_h[jj, ii]
            y = pos[:, 1] - floor; low = np.clip(1 - y / .30, 0, 1) ** 1.7 * np.clip(.75 + .35 * blot2[jj, ii] + .3 * blot[jj, ii], 0, 1.4) * dirt; tint *= 1 - low[:, None] * np.array([.42, .50, .60]); soil = np.clip(blot[jj, ii] * .6 + blot2[jj, ii] * .5 - 1.35, 0, 1) * dirt; tint *= 1 - soil[:, None] * np.array([.12, .15, .19])
        elif s == 'straw': tone += .10 * fine_v[jj, ii] + .06 * fine_h[jj, ii] + .04 * blot2[jj, ii]
        elif s == 'wood': tone += .11 * fine_h[jj, ii] + .06 * blot[jj, ii] + .03 * grain[jj, ii]
        elif s == 'leather': tone += .05 * blot2[jj, ii] + .05 * grain[jj, ii] + .05 * blot[jj, ii]
        elif s == 'metal': tone += .07 * blot2[jj, ii] + .06 * blot[jj, ii]; tint *= 1 - np.clip(blot2[jj, ii] - .9, 0, 1)[:, None] * np.array([.1, .3, .45])
        for fn in getattr(p, 'marks', ()): tone, tint = fn(p, loc, pos, tone, tint)
        a = np.clip(ao, 0, 1); shade = .34 + .66 * a ** 1.15; warm = np.stack([1 + .05 * (1 - a), np.ones(len(a)), 1 - .06 * (1 - a)], 1); col[m] = np.clip(tone[:, None] * tint * shade[:, None] * warm, .02, 1); mask |= m
    nor = unit(nor); L = spill(col, mask, 10); n = spill(nor, mask, 10); n[~(mask | (np.abs(n[..., 2] - 1) > 1e-6))] = [0, 0, 1]; return Image.fromarray((srgb(L) * 255 + .5).astype(np.uint8)), Image.fromarray(np.clip((n * .5 + .5) * 255 + .5, 0, 255).astype(np.uint8))


def shade(ps, extra=(), n=72, dist=.16):
    """how open each vertex lies (written to p.ao)"""
    V, T, o = [], [], 0
    for p in list(ps) + list(extra): V.append(p.P); T.append(p.tri + o); o += len(p.P)
    r = Rays(np.concatenate(V), np.concatenate(T))
    for p in list(ps) + list(extra): p.ao = np.minimum(r.ao(p.P + p.N * .0015, p.N, n, .002, dist) * 1.12, 1)
    return r


# ---------------------------------------------------------------- glTF
SLACK = [0, .0015, .004, .010]


# Whose fall was made round luggage they no longer carry falls as a neighbour of the same build does.
FALLS = {'npc_porter': 'npc_mansu', 'mourner': 'possessed'}


def borrowed(own, j, kind, g):
    from base import RIGS, Rig, accessor
    r = Rig(os.path.join(RIGS, f'{kind}.glb')); a = copy.deepcopy(next(a for a in r.j['animations'] if a['name'] == 'Death')); at = {n.get('name'): i for i, n in enumerate(j['nodes'])}; tall = lambda q: next(n for n in q['nodes'] if n.get('name') == 'hips')['translation'][1]; k = tall(j) / tall(r.j)
    a['channels'] = [c for c in a['channels'] if r.j['nodes'][c['target']['node']]['name'] in at]
    for c in a['channels']:
        name = r.j['nodes'][c['target']['node']]['name']; c['target']['node'] = at[name]; s = a['samplers'][c['sampler']]; q = accessor(r.j, r.d, s['output']).astype(np.float32); s['output'] = g.add(q / 32767. if q.shape[1] == 4 and np.abs(q).max() > 2 else q * (k if q.shape[1] == 3 else 1), r.j['accessors'][s['output']]['type'], None, False)
        s['input'] = g.add(accessor(r.j, r.d, s['input']).astype(np.float32), 'SCALAR', None, True)
    return {'channels': a['channels'], 'samplers': a['samplers']}


class Model:
    def __init__(self, fit, warp=None): self.fit = fit; self.g = Glb(); self.prims = []; self.far = [[], [], []]; self.M = fit.w.rig.skin(fit.w.b); self.warp = warp; self.count = {}; self.names = []

    def bind(self, P, N, W, pose=True):
        if not pose: return P, N
        if self.warp:
            e = 1e-4; J = np.stack([(self.warp(P + e * d) - self.warp(P - e * d)) / (2 * e) for d in np.eye(3)], 2); N = unit(np.einsum('vij,vj->vi', np.linalg.inv(J).transpose(0, 2, 1), N)); P = self.warp(P)
            if getattr(self.warp, 'girdle', None): ix = self.fit.rig.idx; P = self.warp.girdle(P, W[:, [ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1))
        return unskin(self.M, limit4(W), P, N)

    def add(self, material, P, N, uv, tri, W, color, part, moves=None, tiers=(1., .55, .25), err=(.0015, .004, .010)):
        """P already in the bind pose"""
        u = np.unique(tri); m = np.full(len(P), -1); m[u] = np.arange(len(u)); tri = m[tri]; P, N, uv, W = P[u], N[u], uv[u], W[u]; color = np.broadcast_to(color, (len(m), 3))[u]; part = np.broadcast_to(part, len(m))[u]; pr = self.g.primitive(P, N, uv, tri, material, W, color, [d[u] for d in moves.values()] if moves else ()); pr['attributes']['_PART'] = self.g.add(part.astype(np.uint8).reshape(-1, 1), 'SCALAR', 34962)
        self.prims.append((pr, moves)); self.count[len(self.prims)] = len(tri)
        for l, t in enumerate(self.far):
            q = fewer(P, tri, max(12, int(len(tri) * (.5, .22, .09)[l])), np.c_[N, uv * .5], [.008, .008, .008, .02, .02], err[l] * (2, 2.5, 3.)[l]); t.append((pr, q)); 
        return pr

    def save(self, path, kind):
        g = self.g; rig = self.fit.rig; j, d = rig.j, rig.d; nodes = copy.deepcopy(j['nodes']); skin = copy.deepcopy(j['skins']); an = copy.deepcopy(j['animations']); from rig import accessor; ty = lambda i: j['accessors'][i]['type']
        skin[0]['inverseBindMatrices'] = g.add(accessor(j, d, skin[0]['inverseBindMatrices']).astype(np.float32), 'MAT4'); done = {}
        def anim(i, bounds=False):
            if i not in done:
                q = accessor(j, d, i).astype(np.float32); q = q / 32767. if q.shape[1] == 4 and np.abs(q).max() > 2 else q; done[i] = g.add(q, ty(i), None, bounds)
            return done[i]
        for a in an:
            if a['name'] == 'Death' and kind in FALLS: a.update(borrowed(a, j, FALLS[kind], g)); continue
            for s in a['samplers']: s['input'] = anim(s['input'], True); s['output'] = anim(s['output'])
        body = next(i for i, n in enumerate(nodes) if 'mesh' in n); plain = [p for p, m in self.prims if not m]; living = [(p, m) for p, m in self.prims if m]; roots = list(j['scenes'][0]['nodes']); up = next((n for n in nodes if body in n.get('children', [])), None)
        meshes = [{'name': f'{kind}_skin', 'primitives': plain}]; nodes[body]['mesh'] = 0; nodes[body].pop('weights', None)
        if living: names = list(living[0][1]); meshes.append({'name': f'{kind}_face', 'primitives': [p for p, _ in living], 'weights': [0.] * len(names), 'extras': {'targetNames': names}}); (up['children'] if up else roots).append(len(nodes)); nodes.append({'name': f'{kind}_face', 'mesh': 1, 'skin': nodes[body]['skin']})
        for l in range(3):
            for nm, grp in ((f'{kind}_skin', [p for p in plain]), (f'{kind}_face', [p for p, _ in living])):
                if grp: meshes.append({'name': f'tier{l + 1}|{nm}', 'primitives': [{'attributes': {'POSITION': p['attributes']['POSITION']}, 'indices': g.add(next(q for r, q in self.far[l] if r is p).reshape(-1, 1).astype(np.uint16), 'SCALAR', 34963), 'material': p['material']} for p in grp]})
        g.save(path, nodes, roots, meshes, skin, an); return dict(triangles=sum(self.count.values()), far=[sum(len(q) for _, q in t) for t in self.far], kb=os.path.getsize(path) // 1024)
