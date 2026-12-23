"""멧돼지: all shoulder. A ridge of matted bristle over a hide that has taken every winter."""
from forge import *

name = 'boar'
bounds = ((-.34, -.01, -.60), (.34, 1.02, .80))


def solids(bones):
    s = Sculpt(bones)
    s.ell('core', (0, .555, .085), (.212, .250, .305), (4, 0, 0), flow=(0, -.4, -1))
    s.ell('core', (0, .735, .135), (.125, .185, .225), (-10, 0, 0), k=.08, flow=(0, -.05, -1))
    s.cone('core', (0, .600, -.02), (0, .590, -.24), .205, .172, .08, sx=.98, flow=(0, -.25, -1))
    s.ell('core', (0, .425, -.05), (.180, .150, .270), k=.07, flow=(0, -.6, -1))
    s.ell('core', (0, .590, -.285), (.160, .172, .165), (-10, 0, 0), k=.06, flow=(0, -.5, -1))
    s.ell('core', (.075, .545, -.385), (.075, .125, .070), k=.05, side=True, flow=(0, -1, -.5))
    # the shield: a plate of gristle over the shoulder
    s.ell('core', (.155, .600, .195), (.072, .205, .135), (-10, 0, 6), k=.06, side=True, flow=(0, -.7, -.8))
    s.cone('core', (.205, .690, .120), (.200, .500, .130), .030, .026, .05, side=True, flow=(0, -.7, -.8))
    for i in range(8):
        s.ell('core', (0, .905-.024*i, .10-.055*i), (.016, .018, .024), k=.04, flow=(0, 0, -1))
    s.cone('core', (0, .610, .180), (0, .595, .345), .218, .172, .08, sx=.98, flow=(0, -.35, -1))
    s.cone('head', (0, .600, .290), (0, .585, .435), .178, .122, .07, sx=.92, flow=(0, -.2, -1))
    # skull: a wedge
    s.ell('head', (0, .612, .455), (.088, .088, .115), (10, 0, 0), k=.05, flow=(0, .15, -1))
    s.cone('head', (0, .572, .480), (0, .462, .690), .078, .0415, .05, sx=1.0, flow=(0, .30, -1))
    s.cone('head', (.030, .560, .560), (.026, .480, .680), .022, .018, .02, side=True, flow=(.2, .3, -1))
    s.ell('head', (.070, .528, .470), (.044, .076, .082), (12, 0, 0), k=.04, side=True, flow=(.3, -.4, -1))
    s.cone('head', (.034, .655, .548), (.074, .628, .528), .0185, .0140, .025, side=True, flow=(.4, .3, -1))
    # lip pushed up by the tusk
    s.ell('head', (.044, .452, .625), (.022, .026, .032), (0, 20, 0), k=.02, side=True, flow=(.4, .2, -1))
    s.ell('head', (0, .447, .713), (.0480, .0430, .0170), (14, 0, 0), k=.010, tissue='nose', wide=.3)
    s.ell('head', (0, .447, .722), (.0385, .0335, .0145), (14, 0, 0), k=.006, tissue='nose', wide=.3)
    s.ell('head', (.0170, .4490, .7365), (.0085, .0105, .0125), k=.007, op=1, side=True)
    s.ell('head', (.0660, .6080, .5520), (.0130, .0085, .0130), (0, -30, -20), k=.012, op=1, side=True)
    s.chain('head', [(.0500, .6130, .5680, .0050), (.0610, .6205, .5590, .0066), (.0710, .6160, .5430, .0058)], .008, side=True, flow=(.5, .3, -1), wide=.4)
    s.chain('head', [(.0510, .6010, .5670, .0042), (.0620, .5965, .5570, .0050), (.0715, .6020, .5420, .0042)], .008, side=True, flow=(.5, -.1, -1), wide=.4)
    s.ell('head', (.098, .728, .405), (.045, .080, .015), (-16, 26, -26), k=.028, side=True, flow=(.35, 1, -.3), wide=.5)
    s.ell('head', (.103, .728, .423), (.031, .060, .013), (-16, 26, -26), k=.012, op=1, side=True)
    s.ell('head', (.158, .775, .405), (.018, .016, .03), (0, 0, 20), k=.007, op=1)
    # jaw
    s.cone('jaw', (.052, .455, .440), (.026, .392, .620), .048, .024, .03, side=True, flow=(.1, -.3, -1))
    s.cone('jaw', (0, .424, .470), (0, .403, .664), .044, .0250, .03, flow=(0, -.3, -1))
    s.cone('jaw', (.020, .428, .500), (.018, .412, .650), .024, .0180, .02, side=True, flow=(.1, -.2, -1))
    s.cone('jaw', (.036, .402, .600), (.058, .404, .630), .019, .017, .02, side=True, flow=(.4, 0, -1))
    # fore leg
    s.cone('frontL0', (.155, .530, .215), (.177, .335, .155), .088, .050, .06, sx=.82, side=True, flow=(0, -1, -.35))
    s.cone('frontL0', (.150, .500, .110), (.176, .330, .115), .070, .032, .06, sx=.80, side=True, flow=(0, -1, -.35))
    s.cone('frontL1', (.177, .320, .138), (.172, .190, .188), .0475, .0290, .03, sx=.90, side=True, flow=(0, -1, -.15))
    s.ell('frontL1', (.171, .178, .1950), (.0290, .032, .0310), k=.02, side=True, flow=(0, -1, -.1))
    s.cone('frontL1', (.171, .170, .1970), (.169, .092, .2190), .0245, .0225, .02, side=True, flow=(0, -1, 0))
    s.ell('frontL1', (.169, .082, .2230), (.0250, .024, .0260), k=.015, side=True, flow=(0, -1, 0))
    s.cone('frontLpaw', (.169, .072, .2280), (.169, .047, .2450), .0225, .0240, .016, side=True, flow=(0, -1, .3))
    for x in (-.0145, .0145):
        s.cone('frontLpaw', (.169+x, .037, .2500), (.169+x*1.1, .0150, .2850), .0165, .0098, .004, sy=1.15, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('frontLpaw', (.169+x, .0155, .2450), (.169+x*1.1, .0110, .2850), .0130, .0080, .004, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('frontL1', (.169+x*1.3, .070, .2020), (.169+x*1.5, .050, .1960), .0085, .0055, .006, side=True, tissue='horn', wide=.25)
    # hind leg
    s.cone('rearL0', (.112, .530, -.245), (.148, .320, -.135), .125, .058, .06, sx=.72, side=True, flow=(0, -1, -.4))
    s.cone('rearL0', (.108, .490, -.330), (.146, .300, -.200), .088, .036, .06, sx=.72, side=True, flow=(0, -1, -.4))
    s.ell('rearL1', (.154, .292, -.120), (.040, .048, .042), k=.03, side=True, flow=(0, -1, -.4))
    s.cone('rearL1', (.154, .285, -.140), (.150, .185, -.225), .0460, .0265, .03, sx=.85, side=True, flow=(0, -.9, -.6))
    s.ell('rearL1', (.150, .176, -.2460), (.0220, .033, .0265), k=.018, side=True, flow=(0, -1, -.3))
    s.cone('rearL1', (.150, .168, -.2400), (.148, .092, -.2350), .0245, .0215, .018, side=True, flow=(0, -1, 0))
    s.ell('rearL1', (.148, .082, -.2320), (.0240, .024, .0260), k=.015, side=True, flow=(0, -1, 0))
    s.cone('rearLpaw', (.148, .072, -.2270), (.148, .047, -.2100), .0220, .0230, .016, side=True, flow=(0, -1, .3))
    for x in (-.0140, .0140):
        s.cone('rearLpaw', (.148+x, .037, -.2050), (.148+x*1.1, .0150, -.1700), .0158, .0095, .004, sy=1.15, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('rearLpaw', (.148+x, .0155, -.2100), (.148+x*1.1, .0110, -.1700), .0125, .0078, .004, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('rearL1', (.148+x*1.3, .070, -.2530), (.148+x*1.5, .050, -.2590), .0080, .0052, .006, side=True, tissue='horn', wide=.25)
    # tail
    s.cone('core', (0, .690, -.395), (0, .690, -.440), .034, .022, .04, flow=(0, -.4, -1))
    s.chain('tail0', [(0, .690, -.435, .0165), (.006, .700, -.468, .0135)], .02)
    s.chain('tail1', [(.006, .700, -.468, .0135), (.022, .675, -.506, .0110), (.034, .610, -.520, .0100), (.036, .555, -.512, .0070)], .02)
    return s.pack()


# ---------------------------------------------------------------- build
from pigment import *
tris, far_tris = 9200, 2200
focus = [((0, .55, .60), .20, 1.9)]
texel = [((0, .55, .58), .22, 1.7)]
soft = {'core': .055, 'head': .060, 'frontL0': .040, 'frontR0': .040, 'rearL0': .040, 'rearR0': .040, 'jaw': .012, 'tail0': .02, 'tail1': .02}
locks, cards, card_gap, coarse = 26000, 2050, .012, 1.5
roll, sag = .5, .16
TUSK = [(.050, .400, .612, .0185), (.082, .402, .640, .0180), (.112, .430, .662, .0155), (.128, .478, .660, .0118), (.122, .528, .636, .0070), (.112, .556, .612, .0018)]
WHET = [(.046, .452, .628, .0125), (.066, .454, .646, .0115), (.080, .476, .652, .0080), (.082, .498, .642, .0025)]
SNAP = TUSK[:4]+[(.127, .492, .655, .0098)]


def tame(P):
    return 1-.7*smooth(P[:, 2], .46, .58)


def extras(s, names):
    from build import Part
    from stag import antlers
    out = []
    for bone_, left, right, n in (('jaw', TUSK, SNAP, 9), ('head', WHET, WHET, 6)):
        v, f, fl = antlers([(left, n, 8)], [(right, n, 8)])
        out.append(Part(v, f, None, bone_, 'horn', fl, 1.5, 'tusk'))
    low = []
    for sx in (-1, 1):
        for i, x in enumerate((.005, .0155)):
            low.append(tooth((sx*x, .404, .664-.004*i), (sx*x*1.05, .424, .684-.004*i), .0055, 4))
    v, f, a = join(low)
    out.append(Part(v, f, None, 'jaw', 'horn', np.tile(V(0, 1, .6), (len(v), 1)), 1.2, 'tooth'))
    return out


def marks(P):
    m = scar(P, [(.22, .74, .22), (.235, .62, .15), (.22, .50, .14)], .011, 1)
    m = np.maximum(m, scar(P, [(.22, .70, .28), (.235, .60, .22)], .008, 2))
    m = np.maximum(m, scar(P, [(-.21, .75, .10), (-.235, .60, .16), (-.215, .47, .20)], .011, 3))
    m = np.maximum(m, scar(P, [(-.02, .600, .59), (-.055, .560, .58), (-.085, .52, .55)], .006, 4))
    d = np.linalg.norm((P-V(.17, .60, -.26))/V(.07, .09, .08), axis=1)+(noise(P, 30, 8, 2)-.5)*1.1
    return np.maximum(m, .8*(1-smooth(d, .7, 1.1)))


def zones(P):
    y, z = P[:, 1], P[:, 2]
    head = smooth(z, .44, .56)*(y > .33)
    leg = 1-smooth(y, .16, .32)
    return head, leg


def pelt(P, N):
    head, leg = zones(P)
    L = .062-.040*head-.040*leg
    W = .0095-.0045*head-.0045*leg
    return np.maximum(L, .012), np.maximum(W, .0030), np.ones(len(P))


def coat(P, N):
    y, z, x = P[:, 1], P[:, 2], np.abs(P[:, 0])
    head, leg = zones(P)
    full = lambda h: np.broadcast_to(hexc(h), P.shape)
    n1, n2 = noise(P, 6, 2, 3), noise(P, 26, 6, 2)
    c = mix(full('#4f4338'), full('#5f5144'), n1)
    back = smooth(y+.10*(n1-.5)-.25*x, .60, .78)*(1-head)
    c = mix(c, full('#2b2521'), back*.8)
    c = mix(c, full('#6b5c4c'), smooth(-N[:, 1], .1, .8)*smooth(y, .25, .35)*.6)
    c = mix(c, full('#4b4037'), head*.8)
    cheek = np.exp(-((z-.50+.4*(.52-y))/.045)**2)*smooth(x, .05, .09)*(y > .4)
    c = mix(c, full('#8b7d69'), cheek*.65)
    c = mix(c, full('#2a2420'), smooth(z, .60, .68)*.6*(y > .3))
    ring = 1-smooth(np.linalg.norm(np.c_[x, y, z]-V(.063, .608, .555), axis=1), .013, .034)
    c = mix(c, full('#1d1816'), ring*.9)
    c = mix(c, full('#2b2521'), leg*.75)
    # wallow: dried pale mud on the belly and elbows
    mud = smooth(.52-y+.22*(n2-.5)+.12*(n1-.5), .0, .16)*smooth(y, .06, .14)
    c = mix(c, full('#6f6252'), mud*.45)
    clot = smooth(n2, .66, .84)*smooth(noise(P, 11, 77, 2), .45, .62)
    c = mix(c, full('#1e1916'), clot*.7)
    return rich(c, 1.35)*(.84+.32*n2)[:, None]


def shade(c):
    P, N = c['P'], c['N']
    head, leg = zones(P)
    depth = .0055-.0032*head-.0030*leg
    body = c['part'] == 'body'
    col, h, r = tissues(c, coat, depth, marks(P)*body, skin='#4e3a33', nose='#2a1d1b', sleek=np.maximum(.75*head, .7*leg), grizzle=.45*(1-leg))
    t = c['part'] == 'tusk'
    if t.any():
        q = np.linalg.norm((P[t]*V(1, 1, 1)-np.c_[np.sign(P[t][:, 0])*.05, np.full(t.sum(), .41), np.full(t.sum(), .615)]), axis=1)/.17
        col[t], h[t], r[t] = ivory(P[t], q, .85, '#c6b691', '#5b4629')
    t = c['part'] == 'tooth'
    if t.any():
        col[t], h[t], r[t] = ivory(P[t], (P[t][:, 1]-.404)/.02, .8, '#a89873', '#5b4629')
    return col, h, r


def mane(P, N):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    head, leg = zones(P)
    ridge = smooth(x, .085, .02)*smooth(N[:, 1], .2, .8)*smooth(z, -.45, -.25)*(1-smooth(z, .50, .56))
    shoulder = np.exp(-((z-.17)/.20)**2)*smooth(y, .42, .58)
    beard = np.exp(-((z-.46)/.07)**2)*smooth(x, .045, .085)*(y < .60)*(y > .38)
    chest = smooth(-N[:, 1]+N[:, 2]*.6, .2, .9)*(z > .1)*(z < .46)*(y < .55)
    tail = (z < -.49)*(y < .66)
    d = .55+3.4*ridge+.9*shoulder+2.2*beard+.7*chest
    d *= smooth(y, .26, .38)*(1-marks(P)*.9)*(1-smooth(z, .50, .545)*(1-ridge))*(1-smooth(y, .69, .71)*smooth(z, .36, .38)*smooth(x, .05, .07))
    d += 14*tail
    L = .056+.095*ridge*smooth(z, -.35, .10)+.022*ridge+.012*shoulder+.018*beard+.030*tail
    W = .021+.008*ridge+.004*beard
    lift = .20+.85*ridge+.10*shoulder+.10*beard
    return L, W, np.maximum(d, 0)+1e-6, lift


def eyes(names):
    from pigment import eyes as make
    m = V(-1, 1, 1)
    c, g = V(.0590, .6080, .5510), V(.72, .06, .69)
    return make(names, [(c, .0118, g, 1.), (c*m, .0118, g*m, 1.)])
