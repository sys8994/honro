"""Exercise terrain-driven water through the actual editor and native F5 battle."""
import argparse
from base64 import b64decode
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
import time

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
EXAMPLES = ROOT / 'topview/evidence/cte18'
PREVIOUS = runpy.run_path(str(Path(__file__).with_name('cte17-browser.py')))
Editor = PREVIOUS['Editor']
open_battle = PREVIOUS['open_battle']
battle_point = PREVIOUS['battle_point']
wait_for_walk = PREVIOUS['wait_for_walk']
close_battle = PREVIOUS['close_battle']


class HydrologyEditor(Editor):
    def __init__(self, page, base, directory):
        super().__init__(page, base)
        self.directory = directory
        self.strokes = []

    def load(self, name):
        self.import_map(EXAMPLES / (name + '.hmap.json'))
        self.click('#quick-tools [data-action=resetCamera]')
        if self.page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed') == 'true':
            self.click('#quick-tools [data-action=grid]')
        if self.page.locator('[data-eye=locations]').get_attribute('data-visible') == 'true':
            self.click('[data-eye=locations]')
        self.click('[data-layer=terrain]')
        source = json.loads((EXAMPLES / (name + '.hmap.json')).read_text())
        assert self.snap() == source and not self.status()['issues'], self.status()
        return source

    def brush(self, tool, value, first, last=None):
        # A steep front wall can occlude its own lip in the default game view.
        self.pitch(86)
        self.tool(tool, 'sculpt')
        if self.status()['brush'] != 1:
            self.size(1)
        setting = 'level' if tool == 'plateau' else 'amount'
        toggle = self.page.locator('#palette [data-setting=smoothPlateau], #palette [data-toggle=smoothPlateau]').first
        if tool == 'plateau' and toggle.count() and toggle.is_checked():
            toggle.uncheck()
        self.field(setting, value, '#palette')
        source = self.snap()
        cell_x, cell_y = first
        if last is not None:
            assert last[1] == cell_y, 'These strokes follow a single lip edge'
        cells = [[x, cell_y] for x in range(cell_x, (last or first)[0] + 1)]
        first_point = self.coords(self.cell(*first))
        last_point = self.coords(self.cell(*(last or first)))
        for point, expected in ((first_point, first), (last_point, last or first)):
            hit = self.page.evaluate('([x,y])=>HonroCteEditor.pick(x,y,{surface:"ground"})', point)
            assert hit and (hit['cellX'], hit['cellY']) == expected, (hit, expected, point)
        start = time.perf_counter()
        if last is None:
            self.page.mouse.click(*first_point)
        else:
            self.page.mouse.move(*first_point)
            self.page.mouse.down()
            self.page.mouse.move(*last_point)
            self.page.mouse.up()
        self.settle()
        expected_terrain = self.page.evaluate('''async({source,tool,value,cells})=>{
            const {createTerrainStroke}=await import('./terrain-edit.mjs');
            const stroke=createTerrainStroke(source);
            stroke.apply(cells,{tool,level:value,amount:value,falloff:'hard',plateauTransition:0});
            stroke.finish();
            return source.terrain;
        }''', {'source':source, 'tool':tool, 'value':value, 'cells':cells})
        actual = self.snap()
        if actual['terrain'] != expected_terrain:
            wrong_heights = [(i, z, expected_terrain['heights'][i]) for i,z in enumerate(actual['terrain']['heights'])
                              if z != expected_terrain['heights'][i]]
            wrong_fans = [(i,row,expected_terrain['splitVertices'][i])
                          for i,row in enumerate(actual['terrain']['splitVertices']) if i < len(expected_terrain['splitVertices'])
                          and row != expected_terrain['splitVertices'][i]]
            raise AssertionError((first, last, self.notice(), wrong_heights[:12], wrong_fans[:12]))
        assert actual['terrain'] != source['terrain']
        assert actual['entities'] == source['entities'] and actual['locations'] == source['locations']
        assert actual['structures'] == source['structures'], 'Waterfalls must stay derived'
        self.strokes.append({'tool':tool,'cells':cells,'value':value,'ms':round((time.perf_counter()-start)*1e3,1)})
        return actual

    def analyze(self, name):
        result = self.page.evaluate('''async()=>{
          const {buildCtePacket,resolveCteHydrology}=await import('../src/cte/map.mjs');
          const source=HonroCteEditor.snapshot();
          const catalog=await (await fetch('../editable/terrain/doodads.json')).json();
          const hydro=resolveCteHydrology(source), packet=buildCtePacket(source,catalog,{draft:true});
          return {outlets:hydro.outlets,reaches:hydro.reaches,generated:hydro.generated,
            diagnostic:hydro.diagnostics,packetIssues:packet.diagnostics,
            falls:packet.falls.map(({id,curtain,impacts,auto})=>({id,vertices:curtain?.length/3,impacts,auto})),
            depthLimit:packet.cte.waterDepthLimit,
            water:source.water.map(row=>({id:row.id,level:row.level,seed:row.seed,halves:row.halves?.length})),
            resolved:hydro.water.map(row=>({id:row.id,level:row.level,halves:row.halves?.length})),
            fields:packet.surfaceEffects.waterCurrent?.length,waterFaces:packet.surfaces.water?.length/9};
        }''')
        (self.directory / (name + '.json')).write_text(json.dumps(result, ensure_ascii=False, indent=2))
        assert result['depthLimit'] == .5
        return result

    def pitch(self, degrees):
        self.key('c')
        pitch = self.status()['camera']['pitch']
        self.camera_drag(0, (math.radians(degrees)-pitch)/.006)

    def capture(self, name):
        self.pitch(57)
        self.key('Escape')
        self.page.mouse.move(4, 4)
        self.settle()
        self.world.screenshot(path=self.directory / (name + '.jpg'), type='jpeg', quality=91)

    def camera_drag(self, dx, dy, button='left', ctrl=False):
        b = self.world.bounding_box()
        x, y = b['x'] + b['width'] * .51, b['y'] + b['height'] * .52
        self.page.mouse.move(x, y)
        if ctrl:
            self.page.keyboard.down('Control')
        self.page.mouse.down(button=button)
        self.page.mouse.move(x+dx, y+dy, steps=4)
        self.page.mouse.up(button=button)
        if ctrl:
            self.page.keyboard.up('Control')
        self.settle()


