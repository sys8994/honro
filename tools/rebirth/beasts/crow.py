"""까마귀: a mountain raven, tattered. Body from the sculpt, wings and tail feather by feather."""
from forge import *

name = 'crow'
bounds = ((-.68, .05, -.45), (.68, .72, .80))


def solids(bones):
    s = Sculpt(bones)
    s.ell('core', (0, .425, .010), (.108, .118, .235), (-7, 0, 0), flow=(0, -.1, -1))
    s.ell('core', (0, .405, .130), (.104, .118, .140), (-14, 0, 0), k=.05, flow=(0, -.5, -1))
    s.cone('core', (0, .425, -.12), (0, .412, -.330), .092, .040, .06, sy=.8, flow=(0, .05, -1))
    s.ell('core', (.075, .485, .090), (.045, .055, .100), k=.05, side=True, flow=(.3, 0, -1))
    s.cone('core', (0, .455, .170), (0, .530, .300), .092, .066, .06, flow=(0, -.5, -1))
    s.cone('head', (0, .515, .275), (0, .560, .370), .072, .064, .05, flow=(0, -.45, -1))
    s.ell('head', (0, .572, .400), (.056, .055, .078), (6, 0, 0), k=.03, flow=(0, .1, -1))
    s.cone('head', (0, .490, .320), (0, .515, .430), .044, .030, .04, flow=(0, -.8, -.6))
    # bristles over the root of a heavy, hooked bill
    s.chain('head', [(0, .566, .440, .0400), (0, .566, .540, .0330), (0, .552, .635, .0245), (0, .522, .705, .0145), (0, .490, .728, .0050)], .012, flow=(0, .2, -1), tissue='horn', wide=.3, sx=.62)
    s.ell('head', (0, .590, .470), (.026, .018, .055), (12, 0, 0), k=.015, flow=(0, .2, 1), wide=.6)
    s.chain('jaw' if 'jaw' in bones else 'head', [(0, .528, .445, .0270), (0, .522, .540, .0195), (0, .513, .630, .0125), (0, .502, .690, .0050)], .008, flow=(0, .2, -1), tissue='horn', wide=.3, sx=.66)
    s.cone('head', (-.05, .5385, .60), (.05, .5385, .60), .0030, .0030, .004, op=1, tissue='horn')
    s.ell('head', (.0480, .5800, .4250), (.0120, .0110, .0145), k=.010, op=1, side=True)
    s.chain('head', [(.0390, .5880, .4440, .0040), (.0500, .5930, .4290, .0050), (.0510, .5870, .4100, .0044)], .007, side=True, flow=(.5, .3, -1), wide=.4)
    # legs
    s.cone('legL', (.066, .390, -.030), (.086, .270, -.085), .056, .024, .04, side=True, flow=(0, -1, -.3))
    s.cone('legL', (.086, .270, -.085), (.094, .195, -.128), .0150, .0110, .015, side=True, tissue='horn', flow=(0, -1, -.3), wide=.3)
    s.cone('talonL', (.094, .198, -.126), (.096, .150, -.100), .0105, .0095, .010, side=True, tissue='horn', flow=(0, -1, 0), wide=.3)
    for dx, dz, L in ((-.030, .052, 1), (.002, .066, 1.1), (.034, .050, 1), (.002, -.050, .9)):
        a, b = V(.096, .146, -.098), V(dx, -.018, dz)*L
        s.chain('talonL', [(*a, .0092), (*(a+b*.55+V(0, -.004, 0)), .0082), (*(a+b), .0070)], .007, side=True, tissue='horn', flow=b, wide=.3)
        s.chain('talonL', [(*(a+b), .0060), (*(a+b*1.28+V(0, -.012, 0)), .0042), (*(a+b*1.36+V(0, -.036, 0)), .0012)], .004, side=True, tissue='horn', flow=b, wide=.3)
    # arm of the wing
    s.chain('wingL', [(.085, .490, .125, .044), (.215, .516, .150, .034), (.350, .514, .098, .025)], .03, side=True, flow=(.4, 0, -1), sx=1.)
    s.ell('wingL', (.215, .508, .075), (.150, .017, .080), (0, 8, 0), k=.035, side=True, flow=(.25, 0, -1))
    s.chain('tipL', [(.350, .514, .098, .025), (.480, .508, .060, .018), (.620, .500, -.005, .008)], .02, side=True, flow=(.6, 0, -1))
    return s.pack()


