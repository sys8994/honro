"""Face sculpt: smooth, symmetric deformation fields that turn the generic male head into Seolo.
The same function is applied to every subdivision level, so the baked detail always fits."""
from common import *

EYE = np.array([.0303, 1.6140, .0749]); ER = .01105     # left eyeball centre / radius


def bump(p, c, r, k=2):
    """smooth ellipsoidal falloff, 1 at c, 0 outside radius r. p uses |x|."""
    d = (((p - np.asarray(c)) / np.asarray(r)) ** 2).sum(1); return np.clip(1 - d, 0, 1) ** k


def shape(v, eL=None, eR=None):
    v = v.copy(); sx = np.where(v[:, 0] >= 0, 1., -1.); p = v.copy(); p[:, 0] = abs(p[:, 0]); s = lambda a, b, x: smoothstep(a, b, x)
    front = s(.0, .03, p[:, 2]) * (p[:, 1] > 1.46)
    b = lambda c, r, k=2: bump(p, c, r, k)

    # skull / face mass: slightly longer, leaner face, flatter temples
    m = front * s(1.50, 1.53, p[:, 1]) * (1 - s(1.60, 1.64, p[:, 1]))
    # cheek hollow under a clear cheekbone
    w = b((.050, 1.553, .052), (.028, .026, .040)); p[:, 0] -= .0036 * w; p[:, 2] -= .0014 * w
    w = b((.054, 1.592, .055), (.026, .016, .036)); p[:, 0] += .0016 * w; p[:, 2] += .0012 * w
    # jaw: square angle, straight mandible line, broad chin
    w = b((.054, 1.526, .018), (.022, .022, .034)); p[:, 0] += .0020 * w; p[:, 1] -= .0010 * w
    w = b((.036, 1.516, .060), (.024, .018, .034)); p[:, 0] += .0022 * w; p[:, 1] -= .0006 * w
    w = b((.016, 1.511, .090), (.020, .017, .030)); p[:, 0] += .0030 * w * s(0, .014, p[:, 0]); p[:, 2] += .0016 * w; p[:, 1] -= .0014 * w
    w = b((.0, 1.529, .100), (.026, .008, .016)); p[:, 2] -= .0008 * w                                       # fold under the lip
    # nose: narrow straight bridge, smaller wings, clean tip
    w = s(1.572, 1.584, p[:, 1]) * (1 - s(1.600, 1.616, p[:, 1])) * s(.066, .080, p[:, 2]) * (1 - s(.017, .030, p[:, 0])); p[:, 0] *= 1 - .20 * w
    w = b((.0, 1.612, .100), (.017, .024, .022)); p[:, 0] *= 1 - .20 * w; p[:, 2] += .0030 * w
    w = b((.0, 1.5925, .110), (.014, .010, .016)); p[:, 0] *= 1 - .10 * w; p[:, 2] -= .0014 * w; p[:, 1] += .0006 * w
    w = b((.0, 1.619, .090), (.016, .012, .018)); p[:, 2] += .0026 * w
    # mouth: thinner lips, slightly narrower, corners set down
    w = s(.075, .088, p[:, 2]) * (1 - s(.009, .020, abs(p[:, 1] - 1.550))) * (1 - s(.034, .046, p[:, 0]))
    p[:, 1] = 1.550 + (p[:, 1] - 1.550) * (1 - .12 * w); p[:, 0] *= 1 - .10 * w
    w = b((.0, 1.550, .104), (.030, .012, .016)); p[:, 2] -= .0014 * w
    w = b((.030, 1.549, .086), (.012, .010, .020)); p[:, 1] -= .0011 * w; p[:, 2] -= .0010 * w

    w = b((.0, 1.543, .100), (.034, .0085, .026)) * (p[:, 1] < 1.5500); p[:, 1] += .0013 * w                      # close the lips
    # brow: low, straight, a little frown
    w = b((.030, 1.634, .084), (.030, .014, .026)); p[:, 1] -= .0024 * w; p[:, 2] += .0002 * w
    w = b((.013, 1.632, .092), (.013, .010, .016)); p[:, 1] -= .0012 * w; p[:, 0] -= .0006 * w; p[:, 2] += .0004 * w
    # hooded fold over the upper lid
    w = b((.033, 1.6255, .083), (.020, .0065, .016)); p[:, 1] -= .0024 * w; p[:, 2] += .0010 * w

    # lids: rotate about the eyeball so they stay on it
    q = p - EYE; r = np.linalg.norm(q, axis=1); lat = 1 - s(.013, .021, abs(q[:, 0]))
    near = (1 - s(ER + .003, ER + .010, r)) * lat * (q[:, 2] > -.002)
    up = near * s(-.0005, .0022, q[:, 1]) * (1 - s(.010, .017, q[:, 1])); lo = near * s(.0005, -.0022, q[:, 1]) * (1 - s(-.010, -.016, q[:, 1]))
    ang = np.radians(9.0) * up - np.radians(5.5) * lo
    c, t = np.cos(ang), np.sin(ang); y, z = q[:, 1] * c - q[:, 2] * t, q[:, 1] * t + q[:, 2] * c
    p[:, 1], p[:, 2] = EYE[1] + y, EYE[2] + z
    # longer, slightly rising outer corner
    w = b((.0425, 1.613, .068), (.012, .011, .018)); p[:, 0] += .0012 * w; p[:, 1] += .0013 * w
    w = b((.0175, 1.612, .078), (.008, .008, .014)); p[:, 0] -= .0010 * w; p[:, 1] -= .0006 * w
    # ears lie closer to the skull
    w = b((.082, 1.594, -.006), (.020, .036, .032), 1) ** .5; p[:, 0] -= .0050 * w

    v[:, 0] = p[:, 0] * sx; v[:, 1:] = p[:, 1:]
    return (v, eL, eR) if eL is not None else v