def from_pool(hydrology, pool):
    return [outlet for outlet in hydrology['outlets'] if outlet['from'] == pool]


def widths(outlets):
    return sorted(round(row['width'], 6) for row in outlets)


def assert_clean(result):
    assert not result['packetIssues'], result['packetIssues']


def zoom_location(ed, x, y, z, delta=-330):
    sx, sy = ed.coords((x, y), z)
    ed.page.mouse.move(sx, sy)
    ed.page.mouse.wheel(0, delta)
    ed.settle()


def legacy_migration(ed):
    path = ROOT / 'topview/evidence/cte16/watershed.hmap.json'
    ed.import_map(path)
    source = ed.snap()
    assert 'hydrology' not in source
    assert len([row for row in source['structures'] if row['kind']=='waterfall']) == 2
    ed.click('[data-layer=structures]')
    assert ed.page.locator('[data-structure=waterfall]').is_visible()

    def preview():
        ed.menu(3, '[data-action=hydrologySettings]')
        ed.field('enabled', True)
        ed.click('[data-dialog-preview=hydrology]')
        assert ed.page.locator('#dialog-confirm').is_enabled()
        assert ed.snap() == source

    preview()
    ed.key('Escape')
    assert ed.snap() == source
    preview()
    ed.click('#dialog-confirm')
    migrated = ed.snap()
    assert migrated['hydrology']['mode'] == 'auto'
    assert {k:migrated[k] for k in ('terrain','structures','entities','locations')} == {
        k:source[k] for k in ('terrain','structures','entities','locations')}
    assert [(row['id'],row['level']) for row in migrated['water']] == [
        (row['id'],row['level']) for row in source['water']]
    ed.key('Control+z')
    assert ed.snap() == source
    return {'legacyWaterfallsKept':2, 'previewAndCancelReadOnly':True, 'undo':True}


def camera_pan(ed):
    ed.key('c')
    basis = [(12,8,10.5),(16,14,5.9),(20,22,1.5)]
    screen = lambda: [ed.coords((x,y), z) for x,y,z in basis]
    initial = screen()
    ed.camera_drag(82, -43, 'right')
    panned = screen()
    assert math.dist(initial[1],panned[1]) > 35, (initial,panned)
    ed.click('#quick-tools [data-action=resetCamera]')
    assert all(math.dist(a,b)<.2 for a,b in zip(initial, screen()))
    ed.camera_drag(82, -43, ctrl=True)
    assert all(math.dist(a,b)<.2 for a,b in zip(panned,screen())), (panned,screen())
    ed.click('#quick-tools [data-action=resetCamera]')
    ed.key('Escape')
    return {'before':initial,'panned':panned,'rightDragMatchesCtrlDrag':True}