# ---------------------------------------------------------------- build
from pigment import *
tris, far_tris = 7600, 1900
focus = [((0, .57, .50), .17, 2.0)]
texel = [((0, .57, .52), .20, 1.7)]
soft = {'core': .035, 'head': .045, 'wingL': .020, 'wingR': .020, 'tipL': .020, 'tipR': .020, 'legL': .015, 'legR': .015, 'talonL': .006, 'talonR': .006, 'tail': .02}
locks, cards, card_gap = 13000, 900, .013
cells = (4, 8)
roll, sag, cowlick = .16, .05, 14


def tame(P):
    return np.ones(len(P))


def extras(s, names):
    return []


def marks(P):
    d = np.linalg.norm((P-V(.05, .52, .27))/V(.05, .040, .050), axis=1)+(noise(P, 40, 8, 2)-.5)*1.2
    m = .9*(1-smooth(d, .7, 1.1))
    return np.maximum(m, scar(P, [(-.030, .610, .47), (-.050, .585, .45), (-.052, .550, .43)], .005, 2))


def zones(P):
    head = smooth(P[:, 2], .33, .40)*(np.abs(P[:, 0]) < .12)
    return head


def pelt(P, N):
    head = zones(P)
    return .034-.018*head, .0165-.0085*head, np.ones(len(P))


def coat(P, N):
    head = zones(P)
    full = lambda h: np.broadcast_to(hexc(h), P.shape)
    n1, n2 = noise(P, 8, 2, 3), noise(P, 34, 6, 2)
    c = mix(full('#202227'), full('#2c2d33'), n1)
    c = mix(c, full('#25202c'), smooth(n2, .5, .8)*.6)
    c = mix(c, full('#3d3833'), smooth(-N[:, 1], .2, .9)*.55)      # sun-bleached, worn below
    c = mix(c, full('#17181d'), head*.6)
    ring = 1-smooth(np.linalg.norm(np.c_[np.abs(P[:, 0]), P[:, 1:]]-V(.048, .580, .427), axis=1), .012, .026)
    c = mix(c, full('#4a4644'), ring*.7)
    return c*(.84+.32*n2)[:, None]


def shade(c):
    P = c['P']
    col, h, r = tissues(c, coat, .0022, marks(P), skin='#565057', horn='#4a4744', horn_dark='#1c1b1c', sleek=.35*zones(P))
    feather = 1-np.maximum(c['tissue'][:, 2], marks(P))
    q = c['lock'][:, 1]
    r = r*(1-feather)+feather*(.74+.14*(1-q))   # the shader reads this as strands
    # the bill: one dark horn, worn pale along the edge, scored lengthwise
    beak = c['tissue'][:, 2]*(P[:, 2] > .4)
    g = noise(P*V(1, 1, .12), 420, 31, 2); wear = smooth(np.abs(P[:, 0]), .012, .0)*smooth(P[:, 2], .55, .72)
    horn = mix(np.broadcast_to(hexc('#1d1c1e'), P.shape), np.broadcast_to(hexc('#57524c'), P.shape), np.clip(.55*wear+.30*smooth(noise(P, 45, 32, 2), .6, .9), 0, 1))*(.75+.5*g)[:, None]
    col, h, r = mix(col, horn, beak), h*(1-beak)+beak*.0006*g, r*(1-beak)+beak*(.34+.16*g)
    return col, h, r


def mane(P, N):
    head = zones(P)
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]
    wing = smooth(x, .13, .18)
    throat = smooth(z, .20, .30)*(N[:, 1] < -.2)*(1-smooth(z, .43, .46))
    leg = (y < .33)
    d = 1.1-.2*wing+1.6*throat+.8*leg
    d *= (1-smooth(z, .435, .455))*(y > .285)*(1-marks(P))*(1-.6*head)*(1-smooth(x, .52, .60))
    L = .060+.030*throat-.022*head-.012*wing-.012*leg
    W = .034-.010*head-.004*throat-.004*wing-.006*leg
    return L, W, np.maximum(d, 0)+1e-6, .07+.10*throat+.05*head


def eyes(names):
    from pigment import eyes as make
    m = V(-1, 1, 1)
    c, g = V(.0420, .5805, .4265), V(.90, .08, .42)
    return make(names, [(c, .0125, g, 1.), (c*m, .0125, g*m, 1.)])


