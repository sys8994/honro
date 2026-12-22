"""Seolo: runs every step (or reuses finished ones) and assembles the GLB on the original node table.
  build.py            assemble from the work folder        build.py all        regenerate everything first (sims take several minutes)"""
import sys, subprocess, copy
STEPS = ['orig', 'base', 'body', 'eyes', 'skin', 'hairtex', 'hair', 'sleeves', 'trousers', 'skirt', 'robe', 'geartex', 'gear', 'trimtex', 'trims', 'cloth']
if __name__ == '__main__' and len(sys.argv) > 1:
    import os
    for s in (STEPS if sys.argv[1] == 'all' else sys.argv[1:]): print('==', s, flush=True); subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), s + '.py')], check=True)
from weights import *
Z = lambda n: np.load(f'{WORK}/{n}.npz')


def strap_ends(w, d):
    """the strap ends follow the quiver (spine_03); every buckle is rigid: one mean weight set"""
    for g in (np.unique(d['grp'][d['grp'] >= 0]) if 'grp' in d else ()): m = d['grp'] == g; w[m] = w[m].mean(0)
    e = d['end'][:, None]; return w * (1 - e) + single(len(w), 'spine_03') * e


def parts():
    """[(object, material, dict v n uv f + W dense weights, ao flags)]"""
    bd = Z('body'); arm_ = bd['v1'], np.zeros((len(bd['v1']), NJ)); arm_[1][:, [JI[n] for n in bd['names'].tolist()]] = bd['W']
    P = []; sk = Z('skin'); W = np.zeros((len(sk['v']), NJ)); W[:, [JI[n] for n in sk['names'].tolist()]] = sk['W']; P.append(('body', 'skin', dict(v=sk['v'], n=sk['n'], uv=sk['uv'], f=sk['f'], W=W)))
    e = Z('eyes'); q = quads_to_tris(e['ef']); c = quads_to_tris(e['cf']); ed, cd = [], []
    for k in 'LR':
        for S, X, F, U in ((ed, e['e' + k], q, e['euv'] if k == 'L' else e['euv'] * [-1, 1] + [1, 0]), (cd, e['c' + k], c, None)):
            F = F if ((np.cross(X[F[:, 1]] - X[F[:, 0]], X[F[:, 2]] - X[F[:, 0]]) * (X[F].mean(1) - e['e' + k].mean(0))).sum() > 0) else F[:, ::-1]; S.append(dict(v=X, n=normals(X, F), f=F, uv=U if U is not None else np.zeros((len(X), 2)), W=single(len(X), 'head')))
    for k in 'LR':                                                           # flesh lining behind the ball closes the inner eye corners
        X = e['e' + k]; lo_, hi_ = X.min(0), X.max(0); r_ = (hi_[0] - lo_[0]) / 2; ce = np.array([(lo_[0] + hi_[0]) / 2, (lo_[1] + hi_[1]) / 2, hi_[2] - r_]); u, t_ = np.meshgrid(np.linspace(-1.20, 1.20, 15), np.linspace(-.72, .72, 5)); G = np.stack([ce[0] + r_ * 1.34 * np.sin(u), ce[1] + r_ * t_, ce[2] + r_ * .80 * np.cos(u) * np.sqrt(1 - .35 * t_ ** 2)], 2).reshape(-1, 3)
        f = quads_to_tris(np.array([(i * 15 + j, i * 15 + j + 1, (i + 1) * 15 + j + 1, (i + 1) * 15 + j) for i in range(4) for j in range(14)])); f = f if normals(G, f)[:, 2].sum() > 0 else f[:, ::-1]; x_ = (ce[0] - G[f][:, :, 0].mean(1)) * np.sign(ce[0])
        lid_ = np.r_[e['up' + k], e['lo' + k]]; xa = (lid_[:, 0] - ce[0]) * np.sign(ce[0]); j_ = np.argsort(xa)[-14:]; ln_ = np.polyfit(xa[j_], lid_[j_, 2], 1); xg = (G[:, 0] - ce[0]) * np.sign(ce[0]); G2 = G.copy(); G2[:, 2] = np.minimum(G[:, 2], np.polyval(ln_, xg) - .0016)      # at the outer corner it stays behind the lids
        for f_, u_, G in ((f[x_ > r_ * .62], .02, G), (f[x_ < -r_ * .74], .98, G2)): ed.append(dict(v=G, n=normals(G, f_), f=f_, uv=np.c_[np.full(len(G), u_), .003 + .052 * np.repeat(np.linspace(0, 1, 5), 15)], W=single(len(G), 'head')))
    for S in (ed, cd):                                                       # what lies well behind the lids is never seen
        for d in S: y_ = d['v'][d['f']][:, :, 1]; d['f'] = d['f'][(y_.min(1) < 1.6176) & (y_.max(1) > 1.6074)]
    tf = quads_to_tris(e['tf'])
    for k in 'LR': cd.append(dict(v=e['t' + k], n=normals(e['t' + k], tf), f=tf, uv=np.zeros((len(e['t' + k]), 2)), W=single(len(e['t' + k]), 'head')))      # moist line on the lower lid
    from parts import merge
    P += [('body', 'eye', merge(ed)), ('body', 'cornea', merge(cd))]
    h = Z('hair'); W = single(len(h['v']), 'head'); a = h['hair'][:, None]; nape = smoothstep(1.52, 1.44, h['v'][:, 1])[:, None] * .45; W = W * (1 - a) + single(len(W), 'follow_hair') * a; W = W * (1 - nape) + single(len(W), 'neck_01') * nape; P.append(('body', 'hair', dict(v=h['v'], n=h['n'], uv=h['uv'], f=h['f'], W=W, hair=h['hair'], tone=h['tone'], shell=int(h['shell'][0]))))
    # draped cloth
    c = Z('cloth'); W = np.zeros((len(c['v']), NJ)); names = c['names'].tolist(); pid = c['pid']
    for i, n in enumerate(names):
        m = pid == i; p, pat = c['v'][m], c['pat'][m]
        W[m] = w_robe(p, pat) if c['kind'][m][0] == 0 else w_trousers(p, 1 if n == 'legL' else -1) if c['kind'][m][0] == 1 else w_sleeve(p, pat, 1 if n == 'usL' else -1) if c['kind'][m][0] == 2 else w_skirt(p)
    fk = c['kind'][c['f'][:, 0]]; W2 = W.copy()
    for k, it in ((0, 10), (1, 8), (2, 5), (3, 2)): m = c['kind'] == k; idx = np.where(m)[0]; r = np.full(len(m), -1); r[idx] = np.arange(len(idx)); W2[m] = relax(W[m], c['v'][m], r[c['f'][fk == k]], it)
    # the under-sleeves follow the robe sleeve where it covers them and take over the forearm beyond its hem
    us, rb0 = np.where(c['kind'] == 2)[0], c['kind'] == 0; wr_ = w_near(c['v'][us], c['v'][rb0], W2[rb0]); g_ = smoothstep(.0, .070, Z('cloth_over')['over'][us])
    r = np.full(len(rb0), -1); r[us] = np.arange(len(us)); W2[us] = relax(wr_ * (1 - g_[:, None]) + W2[us] * g_[:, None], c['v'][us], r[c['f'][fk == 2]], 8)
    # skirt layers clear the trousers in the walking, running and drawing poses
    import settle
    c = {k: c[k] for k in c.files}; v1 = c['v'].copy(); ks, kt = np.where(c['kind'] == 3)[0], np.where(c['kind'] == 1)[0]; r = np.full(len(v1), -1); r[kt] = np.arange(len(kt))
    m_ = smoothstep(.485, .575, v1[kt, 1])[:, None]; W2[kt] = W2[kt] * (1 - m_) + w_skirt(v1[kt], 0, np.where(c['pid'][kt] == names.index('legL'), 1, -1), 0., .35) * m_                                   # the hidden part of the trousers moves with the skirt
    io = np.where((c['pid'] == names.index('olR')) & (v1[:, 2] > -.05))[0]; k_ = .0035 * smoothstep(.63, .70, v1[io, 1]) * smoothstep(1.02, .98, v1[io, 1]); v1[io] -= unit(v1[io] * [1, 0, 1] + 1e-9) * k_[:, None]          # the olive layer stays under the green one on the lap
    y_ = v1[kt, 1]; sl_ = (.24 + .08 * (v1[kt, 2] > .0) * smoothstep(.12, .06, abs(v1[kt, 0]))) * smoothstep(.575, .70, y_) * (1 - smoothstep(.90, .97, y_)); ax_ = np.c_[np.where(c['pid'][kt] == names.index('legL'), 1, -1) * np.interp(y_, [.50, .94], [.144, .101]), np.interp(y_, [.50, .94], [.012, -.015])]; v1[kt[:, None], [0, 2]] = ax_ + (v1[kt][:, [0, 2]] - ax_) * (1 - sl_)[:, None]       # slimmer where the skirt always covers them: nothing pokes through on the bench
    t_ = np.load(f'{WORK}/trims.npz')                                       # the gathered cuffs end inside the boot shafts, the blouse hangs over them
    for n_, k_ in (('legL', 'l'), ('legR', 'r')):
        i_ = kt[c['pid'][kt] == names.index(n_)]; bt = t_[f'boot_{k_}|v']; bt = bt[(bt[:, 1] > .318) & (bt[:, 1] < .336)]; ce = np.array([(bt[:, 0].max() + bt[:, 0].min()) / 2, (bt[:, 2].max() + bt[:, 2].min()) / 2]); d_ = bt[:, [0, 2]] - ce; ba = np.arctan2(d_[:, 1], d_[:, 0]); br = np.hypot(*d_.T); bins = np.linspace(-np.pi, np.pi, 25)
        rad_ = np.array([np.median(br[abs((ba - a + np.pi) % (2 * np.pi) - np.pi) < .3]) for a in bins]) - .008; q = v1[i_][:, [0, 2]] - ce; r_, a_ = np.hypot(*q.T), np.arctan2(q[:, 1], q[:, 0]); k = 1 - smoothstep(.346, .374, v1[i_, 1]); r2 = r_ * (1 - k) + np.minimum(r_, np.interp(a_, bins, rad_)) * k; v1[i_[:, None], [0, 2]] = ce + q * (r2 / r_)[:, None]
    v1[ks] = settle.push_out(v1[ks], W2[ks], (v1[kt], W2[kt], r[c['f'][fk == 1]]), .006, n=5, cap=.018, only=v1[ks][:, 1] < .97, log='skirt'); k_ = np.r_[ks, kt]; c['n'][k_] = settle.renormal(c['n'], c['v'], v1, c['f'])[k_]; c['v'] = v1; r = np.full(len(v1), -1); r[ks] = np.arange(len(ks)); SKIRT = (v1[ks], W2[ks], r[c['f'][fk == 3]])
    np.savez(f'{WORK}/posed.npz', v=c['v'], f=c['f'], W=W2, kind=c['kind'], pid=pid)                         # for posecheck.py
    P.append(('body', 'cloth', dict(v=c['v'], n=c['n'], uv=c['uv'], f=c['f'], W=W2, kind=c['kind'])))
    rb, sk_ = c['kind'] == 0, c['kind'] == 3; t = np.load(f'{WORK}/trims.npz'); T = {}
    for k in t.files: a, b = k.split('|'); T.setdefault(a, {})[b] = t[k]
    for k, d in T.items():
        tag = str(d['tag']); v = d['v']
        if tag == 'sash': w = waist(v)
        elif tag == 'tie': s = d['tie'][:, None]; under = relax(w_near(v, c['v'][sk_], W2[sk_], 8), v, d['f'], 10); w = waist(v) * (1 - s) + (under * .94 + single(len(v), 'follow_tie') * .06) * s; tv = settle.push_out(v, w, SKIRT, .006, n=5, only=v[:, 1] < 1.03, radius=.05, log='tie'); d['n'] = settle.renormal(d['n'], v, tv, d['f']); v = tv
        elif tag == 'charm':        # plate, bead and tassel stay rigid: one weight set, taken from the skirt below the plate
            low = v[:, 1] < 1.0; m_ = w_near(np.array([v[low].mean(0)]), SKIRT[0], SKIRT[1], 24).repeat(len(v), 0); s = smoothstep(1.075, 1.035, v[:, 1])[:, None]; w = waist(v) * (1 - s) + m_ * s
            need = settle.cuts(v, w, SKIRT, .004, only=low)[0]; off = min(np.percentile(need[low], 90), .014); print('tag moved out by', round(off * 1000), 'mm'); v = v + unit(v[low].mean(0) * [1, 0, 1]) * (off * s)
        elif tag == 'robe': w = w_near(v, c['v'][rb], W2[rb]); s = smoothstep(1.22, 1.17, v[:, 1])[:, None]; w = w * (1 - s) + waist(v) * s; w = relax(w, v, d['f'], 8) if k == 'strap' else w; w = strap_ends(w, d) if 'end' in d else w
        elif tag.startswith('arm'): w = w_near(v, arm_[0], arm_[1], 3)                           # exactly like the skin it lies on
        elif tag == 'thumb': w = single(len(v), 'thumb_02_r')
        else: w = w_leg(v, tag[-1])
        P.append(('sash' if tag in ('sash', 'tie', 'charm') else 'body', {'strap': 'leather', 'strap_metal': 'metal'}.get(k, 'trim'), dict(v=v, n=d['n'], uv=d['uv'], f=d['f'], W=w)))
    # the collar stays under the edge of the robe in every pose: it goes in by up to 5 mm, the robe comes out by the rest
    ov_ = Z('cloth_over')['over'] < .08; cd_ = next(d for o, m, d in P if m == 'trim' and len(d['v']) == len(T['collar']['v']) and np.allclose(d['v'], T['collar']['v'])); r = np.full(len(c['v']), -1); r[rb] = np.arange(rb.sum()); rf = r[c['f'][(fk == 0) & ov_[c['f']].all(1)]]; ro = c['v'][rb] + 0
    m_ = (c['v'][rb][:, 1] > 1.18) & (cKDTree(cd_['v']).query(ro)[0] < .05); need, dr, _ = settle.cuts(cd_['v'], cd_['W'], (ro, W2[rb], rf[:, ::-1]), .0035, reach=.03); g = np.minimum(need, np.interp(cd_['v'][:, 1], [1.20, 1.27], [.024, .005])); nb_ = cKDTree(cd_['v']).query_ball_point(cd_['v'], .012); g = np.array([max(g[i], g[l].mean()) for i, l in enumerate(nb_)]); print('collar under the robe:', int((need > .0036).sum()), 'of', len(need), 'vertices came through, deepest', round((need.max() - .0035) * 1000), 'mm')
    deep = cd_['v'][:, 1] < 1.215; k_ = ~deep[cd_['f']].all(1); cd_['f'] = cd_['f'][k_]; T['collar']['f'] = cd_['f']      # the crossing under the robe is never seen
    cv_ = cd_['v'] + dr * g[:, None]; cd_['n'] = settle.renormal(cd_['n'], cd_['v'], cv_, cd_['f']); cd_['v'] = cv_; T['collar']['v'] = cv_
    need, dr, _ = settle.cuts(ro, W2[rb], (cv_, cd_['W'], cd_['f']), .0020, reach=.02, only=m_); far = cKDTree(ro).query_ball_point(ro, .022); g = np.minimum(need, .008); g = np.array([max(g[i], g[l].mean()) for i, l in enumerate(far)]); print('robe above the collar:', int((need > .0021).sum()), 'vertices pushed, up to', round(g.max() * 1000), 'mm')
    n_ = c['n'][rb]; rv = ro + unit(np.array([n_[l].sum(0) for l in far])) * g[:, None]; vv_ = c['v'].copy(); vv_[rb] = rv; cl = next(d for o, m, d in P if m == 'cloth'); cl['n'][rb] = settle.renormal(cl['n'], c['v'], vv_, c['f'])[rb]; cl['v'] = c['v'] = vv_
    TC = bvh(cv_, cd_['f']); n_in = 0                                            # no part of the robe edge shows on the inner side of the collar
    for i in np.where((c['kind'] == 0) & (vv_[:, 1] > 1.40))[0]:
        h = TC.find_nearest(Vector(vv_[i]), .03)
        if h[0] is None: continue
        q, nq = np.array(h[0]), np.array(h[1]); e = vv_[i] - q; s_ = e @ nq
        if s_ < .0032 and abs(s_) > .5 * np.linalg.norm(e): vv_[i] += nq * (.0032 - s_); n_in += 1
    cl['v'] = c['v'] = vv_; print('robe edge moved out of the collar:', n_in, 'vertices')
    cc = vv_[cl['f']].mean(1); j_ = np.where((c['kind'][cl['f'][:, 0]] == 0) & (cc[:, 1] > 1.42) & (abs(cc[:, 0]) < .12))[0]; dr_ = unit(cc[j_] * [1, 0, 1] + [0, 0, .008]); ins = [TC.ray_cast(Vector(p_ + d_ * .0003), Vector(d_), .025)[0] is not None for p_, d_ in zip(cc[j_], dr_)]
    k_ = np.ones(len(cl['f']), bool); k_[j_[np.array(ins, bool)]] = False; cl['f'] = cl['f'][k_]; print('robe triangles inside the collar removed:', int((~k_).sum()))
    # chest skin moves with the robe and is removed where robe or collar cover it
    from cloth import covered
    s = P[0][2]; v = s['v']; m = (v[:, 1] < 1.50) & (abs(v[:, 0]) < .30); i_ = np.where(m)[0]; r_ = np.full(len(v), -1); r_[i_] = np.arange(len(i_)); g_ = smoothstep(1.475, 1.40, v[i_, 1])[:, None]; s['W'][i_] = s['W'][i_] * (1 - g_) + w_near(v[i_], c['v'][rb], W2[rb]) * g_
    rf_ = c['f'][fk == 0]; co = T['collar']; tr = bvh(np.concatenate([c['v'], co['v']]), np.concatenate([rf_, co['f'] + len(c['v'])])); cv = covered(v[i_], s['n'][i_], r_[s['f'][m[s['f']].all(1)]], tr, .10, 0); op = v[i_][~cv]
    hid = np.zeros(len(v), bool); hid[i_] = cv & ((cKDTree(op).query(v[i_])[0] > .020) | (v[i_, 1] < 1.28)) & (v[i_, 1] < np.where(abs(v[i_, 0]) < .066, 1.392, 1.415)); n0 = len(s['f']); s['f'] = s['f'][~hid[s['f']].any(1)]; print('chest skin removed', n0 - len(s['f']), 'of', int(m[s['f']].all(1).sum()) + n0 - len(s['f']))
    # the same for the upper arms inside the sleeves
    ar = (abs(v[:, 0]) > .26) & (abs(v[:, 0]) < .43); i_ = np.where(ar)[0]; r_ = np.full(len(v), -1); r_[i_] = np.arange(len(i_)); tr = bvh(c['v'], c['f'][(fk == 0) | (fk == 2)]); cv = covered(v[i_] - s['n'][i_] * .012, s['n'][i_], r_[s['f'][ar[s['f']].all(1)]], tr, .07, 0)
    op = v[i_][~cv]; hid = np.zeros(len(v), bool); hid[i_] = cv & (cKDTree(op).query(v[i_])[0] > .034); a_ = SL.along(v[i_]); hid2 = np.zeros(len(v), bool); hid2[i_] = (a_ > .004) & (a_ < SL.ELBOW + .070); hid |= hid2; n0 = len(s['f']); s['f'] = s['f'][~hid[s['f']].any(1)]; print('arm skin removed', n0 - len(s['f']))
    # skin that lies under the wraps of the hand is removed
    from cloth import covered
    s = P[0][2]; w_ = [T['wrap_l'], T['wrap_r']]; tr = bvh(np.concatenate([d['v'] for d in w_]), np.concatenate([w_[0]['f'], w_[1]['f'] + len(w_[0]['v'])])); m = (abs(s['v'][:, 0]) > .452); c_ = np.zeros(len(m), bool); i_ = np.where(m)[0]; r_ = np.full(len(m), -1); r_[i_] = np.arange(len(i_)); f_ = r_[s['f'][m[s['f']].all(1)]]; key = np.unique(np.round(s['v'][i_], 5), axis=0, return_inverse=True)[1].ravel(); cv = covered(s['v'][i_] - s['n'][i_] * .004, s['n'][i_], f_, tr, .016, 1); k_ = np.ones(key.max() + 1, bool); np.logical_and.at(k_, key, cv); c_[i_] = k_[key]; s['f'] = s['f'][~c_[s['f']].all(1)]; print('skin under wraps removed', int(c_.sum()))
    g = Z('gear'); Q = {}
    for k in (k for k in g.files if '.' in k): a, b = k.split('.'); Q.setdefault(a, {})[b] = g[k]
    s = Q['string']; k = s['nock'][:, None]; P += [('bow', 'wood', dict(Q['bow'])), ('string', 'wood', dict(v=s['v'], n=s['n'], uv=s['uv'], f=s['f'], W=single(len(k), 'Bow') * (1 - k) + single(len(k), 'Nock') * k)), ('arrow', 'wood', dict(Q['arrow'], W=single(len(Q['arrow']['v']), 'Arrow')))]
    for a, m in (('quiver_leather', 'leather'), ('quiver_metal', 'metal'), ('quiver_arrows', 'wood')): P.append(('quiver', m, dict(Q[a], W=single(len(Q[a]['v']), 'spine_03'))))
    return P


