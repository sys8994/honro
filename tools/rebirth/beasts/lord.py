"""산군 사슴, the lord of the pass: the stag of stag.py after forty winters. His rack has
grown the way the sacred tree grows, and what people tied to that tree now hangs on him."""
import stag
from stag import *

name, rig, file = 'lord', 'stag', 'stag-lord'
bounds = ((-.27, -.01, -.58), (.27, 1.50, .82))
tris, far_tris = 9800, 2600
locks, cards, card_gap = 26000, 1900, .012
texel = [((0, 1.24, .58), .21, 1.7)]


def solids(bones):
    return stag.solids(bones, 1.)


# left side of the rack, metres in the rest pose; the last number is the radius
MAIN = [(.040, 1.350, .470, .0285), (.078, 1.430, .418, .0265), (.165, 1.525, .358, .0240), (.300, 1.605, .330, .0215), (.430, 1.715, .345, .0185), (.512, 1.860, .385, .0140), (.535, 2.000, .440, .0040)]
BROW = [(.060, 1.398, .442, .0175), (.090, 1.428, .528, .0145), (.112, 1.510, .602, .0095), (.108, 1.585, .632, .0030)]
BEZ = [(.112, 1.470, .392, .0160), (.172, 1.505, .478, .0130), (.205, 1.590, .548, .0085), (.206, 1.672, .574, .0028)]
TREZ = [(.222, 1.562, .340, .0155), (.262, 1.635, .420, .0125), (.282, 1.740, .468, .0080), (.276, 1.822, .478, .0028)]
ROYAL = [(.345, 1.640, .332, .0145), (.350, 1.752, .310, .0120), (.326, 1.872, .322, .0080), (.300, 1.962, .350, .0028)]
SUR = [(.455, 1.750, .352, .0130), (.440, 1.862, .312, .0100), (.418, 1.985, .305, .0060), (.408, 2.060, .318, .0025)]
CROWN = [(.505, 1.848, .380, .0115), (.570, 1.915, .352, .0090), (.622, 2.010, .345, .0055), (.640, 2.080, .352, .0025)]
BACK = [(.375, 1.665, .330, .0120), (.440, 1.690, .238, .0095), (.492, 1.760, .168, .0060), (.512, 1.822, .142, .0025)]
TWIG1 = [(.262, 1.635, .420, .0075), (.322, 1.668, .462, .0050), (.352, 1.722, .490, .0020)]
TWIG2 = [(.440, 1.862, .312, .0065), (.392, 1.905, .262, .0045), (.372, 1.962, .240, .0018)]
TWIG3 = [(.350, 1.752, .310, .0070), (.402, 1.800, .275, .0045), (.425, 1.862, .262, .0018)]
SPUR = [(.140, 1.505, .372, .0100), (.150, 1.560, .318, .0070), (.142, 1.612, .288, .0022)]


def left():
    return [(MAIN, 19, 9), (BROW, 8, 7), (BEZ, 8, 7), (TREZ, 8, 7), (ROYAL, 8, 7), (SUR, 8, 7), (CROWN, 8, 7), (BACK, 8, 7),
            (TWIG1, 5, 5), (TWIG2, 5, 5), (TWIG3, 5, 5), (SPUR, 5, 5)]


def right():
    """an old fight took the crown of this side: it ends in a split stub"""
    def off(rows, dx=0., dy=0., dz=0.):
        r = np.array(rows, float); q = np.linspace(0, 1, len(r))
        r[:, 0] += dx*q; r[:, 1] += dy*q; r[:, 2] += dz*q
        return r
    stub = np.array(MAIN[:5]+[(.478, 1.795, .365, .0165), (.488, 1.822, .372, .0100)])
    split = [(.474, 1.790, .362, .0100), (.500, 1.838, .350, .0060), (.506, 1.872, .344, .0018)]
    snag = [(.482, 1.792, .372, .0085), (.476, 1.840, .392, .0045), (.470, 1.858, .400, .0016)]
    return [(stub, 17, 9), (off(BROW, .02, -.05, .02), 8, 7), (off(BEZ, -.02, .03, .03), 8, 7), (off(TREZ, .03, .05, -.02), 8, 7), (off(ROYAL, .05, -.06, -.03), 8, 7),
            (off(SUR, -.05, -.14, -.02), 8, 7), (off(BACK, -.02, .05, .02), 8, 7), (split, 4, 5), (snag, 4, 5), (off(TWIG1, .0, .03, .02), 5, 5), (off(SPUR, .02, .02, .0), 5, 5)]


def extras(s, names):
    from build import Part
    v, f, fl = antlers(left(), right())
    # weathered: the beam is never a clean cylinder
    n = vnormals(v, f)
    v = v+n*((noise(v, 34, 61, 2)-.5)*.010*smooth(np.linalg.norm(v-V(0, 1.34, .47), axis=1), .05, .15))[:, None]
    return [Part(v, f, None, 'head', 'horn', fl, 1.0, 'antler')]


