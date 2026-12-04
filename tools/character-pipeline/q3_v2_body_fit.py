"""Compare Seolo's fixed garment reference against matched sheet renders.

The Blender render can call apply_body_id_colors() for a flat Workbench
object-ID pass. This tool's CLI requires Pillow and NumPy in system Python.
"""

import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path


REPO = Path(__file__).resolve().parents[2]
CARD = REPO / 'art/characters3d/seolo/q3-v2-body-reference.json'

# These are scene-linear Workbench object colors. The threshold decoder
# uses Standard/sRGB output and no exposure or studio shading.
BODY_COLORS = {
    'background': (0, 0, 0), 'hair': (.84, .28, .08), 'skin': (.96, .61, .36),
    'over_sleeve': (.22, .70, .73), 'cuff': (.80, .75, .39),
    'sash': (.89, .12, .10), 'tail': (.80, .37, .12),
    'panel_outer': (.14, .54, .31), 'panel_linen': (.72, .63, .85),
    'pants': (.34, .32, .78), 'boots': (.70, .27, .51),
    'equipment': (.78, .51, .10), 'forearm': (.32, .54, .90),
    'shell': (.28, .77, .19), 'collar': (.82, .84, .86),
    'other': (.50, .50, .50),
}


def object_region(obj):
    if obj.get('q3_region') == 'hair':
        return 'hair'
    name = obj.name.lower()
    regions = (
        ('over_sleeve', ('over-sleeve',)),
        ('cuff', ('cuff',)),
        ('tail', ('sash tail',)),
        ('sash', ('girdle', 'wine binding')),
        ('panel_linen', ('ivory inner front', 'rear ivory return')),
        ('panel_outer', ('outer spread', 'opposite wrap', 'outer rear overlap', 'rear fold')),
        ('pants', ('trousers',)),
        ('boots', ('boots',)),
        ('equipment', ('bow', 'arrow', 'quiver', 'charm')),
        ('forearm', ('forearm',)),
        ('shell', ('wrap shell',)),
        ('collar', ('ivory', 'throat')),
        ('skin', ('head', 'brow', 'lip', 'orbital', 'hands')),
    )
    for region, labels in regions:
        if any(label in name for label in labels):
            return region
    return 'other'


def apply_body_id_colors(objects):
    """Set review-only display colors before a flat Workbench pass."""
    for obj in objects:
        if obj.type == 'MESH':
            obj.color = (*BODY_COLORS[object_region(obj)], 1)


def srgb_byte(value):
    encoded = 12.92 * value if value <= .0031308 else 1.055 * value**(1 / 2.4) - .055
    return round(255 * encoded)


def object_ids(path):
    import numpy as np
    from PIL import Image

    pixels = np.asarray(Image.open(path).convert('RGB'), dtype=np.int32)
    errors = np.full(pixels.shape[:2], np.iinfo(np.int32).max, dtype=np.int32)
    labels = np.zeros(pixels.shape[:2], dtype=np.uint8)
    for index, rgb in enumerate(BODY_COLORS.values()):
        delta = pixels - np.array([srgb_byte(value) for value in rgb], dtype=np.int32)
        distance = (delta * delta).sum(axis=-1, dtype=np.int32)
        closer = distance < errors
        labels[closer] = index
        errors[closer] = distance[closer]
    return labels


