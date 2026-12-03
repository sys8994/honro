"""Exercise MAP-DRAFT through real editor input and native F5, using CLI samples."""
import argparse
import json
import math
import os
from pathlib import Path
import runpy
import time

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
TESTS=Path(__file__).resolve().parent
SAMPLES=ROOT/'topview/evidence/map-draft'
PREVIOUS=runpy.run_path(str(TESTS/'perf-veg-browser.py'))
class Editor(PREVIOUS['Editor']):
    def snap(self):
        # CLI JSON omits undefined optional properties from draft metadata.
        return self.page.evaluate('JSON.parse(JSON.stringify(HonroCteEditor.snapshot()))')

open_battle,battle_point,close_battle,mouse_shot=(PREVIOUS[k] for k in ['open_battle','battle_point','close_battle','mouse_shot'])
STUDIES=['rolling-glade','river-crossing','southeast-cascade']


def read(path):
    return json.loads(path.read_bytes())


def open_new_draft(ed):
    ed.menu(0,'[data-action=new]')
    ed.click('label:has([name=startTerrain][value=draft])')
    ed.page.locator('#dialog [name=draftSeed]').wait_for()


def advanced(ed):
    details=ed.page.locator('#dialog [data-draft-advanced]')
    if details.get_attribute('open') is None:
        details.locator('summary').click()
    return details


def import_plan(ed,path):
    advanced(ed)
    with ed.page.expect_file_chooser() as opened:
        ed.page.locator('#dialog [data-draft-action=import]').click()
    opened.value.set_files(path)
    plan=read(path)
    ed.page.wait_for_function('''id=>{
      const field=document.querySelector('#dialog [name=draftPlanJson]');
      return field&&JSON.parse(field.value)?.mapId===id;
    }''',arg=plan['mapId'])


def preview(ed, action='[data-dialog-preview=draft]', expected=True):
    started=time.perf_counter()
    ed.page.locator('#dialog '+action).click()
    ed.page.wait_for_function('''()=>{const output=document.querySelector('#draft-result');
      return output?.textContent.startsWith('적용 가능') || output?.textContent.startsWith('필수 조건 미충족') ||
        output?.classList.contains('warning');}''',timeout=90000)
    data=ed.page.evaluate('JSON.parse(JSON.stringify(HonroCteEditor.state().draftPreview))')
    assert data and (expected is None or data['receipt']['ok']==expected),(
        ed.page.locator('#draft-result').inner_text(),data,ed.notice())
    assert ed.page.locator('#dialog-confirm').is_enabled()==data['receipt']['ok']
    return {**data,'wallPreviewMs':round((time.perf_counter()-started)*1000,2)}


def apply(ed):
    ed.click('#dialog-confirm')
    ed.page.wait_for_function('!document.querySelector("#dialog").open',timeout=90000)
    assert not ed.status()['issues'],ed.status()['issues']
    return ed.snap()


def write_plan(ed, filename):
    advanced(ed)
    with ed.page.expect_download() as saved:
        ed.page.locator('#dialog [data-draft-action=export]').click()
    saved.value.save_as(filename)
    return read(filename)


def blank_smoke(ed,folder):
    source=ed.snap()
    open_new_draft(ed)
    for name,value in [('width',30),('height',24),('draftSeed',61711),('draftDensity',.4)]:
        ed.field(name,value)
    first=preview(ed)
    assert ed.snap()==source
    changed=preview(ed,'[data-draft-action=reroll]')
    assert changed['seed']!=first['seed']
    assert ed.snap()==source
    ed.screenshot(folder/'basic-preview.jpg')
    draft=apply(ed)
    assert draft['grid']['width']==30 and draft['grid']['height']==24
    assert not draft['structures'] and not draft['water']
    assert max(draft['terrain']['heights'])-min(draft['terrain']['heights'])>.1
    ed.key('Control+z')
    assert len(set(ed.snap()['terrain']['heights']))==1
    ed.key('Control+y')
    assert ed.snap()==draft
    return {'firstSeed':first['seed'],'rerolledSeed':changed['seed'],
        'firstPreviewMs':first['wallPreviewMs'],'rerolledPreviewMs':changed['wallPreviewMs'],
        'size':draft['grid'],'doodads':len(draft['entities'])}


