"""Exercise the native summon constructor in an actual Act I battle and inspect its art."""
import argparse
import json
from pathlib import Path
import shutil

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

from verify_field import wait_play, DETAIL, FOCUS

KINDS=('stalker','lantern','charger','warden','host','eater','echo','earthbound')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    parser.add_argument('--open-ground',action='store_true')
    parser.add_argument('--zoom',type=float,choices=(1.70,1.19),default=1.70)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        chromium=p.chromium.launch(executable_path=shutil.which('chromium'),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=chromium.new_page(viewport={'width':1180,'height':760},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile',timeout=60000)
        page.evaluate("""async ()=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(10);
             for(let i=1;i<10;i++)a.profile.cleared[i]={visits:1};a.launch(10);}""")
        page.wait_for_function('()=>window.HonroApp?.engine?.b.honroStage===10',timeout=60000)
        wait_play(page)
        page.mouse.move(25,115)
        items=page.evaluate("""kinds=>{
          const a=HonroApp,e=a.engine,b=e.b,owner=b.units.find(u=>u.name==='소단')??e.active;
          const space=HonroTopview.space,at={x:e.active.x,y:e.active.y-e.active.h/2};
          return kinds.map((kind,i)=>{
             const candidate={x:at.x+((i%4)-1.5)*178,y:at.y+(i<4?-1:1)*180};
             const foot=space.free(candidate,40,true)??at;
             const u=e.spawnSummon(owner,kind,foot.x,foot.y,1,1,false);
             if(!u)throw Error('Native summon was not legal: '+kind);
             return {kind,id:u.id,side:u.side,name:u.name,role:u.role,r:u.r,h:u.h};
          });
        }""",list(KINDS))
        open_spot=page.evaluate("""()=>{
          const space=HonroTopview.space,p=space.point('ritual');
          const open=space.free(p,58,false,HonroApp.engine.b.units,null,20);
          return open??p;
        }""") if args.open_ground else None
        contact=Image.new('RGB',(940,355),'#363c37')
        draw=ImageDraw.Draw(contact)
        for i,item in enumerate(items):
            position=page.evaluate("""([id,p])=>{
              if(!p)return null;
              const u=HonroApp.engine.unit(id),before=[u.x,u.y];
              u.x=p.x;u.y=p.y+u.h/2;
              return before;
            }""",[item['id'],open_spot])
            page.evaluate(FOCUS,dict(id=item['id'],zoom=args.zoom,bearing=1))
            page.wait_for_function("""id=>HonroApp.scene.visibleActors.some(v=>v.u.id===id&&v.art.key.startsWith('3d|'))""",arg=item['id'])
            item['render']=page.evaluate(DETAIL,item['id'])
            assert 'summon_'+item['kind'] in item['render']['key']
            screenshot=args.out/(item['kind']+'.png')
            page.locator('#battlecanvas').screenshot(path=screenshot)
            picture=Image.open(screenshot)
            x,y=round(item['render']['x']-104),round(item['render']['y']-114)
            left,top=(i%4)*235+8,(i//4)*177+7
            draw.text((left,top),item['kind'],fill='white')
            contact.paste(picture.crop((x,y,x+208,y+147)),(left,top+15))
            if position is not None:
                page.evaluate('([id,x,y])=>{const u=HonroApp.engine.unit(id);u.x=x;u.y=y;}',[item['id'],*position])
        assert not errors,errors
        context=page.evaluate('HonroTopview.characterBench.stats()')
        (args.out/'summons.json').write_text(json.dumps({'chapter':10,'zoom':args.zoom,'openSpot':open_spot,'summons':items,'device':context['device']},ensure_ascii=False,indent=2))
        contact.save(args.out/'summons.jpg',quality=95,subsampling=0)
        print('8 native summons with 3D output')
        chromium.close()


if __name__=='__main__':
    main()