def cull_head(P, rays=72):
    """drops hair triangles that lie below at least three other hair layers in every direction, and scalp below three of them"""
    H, S = (next(d for o, m, d in P if m == k) for k in ('hair', 'skin')); TH, TS = bvh(H['v'], H['f']), bvh(S['v'], S['f']); i = np.arange(rays) + .5; z = 1 - 2 * i / rays; a = i * 2.39996; D = np.random.default_rng(4).permutation(np.stack([np.sqrt(1 - z * z) * np.cos(a), z, np.sqrt(1 - z * z) * np.sin(a)], 1)); DV = [Vector(x) for x in D]
    def buried(c, layers):
        for r in DV:
            if TS.ray_cast(c + r * .0012, r, .2)[0] is not None: continue
            q, k = c, 0
            while k < layers:
                h = TH.ray_cast(q + r * .0004, r, .2)
                if h[0] is None: return False
                q = h[0]; k += 1
        return True
    c = H['v'][H['f']].mean(1); k = np.array([buried(Vector(x), 3) for x in c]); n = [len(H['f'])]; f0 = H['f']; H['f'] = H['f'][~k]; n.append(len(H['f']))
    n_ = H['shell']; TC = bvh(H['v'][:n_], f0[(f0 < n_).all(1)]); y_ = S['v'][:, 1]; i_ = np.where((y_ > 1.545) & (S['v'][:, 2] < .078))[0]; un = np.zeros(len(y_), bool); un[i_] = [TC.ray_cast(Vector(S['v'][i] - S['n'][i] * .001), Vector(S['n'][i]), .030)[0] is not None for i in i_]
    for _ in range(2): q = un.copy(); np.logical_and.at(q, S['f'].reshape(-1), np.repeat(un[S['f']].all(1), 3)); un = q                       # two rings inside the edge of the opaque shell nothing of the scalp shows
    k = un[S['f']].all(1); print('scalp under the shell', int(k.sum())); S['f'] = S['f'][~k]
    c = S['v'][S['f']].mean(1); m = (c[:, 1] > 1.52) & ((c[:, 1] > 1.655) | (c[:, 2] < .0)); k = np.zeros(len(c), bool); k[m] = [buried(Vector(x), 3) for x in c[m]]; S['f'] = S['f'][~k]; print('hidden hair triangles removed', n[0] - n[1], 'scalp', int(k.sum()))


