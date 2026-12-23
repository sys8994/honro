"""Shared tissue shading for the beasts: hair, bare skin, horn, mouth, wet nose."""
from forge import *

hexc = lambda h: np.array([((c/255+.055)/1.055)**2.4 for c in bytes.fromhex(h.strip('#'))])


def mix(a, b, t):
    return a*(1-t[:, None])+b*t[:, None]


def rich(c, k):
    """push a colour away from its own grey: moonlight takes most of it back"""
    g = (c @ V(.2126, .7152, .0722))[:, None]
    return np.maximum(g+(c-g)*k, .002)


def near_line(P, pts):
    """distance to a polyline"""
    d = np.full(len(P), 9.)
    for a, b in zip(pts, pts[1:]):
        a, b = V(a), V(b)
        ab = b-a
        t = np.clip(((P-a) @ ab)/(ab @ ab), 0, 1)
        d = np.minimum(d, np.linalg.norm(P-a-t[:, None]*ab, axis=1))
    return d


def scar(P, pts, width=.006, seed=0):
    d = near_line(P, pts)*(.7+.6*noise(P, 60, 40+seed))
    return 1-smooth(d, width*.35, width)


def tissues(c, coat, depth, bare=0., skin='#57463f', mouth='#4e1f1f', nose='#100f11', horn='#6d6250', horn_dark='#2b2621', tone=1., grizzle=.0, sleek=0.):
    """colour, height (m), roughness. depth: hair height in metres per texel; bare 0..1: hairless skin."""
    P, N, t = c['P'], c['N'], c['tissue']
    h, u, r, st, gap = c['lock'].T
    fine = c['fine']
    base = coat(P, N)
    shag = (.50+.72*u**.8)*(.78+.44*r)*(1+.72*(st-.5))*(.58+.42*gap)*(.70+.60*fine)
    flat = (.80+.26*u)*(.93+.14*r)*(.86+.14*gap)*(.42+1.16*fine)
    k = shag*(1-sleek)+flat*sleek
    col = base*(k*tone)[:, None]
    if np.any(grizzle):
        tip = smooth(u, .55, 1)*smooth(st, .45, .9)*grizzle
        col = mix(col, np.maximum(base*2.1, .10), np.clip(tip, 0, 1))
    height = depth*((h+.30*fine)*(1-sleek)+(.45*h+.75*fine)*sleek)
    rough = .74+.16*(1-u)+.08*fine
    # bare hide: creases, warm dark patches
    cr = noise(P, 170, 3, 2)
    hide = hexc(skin)*(.55+.75*noise(P, 45, 9, 2))[:, None]*(.7+.5*cr)[:, None]
    b = np.clip(np.maximum(bare, t[:, 1]), 0, 1)
    col, height, rough = mix(col, hide, b), height*(1-b)+b*.0007*cr, rough*(1-b)+b*.58
    # mouth: wet, darker inside
    m = t[:, 3]
    wet = hexc(mouth)*(.5+.8*noise(P, 90, 5, 2))[:, None]
    col, height, rough = mix(col, wet, m), height*(1-m)+m*.0006*noise(P, 220, 8), rough*(1-m)+m*(.46+.2*noise(P, 140, 18))
    # nose leather: pebbled and wet
    q = t[:, 4]
    peb = noise(P, 330, 6, 2)
    col, height, rough = mix(col, hexc(nose)*(.6+.9*peb)[:, None], q), height*(1-q)+q*.0011*peb, rough*(1-q)+q*(.26+.2*peb)
    # claw, hoof: fibres along the growth
    o = t[:, 2]
    band = noise(P, 120, 12, 2)
    ho = mix(np.broadcast_to(hexc(horn_dark), P.shape), np.broadcast_to(hexc(horn), P.shape), smooth(band*.6+fine*.4, .35, .75))
    col, height, rough = mix(col, ho, o), height*(1-o)+o*.0005*(fine+band), rough*(1-o)+o*.46
    return col, height, rough


