"""Who wears what.  Colours are what the eye sees by day (hex, sRGB)."""
from person import *


def sew(self, row):
    """trims and belongings of one row"""
    ps = []; fit = self.fit; n = self.names; k = self.k; top = [q for q in n if q not in ('chima', 'baji')]; outer = top[-1]
    c = row['collar']; ps += collar(self.sheets[outer], lin(c[0]), lin(c[1]) if len(c) > 1 else (.70, .67, .58), width=row.get('git', .043) * k, beyond=row.get('beyond', .085) * k)
    if len(top) > 1 and row.get('inner'): ps += [p for p in collar(self.sheets[top[0]], lin(row['inner']), width=.034 * k, beyond=.02)]
    for nm, w in row.get('cuffs', {}).items(): ps += cuff(self, nm, lin(w['dye']), w.get('wide', .045), w.get('roll', False), w.get('part', 'white'))
    for w in row.get('sash', ()): ps += sash(self, n, **{**w, 'dye': lin(w['dye'])})
    if row.get('goreum'): w = row['goreum']; ps += goreum(self, n, w['at'], lin(w['dye']), long=w.get('long', (.30, .25)), loop=w.get('loop', .075), wide=w.get('wide', .026))
    if 'baji' in n and row.get('daenim'): ps += daenim(self, lin(row['daenim']))
    ps += [self.idle(p) for p in shoes(fit, **row.get('shoes', {}))]
    if row.get('band'): ps += [self.idle(p) for p in headband(self, **{**row['band'], 'dye': lin(row['band']['dye'])})]
    for f in row.get('extra', ()): ps += f(self, ps)
    for p in ps:
        if p.name == 'shawl':                          # over every fold of what it lies on
            for _ in range(3):
                for m in n: p.P = outside(p.P, fit.worn[m]['v'], fit.worn[m]['T'], .008)
                p.P = p.P * .6 + .4 * smooth_rows(p.P, p.tri, 1, 1.)
            for m in n: p.P = outside(p.P, fit.worn[m]['v'], fit.worn[m]['T'], .006)
            p.N = vertex_normals(p.P, p.tri); p.N = p.N if (p.N * (p.P - p.P.mean(0))).sum() > 0 else -p.N
        if p.name in ('apron', 'strip'): W = np.broadcast_to(p.W, (len(p.P), len(self.ix))).copy(); p.W = loosen(self, p.name, p.P, p.tri, W, n, np.ones(len(p.P), bool))
    return ps


def firewood(self, ps):
    chest = self.on('chest' if 'chest' in self.ix else 'core'); r = rays_of(self.solid(self.names))
    def back(x, y): t, h = r.cast(np.array([[x, y * self.k, -.6]]), np.array([[0, 0, 1.]]), 0, 1); return -.6 + t[0]
    return frame_pack(chest, self.k, back, np.random.default_rng(3)) + straps(r, self.near([self.names[-1]]), self.k)


def reed_hat(**k):
    def f(self, ps): h = self.h; return [self.idle(p) for p in satgat(self.on('head'), np.array([0, h.top - k.get('low', .030) * h.k, h.c[2]]), **{q: v for q, v in k.items() if q != 'low'})]
    return f


ON = lambda f: lambda self, ps: f(self)
CAST = {}
CAST['village_woman'] = dict(face='mother', tall=1.62, weight=.62, body=dict(shoulders=.95),
    wear=[('chima', 'chima', dict(band=1.145)), ('jeogori', 'tee', dict(reach=.66, width=.155, pit=.215, half=.215, hem=1.075, vee=(-.012, .12), over=('chima',), cuff=(.86, .012)))],
    cloth=dict(chima=('4b4a50', 'lower', 'hemp', 2500, (patches([(.62, -.42, .055, .045), (1.75, -.30, .04, .05)]),)), jeogori=('6e4738', 'coat', 'cloth', 2600, (seams((0, .235)),))),
    collar=('2e2526', 'd6cfbd'), cuffs=dict(jeogori=dict(dye='d2c9b6', wide=.050)), goreum=dict(dye='2e2526', at=(-.055, 1.165), long=(.33, .27)), shoes=dict(kind='straw'))
