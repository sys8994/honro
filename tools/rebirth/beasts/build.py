"""python build.py <beast> [--size 1024] [--clay]
Sculpt -> near mesh, far mesh, baked coat, fur cards -> GLB on the shipped rig.
Intermediate files go to $BEAST_WORK; the GLB goes to $BEAST_OUT or the asset folder."""
import argparse, importlib, io, json, os, sys, time
here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, '../seolo')]
from forge import *
import blend, furcards
from rig import Rig
from glb import Writer
from raster import raster, dilate

root = os.path.abspath(os.path.join(here, '../../..'))
work = os.environ.get('BEAST_WORK', '/tmp/beasts')
dest = os.environ.get('BEAST_OUT', f'{root}/topview/assets/rebirth/characters/beasts')
os.makedirs(work, exist_ok=True); os.makedirs(dest, exist_ok=True)
srgb = lambda x: np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-9)**(1/2.4)-.055)
linear = lambda h: np.array([((c/255+.055)/1.055)**2.4 if c > 10 else c/255/12.92 for c in bytes.fromhex(h.strip('#'))])
T0 = time.time()
def fill(u):
    a, b = u[:, 1]-u[:, 0], u[:, 2]-u[:, 0]
    return round(float(np.abs(a[:, 0]*b[:, 1]-a[:, 1]*b[:, 0]).sum()/2), 3)


say = lambda *a: print(f'[{time.time()-T0:5.1f}]', *a, flush=True)


class Part:
    """v,f plus: tissue code (None = read from the sculpt), hair flow, bone (None = from the sculpt), own solids"""
    def __init__(self, v, f, sculpt=None, bone=None, tissue=None, flow=None, density=1., tag='body'):
        self.v, self.f, self.sculpt, self.bone, self.tissue, self.flow, self.density, self.tag = v, f, sculpt, bone, tissue, flow, density, tag


def weights(mod, s, v, names):
    b, _, _ = s.fields(v)
    tau = np.array([getattr(mod, 'soft', {}).get(n, .022) for n in names])
    side = np.array([1 if n.endswith('L') or 'L' in n else -1 if 'R' in n else 0 for n in names])
    b = b + .6*np.maximum(0, -side*v[:, :1]*1.)*(side != 0)*20
    w = np.exp(-np.maximum(0, b-b.min(1, keepdims=True))/tau)
    return w/w.sum(1, keepdims=True)


def relax(w, f, n, steps):
    from scipy.sparse import coo_matrix
    i = np.r_[f[:, 0], f[:, 1], f[:, 2], f[:, 1], f[:, 2], f[:, 0]]
    j = np.r_[f[:, 1], f[:, 2], f[:, 0], f[:, 0], f[:, 1], f[:, 2]]
    A = coo_matrix((np.ones(len(i)), (i, j)), shape=(n, n)).tocsr()
    A.data[:] = 1
    d = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]
    for _ in range(steps):
        w = w*.5 + (A @ w)/d*.5
    return w


def top4(w):
    j = np.argsort(-w, 1)[:, :4]
    q = np.take_along_axis(w, j, 1)
    q[q < .02] = 0
    q /= q.sum(1, keepdims=True)
    j[q == 0] = 0
    return j, q


