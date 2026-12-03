"""Resume the preserved M3.2 in-flight save, then retry using the current surface."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
from world3d_review import ready

KEY = 'honro-topview-1-profile-v1'


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    fixture=json.loads((Path(__file__).parent/'fixtures/yeonmok-flat-xyz.json').read_text())
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1180,'height':760})
        served,errors=[],[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('response',lambda r:served.append([r.url,r.status]) if 'yeonmok-world3d' in r.url or 'cte-act1-01-world3d' in r.url else None)
        page.add_init_script(f'localStorage.setItem({json.dumps(KEY)},{json.dumps(fixture["save"])})')
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_selector('.honro-title [data-action=continue]')
        page.evaluate("""()=>{
          const a=HonroApp,m=a.mount;
          window.m33Snapshots=[];
          a.mount=function(...args){
            const result=m.apply(this,args),e=this.engine,u=e.active,p=e.b.projectiles[0];
            m33Snapshots.push({revision:e.b.tvElevationRevision??null,projectile:p?.id??null,
              xyz:p?.xyz??null,foot:e.actorWorld(u),focus:u.focus,events:e.b.honroState.eventLog,shot:e.b.shot});
            return result;
          };
        }""")
        page.locator('.honro-title [data-action=continue]').first.click()
        page.wait_for_function('m33Snapshots.length===1 && HonroApp.scene?.worldStats?.frame>0')
        original=page.evaluate('m33Snapshots[0]')
        assert original['revision'] is None and original['xyz']==fixture['xyz']
        assert original['projectile']==fixture['shot'] and original['foot']==fixture['floor']
        assert original['events']==fixture['eventLog'] and original['focus']==fixture['cost']
        page.evaluate('HonroApp.retry()')
        ready(page)
        page.wait_for_function('m33Snapshots.length===2 && HonroApp.scene?.worldStats?.frame>0')
        retry=page.evaluate('m33Snapshots[1]')
        assert retry['revision'] and retry['shot']==0 and retry['xyz'] is None,retry
        saved=page.evaluate('key=>JSON.parse(localStorage.getItem(key)).honroBattle.tvElevationRevision',KEY)
        assert saved==retry['revision'],(saved,retry)
        assert any(url.endswith('/yeonmok-world3d.json') and code==200 for url,code in served),served
        assert retry['revision'].startswith('cte1-'),retry
        assert any(url.endswith('/cte-act1-01-world3d.json.gz') and code==200 for url,code in served),served
        assert not errors,errors
        report={'resumed':original,'retry':retry,'saved':saved,'packets':served}
        (args.out/'save.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps({'originalProjectile':original['projectile'],'newRevision':saved}))
        browser.close()


if __name__=='__main__':
    main()
