"""Run landed and cancelled native boss patterns in an isolated chapter-six battle."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_field import FOCUS, wait_play


BOSS='midboss-stage6'
PREPARE="""responded=>{
 const e=HonroApp.engine,b=e.b,h=e.unit('p-archer'),u=e.unit('midboss-stage6');
 const space=HonroTopview.space,impact={x:h.x,y:h.y-h.h*.5};
 const p=space.free({x:impact.x+160,y:impact.y+26},u.r,false,b.units);
 if(!p)throw Error('No legal boss contact');
 Object.assign(u,{x:p.x,y:p.y+u.h*.5,awake:true,acted:false,stun:0,stunnedRound:-1});
 b.teamEnds[0]=Math.max(1,b.teamEnds[0]);
 u.honroMonsterWindup={serial:b.nextId++,kind:u.honroMonsterPattern,target:h.id,label:'교각귀 잔해 낙하',shape:'area',
   origin:p,impact,radius:142,direction:-1,damage:17,offered:[h.id],answered:responded?[h.id]:[],
   seen:true,teamEnd:b.teamEnds[0]-1};
 return {before:h.hp};
}"""

RESOLVE="""()=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,c=HonroTopview.characterBench;
 const h=e.unit('p-archer'),u=e.unit('midboss-stage6'),emit=e.emit,render=s.render;
 const start=performance.now(),events=[],frames=[];
 e.emit=function(type,data){
   if(type==='monsterPattern')events.push({phase:data.phase,id:data.id,ms:performance.now()-start});
   return emit.call(this,type,data);
 };
 s.render=function(...args){
   render.apply(this,args);
   frames.push({ms:performance.now()-start,planned:c.present.get(u.id)?.clip??null,shown:c.clip(u.id)?.name??null});
 };
 b.active=u.id;
 const resolved=HONRO_CORE.monsterTurn(e,u);
 window.patternTrace=()=>{
   e.emit=emit;s.render=render;
   return {resolved,events,frames,after:h.hp};
 };
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    records={}
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),args=[
            '--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        for responded in (True,False):
            page=browser.new_page(viewport={'width':1180,'height':760},reduced_motion='reduce')
            page.goto(args.base,wait_until='domcontentloaded')
            page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
            page.evaluate('''async()=>{
              await HonroCampaignLoader.ensureStage(6);
              for(let i=1;i<6;i++)HonroApp.profile.cleared[i]={visits:1};
              HonroApp.launch(6);
            }''')
            wait_play(page)
            before=page.evaluate(PREPARE,responded)
            page.evaluate(FOCUS,dict(id=BOSS,zoom=1.7,bearing=2))
            page.wait_for_function("id=>HonroTopview.characterBench.clip(id)?.name==='Prepare'",arg=BOSS)
            page.evaluate(RESOLVE)
            page.wait_for_timeout(1100)
            trace={**before,**page.evaluate('patternTrace()')}
            case,phase,clip=('landed','release','Attack') if responded else ('cancelled','recover','Recover')
            records[case]=trace
            (args.out/'pattern-motion.json').write_text(json.dumps(records,indent=2)+'\n')
            assert trace['resolved'] and any(e['phase']==phase for e in trace['events']),trace
            assert any(f['shown']==clip for f in trace['frames']),trace
            assert (trace['before']>trace['after'])==responded,trace
            if not responded:
                assert all(f['shown']!='Attack' for f in trace['frames']),trace
            page.close()
        browser.close()


if __name__=='__main__':
    main()