def gui_generate(ed,name,fixtures,folder):
    source=ed.snap()
    plan_path=SAMPLES/(name+'.mapplan.json')
    cli=read(fixtures/(name+'.draft.hmap.json'))
    cli_receipt=read(fixtures/(name+'.receipt.json'))
    open_new_draft(ed)
    import_plan(ed,plan_path)
    assert ed.snap()==source
    view=preview(ed)
    assert ed.snap()==source
    assert view['seed']==cli_receipt['seed']
    assert view['receipt']['planHash']==cli_receipt['planHash']
    assert view['receipt']['packetRevision']==cli_receipt['packetRevision']
    for field in ['terrain','anchors','routes','water','scatter']:
        if field in cli_receipt:
            assert view['receipt'][field]==cli_receipt[field],(name,field,view['receipt'][field],cli_receipt[field])
    if name=='rolling-glade':
        exported=write_plan(ed,folder/(name+'-gui.mapplan.json'))
        assert exported['mapId']==cli['mapId'] and exported['seed']==cli_receipt['seed']
        ed.screenshot(folder/'plan-preview.jpg')
    actual=apply(ed)
    assert actual==cli,(name,[key for key in set(actual)|set(cli) if actual.get(key)!=cli.get(key)],ed.notice())
    return {'source':actual,'receipt':cli_receipt,'previewMs':view['wallPreviewMs']}


def photo(ed,path):
    ed.key('Escape')
    ed.page.mouse.move(4,4)
    ed.settle()
    ed.world.screenshot(path=path,type='jpeg',quality=92)
    return ed.status()['camera']


def clear_grid(ed):
    grid=ed.page.locator('#quick-tools [data-action=grid]')
    if grid.get_attribute('aria-pressed')=='true':
        ed.click('#quick-tools [data-action=grid]')


def inspect_sample(ed, name, folder):
    clear_grid(ed)
    ed.click('#quick-tools [data-action=resetCamera]')
    wide=photo(ed,folder/(name+'-wide.jpg'))
    if name=='rolling-glade':
        return {'wide':wide}
    point=(29,28) if name=='river-crossing' else (52.5,33.5)
    ed.pitch(34 if name=='river-crossing' else 32)
    screen=ed.coords(point,0 if name=='river-crossing' else 7)
    region=ed.world.bounding_box()
    fx,fy=region['x']+region['width']*.5,region['y']+region['height']*.48
    ed.camera_drag(fx-screen[0],fy-screen[1],button='right')
    if name=='southeast-cascade':
        ed.camera_drag(-46,0)
    ed.page.mouse.move(fx,fy)
    for _ in range(3):
        ed.page.mouse.wheel(0,-228)
        ed.settle()
    close=photo(ed,folder/(name+'-detail.jpg'))
    return {'wide':wide,'detail':close}


def edit_plant(ed,source):
    plant=next(row for row in source['entities'] if row['kind']=='doodad' and row.get('variation')
        and row['asset'] in ['pine_a','pine_b'] and 9<row['x']<22 and 9<row['y']<23)
    ed.click('[data-layer=doodads]')
    panel=ed.page.locator('#layer-item-panel')
    if panel.get_attribute('open') is None:
        panel.locator('summary').click()
    ed.click(f'#layer-items [data-item="{plant["id"]}"]')
    ed.key('Enter')
    ed.page.locator('#inspector [name=vegStrength]').fill('.67')
    ed.click('#inspector [type=submit]')
    edited=next(row for row in ed.snap()['entities'] if row['id']==plant['id'])
    assert edited['variation']['strength']==.67 and edited['variation']['seed']==plant['variation']['seed']
    ed.click('[data-action=closeInspector]')
    return edited