def measure(card, view, folder):
    import numpy as np

    labels = object_ids(folder / f'id-{view}.png')
    render_size = card['baseline']['renderDimensionsPx']
    matching_aspect = labels.shape[0] * render_size[0] == labels.shape[1] * render_size[1]
    if not matching_aspect:
        raise ValueError(f'Unexpected camera frame for {folder / f"id-{view}.png"}')

    factor = labels.shape[1] / render_size[0]
    source_x, source_y = card['referenceOriginXY']
    model_x, model_y = card['baselineOriginXY']
    body_height = card['referenceMeanSoleY'] - source_y
    percent = 100 / body_height
    ratio = factor * (card['baselineMeanSoleY'] - model_y) / body_height
    shift_x = model_x * factor - ratio * source_x
    shift_y = model_y * factor - ratio * source_y
    palette = list(BODY_COLORS)
    rows = []
    for name, y, left, right, classes, side, confidence in card['profiles']:
        ids = [palette.index(label) for label in classes]
        xs = np.flatnonzero(np.isin(labels[round(y * ratio + shift_y)], ids))
        if side == 'left':
            xs = xs[xs < model_x * factor]
        elif side == 'right':
            xs = xs[xs >= model_x * factor]
        spans = np.split(xs, np.flatnonzero(np.diff(xs) > 1) + 1)
        spans = [span for span in spans if len(span) >= 3]
        if 'seam' in name and spans:
            center = ratio * (left + right) / 2 + shift_x
            spans = [min(spans, key=lambda span: abs(span.mean() - center))]
        row = {'view': view, 'feature': name, 'source_y': y,
               'reference_left': left, 'reference_right': right,
               'model_left': None, 'model_right': None, 'left_outward_pct': None,
               'right_outward_pct': None, 'width_delta_pct': None, 'confidence': confidence}
        if spans:
            model_left = (float(spans[0][0]) - shift_x) / ratio
            model_right = (float(spans[-1][-1]) - shift_x) / ratio
            row.update(model_left=round(model_left, 1), model_right=round(model_right, 1),
                       left_outward_pct=round((left - model_left) * percent, 2),
                       right_outward_pct=round((model_right - right) * percent, 2),
                       width_delta_pct=round((model_right - model_left - right + left) * percent, 2))
        rows.append(row)

    x, top, bottom, low, high = card['sashVertical']
    column = round(x * ratio + shift_x)
    sash = np.count_nonzero(labels[:, column - 1:column + 2] == palette.index('sash'), axis=1) >= 2
    start = round(low * ratio + shift_y)
    end = round(high * ratio + shift_y)
    band = np.flatnonzero(sash[start:end]) + start
    section = None
    if len(band):
        model_top = (float(band[0]) - shift_y) / ratio
        model_bottom = (float(band[-1]) - shift_y) / ratio
        section = {'ref_top': top, 'ref_bottom': bottom, 'model_top': round(model_top, 1),
                   'model_bottom': round(model_bottom, 1),
                   'center_down_pct': round(.5 * (model_top + model_bottom - top - bottom) * percent, 2),
                   'thickness_delta_pct': round((model_bottom - model_top - bottom + top) * percent, 2)}
    return {'rows': rows, 'sash': section, 'registration': [ratio, shift_x, shift_y]}


REFERENCE_MARK = (34, 164, 204, 240)
CANDIDATE_MARK = (255, 255, 255, 220)
OUTWARD_MARK = (255, 118, 54, 235)
INWARD_MARK = (99, 176, 255, 235)


def annotated(source, card, rows):
    from PIL import ImageDraw

    crop_x, crop_y, *_ = card['cropPx']
    canvas = source.crop(tuple(card['cropPx'])).convert('RGB')
    mark = ImageDraw.Draw(canvas, 'RGBA')
    for point, visibility, _ in card['landmarks'].values():
        if point is None or visibility == 'occluded':
            continue
        x, y = point[0] - crop_x, point[1] - crop_y
        mark.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(250, 164, 40, 240),
                     outline=(75, 43, 12, 255))
    for row in rows:
        y = row['source_y'] - crop_y
        left = row['reference_left'] - crop_x
        right = row['reference_right'] - crop_x
        mark.line((left, y, right, y), fill=(255, 255, 255, 140))
        for x in (left, right):
            mark.line((x, y - 4, x, y + 4), fill=REFERENCE_MARK, width=2)
    x, top, bottom, _, _ = card['sashVertical']
    x -= crop_x
    mark.line((x, top - crop_y, x, bottom - crop_y), fill=(255, 255, 255, 160))
    for y in (top - crop_y, bottom - crop_y):
        mark.line((x - 4, y, x + 4, y), fill=REFERENCE_MARK, width=2)
    return canvas