def hair_flow(mod, s, P, N):
    _, f, _ = s.fields(P, .03)
    f = unit(f)
    f = unit(f - N*(f*N).sum(1, keepdims=True))
    a = (noise(P, 9, 5, 2)-.5)*2*np.radians(getattr(mod, 'cowlick', 32))
    if hasattr(mod, 'tame'):
        a = a*mod.tame(P)
    side = np.cross(N, f)
    return unit(f*np.cos(a)[:, None]+side*np.sin(a)[:, None])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('kind'); ap.add_argument('--size', type=int, default=1024); ap.add_argument('--voxel', type=float, default=.005)
    o = ap.parse_args()
    mod = importlib.import_module(o.kind)
    rig = Rig(f'{root}/topview/assets/characters3d/{getattr(mod, "rig", o.kind)}.glb')
    names = rig.names
    s = mod.solids(names)
    hv, hf = biggest(*surface(s, *mod.bounds, o.voxel), 60)
    say('sculpt', len(hf))
    lv, lf = blend.reduce(hv, hf, mod.tris, mod.focus)
    lv = s.settle(lv, 2, .004)
    parts = [Part(lv, lf, s)] + mod.extras(s, names)
    say('near mesh', [len(p.f) for p in parts])

    # one vertex list
    off = np.cumsum([0]+[len(p.v) for p in parts])
    v = np.concatenate([p.v for p in parts]); f = np.concatenate([p.f+k for p, k in zip(parts, off)])
    which = np.repeat(np.arange(len(parts)), [len(p.v) for p in parts]); fpart = np.repeat(np.arange(len(parts)), [len(p.f) for p in parts])
    n, t, w = np.zeros_like(v), np.zeros_like(v), np.zeros((len(v), len(names)))
    for i, p in enumerate(parts):
        m = which == i
        if p.sculpt is not None:
            n[m] = p.sculpt.grad(p.v, 3e-3)
            fold = (n[m]*vnormals(p.v, p.f)).sum(1) < .2
            n[np.flatnonzero(m)[fold]] = vnormals(p.v, p.f)[fold]
        else:
            n[m] = vnormals(p.v, p.f)
        t[m] = hair_flow(mod, p.sculpt, p.v, n[m]) if p.flow is None else unit(p.flow - n[m]*(p.flow*n[m]).sum(1, keepdims=True))
        if p.bone is None:
            q = weights(mod, s, p.v, names)
            w[m] = relax(q, p.f, len(p.v), getattr(mod, 'relax', 5)) if i == 0 else q
        else:
            w[np.flatnonzero(m), names.index(p.bone)] = 1
    if hasattr(mod, 'reweigh'):
        w = mod.reweigh(v, w, names)
    big = v*np.repeat([p.density for p in parts], [len(p.v) for p in parts])[:, None]
    big[which == 0] = blend.lens(v[which == 0], mod.texel)
    uvc, charts = blend.unwrap(big, f, None, o.size)
    say('unwrap', 'charts', charts, 'fill', fill(uvc))

    # ------------------------------------------------ bake
    size = o.size
    ids = np.repeat(fpart[:, None, None], 3, 1).astype(float)  # part of every corner
    img, mask = raster(uvc, np.concatenate([v[f], n[f], t[f], ids], 2), size, pad=1.5)
    # texels whose centre lies on the surface; hair-thin charts keep their rim
    _, core = raster(uvc, ids, size, pad=0.)
    from scipy.ndimage import distance_transform_edt
    good = core | (mask & (distance_transform_edt(~core) > 2.6))
    mask = good
    px = np.flatnonzero(mask.ravel())
    A = img.reshape(-1, 10)[px].astype(float)
    P, N, T, pid = A[:, :3], unit(A[:, 3:6]), A[:, 6:9], np.round(A[:, 9]).astype(int)
    T = unit(T - N*(T*N).sum(1, keepdims=True))
    B = np.cross(N, T)
    hp, hn = P.copy(), N.copy()
    ao = np.ones(len(P))
    tissue = np.zeros((len(P), len(TISSUE)))
    for i, p in enumerate(parts):
        m = pid == i
        if not m.any():
            continue
        if p.sculpt is not None:
            hp[m] = p.sculpt.settle(P[m], 3, .008)
            g = p.sculpt.grad(hp[m], 1.5e-3)
            ok = (g*N[m]).sum(1) > .15
            hn[np.flatnonzero(m)[ok]] = g[ok]
            tissue[m] = p.sculpt.fields(hp[m])[2]
        if p.tissue is not None:
            tissue[m] = np.eye(len(TISSUE))[TISSUE.index(p.tissue)]
        for r, k in ((.012, .9), (.03, .8), (.07, .7), (.14, .55)):
            ao[m] *= 1-k*np.clip(1-s.d(hp[m]+hn[m]*r)/r, 0, 1)*(.8 if i else 1)
    say('texels', len(px))
    ctx = dict(P=hp, N=hn, T=T, tissue=tissue, ao=ao, part=np.array([p.tag for p in parts])[pid], s=s)
    # locks of the coat, scattered on the fine mesh
    hn2 = s.grad(hv)
    L, W, D = mod.pelt(hv, hn2)
    ro = scatter(hv, hf, mod.locks, 5, D/(L*W))
    ro = s.settle(ro, 1)
    rn = s.grad(ro)
    rf = hair_flow(mod, s, ro, rn)
    L, W, D = mod.pelt(ro, rn)
    rng = np.random.default_rng(9)
    L = L*rng.uniform(.75, 1.3, len(L)); W = W*rng.uniform(.8, 1.25, len(W))
    ctx['lock'] = locks(hp, ro, rf, rn, L, W, 4, getattr(mod, 'strand', .0013))
    say('locks', len(ro))
    # fine hair, smeared along the flow
    # (the flow is followed, not guessed, so hairs bend with the body)
    fine = np.zeros(len(hp)); step = .0018
    for way in (-1, 1):
        q, d = hp.copy(), T*way
        for i in range(9):
            if i or way > 0:
                fine += (noise(q, 520, 3)+.6*noise(q, 260, 13))*(1-i/11)
            q = q+d*step
            d = unit(d+.35*(noise(q, 60, 31)-.5)[:, None]*B)
    fine = (fine-fine.mean())/(fine.std()*4.6)+.5
    ctx['fine'] = np.clip(fine, 0, 1)
    col, height, rough = mod.shade(ctx)
    H = np.zeros(size*size); H[px] = height
    # bump from height and position differences in the sheet
    pos = np.zeros((size*size, 3)); pos[px] = hp
    M = mask
    pos = pos.reshape(size, size, 3); H = H.reshape(size, size)

    def diff(a, ax):
        f1, b1 = np.roll(a, -1, ax), np.roll(a, 1, ax); mf, mb = np.roll(M, -1, ax), np.roll(M, 1, ax)
        e = lambda m: m[..., None] if a.ndim == 3 else m
        return np.where(e(mf & mb), (f1-b1)*.5, np.where(e(mf), f1-a, np.where(e(mb), a-b1, 0)))
    pu, pv = diff(pos, 1).reshape(-1, 3)[px], diff(pos, 0).reshape(-1, 3)[px]
    hu, hvv = diff(H, 1).ravel()[px], diff(H, 0).ravel()[px]
    lu, lvv = np.linalg.norm(pu, axis=1), np.linalg.norm(pv, axis=1); mid = np.median(lu)
    seam = (lu > .02) | (lvv > .02) | (lu < mid*.12) | (lvv < mid*.12)
    r1, r2 = np.cross(pv, hn), np.cross(hn, pu)
    det = (pu*r1).sum(1)
    g = (hu[:, None]*r1+hvv[:, None]*r2)*np.sign(det)[:, None]
    bn = unit(np.abs(det)[:, None]*hn-g)
    bn[seam] = hn[seam]
    tn = np.stack([(bn*T).sum(1), (bn*B).sum(1), np.maximum((bn*N).sum(1), .12)], 1)
    tn = unit(tn)
    ao = np.clip(ao, .06, 1)

    def sheet(vals, back):
        im = np.full((size*size, vals.shape[1]), back, np.float32); im[px] = vals
        return dilate(im.reshape(size, size, -1), M, 12)
    from PIL import Image
    save = lambda im, nm: Image.fromarray((np.clip(im, 0, 1)*255).round().astype(np.uint8)).save(f'{work}/{nm}.png')
    save(srgb(sheet(np.clip(col, 0, 1), .05)), f'{o.kind}_color')
    save(sheet(tn*.5+.5, .5), f'{o.kind}_normal')
    half = lambda im: im.reshape(size//2, 2, size//2, 2, -1).mean((1, 3))
    save(half(sheet(np.stack([ao, np.clip(rough, .05, 1), np.zeros(len(px))], 1), 1.)), f'{o.kind}_orm')
    say('baked')

    # ------------------------------------------------ near and far meshes
    def split(v, n, t, w, f, uvc):
        key = np.c_[f.reshape(-1), np.round(uvc.reshape(-1, 2)*65535).astype(int)]
        u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
        i = u[:, 0]
        j, q = top4(w[i])
        return dict(v=v[i], n=n[i], t=np.c_[t[i], np.ones(len(i))], uv=uvc.reshape(-1, 2)[first], j=j, w=q, f=inv.reshape(-1, 3))
    near = split(v, n, t, w, f, uvc)
    fv, ff, fuv = blend.reduce(v, f, mod.far_tris, mod.focus, uvc)
    tree = cKDTree(v); _, nn = tree.query(fv)
    fn = np.where((n[nn]*vnormals(fv, ff)).sum(1, keepdims=True) > .2, n[nn], vnormals(fv, ff))
    ft = unit(t[nn]-fn*(t[nn]*fn).sum(1, keepdims=True))
    far = split(fv, fn, ft, w[nn], ff, fuv)
    say('near', len(near['f']), len(near['v']), 'far', len(far['f']))

    # ------------------------------------------------ fur cards
    sheetfile = f'{work}/{o.kind}_fur.png'
    getattr(mod, 'sheet', furcards.sheet)(sheetfile, coarse=getattr(mod, 'coarse', 1.))
    CL, CW, CD, lift = mod.mane(hv, hn2)
    cand = scatter(hv, hf, mod.cards*4, 12, CD)
    cand = cand[thin(cand, getattr(mod, 'card_gap', .010))][:mod.cards]
    cn = s.grad(cand); cf = hair_flow(mod, s, cand, cn)
    CL, CW, CD, lift = mod.mane(cand, cn)
    cards = grow(mod, s, names, cand, cn, cf, CL, CW, lift, lambda p, q: weights(mod, s, p, names), mod.coat, 1., 7)
    m = np.arange(len(cand)) % getattr(mod, 'far_every', 5) == 0
    few = grow(mod, s, names, cand[m], cn[m], cf[m], CL[m]*1.05, CW[m]*1.9, lift[m], lambda p, q: weights(mod, s, p, names), mod.coat, 1., 7, 1)
    if hasattr(mod, 'plumes'):
        def add(a, b):
            b = {**b, 'f': b['f']+len(a['v'])}
            return {k: np.concatenate([a[k], b[k]]) for k in a}
        cards, few = add(cards, mod.plumes(names)), add(few, mod.plumes(names, True))
    say('cards', len(cards['f']), 'far', len(few['f']))
    eyes = mod.eyes(names)
    write(o.kind, mod, rig, near, far, cards, few, eyes, sheetfile, mod.hang(names) if hasattr(mod, 'hang') else None)


def grow(mod, s, names, p, n, f, L, W, lift, weigh, coat, tint, seed, joints=2):
    """Strips that leave the skin, then lie down along the hair and sag."""
    rng = np.random.default_rng(seed)
    k = len(p)
    L = L*rng.uniform(.7, 1.25, k); W = W*rng.uniform(.8, 1.2, k)
    turn = rng.normal(0, .22, k); side = np.cross(n, f)
    f = unit(f*np.cos(turn)[:, None]+side*np.sin(turn)[:, None])
    side = unit(np.cross(n, f))
    roll = rng.normal(0, getattr(mod, 'roll', .45), k)
    across = side*np.cos(roll)[:, None]+n*np.sin(roll)[:, None]
    lift = lift*rng.uniform(.7, 1.35, k)
    sag = getattr(mod, 'sag', .35)
    rows = joints+1
    at = p-n*.004
    d = unit(f+n*lift[:, None])
    vs, ns, cs, us = [], [], [], []
    cell = rng.integers(*getattr(mod, 'cells', (0, 8)), k); flip = rng.random(k) < .5
    base = coat(p, n)
    for r in range(rows):
        q = r/joints
        width = W*(1.0 if r else .85)*(1+.10*q)
        for e in (-1, 1):
            vs.append(at+across*(e*width/2)[:, None])
            ns.append(unit(n+across*e*.38+d*.12))
            cs.append(base*(.74+.62*q))
            u = (cell % 4+np.where(flip ^ (e > 0), .94, .06))/4
            us.append(np.c_[u, 1-(cell//4+.004+q*.99)/2])
        at = at+d*(L/joints)[:, None]
        d = unit(d+f*.55*lift[:, None]-n*(lift*.55)[:, None]+V(0, -1, 0)*sag*(.4+L[:, None]*3))
    m = rows*2
    v = np.stack(vs, 1).reshape(-1, 3); nn = np.stack(ns, 1).reshape(-1, 3); c = np.stack(cs, 1).reshape(-1, 3); uv = np.stack(us, 1).reshape(-1, 2)
    fs = []
    for r in range(joints):
        a = r*2
        fs += [[a, a+1, a+2], [a+1, a+3, a+2]]
    fa = (np.arange(k)[:, None, None]*m+np.array(fs)[None]).reshape(-1, 3)
    j, w = top4(weigh(p, n))
    return dict(v=v, n=nn, uv=uv, c=c, f=fa, j=np.repeat(j, m, 0), w=np.repeat(w, m, 0))


def write(kind, mod, rig, near, far, cards, few, eyes, sheetfile, hung):
    W = Writer(); g = rig.gltf; js = W.js
    js['asset']['generator'] = 'honro rebirth beasts'
    js['nodes'] = [{k: x for k, x in n.items() if k not in ('mesh', 'skin')} for n in g['nodes']]
    js['scenes'][0]['nodes'] = g['scenes'][0]['nodes']
    sk = g['skins'][0]
    js['skins'] = [{'inverseBindMatrices': W.acc(rig.read(sk['inverseBindMatrices']).astype(np.float32), 'MAT4'), 'joints': sk['joints']}]
    js['animations'] = []
    cache = {}

    def copy(i):
        if i not in cache:
            a = g['accessors'][i]; r = rig.read(i)
            cache[i] = W.acc(np.array(r if r.ndim > 1 else r[:, None], np.float32), a['type'], minmax=a['type'] == 'SCALAR')
        return cache[i]
    for an in g['animations']:
        js['animations'].append({'name': an['name'], 'channels': an['channels'],
                                 'samplers': [{**x, 'input': copy(x['input']), 'output': copy(x['output'])} for x in an['samplers']]})
    q = getattr(mod, 'webp', 88)
    coat = W.material('RB_coat_'+kind, f'{work}/{kind}_color.png', f'{work}/{kind}_normal.png', f'{work}/{kind}_orm.png', ao=True, quality=q)
    fur = W.material('RB_fur_'+kind, sheetfile, rough=.82, cutoff=.36, double=True, quality=85)
    eye = W.material('RB_beasteye_'+kind, rough=.18)
    rigid = next(i for i, n in enumerate(g['nodes']) if 'mesh' in n); holder = rig.parent[rigid]

    def put(name, d, mat):
        prim = W.prim(d, mat)
        if 't' in d:
            prim['attributes']['TANGENT'] = W.acc(d['t'].astype(np.float32), 'VEC4', 34962)
        if 's' in d:   # how far a vertex hangs below its knot, and its own beat
            prim['attributes']['TEXCOORD_1'] = W.acc(d['s'].astype(np.float32), 'VEC2', 34962)
        js['meshes'].append({'name': name, 'primitives': [prim]})
        return len(js['meshes'])-1
    first = True
    rows = [('coat_lod0', near, coat), ('fur_lod0', cards, fur), ('eyes', eyes, eye), ('coat_lod1', far, coat), ('fur_lod1', few, fur)]
    if hung:
        mod.hang_sheet(f'{work}/{kind}_hang.png')
        rows.append(('hang', hung, W.material('RB_hang_'+kind, f'{work}/{kind}_hang.png', rough=.95, cutoff=.4, double=True, quality=85)))
        say('hang', len(hung['f']))
    for name, d, mat in rows:
        i = put(name, d, mat)
        if first:
            js['nodes'][rigid].update(mesh=i, skin=0, name=name); first = False
        else:
            js['nodes'].append({'name': name, 'mesh': i, 'skin': 0}); js['nodes'][holder]['children'] = js['nodes'][holder]['children']+[len(js['nodes'])-1]
    out = f'{dest}/{getattr(mod, "file", kind)}.glb'
    W.write(out)
    tri = {'near': len(near['f'])+len(cards['f'])+len(eyes['f']), 'far': len(far['f'])+len(few['f'])+len(eyes['f'])}
    say(out, round(os.path.getsize(out)/1e6, 2), 'MB', tri)


if __name__ == '__main__':
    main()
