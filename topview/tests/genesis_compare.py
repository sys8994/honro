"""One command from the A2 checkout: python topview/tests/genesis_compare.py"""
import argparse
import contextlib
import functools
import http.server
import importlib.util
import json
import os
import platform
from pathlib import Path
import shutil
import statistics
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
BASE = 'e2568c5c350a90235ff10c46de47d6f8bdeb8aa2'
BENCH = Path(__file__).with_name('genesis_bench.py').resolve()


def command(*args, cwd=ROOT):
    subprocess.run(args, cwd=cwd, check=True)


def build(revision, package, dest):
    # Only committed files, including for the candidate. No checkout or
    # generated files in either author's worktree are touched.
    npm = shutil.which('npm')
    if not npm:
        raise RuntimeError('Install Node and npm')
    with tempfile.TemporaryDirectory(dir=ROOT / '_local') as folder:
        with subprocess.Popen(['git', 'archive', '--format=tar', revision],
                              cwd=ROOT, stdout=subprocess.PIPE) as proc:
            with tarfile.open(fileobj=proc.stdout, mode='r|') as tree:
                tree.extractall(folder, filter='data')
            if proc.wait():
                raise RuntimeError('Missing source commit ' + revision)
        command(npm, 'ci', '--ignore-scripts', cwd=folder)
        command(npm, '--prefix', 'game', 'ci', cwd=folder)
        command(npm, 'run', 'build', cwd=folder)
        command('node', 'tools/rebirth/package-preview.mjs', dest, package, cwd=folder)


class Static(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}

    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve(root):
    handler = functools.partial(Static, directory=str(root))
    with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            url = f'http://127.0.0.1:{server.server_port}/'
            with urllib.request.urlopen(url, timeout=10) as response:
                if response.read() != (root / 'index.html').read_bytes():
                    raise RuntimeError('Wrong local server')
            yield url
        finally:
            server.shutdown()
            thread.join()


def compare(out):
    # Keep individual runs. A single frame or cold stall is not a rate.
    report = {}
    for route in ('direct', 'journey'):
        for msaa in (0, 4):
            key = f'{route}-msaa{msaa}'
            builds = [[json.loads((out / f'{key}-{i}-{j}.json').read_text(encoding='utf-8'))
                       for i in range(1, 4)] for j in (1, 2)]
            first = builds[0][0]
            for row in builds[0]+builds[1]:
                if any(row[k] != first[k] for k in ('browser', 'quality', 'outcome')):
                    raise RuntimeError(f'{key}: different quality, hardware or gameplay. Inspect raw files.')
            report[key] = {}
            for phase in first['phases']:
                metrics = {}
                for name in ('ms', 'fps', 'p95', 'p99', 'maximum', 'stalls100'):
                    values = [[r['phases'][phase].get(name) for r in rows] for rows in builds]
                    if any(None in v for v in values):
                        continue
                    metrics[name] = dict(g1=values[0], a2=values[1], medians=list(map(statistics.median, values)))
                report[key][phase] = metrics
    (out / 'comparison.json').write_text(json.dumps(report, indent=2), encoding='utf-8')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chrome', help='Path to installed Chrome (default: Chrome stable)')
    parser.add_argument('--prepare-only', action='store_true', help='CPU build / server test only. No frame data.')
    parser.add_argument('--keep-builds', action='store_true')
    args = parser.parse_args()
    local = ROOT / '_local'
    local.mkdir(exist_ok=True)
    python = sys.executable
    if importlib.util.find_spec('playwright') is None:
        env = local / 'genesis-python'
        python = env / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
        if not python.exists():
            command(sys.executable, '-m', 'venv', env)
        command(python, '-m', 'pip', 'install', 'playwright>=1.50,<2')
    out = Path(tempfile.mkdtemp(prefix='g1-a2-'+time.strftime('%Y%m%d-%H%M%S-'), dir=local))
    print('Results:', out, flush=True)
    chrome = ['--chrome', args.chrome] if args.chrome else []
    if not args.prepare_only:
        command(python, BENCH, out, '--preflight', *chrome)
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True).strip()
    if subprocess.run(['git', 'cat-file', '-e', BASE], cwd=ROOT).returncode:
        command('git', 'fetch', '--no-tags', 'origin', BASE)
    if head == BASE:
        raise RuntimeError('Run from the A2 source checkout')
    meta = dict(base=BASE, candidate=head, os=platform.platform(), cpuOnly=args.prepare_only)
    (out / 'sources.json').write_text(json.dumps(meta, indent=2), encoding='utf-8')
    with contextlib.ExitStack() as stack:
        folder = out if args.keep_builds else Path(stack.enter_context(tempfile.TemporaryDirectory(dir=local)))
        build(BASE, 'genesis-g1', folder / 'g1')
        build(head, 'genesis-g1-a2', folder / 'a2')
        urls = [stack.enter_context(serve(folder / name)) for name in ('g1', 'a2')]
        print('Local servers:', *urls, flush=True)
        if args.prepare_only:
            command(python, BENCH, out, *urls, '--route', 'prepare', '--runs', '1', *chrome)
            return
        # Probe the shipping defaults, including optional GPU timers, separately.
        command(python, BENCH, out / 'pilot', *urls, '--defaults', '--runs', '1', *chrome)
        for route in ('direct', 'journey'):
            for msaa in ('0', '4'):
                command(python, BENCH, out, *urls, '--route', route, '--msaa', msaa, '--runs', '3', *chrome)
        compare(out)
        print(out / 'comparison.json')


if __name__ == '__main__':
    main()