CAST['woodcutter'] = dict(face='worker', tall=1.64, weight=.55, muscle=.66, hat=True,
    wear=[('baji', 'breeches', dict(half=.25)), ('jeogori', 'tee', dict(reach=.60, width=.17, pit=.25, half=.225, hem=.84, vee=(-.012, .13), over=('baji',), cuff=(.45, .012), belt=(.97, .012))), ('baeja', 'tee', dict(reach=.190, width=.25, pit=.275, half=.235, hem=.72, vee=(-.012, .17), over=('baji', 'jeogori'), belt=(.965, .012)))],
    cloth=dict(baji=('8d8069', 'lower', 'hemp', 2000, (patches([(.17, -.52, .05, .055)]),)), jeogori=('b9ae96', 'sleeve', 'hemp', 1700, ()), baeja=('5b4031', 'over', 'hemp', 1900, (seams((0,)),))),
    collar=('4a352a', 'cfc6b2'), beltline=.965, cuffs=dict(jeogori=dict(dye='b9ae96', roll=True, part='sleeve')), sash=[dict(y=.965, dye='7b746a')], daenim='6b6152', shoes=dict(kind='straw'), extra=(firewood, reed_hat(r=.215, h=.115)))



# ------------------------------------------------------------ the rest of the cast, cut to the rig each of them walks on
def frame_of(kind): r = Rig(os.path.join(RIGS, f'{kind}.glb')); g = lambda n: r.rest[r.idx[n]]; return g('head')[1] / 1.405, g('armL')[0], g('armL')[1] - g('handL')[1]


def man(kind, face, coat, baji, roll=True, hem=.70, vest=None, robe=None, wide=None, tones=('38302a', 'cfc6b2'), sash='6b6152', daenim='6b6152', belt=.985, patch=((.17, -.52, .05, .055),), stuff='hemp', cuffs=None, vesthem=.74, shoulder=.0, **row):
    """바지 and a crossed coat: rolled sleeves for work, a sleeveless 배자 over it, or a long 두루마기 / 도포 with wide sleeves"""
    k, ax, L = frame_of(kind); half = .13 * k + .51 * ax; reach = ax + L * (.79 if roll else .955); low = robe or (vest and .84) or hem
    top = dict(reach=reach, width=.17 * k, pit=.25 * k, half=half, hem=low * k, vee=(-.012, .13 * k), over=('baji',), belt=(belt * k, .012))
    if robe: top.update(hemhalf=half + .10 * k, half=half + .012)
    if wide: row.setdefault('forearm', False); top.update(flare=wide * k, reach=ax + L * .94, width=wide * k)
    else: top['cuff'] = (.45 if roll else .84, .012)
    wear = [('baji', 'breeches', dict(half=.25 * k)), ('jeogori', 'tee', top)]; cloth = dict(baji=(baji, 'lower', 'hemp', 1700 if robe else 2000, (patches(patch),) if patch else ()), jeogori=(coat, 'sleeve' if vest else 'coat', stuff, 1700 if vest else 3400 if robe else 2500, () if vest else (seams((0,)),)))
    if vest: wear.append(('baeja', 'tee', dict(reach=ax + .004, width=.25 * k, pit=.275 * k, half=half + .010, hem=vesthem * k, vee=(-.012, .17 * k), over=('baji', 'jeogori'), belt=((belt - .005) * k, .012)))); cloth['baeja'] = (vest, 'over', stuff, 1900, row.pop('vestmarks', (seams((0,)),)))
    q = dict(face=face, tall=k * 1.622, weight=.5, muscle=.6, body=dict(shoulders=1.), wear=wear, cloth=cloth, collar=tones, beltline=(belt - .005) * k, daenim=daenim, shoes=dict(kind='straw'), git=.043, slope=dict(dx=.012, dy=.022, waist=.034))
    if sash: q['sash'] = [dict(y=(belt - .005) * k, dye=sash, height=.062 * k)]
    if not wide: q['cuffs'] = dict(jeogori=dict(dye=cuffs or coat, roll=True, part='sleeve') if roll else dict(dye=cuffs or 'd2c9b6', wide=.045 * k))
    q.update(row); CAST[kind] = q