def marks(P):
    m = stag.marks(P)
    m = np.maximum(m, scar(P, [(.10, 1.05, .20), (.13, .93, .16), (.125, .82, .19), (.10, .74, .17)], .010, 7))
    m = np.maximum(m, scar(P, [(-.06, 1.10, .34), (-.10, .99, .26), (-.125, .87, .22)], .010, 8))
    m = np.maximum(m, scar(P, [(-.030, 1.300, .565), (-.050, 1.258, .585), (-.044, 1.205, .605)], .0055, 9))
    d = np.linalg.norm((P-V(-.11, .93, -.05))/V(.05, .075, .085), axis=1)+(noise(P, 32, 8, 2)-.5)*1.1
    return np.maximum(m, .75*(1-smooth(d, .7, 1.1)))


def coat(P, N):
    y, z, x = P[:, 1], P[:, 2], np.abs(P[:, 0])
    head, leg, throat, neck = zones(P, N)
    full = lambda h: np.broadcast_to(hexc(h), P.shape)
    n1, n2 = noise(P, 6, 2, 3), noise(P, 28, 6, 2)
    c = mix(full('#635749'), full('#786a59'), n1)
    back = smooth(y-.5*x+.07*(n1-.5), .93, 1.05)*(1-head)
    c = mix(c, full('#3a312a'), back*.80)
    c = mix(c, full('#4a3f34'), np.clip(throat*.75+neck*.55, 0, 1))
    c = mix(c, full('#7b7060'), smooth(-N[:, 1], .1, .7)*smooth(y, .55, .7)*(z < .24)*.7)
    # frost of age: muzzle, brow and the ends of the throat hair
    face = smooth(z-.25*(1.2-y), .56, .67)*head
    c = mix(c, full('#4f463d'), head*.85)
    c = mix(c, full('#a29886'), face*(.55+.45*n2)*.9)
    c = mix(c, full('#8d8270'), smooth(n2, .45, .8)*throat*.60)
    c = mix(c, full('#312a25'), np.exp(-((z-.694-.35*(1.16-y))/.012)**2)*(y > 1.1)*.6)
    rump = (1-smooth(np.linalg.norm((np.c_[x, y, z]-V(.02, .93, -.47))/V(.085, .12, .085), axis=1)+(n2-.5)*.35, .70, 1.05))
    c = mix(c, full('#9a907d'), rump*.7)
    ring = 1-smooth(np.linalg.norm((np.c_[x, y, z]-V(.050, 1.2585, .575))/V(1, .8, 1.15), axis=1), .013, .036)
    c = mix(c, full('#171311'), ring*.95)
    c = mix(c, full('#3f372f'), leg*.8)
    c = mix(c, full('#231d19'), (1-smooth(y+.08*(n2-.5), .03, .20))*.8)
    # moss has taken in the matted hair along the withers
    moss = smooth(noise(P, 15, 71, 3)+.35*(N[:, 1]-.6), .52, .68)*smooth(N[:, 1], .35, .8)*smooth(y, .96, 1.03)*(1-head)*(z < .34)
    c = mix(c, full('#434a2c')*(.6+.8*n2)[:, None], moss*.85)
    return rich(c, 1.45)*(.86+.28*n2)[:, None]


def shade(c):
    P, N = c['P'], c['N']
    head, leg, throat, neck = zones(P, N)
    depth = .0030+.0036*throat+.0016*neck-.0014*head-.0012*leg
    body = c['part'] == 'body'
    col, h, r = tissues(c, coat, depth, marks(P)*body, skin='#4e3a33', grizzle=.5*(1-leg)*(1-.5*head), sleek=np.clip(.55+.3*head+.3*leg-.8*throat-.5*neck, 0, 1))
    t = c['part'] == 'antler'
    if t.any():
        col[t], h[t], r[t] = bone(c, t, '#a4967b', '#3b3127', 1.)
    return col, h, r


def mane(P, N):
    L, W, d, lift = stag.mane(P, N)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    head, leg, throat, neck = zones(P, N)
    withers = smooth(N[:, 1], .3, .8)*(1-head)*smooth(y, .95, 1.03)*(z > -.2)
    d = d+(.9*withers+.35*(1-leg)*(1-head)*smooth(y, .72, .85))*(1-marks(P))
    beard = np.exp(-((z-.50)/.05)**2)*(N[:, 1] < -.2)*(y > 1.08)
    d = d+2.0*beard*(1-smooth(z, .55, .58))
    L = L+.034*throat+.018*neck+.020*withers+.026*beard
    return L, W+.003*throat+.002*withers, d, lift+.10*withers


