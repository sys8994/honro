"""Audit every selectable hero action and compare controlled outcomes in the shipped field."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from review_campaign_terrain import open_stage


def run(page, url, output):
    open_stage(page, url, 5)
    cases = page.evaluate(Path(__file__).with_name('projectile_cases.js').read_text())
    rows = page.evaluate("""() => {
      const C=HONRO_CORE,base=HonroApp.engine.b,rows=[];
      for(const s of Object.values(C.SKILLS).filter(s=>/^[AMSO][0-9]+$/.test(s.id)&&!s.enemyOnly)){
        for(const angle of [25,143,-85])for(const power of [.05,.7]){
          const b=structuredClone(base),e=new HonroTopview.Engine(b),u=e.active;
          Object.assign(u,{cls:s.cls,loadout:[s.id],focus:10000,maxFocus:10000,ranks:{[s.id]:8},acted:false});
          b.mode='practice';
          const aim=e.predict(u,s,angle,power),fired=e.fire(s.id,angle,power);
          const roots=[...b.projectiles],p=roots[Math.floor(roots.length/2)],modes=new Set();
          let frames=0,impact=null;
          while(frames++<2000&&b.projectiles.length){
            for(const q of [...b.projectiles]){
              const before=q.mode;modes.add(q.mode);e.stepProjectile(q,C.STEP);
              if(q===p&&!impact&&(before!==q.mode||!b.projectiles.includes(q)||q.returning||q.wraithState==='manifest'))impact={x:q.x,y:q.y};
            }
          }
          const error=impact?Math.hypot(aim.x-impact.x,aim.y-impact.y):null;
          rows.push({id:s.id,name:s.name,angle,power,fired,frames,modes:[...modes],error,
            pass:fired&&!b.projectiles.length&&(error===null||error<.05)&&(!p?.body||e.grounded(u))});
        }
      }
      return rows;
    }""")
    output.mkdir(parents=True, exist_ok=True)
    report = {'chapter': 5, 'cases': cases, 'casts': rows}
    (output / 'projectiles.json').write_text(json.dumps(report, ensure_ascii=False, indent=1))
    failed = [k for k, v in cases.items() if not v['pass']] + [r for r in rows if not r['pass']]
    if failed:
        raise AssertionError(failed)
    print(f'{len(rows)} casts, {len(cases)} outcome comparisons passed')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--base', required=True)
    cli.add_argument('--out', required=True, type=Path)
    args = cli.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox'])
        run(browser.new_page(), args.base, args.out)
