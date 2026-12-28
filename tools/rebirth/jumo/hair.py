"""The twisted knot of her 쪽, and grids of points made into pieces."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cloth import *


def coil(cb, ux, uy, uz):
    """twisted knot seen from behind: a thick rope wound 1.75 turns, sinking to the middle. uz points away from the head"""
    n = 66; t = np.linspace(0, 1, n); a = 2 * np.pi * (1.62 * t) + 2.0; wo = .0016 * np.sin(9 * t + .5) + .0012 * np.sin(23 * t); r = .0325 * (1 - .74 * t ** 1.15 - .15 * smooth(t, .86, 1.)) + wo; z = .004 + .016 * np.sin(np.pi * np.clip(t * 1.1, 0, 1) * .55); q = .0180 * (1 - .24 * t) * (1 + .09 * np.sin(13 * t + 1) + .05 * np.sin(31 * t)) * (.55 + .45 * smooth(t, 0, .10)) * (1 - .97 * smooth(t, .965, 1.) ** 2)
    line = cb + (np.cos(a) * r)[:, None] * ux + (np.sin(a) * r * 1.06)[:, None] * uy + z[:, None] * uz
    m = 11; ph = np.linspace(0, 2 * np.pi, m + 1); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, uz); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(u, d)
    tw = ph[None] + 5.5 * t[:, None]; rr = q[:, None] * (1 + .085 * np.cos(3 * ph[None] + 0 * t[:, None]))                      # three plies twisting along the rope
    return line[:, None] + (np.cos(tw) * rr)[..., None] * u[:, None] + (np.sin(tw) * rr * .92)[..., None] * v[:, None], t


def piece(name, G, uv, flip=False, col=None):
    P = G.reshape(-1, 3); tri = split_quads(P, grid_tri(*G.shape[:2])); tri = tri[:, ::-1] if flip else tri
    return dict(name=name, P=P, tri=tri, uv=uv.reshape(-1, 2), N=welded_normals(P, tri), col=col)
