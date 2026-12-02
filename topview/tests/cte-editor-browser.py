"""Author a fresh CTE map through Chromium inputs and play the actual battle."""
import argparse
import json
import math
import os
from pathlib import Path
import statistics
import subprocess

from playwright.sync_api import sync_playwright

STEP = 1.6
NOTE = '교량 양쪽 발판을 보존해 주세요.\nAI: 북쪽 산길의 한 칸을 암반으로 바꿔 주세요.\nKeep this note verbatim.'


def run(page, base, out):
    page.goto(base+'topview/editor/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor')
    page.on('dialog', lambda dialog: dialog.accept())
    def snapshot():
        return page.evaluate('HonroCteEditor.snapshot()')
    def state():
        return page.evaluate('HonroCteEditor.state()')
    def settle():
        page.evaluate('() => new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    def button(selection):
        page.locator(selection).first.click()
        settle()
    def menu(index, selection):
        page.locator('#menus details').nth(index).locator('summary').click()
        page.locator(selection).click()
        settle()
    def coords(x, y, z=0):
        point=page.evaluate('([x,y,z])=>HonroCteEditor.screen(x,y,z)', [x,y,z])
        return point['x'],point['y']
    def move(a,z=0):
        page.mouse.move(*coords(*a,z))
    def tap(a,z=0):
        page.mouse.click(*coords(*a,z))
        settle()
    def cell(x,y):
        return ((x+.5)*STEP,(y+.5)*STEP)
    def vertex(x,y):
        return (x*STEP,y*STEP)
    def drag(a,b,steps=11,z=0):
        move(a,z);page.mouse.down()
        page.mouse.move(*coords(*b,z),steps=steps)
        page.mouse.up();settle()
    def field(name,value):
        control=page.locator(f'#palette [data-setting={name}]')
        control.fill(str(value))
        # Blur is achieved by the next canvas input. Keyboard edits stay in the input.

    button('.tools [data-action=new]')
    page.locator('#dialog [name=title]').fill('솔바람 고개')
    button('#dialog-confirm')
    button('[data-view=top]')
    assert not snapshot()['entities'] and not any(snapshot()['terrain']['heights'])
    initial=len(state()['buildMs'])

    button('[data-material=path]')
    button('[data-lock=terrain]')
    tap(cell(2,14))
    assert snapshot()['terrain']['materials'][14*32+2]=='grass'
    button('[data-lock=terrain]')
    drag(cell(2,14),cell(29,14),steps=3)
    s=snapshot()
    assert all(s['terrain']['materials'][14*32+i]=='path' for i in range(2,30)), s['terrain']['materials'][14*32:15*32]
    button('[data-tool=raise]')
    page.keyboard.down('Control')
    assert state()['brush']==9
    drag(cell(7,18),cell(10,18),steps=14)
    page.keyboard.up('Control')
    assert state()['brush']==1
    s=snapshot()
    assert max(s['terrain']['heights'])==.25 and sum(h>0 for h in s['terrain']['heights'])>=100
    page.keyboard.press('Control+z');settle()
    assert max(snapshot()['terrain']['heights'])==0
    page.keyboard.press('Control+y');settle()
    assert max(snapshot()['terrain']['heights'])==.25
    button('[data-size="5"]')
    for i in range(3):
        drag(cell(7,18),cell(10,18),steps=6)
    assert max(snapshot()['terrain']['heights'])==1
    button('[data-tool=smooth]')
    drag(cell(7,17),cell(10,17),steps=8)
    button('[data-size="3"]')
    button('[data-tool=cliff]')
    button('[data-level="3"]')
    drag(cell(6,6),cell(11,6),steps=14)
    s=snapshot()
    assert len(s['terrain']['cliffEdges'])>=16 and any(row['z']==3 for row in s['terrain']['splitVertices'])
    button('[data-tool=water]')
    button('[data-size="5"]')
    field('waterLevel',-.35)
    field('flowY',.6)
    drag(cell(19,5),cell(19,20),steps=17)
    s=snapshot()
    assert any(row['level']==-.35 and len(row['cells'])>=75 for row in s['water']), s['water']
    assert not state()['issues'],state()

    button('[data-layer=doodads]')
    button('[data-structure=bridge]')
    tap(vertex(17,14));tap(vertex(22,14))
    assert len(snapshot()['structures'])==1, (state(),page.locator('#notice').inner_text())
    button('[data-asset=pine_a]')
    tap(cell(5,10))
    tap(cell(7,10))
    button('[data-asset=rock_large]')
    tap(cell(14,11))
    props=len(snapshot()['entities'])
    tap(cell(19,11),-.35)
    assert len(snapshot()['entities'])==props
    assert page.locator('#notice').get_attribute('data-error')=='true'
    button('[data-layer=terrain]')
    button('[data-size="1"]')
    button('[data-tool=water]')
    field('waterLevel',.1)
    tap(cell(5,10))
    assert any(row['id']=='prop-1' for row in state()['issues']), state()
    assert page.evaluate('p=>!!HonroCteEditor.pick(p[0],p[1])', coords(*cell(1,1)))
    page.keyboard.press('Control+z');settle()
    assert not state()['issues'],state()

    button('[data-layer=units]')
    button('[data-asset=seolo]')
    tap(cell(4,14),.25)
    button('[data-asset=hound]')
    tap(cell(27,14))
    button('[data-asset=lookout]')
    tap(cell(25,9))
    s=snapshot()
    assert [(u['asset'],u['team']) for u in s['entities'] if u['kind']=='unit']==[('seolo','player'),('hound','enemy')],s['entities']
    assert any(u.get('editorBuilding') and u['asset']=='lookout' for u in s['entities']),state()
    button('[data-layer=doodads]')
    assert page.locator('[data-asset=rock_large]').get_attribute('aria-pressed')=='true'
    button('[data-layer=units]')
    assert page.locator('[data-asset=lookout]').get_attribute('aria-pressed')=='true'
    menu(3,'[data-action=mapSettings]')
    page.locator('#dialog [name=look]').select_option('afternoon')
    button('#dialog-confirm')
    assert snapshot()['environment']['look']=='afternoon'

    button('[data-layer=locations]')
    drag(vertex(15,12),vertex(24,17),steps=10)
    page.locator('#dialog [name=name]').fill('교량 진입로')
    page.locator('#dialog [name=note]').fill(NOTE)
    button('#dialog-confirm')
    assert [r['note'] for r in snapshot()['locations']]==[NOTE]
    page.locator('[data-item=loc-1]').dblclick()
    assert page.locator('#dialog [name=note]').input_value()==NOTE
    page.keyboard.press('Escape')
    move(cell(16,12))
    page.mouse.wheel(0,-450)
    settle()
    before=state()['bounds']
    minimap=page.locator('#minimap').bounding_box()
    page.mouse.move(minimap['x']+minimap['width']*.55,minimap['y']+minimap['height']*.55)
    page.mouse.down()
    page.mouse.move(minimap['x']+minimap['width']*.68,minimap['y']+minimap['height']*.46,steps=6)
    page.mouse.up();settle()
    after=state()['bounds']
    assert math.hypot(after['x']-before['x'],after['y']-before['y'])>STEP*2,(before,after)
    button('.tools [data-action=fit]')

    button('[data-layer=terrain]')
    button('.tools [data-mode=select]')
    drag(cell(4,6),cell(8,8))
    page.keyboard.press('Control+c')
    move(cell(24,4))
    page.keyboard.press('Control+v');settle()
    assert len(snapshot()['terrain']['cliffEdges'])>len(s['terrain']['cliffEdges'])
    recorded=snapshot()
    page.keyboard.press('Escape')
    menu(1,'[data-transform=rotateCW]')
    rotated=snapshot()
    assert rotated['grid']['width']==recorded['grid']['height'],page.locator('#notice').inner_text()
    assert rotated['locations'][0]['note']==NOTE and any(abs(row['flow'][0]+.6)<1e-7 for row in rotated['water'])
    world=page.locator('#world')
    world.focus()
    page.keyboard.press('Control+z');settle()
    assert snapshot()==recorded
    menu(1,'[data-transform=mirrorX]')
    mirrored=snapshot()
    assert mirrored!=recorded and all(r['note']==NOTE for r in mirrored['locations']),page.locator('#notice').inner_text()
    world.focus();page.keyboard.press('Control+z');settle()
    assert snapshot()==recorded
    button('[data-view=isometric]')
    button('.tools [data-action=fit]')
    page.mouse.move(652,104)
    page.wait_for_timeout(350)
    page.screenshot(path=out/'editor.jpg',type='jpeg',quality=88)

    with page.expect_download() as file:
        menu(0,'[data-action=export]')
    source_file=out/'gui-authored.hmap.json'
    file.value.save_as(source_file)
    source=json.loads(source_file.read_text())
    assert source['locations'][0]['note']==NOTE
    assert not state()['dirty']
    with page.expect_file_chooser() as chooser:
        menu(0,'[data-action=import]')
    chooser.value.set_files(source_file)
    settle()
    assert snapshot()==source
    ai_file=out/'ai-edited.hmap.json'
    invoke="""import {readFile,writeFile} from 'node:fs/promises';
import {loadCteMap,serializeCteMap} from './topview/src/cte/map.mjs';
const doc=loadCteMap(await readFile(process.argv[1],'utf8'));
const {width}=doc.grid;
doc.terrain.materials[4*width+9]='rock';
doc.aiReview={locationId:doc.locations[0].id,edit:'terrain.materials[4,9]'};
await writeFile(process.argv[2],serializeCteMap(doc));"""
    subprocess.run(['node','--input-type=module','-e',invoke,str(source_file),str(ai_file)],check=True)
    subprocess.run(['node','topview/tools/cte-map-cli.mjs','validate',str(ai_file)],check=True)
    with page.expect_file_chooser() as chooser:
        menu(0,'[data-action=import]')
    chooser.value.set_files(ai_file);settle()
    revised=snapshot()
    assert revised['locations']==source['locations'] and revised['aiReview']['locationId']==source['locations'][0]['id']
    assert revised['terrain']['materials'][4*32+9]=='rock'
    assert not state()['issues'],state()
    samples=state()['buildMs'][initial:]
    browser_metrics={'samples':len(samples),'medianMs':statistics.median(samples),
                     'p95Ms':sorted(samples)[math.ceil(len(samples)*.95)-1]}

    world.focus()
    page.keyboard.press('F5')
    game=page.frame_locator('#test-game')
    game.locator('#battlecanvas').wait_for(timeout=65000)
    battle=page.locator('#test-game').element_handle().content_frame()
    battle.wait_for_function('HonroApp.scene?.worldStats?.frame>2 && HonroApp.canInput()',timeout=65000)
    stats=battle.evaluate("""()=>{
      const a=HonroApp,e=a.engine,p=e.actorWorld(e.active);
      return {foot:p,map:e.b.tvCteMapId,step:e.simulationStep,
        title:document.querySelector('.battle-title-row')?.textContent,
        units:e.b.units.map(u=>({id:u.id,x:u.x,y:u.y,side:u.side})),move:e.active.moveLeft,
        device:a.scene.worldStats.device,look:a.scene.worldStats.lookProfile};
    }""")
    assert stats['step']==1/30 and stats['look']=='afternoon' and len(stats['units'])==2,stats
    actual=battle.evaluate('''()=>{
        const a=HonroApp,e=a.engine,w=e.combat3d,u=e.active,p=e.actorWorld(u);
        const q=w.movement.surfaceAt(p.x+2,p.y),s=a.scene.screenXYZ(q);
        return {x:s.x,y:s.y,goal:q};
    }''')
    rect=game.locator('#battlecanvas').bounding_box()
    page.mouse.click(rect['x']+actual['x'],rect['y']+actual['y'],button='right')
    battle.wait_for_function('x=>HonroApp.engine.actorWorld(HonroApp.engine.active).x>x+.8', arg=stats['foot']['x'],timeout=30000)
    moved=battle.evaluate('({foot:HonroApp.engine.actorWorld(HonroApp.engine.active),move:HonroApp.engine.active.moveLeft})')
    assert moved['move']<stats['move']
    battle.evaluate("""()=>{
      const e=HonroApp.engine;
      window.cteEditorShot=null;
      const prior=e.onWorldContact;
      e.onWorldContact=(p,h)=>{prior?.(p,h);if(!window.cteEditorShot)window.cteEditorShot={skill:p.skill,xyz:h.xyz};};
    }""")
    game.locator('#fire').click()
    battle.wait_for_function('!!window.cteEditorShot?.xyz',timeout=30000)
    landed=battle.evaluate('window.cteEditorShot')
    page.screenshot(path=out/'playtest.jpg',type='jpeg',quality=88)
    button('[data-action=closePlay]')
    assert snapshot()==revised
    assert page.evaluate("sessionStorage.getItem('honro-cte-editor-test')===null")
    button('[data-view=top]')
    button('[data-layer=terrain]')
    button('[data-material=dirt]')
    tap(cell(1,1))
    recovered=snapshot()
    assert recovered['terrain']['materials'][33]=='dirt' and state()['dirty']
    page.wait_for_function("localStorage.getItem('honro-cte-editor-recovery-v1') !== null")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor')
    assert snapshot()==recovered and state()['dirty']
    return {'viewport':page.viewport_size,'browser':browser_metrics,'location':revised['locations'][0],
      'cliffSegments':len(revised['terrain']['cliffEdges']),'waterCells':sum(len(row['cells']) for row in revised['water']),
      'structures':revised['structures'],'minimapPanMeters':math.hypot(after['x']-before['x'],after['y']-before['y']),
      'recovery':True,'native':stats,'moved':moved,'shot':landed}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000/')
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
          args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
        page.on('pageerror',lambda error:errors.append(str(error)))
        try:
            result=run(page,args.base,args.out)
        except Exception:
            page.screenshot(path=args.out/'failure.jpg',type='jpeg')
            try:
                print(page.evaluate('window.HonroCteEditor?.state()'))
                print(page.locator('#notice').inner_text())
            except Exception: pass
            raise
        assert not errors,errors
        (args.out/'evidence.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        browser.close()

if __name__=='__main__':
    main()
