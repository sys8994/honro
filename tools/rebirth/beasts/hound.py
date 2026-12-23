"""산개: a gaunt mountain dog, high at the shoulder, held together by something else."""
from forge import *

name = 'hound'
bounds = ((-.30, -.01, -.78), (.30, 1.06, .82))


def solids(bones):
    s = Sculpt(bones)
    # trunk
    s.ell('core', (0, .685, .13), (.132, .185, .27), (4, 0, 0), flow=(0, -.45, -1))
    s.ell('core', (0, .625, .27), (.100, .145, .125), (10, 0, 0), k=.05, flow=(0, -1, -.35))
    s.ell('core', (0, .845, .165), (.072, .085, .150), (-6, 0, 0), k=.05, flow=(0, -.1, -1))
    s.cone('core', (0, .775, .02), (0, .765, -.25), .094, .082, .06, flow=(0, -.15, -1))
    s.cone('core', (0, .625, .02), (0, .70, -.23), .098, .058, .06, flow=(0, -.5, -1))
    s.ell('core', (0, .745, -.30), (.092, .088, .125), (-14, 0, 0), k=.05, flow=(0, -.5, -1))
    s.ell('core', (.072, .815, -.262), (.026, .026, .040), k=.04, side=True, flow=(0, -.4, -1))
    s.ell('core', (.090, .785, .195), (.040, .150, .080), (-22, 0, 0), k=.05, side=True, flow=(0, -.8, -.7))
    # the spine shows
    for i in range(10):
        z = .06-.045*i
        y = .868-.0*i + (-.0125*i if i < 5 else -.0625-.002*(i-5))
        s.ell('core', (0, y, z), (.014, .016, .017), k=.022, flow=(0, 0, -1))
    # so do the ribs
    for i in range(7):
        z = .22-.052*i
        m = 1-.055*i
        s.chain('core', [(.050*m, .825, z, .008), (.108*m, .745, z-.030, .010), (.120*m, .655, z-.046, .010), (.098*m, .575+.010*i, z-.036, .007)], .030, side=True, flow=(0, -.45, -1))
    # neck, carried low
    s.cone('core', (0, .765, .14), (0, .785, .31), .135, .112, .07, flow=(0, -.3, -1))
    s.cone('head', (0, .785, .28), (0, .800, .47), .116, .082, .06, sx=.84, flow=(0, -.35, -1))
    s.cone('head', (0, .690, .30), (0, .735, .47), .070, .052, .06, sx=.9, flow=(0, -.7, -1))
    # skull
    s.ell('head', (0, .826, .500), (.076, .070, .095), k=.05, flow=(0, .12, -1))
    s.ell('head', (.056, .782, .515), (.034, .043, .062), k=.03, side=True, flow=(.25, -.45, -1))
    s.cone('head', (.020, .860, .578), (.070, .846, .548), .0195, .0150, .022, side=True, flow=(.35, .3, -1))
    s.cone('head', (0, .797, .560), (0, .751, .728), .049, .0325, .024, sx=1.04, flow=(0, .22, -1))
    s.cone('head', (.028, .770, .570), (.020, .731, .722), .031, .0225, .018, side=True, flow=(.12, -.25, -1))
    # lips drawn back: the muzzle wrinkles
    for i in range(4):
        z = .690-.021*i
        s.cone('head', (.024+.004*i, .782+.009*i, z), (.044+.0035*i, .756+.006*i, z-.012), .0050, .0062, .010, side=True, flow=(.15, .1, -1))
    s.cone('head', (.034, .795, .600), (.020, .775, .690), .012, .006, .02, side=True, flow=(.2, 0, -1))
    s.ell('head', (0, .760, .756), (.0265, .0205, .018), k=.008, tissue='nose', wide=.3)
    s.ell('head', (.0125, .756, .775), (.0058, .0048, .008), k=.005, op=1, side=True)
    s.cone('head', (0, .725, .76), (0, .750, .778), .0025, .0025, .003, op=1)
    # eye
    s.ell('head', (.052, .8195, .590), (.017, .0100, .0165), (0, 0, -16), k=.012, op=1, side=True)
    s.chain('head', [(.034, .8215, .6035, .0050), (.0475, .8320, .5990, .0062), (.0605, .8290, .5830, .0056)], .007, side=True, flow=(.6, .1, -1), wide=.4)
    s.chain('head', [(.036, .8145, .6030, .0040), (.0500, .8080, .5960, .0046), (.0610, .8130, .5820, .0040)], .007, side=True, flow=(.6, -.1, -1), wide=.4)
    # ears: laid back, one torn
    s.ell('head', (.066, .915, .462), (.032, .078, .013), (-26, 24, -14), k=.020, side=True, flow=(.15, 1, -.35), wide=.5)
    s.ell('head', (.070, .912, .478), (.021, .058, .010), (-26, 24, -14), k=.010, op=1, side=True)
    s.ell('head', (-.088, .985, .43), (.022, .030, .03), k=.006, op=1)
    # jaw
    s.cone('jaw', (.044, .728, .470), (.024, .666, .645), .031, .0190, .02, side=True, flow=(.1, -.4, -1))
    s.cone('jaw', (0, .690, .480), (0, .662, .692), .031, .0195, .02, flow=(0, -.4, -1))
    s.cone('jaw', (0, .694, .555), (0, .686, .688), .017, .011, .006, sx=1.35, tissue='mouth', wide=.3)
    # fore leg
    s.ell('frontL0', (.112, .690, .245), (.050, .120, .078), (-12, 0, 0), k=.05, side=True, flow=(0, -1, -.45))
    s.cone('frontL0', (.118, .660, .255), (.138, .430, .172), .057, .040, .05, sx=.80, side=True, flow=(0, -1, -.35))
    s.cone('frontL0', (.110, .640, .150), (.138, .425, .135), .050, .024, .05, sx=.75, side=True, flow=(0, -1, -.35))
    s.cone('frontL1', (.140, .410, .162), (.150, .165, .222), .040, .0215, .025, sx=.86, side=True, flow=(0, -1, -.18))
    s.cone('frontL1', (.140, .400, .130), (.148, .230, .190), .024, .012, .02, side=True, flow=(0, -1, -.2))
    s.ell('frontL1', (.150, .158, .228), (.0235, .030, .027), k=.02, side=True, flow=(0, -1, -.1))
    s.cone('frontL1', (.151, .150, .228), (.152, .066, .262), .0205, .0225, .02, side=True, flow=(0, -1, 0))
    s.ell('frontLpaw', (.152, .043, .287), (.037, .033, .050), k=.02, side=True, flow=(0, -.6, .8))
    for x, z in ((-.030, .322), (-.0105, .342), (.0115, .342), (.031, .322)):
        s.ell('frontLpaw', (.152+x, .024, z), (.0128, .0205, .026), k=.009, side=True, flow=(0, -.4, 1))
        s.cone('frontLpaw', (.152+x*1.05, .024, z+.018), (.152+x*1.12, .008, z+.043), .0062, .0018, .004, side=True, tissue='horn', wide=.3)
    # hind leg
    s.cone('rearL0', (.092, .690, -.255), (.146, .440, -.098), .092, .050, .05, sx=.62, side=True, flow=(0, -1, -.4))
    s.cone('rearL0', (.092, .660, -.325), (.146, .420, -.180), .066, .030, .05, sx=.62, side=True, flow=(0, -1, -.5))
    s.ell('rearL1', (.155, .412, -.082), (.034, .046, .040), k=.03, side=True, flow=(0, -1, -.5))
    s.cone('rearL1', (.155, .405, -.110), (.160, .235, -.278), .044, .0205, .03, sx=.80, side=True, flow=(0, -.8, -.7))
    s.cone('rearL1', (.152, .400, -.165), (.160, .245, -.300), .032, .0105, .02, sx=.7, side=True, flow=(0, -.8, -.7))
    s.ell('rearL1', (.161, .232, -.303), (.0165, .028, .021), k=.014, side=True, flow=(0, -1, -.4))
    s.cone('rearL1', (.161, .222, -.292), (.163, .070, -.262), .0205, .0195, .016, side=True, flow=(0, -1, -.05))
    s.ell('rearLpaw', (.163, .040, -.232), (.034, .030, .048), k=.02, side=True, flow=(0, -.6, .8))
    for x, z in ((-.027, -.200), (-.0095, -.181), (.0105, -.181), (.028, -.200)):
        s.ell('rearLpaw', (.163+x, .022, z), (.0118, .0190, .025), k=.009, side=True, flow=(0, -.4, 1))
        s.cone('rearLpaw', (.163+x*1.05, .022, z+.017), (.163+x*1.12, .007, z+.039), .0058, .0018, .004, side=True, tissue='horn', wide=.3)
    # a stiff dead tail
    s.cone('core', (0, .765, -.36), (0, .752, -.40), .046, .038, .04, flow=(0, -.3, -1))
    s.chain('tail0', [(0, .755, -.390, .036), (0, .715, -.470, .032), (.004, .655, -.545, .030)], .03)
    s.chain('tail1', [(.004, .655, -.545, .030), (.012, .545, -.625, .027), (.022, .430, -.668, .020), (.030, .345, -.675, .008)], .03)
    return s.pack()


