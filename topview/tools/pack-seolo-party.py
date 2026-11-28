"""Pack independent eight-heading paintings with anatomical bow handedness intact.

Source order per heading: ready, advancing left/right, full draw, release, wound,
fall, and recovery. Every standing cell registers at its painted boots. Pass
--review DIR to inspect a contact sheet at the scale of the default field view.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/source/party"
DEST = ROOT / "assets/actors/party-seolo.webp"
HEADINGS = ("S", "SW", "W", "NW", "N", "NE", "E", "SE")
POSES = ("idle", "step-L", "step-R", "draw", "release", "hurt", "down", "recover")
WIDTH, HEIGHT = 224, 256
FOOT = (112, 244)
# From the cropped draw / loose cells: crown height as a fraction of the source.
# The topmost pixel is frequently the bow, particularly on north-facing shots.
CROWNS = {'S':(.01,.01), 'SW':(.04,.035), 'W':(.083,.087),
          'NW':(.17,.16), 'N':(.26,.26), 'NE':(.16,.15),
          'E':(.064,.068), 'SE':(.012,.012)}


def extract(sheet, cols=4, rows=2):
    """Join disconnected fletching and bowstrings with the closest painted body."""
    alpha = np.asarray(sheet.getchannel("A"))
    if (alpha < 16).mean() < .23:
        raise ValueError("Expected an alpha character sheet")
    labels, _ = ndimage.label(ndimage.binary_dilation(alpha > 23, iterations=2))
    items = [[] for _ in range(rows*cols)]
    for label, region in enumerate(ndimage.find_objects(labels), 1):
        if region is None:
            continue
        yy, xx = region
        visible = (labels[region] == label) & (alpha[region] > 23)
        if visible.sum() < 10:
            continue
        py, px = np.mean(np.nonzero(visible), axis=1)
        col = min(cols-1, int((xx.start + px) * cols / sheet.width))
        row = min(rows-1, int((yy.start + py) * rows / sheet.height))
        items[row * cols + col].append(label)
    for cell, ids in enumerate(items):
        if not ids:
            raise ValueError(f"Missing painted figure in {POSES[cell]}")
        mask = np.isin(labels, ids)
        tile = sheet.copy()
        tile.putalpha(Image.fromarray(np.where(mask, alpha, 0).astype('uint8')))
        yield tile.crop(tile.getbbox())


def foot_frame(pic, row, heading, idle_scale):
    alpha = np.asarray(pic.getchannel("A"))
    yy, xx = np.nonzero(alpha > 90)
    # Ignore fine protruding bow tips for the stature measurement. Take the
    # middle of both lower-leg masses independently of the extended shooting arm.
    top = np.percentile(yy, 1)
    floor = np.percentile(yy, 99.8)
    if row in (3, 4):
        top = max(top, CROWNS[heading][row-3] * pic.height)
    height = floor - top
    feet = xx[(yy > floor - .32 * height) & (yy < floor)]
    trunk = xx[(yy > top + height * .43) & (yy < top + height * .60)]
    foot_axis = (np.percentile(feet, 10) + np.percentile(feet, 90)) * .5
    axis = .7 * foot_axis + .3 * np.median(trunk)
    target = [160, 160, 160, 154, 154, 142, 96, 132][row]
    scale = target / height
    if row in (5, 7):
        scale = min(scale, idle_scale * 1.12)
    if row == 6:
        axis = pic.width * .5
        scale = min(158 / pic.width, 112 / pic.height)
    # Keep long bows inside the cel without moving the body's registration.
    scale = min(scale, (FOOT[0]-2) / max(axis, pic.width - axis), (FOOT[1]-2) / floor, (HEIGHT-FOOT[1]-1)/max(1,pic.height-floor))
    size = tuple(max(1, round(n * scale)) for n in pic.size)
    sprite = pic.resize(size, Image.Resampling.LANCZOS)
    x = round(FOOT[0] - axis * scale)
    y = round(FOOT[1] - floor * scale)
    if x < 0 or y < 0 or x + size[0] > WIDTH or y + size[1] > HEIGHT:
        raise ValueError(f"{heading} {POSES[row]} extends outside cel: {(x,y)}, {size}")
    return sprite, (x, y)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review", type=Path)
    args = parser.parse_args()
    atlas = Image.new("RGBA", (8 * WIDTH, 8 * HEIGHT))
    for column, heading in enumerate(HEADINGS):
        sheet = Image.open(SOURCE / f"seolo-{heading.lower()}.webp").convert("RGBA")
        crops = list(extract(sheet))
        repair = SOURCE / f"seolo-{heading.lower()}-draw-release.webp"
        if repair.exists():
            crops[3:5] = extract(Image.open(repair).convert('RGBA'), 2, 1)
        idle_y, _ = np.nonzero(np.asarray(crops[0].getchannel('A')) > 90)
        idle_scale = 160 / (np.percentile(idle_y, 99.8) - np.percentile(idle_y, 1))
        for row, pic in enumerate(crops):
            sprite, (x, y) = foot_frame(pic, row, heading, idle_scale)
            atlas.alpha_composite(sprite, (column * WIDTH + x, row * HEIGHT + y))
    pending = DEST.with_suffix(".tmp.webp")
    atlas.save(pending, quality=90, method=6)
    pending.replace(DEST)
    if args.review:
        args.review.mkdir(parents=True, exist_ok=True)
        canvas = Image.new("RGB", (888, 896), "#41443b")
        draw = ImageDraw.Draw(canvas)
        for col, heading in enumerate(HEADINGS):
            draw.text((90 + col * 96, 3), heading, fill="white")
            for row, pose in enumerate(POSES):
                if not col:
                    draw.text((4, 78 + row * 108), pose, fill="white")
                sprite = atlas.crop((col*WIDTH,row*HEIGHT,(col+1)*WIDTH,(row+1)*HEIGHT))
                sprite.thumbnail((96,96), Image.Resampling.LANCZOS)
                canvas.paste(sprite, (90 + col * 96, 18 + row * 108), sprite)
        canvas.save(args.review / "seolo-party-contact.png")


if __name__ == "__main__":
    main()
