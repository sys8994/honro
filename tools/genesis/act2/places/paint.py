#!/usr/bin/env python3
"""단청 한 장과 전돌 한 장. python3 paint.py  (Pillow, numpy, fonttools, brotli)

→ topview/assets/rebirth/act2/places/tex/{dancheong_c,brick_c,brick_n}.webp
Rows of dancheong_c, from the top, in 1024ths:
    0–128  a beam from post to post, its ends dressed
  128–256  the boards between brackets, repeats along u
  256–512  shutter with 태극 | shutter with a goblin | rafter end | plain red boards
  512–768  name board (0–512) | cloud panel of a balustrade (512–1024)
"""
import io, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parents[4]
out = root / 'topview/assets/rebirth/act2/places/tex'
SS = 3
RED, DEEP, GREEN, DARK, BLUE, PALE, WHITE, GOLD, INK = (
    (150, 52, 36), (98, 32, 26), (58, 116, 92), (30, 66, 56), (44, 76, 116),
    (122, 164, 140), (222, 214, 190), (204, 150, 62), (26, 24, 24))
rng = np.random.default_rng(3121)
im = Image.new('RGB', (1024 * SS, 1024 * SS), RED)
d = ImageDraw.Draw(im)
s = lambda *v: [x * SS for x in v]


def disc(x, y, r, c):
    d.ellipse(s(x - r, y - r, x + r, y + r), fill=c)


def lotus(x, y, r, petals=8, turn=0.0):
    for k, c in ((1.0, INK), (.95, RED), (.86, GOLD), (.74, WHITE), (.62, RED)):
        for i in range(petals):
            a = turn + i * 2 * np.pi / petals
            disc(x + np.cos(a) * r * .58, y + np.sin(a) * r * .58, r * .42 * k, c)
    for k, c in ((.46, INK), (.42, GREEN), (.30, WHITE), (.24, BLUE), (.10, GOLD)):
        disc(x, y, r * k, c)


# --- a beam: 머리초 at both ends, a long plain middle with two lines
d.rectangle(s(0, 0, 1024, 128), fill=GREEN)
for y0, y1, c in ((0, 9, INK), (9, 15, WHITE), (113, 119, WHITE), (119, 128, INK)):
    d.rectangle(s(0, y0, 1024, y1), fill=c)
for side in (0, 1):
    X = (lambda v: v) if not side else (lambda v: 1024 - v)
    for i, c in enumerate((INK, WHITE, BLUE, PALE, WHITE, RED, GOLD, WHITE, DARK)):
        a = 236 - i * 13
        d.polygon([(X(0) * SS, 14 * SS), (X(a) * SS, 14 * SS), (X(a + 40) * SS, 64 * SS), (X(a) * SS, 114 * SS), (X(0) * SS, 114 * SS)], fill=c)
    lotus(X(66), 64, 52)
    for x, c in ((8, WHITE), (14, RED), (20, WHITE)):
        x0, x1 = sorted((X(x - 6), X(x)))
        d.rectangle(s(x0, 9, x1, 119), fill=c)
d.line(s(290, 40, 734, 40), fill=INK, width=3 * SS)
d.line(s(290, 88, 734, 88), fill=INK, width=3 * SS)

# --- between brackets
d.rectangle(s(0, 128, 1024, 256), fill=DEEP)
d.rectangle(s(0, 128, 1024, 138), fill=GREEN)
d.rectangle(s(0, 246, 1024, 256), fill=GREEN)
for i in range(8):
    x = 64 + i * 128
    for k, c in ((60, INK), (56, GREEN), (47, WHITE), (43, BLUE), (32, WHITE), (28, RED)):
        d.pieslice(s(x - k, 254 - k * 1.7, x + k, 254 + k * 1.7), 180, 360, fill=c)
    lotus(x, 222, 21, 6)

# --- shutters
for k in (0, 1, 3):
    x = k * 256
    d.rectangle(s(x, 256, x + 256, 512), fill=RED)
    for i in range(6):
        v = int(rng.integers(-14, 14))
        d.rectangle(s(x + i * 43, 256, x + i * 43 + 41, 512), fill=tuple(np.clip(np.add(RED, v), 0, 255)))
        d.line(s(x + i * 43 + 42, 256, x + i * 43 + 42, 512), fill=DEEP, width=2 * SS)
    d.rectangle(s(x + 2, 258, x + 254, 510), outline=DARK, width=9 * SS)
# 태극 in three colours
cx, cy, R = 128, 384, 76
disc(cx, cy, R + 9, INK); disc(cx, cy, R + 5, WHITE)
yy, xx = np.mgrid[0:256 * SS, 0:256 * SS] / SS
dx, dy = xx - 128, yy - 128
r = np.hypot(dx, dy) / R
sector = np.floor(((np.arctan2(dy, dx) + r * 2.0) / (2 * np.pi) * 3) % 3).astype(int)
block = np.array(im.crop(s(0, 256, 256, 512)))
paint = np.array([RED, BLUE, GOLD])[sector]
block[r < 1] = paint[r < 1]
im.paste(Image.fromarray(block.astype('uint8')), (0, 256 * SS))
d = ImageDraw.Draw(im)
# 귀면: brows, eyes, a nose and a wide mouth of teeth
x, y = 384, 384
for k, c in ((92, INK), (88, GREEN), (76, DARK)):
    d.rounded_rectangle(s(x - k, y - k, x + k, y + k * .9), radius=k * .7 * SS, fill=c)
