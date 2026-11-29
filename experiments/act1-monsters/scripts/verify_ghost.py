"""Frame the two spectral bodies together and follow a native ghost projectile."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_field import FOCUS, wait_play


GHOST='s5-cave-ghost'
SHADE='s5-cave-shade'
PLACE="""([ghostId,shadeId])=>{
 const a=HonroApp,e=a.engine,h=e.unit('p-archer'),space=HonroTopview.space;
 const ground={x:h.x,y:h.y-h.h*.5};
 for(const [i,id] of [ghostId,shadeId].entries()){
   const u=e.unit(id),p=space.free({x:ground.x+166+i*173,y:ground.y-27+i*12},u.r,false,e.b.units);
   if(!p)throw Error('No legal position for '+id);
   Object.assign(u,{x:p.x,y:p.y+u.h*.5,awake:true,acted:false});
   u.tvHeading={x:-1,y:.51};
 }
}"""

CAST="""id=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,c=HonroTopview.characterBench;
 const h=e.unit('p-archer'),u=e.unit(id),render=s.render,space=HonroTopview.space;
 const foot={x:h.x,y:h.y-h.h*.5};
 for(const [dx,dy] of [[-230,1],[230,1],[0,210],[0,-210],[-188,100],[188,100]]){
   const p={x:foot.x+dx,y:foot.y+dy};
   if(!space.legal(p,u.r)||space.nearest(p,foot,5,true,[],true))continue;
   u.x=p.x;u.y=p.y+u.h*.5;
   break;
 }
 const skill=HONRO_CORE.SKILLS.HGS01;
 const aim=e.bestShot(u,skill,h);
 const source=e.damageAim(u),target=e.damageAim(h);
 e.face(u,target.x-source.x,target.y-source.y);
 const start=performance.now(),hp=h.hp;
 u.hurt=0;
 const frames=[];
 s.render=function(...args){
   render.apply(this,args);
   const drawn=this.visibleActors.find(v=>v.u.id===id&&v.art.model);
   frames.push({ms:performance.now()-start,pose:drawn?c.clip(id):null,
                projectile:b.projectiles.some(p=>p.owner===id&&p.skill==='HGS01'),hp:h.hp});
 };
 b.active=id;b.side=1;b.phase='enemy';
 const fired=!!aim&&e.fire(skill.id,aim.angle,aim.power,true);
 const spawned=b.projectiles.filter(p=>p.owner===id&&p.skill===skill.id&&p.shot===b.shot).length;
 window.ghostTrace=()=>{s.render=render;return {id,skill:skill.id,fired,spawned,hp,frames};};
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),args=[
            '--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        page=browser.new_page(viewport={'width':1180,'height':760},reduced_motion='reduce')
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
        page.evaluate('''async()=>{
          await HonroCampaignLoader.ensureStage(5);
          for(let i=1;i<5;i++)HonroApp.profile.cleared[i]={visits:1};
          HonroApp.launch(5);
        }''')
        wait_play(page)
        page.evaluate(PLACE,[GHOST,SHADE])
        page.evaluate(FOCUS,dict(id=GHOST,zoom=1.7,bearing=1))
        page.wait_for_function('ids=>ids.every(id=>HonroApp.scene.visibleActors.some(v=>v.u.id===id&&v.art.model))',
                               arg=[GHOST,SHADE])
        page.locator('#battlecanvas').screenshot(path=args.out/'spectres.png')
        page.evaluate(CAST,GHOST)
        page.wait_for_timeout(1700)
        trace=page.evaluate('ghostTrace()')
        (args.out/'ghost-cast.json').write_text(json.dumps(trace,indent=2)+'\n')
        assert trace['fired'] and trace['spawned']>0,trace
        assert any((frame['pose'] or {}).get('name')=='Attack' for frame in trace['frames']),trace
        browser.close()


if __name__=='__main__':
    main()
