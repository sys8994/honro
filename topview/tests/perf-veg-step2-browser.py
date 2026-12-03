"""Verify shared variation, natural contact, and CAM-Q1 through the live editor and F5."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import runpy
import time

from playwright.sync_api import sync_playwright

PREVIOUS = runpy.run_path(str(Path(__file__).with_name('perf-veg-browser.py')))
Editor = PREVIOUS['Editor']
attach_meter, start, stop = (PREVIOUS[key] for key in ('attach_meter','start','stop'))
summarize, camera_perf, close_view = (PREVIOUS[key] for key in ('summarize','camera_perf','close_view'))
open_battle, battle_point, wait_for_walk, close_battle, mouse_shot = (
    PREVIOUS[key] for key in ('open_battle','battle_point','wait_for_walk','close_battle','mouse_shot'))

SLOPES = [(4.5,0),(14.5,20),(24.5,35),(34.5,50),(44.5,70)]


def install_cutaway_probe(body):
    declaration = 'const cutaway=createCameraCutaway();'
    assert declaration in body
    body = body.replace(declaration,declaration+"""
      const cutProbe=window.vegCutawayProbe={
        opaque:false, samples:0, discarded:0, points:[],
        reset(){this.samples=this.discarded=0;this.points=[];},
        state(){return {active:cutaway.active,samples:this.samples,discarded:this.discarded,points:this.points};}
      };
      const nativeUpdate=cutaway.update;
      cutaway.update=(position,target,...args)=>nativeUpdate(position,cutProbe.opaque?null:target,...args);
      const nativeFaded=cutaway.faded;
      cutaway.faded=(x,y,z)=>{
        const faded=nativeFaded(x,y,z);
        cutProbe.samples++;
        if(faded){
          cutProbe.discarded++;
          if(cutProbe.points.length<12)cutProbe.points.push({x,y,z});
        }
        return faded;
      };
    """,1)
    return body


def open_map(ed, path):
    source=json.loads(path.read_bytes())
    ed.import_map(path)
    ed.click('#quick-tools [data-action=resetCamera]')
    if ed.page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed')=='true':
        ed.click('#quick-tools [data-action=grid]')
    ed.page.mouse.move(4,4)
    ed.settle()
    assert ed.snap()==source,ed.notice()
    assert not ed.status()['issues'],ed.status()['issues']
    return source


def palette(ed, asset='pine_a'):
    ed.click('[data-layer=doodads]')
    ed.click(f'[data-asset={asset}]')
    ed.key('b')
    settings=ed.page.locator('[data-vegetation-settings]')
    if settings.get_attribute('open') is None:
        settings.locator('summary').first.click()
    return settings


def toggle(settings, field, enabled):
    setting=settings.locator(f'[data-veg="{field}"]')
    if setting.is_checked()!=enabled:
        setting.set_checked(enabled)


def configure(ed, auto, seed=None):
    settings=palette(ed)
    toggle(settings,'auto',auto)
    if auto:
        for name in ['scaleMin','scaleMax']:
            settings.locator(f'[data-veg="{name}"]').fill('.8')
        toggle(settings,'yaw',False)
        if seed is not None:
            advanced=settings.locator('[data-vegetation-advanced]')
            if advanced.get_attribute('open') is None:
                advanced.locator('summary').click()
            field=settings.locator('[data-veg="seed"]')
            field.fill(str(seed))
            field.press('Tab')
    else:
        ed.field('scale',.8,'#palette')
    assert not ed.status()['issues'],ed.status()['issues']
    return settings


def same_candidate(row,candidate):
    assert candidate['variation']==row['variation'],(candidate,row)
    assert abs(candidate['scale']-row['scale'])<1e-8,(candidate,row)
    assert abs(candidate['rotation']-row['rotation'])<1e-8,(candidate,row)


def paint(ed, source, cells, phase, auto=True):
    page=ed.page
    pts=[ed.coords(cell) for cell in cells]
    page.mouse.move(*pts[0])
    ed.settle()
    candidate=ed.status().get('vegetationCandidate')
    if auto:
        assert candidate and candidate['variation'],candidate
        if len(pts)>1:
            page.mouse.move(*pts[1])
            ed.settle()
            assert ed.status()['vegetationCandidate']==candidate
            page.mouse.move(*pts[0])
            ed.settle()
    prev=ed.status()
    start(page,phase)
    started=time.perf_counter()
    page.mouse.down()
    for p in pts[1:]:page.mouse.move(*p)
    page.mouse.up()
    dispatch=(time.perf_counter()-started)*1000
    actual=ed.snap()
    rows=actual['entities'][len(source['entities']):]
    if auto:
        same_candidate(rows[0],candidate)
        assert len({row['variation']['seed'] for row in rows})==len(rows),rows
    else:
        assert rows and not any(row.get('variation') for row in rows),rows
    assert not ed.status()['issues'],ed.status()['issues']
    ids=[row['id'] for row in rows]
    try:
        page.wait_for_function('''({phase,ids})=>vegMeasure.phases[phase].frames.some(f=>
            ids.every(id=>f.measureIds.includes(id)))''',arg={'phase':phase,'ids':ids},timeout=8000)
    except Exception as error:
        raise AssertionError((phase,ids,ed.notice(),ed.status()['render'])) from error
    measured=stop(page,phase)
    first_pointer=measured['starts'][0]['t']
    first_draw=next(f['start'] for f in measured['frames'] if set(ids).intersection(f['measureIds']))
    ed.page.mouse.move(4,4)
    ed.settle()
    cur=ed.status()
    return actual,rows,{'firstWebglDrawMs':round(first_draw-first_pointer,3),'wallDispatchMs':round(dispatch,3),
        'beforeEdit':prev['objectEdits'],'afterEdit':cur['objectEdits'],
        'beforeProps':prev['render']['props'][0],'afterProps':cur['render']['props'][0],**summarize(measured)}


def forest_case(ed, path, folder, auto):
    folder.mkdir(parents=True,exist_ok=True)
    source=open_map(ed,path)
    count=sum(row['kind']=='doodad' and not row.get('editorBuilding') for row in source['entities'])
    ed.page.wait_for_function('count=>HonroCteEditor.state().render.props[0].instances===count',arg=count)
    ed.settle()
    results={'fixtureSHA256':hashlib.sha256(path.read_bytes()).hexdigest(),'camera':camera_perf(ed)}
    results['near']=close_view(ed,folder)
    ed.click('#quick-tools [data-action=resetCamera]')
    ed.pitch(78)
    configure(ed,auto,seed=41772 if auto else None)
    actual,rows,results['single']=paint(ed,source,[(16.5,46.5)],'forest-single',auto)
    assert len(rows)==1
    assert results['single']['beforeEdit']['stats']['fullCompiles']==results['single']['afterEdit']['stats']['fullCompiles']
    ed.key('Control+z')
    assert ed.snap()==source
    if auto:
        cells=[(x+.5,46.5) for x in [15,19,23,27,31,35,39]]
        actual,rows,results['stroke']=paint(ed,source,cells,'forest-auto-stroke')
        assert [row['x'] for row in rows]==[x+.5 for x in range(15,40)],rows
        ed.screenshot(folder/'auto-paint.jpg')
        ed.key('Control+z')
        assert ed.snap()==source
        ed.key('Control+y')
        assert ed.snap()==actual
        edited=inspect_row(ed,rows[-1]['id'],{'vegStrength':.72,'veg-bend':.7})
        assert edited['variation']['seed']==rows[-1]['variation']['seed'],edited
        assert edited['variation']['strength']==.72 and edited['variation']['parameters']['bend']==.7,edited
        assert ed.snap()['entities'][:-1]==actual['entities'][:-1]
        ed.key('Control+z')
        assert ed.snap()==actual
        ed.key('Control+y')
        actual=ed.snap()
        results['inspected']=edited
        saved=folder/'forest-auto-painted.hmap.json'
        ed.export_map(saved)
        assert json.loads(saved.read_bytes())==actual
        assert open_map(ed,saved)==actual
        results['strokeSeeds']=[row['variation']['seed'] for row in rows]
        results['strokeVariationCount']=len({json.dumps(row['variation']['parameters'],sort_keys=True) for row in rows})
        assert results['strokeVariationCount']==len(rows)
    return results


def inspect_row(ed, row_id, fields):
    ed.key('Escape')
    panel=ed.page.locator('#layer-item-panel')
    if panel.get_attribute('open') is None:
        panel.locator('summary').click()
    ed.click(f'#layer-items [data-item="{row_id}"]')
    ed.key('Enter')
    for name,value in fields.items():
        ed.page.locator(f'#inspector [name="{name}"]').fill(str(value))
    ed.click('#inspector button[type=submit]')
    assert not ed.status()['issues'],ed.status()['issues']
    return next(row for row in ed.snap()['entities'] if row['id']==row_id)


def hit_at(ed, x, y, z=None):
    screen=ed.coords((x,y),z)
    hit=ed.page.evaluate('([x,y])=>HonroCteEditor.pick(x,y)',screen)
    assert hit,(x,y,z,screen)
    return screen,hit


def sample_click(ed, asset, x, y, slope, z=None):
    palette(ed,asset)
    screen,hit=hit_at(ed,x,y,z)
    assert hit['kind']==('cliff' if z is not None else 'ground'),hit
    expected_angle=math.degrees(math.acos(min(1,max(-1,hit['normal']['z']))))
    assert abs(expected_angle-slope)<.25,(expected_angle,hit,slope)
    ed.page.mouse.move(*screen)
    ed.settle()
    candidate=ed.status()['vegetationCandidate']
    before=len(ed.snap()['entities'])
    ed.page.mouse.click(*screen)
    ed.settle()
    added=ed.snap()['entities'][before:]
    assert len(added)==1,(ed.notice(),hit)
    row=added[0]
    same_candidate(row,candidate)
    assert not ed.status()['issues'],ed.status()['issues']
    assert row.get('slopeAdapt') is not False,row
    if z is not None:
        attachment=row['attachment']
        assert attachment['kind']=='cliff' and attachment['edge']['axis']=='x',attachment
        assert abs(attachment['heightRatio']-z/6.5)<.055,(attachment,z)
        assert attachment['side']==1,attachment
    return {'asset':asset,'requestedSlope':slope,'observedSlope':expected_angle,'ray':hit,'placed':row}


def visible_actor_pick(frame):
    return frame.evaluate("""()=>{
      const a=HonroApp,s=a.scene,e=a.engine,u=e.active,foot=e.actorWorld(u);
      const p=s.screenXYZ({...foot,z:foot.z+.95}),probe=vegCutawayProbe;
      const c=document.querySelector('#battlecanvas').getBoundingClientRect();
      for(const dy of [0,7,-7,14,-14,21,-21])for(const dx of [0,8,-8,16,-16]){
        const point={x:p.x+dx,y:p.y+dy},client=[c.x+point.x,c.y+point.y];
        if(document.elementFromPoint(...client)!==s.canvas)continue;
        probe.reset();
        const picked=s.pickScreenUnit(point)?.id;
        const proof=probe.state();
        if(picked===u.id&&proof.discarded)return {point,picked,anchor:u.tvCteAnchorId,expected:u.id,...proof};
      }
      return {point:p,picked:s.pickScreenUnit(p)?.id,anchor:u.tvCteAnchorId,expected:u.id,...probe.state()};
    }""")


def shoot_from_path(ed,game,frame,folder):
    game.locator('#combat-skills .skill-button').first.click()
    return mouse_shot(ed,game,frame,folder,aim=[53.2,16.8],tactical=True)


def shot_only(ed,source,folder):
    game,frame=open_battle(ed)
    battle_point(ed,game,frame,[54.45,16.6])
    walked=wait_for_walk(frame,[54.45,16.6])
    fired=shoot_from_path(ed,game,frame,folder)
    close_battle(ed,source)
    return {'walk':walked,'shot':fired}


def forest_battle(ed,source,folder):
    folder.mkdir(parents=True,exist_ok=True)
    game,frame=open_battle(ed)
    canvas=game.locator('#battlecanvas')
    rect=canvas.bounding_box()
    ed.page.mouse.move(rect['x']+rect['width']*.55,rect['y']+rect['height']*.4)
    ed.page.mouse.wheel(0,-110)
    canvas.locator('..').screenshot(path=folder/'forest-f5.jpg',type='jpeg',quality=92)
    native=frame.evaluate('HonroApp.scene.worldStats')
    assert native['propLod']['deformedInstances']>=500,native
    target=battle_point(ed,game,frame,[39.5,31.5])
    walked=wait_for_walk(frame,[39.5,31.5])
    game.locator('#combat-skills .skill-button').first.click()
    bolt=mouse_shot(ed,game,frame,folder,aim=[35.5,30.5],tactical=True)
    assert frame.evaluate('HonroApp.engine.simulationStep')==1/30
    close_battle(ed,source)
    return {'worldStats':native,'moveTarget':target,'walk':walked,'mouseShot':bolt,'simulationStep':1/30}


def cutaway_game(ed,source,folder):
    game,frame=open_battle(ed)
    game.locator('#combat-skills .skill-button').first.click()
    lock=game.locator('#move-lock')
    if not frame.evaluate('HonroApp.scene.aimMode()'):
        lock.click()
    toggle=game.locator('#aim3d-view')
    if frame.evaluate('HonroApp.scene.artilleryView'):
        toggle.click()
    aim=battle_point(ed,game,frame,[54.45,18.5],button='left')
    frame.wait_for_function('Math.abs((HonroApp.engine.active.angle+630)%360-180)<5',timeout=20000)
    toggle.click()
    frame.wait_for_function('HonroApp.scene.artilleryVisible && vegCutawayProbe.state().active',timeout=35000)
    canvas=game.locator('#battlecanvas')
    rear_on=visible_actor_pick(frame)
    assert rear_on['picked']==rear_on['expected'] and rear_on['anchor']=='p-seolo' and rear_on['discarded']>0,rear_on
    canvas.locator('..').screenshot(path=folder/'cam-cutaway-on.jpg',type='jpeg',quality=93)
    frame.evaluate('()=>{vegCutawayProbe.opaque=true;HonroApp.dirty=true;}')
    frame.wait_for_function('!vegCutawayProbe.state().active')
    rear_off=frame.evaluate('p=>({picked:HonroApp.scene.pickScreenUnit(p)?.id??null,camera:HonroApp.scene.artilleryVisible})',
                            rear_on['point'])
    canvas.locator('..').screenshot(path=folder/'cam-cutaway-opaque.jpg',type='jpeg',quality=93)
    assert rear_off=={'picked':None,'camera':True},(rear_on,rear_off)
    frame.evaluate('()=>{vegCutawayProbe.opaque=false;HonroApp.dirty=true;}')
    frame.wait_for_function('vegCutawayProbe.state().active')
    toggle.click()
    if frame.evaluate('HonroApp.scene.aimMode()'):
        lock.click()
    frame.wait_for_function('!HonroApp.scene.artilleryView && !vegCutawayProbe.state().active',timeout=35000)
    move_target=battle_point(ed,game,frame,[54.45,16.6])
    walk=wait_for_walk(frame,[54.45,16.6])
    # Clear path ahead of the wall; run native skill through the real button.
    physics=frame.evaluate("""()=>{
      const e=HonroApp.engine,m=e.combat3d.movement;
      return {simulationStep:e.simulationStep,walkable:[2.5,12.5,22.5,32.5,42.5].map(x=>{
        const p=m.surfaceAt(x,12.5),n=p.normal;
        return {slope:Math.atan2(Math.hypot(n.x,n.y),n.z)*180/Math.PI,walkable:m.canStand(p,.26)};
      })};
    }""")
    assert physics['simulationStep']==1/30 and all(not row['walkable'] for row in physics['walkable'][-2:]),physics
    result={'aim':aim,'rearOn':rear_on,'rearOff':rear_off,'moveTarget':move_target,'walk':walk,'physics':physics}
    (folder/'cam-cutaway-receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    result['shot']=shoot_from_path(ed,game,frame,folder)
    close_battle(ed,source)
    return result


def capture_slopes(ed, saved, folder):
    open_map(ed,saved)
    ed.pitch(37)
    ed.key('Escape')
    ed.page.mouse.move(4,4)
    ed.settle()
    wide=ed.status()['camera']
    ed.world.screenshot(path=folder/'slopes-0-to-90.jpg',type='jpeg',quality=93)
    ed.pitch(27)
    zone=ed.world.bounding_box()
    x,y=zone['x']+zone['width']*.5,zone['y']+zone['height']*.5
    wall_x,wall_y=ed.coords((54.6,13),3.75)
    ed.camera_drag(x-wall_x,y-wall_y,button='right')
    ed.page.mouse.move(x,y)
    for _ in range(3):
        ed.page.mouse.wheel(0,-305)
        ed.settle()
    ed.key('Escape')
    ed.page.mouse.move(4,4)
    ed.settle()
    near=ed.status()['camera']
    ed.world.screenshot(path=folder/'cliff-contact.jpg',type='jpeg',quality=94)
    return {'wide':wide,'near':near}


def slope_case(ed, path, folder):
    open_map(ed,path)
    ed.pitch(37)
    samples=[]
    for x,slope in SLOPES:
        samples.append(sample_click(ed,'pine_a',x,12.5,slope))
        samples.append(sample_click(ed,'rock_small',x+2,12.5,slope))
    samples.append(sample_click(ed,'pine_a',52.5,13,90,z=2.6))
    samples.append(sample_click(ed,'rock_small',56.5,13,90,z=4.7))
    source=ed.snap()
    latest_sample=samples[-1]['placed']
    ed.key('Control+z')
    assert latest_sample['id'] not in {row['id'] for row in ed.snap()['entities']}
    ed.key('Control+y')
    assert ed.snap()==source
    cliff=inspect_row(ed,latest_sample['id'],{'vegHeightRatio':.62,'rotation':45})
    assert cliff['attachment']['heightRatio']==.62 and abs(cliff['rotation']-math.pi/4)<1e-6,cliff
    assert cliff['attachment']['edge']==latest_sample['attachment']['edge'],cliff
    ed.key('Control+z')
    assert ed.snap()==source
    ed.key('Control+y')
    source=ed.snap()
    saved=folder/'slope-yard-painted.hmap.json'
    ed.export_map(saved)
    assert json.loads(saved.read_bytes())==source
    cameras=capture_slopes(ed,saved,folder)
    assert ed.snap()==source
    return {'count':len(samples),'samples':samples,'cliffElevationEdit':cliff,'cameras':cameras}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000')
    parser.add_argument('--fixtures',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--part',choices=['forest','slopes','battle','shot','photos','f5-forest','all'],default='all')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    output=args.out/'step2-run.json'
    prior=json.loads(output.read_bytes()) if output.exists() else {}
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
        page=browser.new_page(viewport={'width':1280,'height':800},device_scale_factor=1,
                              accept_downloads=True,reduced_motion='reduce')
        page.set_default_timeout(40000)
        attach_meter(page,install_cutaway_probe)
        ed=Editor(page,args.base,args.out)
        report={**prior,'chromium':browser.version,'viewport':[1280,800],'flags':flags,'reducedMotion':True}
        def record(name, result):
            report[name]=result
            report['pageErrors']=ed.errors
            output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        if args.part in ['forest','all']:
            for mode in ['off','on']:
                name=f'forest-{mode}'
                print(name,flush=True)
                record(name,forest_case(ed,args.fixtures/f'{name}.hmap.json',args.out/name,mode=='on'))
        if args.part in ['slopes','all']:
            print('slopes',flush=True)
            record('slopes',slope_case(ed,args.fixtures/'slope-yard.hmap.json',args.out))
        if args.part in ['f5-forest','all']:
            print('f5-forest',flush=True)
            record('forestF5',forest_battle(ed,open_map(ed,args.fixtures/'forest-on.hmap.json'),args.out/'forest-f5'))
        if args.part=='photos':
            record('slopeCameras',capture_slopes(ed,args.out/'slope-yard-painted.hmap.json',args.out))
        if args.part=='shot':
            print('shot',flush=True)
            prepared=args.out/'slope-yard-painted.hmap.json'
            record('nativeShot',shot_only(ed,open_map(ed,prepared),args.out))
        if args.part in ['battle','all']:
            print('battle',flush=True)
            case=args.out/'slope-yard-painted.hmap.json'
            if not case.exists():case=args.fixtures/'slope-yard.hmap.json'
            record('battle',cutaway_game(ed,open_map(ed,case),args.out))
        assert not ed.errors,ed.errors
        browser.close()


if __name__=='__main__':
    main()
