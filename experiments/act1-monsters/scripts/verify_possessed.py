"""Record a native winding up, projectile release, and recovery."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_combat import start_recording
from verify_field import wait_play


PLACE="""id=>{
 const a=HonroApp,e=a.engine,s=a.scene,space=HonroTopview.space,pr=HonroTopview.projection;
 const u=e.unit(id),h=e.unit('p-archer');
 const hero={x:h.x,y:h.y-h.h*.5};
 const offsets=[[250,0],[-250,0],[230,100],[0,220],[0,-220],[220,-100],[-220,120]];
 const choices=offsets.map(([x,y])=>({x:hero.x+x,y:hero.y+y}));
 const point=choices.find(p=>space.legal(p,u.r)&&!space.nearest(p,hero,6,true,[],true));
 if(!point)throw Error('No legal attack lane for '+id);
 Object.assign(u,{x:point.x,y:point.y+u.h*.5,awake:true,acted:false,hurt:0,anim:0});
 e.face(u,hero.x-point.x,hero.y-point.y);
 const p=pr.forward(point.x,point.y),q=pr.forward(hero.x,hero.y);
 s.pan(0,0,true);s.manual=true;s.placeCamera((p.x+q.x)/2,(p.y+q.y)/2-28,1.70);
 return {id:u.id,loadout:u.loadout};
}"""

AIM="""([id,key])=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,c=HonroTopview.characterBench;
 const u=e.unit(id),h=e.unit('p-archer'),fire=e.fire,render=s.render;
 const aim=e.bestShot(u,HONRO_CORE.SKILLS[key],h),at=performance.now();
 if(!aim)throw Error('No authored aim for '+key);
 const frames=[],events=[],from=h.hp;
 s.render=function(...args){
   render.apply(this,args);
   frames.push({ms:performance.now()-at,pose:s.visibleActors.some(v=>v.u.id===id&&v.art.model)?c.clip(id):null,
     hp:h.hp,aimAge:u.aiAim?.age??null,projectile:b.projectiles.some(p=>p.owner===id&&p.skill===key)});
 };
 e.fire=function(...args){
   const owner=this.active?.id,ok=fire.apply(this,args);
   if(owner===id&&args[0]===key)events.push({key,ok,ms:performance.now()-at});
   return ok;
 };
 Object.assign(b,{active:id,side:1,phase:'enemy',turnAge:0});
 u.aiAim={skill:key,angle:aim.angle,power:aim.power,target:h.id,age:0};
 window.possessedTrace=()=>{s.render=render;e.fire=fire;return {id,key,from,events,frames};};
 window.possessedEvents=events;
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    parser.add_argument('--video',action='store_true')
    parser.add_argument('--actor',choices=('possessed','crow','bat'),default='possessed')
    args=parser.parse_args()
    chapter, actor_id, skills={
        'possessed':(3,'site-3-patrol-2-0',('LA01','LA02')),
        'crow':(1,'foe-1',('HCW01','HCW02')),
        'bat':(1,'foe-1-cluster',('HBT01','HBT02')),
    }[args.actor]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),args=[
            '--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        for key in skills:
            output=args.out/key
            output.mkdir(parents=True,exist_ok=True)
            context=browser.new_context(viewport={'width':1180,'height':760},reduced_motion='reduce')
            page=context.new_page()
            errors=[]
            page.on('pageerror',lambda error:errors.append(str(error)))
            page.goto(args.base,wait_until='domcontentloaded')
            page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
            page.evaluate('''async chapter=>{
              await HonroCampaignLoader.ensureStage(chapter);
              for(let i=1;i<chapter;i++)HonroApp.profile.cleared[i]={visits:1};
              HonroApp.launch(chapter);
            }''',chapter)
            wait_play(page)
            actor=page.evaluate(PLACE,actor_id)
            assert key in actor['loadout'],actor
            page.wait_for_function('id=>HonroApp.scene.visibleActors.some(v=>v.u.id===id&&v.art.model)',arg=actor['id'])
            finish=start_recording(page) if args.video else None
            page.evaluate(AIM,[actor['id'],key])
            page.wait_for_function('window.possessedEvents.some(e=>e.ok)',timeout=10000)
            page.wait_for_timeout(1800)
            trace=page.evaluate('possessedTrace()')
            if finish:
                finish(output/'attack.mp4')
            (output/'attack.json').write_text(json.dumps(trace,indent=2)+'\n')
            assert any(frame['projectile'] for frame in trace['frames']),trace
            poses={frame['pose']['name'] for frame in trace['frames'] if frame['pose']}
            assert {'Prepare','Attack','Recover'}.issubset(poses),trace
            if key=='LA02':
                assert any(frame['hp']<trace['from'] for frame in trace['frames']),trace
            assert not errors,errors
            context.close()
        browser.close()


if __name__=='__main__':
    main()
