"""Frame the two spectral bodies and follow their native attack results."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_combat import start_recording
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

CAST="""([id,skillId])=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,c=HonroTopview.characterBench;
 const h=e.unit('p-archer'),u=e.unit(id),render=s.render,space=HonroTopview.space;
 const foot={x:h.x,y:h.y-h.h*.5};
 const offsets=[[-230,1],[230,1],[0,210],[0,-210],[-188,100],[188,100]];
 if(skillId==='HSH02')offsets.unshift([u.x-foot.x,u.y-u.h*.5-foot.y]);
 for(const [dx,dy] of offsets){
   const p={x:foot.x+dx,y:foot.y+dy};
   if(!space.legal(p,u.r)||space.nearest(p,foot,5,true,[],true))continue;
   u.x=p.x;u.y=p.y+u.h*.5;
   break;
 }
 const skill=HONRO_CORE.SKILLS[skillId];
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
                projectile:b.projectiles.some(p=>p.owner===id&&p.skill===skillId),hp:h.hp});
 };
 b.active=id;b.side=1;b.phase='enemy';
 const beforeShot=b.shot;
 if(aim&&skillId==='HSH02'){
   b.teamEnds[0]=Math.max(1,b.teamEnds[0]);
   u.enemyEffectCast={version:1,serial:b.nextId++,skill:skillId,target:h.id,origin:{x:u.x,y:u.y},
      angle:aim.angle,power:aim.power,impact:{x:h.x,y:h.y-h.h*.45},radius:e.effective(skill,u).radius,
      direction:h.x>=u.x?1:-1,createdTeamEnd:b.teamEnds[0]-1,seen:true,offered:true,responded:true,
      wind:b.wind,sceneVersion:b.sceneVersion,offeredIds:[h.id],respondedIds:[h.id]};
   e.enemyAction();
 }else if(aim)e.fire(skill.id,aim.angle,aim.power,true);
 const fired=b.shot!==beforeShot;
 const spawned=b.projectiles.filter(p=>p.owner===id&&p.skill===skill.id&&p.shot===b.shot).length;
 const binding=h.enemySoftBind?.sourceId===id?h.enemySoftBind.factor:null;
 window.ghostTrace=()=>{s.render=render;return {id,skill:skill.id,fired,spawned,hp,binding,frames};};
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    parser.add_argument('--bind',action='store_true',help='resolve the shade’s acknowledged binding telegraph')
    parser.add_argument('--video',action='store_true',help='record the actual browser-composited sequence')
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
        finish_recording=start_recording(page) if args.video else None
        if finish_recording:
            page.wait_for_timeout(450)
        page.evaluate(CAST,[SHADE,'HSH02'] if args.bind else [GHOST,'HGS01'])
        page.wait_for_timeout(1700)
        trace=page.evaluate('ghostTrace()')
        if finish_recording:
            finish_recording(args.out/('shade-bind.mp4' if args.bind else 'ghost-cast.mp4'))
        (args.out/('shade-bind.json' if args.bind else 'ghost-cast.json')).write_text(json.dumps(trace,indent=2)+'\n')
        assert trace['fired'],trace
        if args.bind:
            assert trace['binding']==.55 and any(frame['hp']<trace['hp'] for frame in trace['frames']),trace
        else:
            assert trace['spawned']>0,trace
        assert any((frame['pose'] or {}).get('name')=='Attack' for frame in trace['frames']),trace
        browser.close()


if __name__=='__main__':
    main()
