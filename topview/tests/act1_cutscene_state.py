"""Compare the native waterfall reader state across keyboard, skip, and Continue."""
import argparse
import json
import os
import math
from pathlib import Path
from playwright.sync_api import sync_playwright

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base',default='http://127.0.0.1:3000/?artCasters=off')
parser.add_argument('--out',type=Path,default=Path('_local/reports/map-cs-controls.json'))
args=parser.parse_args()
ledger='''()=>{
 const a=HonroApp,b=a.engine.b,s=a.scene,h=b.honroState;
 return {index:a.dialogue?.index??null,card:s.cutscene?.card.id??null,phase:b.phase,
  active:b.active,side:b.side,round:b.round,teamEnds:b.teamEnds,shots:b.shot,queue:b.queue,
  ritual:h.ritual,open:h.waterfallSight,actorTurnSerial:h.actorTurnSerial,selected:a.selected,
  units:b.units.map(u=>[u.id,u.side,u.hp,u.x,u.y,u.acted,u.energy,u.moveLeft,u.tvStride]),
  original:a.storyCamera,yaw:s.viewYaw,pitch:s.viewPitch,manual:s.manual,
  camera:{x:s.x,y:s.y,scale:s.scale},hud:!a.dialogue&&!s.cutscene,control:a.canInput(),
  journal:a.profile.honroNarrative?.filter(q=>q.id==='act1-v6:ritual-5').length};
}'''

def open_case(page):
    page.goto(args.base,wait_until='domcontentloaded')
    page.wait_for_function('!!globalThis.HonroApp?.profile',timeout=90000)
    page.evaluate('''async ()=>{await HonroCampaignLoader.ensureStage(5);const a=HonroApp;for(let i=1;i<5;i++)a.profile.cleared[i]={visits:1};a.launch(5);}''')
    page.wait_for_function('!!HonroApp.scene?.worldStats?.frame')
    page.evaluate('''()=>{
      const a=HonroApp,e=a.engine,b=e.b;while(a.dialogue)HonroStory.finish(a);
      const m=b.honroMarkers.find(m=>m.id==='receiver-5'),u=e.unit('p-mage'),s=a.scene;
      a.turnNotice=null;b.active=u.id;Object.assign(u,{x:m.x+30,y:m.y+u.h*.25,vx:0,vy:0});
      s.viewYaw=.23;s.viewPitch=.876;HonroAttackCamera.manual(s);
      if(!HonroInteractions.use(a,m))throw Error('Ritual rejected');
    }''')
    page.wait_for_function("HonroApp.scene?.cutscene?.card.id==='05-2' && !!document.querySelector('.ui1-cinematic')",timeout=30000)


def next_page(page):
    old=page.evaluate('HonroApp.dialogue?.index')
    page.keyboard.press('Enter')
    page.wait_for_function('old=>HonroApp.dialogue?.index!==old',arg=old,timeout=30000)


def close_case(page,kind):
    if kind=='skip':
        page.locator('.ui1-cinematic-actions button',has_text='건너뛰기').click()
    else:
        if not page.evaluate('HonroApp.dialogue.index'):
            next_page(page)
        next_page(page)
    page.wait_for_function("!HonroApp.scene.cutscene && !document.querySelector('.ui1-cinematic')")
    for _ in range(4):
        row=page.evaluate("HonroApp.dialogue?.lines?.[HonroApp.dialogue.index]?.[2]?.eventSource")
        if row!='encounter:lower-beasts-warning':break
        next_page(page)
    try:
        page.wait_for_function("!HonroApp.dialogue && !HonroApp.scene.cutscene && !HonroApp.scene.storyTween && !document.querySelector('.ui1-cinematic')",timeout=14000)
    except Exception:
        print('release debug',page.evaluate("""()=>({d:HonroApp.dialogue?.lines?.slice(0,2),camera:HonroApp.scene.storyTween,c:HonroApp.scene.cutscene?.card.id,
         ui:!!document.querySelector('.ui1-cinematic'),lastError:HonroApp.lastError,attack:HonroAttackCamera.snapshot(HonroApp.scene),
         in:HonroApp.canInput(),phase:HonroApp.engine.b.phase})"""),flush=True)
        raise
    return page.evaluate(ledger)


cases={}
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader'])
    for case in ('normal','skip','reload'):
        context=browser.new_context(viewport={'width':840,'height':520})
        page=context.new_page()
        page.set_default_timeout(40000)
        failures=[]
        page.on('pageerror',lambda e:failures.append(str(e)))
        page.on('console',lambda message:failures.append(message.text) if message.type=='error' else None)
        open_case(page)
        first=page.evaluate(ledger)
        assert first['original']['viewYaw']==.23 and first['original']['viewPitch']==.876,first
        if case=='reload':
            next_page(page)
            page.evaluate('HonroStory.save(HonroApp)')
            page.reload(wait_until='domcontentloaded')
            page.locator('.title-actions button[data-action="continue"]').click(timeout=90000)
            page.wait_for_function("HonroApp.scene?.cutscene?.card.id==='05-2' && !!document.querySelector('.ui1-cinematic')",timeout=45000)
            restored=page.evaluate(ledger)
            assert restored['index']==1 and restored['original']==first['original'],restored
        else:
            restored=None
        if case=='normal':
            next_page(page)
            page.locator('.ui1-cinematic-actions button',has_text='이전').click()
            page.wait_for_function('HonroApp.dialogue?.index===0')
        final=close_case(page,case)
        assert page.evaluate('!HonroApp.lastError && !HonroApp.crashShown')
        assert not failures,failures
        assert final['open'] and final['ritual']['holderId']=='p-mage' and final['journal']==1,final
        assert final['hud'] and final['control'] and final['yaw']==.23 and final['pitch']==.876 and final['manual'],final
        for key in ('x','y','scale'):
            assert math.isclose(first['original'][key],final['camera'][key],abs_tol=.04),(key,first['original'],final['camera'])
        cases[case]={'opening':first,'restored':restored,'return':final}
        print(case,'completed at round',final['round'],flush=True)
        context.close()
    browser.close()
fields=('phase','round','active','teamEnds','shots','actorTurnSerial','units','queue','selected')
reference=cases['normal']['return']
for variant in ('skip','reload'):
    for key in fields:
        assert cases[variant]['return'][key]==reference[key],(variant,key)
args.out.parent.mkdir(parents=True,exist_ok=True)
args.out.write_text(json.dumps({'stateFields':fields,'cases':cases},ensure_ascii=False,indent=2)+'\n')
