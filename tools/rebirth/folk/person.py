"""One person from a row of cast.py: body, fitting, sewing, head, sheet, model."""
import hashlib, pickle, sys, time
from wardrobe import *
from finish import *
from props import *
from head import *
from faces import BASE, FACES, detail

OUT = os.path.join(REPO, 'topview/assets/characters3d')
lin = lambda h: linear(hexed(h)) if isinstance(h, str) else np.asarray(h, float)


def draped(fit, key, wear):
    """every garment of the row, taken from the cache while nothing before it changed"""
    past = key
    for name, cut, k in wear:
        past = hashlib.sha1((past + repr((name, cut, sorted(k.items()))) + ('held' if k.get('flare') else '')).encode()).hexdigest(); f = os.path.join(WORK, f'{name}-{past[:16]}.pkl')
        if os.path.exists(f): d, hoop, col = pickle.load(open(f, 'rb'))
        else:
            fit.rng = np.random.default_rng(7); d = getattr(fit, cut)(name, **k); hoop = fit.worn.get('hoop') if cut == 'chima' else None; d['path'] = [q.astype(np.float32) for q in d['path']]; pickle.dump((d, hoop, None), open(f, 'wb'))
        fit.worn[name] = d
        if hoop: fit.worn['hoop'] = hoop
    return fit.worn


def slope(k, dx=.034, dy=.026, waist=0., y0=.97):
    """lets the shoulders fall and draws them in; every layer moves alike, so nothing starts to intersect"""
    def f(p):
        x, y = np.abs(p[:, 0]) / k, p[:, 1] / k; q = p.copy(); q[:, 0] -= np.sign(p[:, 0]) * k * dx * smooth(x, .09, .22) * smooth(y, 1.02, 1.26); q[:, 1] -= k * dy * smooth(x, .075, .20) * smooth(y, 1.10, 1.32)
        return q
    def girdle(p, arm):
        """draws the trunk in at the waist and leaves the arms beside it"""
        x, z, w = np.abs(p[:, 0]) / k, np.abs(p[:, 2]) / k, np.exp(-((p[:, 1] / k - y0) / np.where(p[:, 1] / k > y0, .15, .11)) ** 2) * (1 - smooth(arm, .05, .5)); q = p.copy(); q[:, 0] -= np.sign(p[:, 0]) * k * waist * w * smooth(x, .02, .15); q[:, 2] -= np.sign(p[:, 2]) * k * waist * .45 * w * smooth(z, .02, .11); return q
    f.girdle = girdle if waist else None
    return f


def seams(at, wide=.0016):
    """stitched lines at |x| = at of the pattern, and up the middle of the back"""
    def f(p, loc, pos, tone, tint):
        x = np.abs(loc[:, 0]); d = np.min([np.abs(x - a) for a in at], 0); return tone * (1 - .30 * np.exp(-(d / wide) ** 2) + .05 * np.exp(-((d - .004) / .002) ** 2)), tint
    return f


def patches(spots, tint_=(.80, .78, .74)):
    """pieces sewn on where cloth wore through: (x, y, half width, half height)"""
    def f(p, loc, pos, tone, tint):
        for i, (x, y, w, h) in enumerate(spots):
            a = np.deg2rad((7, -5, 11)[i % 3]); u, v = loc[:, 0] - x, loc[:, 1] - y; u, v = u * np.cos(a) - v * np.sin(a), u * np.sin(a) + v * np.cos(a); d = np.maximum(np.abs(u) / w, np.abs(v) / h); k = d < 1; e = np.exp(-((d - .90) / .035) ** 2) * (np.sin((u + v) * 1700) > -.2); tint = np.where(k[:, None], tint * tint_, tint); tone = tone * (1 - .35 * np.exp(-((d - 1) / .035) ** 2)) * (1 + .22 * e * k)
        return tone, tint
    return f