def eyes(names):
    from pigment import eyes as make
    (c0, r, g0, _), (c1, _, g1, _) = EYES
    return make(names, [(V(c0), r, V(g0), 1.), (V(c1), r, V(g1), .10)])


# ---------------------------------------------------------------- what hangs on him
DYES = ['#4f2a24', '#7a7263', '#2a313d', '#6b6353', '#655136', '#857c6b', '#4a2a28', '#303845']


def hang(names):
    """strips and strands. Every vertex keeps its knot on the antler as its position and
    carries how far below the knot it lies; the game lets them hang and swing."""
    rng = np.random.default_rng(31)
    L, R = [r[0] for r in left()], [r[0] for r in right()]
    def on(rows, q, sx):
        p = bend(np.asarray(rows, float), 60)
        i = int(q*59)
        d = p[min(i+1, 59), :3]-p[max(i-1, 0), :3]
        return p[i, :3]*V(sx, 1, 1), unit(d*V(sx, 1, 1)), p[i, 3]
    out = dict(v=[], n=[], uv=[], s=[], c=[], f=[]); count = [0]

    def ribbon(p, side, w, length, cell, dye, rows, phase, drape=None, taper=.8, twist=0.):
        """drape: second knot; the strip then hangs as a swag between the two"""
        side = unit(side*V(1, .15, 1)); nrm = unit(np.cross(side, V(0, -1, 0)))
        u0 = cell/8+.006; u1 = (cell+1)/8-.006
        cols = 2 if drape is None else 7
        for r in range(rows+1):
            q = r/rows
            a = twist*q; turned = V(side[0]*np.cos(a)-side[2]*np.sin(a), side[1], side[0]*np.sin(a)+side[2]*np.cos(a))
            if drape is None:
                nrm = unit(np.cross(turned, V(0, -1, 0)))
            for k in range(cols):
                e = k/(cols-1)
                if drape is None:
                    ww = w*(1.0-(1-taper)*q)*(.62 if r == 0 else 1)
                    at, down = p+turned*(e-.5)*ww, q*length
                else:
                    at, down = p+(drape-p)*e, length[0]*4*e*(1-e)+q*length[1]*(.55+.45*np.sin(np.pi*e))
                out['v'].append(at); out['n'].append(nrm); out['s'].append((down, phase))
                out['uv'].append((u0+(u1-u0)*(e if drape is None else (e*1.0)), .996-q*.99)); out['c'].append(dye*(1-.45*q)+V(.030, .026, .021)*.45*q)
        k = count[0]
        for r in range(rows):
            for j in range(cols-1):
                a = k+r*cols+j
                out['f'] += [[a, a+cols, a+1], [a+1, a+cols, a+cols+1]]
        count[0] += (rows+1)*cols
    # each strip faces its own way, or the rack would vanish from the side
    def turn(d, i):
        a = [.2, 1.1, -.7, 1.6, -.3, .8, -1.2][i % 7]
        d = unit(d*V(1, 0, 1)); return V(d[0]*np.cos(a)-d[2]*np.sin(a), 0, d[0]*np.sin(a)+d[2]*np.cos(a))
    dye = lambda i: hexc(DYES[i % len(DYES)])*rng.uniform(.75, 1.1)
    # (tine, place, side of the animal, length, width)
    strips = [(MAIN, .47, 1, .56, .060), (TREZ, .42, 1, .34, .046), (SUR, .30, 1, .62, .052), (BACK, .55, 1, .44, .050), (CROWN, .45, 1, .30, .040), (MAIN, .70, 1, .40, .055), (BEZ, .55, 1, .24, .038),
              (MAIN, .42, -1, .66, .062), (ROYAL, .35, -1, .36, .046), (BACK, .50, -1, .52, .055), (TREZ, .60, -1, .28, .040), (MAIN, .60, -1, .47, .050), (BROW, .55, -1, .20, .034)]
    for i, (rows, q, sx, length, w) in enumerate(strips):
        rows = np.asarray(rows)
        p, d, r = on(rows, q, sx)
        ribbon(p-V(0, r*.6, 0), turn(d, i), w*rng.uniform(.55, 1.45), length*rng.uniform(.7, 1.15), i % 5, dye(i), 6, rng.random(), taper=rng.uniform(.45, .95), twist=rng.uniform(-2.2, 2.2))
        if i % 3 == 0:   # the short tail of the knot
            ribbon(p-V(0, r*.6, 0), turn(d, i+1), w*.8, length*.38, (i+2) % 5, dye(i), 3, rng.random())
    # one torn sheet caught between two tines of the whole side
    a, _, ra = on(ROYAL, .62, 1); b, _, rb = on(MAIN, .78, 1)
    ribbon(a, b-a, 0, (.07, .30), 5, hexc('#4f2a24')*.9, 5, .37, drape=b)
    # moss, thickest where the beam lies flat
    beams = [(MAIN, .15, .72, 22), (TREZ, .1, .6, 5), (BACK, .1, .8, 7), (ROYAL, .05, .4, 4), (BEZ, .1, .6, 4)]
    for sx in (1, -1):
        for rows, q0, q1, n in beams:
            for _ in range(n):
                p, d, r = on(rows, rng.uniform(q0, q1), sx)
                if rows is MAIN and sx < 0 and p[1] > 1.80:
                    continue
                ribbon(p-V(0, r*.4, 0), d*V(1, 0, 1)+rng.normal(0, .3, 3)*V(1, 0, 1), rng.uniform(.030, .060), rng.uniform(.05, .22)*(1.25 if rows is MAIN else 1), 6+rng.integers(0, 2),
                       hexc('#39412a')*rng.uniform(.7, 1.25), 3, rng.random())
    v = np.array(out['v']); j = np.zeros((len(v), 4), int); j[:, 0] = names.index('head'); w = np.zeros((len(v), 4)); w[:, 0] = 1
    return dict(v=v, n=np.array(out['n']), uv=np.array(out['uv']), s=np.array(out['s']), c=np.array(out['c']), f=np.array(out['f']), j=j, w=w)


