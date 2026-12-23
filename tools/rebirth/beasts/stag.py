"""사슴: a winter stag. The pass's lord (lord.py) is the same animal, forty years older."""
from forge import *

name = 'stag'
bounds = ((-.24, -.01, -.56), (.24, 1.46, .80))


def solids(bones, old=0.):
    """old 0..1: hump, throat, sunken loin and heavier bone of the lord"""
    s = Sculpt(bones)
    s.ell('core', (0, .865, .065), (.122, .190, .270), (3, 0, 0), flow=(0, -.45, -1))
    s.ell('core', (0, .815, .225), (.098+.012*old, .172, .130), (12, 0, 0), k=.05, flow=(0, -1, -.35))
    s.ell('core', (0, 1.015+.020*old, .150), (.056+.010*old, .078+.022*old, .140), (-8, 0, 0), k=.06, flow=(0, -.1, -1))
    s.cone('core', (0, .950-.018*old, -.02), (0, .950-.012*old, -.25), .106, .098, .06, sx=.98, flow=(0, -.15, -1))
    s.cone('core', (0, .800, .02), (0, .868, -.24), .108, .080, .06, flow=(0, -.5, -1))
    s.ell('core', (0, .945, -.305), (.104, .112, .140), (-8, 0, 0), k=.05, flow=(0, -.4, -1))
    s.ell('core', (.052, .895, -.392), (.055, .105, .062), (0, 0, 0), k=.05, side=True, flow=(0, -1, -.4))
    s.ell('core', (.082, 1.015, -.268), (.022, .024, .045), k=.045, side=True, flow=(0, -.4, -1))
    s.ell('core', (.086, .915, .190), (.038, .165, .080), (-16, 0, 0), k=.05, side=True, flow=(0, -.8, -.7))
    for i in range(9):
        s.ell('core', (0, 1.058-.0035*i-.012*old*np.sin(i/8*np.pi), .04-.045*i), (.012, .012+.004*old, .017), k=.026, flow=(0, 0, -1))
    if old:
        for i in range(6):
            z = .15-.055*i
            s.chain('core', [(.052, 1.005, z, .008), (.104, .915, z-.030, .010), (.115, .820, z-.045, .010), (.092, .730+.010*i, z-.035, .007)], .030, side=True, flow=(0, -.45, -1))
    # neck
    s.cone('core', (0, .915, .150), (0, .985, .300), .136, .118, .07, sx=.88, flow=(0, -.4, -1))
    s.cone('head', (0, .965, .245), (0, 1.235, .455), .118+.010*old, .071, .06, sx=.80, flow=(0, -.9, -.5))
    s.cone('head', (0, .880, .300), (0, 1.140, .468), .080+.022*old, .046, .06, sx=.85, flow=(0, -1, -.1))
    # skull
    s.ell('head', (0, 1.283, .497), (.054, .054, .080), (28, 0, 0), k=.04, flow=(0, .5, -1))
    s.cone('head', (0, 1.262, .535), (0, 1.168, .705), .047, .0285, .035, sx=.90, flow=(0, .42, -1))
    s.ell('head', (.035, 1.218, .540), (.022, .046, .062), (24, 0, 0), k=.028, side=True, flow=(.2, .1, -1))
    s.cone('head', (.030, 1.300, .545), (.050, 1.276, .553), .0125, .0095, .02, side=True, flow=(.3, .4, -1))
    s.cone('head', (.016, 1.166, .690), (.011, 1.148, .722), .0225, .0170, .02, side=True, flow=(.1, .3, -1))
    s.ell('head', (0, 1.166, .733), (.0225, .0185, .0150), (30, 0, 0), k=.008, tissue='nose', wide=.3)
    s.ell('head', (.0125, 1.166, .746), (.0055, .0070, .008), (0, 0, 20), k=.005, op=1, side=True)
    # the gland before the eye, the eye itself
    s.cone('head', (.043, 1.238, .597), (.036, 1.222, .620), .0045, .0030, .012, op=1, side=True)
    s.ell('head', (.054, 1.2585, .573), (.013, .0105, .0165), (0, -18, 0), k=.012, op=1, side=True)
    s.chain('head', [(.0405, 1.2660, .5905, .0045), (.0500, 1.2720, .5770, .0060), (.0530, 1.2660, .5600, .0050)], .007, side=True, flow=(.5, .3, -1), wide=.4)
    s.chain('head', [(.0410, 1.2520, .5905, .0036), (.0500, 1.2465, .5770, .0042), (.0535, 1.2510, .5610, .0036)], .007, side=True, flow=(.5, -.1, -1), wide=.4)
    # ears, one notched
    s.ell('head', (.112, 1.338, .448), (.066, .031, .012), (0, 28, 18), k=.022, side=True, flow=(1, .35, -.25), wide=.5)
    s.ell('head', (.116, 1.341, .463), (.050, .021, .011), (0, 28, 18), k=.010, op=1, side=True)
    s.ell('head', (.160, 1.372, .43), (.016, .016, .03), k=.006, op=1)
    s.cone('head', (.031, 1.318, .478), (.037, 1.362, .466), .0205+.004*old, .0185+.005*old, .018, side=True, flow=(0, 1, -.2))
    # jaw
    s.cone('jaw', (.026, 1.198, .520), (.013, 1.134, .660), .0230, .0135, .02, side=True, flow=(0, .3, -1))
    s.cone('jaw', (0, 1.140, .640), (0, 1.124, .700), .0190, .0145, .02, flow=(0, .3, -1))
    # fore leg
    s.ell('frontL0', (.104, .850, .230), (.044, .135, .085), (-10, 0, 0), k=.05, side=True, flow=(0, -1, -.45))
    s.cone('frontL0', (.110, .825, .235), (.131, .535, .168), .056, .0315, .05, sx=.76, side=True, flow=(0, -1, -.35))
    s.cone('frontL0', (.104, .800, .140), (.130, .545, .130), .050, .0190, .05, sx=.72, side=True, flow=(0, -1, -.35))
    s.cone('frontL1', (.133, .520, .156), (.135, .305, .214), .0335, .0180, .025, sx=.85, side=True, flow=(0, -1, -.15))
    s.ell('frontL1', (.135, .288, .2205), (.0195, .036, .0215), k=.018, side=True, flow=(0, -1, -.1))
    s.cone('frontL1', (.135, .272, .2215), (.134, .118, .2480), .0150, .0135, .02, side=True, flow=(0, -1, 0))
    s.cone('frontL1', (.135, .262, .2045), (.134, .125, .2330), .0065, .0065, .014, side=True, flow=(0, -1, 0))
    s.ell('frontL1', (.134, .104, .2500), (.0165, .022, .0200), k=.014, side=True, flow=(0, -1, 0))
    s.cone('frontLpaw', (.134, .098, .2520), (.134, .056, .2760), .0145, .0165, .016, side=True, flow=(0, -1, .3))
    for x in (-.0112, .0112):
        s.cone('frontLpaw', (.134+x, .047, .2790), (.134+x*1.05, .0165, .3150), .0135, .0085, .004, sy=1.1, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('frontLpaw', (.134+x, .0165, .2790), (.134+x*1.05, .0120, .3150), .0100, .0065, .004, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.ell('frontL1', (.134+x, .090, .2290), (.0052, .0085, .0060), k=.006, side=True, tissue='horn', wide=.25)
    # hind leg
    s.cone('rearL0', (.078, .905, -.275), (.110, .565, -.125), .102, .049, .05, sx=.60, side=True, flow=(0, -1, -.4))
    s.cone('rearL0', (.078, .850, -.355), (.112, .540, -.210), .078, .027, .05, sx=.60, side=True, flow=(0, -1, -.4))
    s.ell('rearL1', (.119, .505, -.098), (.030, .045, .036), k=.03, side=True, flow=(0, -1, -.5))
    s.cone('rearL1', (.119, .495, -.125), (.124, .325, -.302), .0385, .0170, .03, sx=.78, side=True, flow=(0, -.8, -.7))
    s.cone('rearL1', (.118, .480, -.190), (.124, .335, -.330), .0220, .0085, .02, sx=.7, side=True, flow=(0, -.8, -.7))
    s.ell('rearL1', (.124, .312, -.331), (.0148, .032, .0210), k=.014, side=True, flow=(0, -1, -.3))
    s.cone('rearL1', (.124, .300, -.322), (.125, .118, -.298), .0178, .0140, .016, side=True, flow=(0, -1, -.05))
    s.ell('rearL1', (.125, .104, -.296), (.0165, .022, .0200), k=.014, side=True, flow=(0, -1, 0))
    s.cone('rearLpaw', (.125, .098, -.294), (.125, .056, -.270), .0145, .0165, .016, side=True, flow=(0, -1, .3))
    for x in (-.0112, .0112):
        s.cone('rearLpaw', (.125+x, .047, -.267), (.125+x*1.05, .0165, -.231), .0135, .0085, .004, sy=1.1, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.cone('rearLpaw', (.125+x, .0165, -.267), (.125+x*1.05, .0120, -.231), .0100, .0065, .004, side=True, tissue='horn', flow=(0, -1, .6), wide=.25)
        s.ell('rearL1', (.125+x, .090, -.317), (.0052, .0085, .0060), k=.006, side=True, tissue='horn', wide=.25)
    s.cone('core', (0, .990, -.395), (0, .965, -.440), .040, .030, .04, flow=(0, -.6, -1))
    s.chain('tail0', [(0, .965, -.435, .026), (0, .915, -.468, .022)], .03, flow=(0, -1, -.3))
    s.chain('tail1', [(0, .915, -.468, .022), (0, .855, -.480, .010)], .03, flow=(0, -1, -.1))
    return s.pack()


# ---------------------------------------------------------------- antlers
def beam(rows, n):
    return bend(rows, n)


def rack():
    """(path with radius, samples, sides) for the left side; the right is mirrored, less one tine"""
    main = [(.036, 1.352, .468, .0195), (.066, 1.415, .428, .0175), (.140, 1.500, .392, .0150), (.235, 1.575, .398, .0130), (.318, 1.672, .425, .0100), (.372, 1.812, .452, .0030)]
    brow = [(.050, 1.385, .450, .0120), (.068, 1.415, .510, .0105), (.082, 1.500, .556, .0028)]
    tray = [(.168, 1.522, .392, .0110), (.196, 1.572, .462, .0095), (.206, 1.668, .502, .0028)]
    fork = [(.292, 1.640, .416, .0095), (.268, 1.712, .388, .0080), (.262, 1.800, .386, .0028)]
    return [(main, 13, 7), (brow, 6, 6), (tray, 6, 6), (fork, 6, 6)]


def antlers(left, right):
    """tubes of both sides; rows of (path, samples, sides)"""
    vs, fs, fl, k = [], [], [], 0
    for sx, rows in ((1, left), (-1, right)):
        for path, n, seg in rows:
            p = beam(path, n)
            p[:, 0] *= sx
            v, f, _ = tube(p, seg)
            t = unit(np.gradient(p[:, :3], axis=0))
            flow = np.r_[np.repeat(t, seg, 0), t[-1:]]
            c = (v[f[:, 1]]-v[f[:, 0]], v[f[:, 2]]-v[f[:, 0]])
            mid = v[f].mean(1)
            axis = p[cKDTree(p[:, :3]).query(mid)[1], :3]
            if ((np.cross(*c)*(mid-axis)).sum(1)).mean() < 0:
                f = f[:, ::-1]
            vs.append(v); fs.append(f+k); fl.append(flow); k += len(v)
    return np.concatenate(vs), np.concatenate(fs), np.concatenate(fl)


# ---------------------------------------------------------------- build
from pigment import *
tris, far_tris = 9600, 2400
focus = [((0, 1.25, .58), .17, 2.1)]
soft = {'core': .045, 'head': .075, 'frontL0': .034, 'frontR0': .034, 'rearL0': .034, 'rearR0': .034, 'jaw': .010, 'tail0': .03, 'tail1': .03}
locks, cards, card_gap = 30000, 1250, .012
cowlick = 22
EYES = [((.0485, 1.2585, .5715), .0128, (.90, .02, .42), 1.), ((-.0485, 1.2585, .5715), .0128, (-.90, .02, .42), 1.)]


texel = [((0, 1.24, .58), .20, 1.9)]


def tame(P):
    return 1-.8*smooth(P[:, 1], 1.14, 1.24)


def extras(s, names):
    from build import Part
    left = rack()
    right = [left[0], left[1], left[3], (np.array([left[2][0][0], [.188, 1.562, .444, .0098], [.193, 1.590, .468, .0085]]), 4, 6)]
    v, f, fl = antlers(left, right)
    return [Part(v, f, None, 'head', 'horn', fl, 1.1, 'antler')]


def marks(P):
    m = scar(P, [(.10, 1.00, .10), (.125, .90, .03), (.120, .80, -.01)], .008, 1)
    m = np.maximum(m, scar(P, [(.10, .97, .16), (.125, .87, .10)], .0055, 2))
    return np.maximum(m, scar(P, [(-.09, 1.0, -.22), (-.115, .88, -.28), (-.115, .78, -.30)], .007, 3))


def zones(P, N):
    y, z, x = P[:, 1], P[:, 2], np.abs(P[:, 0])
    # height above a line that runs along the neck: 1 on the head
    head = smooth(y+.55*(z-.5), 1.17, 1.27)*(z > .36)
    leg = 1-smooth(y, .40, .62)
    throat = smooth(z-.42*(y-.80), .20, .30)*smooth(y, .70, .84)*(1-head)
    neck = smooth(y+.6*z, 1.12, 1.26)*(1-head)*(z > .1)
    return head, leg, throat, neck


def pelt(P, N):
    head, leg, throat, neck = zones(P, N)
    L = .030+.036*throat+.012*neck-.016*head-.014*leg
    W = .0070+.0045*throat+.002*neck-.0030*head-.0028*leg
    return np.maximum(L, .009), np.maximum(W, .0028), np.ones(len(P))


def coat(P, N):
    y, z, x = P[:, 1], P[:, 2], np.abs(P[:, 0])
    head, leg, throat, neck = zones(P, N)
    full = lambda h: np.broadcast_to(hexc(h), P.shape)
    n1, n2 = noise(P, 6, 2, 3), noise(P, 30, 6, 2)
    c = mix(full('#7c7060'), full('#8d8370'), n1)
    back = smooth(y-.05*np.abs(x)*10+.06*(n1-.5), .96, 1.05)*(1-head)
    c = mix(c, full('#4d443a'), back*.75)
    c = mix(c, full('#453b32'), np.clip(throat*.80+neck*.30, 0, 1))
    belly = smooth(-N[:, 1], .1, .7)*smooth(y, .55, .7)*(z < .24)
    c = mix(c, full('#a79c87'), belly*.8)
    # winter leaves only a ghost of the spots
    for r, (y0, bend_) in enumerate(((1.005, .0), (.955, .02), (.905, .05))):
        for k in range(9):
            q = V(0, y0-bend_*np.cos(k*.4)+.008*np.sin(k*2.3+r), .15-.062*k-.02*(r % 2))
            d = np.hypot(y-q[1], z-q[2])+(n2-.5)*.008
            c = mix(c, full('#b9b09c'), (1-smooth(d, .007, .0145))*.62)
    rump = (1-smooth(np.linalg.norm((np.c_[x, y, z]-V(.02, .93, -.47))/V(.085, .12, .085), axis=1)+(n2-.5)*.25, .75, 1.05))
    edge = np.exp(-((np.linalg.norm((np.c_[x, y, z]-V(.02, .93, -.47))/V(.085, .12, .085), axis=1)-1.12)/.14)**2)*(z < -.33)*(y > .75)
    c = mix(c, full('#c3bba9'), rump*.85)
    c = mix(c, full('#2f2822'), edge*.6)
    c = mix(c, full('#847a69'), head*.75)
    brow = smooth(y+.55*(z-.55), 1.262, 1.285)*head
    c = mix(c, full('#5a5046'), brow*.6)
    muzzle = smooth(z-.35*(1.16-y), .665, .70)*(y > 1.08)
    c = mix(c, full('#3a322d'), np.exp(-((z-.694-.35*(1.16-y))/.014)**2)*(y > 1.1)*.7)
    c = mix(c, full('#a69c8a'), smooth(z-.35*(1.16-y), .705, .72)*(y > 1.08)*(y < 1.152)*.9)
    ring = 1-smooth(np.linalg.norm((np.c_[x, y, z]-V(.050, 1.2585, .575))/V(1, .8, 1.15), axis=1), .013, .032)
    c = mix(c, full('#241e1b'), ring*.9)
    ear = smooth(x, .06, .09)*(y > 1.29)
    c = mix(c, full('#6b5f52'), ear*.8)
    c = mix(c, full('#6d6152'), leg*.7)
    c = mix(c, full('#3a322a'), (1-smooth(y+.08*(n2-.5), .03, .17))*.75)
    return rich(c, 1.6)*(.88+.24*n2)[:, None]


def shade(c):
    P, N = c['P'], c['N']
    head, leg, throat, neck = zones(P, N)
    depth = .0022+.0036*throat+.0010*neck-.0009*head-.0009*leg
    body = c['part'] == 'body'
    # inside the ears and the seam of the lips
    c['tissue'][:, 3] = np.maximum(c['tissue'][:, 3], 0)
    col, h, r = tissues(c, coat, depth, marks(P)*body, skin='#5a4038', sleek=np.clip(.85-.8*throat-.3*neck, 0, 1))
    t = c['part'] == 'antler'
    if t.any():
        col[t], h[t], r[t] = bone(c, t)
    return col, h, r


def bone(c, t, tip='#b5a78c', root='#4d4133', moss=0.):
    """old antler: dark and pearled at the burr, rubbed pale at the points"""
    P, f = c['P'][t], c['fine'][t]
    d = np.linalg.norm(P-V(0, 1.34, .47)*V(1, 1, 1), axis=1)
    g = noise(P, 55, 21, 2)
    pearl = noise(P, 190, 22, 2)
    a = smooth(d+(g-.5)*.16, .10, .55)
    full = lambda h: np.broadcast_to(hexc(h), P.shape)
    col = mix(full(root), full(tip), a)*(.62+.45*f+.30*pearl)[:, None]
    height = .0016*f*(1-.5*a)+.0022*smooth(pearl, .55, .8)*(1-smooth(d, .05, .28))
    rough = .62-.18*a+.15*g
    if moss:
        m = np.clip(smooth(c['N'][t][:, 1]+(noise(P, 24, 23, 3)-.5)*1.6, .15, .75)*moss*(1-.7*a), 0, 1)
        q = noise(P, 260, 24, 2)
        col = mix(col, full('#3c4527')*(.45+1.1*q)[:, None], m)
        height = height+m*.0024*q
        rough = rough*(1-m)+m*.95
    return col, height, rough


def mane(P, N):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    head, leg, throat, neck = zones(P, N)
    spine = smooth(y, 1.03, 1.06)*smooth(x, .05, .015)*(z < .22)*(1-head)
    crest = smooth(-N[:, 2]*.6+N[:, 1], .5, .9)*neck
    rump = smooth(-z, .38, .43)*smooth(y, .72, .84)
    tail = smooth(-z, .445, .46)*(y < .97)
    belly = smooth(-N[:, 1], .4, .9)*(y > .6)*(z < .3)
    flank = .10*(1-leg)*(1-head)
    d = flank+2.2*throat+1.0*neck+.8*spine+1.2*crest+.55*rump+2.5*tail+.5*belly
    d *= (1-head)*(1-marks(P))*smooth(y, .50, .68)
    hock = np.exp(-((y-.31)/.06)**2)*smooth(-N[:, 2], .3, .8)*(z < -.25)
    d += .5*hock
    L = .036+.075*throat+.022*neck+.016*spine+.020*crest+.030*tail+.016*rump-.008*hock
    W = .019+.012*throat+.005*neck+.006*tail-.004*hock
    lift = .16+.12*throat+.26*spine+.18*crest+.12*tail
    return L, W, np.maximum(d, 0)+1e-6, lift


def eyes(names):
    from pigment import eyes as make
    return make(names, [(V(c), r, V(g), k) for c, r, g, k in EYES])
