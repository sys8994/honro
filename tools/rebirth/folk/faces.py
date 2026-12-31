"""Faces after the approved portraits.  age: 0 = 25, 1 = 90; the rest are MakeHuman's own controls by short name, minus = the opposite one."""
PAIR = {   # short name: (plus, minus)
    'fat': ('head/head-fat-incr', 'head/head-fat-decr'), 'aged': ('head/head-age-incr', 'head/head-age-decr'), 'long': ('head/head-scale-vert-incr', 'head/head-scale-vert-decr'), 'broad': ('head/head-scale-horiz-incr', 'head/head-scale-horiz-decr'),
    'oval': ('head/head-oval',), 'round': ('head/head-round',), 'square': ('head/head-square',), 'rect': ('head/head-rectangular',), 'taper': ('head/head-invertedtriangular',), 'pear': ('head/head-triangular',), 'diamond': ('head/head-diamond',),
    'bones': ('cheek/*-cheek-bones-incr', 'cheek/*-cheek-bones-decr'), 'cheeks': ('cheek/*-cheek-volume-incr', 'cheek/*-cheek-volume-decr'), 'hollow': ('cheek/*-cheek-inner-decr', 'cheek/*-cheek-inner-incr'), 'sag': ('cheek/*-cheek-trans-down', 'cheek/*-cheek-trans-up'),
    'jaw': ('chin/chin-bones-incr', 'chin/chin-bones-decr'), 'chinw': ('chin/chin-width-incr', 'chin/chin-width-decr'), 'chinh': ('chin/chin-height-incr', 'chin/chin-height-decr'), 'chinp': ('chin/chin-prominent-incr', 'chin/chin-prominent-decr'), 'double': ('neck/neck-double-incr', 'neck/neck-double-decr'), 'neckw': ('neck/neck-scale-horiz-incr', 'neck/neck-scale-horiz-decr'),
    'eyes': ('eyes/*-eye-scale-incr', 'eyes/*-eye-scale-decr'), 'open': ('eyes/*-eye-height2-incr', 'eyes/*-eye-height2-decr'), 'fold': ('eyes/*-eye-eyefold-down', 'eyes/*-eye-eyefold-up'), 'epi': ('eyes/*-eye-epicanthus-in', 'eyes/*-eye-epicanthus-out'), 'tilt': ('eyes/*-eye-corner2-up', 'eyes/*-eye-corner2-down'), 'bags': ('eyes/*-eye-bag-incr', 'eyes/*-eye-bag-decr'), 'apart': ('eyes/*-eye-trans-out', 'eyes/*-eye-trans-in'), 'deep': ('eyes/*-eye-push1-in', 'eyes/*-eye-push1-out'),
    'nosew': ('nose/nose-scale-horiz-incr', 'nose/nose-scale-horiz-decr'), 'nosel': ('nose/nose-scale-vert-incr', 'nose/nose-scale-vert-decr'), 'nosep': ('nose/nose-scale-depth-incr', 'nose/nose-scale-depth-decr'), 'hump': ('nose/nose-hump-incr', 'nose/nose-hump-decr'), 'flare': ('nose/nose-flaring-incr', 'nose/nose-flaring-decr'), 'tip': ('nose/nose-point-width-incr', 'nose/nose-point-width-decr'), 'bridge': ('nose/nose-width1-incr', 'nose/nose-width1-decr'),
    'mouthw': ('mouth/mouth-scale-horiz-incr', 'mouth/mouth-scale-horiz-decr'), 'lips': ('mouth/mouth-scale-vert-incr', 'mouth/mouth-scale-vert-decr'), 'corners': ('mouth/mouth-angles-up', 'mouth/mouth-angles-down'), 'folds': ('mouth/mouth-laugh-lines-in', 'mouth/mouth-laugh-lines-out'), 'moutht': ('mouth/mouth-trans-up', 'mouth/mouth-trans-down'),
    'browh': ('eyebrows/eyebrows-trans-up', 'eyebrows/eyebrows-trans-down'), 'browa': ('eyebrows/eyebrows-angle-up', 'eyebrows/eyebrows-angle-down'), 'browp': ('eyebrows/eyebrows-trans-forward', 'eyebrows/eyebrows-trans-backward'), 'fore': ('forehead/forehead-scale-vert-incr', 'forehead/forehead-scale-vert-decr'), 'slope': ('forehead/forehead-trans-backward', 'forehead/forehead-trans-forward'), 'temples': ('forehead/forehead-temple-incr', 'forehead/forehead-temple-decr'), 'back': ('head/head-back-scale-depth-incr', 'head/head-back-scale-depth-decr'),
    'earlobe': ('ears/*-ear-lobe-incr', 'ears/*-ear-lobe-decr'), 'earw': ('ears/*-ear-wing-incr', 'ears/*-ear-wing-decr'), 'press': ('expression/units/asian/mouth-compression',), 'worry': ('expression/units/asian/eyebrows-*-inner-up',), 'frown': ('expression/units/asian/eyebrows-*-down',), 'smile': ('expression/units/asian/mouth-corner-puller',), 'glum': ('expression/units/asian/mouth-depression',), 'slit': ('expression/units/asian/eye-*-slit',),
}


