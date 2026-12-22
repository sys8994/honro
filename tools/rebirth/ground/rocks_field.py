"""field stones, stepping stones, pebbles and a litter-soil patch on one atlas (set 'field'); drywall / stepstone / pebble assembly"""
from scanlib import *
A, B = 'rock_moss_set_01', 'rock_moss_set_02'
STONES = [(A, 'rock01', (.20, .14, .105)), (A, 'rock03', (.17, .135, .10)), (B, 'rock07', (.215, .13, .085)), (B, 'rock09', (.15, .13, .09)), (A, 'rock05', (.185, .15, .115)), (B, 'rock11', (.23, .14, .08)), (B, 'rock12', (.14, .12, .10)), (A, 'rock06', (.165, .14, .085)), (B, 'rock13', (.20, .15, .10)), (B, 'rock10', (.175, .135, .095))]
STEPS = [(B, 'rock10', (.29, .22, .085)), (A, 'rock04', (.25, .23, .08)), (B, 'rock08', (.30, .20, .075))]
PEBS = [(B, 'rock07', (.055, .042, .028)), (A, 'rock05', (.042, .036, .026)), (B, 'rock12', (.062, .045, .030)), (B, 'rock11', (.036, .030, .020)), (B, 'rock09', (.048, .040, .024))]
TONES = [(118, 119, 118), (126, 122, 115), (108, 111, 114), (122, 120, 116), (114, 112, 107), (120, 121, 122), (128, 123, 114), (106, 108, 110), (116, 117, 113), (121, 116, 108)]


def opts(name):
    o = [dict(tone=TONES[i], moss=[.42, .15, .58, .25, .48, .34, .08, .62, .30, .50][i], lichen=[.5, .8, .4, .7, .3, .9, .6, .4, .8, .5][i], soil=-1., warm=.5, scan=.22, wet=0.) for i in range(10)]
    o += [dict(tone=t, moss=m, lichen=.35, soil=-.02, warm=.4, wet=.4) for t, m in (((116, 116, 113), .32), ((108, 110, 111), .42), ((122, 119, 113), .25))]
    return o + [dict(tone=TONES[i * 2], moss=.1, lichen=.3, soil=-1., warm=.7, wet=0.) for i in range(5)]


def build(name='field'):
    rb.reset(); threads(); sets = {a: raw(a) for a in (A, B)}; pairs = []; dens = []
    for i, (a, n, dim) in enumerate(STONES + STEPS + PEBS):
        V, F, uv = next(m for k, m in sets[a].items() if k.endswith(n)); step = 10 <= i < 13; peb = i >= 13
        P = warp_stone(V, F, 300 + i, dim, 2.35 if not step else 3.2, 9., .11 if not step else .09, 5 if not step else 7, .045 if step else None); hi = to_object(f'hi{i}', P, F, uv)
        lo = decimated(hi, f'stone{i}', 560 if step else 44 if peb else 130); unwrap(lo, 4 if not peb else 2, top=.5, closed=True, phase=.1 * i); pairs.append((hi, a, lo)); dens.append(.95 if step else 1.1 if peb else 1.)
    lows = [p[2] for p in pairs]; pack(lows, dens, .002)
    for o in lows:                              # leave the right 1/4 of the atlas for the litter patch
        L = o.data.uv_layers.active.data; a = np.empty(len(L) * 2, np.float32); L.foreach_get('uv', a); a *= .78; L.foreach_set('uv', a)
    return pairs, lows


if __name__ == '__main__':
    pairs, lows = build(); res, ids = bake(pairs, 1536, cage=.02, dist=.05); np.savez(TMP + '/field_bake.npz', ids=ids, **res); bpy.data.libraries.write(TMP + '/field.blend', set(lows)); print('saved')