def terrace(ed):
    start = ed.load('terrace-gates')
    assert ed.page.locator('#quick-tools [data-action=resetCamera]').is_visible()
    camera = camera_pan(ed)
    ed.click('[data-layer=structures]')
    assert not ed.page.locator('[data-structure=waterfall]').count()
    ed.click('[data-layer=terrain]')

    before = ed.analyze('01-closed-gate')
    assert_clean(before)
    assert not before['outlets']
    ed.capture('01-closed-gate')

    narrow_source = ed.brush('lower',3,(11,10))
    narrow = ed.analyze('02-narrow')
    assert_clean(narrow)
    assert widths(from_pool(narrow,'upper-pool')) == [1.666667], narrow['outlets']
    ed.capture('02-narrow')

    ed.key('Control+z')
    assert ed.snap() == start
    ed.key('Control+y')
    assert ed.snap() == narrow_source
    ed.brush('lower',3,(20,10))
    split = ed.analyze('03-split')
    assert_clean(split)
    assert widths(from_pool(split,'upper-pool')) == [1.666667,1.666667], split['outlets']
    ed.capture('03-split')

    ed.brush('plateau',9.5,(12,10),(19,10))
    merged = ed.analyze('04-merged')
    assert_clean(merged)
    assert widths(from_pool(merged,'upper-pool')) == [10.666667], merged['outlets']
    ed.capture('04-merged')

    cascade = ed.brush('lower',2.2,(14,18),(17,18))
    multistage = ed.analyze('05-multistage')
    assert_clean(multistage)
    assert widths(from_pool(multistage,'upper-pool')) == [10.666667]
    assert widths(from_pool(multistage,'middle-pool')) == [4.636364], multistage['outlets']
    assert [(row['id'],row['level']) for row in cascade['water']] == [(row['id'],row['level']) for row in start['water']]
    ed.capture('05-multistage')
    ed.export_map(ed.directory / 'terrace-edited.hmap.json')
    assert json.loads((ed.directory / 'terrace-edited.hmap.json').read_text()) == cascade
    ed.import_map(ed.directory / 'terrace-edited.hmap.json')
    assert ed.snap() == cascade
    assert ed.analyze('05-multistage-reopen') == multistage
    return {'camera':camera,'widths':{'closed':[], 'narrow':widths(from_pool(narrow,'upper-pool')),
        'split':widths(from_pool(split,'upper-pool')), 'merged':widths(from_pool(merged,'upper-pool')),
        'multistage':widths(multistage['outlets'])},'saveReopen':True}


def dry_catch(ed):
    start = ed.load('dry-catch')
    before = ed.analyze('06-dry-catch')
    assert_clean(before)
    assert not before['outlets']
    ed.capture('06-dry-catch')
    opened = ed.brush('lower',2.2,(14,18),(17,18))
    assert len(opened['water']) == len(start['water']) + 1, (opened['water'],ed.notice())
    new_pool = opened['water'][-1]
    assert new_pool['id'] not in [row['id'] for row in start['water']]
    assert 1.15 < new_pool['level'] < 1.65, new_pool
    ed.capture('07-filled-catch')
    result = ed.analyze('07-filled-catch')
    assert_clean(result)
    assert widths(from_pool(result,'middle-pool')) == [4.636364], result['outlets']
    ed.key('Control+z')
    assert ed.snap() == start, 'One Undo must roll back both the brush and created water'
    ed.key('Control+y')
    assert ed.snap() == opened, 'Redo must restore the same downstream row and ID'
    ed.brush('plateau',7.4,(14,18),(17,18))
    resealed = ed.analyze('08-closed-catch')
    assert_clean(resealed)
    assert not from_pool(resealed,'middle-pool')
    assert any(row['id']==new_pool['id'] for row in ed.snap()['water'])
    ed.brush('lower',2.2,(14,18),(17,18))
    assert [row['id'] for row in ed.snap()['water']].count(new_pool['id']) == 1
    assert len(ed.snap()['water']) == len(opened['water'])
    ed.export_map(ed.directory / 'catch-edited.hmap.json')
    ed.tool('flood','water')
    ed.click(f"[data-water-id='{new_pool['id']}']")
    new_level = round(new_pool['level']-.045,3)
    current = ed.snap()
    ed.field('waterLevel',new_level,'#palette')
    ed.click('[data-action=floodPreview]')
    assert ed.snap() == current and ed.page.locator('#flood-hydrology-summary').is_visible()
    ed.click('[data-action=applyFlood]')
    assert next(row for row in ed.snap()['water'] if row['id']==new_pool['id'])['level'] == new_level
    ed.click('[data-action=drainWater]')
    assert not any(row['id']==new_pool['id'] for row in ed.snap()['water'])
    assert not ed.analyze('08-drained-catch')['generated']
    ed.key('Control+z')
    assert any(row['id']==new_pool['id'] for row in ed.snap()['water'])
    ed.click(f"[data-water-id='{new_pool['id']}']")
    ed.click('[data-action=drainWater]')
    ed.click('#water-controls [data-action=hydrologySettings]')
    ed.field('restoreBasins', True)
    ed.click('[data-dialog-preview=hydrology]')
    assert not any(row['id']==new_pool['id'] for row in ed.snap()['water'])
    ed.click('#dialog-confirm')
    assert any(row['id']==new_pool['id'] for row in ed.snap()['water'])
    return {'id':new_pool['id'],'level':new_pool['level'],'seed':new_pool['seed'],
        'samePoolAfterReseal':True,'undoRedo':True,'editedLevel':new_level,'drained':True,'restored':True}