def local_regen(ed,original,folder):
    plant=edit_plant(ed,original)
    edited=ed.snap()
    ed.click('[data-layer=terrain]')
    ed.pitch(78)
    ed.key('Escape')
    ed.pointer([(7.5,7.5),(23.5,24.5)],steps=6)
    ed.menu(3,'[data-action=mapDraft]')
    ed.page.locator('#dialog [name=draftScope]').select_option('selection')
    ed.page.locator('#dialog [name=draftLayer][value=water]').uncheck()
    details=advanced(ed)
    details.locator('[name=draftRegionPreset]').select_option('ridged')
    details.locator('[name=draftRegionFeather]').fill('5')
    details.locator('[data-draft-action=region]').click()
    field=details.locator('[name=draftPlanJson]')
    plan=json.loads(field.input_value())
    assert len(plan['regions'])==len(original['authoring']['draft']['plan']['regions'])+1
    plan['protectedAreas'].append({'id':'qa-manual-root-protection',
        'shape':{'circle':{'center':[plant['x'],plant['y']],'radius':1.2}},'noTerrain':True,'noScatter':True})
    field.fill(json.dumps(plan,ensure_ascii=False))
    ed.field('draftSeed',plan['seed']+1)
    evidence=preview(ed)
    assert ed.snap()==edited
    ed.screenshot(folder/'local-preview.jpg')
    result=apply(ed)
    assert result['water']==edited['water'] and result['structures']==edited['structures']
    by_id={row['id']:row for row in result['entities']}
    assert by_id[plant['id']]==plant
    for row in edited['entities']:
        if row['x']<7 or row['x']>=24 or row['y']<7 or row['y']>=25:
            assert by_id[row['id']]==row,row
    step=result['grid']['width']+1
    changed=[]
    for i,(a,b) in enumerate(zip(edited['terrain']['heights'],result['terrain']['heights'],strict=True)):
        if a==b:continue
        x,y=i%step,i//step
        changed.append((x,y))
        assert 7<x<24 and 7<y<25,(x,y)
        assert math.hypot(x-plant['x'],y-plant['y'])>1.2,(x,y,plant)
    assert changed
    ed.key('Control+z')
    assert ed.snap()==edited
    ed.key('Control+y')
    assert ed.snap()==result
    path=folder/'rolling-glade-refined.hmap.json'
    ed.export_map(path)
    assert read(path)==result
    ed.import_map(path)
    assert ed.snap()==result
    return {'changedVertices':len(changed),'protectedPlant':plant,'previewMs':evidence['wallPreviewMs'],
        'prepareReceipt':evidence['receipt'],'outsidePreserved':True,'undoRedo':True,'reopened':True}


def foot(frame):
    return frame.evaluate('''()=>{
      const app=HonroApp,e=app.engine,u=e.active,p=e.actorWorld(u),m=e.combat3d.movement;
      const at=m.surfaceAt(p.x,p.y,p.z+.1);
      return {foot:p,nativeId:u.id,side:u.side,round:e.b.round,move:u.moveLeft,depth:m.waterDepth(at),
        surfaceId:at?.surfaceId};
    }''')


def pass_turn(game,frame,progress):
    game.locator('[data-action=defend]').first.click()
    frame.wait_for_function('''state=>{
      const app=HonroApp,e=app.engine,u=e.active;
      return app.canInput()&&u.side===0&&(e.b.round>state.round||u.moveLeft>state.move+.01);
    }''',arg=progress,timeout=100000)


def move_click(ed,game,frame,goal,max_turns=2):
    before=foot(frame)
    passes=0
    while math.dist([before['foot'][k] for k in 'xy'],goal)>.26:
        reachable=frame.evaluate('''([x,y])=>{
          const e=HonroApp.engine,u=e.active,m=e.combat3d.movement,p=e.actorWorld(u);
          const from=m.surfaceAt(p.x,p.y,p.z+.05),to=m.surfaceAt(x,y);
          const radius=u.r/e.combat3d.scale;
          if(!from||!to)return null;
          const step=m.walk(from,to,radius,{budget:Math.max(0,u.moveLeft/e.combat3d.scale-.45)});
          return {complete:step.complete,point:step.point,at:to,issue:step.reason,
            canStand:m.canStand(to,radius)};
        }''',goal)
        assert reachable and reachable['canStand'],(goal,reachable,before)
        if not reachable['complete']:
            assert passes<max_turns,(goal,before,reachable,passes)
            pass_turn(game,frame,before)
            before=foot(frame)
            passes+=1
            continue
        target=goal
        try:
            requested=battle_point(ed,game,frame,target)
        except AssertionError:
            area=game.locator('#battlecanvas').bounding_box()
            ed.page.mouse.move(area['x']+area['width']*.5,area['y']+area['height']*.5)
            ed.page.mouse.wheel(0,260)
            ed.settle()
            requested=battle_point(ed,game,frame,target)
        try:
            frame.wait_for_function('''([x,y])=>{
              const e=HonroApp.engine,p=e.actorWorld(e.active);
              return Math.hypot(p.x-x,p.y-y)<.34&&(!e.active.tvPath?.length||e.active.moveLeft<1);
            }''',arg=target,timeout=95000)
        except Exception as error:
            detail=frame.evaluate('''()=>{
              const a=HonroApp,e=a.engine;
              return {phase:e.b.phase,aim:a.scene.aimMode(),path:e.active.tvPath,
                units:e.b.units.map(u=>({id:u.id,side:u.side,foot:e.actorWorld(u),move:u.moveLeft,hp:u.hp}))};
            }''')
            raise AssertionError((target,before,foot(frame),requested,detail)) from error
        reached=foot(frame)
        assert math.dist([reached['foot'][k] for k in 'xy'],goal)<.34
        return {**reached,'passes':passes}
    return {**before,'passes':passes}


