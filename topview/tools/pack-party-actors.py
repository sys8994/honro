"""Register the repainted action/direction cells at the party's shared foot origin."""
import argparse
from pathlib import Path
from tempfile import NamedTemporaryFile

import numpy as np
from PIL import Image
from scipy import ndimage

TOPVIEW = Path(__file__).resolve().parents[1]
SOURCE = TOPVIEW / 'assets/source/party'
OUTPUT = TOPVIEW / 'assets/actors'
CELL = 192
SOURCE_GROUPS = {'west-motion': (4, 0, 0), 'east-motion': (4, 0, 4),
                 'west-action': (3, 4, 0), 'east-action': (3, 4, 4)}
HEROES = ('damheo', 'hwigyeom', 'sodan')


def subjects(path, nrows, ncols=4):
    """Assign whole silhouettes by their centre. Minor detached sash ends travel with their actor."""
    sheet = Image.open(path).convert('RGBA')
    alpha = np.asarray(sheet.getchannel('A'))
    if np.mean(alpha < 20) < .12:
        raise ValueError(f'Opaque atlas: {path}')
    # Feathered pixels survive the extraction. Use a reliable threshold only to
    # segment subjects, then copy the original antialiased edge from the sheet.
    labels, _ = ndimage.label(alpha > 31)
    bounds = ndimage.find_objects(labels)
    buckets = {(y, x): [] for y in range(nrows) for x in range(ncols)}
    for index, slices in enumerate(bounds, 1):
        if slices is None:
            continue
        ys, xs = slices
        mask = labels[slices] == index
        area = mask.sum()
        if area < 12:
            continue
        y, x = ndimage.center_of_mass(mask)
        row = min(nrows - 1, int((y + ys.start) * nrows / sheet.height))
        col = min(ncols - 1, int((x + xs.start) * ncols / sheet.width))
        buckets[row, col].append((area, index, slices))
    for (row, col), items in buckets.items():
        if not items:
            raise ValueError(f'Missing {row},{col} in {path}')
        area, _, (main_y, main_x) = max(items, key=lambda obj: obj[0])
        if area < 800:
            raise ValueError(f'Empty character {row},{col} in {path}')
        pieces = [idx for _,idx,(y,x) in items
                  if x.stop + 23 >= main_x.start and x.start - 23 <= main_x.stop
                  and y.stop + 20 >= main_y.start and y.start - 20 <= main_y.stop]
        selection = ndimage.binary_dilation(np.isin(labels, pieces), iterations=3)
        cropped = sheet.copy()
        cropped.putalpha(Image.fromarray(np.where(selection, alpha, 0).astype('uint8')))
        yield row, col, cropped.crop(cropped.getbbox())


def register(pic, row):
    # Grounded poses use the bottom pair of boots. A fallen character is a
    # body laid on the ground around the same contact, not a tall idle sprite.
    alpha = np.asarray(pic.getchannel('A'))
    if row == 6:
        centre_x = pic.width * .5
        contact = pic.height * .68
        scale = min(161 / max(pic.size), 165 / pic.width)
        dest_y = min(166, CELL - 3 - (pic.height - contact) * scale)
    else:
        foot_band = alpha[int(pic.height*.89):, :] > 64
        x = np.flatnonzero(foot_band.any(axis=0))
        centre_x = (x[0]+x[-1]+1)*.5 if len(x) else pic.width*.5
        contact = pic.height
        # Keep a whole raised weapon or extended sword in frame.
        scale = min(160 / pic.height, 93 / max(centre_x, pic.width-centre_x, 1))
        dest_y = 184
    target = Image.new('RGBA', (CELL, CELL))
    resized = pic.resize((max(1, round(pic.width*scale)),max(1, round(pic.height*scale))),Image.Resampling.LANCZOS)
    target.alpha_composite(resized, (round(96-centre_x*scale),round(dest_y-contact*scale)))
    return target


def pack(hero):
    atlas = Image.new('RGBA', (CELL*8,CELL*7))
    # Repainted south-west Damheo so his leftward gaze is recognizable beside SE.
    replace_sw = {}
    if hero == 'damheo':
        for row, col, portrait in subjects(SOURCE / 'damheo-sw-motion.webp', 2, 2):
            replace_sw[row * 2 + col] = portrait
    for group, (rows, row_offset, col_offset) in SOURCE_GROUPS.items():
        for row, col, portrait in subjects(SOURCE / f'{hero}-{group}.webp', rows):
            if group == 'west-motion' and col == 1 and row in replace_sw:
                portrait = replace_sw[row]
            atlas_row = row + row_offset
            atlas_col = col + col_offset
            cell = register(portrait, atlas_row)
            atlas.alpha_composite(cell, (atlas_col * CELL, atlas_row * CELL))
    result = OUTPUT / f'party-{hero}.webp'
    with NamedTemporaryFile(dir=OUTPUT, suffix='.webp', delete=False) as temp:
        atlas.save(temp, format='WEBP', quality=91, method=6, exact=True)
    Path(temp.name).replace(result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('names', nargs='*')
    args = parser.parse_args()
    for actor in args.names or HEROES:
        if actor not in HEROES:
            raise ValueError(actor)
        pack(actor)
