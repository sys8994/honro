"""Photograph the native Act I cast in chapter 10, including a controlled orientation comparison."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter

cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('--base',required=True)
cli.add_argument('--checkpoint',required=True,type=Path)
cli.add_argument('--out',required=True,type=Path)
args=cli.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1080,'height':640},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(args.base,wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp')
    page.evaluate('s=>localStorage.setItem(HonroTopview.profileKey,s)',args.checkpoint.read_text())
    page.reload(wait_until='domcontentloaded')
    enter_chapter(page)
    while page.locator('[data-action=dialogue-skip]:visible').count():
        page.locator('[data-action=dialogue-skip]:visible').first.click()
    page.wait_for_function('HonroApp.engine?.b.honroStage===10 && HonroApp.canInput()')
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
    page.screenshot(path=args.out/'entry.png')
    report={}
    # Temporarily seat the original four actors on the same open stretch of the west road.
    # All rendering, shadows, occlusion and grading still come from the running game.
    for direction,xy in [('south',[0,1]),('southwest',[-1,1]),('west',[-1,0]),('northwest',[-1,-1]),('north',[0,-1]),('northeast',[1,-1]),('east',[1,0]),('southeast',[1,1])]:
        for zoom in [1.7,1.19]:
            rows=page.evaluate("""([heading,zoom])=>{
              const a=HonroApp,e=a.engine,t=HonroTopview,s=a.scene;
              const pt=t.space.point('start'),u=['p-archer','p-mage','p-knight','boss'].map(id=>e.unit(id));
              const center={x:pt.x+455,y:pt.y-80};
              u.forEach((v,i)=>{
                const p=t.space.free({x:center.x+(i-1.5)*230,y:center.y+(i%2)*54},v.r);
                v.x=p.x;v.y=p.y+v.h/2;v.tvHeading=t.projection.inverse(...heading);v.moving=0;v.anim=0;
              });
              s.placeCamera(s.cx,s.cy,zoom);s.centerAt(center.x,center.y);
              return u.map(v=>[v.id,v.name,v.x,v.y-v.h/2]);
            }""",[xy,zoom])
            page.wait_for_timeout(240)
            positions=page.evaluate("""rows=>rows.map(([id,name,x,y])=>({id,name,...HonroApp.scene.screenPoint(x,y)}))""",rows)
            key=f'{direction}-{zoom}';report[key]=positions
            page.screenshot(path=args.out/(key+'.png'))
    (args.out/'camera.json').write_text(json.dumps({'rows':report,'errors':errors},ensure_ascii=False,indent=2))
    browser.close()
    assert not errors,errors
