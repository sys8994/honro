"""Run landed and cancelled native boss patterns in an isolated campaign battle."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_field import FOCUS, wait_play


PREPARE="""([responded,boss,linked,shape])=>{
 const e=HonroApp.engine,b=e.b,h=e.unit('p-archer'),u=e.unit(boss);
 const space=HonroTopview.space,impact={x:h.x,y:h.y-h.h*.5};
 const p=space.free({x:impact.x+160,y:impact.y+26},u.r,false,b.units);
 if(!p)throw Error('No legal boss contact');
 Object.assign(u,{x:p.x,y:p.y+u.h*.5,awake:true,acted:false,stun:0,stunnedRound:-1});
 const repair=shape==='repair'?e.unit(linked):null;
 if(repair){
   const site=space.free({x:p.x+160,y:p.y},repair.r,false,b.units);
   if(!site)throw Error('No legal bier position');
   Object.assign(repair,{x:site.x,y:site.y+repair.h*.5,hp:repair.maxHp-200});
   b.honroState.stage8Bier.completedOnce=1;
 }
 b.teamEnds[0]=Math.max(1,b.teamEnds[0]);
 u.honroMonsterWindup={serial:b.nextId++,kind:u.honroMonsterPattern,target:h.id,label:'전장 행동 검수',shape,linked,
   origin:p,impact,radius:142,direction:-1,damage:17,offered:[h.id],answered:responded?[h.id]:[],
   seen:true,teamEnd:b.teamEnds[0]-1};
 return {before:h.hp,allyBefore:repair?.hp??null};
}"""

RESOLVE="""([boss,ally])=>{
 const a=HonroApp,e=a.engine,b=e.b,s=a.scene,c=HonroTopview.characterBench;
 const h=e.unit('p-archer'),u=e.unit(boss),emit=e.emit,render=s.render;
 const start=performance.now(),events=[],frames=[];
 e.emit=function(type,data){
   if(type==='monsterPattern')events.push({phase:data.phase,id:data.id,executed:!!data.executed,ms:performance.now()-start});
   return emit.call(this,type,data);
 };
 s.render=function(...args){
   render.apply(this,args);
   const art=s.visibleActors.find(actor=>actor.u.id===u.id)?.art;
   frames.push({ms:performance.now()-start,planned:c.present.get(u.id)?.clip??null,
                shown:art?.model?c.clip(u.id)?.name??null:null});
 };
 b.active=u.id;
 const resolved=HONRO_CORE.monsterTurn(e,u);
 window.patternTrace=()=>{
   e.emit=emit;s.render=render;
   return {resolved,events,frames,after:h.hp,allyAfter:e.unit(ally)?.hp??null};
 };
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    parser.add_argument('--chapter',type=int,choices=[3,6,8,10],default=6)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    records={}
    boss,linked,prepare,attack,shape={
        3:(None,None,'Prepare','Attack','lane'),
        6:('midboss-stage6',None,'Prepare','Attack','area'),
        8:('s8-17','boss','Prepare','Attack','repair'),
        10:('boss','foe-1','Draw','Cast','area'),
    }[args.chapter]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),args=[
            '--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        for responded in (True,False):
            page=browser.new_page(viewport={'width':1180,'height':760},reduced_motion='reduce')
            page.goto(args.base,wait_until='domcontentloaded')
            page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
            page.evaluate('''async id=>{
              await HonroCampaignLoader.ensureStage(id);
              for(let i=1;i<id;i++)HonroApp.profile.cleared[i]={visits:1};
              HonroApp.launch(id);
            }''',args.chapter)
            wait_play(page)
            if args.chapter==3:
                boss=page.evaluate("HonroApp.engine.b.units.find(u=>u.honroMonsterPattern==='boar')?.id")
                assert boss,'Native chapter 3 boar missing'
            before=page.evaluate(PREPARE,[responded,boss,linked,shape])
            page.evaluate(FOCUS,dict(id=boss,zoom=1.7,bearing=2))
            page.wait_for_function("([id,pose])=>HonroTopview.characterBench.clip(id)?.name===pose",arg=[boss,prepare])
            page.evaluate(RESOLVE,[boss,linked if shape=='repair' else None])
            page.wait_for_timeout(1100)
            trace={**before,**page.evaluate('patternTrace()')}
            case,phase,clip=('landed','link' if shape=='repair' else 'release',attack) if responded else ('cancelled','recover','Recover')
            if shape=='lane':
                phase='recover'
            records[case]=trace
            (args.out/'pattern-motion.json').write_text(json.dumps(records,indent=2)+'\n')
            assert trace['resolved'] and any(e['phase']==phase for e in trace['events']),trace
            assert any(f['shown']==clip for f in trace['frames']),trace
            assert (trace['before']>trace['after'])==(responded and shape!='repair'),trace
            if shape=='lane':
                assert any(e['executed'] for e in trace['events'])==responded,trace
            if shape=='repair':
                assert (trace['allyAfter']>trace['allyBefore'])==responded,trace
            if not responded:
                assert all(f['shown']!=attack for f in trace['frames']),trace
            elif args.chapter==10:
                assert all(f['shown']!='Skill' for f in trace['frames']),trace
            page.close()
        browser.close()


if __name__=='__main__':
    main()