# ---------------------------------------------------------------- flight feathers
def plumes(names, far=False):
    """cards for the wings and tail, appended to the small body feathers"""
    rng = np.random.default_rng(12)
    rows, cols = (2, 2) if far else (4, 3)
    out = dict(v=[], n=[], uv=[], c=[], f=[], j=[], w=[]); count = 0

    def add(p, d, up, L, W, cell, bones, tone=1., droop=.10, camber=.16):
        nonlocal count
        p, d = V(p), unit(V(d)); up = unit(V(up)-d*(V(up) @ d)); side = np.cross(up, d)
        u0 = (cell % 4)/4
        for r in range(rows+1):
            q = r/rows
            for k in range(cols):
                e = k/(cols-1)*2-1
                out['v'].append(p+d*(L*q)+side*(e*W/2)-up*(droop*L*q*q+camber*W*(e*e if cols > 2 else .4)))
                out['n'].append(unit(up+side*e*.35-d*.05+d*2*droop*q))
                out['uv'].append((u0+(.06+.88*(e+1)/2)/4, 1-(cell//4+.004+q*.99)/2))
                out['c'].append(np.array(tone)*(.82+.36*q))
                ks = list(bones.items())+[(names[0], 0.)]*4
                out['j'].append([names.index(b) for b, _ in ks[:4]]); out['w'].append([w for _, w in ks[:4]])
        for r in range(rows):
            for k in range(cols-1):
                a = count+r*cols+k
                out['f'] += [[a, a+1, a+cols], [a+1, a+cols+1, a+cols]]
        count += (rows+1)*cols
    blue, brown, slate = hexc('#282a30'), hexc('#3a342f'), hexc('#1e1f23')
    for sx, S in ((1, 'L'), (-1, 'R')):
        wing, tip = 'wing'+S, 'tip'+S
        flip = lambda a: V(a)*V(sx, 1, 1)
        hue = lambda: (slate+(blue-slate)*rng.random())*(1-.25*(w := rng.random()**3))+brown*.25*w
        arm = bend([(.10, .505, .100), (.215, .520, .115), (.350, .518, .072), (.480, .510, .035), (.620, .500, -.025)], 101)
        at = lambda q: arm[int(np.clip(q, 0, 1)*100)]
        def bones(q):
            t = float(smooth(np.array([q]), .42, .60)[0]); return {wing: 1-t, tip: t}
        # primaries fan from straight back to straight out
        for i in range(10):
            q = i/9
            if (sx, i) in ((-1, 6), (1, 3)):
                continue
            a = np.radians(12+72*q**1.05)
            L = (.42+.20*np.sin(q*2.1))*(.62 if (sx, i) == (1, 7) else 1)*rng.uniform(.95, 1.04)
            p = at(.58+.42*q)+V(0, -.004-.0012*i, 0)
            add(flip(p), flip((np.sin(a), .02+.07*q, -np.cos(a))), (0, 1, 0), L, .100-.022*q, i % 2, {tip: 1.}, hue(), .10, .10)
        for i in range(11):
            q = i/10
            a = np.radians(-4+15*q)
            p = at(.05+.52*q)+V(0, -.002+.0008*i, -.01)
            add(flip(p), flip((np.sin(a), -.01, -np.cos(a))), (0, 1, 0), (.36+.05*q)*rng.uniform(.93, 1.05), .098, 2, bones(.05+.52*q), hue(), .08, .10)
        # coverts, laid like slates
        for i in range(9):
            q = i/8; a = np.radians(14+66*q)
            add(flip(at(.58+.36*q)+V(0, .008, .006)), flip((np.sin(a), .02, -np.cos(a))), (0, 1, 0), .230-.05*q, .072, 2, {tip: 1.}, hue()*1.05, .07, .16)
        for row, (L, W, back, lift) in enumerate(((.215, .082, -.004, .010), (.145, .070, .012, .019), (.095, .056, .032, .026))):
            m = 12+row
            for i in range(m):
                q = i/(m-1); a = np.radians(-2+20*q)
                add(flip(at(.03+(.60+.10*row)*q)+V(0, lift, back)), flip((np.sin(a), -.02, -np.cos(a))), (0, 1, 0), L*rng.uniform(.92, 1.08), W, (2, 5, 4)[row], bones(.03+(.60+.10*row)*q), hue()*(1.05+.07*row), .06, .20)
    # tail: a long wedge
    for i in range(12):
        e = (i-5.5)/5.5
        if i == 8:
            continue
        a = np.radians(24*e)
        add((.030*e, .408-.010*abs(e)+.0015*(6-abs(i-5.5)), -.300), (np.sin(a), -.03, -np.cos(a)), (0, 1, 0), (.545-.11*abs(e)**1.5)*rng.uniform(.95, 1.03), .098, 3, {'tail': 1.}, (slate+(blue-slate)*rng.random()), .05, .10)
    for i in range(7):
        e = (i-3)/3; a = np.radians(16*e)
        add((.036*e, .424, -.235), (np.sin(a), -.05, -np.cos(a)), (0, 1, 0), .20, .080, 5, {'core': .5, 'tail': .5}, blue, .05, .2)
    d = {k: np.array(x) for k, x in out.items()}
    return d


def sheet(path, size=512, coarse=1.):
    """8 cells, tips down: 0,1 primary, 2 secondary, 3 tail, 4..7 body"""
    from PIL import Image
    H, W = size//2, size//4
    big = np.zeros((size, size, 4), np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(float)
    x, y = (xx+.5)/W, (yy+.5)/H
    rng = np.random.default_rng(6)
    grid = lambda a, b, s: noise(np.stack([a.ravel(), b.ravel(), np.full(H*W, s*3.7)], 1), 1., s, 2).reshape(H, W)
    for c in range(8):
        rach = {0: .36, 1: .38, 2: .44, 3: .47}.get(c, .5)+.02*np.sin(y*3+c)
        s = x-rach                                                    # signed, barbs run out and down
        if c < 4:
            top = .10*np.minimum(1, y/.14)+.012
            half = np.where(s < 0, rach-.03, .97-rach)*np.minimum(1, (y/.16)**.7)
            if c < 2:
                half = half*np.where(s < 0, np.where(y > .45, .62+.38*np.exp(-((y-.45)/.05)**2), 1), 1)
            end = 1-np.clip((y-(.90 if c < 2 else .86))/(.095 if c < 2 else .13), 0, 1)**2.2
            half = half*np.sqrt(np.clip(end, 0, 1))
        else:
            half = .46*np.minimum(1, (y/.22)**.8)*np.sqrt(np.clip(1-np.clip((y-.62)/.36, 0, 1)**2, 0, 1))
        slope = .85 if c < 4 else 1.5
        barb = y*H/(5.2 if c < 4 else 4.2)-np.abs(s)*W*slope/(5.2 if c < 4 else 4.2)
        side = np.where(s < 0, 1, 0)
        lane = np.floor(barb+.7*grid(np.abs(s)*5+side*9, y*9, 5+c))
        r = noise(np.stack([lane.ravel()*1.37, side.ravel()*5., np.full(H*W, c*2.)], 1), 3.1, 9).reshape(H, W)
        ragged = half*(1-.10*r-(.30 if c > 3 else .12)*np.maximum(0, r-.62)*2.2)
        a = np.clip((ragged-np.abs(s))*W*.8+.5, 0, 1)
        # barbs that have come unzipped
        slit = noise(np.stack([(np.round(barb/7)).ravel(), side.ravel()*3., np.full(H*W, c*5.)], 1), 2.3, 19).reshape(H, W)
        open_ = np.clip(.5-np.abs(barb/7-np.round(barb/7))*7*(1.1-.7*np.clip(np.abs(s)/np.maximum(half, .02), 0, 1)), 0, 1)
        a *= 1-np.clip(open_*3, 0, 1)*(slit > .60)*(np.abs(s) > half*.35)
        # loose shaft at the root
        a = np.maximum(a*(y > .02), np.clip((.022*(1.1-y)-np.abs(s))*W+.5, 0, 1)*(y < .96)*(half > 0))
        fine = .5+.5*np.sin(barb*2*np.pi)
        q = np.clip(np.abs(s)/np.maximum(half, .02), 0, 1)
        tone = (.62+.20*fine+.36*(r-.5))*(1.02+.22*(s < 0)-.25*q*(s > 0))*(.80+.35*y)
        tone = tone+.45*np.clip(1-np.abs(s)*W/1.6, 0, 1)*(1-.6*y)
        tone *= 1-.45*np.exp(-((np.abs(s)*W-2.8)/1.3)**2)
        edge = smooth(q, .86, 1.0)*.22
        rgb = np.stack([tone+edge*1.1, tone+edge, tone+edge*.85], 2)
        rr, cc = c//4, c % 4
        big[rr*H:(rr+1)*H, cc*W:(cc+1)*W, :3] = rgb; big[rr*H:(rr+1)*H, cc*W:(cc+1)*W, 3] = a
    Image.fromarray((np.clip(big, 0, 1)*255).astype(np.uint8)).save(path)
