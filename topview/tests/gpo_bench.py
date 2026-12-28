"""Build and cross-test the GPO pair on localhost with accelerated Chrome."""
import argparse
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import subprocess
import sys
from tempfile import mkdtemp
from threading import Thread

from playwright.sync_api import sync_playwright
from genesis_bench import exercise, require_device

ROOT = Path(__file__).resolve().parents[2]
PROBE = Path(__file__).with_name('gpo_probe.js').read_text(encoding='utf-8')
CASES = {'A': (0, 0), 'B': (0, 0), 'C60': (60, 0), 'C30': (30, 0), 'D': (30, 1),
         'M': (0, 0), 'L': (0, 0)}
QUALITY = {'M': 'medium', 'L': 'low'}


def describe(values):
    if not values:
        return None
    values = sorted(values)
    return {f'p{p}': values[math.ceil(p * len(values) / 100) - 1] for p in (50, 95, 99)}


def phases(rows, ticks, marks):
    result = {}
    for start, end in zip(marks, marks[1:]):
        name, t0, t1 = start['name'], start['t'], end['t']
        if name in ('end', 'waterEnd') or t1 <= t0:
            continue
        frames = [x for x in rows if t0 <= x['at'] < t1]
        work = [x for x in ticks if t0 <= x['t'] < t1]
        seconds = (t1-t0)/1000
        dt = [b['at']-a['at'] for a, b in zip(frames, frames[1:])]
        gpu = [x['gpuMs'] for x in frames if 'gpuMs' in x]
        result[name] = dict(
            seconds=seconds, submitted=len(frames), fps=len(frames)/seconds,
            intervalMs=describe(dt), maximumMs=max(dt, default=None),
            stalls100=sum(v >= 100 for v in dt),
            firstSubmitMs=frames[0]['at']-t0 if frames else None,
            mainTickMs=describe([x['ms'] for x in work]),
            mainMsPerSecond=sum(x['ms'] for x in work)/seconds,
            idleTicks=sum(bool(x.get('idle')) for x in work),
            skippedTickMs=describe([x['ms'] for x in work if not x['paint']]),
            pipelineMs=describe([x['pipelineMs'] for x in frames]),
            pipelineMsPerSecond=sum(x['pipelineMs'] for x in frames)/seconds,
            gpuSamples=len(gpu), gpuMs=describe(gpu),
            gpuMsPerSecond=sum(gpu)/seconds if gpu and len(gpu)==len(frames) else None,
            skippedTicks=sum(not x['paint'] for x in work),
            bufferBytes=describe([x['bufferBytes'] for x in frames]),
            bufferBytesPerSecond=sum(x['bufferBytes'] for x in frames)/seconds,
            **{k: describe([x[k] for x in work if x.get(k) is not None])
               for k in ('guideMs', 'projectileVisualMs', 'shadowSubmitMs', 'shadowTriangles', 'frameWorkMs')},
            **{k+'PerSecond': sum(x[k] for x in frames)/seconds for k in ('calls', 'triangles')},
            **{k: describe([x[k] for x in frames]) for k in ('calls', 'triangles', 'textures', 'geometries')})
    return result


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class BenchServer(ThreadingHTTPServer):
    # A cold entry requests dozens of ES modules and textures at once.
    request_queue_size = 128