for e in (-1, 1):
    d.polygon([(int((x + e * a) * SS), int((y + b) * SS)) for a, b in ((6, -26), (30, -58), (74, -66), (60, -40), (40, -38))], fill=GOLD)
    for k, c in ((23, INK), (20, WHITE), (13, RED), (7, INK)):
        disc(x + e * 32, y - 18, k, c)
    disc(x + e * 13, y + 12, 9, RED)
disc(x, y + 6, 16, RED); disc(x, y + 3, 8, GOLD)
d.rounded_rectangle(s(x - 56, y + 26, x + 56, y + 62), radius=16 * SS, fill=DEEP)
for i in range(7):
    a = x - 49 + i * 14
    big = i in (1, 5)
    d.polygon(s(a, y + 27, a + 13, y + 27, a + 6.5, y + (54 if big else 41)), fill=WHITE)
# rafter end
d.rectangle(s(512, 256, 768, 512), fill=DARK)
lotus(640, 384, 118, 8, .39)

# --- the name board, read from the right
d.rectangle(s(0, 512, 512, 768), fill=DARK)
for k, c in ((0, INK), (6, GREEN), (24, WHITE), (28, RED), (40, WHITE), (43, INK)):
    d.rectangle(s(k, 512 + k, 512 - k, 768 - k), fill=c)
for i in range(11):
    for yb in (512 + 15, 768 - 15):
        lotus(30 + i * 45.2, yb, 8, 6)
fonts = root / 'shared/assets/fonts/noto-serif-kr'
for i, (ch, file) in enumerate((('門', 'kr-0095'), ('西', 'kr-0089'), ('鎭', 'kr-0093'))):
    f = TTFont(fonts / (file + '.woff2')); f.flavor = None
    if 'fvar' in f:
        from fontTools.varLib.instancer import instantiateVariableFont
        f = instantiateVariableFont(f, {'wght': 900})
    b = io.BytesIO(); f.save(b); b.seek(0)
    d.text(((112 + i * 144) * SS, 640 * SS), ch, font=ImageFont.truetype(b, 140 * SS), fill=WHITE, anchor='mm', stroke_width=2 * SS, stroke_fill=WHITE)
# cloud panel of a balustrade
d.rectangle(s(512, 512, 1024, 768), fill=GREEN)
for i in range(4):
    x = 576 + i * 128
    d.rectangle(s(x - 62, 514, x + 62, 766), outline=DEEP, width=10 * SS)
    for ox, oy, rr in ((-20, 10, 21), (20, 10, 21), (0, -12, 23)):
        disc(x + ox, 640 + oy, rr + 5, WHITE)
    for ox, oy, rr in ((-20, 10, 21), (20, 10, 21), (0, -12, 23)):
        disc(x + ox, 640 + oy, rr, INK)

im = im.resize((1024, 1024), Image.LANCZOS)
a = np.asarray(im).astype(float)


def noise(size, cells, seed):
    g = np.random.default_rng(seed).random((cells, cells))
    g = np.pad(g, ((0, 1), (0, 1)), mode='wrap')
    t = np.arange(size) / size * cells
    i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
    top = g[np.ix_(i, i)] * (1 - f) + g[np.ix_(i, i + 1)] * f
    low = g[np.ix_(i + 1, i)] * (1 - f) + g[np.ix_(i + 1, i + 1)] * f
    return top * (1 - f)[:, None] + low * f[:, None]


# Weather: the pigment is thin, the wood shows where rain has reached it.
wear = np.clip((.5 * noise(1024, 23, 1) + .3 * noise(1024, 71, 2) + .2 * noise(1024, 230, 3) - .56) * 7, 0, 1)[..., None]
a = a * (.80 + .28 * noise(1024, 9, 4))[..., None]
a = a * (1 - .62 * wear) + np.array([112, 88, 68]) * .62 * wear
Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(out / 'dancheong_c.webp', quality=84, method=6)

# --- 전돌: five bricks by sixteen courses, 1.6 m a side, grey with a few burnt red
N, nx, ny = 512, 5, 16
col, h = np.zeros((N, N, 3)), np.zeros((N, N))
v, u = np.mgrid[0:N, 0:N]
row = v * ny // N
uu = (u / N * nx + .5 * (row % 2)) % nx
ix = uu.astype(int)
fx, fy = uu - ix, v / N * ny - row
tone = rng.random((ny, nx)); hue = rng.random((ny, nx)); lift = rng.random((ny, nx))
edge = np.minimum(np.minimum(fx, 1 - fx) * (N / nx), np.minimum(fy, 1 - fy) * (N / ny))
fine = .5 * noise(N, 64, 7) + .5 * noise(N, 170, 8)
body = np.clip((edge - 1.4 - 1.6 * noise(N, 60, 9)) / 1.8, 0, 1)
for y in range(ny):
    for x in range(nx):
        m = (row == y) & (ix == x)
        base = np.array([134, 128, 120]) if hue[y, x] > .30 else np.array([150, 112, 92]) if hue[y, x] > .07 else np.array([92, 90, 92])
        col[m] = base * (.78 + .34 * tone[y, x])
        h[m] = .75 + .25 * lift[y, x]
col = col * (.78 + .44 * fine)[..., None]
lime = np.array([176, 168, 150]) * (.72 + .3 * noise(N, 40, 10))[..., None]
col = lime * (1 - body)[..., None] + col * body[..., None]
Image.fromarray(np.clip(col, 0, 255).astype('uint8')).save(out / 'brick_c.webp', quality=82, method=6)
h = h * body * 5 + fine * 1.3
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .42
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .42
n = np.dstack([-gx, gy, np.ones_like(h)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(np.clip(n * 127.5 + 127.5, 0, 255).astype('uint8')).save(out / 'brick_n.webp', quality=86, method=6)