def motion(ed):
    frames = ed.directory / 'motion-frames'
    frames.mkdir(exist_ok=True)
    session = ed.page.context.new_cdp_session(ed.page)
    samples = []

    def capture(frame):
        data, time_seconds = frame['data'], frame['metadata'].get('timestamp')
        if time_seconds is not None and (not samples or time_seconds > samples[-1][0]):
            samples.append((time_seconds,data))
        session.send('Page.screencastFrameAck',{'sessionId':frame['sessionId']})

    session.on('Page.screencastFrame',capture)
    session.send('Page.startScreencast',{'format':'jpeg','quality':84,'maxWidth':1280,'maxHeight':800})
    ed.page.wait_for_timeout(6500)
    session.send('Page.stopScreencast')
    session.detach()
    assert len(samples) >= 5 and len({data for _,data in samples}) >= 5, len(samples)

    timestamps = [stamp for stamp,_ in samples]
    manifest = []
    for i,(_,data) in enumerate(samples):
        filename = frames/f'{i:03}.jpg'
        filename.write_bytes(b64decode(data))
        duration = timestamps[i+1]-timestamps[i] if i+1<len(samples) else .12
        manifest.extend((f"file '{filename.name}'",f'duration {duration:.6f}'))
    manifest.append(f"file '{filename.name}'")
    (frames/'times.txt').write_text('\n'.join(manifest)+'\n')
    box = ed.world.bounding_box()
    crop = ':'.join(str(round(box[key]/2)*2) for key in ('width','height','x','y'))
    subprocess.run(['ffmpeg','-threads','1','-v','error','-y','-f','concat','-safe','0','-i',str(frames/'times.txt'),
        '-vf',f'crop={crop},scale=1040:-2,format=yuv420p','-filter_threads','1','-r','24','-c:v','libx264',
        '-crf','22','-movflags','+faststart',str(ed.directory/'mountain-stream.mp4')],check=True)
    return {'frames':len(samples),'capturedSeconds':round(timestamps[-1]-timestamps[0],2)}


def stream(ed, video, no_playtest):
    ed.load('mountain-stream')
    before = ed.analyze('09-stream-dry')
    assert_clean(before)
    assert not before['outlets']
    ed.capture('09-stream-dry')
    source = ed.brush('plateau',11.25,(18,9),(20,9))
    result = ed.analyze('10-stream-flow')
    assert_clean(result)
    assert from_pool(result,'upper-pool'), result['outlets']
    assert {'creek','rapids','cascade','freefall'} <= {kind for reach in result['reaches'] for kind in reach['types']}, result['reaches']
    assert any(row['auto'] and row['vertices']>0 for row in result['falls']), result['falls']
    ed.capture('10-stream-flow')
    ed.key('c')
    ed.camera_drag(-42,-22)
    zoom_location(ed,15.5,17,8.1)
    ed.capture('11-stream-detail')
    clip = None
    if video:
        ed.page.emulate_media(reduced_motion='no-preference')
        clip = motion(ed)
        ed.page.emulate_media(reduced_motion='reduce')

    exported = ed.directory / 'stream-edited.hmap.json'
    ed.export_map(exported)
    assert json.loads(exported.read_text()) == source
    cli = ('node','topview/tools/cte-map-cli.mjs')
    comparison = json.loads(subprocess.check_output([*cli,'hydrology',str(exported)],cwd=ROOT))
    assert comparison == {k:result[k] for k in ('outlets','reaches','generated')} | {'diagnostics':result['diagnostic']}
    revision = subprocess.check_output([*cli,'validate',str(exported)],cwd=ROOT,text=True).split()[1]
    ed.import_map(exported)
    assert ed.snap() == source
    assert ed.analyze('12-stream-reopen') == result
    battle = None if no_playtest else playtest(ed,source)
    assert battle is None or battle['revision'] == revision
    return {'camera': '게임 기본과 자유 시점', 'waterReaches':len(result['reaches']),
        'flowTypes':result['reaches'][0]['types'], 'fallMeshes':len(result['falls']),
        'cliRevision':revision, 'battle':battle,'clip':clip}


