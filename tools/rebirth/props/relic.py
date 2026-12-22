"""Composite sheet: jangseung bake (left half) + unique details of shrine, book, sign, roof tile (right half)."""
from texlib import *
from sheets import *


def relic():
    N = 2048; C = np.full((N, N, 3), .4, np.float32); M = np.zeros_like(C); M[:] = (.5, .5, 1); O = np.zeros_like(C); O[:] = (1, .9, 0)
    def put(name, c, n=None, o=None):
        x0, y0, x1, y1 = RELIC[name]; C[y0:y1, x0:x1] = c
        if n is not None: M[y0:y1, x0:x1] = n
        if o is not None: O[y0:y1, x0:x1] = o
    if os.path.exists(f'{TEX}/post_color.png'): put('post', *(load(f'{TEX}/post_{p}.png') for p in ('color', 'normal', 'orm')))
    try:
        import relic_cells
        for name, fn in relic_cells.CELLS.items(): put(name, *fn(*(RELIC[name][3] - RELIC[name][1], RELIC[name][2] - RELIC[name][0])))
    except ImportError: pass
    save('relic_color', C); save('relic_normal', M); save('relic_orm', O[::2, ::2])
