"""Record play-scale terrain contacts and stitched maps from native battle cameras.

An isolated unlocked chapter is for art inspection. Continuous results are produced
by play_chapter.py and simulate_campaign.py from an earned campaign checkpoint.
"""
import argparse
import io
import json
import math
from pathlib import Path
from playwright.sync_api import sync_playwright

# Projected atlas coordinates. Inspect the two sides of a crossing, or the
# source and outlet of one geographical feature. Keep the actual camera clamps.
SITES = {
    1: ((1654,220), (797,715)),
    2: ((1264,1090), (920,178)),
    3: ((1860,632), (822,754)),
    4: ((1860,386), (595,599)),
    5: ((1900,240), (1605,700)),
    6: ((1050,492), (1590,932)),
    7: ((1370,574), (850,763)),
    8: ((2020,1005), (2816,572)),
    9: ((1850,509), (1105,687)),
    10: ((1250,221), (1479,469)),
}


def open_stage(page, url, stage):
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroApp?.profile')
    page.evaluate("""async n=>{
      const a=HonroApp;await HonroCampaignLoader.ensureStage(n);
      for(let i=1;i<n;i++)a.profile.cleared[i]={visits:1};
      a.launch(n);
    }""", stage)
    page.wait_for_function('HonroApp.engine?.b?.honroTopview===1')
    page.wait_for_function("""()=>{const a=HonroApp;
      if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false)}
      return a.canInput()&&!HonroStory.turnPaused(a)
    }""")
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")


def pose(page, x, y, zoom):
    view=page.evaluate("""([x,y,z])=>{
      const s=HonroApp.scene;s.manual=true;s.placeCamera(x,y,z);
      const {w,h}=s.viewport, rect=s.canvas.getBoundingClientRect();
      return {cx:s.cx,cy:s.cy,k:s.zoomLevel,w,h,left:rect.left,top:rect.top}
    }""", [x,y,zoom])
    page.wait_for_function("""v=>[...document.querySelectorAll('.tv-bank-tile')].every(el=>{
      const r=el.getBoundingClientRect();
      return r.right<=v.left||r.left>=v.left+v.w||r.bottom<=v.top||r.top>=v.top+v.h||el.style.backgroundImage.includes('/bank-')
    })""",arg=view)
    return view


def overview(page, target):
    from PIL import Image
    page.evaluate("HonroTopview.perspectiveStrength='off'")  # An atlas is an orthographic composite.
    # Hide the floating HUD only for stitching. Its opaque controls would
    # otherwise cover a different piece of ground in every overlap.
    field=page.evaluate("""()=>{const m=HonroTopview.space.map;return [m.width*m.tileWidth,m.height*m.tileHeight]}""")
    style=page.add_style_tag(content="""
        body * {visibility:hidden!important}
        .tv-ground,.tv-ground *,.tv-ground-ink,canvas#game,.tv-light {visibility:visible!important}
    """)
    page.evaluate("HonroApp.scene.canvas.style.setProperty('visibility','visible','important')")
    view=pose(page,0,0,1.19)
    zoom=view['k']
    full=Image.new('RGB',tuple(round(d*zoom) for d in field))
    cols=math.ceil(full.width/(view['w']-4))
    rows=math.ceil(full.height/(view['h']-4))
    for row in range(rows):
        for col in range(cols):
            cx=field[0]*(col+.5)/cols
            cy=field[1]*(row+.5)/rows
            v=pose(page,cx,cy,zoom)
            page.wait_for_timeout(50)
            area={'x':v['left'],'y':v['top'],'width':v['w'],'height':v['h']}
            pic=Image.open(io.BytesIO(page.screenshot(clip=area)))
            full.paste(pic,(round(v['cx']*zoom-v['w']/2),round(v['cy']*zoom-v['h']/2)))
    style.evaluate('(el)=>el.remove()')
    page.evaluate("HonroApp.scene.canvas.style.removeProperty('visibility')")
    full.thumbnail((1880,1150))
    full.save(target,quality=84)
    return {'columns':cols,'rows':rows,'zoom':zoom,'pixels':full.size}


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--base',required=True)
    ap.add_argument('--out',required=True,type=Path)
    ap.add_argument('--chapters',nargs='+',type=int,default=list(SITES))
    ap.add_argument('--overview',action='store_true')
    args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
        for n in args.chapters:
            page=browser.new_page(viewport={'width':1152,'height':728})
            page.set_default_timeout(18000)
            errors=[]
            page.on('pageerror',lambda err:errors.append(str(err)))
            try:
                open_stage(page,args.base,n)
                row={'stage':n,'views':[],'errors':errors}
                for i,(x,y) in enumerate(SITES[n]):
                    v=pose(page,x,y,1.4 if i==0 else 1.19)
                    page.wait_for_timeout(200)
                    path=args.out/f'{n:02}-detail-{i+1}.jpg'
                    page.screenshot(path=str(path),quality=83)
                    row['views'].append(v)
                    if n==5 and i==0:
                        page.wait_for_timeout(420)
                        page.screenshot(path=str(args.out/'05-falling-water-next.jpg'),quality=83)
                    if (n,i) in ((2,1),(6,0)):
                        before=page.evaluate("HonroApp.scene.cx")
                        page.evaluate("HonroApp.scene.pan(85,24,true)")
                        page.wait_for_timeout(180)
                        row['pan']={'fromX':before,'toX':page.evaluate('HonroApp.scene.cx')}
                        assert row['pan']['fromX']!=row['pan']['toX']
                        page.screenshot(path=str(args.out/f'{n:02}-valley-pan.jpg'),quality=83)
                if args.overview:
                    row['overview']=overview(page,args.out/f'{n:02}-map.jpg')
                assert not errors,errors
                (args.out/f'{n:02}-review.json').write_text(json.dumps(row)+'\n')
                print(n,'ok',flush=True)
            finally:
                page.close()
        browser.close()


if __name__=='__main__':
    main()
