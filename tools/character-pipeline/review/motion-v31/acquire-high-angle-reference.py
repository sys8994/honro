"""Verify public visual references and reproduce the selected evidence crops."""

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from urllib.request import Request, urlopen


PHOTO_URL = 'https://upload.wikimedia.org/wikipedia/commons/1/16/Staande_wipschutter.jpg'
PHOTO_SHA = '787379fef523574b24c4ff12ed8a11ab385d5a70f6ec43f434fe4402c5c19abe'
FILM_URL = 'https://www.openbeelden.nl/files/09/73/973224.973219.BG_33771_MPG_-FHD00Z026LP_118000_197520.mp4'
FILM_SHA = 'b92251003092debf88cc8fba566690e40a17a1f1f1dd0fc2570376b75c9c64aa'
STILLS = (875, 981, 1105, 1765, 1770)
CLIPS = (('wide', 795, 942), ('detail', 1710, 1789))
CROP = 'crop=1440:1080:240:0'


def source(url, known_path, expected):
    if known_path:
        data = known_path.read_bytes()
    else:
        identity = 'Honro Motion Reference Evidence/3.1 (https://github.com/sys8994/honro)'
        with urlopen(Request(url, headers={'User-Agent': identity}), timeout=90) as response:
            data = response.read()
    actual = sha256(data).hexdigest()
    if actual != expected:
        raise ValueError(f'{url} returned {actual}, expected {expected}')
    return data


def ffmpeg(film, filter_spec, *args):
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', str(film), '-an',
                    '-vf', filter_spec, *args], check=True)


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--out', type=Path, required=True)
    cli.add_argument('--photo', type=Path, help='Validate an already downloaded original photo')
    cli.add_argument('--film', type=Path, help='Validate an already downloaded original archive film')
    args = cli.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / 'Staande_wipschutter.jpg').write_bytes(source(PHOTO_URL, args.photo, PHOTO_SHA))
    with TemporaryDirectory(prefix='seolo-reference-') as temp:
        film = Path(temp) / 'archive.mp4'
        film.write_bytes(source(FILM_URL, args.film, FILM_SHA))
        for frame in STILLS:
            output = args.out / f'Zeeland_f{frame}.png'
            ffmpeg(film, f'select=eq(n\\,{frame}),{CROP}', '-frames:v', '1', '-threads', '1', str(output))
        for label, first, end in CLIPS:
            output = args.out / f'Zeeland_{label}_f{first}-{end}_25fps.mp4'
            ffmpeg(film, f'select=between(n\\,{first}\\,{end}),{CROP},scale=960:720,setpts=N/(25*TB)',
                   '-r', '25', '-c:v', 'libx264', '-threads', '2', '-crf', '18', '-pix_fmt', 'yuv420p',
                   '-movflags', 'faststart', str(output))
    receipt = {'photo': {'url': PHOTO_URL, 'sha256': PHOTO_SHA, 'license': 'CC0 1.0'},
               'film': {'url': FILM_URL, 'sha256': FILM_SHA, 'rights': 'Public Domain Mark 1.0'},
               'derivatives': {'stillFrames': STILLS, 'clips': CLIPS, 'clipFps': 25, 'crop': CROP}}
    (args.out / 'provenance.json').write_text(json.dumps(receipt, indent=2) + '\n')
    files = sorted(path for path in args.out.iterdir() if path.suffix in {'.jpg', '.png', '.mp4'})
    (args.out / 'SHA256SUMS').write_text(''.join(f'{sha256(path.read_bytes()).hexdigest()}  {path.name}\n' for path in files))