class Person:
    def __init__(self, kind, row):
        t0 = time.time(); self.kind, self.row = kind, row; face = FACES[row['face']]; sex, age, fd, self.paint = face; age = row.get('age', age); self.sex, self.age = sex, age; det = detail(**{**BASE, **fd, **row.get('features', {})})
        if sex == 'female' and row.get('child') is None: det['breast/female-young-averagemuscle-averageweight-mincup-maxfirmness'] = row.get('flat', .8)
        self.rig = Rig(os.path.join(RIGS, f'{kind}.glb')); spec = dict(sex=sex, age=age, weight=row.get('weight', .5), muscle=row.get('muscle', .5), child=row.get('child'), detail=det); self.b = Body(self.rig, spec, row['tall'], **row.get('body', {})); self.fit = Fit(self.b, clip=row.get('clip', 'Idle'), phase=row.get('phase', .25)); fit = self.fit; self.k = fit.k; self.M = self.rig.skin(fit.w.b); self.ix = self.rig.idx; self.h = Head(self.b)
        bodykey = repr((kind, {**spec, 'detail': sorted((k, v) for k, v in det.items() if not re_face(k))}, row['tall'], row.get('body'))); draped(fit, bodykey, row['wear']); print(kind, 'draped', int(time.time() - t0), 's', flush=True); self.ps = []; self.hair = []

    # weights
    def on(self, joint): W = np.zeros(len(self.ix)); W[self.ix[joint]] = 1; return W
    def near(self, names, n=6, arms=True):
        P = np.concatenate([self.fit.worn[q]['v'] for q in names]); W = np.concatenate([self.W[q] for q in names])
        if not arms: a = [self.ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']; k = W[:, a].sum(1) < .25; P, W = P[k], W[k].copy(); W[:, a] = 0; W /= W.sum(1, keepdims=True)
        t = cKDTree(P)
        def f(p): d, i = t.query(p, k=n); w = 1 / np.maximum(d, .003); w /= w.sum(1, keepdims=True); return np.einsum('vk,vkj->vj', w, W[i])
        return f

    def idle(self, p):
        """a piece made in the bind pose brought to the pose of the fitting"""
        A = np.einsum('vj,jab->vab', p.W, self.M); p.P = np.einsum('vab,vb->va', A[:, :3, :3], p.P) + A[:, :3, 3]; p.N = unit(np.einsum('vab,vb->va', A[:, :3, :3], p.N)); return p

    def clothes(self):
        settle(self)
        row, fit = self.row, self.fit; self.W = {}; worn = fit.worn; self.sheets = {}; names = [n for n, *_ in row['wear']]; hip = self.rig.rest[self.ix['thighL']][1]
        for n in names:
            d = worn[n]; cut = d['cut']
            if n == 'chima': W = np.zeros((len(d['v']), len(self.ix))); W[:, self.ix['chest' if 'chest' in self.ix else 'core']] = 1; w0 = cut['band'] - .06; W = blend_hips(self, d['v'], cut['band']); W = hang(fit, d['v'], W, hip + .10, knee=row.get('knee', .8), share=row.get('sway', .55), wide=.12, hems=row.get('hems', True)); W = smooth_rows(W, d['T'], 6)
            elif n == 'baji': W = cloth_weights(fit, d, 14, only=self.b.W[:BODY_N][:, [self.ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1) < .1)
            else:
                W = cloth_weights(fit, d, 16); low = cut['hem'] < hip + .05
                if low: W = hang(fit, d['v'], W, min(hip + .10, row.get('beltline', 9) - .02), knee=.8 if cut['hem'] < .45 else 0, share=row.get('coatsway', .55), wide=.12, hems=cut['hem'] < .62 and row.get('hems', True)); W = smooth_rows(W, d['T'], 6)
            if n != 'chima' and cut.get('flare'): W = swing(self, d, W)
            if n not in ('chima', 'baji') and cut['hem'] < hip + .10: W = clear(self, n, W / W.sum(1, keepdims=True), names[:names.index(n)])
            self.W[n] = W / W.sum(1, keepdims=True); self.sheets[n] = Sheet(d, self.W[n])
        self.names = names

    def solid(self, names, arms=True):
        out = []; a = [self.ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']
        for n in names:
            d = self.fit.worn[n]; T = d['T']
            if not arms: T = T[self.W[n][:, a].sum(1)[T].max(1) < .45]
            if not arms and d['cut'].get('reach'): T = T[np.abs(d['P'][:, 0])[T].max(1) < d['cut']['half'] + .02]     # a sleeve that lies against the body is not the body
            out.append(Box(P=d['v'], tri=T))
        return out
    def flesh(self): return Box(P=self.b.at(self.M), tri=self.b.tri)


def swing(self, d, W):
    """the deep end of a wide sleeve hangs from the forearm: the lower it lies, the more it goes with the bone made for it"""
    W = W.copy()
    for s in 'LR':
        if 'bag' + s not in self.ix: continue
        f, b = self.ix['fore' + s], self.ix['bag' + s]; a, e = ((self.M[self.ix[q + s]] @ np.r_[self.rig.rest[self.ix[q + s]], 1])[:3] for q in ('fore', 'hand')); ax = e - a; t = np.clip((d['v'] - a) @ ax / (ax @ ax), 0, 1); low = (a + t[:, None] * ax)[:, 1] - d['v'][:, 1]; k = smooth(low, .07, .20) * .85; W[:, b] += W[:, f] * k; W[:, f] *= 1 - k
    return W


def strides(self):
    rig = self.rig; c = [q for q in ('Walk', 'Run') if q in rig.clips]; return [rig.skin(rig.local(q, f)) for q in c for f in np.arange(8) / 8]


def clear(self, name, W, under):
    """a leg that comes through the coat in the stride takes the coat with it: there the cloth goes with the trousers beneath"""
    d = self.fit.worn[name]; legs = [n for n in under if n != 'chima']; return loosen(self, name, d['v'], d['T'], W, legs, d['v'][:, 1] < self.row.get('beltline', 9)) if legs else W


def loosen(self, name, v, tri, W, legs, low):
    if not low.any(): return W
    U = np.concatenate([self.fit.worn[n]['v'] for n in legs]); T = np.concatenate([self.fit.worn[n]['T'] + o for n, o in zip(legs, np.cumsum([0] + [len(self.fit.worn[n]['v']) for n in legs[:-1]]))]); WU = np.concatenate([self.W[n] for n in legs]); inv = np.linalg.inv(self.M)
    body = np.nonzero(WU[:, [self.ix[q + e] for q in ('arm', 'fore', 'hand') for e in 'LR']].sum(1) < .2)[0]; _, i = cKDTree(U[body]).query(v, k=8); G = smooth_rows(WU[body[i]].mean(1), tri, 10 if len(v) > 2000 else 2); G /= G.sum(1, keepdims=True); b = np.zeros(len(v)); gap0, _ = closest(v, U, vertex_normals(U, T)); need = np.clip(gap0 - .002, .001, .006 if len(v) > 2000 else .012)
    if not hasattr(self, 'stride'): self.stride = strides(self)
    go = lambda p, w, A: np.einsum('vab,vb->va', np.einsum('vj,jab->vab', w, A)[:, :3, :3], p) + np.einsum('vj,jab->vab', w, A)[:, :3, 3]; under_ = [(A, go(U, WU, A)) for A in (S @ inv for S in self.stride)]; under_ = [(A, q, vertex_normals(q, T), cKDTree(q)) for A, q in under_]; bad = []
    for _ in range(8):
        w = W * (1 - b[:, None]) + G * b[:, None]; hit = np.zeros(len(v), bool)
        for A, q, N, t in under_: hit |= low & (closest(go(v, w, A), q, N, t)[0] < need)
        bad.append(int(hit.sum()))
        if bad[-1] < 8: break
        b = np.minimum(1, b + .3 * smooth_rows(np.minimum(1, hit * 1.)[:, None], tri, 5)[:, 0] + .15 * hit); b = np.maximum(b, smooth_rows(b[:, None], tri, 4)[:, 0])
    print(name, 'through the cloth in the stride', bad, flush=True); return W * (1 - b[:, None]) + G * b[:, None]


def settle(self):
    """round the neck the lowered sleeves push the cloth up into two wings; it lies down on the shoulders, each layer over the one below"""
    F = self.b.at(self.M)[:BODY_N]; t = self.b.tri[(self.b.tri < BODY_N).all(1)]; N = vertex_normals(F, t); tr = cKDTree(F); k = self.k; j = 0
    for n in self.fit.worn:
        d = self.fit.worn[n]
        if n in ('chima', 'baji', 'hoop'): continue
        nx, ny = d['cut']['neck']; e = np.nonzero(d['lab'] == 'n')[0]; far, _ = cKDTree(d['v'][e]).query(d['v']); gap, nn = closest(d['v'], F, N, tr); lim = np.maximum((.011 + .0075 * j + .13 * far) * k, .017 + .006 * j); on = (far < .16 * k) & (d['v'][:, 1] > self.fit.ny - .16 * k) & (gap > lim * .6)
        to = lim * .6 + lim * .55 * (1 - np.exp(-(gap - lim * .6) / (lim * .55))); q = (gap - to) * on * (1 - smooth(far, .10 * k, .16 * k)); q = smooth_rows(q[:, None], d['T'], 3)[:, 0]; d['v'] = d['v'] - nn * q[:, None]; j += 1
    if self.row.get('tuck'):                          # a small one in thick cloth: it lies close, and behind the hands folded over it
        W = self.b.W[:BODY_N]; arm = W[:, [self.ix[q + s] for q in ('arm', 'fore', 'hand') for s in 'LR']].sum(1); tt = t[arm[t].max(1) < .3]; u = np.unique(tt); B = F[u]; NB = vertex_normals(F, tt)[u]; H = F[W[:, [self.ix['handL'], self.ix['handR']]].sum(1) > .5]
        for n, a, b in (('baji', .010, .004), ('jeogori', .019, .008)):
            d = self.fit.worn[n]; trunk = (np.abs(d['P'][:, 0]) < d['cut'].get('half', 9) - .004) & (d['v'][:, 1] > self.row['tuck']); gap, nn = closest(d['v'], B, NB); h, _ = cKDTree(H[:, :2]).query(d['v'][:, :2]); lim = a + (b - a) * (1 - smooth(h, .015, .05)) * (d['v'][:, 2] > 0); q = np.maximum(gap - lim, 0) * trunk * smooth(d['v'][:, 1], self.row['tuck'], self.row['tuck'] + .05); d['v'] = d['v'] - nn * smooth_rows(q[:, None], d['T'], 3)
    if 'baeja' in self.fit.worn and 'jeogori' in self.fit.worn:            # and nothing of the shirt shows through the vest
        u, d = self.fit.worn['jeogori'], self.fit.worn['baeja']
        for _ in range(3): g, nn = closest(d['v'], u['v'], vertex_normals(u['v'], u['T'])); q = np.where((g > -.02) & (g < .004), .004 - g, 0); q = np.maximum(q, smooth_rows(q[:, None], d['T'], 2)[:, 0] * (q > 0)); d['v'] = d['v'] + nn * q[:, None]


def blend_hips(self, P, band):
    ix = self.ix; ch = 'chest' if 'chest' in ix else 'core'; W = np.zeros((len(P), len(ix))); y = P[:, 1]; a, b = self.rig.rest[ix['core']][1], band; t = smooth(y, a - .10, a + .02)
    if ch == 'core': W[:, ix['core']] = t; W[:, ix['hips']] = 1 - t
    else: c = self.rig.rest[ix['chest']][1]; u = smooth(y, c - .06, c + .06); W[:, ix['chest']] = u; W[:, ix['core']] = t * (1 - u); W[:, ix['hips']] = (1 - t) * (1 - u)
    return W


def re_face(k): return not k.startswith('breast')


# ---------------------------------------------------------------- sewing
def sleeve_end(self, name, s, back=.0):
    """centre, direction outwards and radius of the end of a sleeve as draped"""
    d = self.fit.worn[name]; c = d['cut']; sg = 1 if s == 'L' else -1; x = d['P'][:, 0] * sg; e = d['v'][(x > c['reach'] - back - .014) & (x <= c['reach'] - back + .001)]; i = d['v'][(x > c['reach'] - back - .070) & (x < c['reach'] - back - .050)]; return e.mean(0), unit(e.mean(0) - i.mean(0)), np.linalg.norm(e - e.mean(0), axis=1).max()


def cuff(self, name, dye, wide=.045, roll=False, part='white', t=.0022):
    out = []; d_ = self.fit.worn[name]; reach = d_['cut']['reach']
    for s in 'LR':
        on = d_['P'][:, 0] * (1 if s == 'L' else -1) > reach - wide - .10; t_ = cKDTree(d_['v'][on]); Wo = self.W[name][on]; rays = rays_of([Box(P=d_['v'], tri=d_['T'][on[d_['T']].all(1)])])     # this sleeve only, not the coat it hangs against
        def near(p, t_=t_, Wo=Wo): d, i = t_.query(p, k=6); w = 1 / np.maximum(d, .003); w /= w.sum(1, keepdims=True); return np.einsum('vk,vkj->vj', w, Wo[i])
        c, d, r = sleeve_end(self, name, s); c0, d0, _ = sleeve_end(self, name, s, wide); ax = unit(c - c0)
        if roll:                                       # turned up twice
            z_ = min(1, self.k * 1.15)
            G, _ = hug(rays, c - ax * .012, ax, [0, 0, 1], [(a_ * z_, b_ * z_) for a_, b_ in [(-.052, .000), (-.050, .008), (-.036, .0115), (-.022, .010), (-.019, .0065), (-.012, .0115), (.003, .012), (.012, .008), (.013, .000), (.004, -.007)]], n=26, reach=.12, gap=.001, soft=1.4, wob=.10, conv=.55, seed=3)
        else: G, _ = hug(rays, c, ax, [0, 0, 1], [(-wide - .001, -.0005), (-wide, t), (-wide * .5, t * 1.2), (-.004, t * 1.2), (.003, t), (.003, -.004), (-.012, -.005)], n=26, reach=.12, gap=.0012, soft=1.0, conv=.10)
        out.append(tube_piece('cuff' + s, G, near, dye, part, us=None))
    return out


def sash(self, over, y, dye, height=.062, W=None, tails=((-.05, .22), (-.02, .17)), knot_x=-.045, wraps=2, t=.006, part='sash', tilt=.0, wear_=True, stuff='cloth', knot=True, tail=.034):
    rays = rays_of(self.solid(over, False)); near = W or self.near(over[-1:], arms=False); c = np.array([0, y, 0.]); V = np.concatenate([p.P for p in self.solid(over, False)]); q = V[np.abs(V[:, 1] - y) < .03]; q = q[np.abs(q[:, 0]) < .19 * min(1, self.k * 1.1)]; c[2] = (q[:, 2].max() + q[:, 2].min()) / 2; out = []; h = height / wraps
    for i in range(wraps):
        o = (i - (wraps - 1) / 2) * h * .92; G, _ = hug(rays, c + [0, o, 0], [0, 1, 0], [0, 0, 1], [(-h * .55, -.001), (-h * .48, t * .8), (-h * .15, t * 1.25), (h * .15, t * 1.1), (h * .48, t * .8), (h * .55, -.001)], n=44, reach=.35, soft=1.8, wob=.10, tilt=tilt + (.010 if i % 2 else -.008), seed=i); out.append(tube_piece('sash', G, near, dye, part, stuff))
    r2 = rays_of(self.solid(over, False) + out)
    if knot:
        tt, _ = r2.cast(np.array([[knot_x, y, .6]]), np.array([[0, 0, -1.]]), 0, 1); z = .6 - tt[0]; out.append(lump('knot', [knot_x, y, z + .004], (.024, .021, .014), dye, near(np.array([[knot_x, y, z]]))[0], part, stuff, turn=.3)); Wt = lambda P: near(np.c_[P[:, 0], np.maximum(P[:, 1], y - .30), P[:, 2]]) 
        r3 = rays_of(self.solid(over, False) + out[:wraps])
        for i, (dx, L) in enumerate(tails): xy = np.array([[knot_x, y - .006], [knot_x + dx * .35, y - L * .3], [knot_x + dx * .75 + .006, y - L * .65], [knot_x + dx, y - L]]); out.append(laid(r3, xy, [tail * .5, tail * .85, tail, tail * 1.08], dye, Wt, 'tail', part, gap=.004 + .004 * i, t=.003, cols=4, twist=[.0, .25 * (-1) ** i, .1, -.15 * (-1) ** i], stuff=stuff))
    return out


def goreum(self, over, at, dye, long=(.30, .25), loop=.075, wide=.030, W=None, part='trim'):
    """고름: a flat knot, one loop towards the left arm, two tails"""
    rays = rays_of(self.solid(over, False)); near = W or self.near(over[-1:], arms=False); x, y = at; tt, _ = rays.cast(np.array([[x, y, .6]]), np.array([[0, 0, -1.]]), 0, 1); z = .6 - tt[0]; w0 = near(np.array([[x, y, z]]))[0]; k = self.k; out = []; Wt = lambda P: near(np.c_[P[:, 0], np.maximum(P[:, 1], y - .20 * k), P[:, 2]])
    for i, (L, dx) in enumerate(zip(long, (.020, -.016))): q = [[x + .002 * i, y - .004], [x + dx * .5, y - L * .25], [x + dx * 1.1, y - L * .62], [x + dx * 1.3 + .008 * (-1) ** i, y - L]]; out.append(laid(rays, q, [wide * .55, wide * .92, wide, wide * 1.04], dye, Wt, 'goreum', part, gap=.0065 + .0035 * i, t=.0022, cols=4, twist=[0, .30 * (-1) ** i, -.12, .22 * (-1) ** i], smooth_=3.))
    if loop: q = [[x + .004, y + .002], [x + loop * .45, y + .012], [x + loop, y - .004], [x + loop * 1.05, y - .016], [x + loop * .55, y - .012], [x + .004, y - .003]]; out.append(laid(rays, q[:3], [wide * .6, wide * 1.15, wide * .80], dye, near, 'loop', part, gap=.010, t=.004, cols=4, smooth_=3.)); out.append(laid(rays, [q[2], q[4], q[5]], [wide * .80, wide * 1.0, wide * .6], dye, near, 'loop', part, gap=.0055, t=.002, cols=3, smooth_=3.))
    out.append(laid(rays, [[x + .055 * -1.2, y + .012], [x - .02, y + .006], [x + .002, y]], [wide * .9, wide, wide * .75], dye, near, 'strap', part, gap=.004, t=.002)); out.append(lump('knot', [x, y, z + .0105], (.015, .0135, .0085), dye, w0, part, turn=-.35, seed=2)); return out


def daenim(self, dye, y=None, name='baji'):
    out = []; d = self.fit.worn[name]; near = self.near([name]); 
    for s, sg in (('L', 1), ('R', -1)):
        ay = (y or d['cut']['ankle'] + .012); v = d['v'][(d['v'][:, 0] * sg > .0) & (np.abs(d['P'][:, 1] - ay) < .012)]; c = v.mean(0); G, _ = hug(rays_of(self.solid([name])), c, [0, 1, 0], [0, 0, 1], [(-.012, -.002), (-.010, .003), (0, .0042), (.010, .003), (.012, -.002)], n=22, reach=.14, soft=1.2, wob=.12, tilt=.004, conv=.7, seed=int(sg) + 2); W = near(c[None])[0]; out.append(tube_piece('daenim' + s, G, W, dye, 'white')); p = G[2][int(22 * .18) if sg > 0 else int(22 * .82)]; o = unit((p - c) * [1, 0, 1]); out.append(lump('tie' + s, p + o * .004, (.011, .010, .008), dye, W, 'white', turn=.4))
        for e in (-1, 1): q = np.array([p + o * .006, p + o * .013 + [0, -.018, e * .010], p + o * .008 + [0, -.042, e * .017]]); out.append(rope('tail' + s, q, [.007, .008, .008], dye, W, 'white', 'cloth', n=5, flat=.25, step=.014, up=o))
    return out


def legwraps(self, dye, top=.40, name='baji'):
    """행전: the trouser leg bound flat below the knee"""
    out = []; near = self.near([name]); d = self.fit.worn[name]; b = self.flesh()
    for s, sg in (('L', 1), ('R', -1)):
        A = (self.M[self.ix['shin' + s]] @ np.r_[self.rig.rest[self.ix['shin' + s]], 1])[:3]; B = (self.M[self.ix['boot' + s]] @ np.r_[self.rig.rest[self.ix['boot' + s]], 1])[:3]; ax = unit(A - B); r = rays_of([b]); prof = [(x, t) for x, t in ((-.020, .008), (-.016, .012), (.03, .012), (.09, .013), (.15, .014), (.20, .015), (.222, .017), (.236, .013))]; G, _ = hug(r, B + ax * .02, ax, [0, 0, 1], prof, n=20, reach=.12, soft=1.6, conv=.8, wob=.05); W = np.zeros(len(self.ix)); W[self.ix['shin' + s]] = 1; out.append(tube_piece('wrap' + s, G, W, dye, 'white', 'hemp'))
    return out


def headband(self, dye, y=.036, wide=.040, tilt=-.010, tail=True, W=None, thick=.004, stuff='cloth', knot='back', part='band', lift=.0):
    """수건 or 머리띠 round brow and hair (bind pose)"""
    h = self.h; k = h.k; src = [Box(P=self.b.v[:BODY_N], tri=self.b.tri[(h.on[self.b.tri] > .5).all(1) & ~h.ear[self.b.tri].any(1)])] + [Box(P=q.P, tri=q.tri) for q in self.hair if q.name in ('cap', 'scarf')]; r = rays_of(src); c = np.array([0, h.eye[1] + y * k + lift, h.c[2]]); w = wide * k / 2; G, _ = hug(r, c, [0, 1, 0], [0, 0, 1], [(-w, -.003), (-w * .96, thick * .7), (-w * .4, thick * 1.2), (w * .1, thick * .85), (w * .5, thick * 1.2), (w * .96, thick * .6), (w, -.004)], n=36, reach=.20, soft=1.2, wob=.10, tilt=tilt, conv=.25, seed=4); H = self.on('head'); out = [tube_piece('band', G, H, dye, part, stuff)]
    if tail:
        p = G[3][18]; out.append(lump('bandknot', p + [0, 0, -.004], (.018, .015, .012), dye, H, part, stuff))
        for e, L in ((-1, .10), (1, .13)): q = np.array([p + [0, 0, -.010], p + [e * .016, -.020, -.024], p + [e * .030, -.050 * k, -.026], p + [e * .036, -L * k, -.016]]); out.append(rope('bandtail', q, [.010, .017, .019, .018], dye, H, part, stuff, n=6, flat=.16, step=.018, up=(0, 0, 1)))
    return out


# ---------------------------------------------------------------- head
def hairdo(self):
    row, h, P = self.row, self.h, self.paint; grey = row.get('grey', P.get('grey', 0)); style = row.get('hair', 'bun' if self.sex == 'female' else 'topknot'); self.hairdye = np.array(row.get('hairdye', [.050, .043, .038])) * (1 - grey) + np.array([.30, .275, .25]) * grey; H = self.on('head'); out = []
    if P.get('bald') or style == 'none': return out
    def add(name, d): N = vertex_normals(d['P'], d['tri']); out.append(piece(name, d['P'], outward(d['P'], d['tri'], h.c) if name == 'cap' else d['tri'], d['uv'], np.tile(H, (len(d['P']), 1)), self.hairdye, 'hair', 'hair'))
    if style in ('bun', 'braid', 'kerchief'): c = cap(h, (0, -.12, -1), (0, 1, 0), centre=.012, part=.004, line=-.004, n=36, thick=(.0025, .0095), sex='female' if self.sex == 'female' or row.get('child') is not None else 'male')
    else: c = cap(h, (0, 1, -.25), (0, 0, -1), line=.0035, n=36, sex=self.sex, thick=(.0016, .0065), puff=.0015)
    add('cap', c)
    if style == 'bun': add('knot', knot(h, c['pole'], c['axis'], size=row.get('bun', (.036, .029, .026))))
    elif style == 'topknot' and not row.get('hat'):
        t = topknot(h, c['pole']); add('knot', t); q, ax, r = t['tie']; G = np.stack([q + ax * a + (np.cos(b)[:, None] * [1., 0, 0] + np.sin(b)[:, None] * np.cross(ax, [1., 0, 0])) * r * f for a, f in ((-.006, 1.0), (-.004, 1.22), (.004, 1.22), (.006, 1.0)) for b in [np.arange(10) * 2 * np.pi / 10]]); out.append(tube_piece('tie', G, H, lin(row.get('tie', '3a2c26')), 'trim'))
    elif style == 'braid':
        p = c['pole']; L = row.get('braid', .26) * h.k; core = self.on('chest' if 'chest' in self.ix else 'core'); t = np.linspace(0, 1, 26); line = p + np.stack([0 * t + .006 * np.sin(t * 5), -L * t - .004, -.004 - .030 * np.sin(np.pi * np.minimum(t * 1.4, 1)) * .7 - .012 * t], 1); r = .0165 * h.k * (1 - .45 * t) * (1 + .20 * np.abs(np.sin(t * np.pi * 9))); a = sweep(line, r, 10, flat=.8, up=(0, 0, 1), us=2, vs=t * .8); W = np.repeat(np.array([H * (1 - s) + core * s for s in smooth(t, .15, .7)]), 11, 0); out.append(piece('braid', a[0], a[2], a[1], W, self.hairdye, 'hair', 'hair')); e = line[-1]; out.append(rope('daenggi', [e + [0, .010, 0], e + [.004, -.03, -.004], e + [-.004, -.075, .002]], [.010, .016, .017], lin(row.get('tie', '7a3527')), W[-1], 'trim', 'cloth', n=6, flat=.2, step=.02))
    if row.get('locks'): out += [piece('lock', *q, self.hairdye, 'hair', 'hair') for q in locks(self, **row['locks'])]
    if style == 'kerchief':                            # 머릿수건: the cloth follows the hair, knotted behind
        G = c['grid'].copy(); C = G.mean((0, 1)); o = unit(G - C); e = np.linspace(0, 1, len(G))[:, None]; f = c['phi'][None]; G += o * ((.0045 + .0035 * np.sin(np.pi * e) + .0022 * np.sin(13 * f + 3 * e) * np.sin(np.pi * np.clip(e * 1.2, 0, 1)) + .0014 * np.sin(23 * f + 1)) * h.k)[..., None]; out[0] = tube_piece('scarf', G, H, lin(row['kerchief']), 'band'); out.append(lump('scarf', c['pole'] + c['axis'] * .002, (.026 * h.k, .022 * h.k, .020 * h.k), lin(row['kerchief']) * .9, H, 'band', 'cloth', turn=.3))
    if P.get('mesh'): add('beard', beard(h, P['mesh']))
    if self.sex == 'female' or row.get('wisps'):       # 잔머리 at the temples
        rng = np.random.default_rng(len(self.kind)); y, z = h.eye[1], h.c[2]; tr, hit = None, None; sk = h.skull
        for s in (1, -1):
            for j in range(2): az = np.deg2rad(66 + 9 * j); D = np.array([np.sin(az) * s, 0, np.cos(az)]); q = []; 
            for j, (az, y1, L) in enumerate(((58, .022, .060), (69, .006, .085))):
                q = []
                for u in np.linspace(0, 1, 6): A = np.deg2rad(az - 6 * np.sin(u * 2.6)); D = np.array([np.sin(A) * s, 0, np.cos(A)]); o = np.array([0, y + (y1 - u * L) * h.k, z]); tt, hh = sk.cast((o + D * .2)[None], -D[None], 0, .2); rr = .2 - tt[0] if hh[0] >= 0 else np.nan; q.append(o + D * (rr + .0022 + .006 * u))
                q = np.array(q); ok = ~np.isnan(q[:, 0]); q = q[ok]
                if len(q) > 3: a = sweep(resample(q, 1, 7), np.interp(np.linspace(0, 1, 7), [0, .5, 1], [.0042, .0032, .0006]), 4, flat=.4, up=D, us=.3); out.append(piece('wisp', a[0], a[2], a[1] * [1, 1] + [0, .2], np.tile(H, (len(a[0]), 1)), self.hairdye, 'hair', 'hair'))
    return out


def locks(self, at, long=.45, r=.013, high=.035, seed=4, sway=.02):
    """hair let down: each lock leaves the head at its own bearing (0 ahead, 180 behind), lies over the shoulders and hangs, in the pose of the fitting"""
    h, k = self.h, self.h.k; rng = np.random.default_rng(seed); rays = rays_of(self.solid(self.names, False) + [self.flesh()]); H, C = self.on('head'), self.on('chest' if 'chest' in self.ix else 'core'); M = self.M[self.ix['head']]; c = (M @ np.array([0, h.eye[1] + high * k, h.c[2], 1]))[:3]; neck = (M @ np.r_[self.rig.rest[self.ix['head']], 1])[1]; out = []
    for az in at:
        a = np.deg2rad(az + rng.uniform(-3, 3)); D = np.array([np.sin(a), 0, np.cos(a)]); n = 15; L = long * k * rng.uniform(.72, 1.08) + high * k; y = c[1] - np.linspace(0, 1, n) * L; o = np.c_[np.full(n, c[0]), y, np.full(n, c[2])]; t, hit = rays.cast(o + D * .6, np.tile(-D, (n, 1)), 0, .6); q = np.where(hit >= 0, .6 - t, 0) + .012 * k; q[0] -= .008 * k
        for i in range(1, n): q[i] = max(q[i], q[i - 1] - .25 * (y[i - 1] - y[i]))
        q = np.maximum(q, gauss(q[:, None], .8)[:, 0]); e = np.linspace(0, 1, n); side = np.array([D[2], 0, -D[0]]); line = o + D * q[:, None] + side * (np.sin(e * rng.uniform(3, 6) + rng.uniform(0, 6)) * sway * k * e)[:, None]
        b = sweep(line, r * k * np.clip(.55 + 2.2 * e, 0, 1) * np.clip((1 - e) * 2.6, .06, 1) * rng.uniform(.8, 1.15), 5, flat=.42, up=D, us=1., vs=e * L * 3); w = smooth(neck - y, -.02 * k, .14 * k); W = np.repeat(H[None] * (1 - w[:, None]) + C[None] * w[:, None], len(b[0]) // n, 0); out.append((b[0], b[2], b[1], W))
    return out


def skin_parts(self, sheet_rays, arm_rays=None):
    """visible skin on its own sheet.  An arm is covered by its sleeve only: the coat it hangs beside moves away from it"""
    row, b, h = self.row, self.b, self.h; bald = self.paint.get('bald', False); s = Skin(h, bald); keep = (s.kind != 'none')
    if not row.get('forearm', True): keep &= s.kind != 'fore'
    P = b.at(self.M); N = vertex_normals(P[:BODY_N], b.tri[(b.tri < BODY_N).all(1)]); 
    hid = np.where(np.isin(s.kind, ('fore', 'hand')), hidden(P, N, s.h.vi[h.tri], arm_rays, dist=.05, margin=1) if arm_rays else False, hidden(P, N, s.h.vi[h.tri], sheet_rays, dist=.05, margin=1)) & (s.kind != 'mouth'); keep &= ~hid; vi, uv, tri, K = s.lay(keep); p = {k: v for k, v in self.paint.items() if k != 'mesh'}; p.update(grey=row.get('grey', p.get('grey', 0))); p.update(row.get('paint', {})); im = paint(s, vi, uv, tri, K, self.sex, self.age, hair=(.012, .010, .009), child=row.get('child') is not None, **p); return s, vi, uv, tri, K, im, P, N


def build(kind, row, out=None, look=None):
    self = Person(kind, row); fit = self.fit; self.clothes(); self.hair = hairdo(self); from cast import sew
    scarf = [p for p in self.hair if p.name == 'scarf']; ps = sew(self, row) + [self.idle(p) for p in scarf]; self.hair = [p for p in self.hair if p.name != 'scarf']; names = self.names
    # the cloth itself
    cols = row['cloth']; order = names
    for i, n in enumerate(order):
        cover = [q for m in order[i + 1:] for q in self.solid([m])] + [p for p in ps if p.name in ('sash', 'gitL', 'gitR', 'apron', 'kasa', 'shawl')]; d = fit.worn[n]; col, part, stuff, tris, marks = cols[n]; p = cloth_piece(n, d, self.W[n], lin(col), part, rays_of(cover) if cover else None, tris, stuff, dist=.14 if any(getattr(q, 'name', '') in ('apron', 'kasa') for q in cover) and n in ('chima', 'jeogori') else .045, margin=1 if any(getattr(q, 'name', '') in ('apron', 'shawl') for q in cover) else 3); p.marks = marks; ps.append(p)
    solid = [p for p in ps]; rays = rays_of([Box(P=p.P, tri=p.tri) for p in solid if p.name not in ('satgat', 'satgatin')])
    arm = [self.ix[q + e] for q in ('arm', 'fore', 'hand') for e in 'LR']; sleeves = [Box(P=p.P, tri=p.tri[p.W[:, arm].sum(1)[p.tri].min(1) > .3]) for p in solid if np.ndim(p.W) == 2]; sleeves = [q for q in sleeves if len(q.tri)]
    s, vi, uv, tri, K, im, BP, BN = skin_parts(self, rays, rays_of(sleeves) if sleeves else None); body = Box(P=BP[vi], N=BN[vi], tri=tri)
    for p in ps:
        if not hasattr(p, 'lo'): compact(p); p.lo = fewer(p.P, p.tri, 8, p.N, [.0025] * 3, err=row.get('fine', .0011))
    hairp = [p if p.name == 'lock' else self.idle(p) for p in self.hair]; open_ = shade(ps, [body] + hairp); size = row.get('sheet', 1024); pack(ps, size); col, nor = bake(ps, size, dirt=row.get('dirt', .55))
    m = Model(fit, slope(self.k, **row.get('slope', {}))); g = m.g; ci = g.image(col, 80); ni = g.image(nor.resize((size * 3 // 4,) * 2, Image.LANCZOS) if size > 512 else nor, 78); cloth = g.material('RB_cloth', color=ci, normal=ni, rough=row.get('rough', .93), double=True)
    def lay(group, mat, tiers=True):
        P, N, U, T, W, C, Q = [], [], [], [], [], [], []; o = 0
        for p in group: t = getattr(p, 'lo', p.tri); P.append(p.P); N.append(p.N); U.append(p.at); T.append(t + o); W.append(p.W); C.append(np.broadcast_to(p.dye, (len(p.P), 3))); Q.append(np.full(len(p.P), p.part)); o += len(p.P)
        P, N, U, T, W, C, Q = map(np.concatenate, (P, N, U, T, W, C, Q)); P, N = m.bind(P, N, W); return m.add(mat, P, N, U, T, limit4(W), C, Q)
    lay(ps, cloth); import collections; q = collections.Counter(); [q.update({p.name.rstrip('LR'): len(getattr(p, 'lo', p.tri))}) for p in ps + hairp]; print(dict(q))
    # skin: hands and neck plain, the face with its moves
    si = g.image(im, 88); skin_, face_ = g.material('RB_skin', color=si, rough=.62), g.material('RB_face', color=si, rough=.60); aos = open_.ao(body.P + body.N * .0015, body.N, 64, .002, .12); shade_ = np.clip(.42 + .66 * aos, 0, 1); C = np.repeat(shade_[:, None], 3, 1) * np.stack([np.ones(len(aos)), .97 + .03 * aos, .95 + .05 * aos], 1); W = limit4(self.b.W[vi]); P, N = m.bind(body.P, body.N, W); face = K == 'face'; ft = face[tri].all(1) | (K[tri] == 'mouth').any(1); D = {k: v[vi] for k, v in self.h.moves().items()}
    lips = np.abs(P[:, 1] - self.h.eye[1] - self.h.mouth[1] * self.h.k) < .014; lids = np.abs(P[:, 1] - self.h.eye[1]) < .016; att = np.c_[N * .012, D['blink'] * 3, D['jaw'] * 1.2, uv * .4]
    lo = fewer(P, tri[ft], row.get('facetris', 3200), att, np.ones(att.shape[1]), err=.004); hands = fewer(P, tri[~ft], row.get('handtris', 1100), np.c_[N * .008, uv * .2], np.ones(5), err=.004)
    m.add(skin_, P, N, uv, hands, W, C, 0); mv = {k: D[k] for k in MOVES}; mv['blinkMid'] = mid_lid(self, P, D['blink']); m.add(face_, P, N, uv, lo, W, C, 0, moves=mv)
    ev, eu, et = eyes(self.h); eW = np.tile(self.on('head'), (len(ev), 1)); m.add(g.material('RB_eye', color=si, rough=.22), ev, vertex_normals(ev, et), eu, et, eW, np.full(3, .82), 0)
    if hairp:
        tone, al = strand_sheet((128, 256)); hs = g.image(Image.fromarray((np.dstack([tone, tone, tone, al]) * 255).astype(np.uint8)), 82); hm = g.material('RB_hair', color=hs, rough=.74, cutoff=.36, double=True); ties = [p for p in hairp if p.stuff != 'hair']; hr = [p for p in hairp if p.stuff == 'hair']
        for p in hr:
            p.at = p.uv; p.dye = p.dye * np.clip(.35 + .72 * p.ao, 0, 1)[:, None]
            if p.name == 'cap': p.dye = p.dye * np.interp(p.uv[:, 1], [0, .06, .16], [.35, .60, 1])[:, None]   # dark at the root, where the skin begins
        if hr: lay(hr, hm)
        if ties: ps_ = ties; [setattr(p, 'at', np.zeros((len(p.P), 2)) + PLAIN) for p in ps_]; lay(ps_, cloth)
    path = out or os.path.join(WORK, f'{kind}.glb'); r = m.save(path, kind); im.save(os.path.join(WORK, f'{kind}-skin.png')); col.save(os.path.join(WORK, f'{kind}-cloth.png')); print(kind, r, flush=True); return self, r


PLAIN = np.array([.5, .96])                           # left empty on every sheet: plain cloth, also for what topview/src/rebirth/act1/folk.mjs adds


def mid_lid(self, P, D):
    """half way down the lid follows the ball instead of cutting through it"""
    out = np.zeros_like(D); h = self.h; n = np.linalg.norm(D, axis=1); k = n > .0008; e = np.stack([h.eye * [np.sign(x) if x else 1, 1, 1] for x in P[k][:, 0]]); q = P[k] + D[k] * .5 - e; r0 = np.linalg.norm(P[k] - e, axis=1); r1 = np.linalg.norm(P[k] + D[k] - e, axis=1); r = (r0 + r1) / 2; L = np.linalg.norm(q, axis=1); out[k] = q / L[:, None] * np.clip(r - L, 0, .003)[:, None]; return out
