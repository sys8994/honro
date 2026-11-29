"""Exercise the living Act I lantern group through native merge and split."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_field import FOCUS, wait_play


LEADER='foe-1'
PART='foe-4'
SETUP="""([leadId,partId])=>{
 const a=HonroApp,e=a.engine,b=e.b,h=e.unit('p-archer'),lead=e.unit(leadId),part=e.unit(partId);
 const group=lead.honroMonsterGroup;
 if(!group||part.honroMonsterGroup!==group)throw Error('No native lantern group');
 const space=HonroTopview.space,foot={x:h.x,y:h.y-h.h*.5};
 for(const [i,u] of [lead,part].entries()){
   const p=space.free({x:foot.x+150+i*157,y:foot.y+24},u.r,false,b.units);
   if(!p)throw Error('No legal lantern position');
   Object.assign(u,{x:p.x,y:p.y+u.h*.5,awake:true,acted:false});
 }
 return {group,stableHp:lead.hp+part.hp,leadHp:lead.hp,partHp:part.hp};
}"""

MERGE="""id=>{
 const app=HonroApp,e=app.engine,b=e.b,h=e.unit('p-archer'),u=e.unit(id),emit=e.emit;
 const scene=app.scene,render=scene.render,clips=new Set();
 const origin={x:u.x,y:u.y-u.h*.44},impact={x:h.x,y:h.y-h.h*.44},events=[];
 b.teamEnds[0]=Math.max(1,b.teamEnds[0]);
 u.honroMonsterWindup={serial:b.nextId++,kind:u.honroMonsterPattern,target:h.id,label:'불씨가 모인다',
   shape:'merge',origin,impact,radius:138,direction:-1,damage:0,offered:[h.id],answered:[h.id],
   seen:true,teamEnd:b.teamEnds[0]-1};
 e.emit=function(type,data){if(type==='monsterPattern')events.push(data.phase);return emit.call(this,type,data);};
 scene.render=function(...args){
   render.apply(this,args);
   if(this.visibleActors.some(p=>p.u.id===id&&p.art.model)){
     const pose=HonroTopview.characterBench.clip(id);
     if(pose)clips.add(pose.name);
   }
 };
 window.mergeClips=()=>{scene.render=render;return [...clips];};
 b.active=id;
 const resolved=HONRO_CORE.monsterTurn(e,u);
 e.emit=emit;
 return {resolved,events,members:u.honroMonsterState?.merge?.map(p=>p.id)||[],hp:u.hp};
}"""

STATE="""([leadId,partId])=>{
 const a=HonroApp,e=a.engine,r=HonroTopview.characterBench,ids=[leadId,partId];
 return {body:a.scene.visibleActors.filter(p=>ids.includes(p.u.id)).map(p=>({id:p.u.id,scale:p.art.scale,key:p.art.key})),
         atlas:ids.filter(id=>r.present.has(id)),partMerge:e.unit(partId).honroMonsterState?.mergedInto??null,
         clips:ids.map(id=>r.clip(id)?.name??null),hp:ids.map(id=>e.unit(id).hp)};
}"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out',type=Path)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    ids=[LEADER,PART]
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=which('chromium'),args=[
            '--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        page=browser.new_page(viewport={'width':1180,'height':760},reduced_motion='reduce')
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile',timeout=50000)
        page.evaluate('''async()=>{
          await HonroCampaignLoader.ensureStage(10);
          for(let i=1;i<10;i++)HonroApp.profile.cleared[i]={visits:1};
          HonroApp.launch(10);
        }''')
        wait_play(page)
        start=page.evaluate(SETUP,ids)
        page.evaluate(FOCUS,dict(id=LEADER,zoom=1.7,bearing=1))
        wait_two="""ids=>ids.every(id=>HonroTopview.characterBench.clip(id)&&
          HonroApp.scene.visibleActors.some(p=>p.u.id===id&&p.art.model))"""
        page.wait_for_function(wait_two,arg=ids)
        record={'start':start,'before':page.evaluate(STATE,ids)}
        page.locator('#battlecanvas').screenshot(path=args.out/'before.png')
        record['native']=page.evaluate(MERGE,LEADER)
        page.wait_for_timeout(1100)
        record['merged']=page.evaluate(STATE,ids)
        record['merged']['observedClips']=page.evaluate('mergeClips()')
        page.locator('#battlecanvas').screenshot(path=args.out/'merged.png')
        page.evaluate('HonroApp.engine.finishMonsterPatterns()')
        page.wait_for_function(wait_two,arg=ids)
        record['split']=page.evaluate(STATE,ids)
        page.locator('#battlecanvas').screenshot(path=args.out/'split.png')
        (args.out/'merge.json').write_text(json.dumps(record,indent=2)+'\n')
        assert record['native']['resolved'] and 'merge' in record['native']['events'],record
        assert record['native']['members']==ids and record['native']['hp']==start['stableHp'],record
        assert record['merged']['partMerge']==LEADER and record['merged']['atlas']==[LEADER],record
        assert len(record['merged']['body'])==1 and record['merged']['body'][0]['scale']==1.4,record
        assert 'Attack' in record['merged']['observedClips'],record
        assert record['split']['partMerge'] is None and sum(record['split']['hp'])==start['stableHp'],record
        assert {u['id'] for u in record['split']['body'] if u['scale']==1}==set(ids),record
        browser.close()


if __name__=='__main__':
    main()
