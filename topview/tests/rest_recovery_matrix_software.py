"""Disclosed recovery/network fixtures through production UI; software QA only.

Preparation does not run a browser. Execution needs a separately allocated GPU
window. Profile preparation/fatal hurt/selected-packet abort are explicit
fixtures, not normal-play wins. No actor/world/clock/quality overrides.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

SOURCE_PATHS = [
    'shared/runtime/main.js', 'shared/runtime/rest-journey.js',
    'shared/runtime/campaign-entry.js', 'shared/runtime/progression.js',
    'shared/runtime/equipment-state.js', 'shared/engine/src/engine.ts',
    'topview/src/install.mjs', 'topview/src/ui-shell.mjs',
    'topview/src/ui2-rest.mjs', 'topview/src/rest-view-owner.mjs', 'topview/src/scene-ready.mjs',
    'topview/src/cte/campaign-pilot.mjs',
    'topview/ui.css',
]


def options():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://localhost:3000/')
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--dpr', type=float, default=1)
    parser.add_argument('--timeout-multiplier', type=float, default=1,
                        help='Observation/UI action waits only; no game-clock or quality changes.')
    parser.add_argument('--cases', default='normal:2,normal:10,debug:10',
                        help='Empty string skips recovery fixtures.')
    parser.add_argument('--offline', default='retry,title',
                        help='Empty string skips network fixtures; each gets a fresh context.')
    parser.add_argument('--fail-fast', action='store_true')
    parser.add_argument('--images', action='store_true', help='Opt in to supplementary screenshots.')
    args = parser.parse_args()
    if not math.isfinite(args.dpr) or not 0 < args.dpr <= 2:
        parser.error('DPR must be finite, greater than0 and at most2')
    if not math.isfinite(args.timeout_multiplier) or not 0 < args.timeout_multiplier <= 10:
        parser.error('timeout multiplier must be finite, greater than0 and at most10')
    args.cases = [tuple(value.split(':')) for value in args.cases.split(',') if value]
    if any(value not in [('normal', '2'), ('normal', '10'), ('debug', '10')] for value in args.cases):
        parser.error('Only normal:2,normal:10,debug:10 belong to this fixture')
    args.offline = [value for value in args.offline.split(',') if value]
    if any(value not in ['retry', 'title'] for value in args.offline):
        parser.error('Offline outcomes are retry,title')
    if len(set(args.cases)) != len(args.cases) or len(set(args.offline)) != len(args.offline):
        parser.error('Duplicate fixtures are not allowed')
    if not args.cases and not args.offline:
        parser.error('At least one actual fixture must be selected')
    return args


PERMANENT = """()=>{const p=HonroApp.profile;return {
  cleared:p.cleared,recruited:p.recruited,heroes:p.heroes,loadouts:p.loadouts,
  owned:p.equipment.ownedItemIds,equipped:p.equipment.equippedByClass};}"""
STATE = """()=>{const a=window.HonroApp,r=a?.ui2Rest,b=a?.engine?.b;return {
  screen:a?.screen,debug:a?.debugMode,profileImportSequence:a?.profileImportSequence,
  stage:b?.honroStage,session:b?.session,phase:b?.phase,done:a?.done,
  modal:a?.modalKind,dialogue:a?.dialogue&&{id:a.dialogue.id,index:a.dialogue.index,title:a.dialogue.title},
  home:a&&window.HonroRestJourney?.restNext(a)?.stageId,
  target:a&&window.HonroRestJourney?.departureNext(a)?.stageId,
  entryPending:a&&window.HonroCampaignEntry?.isPending(a),
  rest:r&&{stage:r.stage,location:r.view.dataset.restLocation,ready:r.view.dataset.ready,
    connected:r.view.isConnected,released:r.renderer?.released,stats:r.renderer?.stats()},
  world:a?.scene?.worldStats,canvas:!!document.querySelector('#battlecanvas')};}"""


class Audit:
    def __init__(self, args):
        self.args = args
        self.report = {
            'scope': 'Actual production UI with explicit prior-clear/level16,real-hurt and selected-packet-abort fixtures; no normal-play-win claim',
            'backend': 'Chromium ANGLE SwiftShader, CSS viewport960x640',
            'dpr': args.dpr, 'observationTimeoutMultiplier': args.timeout_multiplier,
            'hardwareNormalSpeed': 'NOT_ASSESSED', 'realMobileGpu': 'NOT_ASSESSED',
            'continuousFilmAudioArt': 'NOT_ASSESSED',
            'sourceHashes': {path: hashlib.sha256(Path(path).read_bytes()).hexdigest() for path in SOURCE_PATHS},
            'status': 'RUNNING',
            'cases': [], 'offline': [],
        }

    def t(self, milliseconds):
        return round(milliseconds * self.args.timeout_multiplier)

    def write(self):
        (self.args.out / 'report.json').write_text(json.dumps(self.report, ensure_ascii=False, indent=2) + '\n')

    def wait(self, page, expression, arg=None, milliseconds=90000):
        page.wait_for_function(expression, arg=arg, timeout=self.t(milliseconds), polling=200)

    def input_ready(self, page):
        self.wait(page, "!window.HonroApp||performance.now()>=(HonroApp.journeyInputAfter||0)&&!window.HonroTopview?.titleInputLocked?.(HonroApp)", milliseconds=30000)

    def click_node(self, page, node):
        self.input_ready(page)
        if node.count() != 1:
            raise AssertionError(f'Expected one actual input target; got{node.count()}')
        node.click(timeout=self.t(30000))

    def press(self, page, selector):
        self.click_node(page, page.locator(selector))

    def settle(self, page):
        signature = "()=>{const d=HonroApp.dialogue;return d&&JSON.stringify([d.id,d.title,d.index,d.lines?.[d.index]?.[2]?.rowId]);}"
        for _ in range(160):
            before = page.evaluate(signature)
            if before is None:
                page.wait_for_timeout(250)
                if page.evaluate(signature) is not None:
                    continue
                self.wait(page, "!HonroApp.dialogue&&performance.now()>=(HonroApp.journeyInputAfter||0)", milliseconds=30000)
                return
            next_button = page.locator('[data-action=dialogue-next]:visible:enabled')
            if not next_button.count():
                next_button = page.locator('.ui1-cinematic-actions button:visible:enabled').last
            if next_button.count():
                self.click_node(page, next_button)
            # A live line without a reader control ends on its real clock.
            self.wait(page, "before=>{const d=HonroApp.dialogue;return !d||JSON.stringify([d.id,d.title,d.index,d.lines?.[d.index]?.[2]?.rowId])!==before;}", before, 60000)
        raise AssertionError('Dialogue did not settle after160 actual cursor transitions')

    def title_ready(self, page):
        self.wait(page, "window.HonroApp?.screen==='title'&&window.HonroTopview?.world3d&&!!document.querySelector('.title-actions button[data-action]')&&!document.querySelector('.ui2-rest-view')")

    def battle_ready(self, page, stage):
        self.wait(page, "id=>{const a=HonroApp,b=a.engine?.b,s=a.scene,cv=document.querySelector('#battlecanvas');return a.screen==='battle'&&b?.honroStage===id&&s?.world3d&&s.worldStats?.width>0&&cv?.isConnected&&cv.width>0&&!a.sceneEntry&&!HonroCampaignEntry.isPending(a);}", stage, 180000)
        self.settle(page)
        self.wait(page, "id=>HonroApp.screen==='battle'&&HonroApp.engine?.b.honroStage===id&&!['won','lost'].includes(HonroApp.engine.b.phase)&&!HonroApp.done&&!HonroApp.dialogue", stage)

    def home_ready(self, page, home, target):
        self.wait(page, "q=>{const a=HonroApp,r=a.ui2Rest,c=HonroTopview.campaignRests?.[q.home];return a.screen==='rest'&&!a.engine&&r?.stage===q.home&&r.view.isConnected&&r.view.dataset.ready==='true'&&r.view.dataset.restLocation===c?.locationId&&r.renderer&&!r.renderer.released&&r.renderer.stats().frames>0&&!r.controls.targets.inert&&HonroRestJourney.restNext(a)?.stageId===q.home&&HonroRestJourney.departureNext(a)?.stageId===q.target;}", {'home': home, 'target': target}, 180000)
        self.settle(page)
        self.wait(page, "!HonroApp.dialogue&&!HonroApp.modal.classList.contains('open')&&performance.now()>=(HonroApp.journeyInputAfter||0)")

    def fresh_departure(self, page, stage):
        self.press(page, '.ui2-rest-targets [data-action=rest-departure]:visible:enabled')
        assert not page.locator('#modal [data-action=journey-enter]:visible').count()
        self.wait(page, "id=>HonroApp.screen==='battle'&&HonroApp.engine?.b.honroStage===id", stage)
        assert not page.locator('.ui2-rest-view[data-departing], .ui2-rest-skip').count()

    def fingerprint(self, page):
        return page.evaluate("""async()=>({native:await(await fetch('topview/generated/native.json')).json(),modules:[...new Set(performance.getEntriesByType('resource').map(v=>v.name))].filter(v=>v.includes('/topview/generated/'))})""")

    def diagnose(self, page, case, name, error):
        case['failure'] = str(error)
        try:
            case['state'] = page.evaluate(STATE)
            if self.args.images: page.screenshot(path=self.args.out / (name + '-failure.png'), timeout=self.t(30000))
        except Exception as failure:
            case['diagnosticFailure'] = str(failure)

    def recovery(self, browser, mode, stage):
        context = browser.new_context(viewport={'width': 960, 'height': 640}, device_scale_factor=self.args.dpr)
        page = context.new_page()
        page.set_default_timeout(self.t(30000))
        errors, console = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: console.append(message.text) if message.type == 'error' else None)
        name = f'{mode}-{stage}'
        case = {'mode': mode, 'stage': stage, 'fixture': 'explicit prepared profile + real fatal hurt; not normal-play wins', 'visualReview': 'PENDING'}
        self.report['cases'].append(case)
        try:
            page.goto(self.args.base, wait_until='domcontentloaded', timeout=self.t(90000))
            self.title_ready(page)
            if mode == 'debug':
                case['preparation'] = page.evaluate("""()=>{const a=HonroApp;a.setDebugMode(true);a.prepareDebugCamp();a.persist();return {method:'existing setDebugMode/prepareDebugCamp',recruited:a.profile.recruited,debug:a.debugMode};}""")
            else:
                case['preparation'] = page.evaluate("""id=>{const a=HonroApp,p=a.profile;
                  if(a.debugMode)throw Error('Fresh normal fixture does not own an unlocked normal store');
                  for(let i=1;i<id;i++)p.cleared[i]={visits:1,rounds:5};
                  p.recruited=[...new Set(['archer',...HONRO_CONTENT.stages.filter(s=>s.id<id&&s.recruit).map(s=>s.recruit)])];
                  p.party=[...p.recruited];for(const cls of p.recruited){if(!p.heroes[cls])throw Error('Missing canonical hero '+cls);p.heroes[cls].xp=HONRO_CORE.xpAtLevel(16);}
                  p.lastStage=id;a.persist();return {method:'explicit earlier-clear/level16 fixture',cleared:Object.keys(p.cleared),recruited:p.recruited,level:16,debug:a.debugMode};}""", stage)
            self.wait(page, 'typeof HonroRestJourney.showBook===\'function\'')
            page.evaluate('id=>HonroRestJourney.showBook(HonroApp,id)', stage)
            self.press(page, f'[data-action=journey-travel][data-id="{stage}"]:visible:enabled')
            self.home_ready(page, stage, stage)
            if stage == 10:
                assert page.locator('.ui2-rest-targets [data-rest-object=journal] [data-action=journey-book]').count() == 1
                assert page.locator('.ui2-rest-targets [data-rest-object=campfire], .ui2-rest-targets [data-action=training]').count() == 0
                assert page.evaluate("HonroRestJourney.restPeople(HonroApp).map(u=>u.cls)") == ['archer', 'mage', 'knight']
                self.press(page, '.ui2-rest-targets [data-rest-object=journal] [data-action=journey-book]')
                self.press(page, '[data-journey-close]')
            self.fresh_departure(page, stage)
            self.battle_ready(page, stage)
            case['runtime'] = self.fingerprint(page)
            case['before'] = page.evaluate(PERMANENT)
            case['oldSession'] = page.evaluate('HonroApp.engine.b.session')
            assert page.evaluate('HonroApp.debugMode') == (mode == 'debug')
            assert not page.evaluate('HonroApp.engine.b.honroJourneyReplay'), 'Fresh target fixture is unexpectedly a replay'
            case['fatalHits'] = page.evaluate("""()=>{const e=HonroApp.engine,b=e.b,hits=[];
              const heroes=()=>b.units.filter(u=>u.side===0&&!u.summoned&&!u.enthrall);
              for(let pass=0;pass<4&&heroes().some(u=>!u.dead&&u.hp>0);pass++)for(const u of heroes().filter(u=>!u.dead&&u.hp>0)){
                const owner=b.units.find(v=>v.side===1&&!v.dead&&v.hp>0&&!v.enthrall);
                if(!owner)return {hits,remaining:heroes().filter(v=>!v.dead&&v.hp>0).map(v=>v.id),error:'No actual living enemy owner'};
                const before={hp:u.hp,dead:u.dead,lastStandUsed:u.lastStandUsed};e.hurt(u,1e8,owner.id,true);
                hits.push({pass,target:u.id,owner:owner.id,amount:1e8,before,after:{hp:u.hp,dead:u.dead,lastStandUsed:u.lastStandUsed}});
              }
              const remaining=heroes().filter(u=>!u.dead&&u.hp>0).map(u=>u.id),checkEnd=e.checkEnd();
              return {hits,remaining,checkEnd,phase:b.phase};}""")
            assert not case['fatalHits'].get('error'), case['fatalHits']
            assert not case['fatalHits']['remaining'], 'Real hurt did not produce the disclosed defeat fixture'
            for _ in range(8):
                self.wait(page, 'HonroApp.done||!!HonroApp.dialogue', milliseconds=60000)
                if page.evaluate('HonroApp.done'):
                    break
                self.settle(page)
            self.wait(page, "HonroApp.done&&HonroApp.engine?.b.phase==='lost'&&HonroApp.modalKind==='result'&&HonroApp.modal.classList.contains('open')", milliseconds=60000)
            case['defeat'] = page.evaluate(STATE)
            case['savedReturn'] = page.evaluate('''()=>{
              const key=HonroTopview.profileKey+(HonroApp.debugMode?'-debug-v1':'');
              const profile=JSON.parse(localStorage.getItem(key));
              return {rest:profile.honroJourney.restStageId, battle:profile.honroBattle,
                title:HonroRestJourney.titleRestStage({profile,screen:'title',debugMode:HonroApp.debugMode})};
            }''')
            assert case['savedReturn'] == {'rest':stage,'battle':None,'title':stage}, case['savedReturn']
            if self.args.images: page.screenshot(path=self.args.out / (name + '-defeat.png'), timeout=self.t(60000))
            self.press(page, '#modal [data-action=result-continue]:visible:enabled')
            home = stage
            self.home_ready(page, home, stage)
            case['route'] = page.evaluate("({home:HonroRestJourney.restNext(HonroApp).stageId,target:HonroRestJourney.departureNext(HonroApp).stageId,saved:!!HonroApp.profile.honroBattle})")
            assert case['route'] == {'home': home, 'target': stage, 'saved': False}, case['route']
            case['afterHome'] = page.evaluate(PERMANENT)
            assert case['afterHome'] == case['before'], 'Permanent growth/equipment/clear changed on recovery'
            if self.args.images: page.screenshot(path=self.args.out / (name + '-home.png'), timeout=self.t(60000))
            self.fresh_departure(page, stage)
            self.battle_ready(page, stage)
            case['newSession'] = page.evaluate('HonroApp.engine.b.session')
            assert case['newSession'] != case['oldSession'], 'Failed battle session was reused'
            assert not page.locator('.ui2-rest-view[data-departing]').count()
            case['afterRelaunch'] = page.evaluate(PERMANENT)
            assert case['afterRelaunch'] == case['before'], 'Permanent growth/equipment/clear changed on fresh relaunch'
            case['relaunchState'] = page.evaluate(STATE)
            if self.args.images: page.screenshot(path=self.args.out / (name + '-relaunched.png'), timeout=self.t(60000))
            assert not errors, errors
            assert not console, console
            case['passed'] = True
            print('PASS recovery', mode, stage, flush=True)
        except Exception as error:
            self.diagnose(page, case, name, error)
            if self.args.fail_fast:
                raise
        finally:
            case['pageErrors'], case['consoleErrors'] = errors, console
            context.close()
            self.write()

    def offline(self, browser, outcome):
        context = browser.new_context(viewport={'width': 960, 'height': 640}, device_scale_factor=self.args.dpr)
        page = context.new_page()
        page.set_default_timeout(self.t(30000))
        errors, console, failures, blocked = [], [], [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: console.append({'text': message.text, 'location': message.location}) if message.type == 'error' else None)
        page.on('requestfailed', lambda request: failures.append({'url': request.url, 'failure': request.failure}))
        pattern = '**/cte-act1-03-world3d.json.gz'

        def abort_packet(route):
            blocked.append({'url': route.request.url, 'method': route.request.method})
            route.abort('failed')

        case = {'outcome': outcome, 'fixture': 'abort selected actual03 packet only', 'pattern': pattern, 'visualReview': 'PENDING'}
        self.report['offline'].append(case)
        try:
            page.goto(self.args.base, wait_until='domcontentloaded', timeout=self.t(90000))
            self.title_ready(page)
            page.evaluate('HonroApp.setDebugMode(true)')
            page.route(pattern, abort_packet)
            page.evaluate('HonroRestJourney.showBook(HonroApp,3)')
            self.press(page, '[data-action=journey-travel][data-id="3"]:visible:enabled')
            self.wait(page, "()=>{const a=HonroApp,r=a.ui2Rest;return a.screen==='rest'&&r?.stage===3&&r.view.isConnected&&r.view.dataset.ready==='failed';}")
            assert blocked, 'No actual selected packet request was aborted'
            self.settle(page)
            status = page.locator('.scene-loading')
            assert status.get_by_role('button', name='다시 시도', exact=True).count() == 1
            assert status.get_by_role('button', name='타이틀로', exact=True).count() == 1
            case['beforeFallback'] = page.evaluate(PERMANENT)
            case['failureState'] = page.evaluate(STATE)
            case['failedVisibility'] = page.evaluate("""()=>{const a=HonroApp,r=a.ui2Rest,targets=r.controls.targets;
              const describe=(node,kind)=>{const box=node.getBoundingClientRect(),style=getComputedStyle(node);return {kind,text:node.textContent,visibility:style.visibility,display:style.display,disabled:!!node.disabled,inert:!!node.closest('[inert]'),box:{x:box.x,y:box.y,width:box.width,height:box.height},centerHit:document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)?.closest('button')===node};};
              const groups={people:[...r.controls.people.values()],talks:[...r.controls.talks.values()],worldObjects:[...r.controls.objects.values()],legacyObjects:[...a.root.querySelectorAll('.rest-actions button')]};
              return {targets:describe(targets,'targets'),groups:Object.fromEntries(Object.entries(groups).map(([kind,nodes])=>[kind,nodes.map(node=>describe(node,kind))])),status:[...document.querySelectorAll('.scene-loading button')].map(node=>describe(node,'status')),sheets:[...document.styleSheets].map(sheet=>sheet.href).filter(Boolean)};
            }""")
            view = case['failedVisibility']
            visibility_failures = []
            if view['targets']['visibility'] != 'hidden':
                visibility_failures.append('failed targets root is not visibility:hidden')
            for kind, nodes in view['groups'].items():
                for node in nodes:
                    if node['visibility'] != 'hidden':
                        visibility_failures.append(f'{kind}:{node["text"]} remains {node["visibility"]}')
            if not view['groups']['people'] or not view['groups']['talks']:
                visibility_failures.append('no actual actor/talk nodes observed')
            if not view['groups']['worldObjects'] and not view['groups']['legacyObjects']:
                visibility_failures.append('no actual prop UI nodes observed; cannot grant vacuous visibility PASS')
            for button in view['status']:
                if button['visibility'] != 'visible' or button['display'] == 'none' or button['disabled'] or button['inert'] or not button['centerHit'] or button['box']['width'] <= 0 or button['box']['height'] <= 0:
                    visibility_failures.append('retry/title status is not actually visible,enabled and hit-testable')
            case['visibilityFailures'] = visibility_failures
            case['cssResponse'] = page.evaluate("""async()=>{const response=await fetch('topview/ui.css',{cache:'reload'}),bytes=await response.arrayBuffer(),digest=await crypto.subtle.digest('SHA-256',bytes);return {url:response.url,status:response.status,bytes:bytes.byteLength,sha256:[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')};}""")
            assert case['cssResponse']['status'] == 200 and case['cssResponse']['sha256'] == self.report['sourceHashes']['topview/ui.css'], 'Served CSS bytes differ from the frozen workspace CSS'
            if self.args.images: page.screenshot(path=self.args.out / f'offline-{outcome}-status.png', timeout=self.t(60000))
            if outcome == 'retry':
                page.unroute(pattern, abort_packet)
                self.click_node(page, status.get_by_role('button', name='다시 시도', exact=True))
                self.home_ready(page, 3, 3)
                assert status.is_hidden(), 'Old failure status still covers the actual ready destination'
            else:
                self.click_node(page, status.get_by_role('button', name='타이틀로', exact=True))
                self.title_ready(page)
                assert not page.locator('.ui2-rest-view').count(), 'Old failed rest remains attached on title'
            case['afterFallback'] = page.evaluate(PERMANENT)
            assert case['afterFallback'] == case['beforeFallback'], 'Permanent progress changed on network fallback'
            case['afterState'] = page.evaluate(STATE)
            case['runtime'] = self.fingerprint(page)
            assert not errors, errors
            selected = 'cte-act1-03-world3d.json.gz'
            unexpected_requests = [row for row in failures if selected not in row['url']]
            assert not unexpected_requests, unexpected_requests
            unexpected_console = [row for row in console if selected not in row['text'] and selected not in row['location'].get('url', '') and not ('net::ERR_FAILED' in row['text'] and failures and not unexpected_requests)]
            assert not unexpected_console, unexpected_console
            if self.args.images: page.screenshot(path=self.args.out / f'offline-{outcome}-after.png', timeout=self.t(60000))
            assert not visibility_failures, visibility_failures
            case['passed'] = True
            print('PASS packet failure/' + outcome, flush=True)
        except Exception as error:
            self.diagnose(page, case, 'offline-' + outcome, error)
            if self.args.fail_fast:
                raise
        finally:
            case['pageErrors'], case['consoleErrors'] = list(errors), list(console)
            case['blockedRequests'], case['requestFailures'] = list(blocked), list(failures)
            context.close()
            self.write()


def main():
    args = options()
    # A fresh evidence directory preserves the original harness and failed runs.
    args.out.mkdir(parents=True, exist_ok=False)
    audit = Audit(args)
    audit.write()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
                '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle',
                '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
            try:
                for mode, stage in args.cases:
                    audit.recovery(browser, mode, int(stage))
                for outcome in args.offline:
                    audit.offline(browser, outcome)
            finally:
                browser.close()
    except BaseException as error:
        audit.report['executionFailure'] = {'type': type(error).__name__, 'error': str(error)}
        raise
    finally:
        unchanged = all(hashlib.sha256(Path(path).read_bytes()).hexdigest() == digest for path, digest in audit.report['sourceHashes'].items())
        audit.report['sourceUnchanged'] = unchanged
        cases = audit.report['cases'] + audit.report['offline']
        audit.report['status'] = 'FUNCTIONAL_PASS_VISUAL_PENDING' if not audit.report.get('executionFailure') and unchanged and len(cases) == len(args.cases) + len(args.offline) and all(case.get('passed') for case in cases) else 'FAIL'
        audit.write()
    if audit.report['status'] == 'FAIL':
        raise SystemExit(1)


if __name__ == '__main__':
    main()
