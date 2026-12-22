"""Shared paths, skeleton data and numpy helpers of the Seolo build. All geometry is in three.js axes (Y up, +Z front, metres)."""
import os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '../../..'))
SRC = os.environ.get('REBIRTH_SRC', '/home/user/rebirth-src')
WORK = os.path.join(SRC, 'work/seolo')
OUT = os.environ.get('SEOLO_OUT', os.path.join(REPO, 'topview/assets/rebirth/characters/seolo-rebirth.glb'))
ORIG = os.path.join(REPO, 'topview/assets/characters3d/seolo.glb')
sys.path[:0] = [HERE]
from glb import Glb, Writer, world, normals, quick  # noqa: E402

os.makedirs(WORK, exist_ok=True)


def skeleton():
    g = Glb(ORIG); w, par = world(g.js); sk = g.js['skins'][0]
    names = [g.js['nodes'][j]['name'] for j in sk['joints']]
    return g, names, {n['name']: w[i] for i, n in enumerate(g.js['nodes'])}


def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    k = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def axis_rot(axis, ang):
    """Rodrigues for one axis and an array of angles -> (n,3,3)."""
    x, y, z = axis / np.linalg.norm(axis); k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); a = np.atleast_1d(ang)[:, None, None]
    return np.eye(3) + np.sin(a) * k + (1 - np.cos(a)) * (k @ k)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def quads_to_tris(q):
    return np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]]


def unit(v):
    return v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-20)


def top4(w):
    """(n,k) dense weights -> joints (n,4), weights (n,4) normalised."""
    j = np.argsort(-w, 1)[:, :4]; x = np.take_along_axis(w, j, 1); x[x < .01] = 0
    x /= x.sum(1, keepdims=True); j[x == 0] = 0
    return j, x