def vertex_ao(P, rays=30, dist=.22):
    """multiplier from rays against the assembled figure (carried gear in the hands excluded)"""
    S = [d for o, m, d in P if o in ('body', 'sash', 'quiver') and m not in ('hair', 'cornea')]; o = np.r_[0, np.cumsum([len(d['v']) for d in S])]; T = bvh(np.concatenate([d['v'] for d in S]), np.concatenate([d['f'] + k for d, k in zip(S, o)])); rng = np.random.default_rng(1); D = unit(rng.normal(size=(rays, 3)))
    for ob, m, d in P:
        if ob not in ('body', 'sash', 'quiver') or m == 'cornea': d['ao'] = np.ones(len(d['v'])); continue
        if m == 'hair':
            C = np.array([0, 1.634, .004]); a = np.array([np.linalg.norm(np.array(T.find_nearest(Vector(p))[0]) - p) for p in d['v']]); d['ao'] = np.clip(np.clip(.52 + a / .014 * .48, .45, 1) * d['tone'], .45, 1); continue
        key, first, inv = np.unique(np.round(np.c_[d['v'], d['n'] * .2], 3), axis=0, return_index=True, return_inverse=True); a = np.ones(len(key)); gap = .006 if m == 'cloth' else .0025
        for i, k in enumerate(first):
            p, n = d['v'][k], d['n'][k]; q = Vector(p + n * gap); h = 0.
            dd = .045 if m == 'cloth' else dist                                   # cloth: contact shade only, its layers move apart
            for r in D:
                x = n * 1.02 + r; t = T.ray_cast(q, Vector(x / np.linalg.norm(x)), dd)
                if t[0] is not None: h += 1 - t[3] / dd * .8
            a[i] = 1 - h / rays
        a = a[inv.ravel()]; a = a; lo = {'skin': .60, 'cloth': .80, 'eye': .66}.get(m, .45); d['ao'] = np.clip(lo + (1 - lo) * np.clip(a * 1.25, 0, 1), .36, 1)


