"""Exercise the isolated Yeonmok entry and optionally capture the actual 3D battlefield."""
import argparse
import json
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter


def ready(page):
    while page.locator('[data-action=dialogue-next]:visible').count():
        page.locator('[data-action=dialogue-next]:visible').first.click()
    page.wait_for_function('HonroApp.canInput() && !HonroStory.turnPaused(HonroApp)')


def frame(page, x, y, far=False):
    return page.evaluate("""([x,y,far])=>{
      const s=HonroApp.scene;
      s.centerAt(x,y,true);s.manual=true;
      if(far)s.placeCamera(s.cx,s.cy,.01);
      const point=s.screenPoint(x,y),back=s.world(point.x,point.y);
      return {zoom:s.zoomLevel,point,legacyError:Math.hypot(back.x-x,back.y-y)};
    }""", [x, y, far])


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True,help='Absolute URL of topview/world3d.html')
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--evidence',action='store_true')
    parser.add_argument('--video',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    review_key='honro-yeonmok-world3d-review-v1'
    normal_key='honro-topview-1-profile-v1'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1180,'height':760},device_scale_factor=1)
        errors=[]
        fetched=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('response',lambda response:fetched.append((urlparse(response.url).path,response.status)))
        page.add_init_script(f'localStorage.setItem({json.dumps(normal_key)}, "world3d-isolation-fixture")')
        page.goto(args.base,wait_until='domcontentloaded')
        enter_chapter(page)
        ready(page)
        page.wait_for_function('HonroApp.scene?.worldStats?.actors>0')
        data=page.evaluate("""()=>{
          const s=HonroApp.scene;
          return {...s.worldStats,reviewKey:HonroTopview.profileKey,chapter:HonroApp.stage.id,
            world3d:s.world3d,actorIds:s.visibleActors.map(a=>a.u.id),
            hasAtlasTile:!!document.querySelector('.tv-ground-map,.tv-ground-ink'),
            profileIsolated:localStorage.getItem('honro-topview-1-profile-v1')==='world3d-isolation-fixture'};
        }""")
        assert data['chapter']==1 and data['world3d'] and 'p-archer' in data['actorIds'],data
        assert not data['hasAtlasTile'] and data['reviewKey']==review_key and data['profileIsolated'],data
        assert data['props']>=56 and data['triangles']>0,data
        assert not any(path.endswith('/characters/worker.mjs') for path,_ in fetched),fetched
        assert not errors,errors
        page.screenshot(path=args.out/'entry.jpg',quality=87)
        if args.video:
            path=Path(__file__).resolve().parents[2]/'experiments/act1-monsters/scripts'
            sys.path.insert(0,str(path))
            from verify_combat import start_recording
            finish=start_recording(page)
            before=page.evaluate('HonroApp.engine.active.x')
            page.keyboard.down('d')
            page.wait_for_function('x=>HonroApp.engine.active.x>x+125',arg=before)
            page.keyboard.up('d')
            page.wait_for_timeout(350)
            page.mouse.move(465,272);page.mouse.down();page.mouse.move(725,335,steps=9);page.mouse.up()
            page.mouse.wheel(0,350)
            page.wait_for_timeout(700)
            finish(args.out/'movement.mp4')
        if args.evidence:
            points=page.evaluate("""()=>{
              const {map,cell,point}=HonroTopview.space;
              const p=HonroTopview.projection;
              const mid=([a,b])=>p.inverse((a[0]+b[0])/2,(a[1]+b[1])/2);
              return [['upper-bridge',mid([map.decks[0].start,map.decks[0].end])],
                ['stone-bridge',mid([map.decks[1].start,map.decks[1].end])],
                ...map.relief.connectors.map(m=>[m.kind,mid(m.axis)]),
                ['cart',point('cart')],['shrine',point('marker-4')],['exit',point('marker-7')],
                ...[[.23,.26],[.72,.26],[.23,.74],[.72,.74]].map(([x,y],i)=>['sector-'+(i+1),{x:x*map.width*cell,y:y*map.height*cell}])];
            }""")
            data['views']={}
            for name,p in points:
                state=frame(page,p['x'],p['y'],name.startswith('sector-'))
                page.wait_for_timeout(160)
                page.screenshot(path=args.out/f'{name}.jpg',quality=87)
                data['views'][name]=state
            state=frame(page,points[0][1]['x'],points[0][1]['y'],True)
            page.screenshot(path=args.out/'upper-bridge-far.jpg',quality=87)
            data['views']['upper-bridge-far']=state
            data['frameTiming']=page.evaluate("""()=>new Promise(resolve=>{
              const frames=[],work=[],stats=[];let last;
              function step(t){
                const s=HonroApp.scene.worldStats;
                if(last!==undefined){frames.push(t-last);work.push(s.frameWorkMs);stats.push(s);}
                last=t;
                if(frames.length<48){requestAnimationFrame(step);return;}
                const pct=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*q)-1];
                const range=k=>[Math.min(...stats.map(s=>s[k])),Math.max(...stats.map(s=>s[k]))];
                resolve({frames:frames.length,p50Ms:pct(frames,.5),p95Ms:pct(frames,.95),
                  p50CpuWorkMs:pct(work,.5),p95CpuWorkMs:pct(work,.95),
                  calls:range('calls'),triangles:range('triangles'),actors:range('actors'),device:stats[0].device,
                  width:stats[0].width,height:stats[0].height});
              }
              requestAnimationFrame(step);
            })""")
        page.wait_for_function(f'!!localStorage.getItem({json.dumps(review_key)})')
        data['errors']=errors
        assert not errors,errors
        (args.out/'world3d-review.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        browser.close()


if __name__=='__main__':
    main()
