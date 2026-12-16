"""Create a linked arrival through the editor and compare its live and CLI verdicts."""
import argparse
import gzip
import json
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright


def verify(page, base, out, reopen=None):
    page.on('dialog', lambda dialog: dialog.accept())
    page.on('pageerror', lambda error: print(error, flush=True))
    page.goto(base+'topview/editor/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor', timeout=120000)

    def button(selector):
        page.locator(selector).first.click(timeout=90000)

    def menu(index, action):
        page.locator('#menus details').nth(index).locator('summary').click(timeout=90000)
        button(f'#menus [data-action={action}]')

    def state():
        return page.evaluate('HonroCteEditor.snapshot()')

    def field(name, value):
        page.locator(f'#dialog [name={name}]').fill(str(value))

    def center(source):
        rect = next(row['rect'] for row in source['locations'] if row['id'] == goal['target'])
        return [rect['x']+rect['width']/2, rect['y']+rect['height']/2]

    if reopen:
        hmap=reopen
        goal=json.loads(hmap.read_text())['campaign']['goal']
    else:
        menu(0, 'openAct1')
        button('#dialog-confirm')
        page.wait_for_function("HonroCteEditor.snapshot().mapId==='act1-01-cte2'&&!document.querySelector('#dialog').open",
                               timeout=120000)
        print('linked map open', flush=True)
        menu(4, 'campaignGoals')
        page.locator('#dialog [name=questId]').wait_for(timeout=90000)
        field('questId', 'upstream-stone')
        field('questName', '윗개울 돌터')
        field('questX', 12)
        field('questY', 47)
        button('#dialog [data-dialog-preview]')
        assert '윗개울 돌터 도착' in page.locator('#quest-author-preview').inner_text()
        button('#dialog-confirm')
        page.locator('#dialog').wait_for(state='hidden', timeout=90000)
        goal = state()['campaign']['goal']
        print('new goal applied', goal, flush=True)
        assert goal['id'] == 'upstream-stone' and goal['type'] == 'arrival'
        menu(4, 'campaignGoals')
        field('questX', 16)
        field('questY', 46)
        button('#dialog-confirm')
        page.locator('#dialog').wait_for(state='hidden', timeout=90000)
        moved = state()
        print('goal moved with the same ID', flush=True)

        assert center(moved) == [16, 46]
        page.keyboard.press('Control+z')
        assert center(state()) == [12, 47]
        page.keyboard.press('Control+y')
        assert center(state()) == [16, 46]
        with page.expect_download(timeout=90000) as download:
            menu(0, 'export')
        hmap = out/'arrival.hmap.json'
        download.value.save_as(hmap)
        print('workcopy exported', hmap, flush=True)
        page.reload(wait_until='domcontentloaded', timeout=120000)
        page.wait_for_function('!!window.HonroCteEditor', timeout=120000)
    page.locator('#map-file').set_input_files(str(hmap))
    print('workcopy loaded into the editor', flush=True)
    page.wait_for_function("document.querySelector('#map-file').files.length===0", timeout=120000)
    print("reopen notice", page.locator("#notice").text_content(), flush=True)
    page.wait_for_function("""([id,target])=> {
      const s=HonroCteEditor.snapshot();
      return s.campaign?.goal?.id===id && s.locations.some(x=>x.id===target&&x.rect.x===15.5);
    }""", arg=[goal["id"], goal["target"]], timeout=120000)
    assert state()['campaign']['goal'] == goal and center(state()) == [16, 46]
    print('saved and reopened', goal, center(state()), flush=True)

    page.locator('#world').focus()
    page.keyboard.press('F5')
    frame = page.frame_locator('#test-game')
    frame.locator('.cte-editor-map-title').wait_for(timeout=120000)
    live = frame.locator('body').evaluate("""() => {
      const a=HonroApp,e=a.engine,b=e.b,T=HonroTopview,O=HonroObjectives;
      const assert=(p,m)=>{if(!p)throw Error(m)};
      const finish=()=>{for(let n=0;a.dialogue&&n<12;n++)HonroStory.finish(a)};
      const hud=()=>{a.updateHUD(true);return a.scene.missionGuide;};
      const at=p=>{const u=e.active;
        assert(e.placeWorldActor(u,{...p,y:p.y+u.h/2},true),'fixture placement failed');
        Object.assign(u,{vx:0,vy:0,airborne:false,jumping:false});
      };
      finish();
      assert(!b.honroCustom&&b.tvCteEditorTest&&hud().id==='witness','F5 is not a real campaign');
      const site=b.honroEvents.find(ev=>ev.id==='witness').when.region;
      at(site);a.missionTick(0);
      if(!a.dialogue)HonroStory.tick(a,performance.now()+100);
      assert(!!a.dialogue,'automatic witness did not start');
      finish();
      const q=hud(),target=q.targets[0],point=T.questArrival(b);
      assert(q.id==='upstream-stone'&&q.title==='윗개울 돌터 도착'&&target.id===point.id,'preview ID mismatch');
      assert(target.x===point.x&&target.y===point.y&&target.z===point.z&&target.surfaceId===point.surfaceId,'HUD/physics divergence');
      assert(q.feedbackRole==='destination'&&q.feedbackSymbol==='◇','arrival has no generated feedback role');
      assert(a.scene.questSeal?.dataset.role===q.feedbackRole,'F5 seal does not consume the generated role');
      const seal=a.scene.questSeal;
      assert(seal.dataset.action==='battle-help'&&seal.getAttribute('aria-label').includes(q.title),'goal detail unavailable');
      assert(seal.offsetWidth===48&&seal.offsetHeight===48,'oversized quest control');
      assert(!a.scene.questCard.querySelector('.quest-detail,.quest-progress'),'persistent quest copy');
      const show=[seal.getAttribute('aria-label'),...q.targets.map(t=>t.questRole)];
      const world=e.combat3d.toWorldXY(point.x,point.y);
      const canonical=b.honroMapAnchors.exit;
      at(canonical);assert(!O.progressState(b,a.stage).objectiveReady,'legacy exit still wins');
      at(b.honroMapAnchors.start);assert(!O.progressState(b,a.stage).objectiveReady,'won outside range');
      at(point);assert(O.progressState(b,a.stage).objectiveReady,'moved location does not win');
      const won=a.checkMission(e,true)&&b.phase==='won';
      assert(won,'campaign win path did not run');
      return {id:q.id,target:target.id,world,z:target.z,surfaceId:target.surfaceId,show,won};
    }""", timeout=120000)
    assert live['world'] == {'x': 16, 'y': 46}, live
    print('live campaign', live, flush=True)
    packet_file = out/'arrival.json.gz'
    cli = ['node', 'topview/tools/cte-map-cli.mjs']
    subprocess.run([*cli, 'build', str(hmap), str(packet_file)], check=True)
    with gzip.open(packet_file, 'rt') as stream:
        campaign = json.load(stream)['campaign']
    step = campaign['questPlan'][-1][0]
    site = campaign['manifest']['anchors'][step['ref']['id']]
    assert step['id'] == live['id'] and step['ref']['id'] == live['target'] and step['feedbackRole']=='destination'
    assert site['xy'] == [live['world']['x'], live['world']['y']]
    at = subprocess.check_output([*cli, 'at', str(hmap), '16', '46'], text=True)
    support = json.loads(at)['surface']
    assert abs(support['z']-live['z']) < .00001 and support['surfaceId'] == live['surfaceId']
    print('CLI packet', step['id'], step['ref']['id'], site, support['z'], flush=True)

    authored = json.loads(hmap.read_text())
    broken = out/'broken.hmap.json'
    for patch in [{'target': 'missing-location'}, {'type': 'unknown'}]:
        authored['campaign']['goal'] = {**goal, **patch}
        broken.write_text(json.dumps(authored))
        bad = subprocess.run([*cli, 'build', str(broken), str(out/'rejected.json.gz')], capture_output=True, text=True)
        assert bad.returncode == 1 and not (out/'rejected.json.gz').exists() and next(iter(patch.values())) in bad.stderr
        print('CLI rejected', bad.stderr.strip(), flush=True)

    page.locator('[data-action=closePlay]').dispatch_event('click')
    page.locator('#map-file').set_input_files(str(broken))
    page.wait_for_function("document.querySelector('#map-file').files.length===0", timeout=120000)
    page.locator('#world').focus()
    page.keyboard.press('F5')
    page.wait_for_function("document.querySelector('#play-status').textContent.includes('unknown')", timeout=120000)
    assert not page.frame_locator('#test-game').locator('.cte-editor-map-title').count()
    print('broken linked F5 rejected', page.locator('#play-status').inner_text(), flush=True)
    page.locator('[data-action=closePlay]').dispatch_event('click')
    menu(4, 'terrainPlay')
    page.wait_for_function("""() => {
      const iframe=document.querySelector('#test-game'), doc=iframe.contentDocument;
      return doc?.querySelector('.cte-editor-map-title')||doc?.querySelector('#app > p.startup-status');
    }""", timeout=120000)
    assert not frame.locator('#app > p.startup-status').count(), page.locator('#play-status').inner_text()
    assert frame.locator('body').evaluate("() => HonroApp.engine.b.honroCustom&&!HonroApp.scene.missionGuide")
    print('explicit terrain test remains available', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:3000/')
    parser.add_argument('--reopen', type=Path, help='Continue from an editor-exported workcopy')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader'
        ])
        verify(browser.new_page(viewport={'width': 960, 'height': 640}, accept_downloads=True),
               args.base, args.out.resolve(), args.reopen)