def battle_photo(game,path):
    game.locator('#battlecanvas').locator('..').screenshot(path=path,type='jpeg',quality=91)


def aim_across_bank(ed,game,frame):
    game.locator('#combat-skills .skill-button').first.click()
    if not frame.evaluate('HonroApp.scene.aimMode()'):
        game.locator('#move-lock').click()
    if frame.evaluate('HonroApp.scene.artilleryView'):
        game.locator('#aim3d-view').click()
    frame.wait_for_function('HonroApp.scene.aimMode()&&!HonroApp.scene.artilleryView&&!HonroApp.scene.artilleryTransition')
    area=game.locator('#battlecanvas').bounding_box()
    ed.page.mouse.move(area['x']+area['width']*.5,area['y']+area['height']*.45)
    ed.page.mouse.wheel(0,340)
    ed.settle()
    aim=frame.evaluate('''()=>{
      const app=HonroApp,e=app.engine,u=e.active,s=app.scene,m=e.combat3d.movement;
      const p=e.actorWorld(u), from=e.aimWorld(u),skill=HONRO_CORE.SKILLS.A01;
      const r=document.querySelector('#battlecanvas').getBoundingClientRect();
      for(const heading of [0,-15,15,-30,30,-55,55,-110,110,180]){
        const h=heading*Math.PI/180;
        for(const d of [3,2,4.5,1.5,6]){
          const xy=[p.x+d*Math.cos(h),p.y+d*Math.sin(h)],at=m.surfaceAt(...xy);
          if(!at||m.waterDepth(at)>.5)continue;
          const q=s.screenXYZ(at);
          if(q.x<18||q.y<18||q.x>r.width-18||q.y>r.height-18||
            document.elementFromPoint(r.left+q.x,r.top+q.y)!==s.canvas)continue;
          const to=s.aimTarget(q.x,q.y);
          if(!to||Math.hypot(to.x-from.x,to.y-from.y)<.75)continue;
          const angle=Math.atan2(from.y-to.y,to.x-from.x)*180/Math.PI;
          const elevation=e.aimElevation(u,skill).angle;
          const contacts=[.17,.36,.55,.8,1].map(power=>e.predict(u,skill,angle,power,undefined,true,false,elevation).firstContact?.xyz);
          if(contacts.every(Boolean))return xy;
        }
      }
      return null;
    }''')
    assert aim,('No visible ground-contact direction',foot(frame))
    return aim


def bridge_shot(ed,source,receipt,folder):
    game,frame=open_battle(ed)
    aim=aim_across_bank(ed,game,frame)
    start=foot(frame)
    print('bridge shot',start['foot'],aim,flush=True)
    result={'origin':start,'aim':aim,'step':frame.evaluate('HonroApp.engine.simulationStep'),
        'packetRevision':frame.evaluate('HonroApp.scene.worldStats.elevationRevision')}
    assert result['packetRevision']==receipt['packetRevision']
    result['shot']=mouse_shot(ed,game,frame,folder,aim=aim,tactical=True)
    (folder/'f5-mouse-shot.jpg').replace(folder/'river-crossing-f5-shot.jpg')
    close_battle(ed,source)
    return result


