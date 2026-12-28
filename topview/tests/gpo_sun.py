"""Reproject visible receivers across a camera-only sweep on both renderers."""
import argparse
import base64
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from gpo_replay import SEED, aim, boot, focus, previous_renderer, serve, start


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('out', type=Path)
    cli.add_argument('stages', nargs='+', type=int)
    cli.add_argument('--qualities', nargs='+', default=['low','medium','high'])
    args = cli.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    probe = Path(__file__).with_suffix('.js').read_text(encoding='utf-8')
    with sync_playwright() as pw:
        for stage in args.stages:
            angles = None
            for previous in (True,False):
                label = 'old' if previous else 'new'
                with serve(previous_renderer() if previous else None) as url:
                    b,p=start(pw)
                    p.add_init_script(SEED)
                    p.emulate_media(reduced_motion='reduce')
                    boot(p,url,stage,'&quality=low&fps=0&idle=0',probe=False)
                    aim(p)
                    focus(p)
                    for quality in args.qualities:
                        row=p.evaluate(probe,dict(angles=angles,quality=quality))
                        angles=row['angles']
                        name=f'{stage}-{label}-{quality}'
                        for i,img in enumerate(row.pop('frames')):
                            (args.out/f'{name}-{i}.png').write_bytes(base64.b64decode(img))
                        (args.out/f'{name}.json').write_text(json.dumps(row),encoding='utf-8')
                        print(name,row['map'],row['sweep'],row['pair'],flush=True)
                        invalid = row['pair']['changed'] or any(row['sweep'][k] for k in ('moved','bakes','lift','liftBakes'))
                        if row['error'] or (not previous and invalid):
                            raise RuntimeError(name)
                    b.close()


if __name__ == '__main__':
    main()
