"""Build a CTE1.6 watershed by mouse and play it in the native battle."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import statistics
import subprocess

from playwright.sync_api import sync_playwright


STEP = 1.6
WIDTH, HEIGHT = 28, 19
INITIAL_HEIGHT = 12.4
NOTE = '세 수역의 수위와 여울을 유지해 주세요.\nKeep both falls and the footbridge.'
PRESETS = ('rolling', 'ridged', 'valley', 'mixed')


def run(page, base, out):
    page.goto(base.rstrip('/')+'/topview/editor/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor')
    page.on('dialog', lambda dialog: dialog.accept())
    world = page.locator('#world')

    def snapshot():
        return page.evaluate('HonroCteEditor.snapshot()')

    def state():
        return page.evaluate('HonroCteEditor.state()')

    def settle():
        page.evaluate('() => new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')

    def click(selector):
        page.locator(selector).first.click()
        settle()

    def menu(index, selector):
        details = page.locator('#menus details').nth(index)
        if details.get_attribute('open') is None:
            details.locator('summary').click()
        details.locator(selector).click()
        settle()

    def dialog_field(name, value):
        field = page.locator(f'#dialog [name={name}]')
        if field.evaluate('(el)=>el.tagName') == 'SELECT':
            field.select_option(str(value))
        else:
            field.fill(str(value))

    def palette_field(name, value):
        page.locator(f'#palette [data-setting={name}]').fill(str(value))

    def coords(p, z=None):
        point = page.evaluate('([x,y,z])=>HonroCteEditor.screen(x,y,z??undefined)', [*p,z])
        return point['x'], point['y']

    def tap(p, z=None):
        page.mouse.click(*coords(p,z))
        settle()

    def drag(a, b, z=None, steps=5):
        page.mouse.move(*coords(a,z))
        page.mouse.down()
        page.mouse.move(*coords(b,z), steps=steps)
        page.mouse.up()
        settle()

    def cell(x, y):
        return ((x+.5)*STEP, (y+.5)*STEP)

    def vertex(x, y):
        return (x*STEP, y*STEP)

    def undo():
        world.focus()
        page.keyboard.press('Control+z')
        settle()

    def redo():
        world.focus()
        page.keyboard.press('Control+y')
        settle()

    def diagnostics():
        return state()['issues'], page.locator('#notice').inner_text()

    def screenshot(name):
        page.mouse.move(650, 58)
        settle()
        page.screenshot(path=out/(name+'.jpg'), type='jpeg', quality=89)

    click('.tools [data-action=new]')
    for name, value in {'title':'세물목 여울', 'width':WIDTH, 'height':HEIGHT, 'cell':STEP,
                        'tileset':'yeonmok', 'material':'dirt', 'initialHeight':INITIAL_HEIGHT}.items():
        dialog_field(name,value)
    click('#dialog-confirm')
    initial = snapshot()
    assert initial['grid']=={'width':WIDTH,'height':HEIGHT,'cellMeters':STEP,'origin':[0,0]}, initial['grid']
    assert set(initial['terrain']['heights'])=={INITIAL_HEIGHT}
    assert set(initial['terrain']['materials'])=={'dirt'}
    assert initial['environment']['tileset']=='yeonmok'
    assert initial['waterPolicy']=='depth'
    print('new map, tileset and absolute defaults', flush=True)

    menu(3,'[data-action=resize]')
    dialog_field('width', WIDTH+3)
    dialog_field('height', HEIGHT+2)
    dialog_field('anchor', 'bottom-right')
    assert snapshot()==initial
    click('#dialog-confirm')
    expanded = snapshot()
    assert expanded['grid']['width']==WIDTH+3 and expanded['grid']['height']==HEIGHT+2
    assert math.isclose(expanded['grid']['origin'][0],-3*STEP) and math.isclose(expanded['grid']['origin'][1],-2*STEP)
    assert set(expanded['terrain']['heights'])=={INITIAL_HEIGHT} and set(expanded['terrain']['materials'])=={'dirt'}
    undo()
    assert snapshot()==initial
    redo()
    assert snapshot()==expanded
    undo()

    def random_dialog(preset, seed, scope='all', mode='replace'):
        click('#palette [data-action=randomSurface]')
        for name, value in {'preset':preset, 'mode':mode, 'range':8, 'base':INITIAL_HEIGHT,
                            'correlation':11, 'detail':36, 'seed':seed, 'scope':scope}.items():
            dialog_field(name,value)

    def height_signature(source):
        return hashlib.sha256(json.dumps(source['terrain']['heights'],separators=(',',':')).encode()).hexdigest()

    random_signatures = {}
    for preset in PRESETS:
        random_dialog(preset,2416)
        click('[data-dialog-preview=terrain]')
        assert snapshot()==initial, 'The generated preview edited the source'
        click('#dialog-confirm')
        generated = snapshot()
        heights = generated['terrain']['heights']
        assert math.isclose(max(heights)-min(heights),8,abs_tol=.01), (preset,min(heights),max(heights))
        assert generated['terrain']['materials']==initial['terrain']['materials']
        random_signatures[preset] = height_signature(generated)
        screenshot('random-'+preset)
        undo()
        assert snapshot()==initial
    assert len(set(random_signatures.values()))==len(PRESETS)
    random_dialog('ridged',2416)
    click('#dialog-confirm')
    assert height_signature(snapshot())==random_signatures['ridged']
    undo()
    random_dialog('ridged',2417)
    click('#dialog-confirm')
    assert height_signature(snapshot())!=random_signatures['ridged']
    undo()
    random_dialog('valley',2418)
    click('[data-dialog-preview=terrain]')
    page.keyboard.press('Escape')
    settle()
    assert snapshot()==initial
    print('four seeded terrain presets, replay, preview cancellation', flush=True)

    click('[data-view=top]')
    click('.tools [data-mode=select]')
    drag(cell(2,1),cell(25,6))
    random_dialog('ridged',1816,scope='selection',mode='add')
    dialog_field('range', 5)
    click('#dialog-confirm')
    shaped = snapshot()
    assert max(shaped['terrain']['heights'])>INITIAL_HEIGHT+.5
    assert shaped['terrain']['heights'][9*(WIDTH+1):]==initial['terrain']['heights'][9*(WIDTH+1):]

    click('[data-tool=plateau]')
    click('[data-size="3"]')
    palette_field('level', 11.65)
    drag(cell(8,11),cell(10,11),z=INITIAL_HEIGHT)
    click('[data-size="1"]')
    palette_field('level', 11.15)
    tap(cell(10,11),11.65)
    click('[data-tool=cliff]')
    click('[data-size="5"]')
    palette_field('level', 8.2)
    tap(cell(14,11), INITIAL_HEIGHT)
    palette_field('level', 2.15)
    tap(cell(19,12), INITIAL_HEIGHT)
    sculpted = snapshot()
    assert len(sculpted['terrain']['cliffEdges'])==36, diagnostics()
    assert any(row['z']==8.2 for row in sculpted['terrain']['splitVertices'])
    assert any(row['z']==2.15 for row in sculpted['terrain']['splitVertices'])
    assert not diagnostics()[0], diagnostics()

    click('[data-tool=flood]')
    palette_field('waterLevel', 12)
    tap(cell(2,12), INITIAL_HEIGHT)
    assert snapshot()==sculpted
    assert page.locator('#notice').get_attribute('data-error')=='true', diagnostics()
    tap(cell(8,11), 11.65)
    assert snapshot()==sculpted, 'The flood preview edited either water or ground'
    screenshot('flood-preview')
    click('[data-action=cancelFlood]')
    assert snapshot()==sculpted

    def flood(level, seed, z, count):
        if count>1:
            click('[data-action=newWater]')
        palette_field('waterLevel', level)
        before = snapshot()
        tap(seed,z)
        assert snapshot()==before
        click('[data-action=applyFlood]')
        after = snapshot()
        assert after['terrain']==sculpted['terrain']
        assert len(after['water'])==count, diagnostics()
        assert after['water'][-1]['halves'] and math.isclose(after['water'][-1]['level'],level)
        assert not diagnostics()[0], diagnostics()
        return after['water'][-1]

    upper = flood(12,cell(8,11),11.65,1)
    middle = flood(9,cell(14,11),8.2,2)
    lower = flood(3,cell(19,12),2.15,3)
    filled = snapshot()
    assert len({row['id'] for row in filled['water']})==3
    assert len(upper['halves'])<len(upper['cells'])*2, 'Upper shoreline has no partial cells'
    click('[data-action=drainWater]')
    assert len(snapshot()['water'])==2 and snapshot()['terrain']==sculpted['terrain']
    undo()
    assert snapshot()==filled
    click(f"[data-water-id={upper['id']}]")
    palette_field('waterLevel',11.9)
    click('[data-action=floodPreview]')
    assert snapshot()==filled
    click('[data-action=applyFlood]')
    assert snapshot()['water'][0]['id']==upper['id'] and snapshot()['water'][0]['level']==11.9
    assert snapshot()['terrain']==sculpted['terrain']
    undo()
    assert snapshot()==filled
    click('[data-tool=flow]')
    drag(cell(8,10),cell(9,10),z=12)
    flow = next(row['flow'] for row in snapshot()['water'] if row['id']==upper['id'])
    assert flow[0]>.1 and abs(flow[1])<.08, (flow,diagnostics())
    print('three independent triangle floods, refill, drain and XY flow', flush=True)

    click('[data-layer=doodads]')
    click('[data-structure=bridge]')
    tap(vertex(11,9),INITIAL_HEIGHT)
    tap(vertex(11,14),INITIAL_HEIGHT)
    assert any(row['kind']=='bridge' for row in snapshot()['structures']), diagnostics()
    click('[data-structure=waterfall]')
    drag(vertex(12,10.23),vertex(12,12.77),z=12)
    drag(vertex(17,10.8),vertex(17,13.3),z=9)
    falls = [row for row in snapshot()['structures'] if row['kind']=='waterfall']
    assert [(r['from'],r['to']) for r in falls]==[(upper['id'],middle['id']),(middle['id'],lower['id'])], diagnostics()
    assert not diagnostics()[0], diagnostics()
    click('[data-asset=pine_a]')
    tap(cell(6,8), INITIAL_HEIGHT)
    tap(cell(17,16), INITIAL_HEIGHT)
    props = len(snapshot()['entities'])
    tap(cell(8,11), 12)
    assert props>=2 and len(snapshot()['entities'])==props, 'Shallow water allowed a dry-only tree'
    click('[data-layer=units]')
    click('[data-asset=seolo]')
    tap(cell(8,9), 12.025)
    click('[data-asset=hound]')
    tap(cell(5,12), INITIAL_HEIGHT)
    units = [row for row in snapshot()['entities'] if row['kind']=='unit']
    assert [row['asset'] for row in units]==['seolo','hound'], diagnostics()
    click('[data-layer=locations]')
    drag(vertex(.27,8.2),vertex(10.2,14.2), z=INITIAL_HEIGHT)
    dialog_field('name','여울과 수위')
    dialog_field('note',NOTE)
    click('#dialog-confirm')
    full = snapshot()
    assert full['locations'][0]['note']==NOTE

    menu(3,'[data-action=resize]')
    dialog_field('width',WIDTH-1)
    dialog_field('anchor','top-right')
    assert snapshot()==full
    click('#dialog-confirm')
    cropped = snapshot()
    assert cropped['grid']['origin']==[STEP,0]
    assert cropped['locations'][0]['rect']['width']<full['locations'][0]['rect']['width']
    assert cropped['locations'][0]['id']==full['locations'][0]['id'] and cropped['locations'][0]['note']==NOTE
    assert cropped['structures']==full['structures'] and not diagnostics()[0], diagnostics()
    undo()
    assert snapshot()==full
    redo()
    assert snapshot()==cropped

    click('[data-view=isometric]')
    click('.tools [data-action=fit]')
    click('[data-layer=terrain]')
    click('[data-tool=flood]')
    screenshot('watershed-editor')
    page.mouse.move(900,350)
    page.mouse.down(button='right')
    page.mouse.move(805,455,steps=6)
    page.mouse.up(button='right')
    settle()
    screenshot('watershed-cascade')
    with page.expect_download() as saved:
        menu(0,'[data-action=export]')
    source_file = (out/'watershed.hmap.json').resolve()
    saved.value.save_as(source_file)
    assert json.loads(source_file.read_text())==cropped
    subprocess.run(['node','topview/tools/cte-map-cli.mjs','validate',str(source_file)],check=True)
    with page.expect_file_chooser() as chooser:
        menu(0,'[data-action=import]')
    chooser.value.set_files(source_file)
    settle()
    assert snapshot()==cropped
    click('[data-view=top]')

    def editor_depth(p):
        return page.evaluate('''([x,y])=>{
          const h=HonroCteEditor.pick(x,y,{surface:'ground',radius:21/112.5});
          return {depth:h.waterDepth,stand:h.walkable,z:h.z};
        }''', coords(p,12))

    # The deeper patch extends beneath the bridge. Use an exposed point for
    # the blocked move and sample the deck independently at the cell center.
    deep_point = vertex(10.15,11.5)
    editor_shallow, editor_deep = editor_depth(cell(8,11)), editor_depth(deep_point)
    assert .34<editor_shallow['depth']<.36 and editor_shallow['stand'], editor_shallow
    assert .84<editor_deep['depth']<.86 and not editor_deep['stand'], editor_deep
    print('cascade, bridge, units, Note, crop, JSON and CLI', flush=True)

    world.focus()
    page.keyboard.press('F5')
    game = page.frame_locator('#test-game')
    game.locator('#battlecanvas').wait_for(timeout=60000)
    battle = page.locator('#test-game').element_handle().content_frame()
    battle.wait_for_function('HonroApp.scene?.worldStats?.frame>2 && HonroApp.canInput()',timeout=60000)
    native = battle.evaluate('''()=>{
      const a=HonroApp,e=a.engine,p=e.actorWorld(e.active),w=e.combat3d;
      return {map:e.b.tvCteMapId,step:e.simulationStep,foot:p,move:e.active.moveLeft,
        depth:w.movement.waterDepth(p),actors:e.b.units.length,device:a.scene.worldStats.device};
    }''')
    assert native['step']==1/30 and native['actors']==2 and native['depth']<.001, native

    def native_click(p, surface_z=None):
        target = battle.evaluate('''([x,y,z])=>{
          const app=HonroApp,s=app.scene,e=app.engine,m=e.combat3d.movement,
            q=m.surfaceAt(x,y),p=s.screenXYZ(z==null?q:{...q,z});
          const canvas=document.querySelector('#battlecanvas'),rect=canvas.getBoundingClientRect();
          return {x:p.x,y:p.y,depth:m.waterDepth(q),
            stand:m.canStand(q,e.active.r/e.combat3d.scale),target:s.moveTarget(p.x,p.y),
            clickable:document.elementFromPoint(rect.left+p.x,rect.top+p.y)===canvas};
        }''', [*p,surface_z])
        rect = game.locator('#battlecanvas').bounding_box()
        assert target['clickable'], (target,rect)
        page.mouse.click(rect['x']+target['x'],rect['y']+target['y'],button='right')
        return target

    def wait_move(y):
        battle.wait_for_function('''y=>{
          const e=HonroApp.engine,p=e.actorWorld(e.active);
          return Math.abs(p.y-y)<.25&&!e.active.tvPath?.length;
        }''', arg=y, timeout=30000)
        return battle.evaluate('''()=>{
          const e=HonroApp.engine,p=e.actorWorld(e.active);
          return {foot:p,depth:e.combat3d.movement.waterDepth(p),move:e.active.moveLeft};
        }''')

    crossing = native_click(cell(8,11),12)
    assert .34<crossing['depth']<.36 and crossing['stand'] and crossing['target'], crossing
    assert math.isclose(crossing['depth'],editor_shallow['depth'],abs_tol=1e-5)
    shallow = wait_move(cell(8,11)[1])
    assert .34<shallow['depth']<.36 and shallow['move']<native['move'], shallow
    screenshot('shallow-native')
    native_click(cell(8,13))
    crossed = wait_move(cell(8,13)[1])
    assert crossed['depth']<.001 and crossed['move']<shallow['move'], crossed
    deck = battle.evaluate('''([x,y])=>{
      const m=HonroApp.engine.combat3d.movement,deck=m.surfaceAt(x,y),bed=m.surfaceAt(x,y,12,'ground');
      return {deck:deck.surfaceId,deckDepth:m.waterDepth(deck),bedDepth:m.waterDepth(bed)};
    }''', cell(10,11))
    assert deck['deck'].startswith('bridge-') and deck['deckDepth']==0 and .84<deck['bedDepth']<.86, deck
    deep = native_click(deep_point,12)
    assert .84<deep['depth']<.86 and not deep['stand'], deep
    assert math.isclose(deep['depth'],editor_deep['depth'],abs_tol=1e-5)
    battle.wait_for_function('!HonroApp.engine.active.tvPath?.length',timeout=12000)
    blocked = battle.evaluate('''()=>{
      const e=HonroApp.engine,p=e.actorWorld(e.active);
      return {foot:p,depth:e.combat3d.movement.waterDepth(p),move:e.active.moveLeft};
    }''')
    assert blocked['depth']<=.5 and math.dist([blocked['foot']['x'],blocked['foot']['y']],deep_point)>.5, blocked
    native_click(cell(8,11),12)
    wait_move(cell(8,11)[1])
    print('native dry-to-dry ford at .35m and blocked .85m basin', flush=True)

    battle.evaluate('''()=>{
      const app=HonroApp,e=app.engine,prior=e.onWorldContact,fire=e.fire;
      window.waterShot={};
      e.onWorldContact=(p,h)=>{prior?.(p,h);if(!waterShot.contact)waterShot.contact={skill:p.skill,xyz:h.xyz};};
      e.fire=function(...args){
        const preview=app.scene.xyzPreview;
        waterShot.guide=preview&&{power:preview.power,xyz:preview.prediction.firstContact?.xyz};
        waterShot.power=args[2];
        return fire.apply(this,args);
      };
    }''')
    fire = game.locator('#fire').bounding_box()
    page.mouse.move(fire['x']+fire['width']/2,fire['y']+fire['height']/2)
    page.mouse.down()
    battle.wait_for_function('HonroApp.charging && !!HonroApp.scene.xyzPreview?.prediction?.firstContact?.xyz',timeout=12000)
    page.mouse.up()
    battle.wait_for_function('!!window.waterShot?.contact?.xyz',timeout=30000)
    shot = battle.evaluate('window.waterShot')
    assert shot['contact']['skill']=='A01' and shot['guide']['power']==shot['power'], shot
    error = math.dist([shot['contact']['xyz'][k] for k in 'xyz'],[shot['guide']['xyz'][k] for k in 'xyz'])
    assert error<.03, shot
    screenshot('shot-native')
    click('[data-action=closePlay]')
    assert snapshot()==cropped
    assert page.evaluate("sessionStorage.getItem('honro-cte-editor-test')===null")
    print('native A01 matches rendered guide and returns to unchanged source', flush=True)
    samples = sorted(state()['buildMs'])
    return {'viewport':page.viewport_size,'random':random_signatures,'tileset':'yeonmok',
        'initialGrid':initial['grid'],'grid':cropped['grid'],'cliffs':36,
        'water':[{'id':row['id'],'level':row['level'],'flow':row['flow'],'halves':len(row['halves'])} for row in cropped['water']],
        'structures':cropped['structures'],'location':cropped['locations'][0],
        'editorShallow':editor_shallow,'editorDeep':editor_deep,'native':native,
        'shallow':shallow,'crossed':crossed,'deepTarget':deep,'blocked':blocked,'deck':deck,
        'editorBuildMs':{'samples':len(samples),'p50':statistics.median(samples),'p95':samples[math.ceil(len(samples)*.95)-1]},
        'shot':shot,'contactErrorMeters':error}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000/')
    parser.add_argument('--out',type=Path,required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
        page.on('pageerror',lambda error:errors.append(str(error)))
        try:
            evidence = run(page,args.base,args.out)
        except Exception:
            page.screenshot(path=args.out/'failure.jpg',type='jpeg')
            print('page errors:',errors,flush=True)
            print('editor state:',page.evaluate('window.HonroCteEditor?.state()'),flush=True)
            print('notice:',page.locator('#notice').inner_text(),flush=True)
            raise
        assert not errors,errors
        (args.out/'evidence.json').write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+'\n')
        browser.close()


if __name__=='__main__':
    main()
