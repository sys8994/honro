"""Freeze evidence against the reviewed release commit and active GLB bytes."""

from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re
import subprocess


def from_git(repo, revision, path):
    return subprocess.check_output(['git', 'show', f'{revision}:{path}'], cwd=repo)


def digest(data):
    return sha256(data).hexdigest()


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--repo', type=Path, default=Path.cwd())
    cli.add_argument('--revision', required=True)
    cli.add_argument('--sha', required=True)
    cli.add_argument('--out', type=Path, required=True)
    args = cli.parse_args()
    if not re.fullmatch('[0-9a-f]{40}', args.revision) or not re.fullmatch('[0-9a-f]{64}', args.sha):
        cli.error('Supply the full reviewed commit and GLB SHA-256')
    paths = ['index.html', 'topview', 'web', 'assets/bgm', 'art/characters3d/seolo']
    subprocess.run(['git', 'diff', '--exit-code', args.revision, 'HEAD', '--', *paths], cwd=args.repo, check=True)
    subprocess.run(['git', 'diff', '--exit-code', 'HEAD', '--', *paths], cwd=args.repo, check=True)
    manifest_path = 'topview/assets/characters3d/manifest.json'
    manifest_bytes = from_git(args.repo, args.revision, manifest_path)
    entry = json.loads(manifest_bytes)['seolo']
    model_bytes = from_git(args.repo, args.revision, entry['glb'])
    blend_bytes = from_git(args.repo, args.revision, entry['model'])
    if args.sha != entry['glbSha256'] or args.sha != digest(model_bytes):
        raise ValueError('Release blob SHA-256 differs from the reviewed model or manifest')
    if digest(blend_bytes) != entry['sha256']:
        raise ValueError('Release Blender source differs from the manifest')
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / 'seolo.glb').write_bytes(model_bytes)
    (args.out / 'manifest.json').write_bytes(manifest_bytes)
    receipt = {'releaseRevision': args.revision, 'glbSha256': args.sha, 'blendSha256': digest(blend_bytes),
               'blendSourcePath': entry['model'],
               'blendSourceUrl': f'https://github.com/sys8994/honro/blob/{args.revision}/{entry["model"]}',
               'manifestSha256': digest(manifest_bytes),
               'runtimeFiles': {path: digest(from_git(args.repo, args.revision, path)) for path in (
                   'index.html', 'topview/src/engine.mjs', 'topview/src/world3d-view.mjs',
                   'topview/src/seolo-archery.mjs', 'topview/src/seolo-launch.mjs',
                   'topview/src/seolo-launch-sockets.mjs', 'topview/src/world3d-actors.mjs',
                   'topview/src/world3d-combat.mjs', 'topview/src/world3d-projectiles.mjs', 'topview/generated/native.json')}}
    (args.out / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