def woman(kind, face, coat, chima, tones=('2e2526', 'd6cfbd'), tie=None, cuffs='d2c9b6', patch=((.62, -.42, .055, .045), (1.75, -.30, .04, .05)), **row):
    k, ax, L = frame_of(kind)
    q = dict(face=face, tall=k * 1.622, weight=.5, body=dict(shoulders=.95), wear=[('chima', 'chima', dict(band=1.145 * k)), ('jeogori', 'tee', dict(reach=ax + L * .965, width=.155 * k, pit=.215 * k, half=.13 * k + .54 * ax, hem=1.075 * k, vee=(-.012, .12 * k), over=('chima',), cuff=(.86, .012)))],
        cloth=dict(chima=(chima, 'lower', 'hemp', 2500, (patches(patch),) if patch else ()), jeogori=(coat, 'coat', 'cloth', 2600, (seams((0, .235)),))), collar=tones, cuffs=dict(jeogori=dict(dye=cuffs, wide=.050 * k)), goreum=dict(dye=tie or tones[0], at=(-.055 * k, 1.165 * k), long=(.33 * k, .27 * k)), shoes=dict(kind='straw'))
    q.update(row); CAST[kind] = q


def plates(p, loc, pos, tone, tint):
    """찰갑: rows of small leather scales laced to the vest"""
    h, w = .030, .024; r = np.floor(loc[:, 1] / h); y = loc[:, 1] / h - r; x = loc[:, 0] / w + .5 * (r % 2); u = x - np.floor(x); e = np.minimum(np.minimum(u, 1 - u) * w, y * h); tone = tone * (.62 + .55 * y) * (1 - .55 * np.exp(-(e / .0016) ** 2)); dot = np.hypot((u - .5) * w, (y - .78) * h) < .0022; return np.where(dot, tone * 1.7, tone), tint


def hat(kind):
    def f(self):
        h, W = self.h, self.on('head'); y = {'jeonrip': .056, 'gat': .058}[kind] * h.k; c = np.array([0, h.eye[1] + y, h.c[2] - .004]); s = h.k
        if kind == 'jeonrip': ps = felt(W, c, s, brim=.158, crown=.104, high=.112, dye=(.050, .038, .032), curl=.016, band=lin('7b3a2b'))
        else: ps = felt(W, c, s, brim=.215, crown=.092, high=.150, dye=(.020, .020, .021), curl=.004, sharp=1., band=(.034, .034, .036))
        return [self.idle(p) for p in ps + chinstrap(h, W, (.11, .035, .025) if kind == 'jeonrip' else (.022, .022, .024))]
    return ON(f)


def beads(at=(.0, 1.02), n=22, r=.0062, dye=(.10, .048, .026)):
    """염주 round the neck"""
    def f(self):
        k = self.k; near = self.near([self.names[-1]], arms=False); ray = rays_of(self.solid(self.names, False) + [self.flesh()]); y0 = self.fit.ny / k - .045; t = np.linspace(-1, 1, n); X = np.sin(t * np.pi / 2) * .085 * k * np.sqrt(1 - .25 * t * t); Y = (y0 - (y0 - at[1] - .04) * np.cos(t * np.pi / 2) ** .7) * k; d, h = ray.cast(np.c_[X, Y, np.full(n, .6)], np.tile([0, 0, -1.], (n, 1)), 0, .9); P = np.c_[X, Y, .6 - d + .006][h >= 0]; P = gauss(P, .8) + [0, 0, .003]
        return [lump('bead', p, (r * k,) * 3, dye, near(p[None])[0], 'gear', 'wood', n=6) for p in P]
    return ON(f)


def strips(dye=(.60, .56, .47), at=((-.10, .55), (.06, .62), (.13, .40)), wide=.042):
    """the keeper's paper-white streamers, hung from the sash"""
    def f(self):
        k = self.k; r = rays_of(self.solid(self.names, False)); near = self.near([self.names[-1]], arms=False); y = self.row['beltline'] - .01; return [laid(r, [[x * k, y], [x * k * 1.15 + .006, y - L * .4 * k], [x * k * 1.3 - .006, y - L * .75 * k], [x * k * 1.4, y - L * k]], [wide * .7 * k, wide * k, wide * k, wide * 1.05 * k], dye, near, 'strip', 'trim', gap=.014, t=.002, cols=4, smooth_=3., twist=[0, .10, -.10, .1]) for x, L in at]
    return ON(f)