def playtest(ed, source):
    game, frame = open_battle(ed)
    native = frame.evaluate('''()=>{
      const a=HonroApp,e=a.engine,{movement:m,collision}=e.combat3d,actor=e.actorWorld(e.active),r=e.active.r/e.combat3d.scale;
      const near=[], deep=[], steep=[];
      for(let yi=20;yi<112;yi++)for(let xi=42;xi<86;xi++){
        const x=xi/4,y=yi/4,p=m.surfaceAt(x,y);
        if(!p)continue;
        const depth=m.waterDepth(p),stand=m.canStand(p,r),point={x,y,z:p.z,depth,stand,n:p.normal.z};
        const distance=Math.hypot(x-actor.x,y-actor.y);
        if(depth>.06&&stand&&distance>.4&&distance<2&&y>8&&y<13.4)near.push(point);
        if(depth>.51&&!stand&&p.normal.z>.9)deep.push(point);
        if(depth>.05&&!stand&&p.normal.z<Math.cos(35*Math.PI/180))steep.push(point);
      }
      const floor=m.surfaceAt(actor.x,actor.y,actor.z+.05);
      const budget=e.active.moveLeft/e.combat3d.scale, distanceFromGoal=p=>Math.abs(Math.hypot(p.x-actor.x,p.y-actor.y)-.72);
      near.sort((a,b)=>distanceFromGoal(a)-distanceFromGoal(b));
      const shallow=near.find(p=>{
        const route=m.route(floor,m.surfaceAt(p.x,p.y),r);
        return route.points.length&&route.cost<budget-.10;
      });
      return {step:e.simulationStep,revision:e.b.tvTerrainRevision,actor,shallow,deep:deep.at(-1),steep:steep.at(-1)};
    }''')
    assert native['step']==1/30 and all(native.get(key) is not None for key in ['shallow','deep','steep']), native
    target=native['shallow']
    assert .06<target['depth']<=.5 and target['stand']
    info=battle_point(ed,game,frame,(target['x'],target['y']),target['z']+target['depth'])
    assert info['valid'], info
    native['actualWalk']=wait_for_walk(frame,(target['x'],target['y']))
    ed.screenshot(ed.directory/'13-native-shallow.jpg')
    close_battle(ed,source)
    return native


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000/')
    parser.add_argument('--out',default=ROOT/'_local/reports/cte18',type=Path)
    parser.add_argument('--scenario',choices=['terrace','catch','stream','legacy'],action='append')
    parser.add_argument('--no-playtest',action='store_true')
    parser.add_argument('--video',action='store_true')
    args=parser.parse_args()
    args.out=args.out.resolve()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1280,'height':800},accept_downloads=True,reduced_motion='reduce')
        failures=[]
        console_errors=[]
        page.on('console',lambda message: console_errors.append(message.text) if message.type=='error' else None)
        page.on('response',lambda response: failures.append([response.status,response.url]) if response.status>=400 else None)
        ed=HydrologyEditor(page,args.base,args.out)
        summary={}
        try:
            assert ed.snap()['hydrology']['mode']=='auto', 'New maps default to auto'
            tests={'terrace':terrace,'catch':dry_catch,'stream':lambda ed:stream(ed,args.video,args.no_playtest),
                   'legacy':legacy_migration}
            for name,run in tests.items():
                if not args.scenario or name in args.scenario:
                    summary[name]=run(ed)
                    print(name, json.dumps(summary[name],ensure_ascii=False),flush=True)
        except Exception:
            ed.screenshot(args.out/'failed.jpg')
            raise
        finally:
            summary.update(strokes=ed.strokes,pageErrors=ed.errors,consoleErrors=console_errors,httpErrors=failures)
            (args.out/'browser.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
            browser.close()
        assert not ed.errors and not console_errors and not failures, (ed.errors,console_errors,failures)


if __name__=='__main__':
    main()
