"""Check the downloaded Actions ZIP, exact release files and native evidence."""

from argparse import ArgumentParser
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import unquote
from zipfile import ZipFile


class Gallery(HTMLParser):
    def __init__(self, names):
        super().__init__()
        self.names = names
        self.links = set()

    def handle_starttag(self, _, attrs):
        for field, value in attrs:
            if field in ('href', 'src'):
                linked = unquote(value)
                if linked not in self.names:
                    raise ValueError(f'Broken gallery path {linked}')
                self.links.add(linked)


def verify(bundle, revision, expected):
    if bundle.testzip():
        raise ValueError('ZIP CRC failed')
    names = set(bundle.namelist())
    identity = json.loads(bundle.read('identity.json'))
    if identity['revision'] != revision or identity['reviewedAndCapturedGlbSha256'] != expected:
        raise ValueError(f'Archive review identity differs: {identity}')
    accounted = {'SHA256SUMS'}
    for line in bundle.read('SHA256SUMS').decode().splitlines():
        digest, name = line.split('  ', 1)
        if sha256(bundle.read(name)).hexdigest() != digest:
            raise ValueError(f'Archive SHA-256 failed for {name}')
        accounted.add(name)
    if names != accounted:
        raise ValueError(f'Unmanifested archive files: {sorted(names-accounted)}')
    if sha256(bundle.read('exact/seolo.glb')).hexdigest() != expected:
        raise ValueError('Archived release GLB differs from the reviewed model')
    release = json.loads(bundle.read('exact/receipt.json'))
    if sha256(bundle.read('exact/manifest.json')).hexdigest() != release['manifestSha256']:
        raise ValueError('Archived manifest differs from release receipt')
    manifest = json.loads(bundle.read('exact/manifest.json'))['seolo']
    if release['blendSourcePath'] != manifest['model'] or release['blendSha256'] != manifest['sha256']:
        raise ValueError('Checked-out editable Blender source receipt does not match the release manifest')
    if json.loads(bundle.read('actor/identity.json'))['loadedGlbSha256'] != expected:
        raise ValueError('Isolated actor capture used different bytes')
    gallery = Gallery(names)
    gallery.feed(bundle.read('index.html').decode())
    native = []
    for path in ('practice/A01', 'practice/A09', 'stage-01', 'obstruction/wall', 'diagnostic/A09'):
        root = f'native/{path}'
        data = json.loads(bundle.read(f'{root}/live.json'))
        chart = data['identity']
        if chart['browserGlbSha256'] != expected or chart['manifestSha256'] != release['manifestSha256']:
            raise ValueError(f'Native {path} loaded inconsistent asset bytes')
        drift = [name for name, digest in release['runtimeFiles'].items() if chart['loadedRuntimeSha256'].get(name) != digest]
        if drift:
            raise ValueError(f'Native {path} runtime mismatch: {drift}')
        if len(data['trace']['launches']) != 1 or data['pageErrors'] or any('failure' in row for row in data['conditions']):
            raise ValueError(f'Native {path} launch/runtime test incomplete')
        native.append(path)
    if 'native/obstruction/headless-launch-contact.log' not in names:
        raise ValueError('Headless contact proof was not uploaded')
    return {'entries': len(names), 'galleryLinks': len(gallery.links), 'native': native,
            'movies': sorted(name for name in names if name.endswith('.mp4'))}


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('zip', type=Path)
    cli.add_argument('--revision', required=True)
    cli.add_argument('--model', required=True)
    cli.add_argument('--zip-sha', required=True)
    args = cli.parse_args()
    actual = sha256(args.zip.read_bytes()).hexdigest()
    if actual != args.zip_sha.removeprefix('sha256:'):
        raise ValueError(f'Downloaded archive digest differs: {actual}')
    with ZipFile(args.zip) as archive:
        print(json.dumps({'zipSha256': actual, **verify(archive, args.revision, args.model)}, indent=2))