def main():
    P = parts(); vertex_ao(P); cull_head(P); js0 = copy.deepcopy(G0.js); w = Writer(); w.js['nodes'] = js0['nodes']; w.js['scenes'] = js0['scenes']; w.js['scene'] = js0.get('scene', 0); sk = js0['skins'][0]
    M = {}; C, W_ = {}, WORK; tex = lambda n: dict(color=f'{W_}/{n}_color.png', normal=f'{W_}/{n}_normal.png', orm=f'{W_}/{n}_orm.png')
    M['skin'] = w.material('RB_skin_seolo', **tex('skin'), quality=92); M['eye'] = w.material('RB_eye_seolo', color=f'{W_}/eye_color.png', rough=.55, quality=92, glow=f'{W_}/eye_glow.png', gf=.16, ext={'KHR_materials_specular': {'specularFactor': .35}}); M['cornea'] = w.material('RB_cornea_seolo', base=(.004, .004, .004, .16), rough=.045, blend=True)
    M['hair'] = w.material('RB_hair_seolo', **tex('hair'), cutoff=.42, double=True, ao=True, ext={'KHR_materials_specular': {'specularFactor': .35}}); M['cloth'] = w.material('RB_cloth_seolo', **tex('cloth'), ao=True, double=True); M['trim'] = w.material('RB_cloth_seolo_trim', **tex('trim'), ao=True, double=True)
    M['leather'] = w.material('RB_leather_seolo', **tex('gear'), ao=True, metal=1.); M['metal'] = w.material('RB_metal_seolo', **tex('gear'), metal=1.); M['wood'] = w.material('RB_wood_bow', **tex('gear'), ao=True, metal=1.)
    NODE = dict(body='Seolo | skinned body', sash='Sash ties and charm', bow='SeoloBow', string='SeoloBowString', arrow='SeoloArrow', quiver='SeoloQuiver'); order = ['sash', 'bow', 'body', 'arrow', 'string', 'quiver']; total = 0
    from parts import merge
    for ob in order:
        node = next(n for n in w.js['nodes'] if n['name'] == NODE[ob]); prims = []
        for m in M:
            L = [d for o, mm, d in P if o == ob and mm == m]
            if not L: continue
            d = merge([{k: x for k, x in q.items() if k in ('v', 'n', 'uv', 'f', 'W', 'ao')} for q in L]); q = dict(v=d['v'], n=unit(d['n']), uv=d['uv'], f=d['f'], c=np.repeat(d['ao'][:, None], 3, 1))
            if ob == 'bow': s = np.array(node['scale']); q['v'] = (d['v'] - node['translation']) / s
            else: q['j'], q['w'] = top4(d['W'])
            bad = np.linalg.norm(np.cross(q['v'][q['f'][:, 1]] - q['v'][q['f'][:, 0]], q['v'][q['f'][:, 2]] - q['v'][q['f'][:, 0]]), axis=1) < 1e-12; q['f'] = q['f'][~bad]; u_ = np.unique(q['f']); r_ = np.zeros(len(q['v']), int); r_[u_] = np.arange(len(u_)); q = {k: r_[x] if k == 'f' else x[u_] for k, x in q.items()}; prims.append(w.prim(q, M[m])); total += len(q['f']); print(f'{NODE[ob]:24s} {m:8s} {len(q["f"]):6d} tris {len(q["v"]):6d} verts', d['v'].min(0).round(3).tolist(), d['v'].max(0).round(3).tolist())
        w.js['meshes'].append({'name': NODE[ob], 'primitives': prims}); node['mesh'] = len(w.js['meshes']) - 1
    ibm = np.stack([np.linalg.inv(JW[n]).T for n in JN]).reshape(-1, 16).astype(np.float32); w.js['skins'] = [{**{k: x for k, x in sk.items() if k != 'inverseBindMatrices'}, 'inverseBindMatrices': w.acc(ibm, 'MAT4')}]
    os.makedirs(os.path.dirname(OUT), exist_ok=True); w.write(OUT + '.tmp'); os.replace(OUT + '.tmp', OUT); print('total', total, 'triangles', round(os.path.getsize(OUT) / 1e6, 2), 'MB', OUT)


if __name__ == '__main__': main()