# ---------------------------------------------------------------- build
from pigment import *
tris, far_tris = 10500, 2300
soft = {'core': .040, 'head': .050, 'frontL0': .034, 'frontR0': .034, 'rearL0': .034, 'rearR0': .034, 'jaw': .010, 'tail0': .03, 'tail1': .03}
locks, cards, card_gap = 26000, 1750, .012
EYE = ((.0465, .8190, .5835), .0142, (.62, .04, .78))


focus = [((0, .80, .60), .17, 2.3)]


texel = [((0, .80, .60), .20, 1.9)]


def tame(P):
    return 1-.75*smooth(P[:, 2], .46, .56)


def extras(s, names):
    from build import Part
    out = []
    top, low = [], []
    for sx in (-1, 1):
        top.append(tooth((sx*.0215, .737, .722), (sx*.0240, .694, .728), .0058))
        low.append(tooth((sx*.0165, .678, .694), (sx*.0190, .717, .705), .0052, bow=-.1))
        for i, x in enumerate((.004, .0115)):
            top.append(tooth((sx*x, .738, .743-.004*i), (sx*x, .7235, .747-.004*i), .0032, 4))
            low.append(tooth((sx*x*.85, .680, .706-.003*i), (sx*x*.85, .693, .708-.003*i), .0030, 4))
        for i in range(5):
            z = .695-.026*i
            y = .738+(.695-z)*.30
            top.append(tooth((sx*(.0235+.0021*i), y, z), (sx*(.0250+.0021*i), y-.017-.004*(i == 2), z), .0062, 4))
            low.append(tooth((sx*(.0175+.0037*i), .683+.0092*i, z-.012), (sx*(.0185+.0037*i), .697+.0092*i, z-.012), .0056, 4))
    for bone, t in (('head', top), ('jaw', low)):
        v, f, a = join(t)
        p = Part(v, f, None, bone, 'horn', np.tile(V(0, -1, 0), (len(v), 1)), 1.6, 'tooth')
        out.append(p)
    return out


