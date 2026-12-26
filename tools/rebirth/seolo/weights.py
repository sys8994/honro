"""Skin weights of the costume (dense arrays over the original 60 joints)."""
from clothlib import *
from scipy.spatial import cKDTree
import robe as RB, trousers as TR, sleeves as SL, skirt as SK
G0, JN, JW = skeleton(); JI = {n: i for i, n in enumerate(JN)}; NJ = len(JN); J = lambda n: JW[n][:3, 3]
_b = np.load(f'{WORK}/body.npz'); _v, _f, BODYV = body(); BW = np.zeros((len(_v), NJ)); BW[:, [JI[n] for n in _b['names']]] = _b['W']
TORSO = ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l', 'clavicle_r')
norm = lambda w: w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def transfer(p, keep, src=None, k=6):
    """inverse-distance transfer from the body, restricted to some joints"""
    m = np.zeros(NJ); m[[JI[n] for n in keep]] = 1; ok = (BW * m).sum(1) > .5
    if src is not None: ok &= src
    d, i = cKDTree(BODYV[ok]).query(p, k=k); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); return norm((BW[ok][i] * w[..., None]).sum(1) * m)


def relax(w, v, f, n=12, a=.5):
    """Laplacian smoothing over welded positions"""
    from scipy.sparse import coo_matrix, diags
    key, inv = np.unique(np.round(v, 4), axis=0, return_inverse=True); inv = inv.ravel(); W = np.zeros((len(key), w.shape[1])); c = np.bincount(inv, minlength=len(key)); np.add.at(W, inv, w); W /= c[:, None]; g = inv[f]
    e = np.r_[g[:, [0, 1]], g[:, [1, 2]], g[:, [2, 0]]]; e = e[e[:, 0] != e[:, 1]]; A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(key),) * 2).tocsr(); A = ((A + A.T) > 0).astype(float); L = diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
    for _ in range(n): W = W * (1 - a) + a * (L @ W)
    return norm(W)[inv]


def single(n, m): w = np.zeros((n, NJ)); w[:, JI[m]] = 1; return w
def waist(p):
    """sash rule of the original: mostly pelvis, more spine towards the top"""
    w = np.zeros((len(p), NJ)); s = np.interp(p[:, 1], [1.05, 1.19], [.08, .42]); w[:, JI['spine_02']] = s; w[:, JI['pelvis']] = 1 - s; return w


def w_robe(p, pat):
    """p positions, pat pattern coordinates (u across): torso to the spine, sleeve to the arm, 6 cm of blend along the armhole"""
    au = abs(pat[:, 0]); out = np.zeros((len(p), NJ)); arm = smoothstep(-.032, .032, RB.armhole(pat))[:, None]; T_ = transfer(p, TORSO, abs(_v[:, 0]) < .21)
    for s, k in ((1, 'l'), (-1, 'r')):
        m = np.sign(pat[:, 0] + 1e-9) == s
        if not m.any(): continue
        A = np.zeros((m.sum(), NJ)); t = (p[m] * [s, 1, 1] - J('upperarm_l')) @ unit(J('lowerarm_l') - J('upperarm_l')); lo = smoothstep(.185, .30, t) * .30; h = smoothstep(.263, .353, t); lo = lo * (1 - h) + .8 * h; A[:, JI[f'upperarm_{k}']] = 1 - lo; A[:, JI[f'lowerarm_{k}']] = lo; c = T_[m].copy(); sh = smoothstep(.09, .19, au[m])[:, None] * .45 * smoothstep(1.24, 1.34, p[m][:, 1])[:, None]; C = np.zeros_like(c); C[:, JI[f'clavicle_{k}']] = 1; c = c * (1 - sh) + C * sh; out[m] = c * (1 - arm[m]) + A * arm[m]
    k = smoothstep(1.27, 1.185, p[:, 1])[:, None] * (1 - arm); return norm(out * (1 - k) + waist(p) * k)


