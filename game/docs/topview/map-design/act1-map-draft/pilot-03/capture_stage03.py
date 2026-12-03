"""Isolated Stage 03 MAP-DRAFT pilot: real editor import, local authoring, screenshots."""
import json, math, os, runpy, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path.cwd()
OUT=ROOT/'topview/evidence/act1-03-chat-pilot'
OUT.mkdir(parents=True,exist_ok=True)
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
planpath=OUT/'selected.mapplan.json'
draftpath=OUT/'stage03.draft.hmap.json'
receipt=json.loads((OUT/'stage03.draft.receipt.json').read_text())
report={'source':'real HONRO MAP-DRAFT editor/CLI','base':'bec9a6c855b3862f04a4be6b1fdb290d2fb3b9dd','placementAttempts':[],'captures':{},'campaign':'not implemented or validated'}
def save_report():
    (OUT/'editor-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
def anchor(name):
    a=next(x for x in receipt['anchors'] if x['id']==name)
    return (a['x'],a['y'])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1600,'height':1000},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(45000)
    ed=H['Editor'](page,'http://127.0.0.1:3000',OUT)
    H['open_new_draft'](ed)
    H['import_plan'](ed,planpath)
    view=H['preview'](ed,expected=True)
    ed.screenshot(OUT/'01-plan-preview.jpg')
    source=H['apply'](ed)
    report['guiCliPlanHashMatches']=view['receipt']['planHash']==receipt['planHash']
    report['guiCliPacketRevisionMatches']=view['receipt']['packetRevision']==receipt['packetRevision']
    H['clear_grid'](ed)
    if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true':
        ed.click('[data-eye=locations]')
    ed.click('#quick-tools [data-action=resetCamera]')
    report['captures']['02-draft-overview']=H['photo'](ed,OUT/'02-draft-overview.jpg')
    save_report()
    def place(asset, center, kind='unit'):
        ed.click('[data-layer='+('units' if kind=='unit' else 'doodads')+']')
        # The stock editor palette selects paint mode and defaults to the actor's normal team.
        item=page.locator('[data-asset="'+asset+'"]')
        if item.count()==0:
            page.locator('#asset-search').fill(asset)
            ed.settle()
        if item.count()==0:
            report['placementAttempts'].append({'asset':asset,'requested':center,'placed':False,'reason':'palette asset not found'})
            return
        ed.click('[data-asset="'+asset+'"]')
        for dx,dy in [(0,0),(1.2,0),(-1.2,0),(0,1.2),(0,-1.2),(2,1),(-2,1),(1,-2),(-1,-2),(3,0),(-3,0),(0,3),(0,-3)]:
            x,y=center[0]+dx,center[1]+dy
            before={u['id'] for u in ed.snap()['entities']}
            try:
                ed.pointer([(x,y)])
                ed.settle()
                fresh=[u for u in ed.snap()['entities'] if u['id'] not in before and u['asset']==asset]
                if fresh:
                    report['placementAttempts'].append({'asset':asset,'requested':center,'placed':True,'row':fresh[0]})
                    return
            except Exception as e:
                report['lastPlacementError']=str(e)
        report['placementAttempts'].append({'asset':asset,'requested':center,'placed':False,'reason':ed.notice()})
    # GUI authoring: main landmarks and distinct stage actors. All placed on stock editor's actual support.
    for asset,xy in [('shed',(36,43)),('hut',(66,43)),('cargo_crate',(27,50)),('cargo_sack',(29,51)),('cargo_basket',(25,49)),('seonang-cairn',(33,33)),('jangseung-watch',(73,42))]:
        place(asset,xy,'doodad')
    x,y=anchor('start')
    place('damheo',(x+2,y+1))
    for asset,xy in [('mourner',(24,49)),('human',(27,54)),('human',(30,52)),('mourner',(36,34)),('mourner',(40,37)),('hound',(39,40)),('crow',(51,17)),('crow',(56,15)),('hound',(50,49)),('hound',(53,53)),('ghost',(56,50)),('human',(82,34)),('human',(86,38))]:
        place(asset,xy)
    ed.key('Escape')
    ed.export_map(OUT/'stage03.hmap.json')
    report['finalIssues']=ed.status()['issues']
    report['finalEntityCount']=len(ed.snap()['entities'])
    report['pageErrors']=ed.errors
    save_report()
    # Capture stock editor canvas from several camera poses, not concept renders.
    def shot(name,point=None,pitch=52,zoom=0,rotate=0):
        ed.click('#quick-tools [data-action=resetCamera]')
        ed.pitch(pitch)
        if rotate: ed.camera_drag(rotate,0)
        if point:
            screen=ed.coords(point)
            box=ed.world.bounding_box()
            fx,fy=box['x']+box['width']*.5,box['y']+box['height']*.5
            ed.camera_drag(fx-screen[0],fy-screen[1],button='right')
            page.mouse.move(fx,fy)
            for _ in range(zoom):
                page.mouse.wheel(0,-190)
                ed.settle()
        report['captures'][name]=H['photo'](ed,OUT/(name+'.jpg'))
        save_report()
    shot('03-final-overview',pitch=55)
    shot('04-opposite-oblique',pitch=39,rotate=280)
    shot('05-ferry-and-river',anchor('landing'),pitch=35,zoom=3)
    shot('06-warehouse-and-ledger',anchor('ledger'),pitch=40,zoom=3)
    shot('07-highland-lookout',anchor('upper-lookout'),pitch=35,zoom=3)
    try:
        game,frame=H['open_battle'](ed)
        H['battle_photo'](game,OUT/'08-f5-free-battle.jpg')
        report['f5']='entered editor free battle, not campaign'
    except Exception as e:
        report['f5']='not verified: '+str(e)
    save_report()
    browser.close()
