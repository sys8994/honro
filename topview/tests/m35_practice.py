"""Open the native 3D practice arena and exercise its save and combat boundaries."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from ui3a_review import enter_rest

KEY = 'honro-topview-1-profile-v1'
FIXTURE = Path(__file__).with_name('fixtures') / 'yeonmok-flat-xyz.json'


def wait_tactical_aim(page):
    if page.evaluate('HonroApp.scene.artilleryView'):
        page.keyboard.press('v')
    page.wait_for_function("""()=>{const s=HonroApp.scene;
      return s.aimMode()&&!s.artilleryView&&!s.artilleryVisible&&!s.artilleryTransition;
    }""")


def test(page, base, out, mobile=False, old_save=None):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    if old_save:
        page.add_init_script(f'localStorage.setItem({json.dumps(KEY)},{json.dumps(old_save["save"])})')
    page.goto(base, wait_until='domcontentloaded')

    def press(locator):
        control = page.locator(locator).first
        (control.tap if mobile else control.click)(timeout=30000)

    selection = '[data-training-action="{}"]'
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=90000)
    from_hub = page.evaluate('!!HonroRestJourney.hubEnabled?.()')
    menu = '.rest-actions [data-action=training]' if from_hub else '.honro-title [data-action=training]'
    if from_hub:
        enter_rest(page, base, mobile)
    page.locator(menu).wait_for(timeout=60000)
    snap = page.evaluate("""key=>({storage:localStorage.getItem(key),profile:JSON.stringify(HonroApp.profile)})""", KEY)
    press(menu)
    page.wait_for_selector('.training-dialog', timeout=60000)
    page.wait_for_function("HonroApp.engine?.usesWorldCombat && HonroApp.scene?.worldStats.frame>0", timeout=45000)
    state = page.evaluate("""()=>{
        const a=HonroApp,e=a.engine,b=e.b;
        return {mode:b.mode,revision:b.tvElevationRevision,targets:b.units.filter(v=>v.side===1).length, focus:e.active.focus,
          ownedProfile:!!a.practiceProfile&&a.profile!==a.practiceProfile,heights:b.units.filter(v=>
            ['elevation','air','precision'].includes(v.honroTrainingStation)).map(v=>({
              station:v.honroTrainingStation,z:e.actorWorld(v).z,foot:e.combat3d.toWorld(v.x,v.y-v.h/2).z})),
          world:a.scene.worldStats};
    }""")
    assert state['mode'] == 'practice' and state['revision'] and state['targets'] == 18 and state['focus']==9999 and state['ownedProfile'], state
    assert any(v['station']=='elevation' and v['z']>1.3 for v in state['heights']), state
    assert any(v['station']=='air' and v['z']>v['foot']+1 for v in state['heights'] if v.get('foot') is not None), state

    registry = page.evaluate("""()=>Object.values(HONRO_CORE.SKILLS).filter(s=>!s.enemyOnly&&
      (HONRO_CORE.TALENT_MAP[s.id]||s.basic||s.id===HONRO_CORE.ultimateSkill(s.cls))).map(s=>s.id).sort()""")
    hero_casts = [('archer','A09','seolo'),('mage','M11','damheo'),('knight','S05','hwigyeom'),('occultist','O01','sodan')]
    all_cards, swaps = set(), []

    def switch(action, value):
        if action == 'rank' and page.locator('.ui3b-practice-rank meter').count():
            current = int(page.locator('.ui3b-practice-rank meter').get_attribute('value'))
            step = 1 if value > current else -1
            for _ in range(abs(value-current)):
                switch('rank-step', step)
        else:
            press(selection.format(action) + '[data-value="'+str(value)+'"]')

    def apply_skill(skill):
        switch('branch', page.evaluate('(id)=>HONRO_CORE.TALENT_MAP[id]?.branch??-1', skill))
        switch('skill', skill)
        if page.locator(selection.format('rank')+','+selection.format('rank-step')).count():
            switch('rank', 8)
        press(selection.format('apply'))
        assert page.evaluate('(skill)=>HonroApp.selected===skill', skill), skill

    def cast_to_next_turn(skill):
        # Resolve the actual native action without waiting in real time for all 18 practice targets.
        assert page.evaluate("""skill=>{
          const e=HonroApp.engine,b=e.b,actor=b.active,round=b.round;
          if(!e.fire(skill,0,.34,false,undefined,36))return false;
          for(let i=0;i<2400;i++){
            e.tick();
            if(b.phase==='aim'&&b.side===0&&b.active===actor&&b.round>round)return true;
          }
          return false;
        }""", skill), skill

    if old_save:
        for cls, skill, kind in hero_casts:
            switch('hero', cls)
            branch = page.evaluate('(id)=>HONRO_CORE.TALENT_MAP[id]?.branch??-1', skill)
            for value in page.locator(selection.format('branch')).evaluate_all('els=>els.map(el=>el.dataset.value)'):
                switch('branch', value)
                all_cards.update(page.locator(selection.format('skill')).evaluate_all('els=>els.map(el=>el.dataset.value)'))
            switch('branch', branch)
            switch('skill', skill)
            if page.locator(selection.format('rank')+','+selection.format('rank-step')).count():
                switch('rank',8)
            if cls=='mage':
                passive = page.evaluate("HONRO_CORE.TALENTS.find(t=>t.cls==='mage'&&t.passive).id")
                switch('branch',page.evaluate('(id)=>HONRO_CORE.TALENT_MAP[id].branch',passive))
                switch('skill',passive)
                switch('rank',7)
                switch('passive',passive)
                switch('passive',passive)
                switch('passive',passive)
                switch('branch',branch)
                switch('skill',skill)
            before = page.evaluate('HonroApp.engine.actorWorld(HonroApp.engine.active)')
            press(selection.format('apply'))
            page.wait_for_function("(kind)=>HonroApp.scene.actors3d.entries.get(HonroApp.engine.active.id)?.kind===kind",
                                   arg=kind, timeout=30000)
            after = page.evaluate("""()=>{const a=HonroApp,u=a.engine.active;
              return {cls:u.cls,skill:a.selected,rank:u.ranks[a.selected],foot:a.engine.actorWorld(u),
                passives:Object.entries(u.ranks).filter(([id])=>HONRO_CORE.SKILLS[id]?.passive)};}""")
            assert after['cls']==cls and after['skill']==skill and after['foot']==before, (before,after)
            if cls=='mage':
                assert [passive,7] in after['passives'],after
            swaps.append(after)
            press(selection.format('open'))
        assert sorted(all_cards)==registry,(sorted(all_cards),registry)

    switch('hero','archer')
    switch('branch',-1)
    switch('skill','A01')
    press(selection.format('apply'))
    press(selection.format('open'))
    press(selection.format('preview'))
    page.wait_for_function("HonroApp.preview && !!document.querySelector('#previewcanvas')",timeout=30000)
    page.keyboard.press('Escape') if not mobile else press('.dialog [data-action=close]')
    page.wait_for_function('HonroApp.canInput()',timeout=30000)
    # Set the aim using the native field control, then charge and release the normal input.
    canvas=page.locator('#battlecanvas')
    if not mobile:
        canvas.focus()
        page.keyboard.press('z')
        if page.evaluate('!!HonroApp.engine.usesHybridAim'):
            wait_tactical_aim(page)
    aim=page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,t=e.b.units.find(u=>u.honroTrainingStation==='precision');
      const world=e.aimWorld(t),p=a.scene.screenXYZ(world);
      return p;
    }""") if not mobile else None
    if aim:
        box=canvas.bounding_box()
        page.mouse.click(box['x']+aim['x'],box['y']+aim['y'])
    page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,f=e.fire.bind(e);window.practiceShots=[];
      e.fire=function(id,angle,power,...rest){
        const result=f(id,angle,power,...rest),p=this.b.projectiles.find(p=>p.owner===this.b.active);
        practiceShots.push({id,angle,power,result,xyz:p?.xyz??null});
        return result;
      };
    }""")
    if mobile:
        box=page.locator('#fire').bounding_box()
        touch=page.context.new_cdp_session(page)
        touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[
            {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
    else:
        page.keyboard.down('Space')
    page.wait_for_function('HonroApp.spatialCharge?.power>.20',timeout=15000)
    page.screenshot(path=out/'charge.jpg',quality=86)
    if mobile:
        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        page.keyboard.up('Space')
    page.wait_for_function('practiceShots.some(s=>s.result&&s.xyz)',timeout=15000)
    shots=page.evaluate('practiceShots')
    page.wait_for_function("HonroApp.engine.b.hits>0",timeout=18000)
    hits=page.evaluate('HonroApp.engine.b.hits')
    press('[data-action=training-reset]')
    page.wait_for_function('HonroApp.engine.b.mode==="practice" && !HonroApp.engine.b.shots')
    assert page.evaluate('HonroApp.engine.b.units.length===19 && HonroApp.engine.active.focus===9999')
    page.screenshot(path=out/'arena.jpg',quality=86)
    press(selection.format('open'))
    switch('hero', 'occultist')
    apply_skill('O11')
    cast_to_next_turn('O11')
    assert page.evaluate("""()=>{
      const e=HonroApp.engine,b=e.b;
      const spirit=b.units.find(u=>u.summonKind==='stalker'&&!u.dead);
      window.practiceDeployment={e,b,spirit,owner:b.active,round:b.round};
      return spirit?.summonOwner===b.active;
    }""")
    press(selection.format('open'))
    apply_skill('O01')
    press(selection.format('open'))
    switch('hero', 'mage')
    apply_skill('M09')
    assert page.evaluate("""()=>{
      const p=practiceDeployment,e=HonroApp.engine,b=e.b;
      return e===p.e&&b.active===p.owner&&b.round===p.round&&b.units.includes(p.spirit)&&!p.spirit.dead;
    }""")
    cast_to_next_turn('M09')
    assert page.evaluate("""()=>{
      const p=practiceDeployment,b=HonroApp.engine.b;
      p.gates=b.stakes?.filter(s=>s.skill==='M09'&&s.owner===p.owner);
      return p.gates?.length===2&&p.spirit.summonActionRound===b.round-1;
    }""")
    press(selection.format('open'))
    switch('hero', 'archer')
    press(selection.format('apply'))
    page.wait_for_function("HonroApp.scene.actors3d.entries.get(practiceDeployment.owner)?.kind==='seolo'")
    assert page.evaluate("""()=>{
      const p=practiceDeployment,b=HonroApp.engine.b;
      return b===p.b&&b.units.includes(p.spirit)&&!p.spirit.dead&&p.gates.every(g=>b.stakes.includes(g));
    }""")
    press('[data-action=training-reset]')
    page.wait_for_function('HonroApp.engine!==practiceDeployment.e && HonroApp.engine.b.mode==="practice"')
    assert page.evaluate('!HonroApp.engine.b.stakes?.length && !HonroApp.engine.b.units.some(u=>u.summoned)')
    press('[data-action=pause]')
    press('.dialog [data-action=settings]')
    assert page.locator('.dialog [data-id=records]').count()==0
    press('.dialog [data-id=play]')
    press('[data-setting=debugWorldHitboxes]')
    assert page.evaluate('HonroApp.scene.viewOptions.debugWorldHitboxes')
    press('.dialog [data-action=settings-back]')
    press('.dialog [data-action=close]')
    if page.locator('.pause-dialog:visible').count()==0:
        press('[data-action=pause]')
    press('.dialog [data-action=practice-return]' if from_hub else '.dialog [data-action=title]')
    page.locator(menu).wait_for(timeout=15000)
    after=page.evaluate("""key=>({storage:localStorage.getItem(key),profile:JSON.stringify(HonroApp.profile)})""",KEY)
    assert snap==after, 'Native practice modified the suspended campaign profile'
    if old_save:
        page.evaluate("""()=>{
            const a=HonroApp,m=a.mount;
            a.mount=function(...args){
              const result=m.apply(this,args);
              window.practiceContinued=this.engine.b.projectiles[0]?.xyz;
              return result;
            };
        }""")
        press('.rest-resume' if from_hub else '.honro-title [data-action=continue]')
        page.wait_for_function('!!window.practiceContinued',timeout=30000)
        assert page.evaluate('practiceContinued')==old_save['xyz']
    assert not errors,errors
    return {'profileUnchanged': True, 'registry':len(registry), 'visibleCards':len(all_cards), 'state':state,
            'swaps':swaps,'shots':shots,'hits':hits,'deploymentsPreserved':True,'legacyFlightResumed':bool(old_save)}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--mobile',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'), args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(viewport={'width':412,'height':820} if args.mobile else {'width':1180,'height':760},
                                    is_mobile=args.mobile,has_touch=args.mobile)
        fixture=None if args.mobile else json.loads(FIXTURE.read_text())
        result=test(context.new_page(),args.base,args.out,args.mobile,fixture)
        (args.out/'result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps(result,ensure_ascii=False),flush=True)
        browser.close()


if __name__=='__main__':
    main()