def w_skirt(p, hang=1, side=None, sag=.15, lift=.88):
    """front: the weights of the thigh below plus a share of calf and hem bone, so it lies on the lap and falls over the knee (hang=0: without the hem bone, for the trousers below);
    between the thighs it stays more with the pelvis and sinks into the lap. Back: below the seat it follows the thighs almost fully, and a share of the calf bone draws it up against their underside when he sits.
    side = +1 / -1 for the trouser leg a vertex belongs to (it blends into the other leg only at the crotch), sag = extra pelvis share between the thighs, lift = scale of the calf share at the back"""
    y = p[:, 1]; f = smoothstep(-.07, .05, p[:, 2]); fr = np.interp(y, [.80, .86, .93, 1.0, 1.05], [.03, .15, .55, .93, 1.]); fr = fr + (1 - fr) * sag * np.exp(-(p[:, 0] / .036) ** 2) * smoothstep(.98, .82, y); pe = fr * f + np.interp(y, [.55, .74, .82, .89, .96, 1.02, 1.05], [.0, .0, .04, .20, .62, .90, 1.]) * (1 - f)
    hem = np.interp(y, [.56, .70, .80, .87], [.24, .19, .08, 0]) * (.12 + .88 * f) * hang; ca = .34 * smoothstep(.665, .545, y) * f + np.interp(y, [.55, .65, .75, .86, .95], [.50, .44, .36, .22, 0]) * (1 - f) * lift; th = np.maximum(1 - pe - hem - ca, 0); sp = .085 - .022 * f; L = np.clip((p[:, 0] + sp) / (2 * sp), 0, 1); L = L * L * (3 - 2 * L)
    if side is not None: own = smoothstep(.90, .76, y); c = np.clip((p[:, 0] + .05) / .10, 0, 1); L = c * c * (3 - 2 * c) * (1 - own) + (side > 0) * own
    w = np.zeros((len(p), NJ)); w[:, JI['pelvis']] = pe
    for s, k in ((L, 'l'), (1 - L, 'r')): w[:, JI[f'thigh_{k}']] = th * s; w[:, JI[f'follow_hem_{k}']] = hem * s; w[:, JI[f'calf_{k}']] = ca * s
    return norm(w)


def w_trousers(p, side):
    k = 'l' if side > 0 else 'r'; o = 'r' if side > 0 else 'l'; w = transfer(p, ('pelvis', f'thigh_{k}', f'calf_{k}')); t = np.zeros_like(w); y = p[:, 1]; pe = np.interp(y, [.80, .86, .93, 1.0], [.04, .22, .62, 1.]); ca = smoothstep(.60, .43, y); t[:, JI['pelvis']] = pe; t[:, JI[f'calf_{k}']] = ca * (1 - pe); t[:, JI[f'thigh_{k}']] = (1 - ca) * (1 - pe); w = norm(w * .25 + t * .75)
    mid = np.exp(-(p[:, 0] / .030) ** 2) * smoothstep(.70, .82, y) * .5; b = w[:, JI[f'thigh_{k}']] * mid; w[:, JI[f'thigh_{k}']] -= b; w[:, JI[f'thigh_{o}']] += b; return norm(w)


def w_sleeve(p, pat, side):
    k = 'l' if side > 0 else 'r'; lo = smoothstep(SL.ELBOW - .045, SL.ELBOW + .008, np.interp(-pat[:, 1], SL.PS, SL.PC)); w = np.zeros((len(p), NJ)); w[:, JI[f'upperarm_{k}']] = 1 - lo; w[:, JI[f'lowerarm_{k}']] = lo; return w


def w_arm(p, k):
    s = 1 if k == 'l' else -1; w = transfer(p, tuple(f'{b}_{k}' for b in ('lowerarm', 'hand', 'index_01', 'middle_01', 'ring_01', 'pinky_01', 'thumb_01'))); 
    for f in ('index_01', 'middle_01', 'ring_01', 'pinky_01', 'thumb_01'): c = w[:, JI[f'{f}_{k}']].copy(); w[:, JI[f'{f}_{k}']] = c * .25; w[:, JI[f'hand_{k}']] += c * .75
    return norm(w)


def w_leg(p, k):
    w = np.zeros((len(p), NJ)); c = smoothstep(.075, .150, p[:, 1]) * smoothstep(.10, .03, p[:, 2]) ; w[:, JI[f'calf_{k}']] = c; w[:, JI[f'foot_{k}']] = 1 - c; return w
def w_near(p, q, w, k=4): d, i = cKDTree(q).query(p, k=k); a = 1 / (d + .003) ** 2; a /= a.sum(1, keepdims=True); return norm((w[i] * a[..., None]).sum(1))