def ivory(P, along, stain, tip='#cfc0a0', root='#5e4a30', dirt='#1c1610', seed=0):
    """teeth, tusks, antler tips. along: 0 root .. 1 tip"""
    g = noise(P, 260, 14+seed, 2)
    col = mix(np.broadcast_to(hexc(root), P.shape), np.broadcast_to(hexc(tip), P.shape), smooth(along+(g-.5)*.3, .05, .75))
    col = mix(col, np.broadcast_to(hexc(dirt), P.shape), np.clip(stain*smooth(1-along, .55, 1.)+smooth(g, .72, .95)*.35, 0, 1))
    return col*(.8+.4*g)[:, None], .0005*g, .34+.3*g


def ball(center, r, look, rows=9, seg=14, colour=None, ember=1.):
    """An eye: clouded lens over a small ember. alpha of the vertex colour = glow."""
    look = unit(look)
    x = unit(np.cross([0, 1, 0], look)); y = np.cross(look, x)
    v, c = [], []
    for i in range(rows+1):
        a = np.pi*.72*(i/rows)**1.15
        for j in range(seg):
            b = 2*np.pi*j/seg
            d = np.cos(a)*look+np.sin(a)*(np.cos(b)*x+np.sin(b)*y)
            v.append(center+d*r)
            c.append(colour(a, b))
    f = []
    for i in range(rows):
        for j in range(seg):
            p, q = i*seg+j, i*seg+(j+1) % seg
            f += [[p, p+seg, q], [q, p+seg, q+seg]]
    v = np.array(v); f = np.array(f)
    a, b, d = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    f = f[np.linalg.norm(np.cross(b-a, d-a), axis=1) > 1e-12]
    a, b, d = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    out = (np.cross(b-a, d-a)*((a+b+d)/3-center)).sum(1) < 0
    f[out] = f[out][:, ::-1]
    return v, f, np.array(c), unit(v-center)


def clouded(a, b, pupil=(.34, .34)):
    """polar angle from the gaze, angle round it -> r,g,b,glow. The pupil has gone
    milky; what light there is sits behind it."""
    q = np.exp(-(a/.55)**2)
    iris = np.exp(-((a-.62)/.22)**2)
    streak = .75+.25*np.sin(b*9+np.sin(b*4)*2)
    col = np.array([.30, .25, .19])*(.35+.65*q)+np.array([.20, .11, .05])*iris*streak
    edge = np.clip((a-.95)/.25, 0, 1)
    col = col*(1-edge)+np.array([.030, .018, .014])*edge
    return [*col, float(np.clip(.95*q+.45*iris*streak, 0, 1)*(1-edge))]


def eyes(names, places, bone='head'):
    """places: (center, radius, gaze, glow)"""
    vs, fs, cs, ns, k = [], [], [], [], 0
    for center, r, look, glow in places:
        v, f, c, n = ball(V(center), r, look, colour=clouded)
        c[:, 3] *= glow
        vs.append(v); fs.append(f+k); cs.append(c); ns.append(n); k += len(v)
    v = np.concatenate(vs); j = np.zeros((len(v), 4), int); w = np.zeros((len(v), 4)); w[:, 0] = 1
    j[:, 0] = names.index(bone)
    return dict(v=v, n=np.concatenate(ns), c=np.concatenate(cs), f=np.concatenate(fs), j=j, w=w)


def tooth(root, tip, r, seg=5, bow=.12):
    """v,f and place along it"""
    root, tip = V(root), V(tip)
    L = np.linalg.norm(tip-root)
    mid = (root+tip)/2+V(0, 0, -bow*L)
    path = np.c_[bend(np.stack([root, mid, tip]), 4), r*np.array([1, .86, .55, .10])]
    v, f, s = tube(path, seg)
    return v, f, s/s.max()


def join(items):
    v, f, s, k = [], [], [], 0
    for a, b, c in items:
        v.append(a); f.append(b+k); s.append(c); k += len(a)
    return np.concatenate(v), np.concatenate(f), np.concatenate(s)
