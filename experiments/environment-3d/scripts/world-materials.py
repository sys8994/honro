"""Bake Yeonmok's seamless material maps with Python, NumPy, and Pillow.

    python experiments/environment-3d/scripts/world-materials.py

All colors and height fields are authored here. The palette is informed by the
Yeonmok environment PoC, whose environment maps were also generated in-repo.
Texture RGB is sRGB for color and linear for normal and roughness.
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "topview/assets/world3d/materials"
SIZE = 512
COORDINATE = (np.arange(SIZE, dtype=np.float32) + .5) / SIZE
U, V = np.meshgrid(COORDINATE, COORDINATE)


def smooth(low, high, value):
    weight = np.clip((value - low) / (high - low), 0, 1)
    return weight * weight * (3 - 2 * weight)


def noise(rng, columns, rows=None, *, u=U, v=V):
    """Periodic value noise with a smooth derivative at the grid knots."""
    rows = rows or columns
    grid = rng.random((rows, columns), dtype=np.float32)
    phase_x, phase_y = rng.random(2)
    x, y = (u + phase_x) * columns, (v + phase_y) * rows
    ix, iy = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = smooth(0, 1, x - ix), smooth(0, 1, y - iy)
    a, b = ix % columns, (ix + 1) % columns
    c, d = iy % rows, (iy + 1) % rows
    top = grid[c, a] * (1 - fx) + grid[c, b] * fx
    bottom = grid[d, a] * (1 - fx) + grid[d, b] * fx
    return top * (1 - fy) + bottom * fy


def palette(dark, light, weight):
    dark, light = np.asarray(dark), np.asarray(light)
    return dark + weight[..., None] * (light - dark)


def chip_field(rng, count, width, height):
    """Place irregular, sparse fragments with matching edges across the tile."""
    result = np.zeros_like(U)
    for x, y, angle, size in rng.random((count, 4)):
        dx, dy = (U - x + .5) % 1 - .5, (V - y + .5) % 1 - .5
        c, s = np.cos(angle * 2 * np.pi), np.sin(angle * 2 * np.pi)
        along = (c * dx - s * dy) / (width * (.55 + size))
        cross = (s * dx + c * dy) / (height * (.60 + size))
        distance = np.maximum(abs(along + .25 * cross), abs(cross)) + .30 * abs(along)
        result = np.maximum(result, (1 - smooth(.38, 1, distance)) * (.40 + .60 * size))
    return result


def face_joints(rng, u, v):
    """Distance between the two nearest fractured rock faces, on a torus."""
    nearest = np.full_like(U, np.inf)
    next_nearest = nearest.copy()
    for x, y in rng.random((24, 2)):
        dx, dy = (u - x + .5) % 1 - .5, (v - y + .5) % 1 - .5
        distance = (dx + .48 * dy) ** 2 + (1.22 * dy) ** 2
        next_nearest = np.minimum(next_nearest, np.maximum(nearest, distance))
        nearest = np.minimum(nearest, distance)
    return np.sqrt(next_nearest) - np.sqrt(nearest)


def forest():
    rng = np.random.default_rng(51936)
    islands = (.63 * noise(rng, 4) + .27 * noise(rng, 11) + .10 * noise(rng, 25))
    moss = smooth(.32, .67, islands)
    shade = .72 * noise(rng, 6) + .28 * noise(rng, 20)
    crumbs = .62 * noise(rng, 63) + .38 * noise(rng, 113)
    litter = chip_field(rng, 210, .016, .0034) * (1 - .52 * moss)
    soil = palette([77, 72, 54], [102, 93, 69], shade)
    green = palette([74, 78, 52], [94, 99, 67], shade)
    # Regional moss and bare earth are set by the map. The shared tile
    # carries forest-floor fragments and restrained variation between them.
    color = soil + (green - soil) * moss[..., None] * .66
    color += (crumbs - .5)[..., None] * [26, 21, 16] + litter[..., None] * [40, 25, 12]
    height = .25 * shade + .075 * moss + .049 * crumbs + .045 * litter
    return color, height, .91 - .17 * moss + .036 * crumbs, 12


def granite():
    rng = np.random.default_rng(413377)
    warp = .040 * (noise(rng, 5) - .5) + .012 * (noise(rng, 16) - .5)
    exposed = noise(rng, 5, 6, u=U + warp, v=V - warp)
    # Weathering interrupts the joints across intact faces.
    joints = face_joints(rng, U + 1.3 * warp, V - .4 * warp)
    weathering = noise(rng, 11, 13)
    fissure = (1 - smooth(.001, .013, joints)) * smooth(.28, .74, weathering)
    lamina = noise(rng, 12, 28, u=U + 2 * warp, v=V + .12 * np.sin(2 * np.pi * U))
    grain = noise(rng, 62, 75)
    mottling = .58 * exposed + .28 * lamina + .14 * grain
    color = palette([78, 74, 65], [148, 141, 128], mottling)
    color -= fissure[..., None] * [15, 14, 13]
    quartz = smooth(.77, .94, grain) * smooth(.45, .70, exposed)
    color += quartz[..., None] * [10, 10, 8]
    height = .36 * exposed + .11 * lamina + .025 * grain - .050 * fissure
    return color, height, .83 + .10 * mottling + .04 * fissure, 18


def track():
    rng = np.random.default_rng(62942)
    compacted = .68 * noise(rng, 5) + .32 * noise(rng, 13)
    dust = noise(rng, 19, 24)
    gravel = chip_field(rng, 103, .011, .0062) * (.40 + .60 * dust)
    fines = noise(rng, 77)
    shade = .66 * compacted + .24 * dust + .10 * fines
    color = palette([86, 69, 49], [150, 129, 94], shade)
    color += gravel[..., None] * [19, 17, 13]
    height = .22 * compacted + .085 * dust + .022 * fines + .045 * gravel
    return color, height, .90 + .065 * shade - .11 * gravel, 11


def water():
    rng = np.random.default_rng(6198)
    bend_u = .078 * (noise(rng, 6, 6) - .5)
    bend_v = .105 * (noise(rng, 7, 8) - .5)
    # Different patch sizes interrupt wind-streaks before they form parallel
    # bars across the entire channel. All frequencies wrap on the tile.
    pools = noise(rng, 5, 6)
    broad = noise(rng, 9, 18, u=U + bend_u, v=V + bend_v)
    crossed = noise(rng, 16, 19, u=U - bend_v, v=V + bend_u)
    fine = noise(rng, 30, 39, u=U + bend_v, v=V - bend_u)
    return .38 * pools + (.42 + .27 * pools) * broad + .25 * crossed + .10 * fine


def normal_map(height, strength):
    # Images advance downwards in V. OpenGL tangent space advances upwards.
    du = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * strength * .5
    dv = (np.roll(height, 1, axis=0) - np.roll(height, -1, axis=0)) * strength * .5
    direction = np.stack((-du, -dv, np.ones_like(height)), axis=-1)
    return 255 * (.5 + .5 * direction / np.linalg.norm(direction, axis=-1, keepdims=True))


def save(name, pixels):
    image = Image.fromarray(np.uint8(np.rint(np.clip(pixels, 0, 255)))).convert("RGB")
    # Lossless RGB keeps wrapped borders and linear channels free of chroma artifacts.
    image.save(OUTPUT / f"{name}.webp", lossless=True, method=6)


if __name__ == "__main__":
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, make in (("forest", forest), ("granite", granite), ("track", track)):
        color, height, roughness, strength = make()
        save(f"{name}-color", color)
        save(f"{name}-normal", normal_map(height, strength))
        save(f"{name}-rough", roughness * 255)
    save("water-normal", normal_map(water(), 11))