def marks(P):
    """old wounds, and one patch where the coat has gone"""
    m = scar(P, [(.13, .80, .22), (.145, .71, .15), (.140, .62, .12)], .0085, 1)
    m = np.maximum(m, scar(P, [(.13, .77, .28), (.15, .68, .20)], .006, 2))
    m = np.maximum(m, scar(P, [(-.02, .800, .66), (-.05, .775, .60), (-.075, .745, .55)], .0045, 3))
    m = np.maximum(m, scar(P, [(-.10, .74, -.22), (-.13, .63, -.26), (-.135, .56, -.24)], .008, 4))
    d = np.linalg.norm((P-V(-.11, .70, -.30))/V(.06, .075, .07), axis=1)+(noise(P, 38, 8, 2)-.5)*1.1
    return np.maximum(m, .85*(1-smooth(d, .7, 1.1)))


def pelt(P, N):
    """length, width, density of the painted locks"""
    y, z = P[:, 1], P[:, 2]
    head = smooth(z, .43, .55)*(y > .5)
    leg = 1-smooth(y, .30, .50)
    ruff = smooth(z, .10, .30)*(1-head)*smooth(y, .5, .62)
    L = .046+.022*ruff-.033*head-.026*leg
    W = .0105+.004*ruff-.0062*head-.0050*leg
    return np.maximum(L, .010), np.maximum(W, .0032), np.ones(len(P))