def bridge_battle(ed,source,report,folder):
    game,frame=open_battle(ed)
    canvas=game.locator('#battlecanvas')
    area=canvas.bounding_box()
    ed.page.mouse.move(area['x']+area['width']*.52,area['y']+area['height']*.46)
    ed.page.mouse.wheel(0,340)
    ed.settle()
    bridge=next(s for s in source['structures'] if s['kind']=='bridge')
    a,b=bridge['start'],bridge['end']
    length=math.dist(a,b)
    axis=[(q-p)/length for p,q in zip(a,b)]
    offset=lambda p,d:[v+d*n for v,n in zip(p,axis)]
    mid=offset(a,length*.5)
    steps=[offset(a,-1),offset(a,length*.22),mid,offset(a,length*.78),offset(b,1),
           offset(a,length*.78),mid,offset(a,length*.22),offset(a,-1)]
    walks=[]
    for index,target in enumerate(steps):
        mark=move_click(ed,game,frame,target)
        walks.append(mark)
        print('bridge walk',index,mark['surfaceId'],mark['foot'],flush=True)
        if index==2:
            battle_photo(game,folder/'river-crossing-f5-deck.jpg')
    assert all(walks[i]['surfaceId']==bridge['id'] for i in [1,2,3,5,6,7]),walks
    assert all(walks[i]['surfaceId']==source['terrain']['surfaceId'] for i in [0,4,8]),walks
    result={'walks':walks,'bridge':bridge,'route':report['routes'][0],'step':frame.evaluate('HonroApp.engine.simulationStep')}
    (folder/'river-crossing-f5-walk.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
    close_battle(ed,source)
    result['shot']=bridge_shot(ed,source,report,folder)
    return result


def other_battle(ed,name,source,report,folder):
    game,frame=open_battle(ed)
    start=foot(frame)
    # The full required path was established by the common movement evaluator.
    # Move several metres along the first visible leg in the real game.
    route=report['routes'][0]
    where=[start['foot']['x'],start['foot']['y']]
    direction=next(q for q in route['points'] if math.dist(where,[q['x'],q['y']])>.8)
    full=[direction['x'],direction['y']]
    distance=math.dist(where,full)
    goal=[a+(b-a)*min(1,3/distance) for a,b in zip(where,full)]
    mark=move_click(ed,game,frame,goal)
    battle_photo(game,folder/(name+'-f5.jpg'))
    result={'start':start,'walk':mark,'goal':goal,'step':frame.evaluate('HonroApp.engine.simulationStep')}
    close_battle(ed,source)
    return result


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000')
    parser.add_argument('--fixtures',type=Path,default=SAMPLES)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--viewport',type=int,nargs=2,default=[1280,800],metavar=('WIDTH','HEIGHT'))
    parser.add_argument('--part',choices=['gui','local','battle','shot','all'],default='all')
    parser.add_argument('--samples',choices=STUDIES,nargs='+',default=STUDIES)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    file=args.out/'browser-run.json'
    report=read(file) if file.exists() else {}
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
        width,height=args.viewport
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                              reduced_motion='reduce',accept_downloads=True)
        page.set_default_timeout(45000)
        ed=Editor(page,args.base,args.out)
        report.update(chromium=browser.version,viewport=args.viewport,devicePixelRatio=1,flags=flags,reducedMotion=True)
        def save():
            report['pageErrors']=ed.errors
            file.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        if args.part in ['gui','all'] and 'rolling-glade' in args.samples and 'basic' not in report:
            report['basic']=blank_smoke(ed,args.out)
            save()
        if args.part=='local':
            name='rolling-glade'
            path=args.fixtures/(name+'.draft.hmap.json')
            ed.import_map(path)
            report.setdefault(name,{})['local']=local_regen(ed,read(path),args.out)
            save()
        for name in ([] if args.part=='local' else ['river-crossing'] if args.part=='shot' else args.samples):
            print(name,args.part,flush=True)
            case=report.setdefault(name,{})
            if args.part in ['gui','all']:
                result=gui_generate(ed,name,args.fixtures,args.out)
                actual=result['source']
                case.update(previewMs=result['previewMs'],planHash=result['receipt']['planHash'],
                    packetRevision=result['receipt']['packetRevision'],guiCliParity=True,
                    camera=inspect_sample(ed,name,args.out))
                save()
                if name=='rolling-glade':
                    case['local']=local_regen(ed,actual,args.out)
                    save()
            if args.part in ['battle','shot','all']:
                path=args.fixtures/(name+'.draft.hmap.json')
                actual=read(path)
                if ed.snap()!=actual:
                    ed.import_map(path)
                assert ed.snap()==actual
                receipt=read(args.fixtures/(name+'.receipt.json'))
                if args.part=='shot':
                    case['shot']=bridge_shot(ed,actual,receipt,args.out)
                elif name=='river-crossing':
                    case['battle']=bridge_battle(ed,actual,receipt,args.out)
                else:
                    case['battle']=other_battle(ed,name,actual,receipt,args.out)
                save()
        assert not ed.errors,ed.errors
        browser.close()


if __name__=='__main__':
    main()