def aligned_render(card, folder, view, measurement):
    from PIL import Image, ImageDraw

    x0, y0, x1, y1 = card['cropPx']
    ratio, shift_x, shift_y = measurement['registration']
    art = Image.open(folder / f'sheet-{view}.png').convert('RGB')
    aligned = art.transform((x1 - x0, y1 - y0), Image.Transform.AFFINE,
                            (ratio, 0, x0 * ratio + shift_x, 0, ratio, y0 * ratio + shift_y),
                            resample=Image.Resampling.BICUBIC, fillcolor=(96, 101, 99))
    mark = ImageDraw.Draw(aligned, 'RGBA')
    for row in measurement['rows']:
        if row['model_left'] is None:
            continue
        y = row['source_y'] - y0
        for side in ('left', 'right'):
            ref = row[f'reference_{side}'] - x0
            model = row[f'model_{side}'] - x0
            color = OUTWARD_MARK if row[f'{side}_outward_pct'] >= 0 else INWARD_MARK
            mark.line((model, y, ref, y), fill=color, width=2)
            mark.line((model, y - 3, model, y + 3), fill=CANDIDATE_MARK, width=2)
            mark.line((ref, y - 3, ref, y + 3), fill=REFERENCE_MARK, width=2)

    sash = measurement['sash']
    if sash:
        x = card['sashVertical'][0] - x0
        for edge in ('top', 'bottom'):
            model = round(sash[f'model_{edge}'] - y0)
            ref = sash[f'ref_{edge}'] - y0
            color = OUTWARD_MARK if (model >= ref) == (edge == 'bottom') else INWARD_MARK
            mark.line((x, model, x, ref), fill=color, width=2)
            mark.line((x - 4, model, x + 4, model), fill=CANDIDATE_MARK, width=2)
            mark.line((x - 4, ref, x + 4, ref), fill=REFERENCE_MARK, width=2)
    return aligned


def comparison(source, card, view, folders, measurements):
    from PIL import Image, ImageDraw

    base = annotated(source, card, measurements['baseline']['rows'])
    images = [base] + [aligned_render(card, folder, view, measurements[name])
                       for name, folder in folders.items()]
    width, height = base.size
    canvas = Image.new('RGB', (width * len(images), height + 28), (27, 38, 42))
    draw = ImageDraw.Draw(canvas)
    labels = (f'Approved sheet | {view}', 'R20 baseline', 'V2 candidate')
    for i, (label, image) in enumerate(zip(labels, images)):
        canvas.paste(image, (i * width, 28))
        draw.text((i * width + 8, 7), label, fill=(225, 233, 232))
    return canvas


def evaluate(source_card, folders, out):
    from PIL import Image, ImageDraw

    card = json.loads(source_card.read_text())
    path = REPO / card['reference']['path']
    if sha256(path.read_bytes()).hexdigest() != card['reference']['sha256']:
        raise ValueError(f'Reference no longer matches its fixed card at {path}')
    source = Image.open(path).convert('RGB')
    if list(source.size) != card['reference']['dimensionsPx']:
        raise ValueError(f'Reference dimensions do not match the fixed card at {path}')

    summary, images = {}, []
    for view, anchors in card['views'].items():
        projection = {'baseline': card['baseline'], **anchors}
        measurements = {name: measure(projection, view, folder) for name, folder in folders.items()}
        summary[view] = measurements
        images.append(comparison(source, anchors, view, folders, measurements))

    out.mkdir(parents=True, exist_ok=True)
    canvas = Image.new('RGB', (max(p.width for p in images), sum(p.height for p in images) + 65), (27, 38, 42))
    draw = ImageDraw.Draw(canvas)
    text_color = (237, 242, 239)
    draw.text((12, 11), 'Seolo | front and rear garment boundary residuals', fill=text_color)
    draw.text((12, 31), 'Turquoise = sheet edge    White = model edge    Orange = outward    Blue = inward', fill=text_color)
    draw.text((12, 48), 'Crown-to-sole registration. Weapons, hand gaps and stance-dependent foot outline excluded.', fill=text_color)
    y = 65
    for image in images:
        canvas.paste(image, ((canvas.width - image.width) // 2, y))
        y += image.height
    canvas.save(out / 'garment-signed-boundaries.png')

    (out / 'body-profile-residuals.json').write_text(json.dumps(summary, indent=2) + '\n')
    with (out / 'body-profile-residuals.csv').open('w', newline='') as stream:
        first_row = summary['front']['baseline']['rows'][0]
        writer = csv.DictWriter(stream, fieldnames=['candidate', *first_row])
        writer.writeheader()
        for view in summary.values():
            for name, measurement in view.items():
                for row in measurement['rows']:
                    writer.writerow({'candidate': name, **row})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--before', type=Path, required=True, help='R20 matched sheet and ID render directory')
    parser.add_argument('--after', type=Path, required=True, help='Candidate matched sheet and ID render directory')
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--card', type=Path, default=CARD)
    args = parser.parse_args()
    evaluate(args.card, {'baseline': args.before, 'candidate': args.after}, args.out)


if __name__ == '__main__':
    main()