tool = lambda *j, **k: ON(lambda self: legacy(self, *j, **k))
# -- 1막
woman('village_healer', 'mother', '7c4f42', '51413a', weight=.72, features=dict(round=.45, fat=.45, cheeks=.5, worry=.35), paint=dict(tone=(.44, .24, .145), grey=.28))
woman('yeonsil', 'yeonsil', 'c4b9a3', '57443c', tones=('4a3730', 'd9d1c0'), cuffs='c4b9a3', weight=.42, wisps=True)
man('bokman', 'youth', 'b5a17e', '6d675a', hem=.69, tones=('4a3b2e', 'd5ccb8'), sash='4f3c2c', daenim='4a4236', weight=.55, features=dict(fat=.15, jaw=.15, nosew=.15))
man('baeksan', 'youth', 'c3b8a1', '50616b', vest='3a3330', vesthem=.66, tones=('5b3a2c', 'd8cfbc'), sash='7d4733', daenim='3f3630', cuffs='5a4638', muscle=.75, features=dict(jaw=.35, square=.25, browp=.2, frown=.15, taper=-.0), paint=dict(stubble=.35))
man('nowi', 'keeper', '4e666b', '3a3a3f', vest='35505a', vesthem=.66, tones=('6b3a2e', 'd2c9b6'), sash='7a4030', daenim='33302f', cuffs='4a3a30', muscle=.72, features=dict(square=.2), band=dict(dye='6d4030'), paint=dict(tone=(.40, .24, .155)))
man('deoksu', 'worker', 'bfb298', '66534a', vest='4c332a', vesthem=.60, tones=('6d5b49', 'd9ccb6'), sash='7b746e', band=dict(dye='6d5a49'), weight=.62, muscle=.7)
man('chilbok', 'elder', '5a5960', '4a484c', hem=.62, tones=('38353b', 'd9cfbe'), sash='6d5a44', band=dict(dye='77707c'), weight=.42, muscle=.4, extra=(ON(lambda s: apron(s, lin('8a765a'), .955, .52)),))
# -- 2막
man('npc_resident11', 'youth', '5b523c', '74664f', hem=.64, tones=('3b3226', 'd8cdb6'), sash='4b3b2c', features=dict(jaw=.2, hollow=.2, nosew=.15), paint=dict(tone=(.40, .24, .15), stubble=.45, moustache=.35, goatee=.35), extra=(ON(lambda s: shawl(s, lin('a3762f'))),))
man('npc_seokgong', 'elder', '4a474d', '5d564e', hem=.64, tones=('38353b', 'd9cfbe'), sash='6d5a44', band=dict(dye='77707c'), weight=.6, muscle=.85, paint=dict(tone=(.45, .30, .205)), features=dict(fat=.25, square=.3, hollow=-.2), dirt=.9, extra=(ON(lambda s: apron(s, lin('6d5a44'), .955, .47, stuff='leather')), tool('tool', 'chisel')))
man('npc_gilchan', 'youth', '41557a', 'b7a88d', hem=.66, tones=('35455f', 'e4dccb'), sash='77716a', daenim='77716a', extra=(tool('tool', move=(0, 0, .055)), ON(lambda s: straps(rays_of(s.solid([s.names[-1]])), s.near([s.names[-1]]), s.k))))
woman('npc_okbun', 'mother', '7e4b3a', '3d393d', tones=('2c2628', 'e2d8c6'), weight=.55, grey=.22, features=dict(fat=.1, round=.15, bags=.2, folds=.2, sag=.05, double=.1), extra=(tool('cord00', 'cord01', stuff='cloth', name='cloth'),))
man('npc_mansu', 'worker', 'cdbfa6', '6f665c', vest='43322a', vesthem=.60, tones=('6d5b49', 'd9ccb6'), sash='7b746e', band=dict(dye='7f6a55'), weight=.68, muscle=.8, features=dict(fat=.3, square=.5), paint=dict(stubble=.75, tone=(.40, .22, .135)))
man('npc_nosung', 'abbot', '7e7a84', '6e6a70', robe=.14, wide=.40, tones=('6b6771', 'ddd4c4'), sash='6b6771', weight=.40, muscle=.35, features=dict(fat=.15, hollow=.35, round=.1, double=.1), roll=False, stuff='cloth', extra=(ON(lambda s: kasa(s, lin('6e3b2a'))),))
man('npc_jeja', 'novice', '4b5a75', '8d8880', robe=.14, wide=.38, tones=('3d4a62', 'e2dac9'), sash='948e86', roll=False, stuff='cloth', extra=(beads(),))
man('npc_yuheon', 'keeper', '24272b', '1d1f22', robe=.10, wide=.46, tones=('15171a', 'cdc5b6'), sash='3b3a3c', roll=False, stuff='cloth', weight=.38, band=dict(dye='17181b', wide=.055), shoes=dict(kind='black'), paint=dict(tone=(.40, .27, .20)), features=dict(hollow=.5, bones=.6, long=.3), daenim=None, extra=(strips(),))
man('npc_ungaek', 'keeper', 'dedacf', 'dcd7cb', robe=.12, wide=.44, tones=('cfcabd', 'f0ebe0'), sash='93a3a5', roll=False, stuff='cloth', weight=.42, hat=True, shoes=dict(kind='white'), daenim='cfcabd', features=dict(frown=.05, tilt=.15, hollow=.15), paint=dict(tone=(.50, .32, .215), chinbeard=.8), extra=(hat('gat'),))
man('npc_cave_man', 'worker', '6a6256', '5c5650', hem=.64, tones=('4c463e', 'cfc4b0'), sash='4a443d', band=dict(dye='6b655c'), weight=.42, features=dict(hollow=.3, fat=-.1, bags=.3), paint=dict(tone=(.36, .20, .125), stubble=.6), dirt=.9, extra=(tool('tool', 'chisel'),))
woman('npc_cave_woman', 'yeonsil', '77786a', '57483f', tones=('4b4a44', 'd8cdb9'), hair='kerchief', kerchief='a4977f', band=dict(dye='a4977f', y=.046, wide=.034), features=dict(bags=.35, folds=.3, cheeks=0, hollow=.15), paint=dict(tone=(.42, .245, .155)), dirt=.8, extra=(ON(lambda s: apron(s, lin('a39372'), 1.075, .30)),))
man('npc_cave_elder', 'elder', '837a6d', '7b7165', hem=.56, roll=False, tones=('625a50', 'd6cbb8'), sash='5c5349', grey=.88, weight=.36, muscle=.3, cuffs='837a6d', features=dict(hollow=.6, long=.05))
# -- 3막
man('npc_gwakjin', 'keeper', '6b3a30', '4a443e', robe=.44, roll=False, vest='54443a', vesthem=.70, vestmarks=(plates,), tones=('33424c', 'd8cdb8'), sash='7b3a2b', cuffs='33424c', muscle=.85, weight=.58, hat=True, shoes=dict(kind='black'), daenim=None, features=dict(jaw=.4, square=.25), paint=dict(stubble=.5), extra=(hat('jeonrip'), tool('tool', stuff='metal'), tool('sheath', stuff='leather', name='sheath')))
man('npc_soldier', 'youth', 'b9ad94', '7d7362', vest='46585b', vesthem=.58, tones=('34403f', 'd8cdb8'), sash='6b3a30', hat=True, muscle=.65, paint=dict(stubble=.25, tone=(.46, .27, .175)), features=dict(jaw=.2, frown=.15), extra=(hat('jeonrip'), tool('tool', stuff='metal'), tool('sheath', stuff='leather', name='sheath')))
man('npc_porter', 'worker', 'c4b89e', '857a66', vest='6d5a43', vesthem=.68, tones=('4a3d30', 'd0c5ae'), sash='5a4a38', band=dict(dye='a89a7e'), muscle=.8, features=dict(broad=.0, long=.1), paint=dict(tone=(.38, .21, .125)), extra=(ON(lambda s: bundle(s, lin('5d6a70'))),))
woman('npc_townswoman', 'mother', '8f8a78', '4d5866', tones=('5b3f48', 'e2d9c8'), grey=.10, weight=.5, features=dict(fat=0, round=.2, bags=.15, folds=.15, sag=0, double=0, cheeks=.3, worry=.4), extra=(ON(lambda s: apron(s, lin('b3a68a'), 1.075, .33)),))
man('npc_townsman', 'worker', 'a59a82', '9a907b', robe=.32, wide=.30, roll=False, tones=('6c604e', 'ddd3bf'), sash='5e5648', band=dict(dye='4b433b'), weight=.48, muscle=.45, features=dict(square=.2, long=.12), paint=dict(tone=(.47, .275, .175), stubble=.25))
man('npc_boatman', 'elder', '77705c', '6a6455', hem=.66, tones=('544d3f', 'd8cdb6'), sash='4b4437', band=dict(dye='6a7472'), weight=.45, muscle=.55, paint=dict(tone=(.38, .215, .13)), extra=(ON(lambda s: shawl(s, lin('857449'), front=.030)),))

