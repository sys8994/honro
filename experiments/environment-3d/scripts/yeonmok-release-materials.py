"""Verify the selected CC0 originals and publish their prepared 512px maps."""
import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SOURCE = ROOT / 'experiments/world-3d/m15b-local/materials'
TARGET = ROOT / 'topview/assets/world3d/materials'
SELECTION = {
    'forest': 'pine-litter',
    'track': 'packed-earth',
    'granite': 'weathered-rock',
    'moss': 'ground-moss',
    'wet': 'wet-gravel',
}
AUTHORED_COLOR_WEIGHT = {'forest': .56, 'track': .52, 'granite': .46}


def checked(path, record):
    data = path.read_bytes()
    if len(data) != record['bytes'] or hashlib.sha256(data).hexdigest() != record['sha256']:
        raise ValueError(f'Material checksum mismatch: {path}')
    return data


def grade_color(role, data):
    """Keep the approved broad patches over the natural color and surface detail."""
    with Image.open(BytesIO(data)) as source, Image.open(TARGET / f'{role}-color.webp') as authored:
        combined = Image.blend(source.convert('RGB'), authored.convert('RGB'), AUTHORED_COLOR_WEIGHT[role])
    result = BytesIO()
    combined.save(result, format='WEBP', lossless=True, method=6)
    return result.getvalue()


def publish(check_only):
    sources = json.loads((SOURCE / 'sources.json').read_text(encoding='utf-8'))
    prepared = json.loads((SOURCE / 'runtime.json').read_text(encoding='utf-8'))
    outputs = {}
    for role, name in SELECTION.items():
        material = sources[name]
        if material['license'] != 'CC0-1.0':
            raise ValueError(f'Unexpected license for {name}')
        for channel in ('color', 'normal', 'rough'):
            original = material['original'][channel]
            checked(SOURCE / original['file'], original)
            key = f'runtime/{name}/512/{channel}.webp'
            data = checked(SOURCE / key, prepared[key])
            if channel == 'color' and role in AUTHORED_COLOR_WEIGHT:
                data = grade_color(role, data)
            outputs[TARGET / f'cc0-{role}-{channel}.webp'] = data
    for path, data in outputs.items():
        if check_only:
            if path.read_bytes() != data:
                raise ValueError(f'Vendored material differs from the reproduced derivative: {path}')
        else:
            path.write_bytes(data)
    print(f'{len(outputs)} CC0 maps, {sum(map(len, outputs.values())):,} B')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    publish(cli.parse_args().check)