def hang_sheet(path, size=512):
    """8 columns: 5 strips, 1 sheet (all undyed), 2 of moss. Roots at the top."""
    from PIL import Image
    H, W = size, size//8
    out = np.zeros((size, size, 4), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    grid = lambda sx, sy, seed: noise(np.stack([xx.ravel()*sx, yy.ravel()*sy, np.full(H*W, seed*7.3)], 1), 1., seed, 2).reshape(H, W)
    rng = np.random.default_rng(4)
    for c in range(8):
        x, y = xx/W, yy/H
        if c < 6:
            weave = .5+.25*np.sin(xx*np.pi*.98+.6*np.sin(yy*.11))*np.sin(yy*np.pi*.5)+.25*(grid(.9, .05, 11+c)-.5)*2
            stain = grid(.05, .018, 21+c); fold = .5+.5*np.sin((x*2.3+.35*np.sin(y*4+c)+c)*np.pi)
            tone = (.62+.34*weave)*(.55+.75*stain)*(.72+.42*fold)*(1.12-.45*y)
            edge = .055+.05*grid(.04, .05, 31+c)+.07*np.maximum(0, grid(.02, .03, 41+c)-.55)*3
            a = np.clip((np.minimum(x, 1-x)-edge)*W*.7+.5, 0, 1)
            end = .80+.17*grid(.055 if c < 5 else .09, .001, 51+c)
            a *= np.clip((end-y)*H*.25+.5, 0, 1)
            # threads left past the tear, and a slit
            for k in range(9 if c < 5 else 14):
                x0 = rng.uniform(.12, .88); top = rng.uniform(.60, .85); bot = min(.995, top+rng.uniform(.08, .25))
                line = np.abs(x-x0-.035*np.sin(y*rng.uniform(8, 18)+k))*W
                a = np.maximum(a, np.clip(1.25-line, 0, 1)*(y > top)*(y < bot)*(1-.4*(y-top)/(bot-top)))
            for k in range(3 if c < 5 else 6):
                x0 = rng.uniform(.25, .75); top = rng.uniform(.35, .8)
                a *= 1-np.clip((.5+6*(y-top))-np.abs(x-x0-.03*np.sin(y*20+k))*W, 0, 1)*(y > top)
            rgb = np.repeat(tone[..., None], 3, 2)
        else:
            a = np.zeros((H, W)); tone = np.zeros((H, W))
            for k in range(19):
                x0 = rng.uniform(.10, .90); L = rng.uniform(.35, 1.0)*(1-abs(x0-.5)*.7); bow = rng.normal(0, .10); f1 = rng.uniform(6, 16); ph = rng.random()*6
                line = np.abs(x-(x0+bow*y+.045*np.sin(y*f1+ph)*y**.5))*W
                wid = rng.uniform(1.8, 3.8)*(1-y/L*.65)*(1+.6*np.sin(y*70+ph*3))
                on_ = np.clip(wid-line+.5, 0, 1)*(y < L)
                shade = rng.uniform(.55, 1.25)*(1.05-.35*y)
                tone = np.where(on_ > .3, shade, tone); a = np.maximum(a, on_)
            tone = np.where(a > 0, tone, .8)*(.8+.4*grid(.3, .3, 61+c))
            rgb = np.stack([tone*1.05, tone, tone*.85], 2)
        out[:, c*W:(c+1)*W, :3] = rgb; out[:, c*W:(c+1)*W, 3] = a
    im = (np.clip(out, 0, 1)*255).astype(np.uint8)
    Image.fromarray(im).save(path)