def coat(P, N):
    y, z, x = P[:, 1], P[:, 2], np.abs(P[:, 0])
    n1, n2 = noise(P, 7, 2, 3), noise(P, 26, 6, 2)
    c = mix(np.broadcast_to(hexc('#7d6b52'), P.shape), np.broadcast_to(hexc('#8f8168'), P.shape), n1)
    back = smooth(y+.10*(n1-.5)-.10*x, .74, .84)*(1-smooth(z, .42, .55))
    c = mix(c, np.broadcast_to(hexc('#40372f'), P.shape), back*.82)
    belly = smooth(-N[:, 1], .15, .75)*smooth(y, .40, .5)
    c = mix(c, np.broadcast_to(hexc('#a09379'), P.shape), belly*.7)
    face = smooth(z, .47, .56)*smooth(y, .5, .6)
    c = mix(c, np.broadcast_to(hexc('#83775f'), P.shape), face*.66)
    bridge = smooth(z, .60, .72)*smooth(y, .70, .76)
    c = mix(c, np.broadcast_to(hexc('#37302b'), P.shape), bridge*.85)
    ring = 1-smooth(np.linalg.norm((np.c_[x, y, z]-V(.050, .820, .583))/V(1, 1, 1.25), axis=1), .018, .046)
    c = mix(c, np.broadcast_to(hexc('#231d1a'), P.shape), ring*.9)
    ear = smooth(y, .90, .97)*smooth(z, .38, .42)*(1-smooth(z, .5, .52))
    c = mix(c, np.broadcast_to(hexc('#3a302a'), P.shape), ear*.7)
    leg = 1-smooth(y+.08*(n1-.5), .10, .34)
    c = mix(c, np.broadcast_to(hexc('#4a4036'), P.shape), leg*.75)
    mud = (1-smooth(y+.10*(n2-.5), .03, .15))
    c = mix(c, np.broadcast_to(hexc('#2c251e'), P.shape), mud*.8)
    clot = smooth(n2, .66, .84)*smooth(noise(P, 11, 77, 2), .45, .62)
    c = mix(c, np.broadcast_to(hexc('#29211b'), P.shape), clot*.75)
    return rich(c, 1.45)*(.80+.40*n2)[:, None]


def shade(c):
    P, N = c['P'], c['N']
    z, y = P[:, 2], P[:, 1]
    head = smooth(z, .43, .55)*(y > .5)
    leg = 1-smooth(y, .30, .50)
    depth = .0052-.0036*head-.0030*leg
    bare = marks(P)
    # gums and palate face the gap of the open mouth
    gap = smooth(z, .53, .57)*(np.abs(P[:, 0]) < .034)
    upper = gap*smooth(-N[:, 1], .55, .8)*(y > .705)*(y < .765)
    under = gap*smooth(N[:, 1], .55, .8)*(y < .715)*(y > .645)
    c['tissue'][:, 3] = np.maximum(c['tissue'][:, 3], np.maximum(upper, under)*(c['part'] == 'body'))
    c['tissue'][:, 0] *= 1-np.maximum(upper, under)
    col, h, r = tissues(c, coat, depth, bare*(1-c['tissue'][:, 3]), skin='#5a4038', sleek=np.maximum(head, .8*leg))
    t = c['part'] == 'tooth'
    if t.any():
        q = np.clip(np.where(y[t] > .705, (.738-y[t])/.04, (y[t]-.683)/.035), 0, 1)
        col[t], h[t], r[t] = ivory(P[t], q, .7, '#c9ba98', '#6b5434')
    return col, h, r


def mane(P, N):
    """fur cards: length, width, density, lift off the skin"""
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    head = smooth(z, .50, .54)*(y > .55)
    neck = np.exp(-((z-.30)/.17)**2)*smooth(y, .56, .66)
    spine = smooth(y, .80, .87)*smooth(x, .07, .02)*(1-smooth(z, .40, .47))
    chest = smooth(z, .22, .32)*smooth(-N[:, 1]+N[:, 2]*.6, .1, .8)*(y > .45)*(1-head)
    tail = smooth(-z, .40, .47)*(y < .80)
    haunch = smooth(-z, .20, .33)*smooth(y, .50, .60)*(1-tail)
    hock = (y < .52)*(y > .13)*smooth(-N[:, 2], .3, .8)
    belly = smooth(-N[:, 1], .5, .9)*(y > .45)*(z < .3)
    cheek = np.exp(-((z-.455)/.035)**2)*(y > .70)*(y < .87)*smooth(x, .05, .08)
    d = (.30+1.6*neck+1.5*spine+1.3*chest+2.6*tail+.7*haunch+.9*hock+.6*belly+2.*cheek)
    d *= (1-head)*smooth(y, .30, .46)*(1-marks(P))*(1-smooth(y, .87, .89)*smooth(z, .39, .41))
    d += 1.2*hock*(y > .17)*smooth(-N[:, 2], .6, .9)
    L = .058+.040*neck+.034*spine+.042*chest+.055*tail+.012*haunch-.020*hock+.014*belly
    W = .024+.010*neck+.008*chest+.010*tail-.008*hock
    lift = .24+.34*spine+.16*neck+.12*chest+.30*tail
    return L, W, np.maximum(d, 0)+1e-6, lift


def eyes(names):
    from pigment import eyes as make
    c, r, look = EYE
    m = V(-1, 1, 1)
    return make(names, [(V(c), r, V(look), 1.), (V(c)*m, r, V(look)*m, .8)])
