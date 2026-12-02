"""Render unit thumbnails from Honro's native 3D models and Idle poses.

Serve the repository root with an HTTP server, then run this script with
Playwright, Chromium and Pillow installed.
"""

import argparse
from base64 import b64decode
from io import BytesIO
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:3000/')
    parser.add_argument('--chromium', default='/usr/bin/chromium')
    parser.add_argument('--out', type=Path, default=ROOT / 'topview/editor/portraits')
    args = parser.parse_args()
    topview = args.base.rstrip('/') + '/topview/'
    args.out.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
            args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(topview + 'assets/characters3d/manifest.json')
        actors = page.evaluate("""async base => {
          const [{THREE}, {loadWorldActors}, {CTE_ACTORS}] = await Promise.all([
            import(base + 'characters/world-api.mjs'),
            import(base + 'src/world3d-actors.mjs'),
            import(base + 'src/cte/editor-actors.mjs')
          ]);
          const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
          renderer.setSize(384,384);
          renderer.toneMapping=THREE.NeutralToneMapping;
          const scene=new THREE.Scene(),group=new THREE.Group();
          scene.add(group,new THREE.HemisphereLight(0xfffaf2,0x9997aa,2.15));
          const key=new THREE.DirectionalLight(0xffecd0,2.7);
          key.position.set(3,5,4);
          const rim=new THREE.DirectionalLight(0xbcdbff,1.8);
          rim.position.set(-2,3,-3);
          scene.add(key,rim);
          const camera=new THREE.OrthographicCamera(-1,1,1,-1,.05,30);
          const library=await loadWorldActors(base,{finish:true},[]);
          const native=library.create(group,null,null);
          window.renderUnitPortrait=async id=>{
            const actor=CTE_ACTORS[id];
            await library.ensure(actor.model);
            const entry=native.createEntry({id},actor.model);
            native.setPose(entry,{clip:'Idle',phase:.12,active:true},0);
            const bounds=new THREE.Box3().setFromObject(entry.root,true);
            const center=bounds.getCenter(new THREE.Vector3());
            const span=bounds.getSize(new THREE.Vector3()).length()*.55;
            camera.position.copy(center).add(new THREE.Vector3(3,1.6,6));
            camera.lookAt(center);
            camera.left=camera.bottom=-span;
            camera.right=camera.top=span;
            camera.updateProjectionMatrix();
            renderer.render(scene,camera);
            const png=renderer.domElement.toDataURL('image/png').split(',')[1];
            native.remove(id,entry);
            return png;
          };
          return Object.keys(CTE_ACTORS);
        }""", topview)
        for actor in actors:
            raw = page.evaluate('id => renderUnitPortrait(id)', actor)
            image = Image.open(BytesIO(b64decode(raw))).convert('RGBA')
            box = image.getchannel('A').getbbox()
            if not box:
                raise ValueError(f'Empty portrait for {actor}')
            figure = image.crop(box)
            figure.thumbnail((114, 114), Image.Resampling.LANCZOS)
            portrait = Image.new('RGBA', (128, 128))
            portrait.alpha_composite(figure, ((128-figure.width)//2, (128-figure.height)//2))
            portrait.save(args.out / f'{actor}.webp', quality=92, method=6)
        if errors:
            raise RuntimeError(errors)
        browser.close()

    print(f'{len(actors)} native 3D thumbnails in {args.out}')


if __name__ == '__main__':
    main()
