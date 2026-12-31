"""Wait for an identified Pages deployment, then attest its public runtime bytes."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def fetch(url, headers=None):
    try:
        with urlopen(Request(url, headers=headers or {}), timeout=12) as response:
            return response.read()
    except HTTPError as error:
        if error.code == 404:
            return None
        raise


def digest(content):
    return hashlib.sha256(content).hexdigest() if content is not None else None


def checked_paths():
    native = json.loads(Path('topview/generated/native.json').read_bytes())
    index = Path('index.html').read_text(encoding='utf-8')
    dss = index.split('data-dss-packet="', 1)[1].split('"', 1)[0]
    yield '', 'index.html'
    published = [
        native['project'], *native['modules'], *native.get('optional', []), *native['styles'],
        dss, 'topview/generated/native.json',
        *[f['path'] for g in native.get('publishedGenerations', []) for f in g['files']
          if f.get('addressing') == 'native-address-mutation-20261206'],
        *[f'topview/src/{name}.mjs' for name in (
            'boot', 'install', 'control-style', 'dss-startup', 'dss-player', 'title/view', 'actor-highlight', 'convoy-lanterns',
            'world3d-view', 'world3d-coordinates', 'perspective', 'ui2-rest', 'rest-layout', 'rest-idle', 'world3d-actors', 'cloth-fall', 'actor-lods', 'seolo-archery', 'terrain',
            'flight', 'inverse-ballistics', 'campaign-field', 'cte/campaign-placement', 'cte/quest-progress', 'cte/quest-guidance', 'cte/quest-feedback', 'minimap-frame', 'arrival-radius', 'seolo-hands', 'tactical-camera', 'cutscene-poses',
            'world3d-horizon', 'world3d-sky', 'world3d-light', 'ui2-rest-audio', 'hold-action',
            'cte/drawn-exits', 'cte/drawn-spots', 'rebirth/sky',
            'act1-cutscenes', 'cutscene-art', 'cutscene-director', 'chapter-motion', 'world3d-prop-lods',
            'world3d-props', 'world3d-vegetation-deform', 'cte/vegetation', 'perspective',
            'ui-shell', 'desktop-hud', 'aim-instrument', 'rest-view-owner', 'rest-targets', 'field-viewport', 'tactical-camera', 'engine', 'movement-budget', 'body',
            'hpx-body', 'hpx-world', 'hpx-footing', 'hpx-parameters', 'hpx-attacks',
            'genesis/unsang', 'act2-cutscenes/05', 'act2-cutscenes/06', 'act2-cutscenes/07', 'frame-pacing',
            'rebirth/act2/05', 'rebirth/act2/06', 'rebirth/act2/07', 'rebirth/act2/veil', 'rebirth/act2/cloudsea', 'scene-ready',
            'actor-geometry', 'actor-geometry-data', 'character-motion', 'motion-pose', 'motion-presentation', 'hwigyeom-motion',
            'world3d-combat', 'world3d-collision', 'hpx-scenery', 'world3d-scenery', 'world3d-overlay',
            'world3d-terrain', 'world3d-boundaries', 'world3d-materials', 'cte/map', 'cte/boundaries', 'cte/rock-surface', 'cte/terrain-surface',
            'cte/terrain-sculpt', 'cte/terrain-finish', 'cte/environment-catalog', 'cte/editor-actors',
            'world3d-camera-cutaway', 'world3d-camera-impact',
            'world3d-skill-geometry', 'world3d-renderer',
            'world3d-projectiles', 'world3d-vfx-flight', 'world3d-vfx-ink', 'world3d-vfx-lodged', 'world3d-artq-effects', 'seolo-launch',
            'seolo-foot-contact', 'seolo-launch-sockets', 'seolo-rest-bow',
        )],
        'topview/assets/characters3d/manifest.json',
        *[f'topview/assets/characters3d/{actor}.glb' for actor in ('seolo', 'hwigyeom', 'damheo', 'sodan')],
        'topview/maintenance.css', 'topview/armory.css', 'topview/panel-art.css', 'topview/style.css',
        'topview/assets/ui3b/joinery-panel.webp',
        'topview/assets/ui3b/journey-hanji.webp',
        *[f'topview/assets/ui3b/woodwork-{role}.webp' for role in ('entry', 'active', 'action', 'heading')],
        'topview/assets/world3d/act1/soul-knot.glb',
        'topview/assets/world3d/act1/cut-log.glb',
        'topview/editable/terrain/doodads.json', 'topview/assets/world3d/act1/pine-bark.webp',
        *[f'topview/assets/world3d/props/sacred-zelkova{suffix}' for suffix in ('.glb', '-far.glb', '.webp')],
        'topview/assets/sound/yeonmok/branch.mp3',
        'topview/assets/sound/yeonmok/evening.mp3', 'topview/assets/sound/yeonmok/canopy.mp3',
        'topview/ui.css', 'topview/ui3b.css', 'topview/ui4.css', 'topview/typography.css',
        *[f'topview/assets/ui4/{name}.svg' for name in ('deck', 'ink', 'knot', 'rim', 'turn', 'banner', 'bolt', 'actions')],
        *[f'topview/data/cte-act1-{stage:02d}-world3d.json.gz' for stage in range(1, 11)],
        *[f'topview/data/cte-act2-{stage:02d}-world3d.json.gz' for stage in (5, 6, 7)],
        'topview/data/cte-lab-world3d.json.gz', 'topview/editable/cte/cte-lab.hmap.json',
        'topview/data/cte-practice-act1-world3d.json.gz',
        'topview/editable/cte/dss/title-naru/final.hmap.json', 'topview/editable/worldcraft/pine-gate.hmap.json',
        *[f'topview/editor/presets/{name}.hmap.json' for name in (
            'plain', 'rolling', 'escarpment', 'valley', 'basin', 'pass', 'mixed', 'ridged')],
        *[f'topview/editor/{name}.mjs' for name in (
            'terrain-kit', 'terrain-preset', 'random-terrain', 'landform-presets', 'map-draft', 'map-draft-ecology',
            'environment-layout', 'boundary-edit', 'viewport', 'terrain-edit', 'map-size', 'map-size-dialog')],
        'topview/editor/index.html', 'topview/editor/playtest.html', 'topview/editor/editor.mjs',
        'topview/editor/editor.css',
        'topview/characters/world-api.mjs',
        *[f'topview/face-editor/{name}' for name in (
            'index.html', 'editor.css', 'editor.mjs', 'view.mjs', 'shape.mjs', 'state.mjs', 'session-store.mjs',
            'seolo-basis.json', 'seolo-basis.bin', 'seolo-reference.webp',
            'hwigyeom-runtime.mjs', 'hwigyeom-runtime-view.mjs', 'hwigyeom-reference.webp', 'candidates/hwigyeom-mint-1.glb',
            'damheo-runtime.mjs', 'damheo-runtime-view.mjs',
            'seolo-runtime.mjs', 'seolo-runtime-view.mjs', 'sodan-f03.mjs', 'sodan-f03-view.mjs', 'sodan-user-preset.mjs',
            'sodan-v7.mjs', 'sodan-v7-view.mjs', 'sodan-v8-preset.mjs', 'candidates/sodan-v7.glb',
            'catalog.mjs', 'face-paint.mjs', 'character-shape.mjs', 'rig-contact.mjs', 'surface-order.mjs', 'candidates.json',
            *(f'candidates/{hero}.glb' for hero in ('seolo', 'hwigyeom', 'damheo', 'sodan')),
            *(f'{hero}-parts.{ext}' for hero in ('seolo', 'hwigyeom', 'damheo', 'sodan') for ext in ('json', 'bin')),
        )],
        *[f'topview/editable/cte/act1-{stage:02d}/final.hmap.json' for stage in range(1, 11)],
    ]
    yield from ((path, path) for path in dict.fromkeys(published))


class Release:
    def __init__(self):
        self.target = os.environ['GITHUB_SHA']
        self.repo = os.environ['GITHUB_REPOSITORY']
        self.base = os.environ['PUBLIC_ROOT']
        self.api_base = os.environ.get('GITHUB_API_URL', 'https://api.github.com') + '/repos/' + self.repo
        self.api_headers = {'Accept': 'application/vnd.github+json'}
        if token := os.environ.get('GH_TOKEN'):
            self.api_headers['Authorization'] = 'Bearer ' + token
        self.paths = dict(checked_paths())
        self.expected = {url: digest(subprocess.check_output(['git', 'show', f'{self.target}:{path}']))
                         for url, path in self.paths.items()}
        self.relations = {self.target: 'identical'}

    def api(self, endpoint):
        return json.loads(fetch(self.api_base + endpoint, self.api_headers))

    def active(self):
        query = urlencode({'environment': 'github-pages', 'ref': 'master', 'per_page': 10})
        for deployment in self.api('/deployments?' + query):
            status = self.api(f"/deployments/{deployment['id']}/statuses?per_page=1")
            if status and status[0]['state'] == 'success':
                return deployment, status[0]
        return {}, {}

    def relation(self, sha):
        if sha not in self.relations:
            comparison = self.api(f'/compare/{self.target}...{sha}')
            self.relations[sha] = comparison['status']
        return self.relations[sha]

    def differences(self, paths, cache_key=None):
        suffix = '?' + urlencode({'verify': cache_key}) if cache_key else ''
        with ThreadPoolExecutor(max_workers=6) as pool:
            observed = pool.map(lambda url: digest(fetch(self.base + url + suffix)), paths)
            return {url: actual for url, actual in zip(paths, observed) if actual != self.expected[url]}

    def confirmed_replacement(self, sha, differences):
        root = f'https://raw.githubusercontent.com/{self.repo}/{sha}/'
        for url, actual in differences.items():
            if digest(fetch(root + self.paths[url])) != actual:
                return False
        return True


def record(release, outcome, deployment, status, path):
    data = {'outcome': outcome, 'checkout': release.target,
            'deployment': deployment['id'], 'deployed_sha': deployment['sha'],
            'status_url': status.get('target_url'), 'paths': len(release.paths)}
    print(json.dumps(data), flush=True)
    if path:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, indent=2) + '\n', encoding='utf-8')
    if output := os.environ.get('GITHUB_OUTPUT'):
        with open(output, 'a', encoding='utf-8') as handle:
            print(f'outcome={outcome}', file=handle)
    if summary := os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(summary, 'a', encoding='utf-8') as handle:
            print(f"- **{outcome}** · checkout `{release.target}` · Pages `{deployment['sha']}` "
                  f"([deployment]({status.get('target_url')}))", file=handle)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--post', action='store_true')
    parser.add_argument('--receipt', type=Path)
    args = parser.parse_args()
    release = Release()
    # Build/activation and CDN are separate phases. Start the CDN window only
    # once GitHub reports a successful deployment that could serve this tree.
    build_deadline = time.monotonic() + (65 if args.post else 17 * 60)
    cdn_deadline = None
    last = None
    last_deployment = None
    last_mismatch = None
    older_differences = {}
    fingerprints = ('', 'topview/generated/native.json', 'topview/data/cte-act1-01-world3d.json.gz')
    while time.monotonic() < (cdn_deadline or build_deadline):
        try:
            deployment, status = release.active()
            sha = deployment.get('sha')
            detail = 'No successful master Pages deployment observed'
            if sha:
                relation = release.relation(sha)
                if sha != last_deployment:
                    last_deployment = sha
                    cdn_deadline = time.monotonic() + (65 if args.post else 180) if relation in ('identical', 'ahead') else None
                if relation == 'diverged':
                    raise SystemExit(f'Pages deployment {sha} diverges from checked-out master {release.target}')
                if relation == 'behind':
                    if sha not in older_differences:
                        older_differences[sha] = release.differences(fingerprints) or release.differences(release.paths)
                    diff = older_differences[sha]
                else:
                    diff = release.differences(release.paths)
                if not diff:
                    record(release, 'matched', deployment, status, args.receipt)
                    return
                if relation == 'ahead' and release.confirmed_replacement(sha, diff):
                    record(release, 'superseded', deployment, status, args.receipt)
                    return
                detail = f"Active deployment {sha} ({relation}). Ordinary URL mismatch: {list(diff)[:8]}"
                observation = (sha, dict(diff))
                if relation in ('ahead', 'identical') and observation != last_mismatch:
                    last_mismatch = observation
                    fresh = release.differences(diff, cache_key=f'{release.target}-{time.time_ns()}')
                    print(f"Cache-bypassed mismatch for {sha}: {list(fresh)[:8]}", flush=True)
        except (URLError, TimeoutError) as error:
            detail = f'Pages or deploy-status request needs retry: {error}'
        if detail != last:
            print(detail, flush=True)
            last = detail
        time.sleep(12)
    raise SystemExit(f'Could not attest Pages runtime for {release.target}: {last}')


if __name__ == '__main__':
    main()