# ------------------------------------------------------------ those who are no longer themselves
BEHIND = tuple(range(78, 283, 9))
woman('medium', 'mother', 'cfc8b6', '4b3f56', tones=('5a2f2b', 'ded6c4'), grey=1., cuffs='8a3b30', weight=.36, features=dict(fat=-.25, hollow=.45, bags=.7, folds=.85, sag=.5, double=.0, round=.05, cheeks=0), paint=dict(tone=(.47, .31, .225), spots=.5), extra=(beads(dye=(.16, .05, .03)),))
woman('drowned', 'yeonsil', '54695f', '3c5049', tones=('2c3934', '8f9a88'), cuffs='6f7f70', hair='braid', braid=.02, locks=dict(at=BEHIND + (64, 296), long=.50), weight=.30, features=dict(hollow=.5, bags=.5, glum=.4), paint=dict(tone=(.20, .245, .215), lips=.15, flush=0., grey=0), dirt=1.)
man('possessed', 'youth', '3f4557', '4a4850', hem=.62, tones=('33384c', 'a9a596'), sash='4a3a30', band=dict(dye='6a3a2c'), locks=dict(at=(72, 84, 97, 262, 275, 288), long=.24, r=.008), weight=.34, features=dict(hollow=.55, bags=.5, frown=.3), paint=dict(tone=(.27, .235, .19), lips=.1, flush=0., stubble=.3), body=dict(shoulders=1., curl=(60, 78, 50)), belt=.84, dirt=1., extra=(tool('grip', 'draw'),))
man('mourner', 'keeper', '978c74', '857b66', robe=.34, tones=('8a7d63', 'd6ccb6'), sash='8b7a58', hair='kerchief', kerchief='a89d84', weight=.6, muscle=.7, features=dict(hollow=.5, bags=.5), paint=dict(tone=(.30, .24, .185), flush=0.), body=dict(shoulders=1., curl=(60, 78, 50)), belt=.84, dirt=1., band=dict(dye='6b5a3a', wide=.022), extra=(ON(lambda s: thatch(s, lin('97804f'))), tool('grip')))
for c in ('npc_child', 'npc_child_shod'):
    k, ax, L = frame_of(c); CAST[c] = dict(face='child', child=.62, tall=1.02, weight=.34, body=dict(shoulders=1.), hair='braid', braid=.20, wear=[('baji', 'breeches', dict(half=.155, ankle=.075, knee=.135, crotch=.06)), ('jeogori', 'tee', dict(reach=ax + L * .80, width=.100, pit=.120, half=.120, hemhalf=.128, H=.0085, hem=.405, vee=(-.008, .085), over=('baji',), cuff=(.50, .009), belt=(.575, .010)))],
        cloth=dict(baji=('c2b8a0', 'lower', 'hemp', 1300, (patches([(.09, -.28, .032, .034)]),)), jeogori=('c2a25e', 'coat', 'cloth', 2000, (seams((0,)),))), collar=('9a5644', 'e6dcc8'), git=.036, beyond=.10, beltline=.575, cuffs=dict(jeogori=dict(dye='9a5644', roll=True, part='sleeve')), sash=[dict(y=.575, dye='9a5644', height=.036, tails=((-.03, .13), (-.01, .10)), knot_x=-.03, tail=.022)], daenim='9a5644', tuck=.40, slope=dict(dx=-.012, dy=.002, waist=.02, y0=.575 / k), shoes=dict(kind='straw', only='R' if c == 'npc_child' else None))


if __name__ == '__main__':
    for kind in sys.argv[1:]: build(kind, CAST[kind])
