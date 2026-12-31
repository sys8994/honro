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
    return ps


def firewood(self, ps):
    chest = self.on('chest' if 'chest' in self.ix else 'core'); r = rays_of(self.solid(self.names))
    def back(x, y): t, h = r.cast(np.array([[x, y * self.k, -.6]]), np.array([[0, 0, 1.]]), 0, 1); return -.6 + t[0]
    return frame_pack(chest, self.k, back, np.random.default_rng(3)) + straps(r, self.near([self.names[-1]]), self.k)


def reed_hat(**k):
    def f(self, ps): h = self.h; return [self.idle(p) for p in satgat(self.on('head'), np.array([0, h.top - k.get('low', .030) * h.k, h.c[2]]), **{q: v for q, v in k.items() if q != 'low'})]
    return f


CAST = {}
CAST['village_woman'] = dict(face='mother', tall=1.62, weight=.62, body=dict(shoulders=.95),
    wear=[('chima', 'chima', dict(band=1.145)), ('jeogori', 'tee', dict(reach=.66, width=.155, pit=.215, half=.215, hem=1.075, vee=(-.012, .12), over=('chima',), cuff=(.86, .012)))],
    cloth=dict(chima=('4b4a50', 'lower', 'hemp', 2500, (patches([(.62, -.42, .055, .045), (1.75, -.30, .04, .05)]),)), jeogori=('6e4738', 'coat', 'cloth', 2600, (seams((0, .235)),))),
    collar=('2e2526', 'd6cfbd'), cuffs=dict(jeogori=dict(dye='d2c9b6', wide=.050)), goreum=dict(dye='2e2526', at=(-.055, 1.165), long=(.33, .27)), shoes=dict(kind='straw'))
CAST['woodcutter'] = dict(face='worker', tall=1.64, weight=.55, muscle=.66, hat=True,
    wear=[('baji', 'breeches', dict(half=.25)), ('jeogori', 'tee', dict(reach=.60, width=.17, pit=.25, half=.225, hem=.84, vee=(-.012, .13), over=('baji',), cuff=(.45, .012), belt=(.97, .012))), ('baeja', 'tee', dict(reach=.190, width=.25, pit=.275, half=.235, hem=.72, vee=(-.012, .17), over=('baji', 'jeogori'), belt=(.965, .012)))],
    cloth=dict(baji=('8d8069', 'lower', 'hemp', 2000, (patches([(.17, -.52, .05, .055)]),)), jeogori=('b9ae96', 'sleeve', 'hemp', 1700, ()), baeja=('5b4031', 'over', 'hemp', 1900, (seams((0,)),))),
    collar=('4a352a', 'cfc6b2'), beltline=.965, cuffs=dict(jeogori=dict(dye='b9ae96', roll=True, part='sleeve')), sash=[dict(y=.965, dye='7b746a')], daenim='6b6152', shoes=dict(kind='straw'), extra=(firewood, reed_hat(r=.215, h=.115)))


if __name__ == '__main__':
    for kind in sys.argv[1:]: build(kind, CAST[kind])