def detail(**k):
    out = {}
    for n, x in k.items():
        p = PAIR[n]; name = p[0] if x >= 0 or len(p) < 2 else p[1]; x = abs(x) if len(p) > 1 else x
        if '-*-' in name and name.startswith('expression'): [out.__setitem__(name.replace('*', s), x) for s in ('left', 'right')]
        else: out[name] = x
    return out


BASE = dict(epi=.45, fold=.35, press=.45, back=.45, nosep=-.10, bridge=.1, broad=-.28, mouthw=-.22, lips=-.15, fore=-.2)
# key: sex, age, controls, paint
SUN, FAIR, PALE, OAK = (.42, .225, .132), (.50, .285, .180), (.52, .315, .215), (.36, .182, .102)
FACES = {
    # the grey-haired woman with a full, tired face (woman_mature)
    'mother': ('female', .50, dict(round=.35, fat=.35, cheeks=.45, bones=.35, double=.35, sag=.25, folds=.45, bags=.45, open=-.10, tilt=-.35, worry=.6, glum=.45, nosew=.18, tip=.2, chinw=.15, eyes=.05, lips=-.15, long=-.15), dict(tone=FAIR, grey=.42, brow=8, browink=.80, lips=.35, flush=.4, spots=.25)),
    # the young widow (yeonsil): oval, fair, drooping eyes
    'yeonsil': ('female', .06, dict(oval=.55, cheeks=.18, tilt=-.25, worry=.55, glum=.18, nosew=-.05, nosel=-.05, lips=.15, eyes=.30, open=.10, mouthw=-.12, chinw=-.15, long=.05), dict(tone=PALE, grey=0, brow=11, browink=.75, lips=.75, flush=.3)),
    # the broad working man with a goatee (worker_mature)
    'worker': ('male', .26, dict(square=.45, fat=.22, jaw=.35, cheeks=.10, bones=.20, folds=.25, nosew=.22, tip=.25, flare=.15, worry=.12, frown=.12, neckw=.25, browp=.25, long=-.10, lips=.05), dict(tone=SUN, brow=9, browink=.95, moustache=.85, goatee=1., stubble=.5, flush=.35)),
    # the slender young man (worker_young)
    'youth': ('male', .0, dict(oval=.45, taper=.25, cheeks=-.10, bones=.15, eyes=.25, worry=.4, nosew=-.12, lips=.15, neckw=-.10, chinw=-.10, long=.10), dict(tone=FAIR, brow=8, browink=.95, lips=.6, flush=.3, stubble=.05)),
    # the bony old mason (man_elder)
    'elder': ('male', .60, dict(rect=.35, bones=.65, hollow=.45, fat=-.35, folds=.55, bags=.55, browp=.35, frown=.25, nosel=.15, nosep=.25, hump=.25, deep=.25, neckw=-.15, long=.15, glum=.15), dict(tone=SUN, grey=.72, brow=8, browink=.9, moustache=1., chinbeard=.95, stubble=.4, spots=.5, flush=.3, mesh=.050)),
    # the heavy old monk (monk_elder)
    'abbot': ('male', .52, dict(round=.40, fat=.55, cheeks=.35, double=.45, folds=.45, bags=.45, earlobe=.8, worry=.5, glum=.35, nosew=.25, tip=.3, neckw=.25, sag=.3), dict(tone=FAIR, grey=.5, brow=8, browink=.6, bald=True, spots=.45, flush=.35, stubble=.12)),
    # the clean young monk (monk_young)
    'novice': ('male', .0, dict(oval=.55, eyes=.18, nosew=-.05, worry=.2, frown=.1, lips=.15, chinw=-.05, earlobe=.35, long=.05), dict(tone=PALE, brow=4, browink=.95, bald=True, lips=.65, flush=.25)),
    # the stern keeper (keeper)
    'keeper': ('male', .34, dict(rect=.35, bones=.55, hollow=.35, fat=-.25, frown=.45, tilt=.35, browp=.35, nosep=.25, nosel=.12, jaw=.25, long=.18, folds=.25), dict(tone=(.44, .27, .18), grey=.12, brow=3, browink=1., moustache=1., chinbeard=.9, stubble=.3, mesh=.030)),
    # Dali, six or seven years old
    'child': ('female', .0, dict(round=.35, cheeks=.35, worry=.35, eyes=.15, nosew=-.05, broad=.05, mouthw=-.05, press=.2), dict(tone=PALE, brow=11, browink=.65, lips=.7, flush=.55)),
}
