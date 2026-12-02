"""Capture eight committed CTE preset maps with the common editor renderer."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:3000/')
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    base = args.base.rstrip('/') + '/topview/editor/'
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 1440, 'height': 900})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base + 'presets/index.json')
        page.set_content('''<style>
          * { box-sizing: border-box }
          body { color:#dce8e6; background:#111b1f; margin:0; font:16px system-ui,sans-serif; padding:24px }
          h1 { margin:0 0 5px; font-size:24px }
          p { margin:0 0 16px; color:#a1b7b6 }
          main { display:grid; grid-template-columns:repeat(4,1fr); gap:14px }
          section { background:#192729; border:1px solid #415657; border-radius:7px; overflow:hidden }
          section div { padding:11px 12px 9px; display:flex; justify-content:space-between; align-items:baseline }
          span { color:#9dbeb9; font-size:12px }
          canvas { display:block;width:100%;height:310px }
        </style><h1>혼로 CTE1.7 지형 프리셋</h1><p id="spec"></p><main></main>''')
        stats = page.evaluate('''async base=>{
          const manifest=await(await fetch(base+'presets/index.json')).json();
          const [{createEditorViewport},{buildCtePacket}]=await Promise.all([
            import(base+'viewport.mjs'),import(new URL('../src/cte/map.mjs',base).href)]);
          const catalog=await(await fetch(new URL('../editable/terrain/doodads.json',base))).json();
          document.querySelector('#spec').textContent=`${manifest.width} × ${manifest.height} 셀 · ${manifest.cellMeters} m · Seed ${manifest.seed}`;
          return await Promise.all(manifest.presets.map(async preset=>{
            const section=document.createElement('section'),heading=document.createElement('div'),canvas=document.createElement('canvas');
            const name=document.createElement('b'),range=document.createElement('span');
            name.textContent=preset.name;range.textContent=preset.range+' m';
            heading.append(name,range);canvas.id=preset.id;section.append(heading,canvas);
            document.querySelector('main').append(section);
            const source=await(await fetch(base+preset.sample)).json(),packet=buildCtePacket(source,catalog,{draft:true});
            const viewport=createEditorViewport(canvas,{catalog});
            viewport.setOptions({grid:false,visible:{terrain:true,units:false,doodads:true,locations:true}});
            viewport.setMap(source,packet);viewport.fit();viewport.orbit(9,43);
            const z=source.terrain.heights;
            return {id:preset.id,min:Math.min(...z),max:Math.max(...z),cliffs:source.terrain.cliffEdges.length,
              diagnostics:packet.diagnostics};
          }));
        }''', base)
        assert len(stats) == 8 and all(not row['diagnostics'] for row in stats), stats
        assert [row['id'] for row in stats if row['cliffs']] == ['escarpment'], stats
        page.wait_for_timeout(1300)
        for row in stats:
            page.locator('#' + row['id']).screenshot(path=args.out / (row['id'] + '.jpg'), type='jpeg', quality=90)
        page.screenshot(path=args.out / 'presets.jpg', type='jpeg', quality=92, full_page=True)
        (args.out / 'presets.json').write_text(json.dumps(stats, indent=2) + '\n')
        assert not errors, errors
        browser.close()


if __name__ == '__main__':
    main()
