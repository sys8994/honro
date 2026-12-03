"""Reproduce CTE2 Plan generation, editable HMAP and same-camera water captures."""

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
BASE = runpy.run_path(str(Path(__file__).with_name('map-draft-browser.py')))
Editor, read, open_new_draft, import_plan, preview, apply = (
    BASE[key] for key in ['Editor','read','open_new_draft','import_plan','preview','apply'])
open_battle, close_battle = BASE['open_battle'],BASE['close_battle']
VIEWPORT = {'width':1440, 'height':900}
FLAGS = ['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']


def file(path):
    return ROOT/path


def checksum(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def difference(actual,expected,path='source',metric_roundoff=None):
    if actual==expected:
        return None
    # Browser and CLI may round diagnostic slopes differently. Geometry and authored rows are exact.
    if (metric_roundoff is not None
            and path.startswith(('source.authoring.draft.anchors[','source.authoring.draft.routes['))
            and isinstance(actual,float) and isinstance(expected,float)
            and math.isclose(actual,expected,rel_tol=0,abs_tol=1e-12)):
        metric_roundoff.append(path)
        return None
    if isinstance(actual,dict) and isinstance(expected,dict):
        keys=actual.keys()^expected.keys()
        if keys:
            return f'{path} keys: {sorted(keys)}'
        for key in actual:
            found=difference(actual[key],expected[key],f'{path}.{key}',metric_roundoff)
            if found:
                return found
        return None
    if isinstance(actual,list) and isinstance(expected,list):
        if len(actual)!=len(expected):
            return f'{path} length: {len(actual)} != {len(expected)}'
        for i,(a,b) in enumerate(zip(actual,expected)):
            found=difference(a,b,f'{path}[{i}]',metric_roundoff)
            if found:
                return found
        return None
    return f'{path}: {actual!r} != {expected!r}'


def install_camera_capture(page):
    # Capture identical world camera poses before/after water shaping. All map
    # generation, source edits and round trips still use actual UI events.
    def instrument(module, marker, replace):
        def route(intercepted):
            response = intercepted.fetch()
            body = response.text()
            assert marker in body
            intercepted.fulfill(response=response, body=body.replace(marker,replace,1))
        page.route(f'**/editor/{module}.mjs', route)
    marker='snapshot:()=>structuredClone(map),'
    instrument('editor',marker,marker+' evidenceCamera:pose=>view.restoreCamera(pose),')
    instrument('viewport','return {target:target.toArray(),span,yaw,pitch};',
               'return {target:target.toArray(),span,yaw,pitch,position:camera.position.toArray(),'
               ' orientation:camera.quaternion.toArray(),projection:[...camera.projectionMatrix.elements]};')


def ready(ed, source, *, strict=True):
    if strict:
        assert not ed.status()['issues'],ed.status()['issues']
        expected = sum(row['kind']=='doodad' for row in source['entities'])
        if expected:
            ed.page.wait_for_function('''expected=>HonroCteEditor.state().render.props
                 .reduce((count,row)=>count+row.instances,0)>=expected''', arg=expected, timeout=90000)
    ed.settle()


def open_hmap(ed, path, *, strict=True):
    ed.import_map(path)
    source=read(path)
    assert ed.snap()==source,ed.notice()
    ready(ed,source,strict=strict)
    return source


def view(ed, location=None, *, pitch=44, zoom=0):
    page=ed.page
    ed.click('#quick-tools [data-action=resetCamera]')
    if page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed')=='true':
        ed.click('#quick-tools [data-action=grid]')
    if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true':
        ed.click('[data-eye=locations]')
    if pitch!=44:
        ed.pitch(pitch)
    if location:
        box=ed.world.bounding_box()
        center=(box['x']+box['width']*.5,box['y']+box['height']*.5)
        position=ed.coords(location[:2],location[2] if len(location)>2 else None)
        ed.camera_drag(center[0]-position[0],center[1]-position[1],button='right')
        page.mouse.move(*center)
        for _ in range(zoom):
            page.mouse.wheel(0,-210)
            ed.settle()
    ed.key('Escape')
    page.mouse.move(4,4)
    ed.settle()
    return ed.status()['camera']


def select_note(ed, expected, id_, suffix, output):
    page=ed.page
    note=next(row for row in expected['locations'] if row['id']==id_)
    if page.locator('[data-eye=locations]').get_attribute('data-visible')=='false':
        ed.click('[data-eye=locations]')
    ed.click('[data-layer=locations]')
    ed.key('Escape')
    ed.click(f'[data-item="{id_}"]')
    ed.key('Enter')
    field=page.locator('#inspector [name=note]')
    assert field.input_value()==note['note']
    original_builds=ed.status()['objectEdits']['stats']['fullCompiles']
    edited=note['note'].rstrip()+'\n'+suffix
    field.fill(edited)
    ed.click('#inspector button[type=submit]')
    assert next(row for row in ed.snap()['locations'] if row['id']==id_)['note']==edited
    assert ed.status()['objectEdits']['stats']['fullCompiles']==original_builds
    ed.key('Escape')
    ed.key('Control+z')
    assert ed.snap()==expected
    ed.key('Control+y')
    changed=ed.snap()
    old=next(row for row in changed['locations'] if row['id']==id_)
    assert old['note']==edited
    old['note']=note['note']
    assert changed==expected
    if output:
        page.screenshot(path=output,type='jpeg',quality=90)
    return note,edited


def draft_proof(ed, spec, out):
    id_=spec['id']
    plan,draft=(file(spec[key]) for key in ['plan','draft'])
    plan_sha,draft_sha=checksum(plan),checksum(draft)
    original=ed.snap()
    open_new_draft(ed)
    import_plan(ed,plan)
    generated=preview(ed)
    assert ed.snap()==original
    if spec.get('capturePlan'):
        ed.page.screenshot(path=out/(id_+'-plan-preview.jpg'),type='jpeg',quality=91)
    accepted=apply(ed)
    expected=read(draft)
    metric_roundoff = []
    mismatch = difference(accepted,expected,metric_roundoff=metric_roundoff)
    assert mismatch is None,mismatch
    assert checksum(plan)==plan_sha and checksum(draft)==draft_sha,'Plan or draft changed during the browser session'
    return {'planHash':generated['receipt']['planHash'],'seed':generated['seed'],
            'planFileSHA256':plan_sha,'draftFileSHA256':draft_sha,
            'canonicalDraftEqual':not metric_roundoff,'authoredDraftEqual':True,
            'planPreviewIntact':True,'draftMetricRoundoffPaths':metric_roundoff}


def final_proof(ed, spec, out, tmp):
    id_=spec['id']
    final=file(spec['hmap'])
    final_sha=checksum(final)
    restored=open_hmap(ed,final)
    pose=view(ed)
    ed.world.screenshot(path=out/(id_+'-editor-wide.jpg'),type='jpeg',quality=91)
    near=None
    if 'detail' in spec:
        near=view(ed,spec['detail'],pitch=32,zoom=2)
        ed.world.screenshot(path=out/(id_+'-editor-detail.jpg'),type='jpeg',quality=92)
    note_id=spec['noteId']
    note,edited=select_note(ed,restored,note_id,spec['noteCheck'],out/(id_+'-note-editor.jpg') if spec.get('captureNote') else None)
    saved=tmp/(id_+'-roundtrip.hmap.json')
    edited_source=ed.snap()
    ed.export_map(saved)
    assert read(saved)==edited_source
    reopened=open_hmap(ed,saved)
    assert reopened==edited_source
    open_hmap(ed,final)
    playtest=f5_proof(ed,restored,spec,out)
    if spec.get('legacy'):
        archival=open_hmap(ed,file(spec['legacy']),strict=False)
        legacy=view(ed)
        ed.world.screenshot(path=out/(id_+'-archival-fit.jpg'),type='jpeg',quality=91)
        legacy={'camera':legacy,'bounds':archival['playBounds'],'source':spec['legacy']}
    else:
        legacy=None
    assert checksum(final)==final_sha,'Final HMAP changed during the browser session'
    return {'finalFileSHA256':final_sha,'exportReopenEqual':True,'undoRedoNoteEqual':True,
            'noteId':note_id,'beforeNote':note['note'],'verifiedNote':edited,
            'wideCamera':pose,'detailCamera':near,'archivalIndependentFit':legacy,
            'roundtripCopySHA256':checksum(saved),'customPlaytest':playtest}


def f5_proof(ed, source, spec, out):
    game,frame=open_battle(ed)
    live=frame.evaluate('''()=>{
      const app=HonroApp,engine=app.engine,active=engine.active;
      return {mapId:engine.combat3d?.cte?.mapId,simulationStep:engine.simulationStep,
        entity:active?.tvCteAnchorId,foot:engine.actorWorld(active),custom:!!app.customMap};
    }''')
    assert live['mapId']==source['mapId'] and live['simulationStep']==1/30 and live['custom'],live
    assert live['entity'] in {row['id'] for row in source['entities'] if row.get('team')=='player'},live
    game.locator('#battlecanvas').screenshot(path=out/(spec['id']+'-editor-f5.jpg'),type='jpeg',quality=91)
    close_battle(ed,source)
    return {**live,'returnSourceEqual':True}


def water_comparison(ed, spec, before, after_path, out):
    path=after_path or file(spec['hmap'])
    after=open_hmap(ed,path)
    for layer in ['doodads','units','locations']:
        toggle=f'[data-eye={layer}]'
        if ed.page.locator(toggle).get_attribute('data-visible')=='true':
            ed.click(toggle)
    pose=view(ed,spec.get('waterDetail',spec['detail']),pitch=32,zoom=2)
    ed.world.screenshot(path=out/'02-water-after.jpg',type='jpeg',quality=92)
    original=open_hmap(ed,before,strict=False)
    assert original['grid']==after['grid']
    ed.page.evaluate('pose=>HonroCteEditor.evidenceCamera(pose)',pose)
    ed.settle()
    assert ed.status()['camera']==pose
    ed.world.screenshot(path=out/'02-water-before.jpg',type='jpeg',quality=92)
    return {'sameWorldCamera':pose,'beforeSHA256':checksum(before),'afterSHA256':checksum(path),
            'grid':after['grid'],'beforeMapId':original['mapId'],'afterMapId':after['mapId'],
            'beforeGenerator':original['authoring']['draft']['plan']['generatorVersion'],
            'afterGenerator':after['authoring']['draft']['plan']['generatorVersion'],
            'hiddenLayers':['doodads','units','locations']}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3802')
    parser.add_argument('--spec',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--only',choices=['01','02'])
    parser.add_argument('--water-before',type=Path)
    parser.add_argument('--water-after',type=Path,help='Optional same-grid comparison HMAP with isolated hydrology.')
    parser.add_argument('--water-only',action='store_true',help='Refresh just the exact-camera 02 water pair.')
    parser.add_argument('--draft-only',action='store_true',help='Verify Plan generation before a separate final map is ready.')
    parser.add_argument('--f5-only',action='store_true',help='Load and return from the final HMAP’s custom playtest only.')
    options=parser.parse_args()
    if options.water_only and not options.water_before:
        parser.error('--water-only requires --water-before')
    options.out.mkdir(parents=True,exist_ok=True)
    summary=options.out/'editor-roundtrip.json'
    report=read(summary) if summary.exists() else {}
    with TemporaryDirectory(prefix='honro-cte2-editor-') as scratch,sync_playwright() as tools:
        browser=tools.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=FLAGS)
        page=browser.new_page(viewport=VIEWPORT,device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
        page.set_default_timeout(55000)
        install_camera_capture(page)
        ed=Editor(page,options.base,options.out)
        report.update({'chromium':browser.version,'viewportCssPx':VIEWPORT,'dpr':1,'flags':FLAGS,'reducedMotion':True})
        for spec in read(options.spec):
            if options.water_only and spec['id']!='02':
                continue
            if options.only and spec['id']!=options.only:
                continue
            if options.f5_only:
                final=open_hmap(ed,file(spec['hmap']))
                report.setdefault(spec['id'],{})['customPlaytest']=f5_proof(ed,final,spec,options.out)
                assert not ed.errors,ed.errors
                summary.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
                continue
            if not options.water_only:
                id_=spec['id']
                previous=report.get(id_,{})
                if not((previous.get('canonicalDraftEqual') or previous.get('authoredDraftEqual')) and
                       previous.get('planFileSHA256')==checksum(file(spec['plan'])) and
                       previous.get('draftFileSHA256')==checksum(file(spec['draft']))):
                    print(id_+' · Plan generation',flush=True)
                    report[id_]=draft_proof(ed,spec,options.out)
                    assert not ed.errors,ed.errors
                    summary.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
                if not options.draft_only:
                    print(id_+' · editable final HMAP',flush=True)
                    report[id_].update(final_proof(ed,spec,options.out,Path(scratch)))
            if spec['id']=='02' and options.water_before:
                print('02 · aligned water views',flush=True)
                report['waterBeforeAfter']=water_comparison(ed,spec,options.water_before,options.water_after,options.out)
            assert not ed.errors,ed.errors
            summary.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        browser.close()


if __name__=='__main__':
    main()