@contextmanager
def build(directory, ref):
    # Only use directories just created by this process. No shared preview,
    # port, node_modules, build output or working copy.
    dest = Path(mkdtemp(dir=directory))
    git = ['git', '-C', str(ROOT), 'worktree']
    npm = 'npm.cmd' if os.name == 'nt' else 'npm'
    subprocess.run([*git, 'add', '--detach', str(dest), ref], check=True)
    try:
        for command in (['ci', '--ignore-scripts'], ['--prefix', 'game', 'ci'], ['run', 'build']):
            subprocess.run([npm, *command], cwd=dest, check=True)
        with BenchServer(('127.0.0.1', 0), partial(Local, directory=str(dest))) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield f'http://127.0.0.1:{server.server_port}/'
            finally:
                server.shutdown()
                thread.join()
    finally:
        subprocess.run([*git, 'remove', '--force', str(dest)], check=True)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path, help='New results directory outside the repository')
    cli.add_argument('--base', default='97b19b1e9fb1669dabca0cc6dcc63a9c0582b19e')
    cli.add_argument('--headless', action='store_true', help='Use Chrome headless with hardware GPU checks')
    cli.add_argument('--msaa', type=int, choices=[0, 4], default=0)
    cli.add_argument('--runs', type=int, default=3, help='Reverse case order on even passes')
    cli.add_argument('--route', choices=['journey', 'direct', 'both'], default='both')
    cli.add_argument('--chrome', help='Optional Chrome executable path')
    args = cli.parse_args()
    root = args.out.resolve()
    if args.runs < 1 or root.is_relative_to(ROOT) or root.exists():
        cli.error('Use a positive run count and a new directory outside the repository')
    launch = dict(executable_path=args.chrome) if args.chrome else dict(channel='chrome')
    routes = ['direct', 'journey'] if args.route == 'both' else [args.route]
    refs = [subprocess.check_output(['git', 'rev-parse', '--verify', '--end-of-options', ref+'^{commit}'],
                                    cwd=ROOT, text=True).strip() for ref in (args.base, 'HEAD')]
    with sync_playwright() as pw:
        def chrome(preflight=False):
            no_display = sys.platform == 'linux' and not (os.getenv('DISPLAY') or os.getenv('WAYLAND_DISPLAY'))
            return pw.chromium.launch(**launch, headless=args.headless or (preflight and no_display),
                                      args=['--window-size=1280,800', '--enable-gpu', '--enable-webgl-draft-extensions'])

        def check(browser):
            gpu = browser.new_browser_cdp_session().send('SystemInfo.getInfo')['gpu']
            require_device(gpu['auxAttributes'].get('glRenderer'))
            return gpu['devices']

        browser = chrome(True)
        try:
            check(browser)
        finally:
            browser.close()
        root.mkdir(parents=True)
        with build(root, refs[0]) as base, build(root, refs[1]) as candidate:
            for route in routes:
                for run in range(args.runs):
                    reference = None
                    for case in reversed(CASES) if run % 2 else CASES:
                        fps, idle = CASES[case]
                        level = QUALITY.get(case, 'high')
                        browser = chrome()
                        try:
                            devices = check(browser)
                            page = browser.new_page(viewport=dict(width=1240, height=680), device_scale_factor=1.5)
                            page.add_init_script('window.__REBIRTH_DEV=true')
                            test = exercise(page, base if case == 'A' else candidate, route, args.msaa,
                                            flags=f'&fps={fps}&idle={idle}&quality={level}', probe=PROBE)
                            if case != 'A' and test['quality']['film']['quality'] != level:
                                raise RuntimeError('Unexpected graphics quality')
                            if case != 'A' and page.evaluate('g1.a.scene.pacer.settings') != dict(fps=fps, idle=bool(idle)):
                                raise RuntimeError('Unexpected frame controls')
                            meter = page.evaluate('g1.meter()')
                            stats = phases(**meter)
                            test.update(browser=browser.version, devices=devices, refs=refs, case=case,
                                        meter=meter, submissions=stats)
                            path = root / f'{route}-{run+1}-{case}.json'
                            path.write_text(json.dumps(test, indent=2), encoding='utf-8')
                            print(path, stats['idle'], flush=True)
                            quality = test['quality']
                            key = (browser.version, quality['device'], quality['lookMinutes'], quality['weather'],
                                   quality['film']['width'], quality['film']['height'], test['outcome'])
                            if reference is not None and key != reference:
                                raise RuntimeError(f'Unmatched run: {key} vs {reference}')
                            reference = key
                            if not stats['idle']['submitted'] or (case == 'D' and not stats['idle']['idleTicks']):
                                raise RuntimeError('No measured submissions or idle did not engage')
                        finally:
                            browser.close()


if __name__ == '__main__':
    main()
