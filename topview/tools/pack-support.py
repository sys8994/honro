"""Pack the Act I villagers' painted headings at the same foot contact as the party."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

BASE = Path(__file__).resolve().parents[1]
SOURCE = BASE / 'assets/source/support'
OUTPUT = BASE / 'assets/actors'
GROUPS = {
    'labor': ('npc-woodcutter', 'ally-bokman', 'ally-baeksan'),
    'family': ('npc-yeonsil', 'npc-chunrye', 'ally-ropeguard'),
    'hamlet': ('resident-1', 'resident-2', 'resident-3'),
}
CELL = (144, 160)
FOOT = (72, 152)


def register(cell, height):
    alpha = cell.getchannel('A')
    bounds = alpha.point(lambda a: 255 if a >= 16 else 0).getbbox()
    if not bounds:
        raise ValueError('Missing painted figure')
    person = cell.crop(bounds)
    opacity = np.asarray(person.getchannel('A'))
    boot_band = opacity[round(person.height * .91):] > 64
    shoes = np.flatnonzero(boot_band.any(axis=0))
    foot_x = (shoes[0] + shoes[-1] + 1) / 2
    scale = min(height / person.height, (FOOT[0]-4) / max(foot_x, person.width-foot_x))
    size = (round(person.width * scale), round(person.height * scale))
    sprite = person.resize(size, Image.Resampling.LANCZOS)
    frame = Image.new('RGBA', CELL)
    frame.alpha_composite(sprite, (round(FOOT[0] - foot_x * scale), FOOT[1] - size[1]))
    return frame


def frames(sheet, actors):
    alpha = np.asarray(sheet.getchannel('A'))
    labels, _ = ndimage.label(alpha >= 24)
    areas = np.bincount(labels.ravel())
    areas[0] = 0
    silhouettes = ndimage.find_objects(labels)
    seeds = np.flatnonzero(areas > 2500)
    if len(seeds) != 5 * len(actors):
        raise ValueError(f'Expected five full figures for each of {actors}, found {len(seeds)}')
    def center(index):
        y, x = silhouettes[index-1]
        return (y.start+y.stop, x.start+x.stop)
    ordered = sorted(seeds, key=center)
    for row, actor in enumerate(actors):
        cells = []
        # Other heads and shoes can interleave at the edge of a nominal row.
        # Preserve the antialiased border around each connected painted person.
        for i in sorted(ordered[row*5:row*5+5], key=lambda index: center(index)[1]):
            y, x = silhouettes[i-1]
            l, t = max(x.start-3, 0), max(y.start-3, 0)
            r, b = min(x.stop+3, sheet.width), min(y.stop+3, sheet.height)
            cell = sheet.crop((l,t,r,b))
            halo = ndimage.binary_dilation(labels[t:b,l:r] == i, iterations=3)
            cell.putalpha(Image.fromarray(np.where(halo,alpha[t:b,l:r],0).astype('uint8')))
            cells.append(register(cell, 110 if actor == 'npc-woodcutter' else 136))
        yield actor, cells


def pack():
    for group, actors in GROUPS.items():
        sheets = {actor: Image.new('RGBA', (5*CELL[0], 2*CELL[1])) for actor in actors}
        for row, pose in enumerate(('idle', 'step')):
            source = Image.open(SOURCE / f'{group}-{pose}.webp').convert('RGBA')
            for actor, cells in frames(source, actors):
                for column, cell in enumerate(cells):
                    sheets[actor].alpha_composite(cell, (column * CELL[0], row * CELL[1]))
        if group == 'labor':
            # The original bottom-row forward boot touched the page edge.
            # All five of Baeksan's moving views share the repainted full-boot strip.
            replacement = Image.open(SOURCE / 'baeksan-step.webp').convert('RGBA')
            for actor, cells in frames(replacement, ('ally-baeksan',)):
                for column, cell in enumerate(cells):
                    sheets[actor].paste(cell, (column * CELL[0], CELL[1]))
        for actor, sheet in sheets.items():
            target = OUTPUT / f'support-{actor}.webp'
            temporary = target.with_suffix('.webp.tmp')
            sheet.save(temporary, format='WEBP', quality=92, method=6, exact=True)
            temporary.replace(target)


if __name__ == '__main__':
    pack()
