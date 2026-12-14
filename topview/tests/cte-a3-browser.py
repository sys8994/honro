"""Run the F5 compiler in Chromium against real campaign packets, without rendering."""
import os
import sys
from playwright.sync_api import sync_playwright


def check(browser, base, stage):
    page = browser.new_page()
    # Same origin for Web Crypto, imports and gzip. Avoid starting the editor
    # or a game loop while comparing two large packets.
    page.goto(base.rstrip('/') + '/topview/editor/editor.css')
    result = page.evaluate("""async stage => {
      const {loadCteEditorField} = await import('../src/cte/editor-playtest.mjs');
      async function read(path) {
        const r = await fetch('../' + path);
        if (!r.ok) throw Error(path + ' ' + r.status);
        return r;
      }
      const catalog = await (await read('editable/terrain/doodads.json')).json();
      const source = await (await read('editable/cte/act1-' + stage + '/final.hmap.json')).text();
      const f5 = await loadCteEditorField(catalog, source);
      const file = await read('data/cte-act1-' + stage + '-world3d.json.gz');
      const shipped = await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).json();
      const keys = ['elevationRevision', 'cte', 'surfaces', 'collision', 'surfaceFields', 'falls', 'placements'];
      const mismatch = keys.filter(k => JSON.stringify(f5[k]) !== JSON.stringify(shipped[k]));
      return {revision: f5.elevationRevision, shipped: shipped.elevationRevision, mismatch};
    }""", stage)
    page.close()
    print(stage, result, flush=True)
    return not result['mismatch']


if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3193/'
    stages = sys.argv[2:] or [f'{n:02d}' for n in range(1, 11)]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'))
        failures = [stage for stage in stages if not check(browser, root, stage)]
        browser.close()
        if failures:
            raise SystemExit('F5 mismatch in ' + ', '.join(failures))
