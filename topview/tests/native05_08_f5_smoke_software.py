"""Software functional observation only; run only in a root-assigned browser window.

Reuse existing UI helpers. No fabricated profile, victory, actor, tick, grounded
override, route implementation, motion clock or renderer replacement is used.
An isolated debug tab must already exist at --page-url when attaching by CDP.
PNG inspection, actual hardware speed and sound acceptance remain separate.
"""
import argparse
import json
import math
from pathlib import Path
import runpy
import sys
import hashlib
import importlib.metadata
import time

from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'topview/tests'))



TIMEOUT_SCALE = 1.0
CURRENT_PHASE = 'prepared'
ACTIVE_ARGS = None
ACTIVE_REPORT = None
ACTIVE_SURFACE = None
OBSERVATIONS = []
BASE_BUDGETS = {'click':60000,'default':60000,'navigation':90000,'story':30000,
    'entry':240000,'walk':35000,'takeoff':15000,'landing':25000,'reload':180000}


class ObservationUnavailable(RuntimeError):
    pass


def budget(milliseconds):
    return round(milliseconds * TIMEOUT_SCALE)


def configure(args, page=None):
    global TIMEOUT_SCALE,ACTIVE_SURFACE
    assert math.isfinite(args.timeout_scale) and args.timeout_scale > 0, 'timeout-scale must be finite and positive'
    TIMEOUT_SCALE = args.timeout_scale
    if page is not None:
        ACTIVE_SURFACE=page
        owner=page if hasattr(page,'set_default_timeout') else page.page
        owner.set_default_timeout(budget(BASE_BUDGETS['default']))
        owner.set_default_navigation_timeout(budget(BASE_BUDGETS['navigation']))


def phase(name):
    global CURRENT_PHASE
    CURRENT_PHASE = name
    print('software observation:', name, flush=True)
    if ACTIVE_SURFACE is not None:observe_snapshot(ACTIVE_SURFACE,name)


def checkpoint(args, report):
    report['lastObservationPhase']=CURRENT_PHASE
    report['checkpointUnixSeconds']=time.time()
    (args.out/'native-software-smoke.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')


def press(page, selector):
    phase('UI input '+selector)
    page.locator(selector).first.click(timeout=budget(60000))


def settle_story(page):
    # An entry dialogue can be installed after engine creation. Wait for either
    # the real dialogue or real player readiness, then advance only its Next UI.
    token="()=>{const d=HonroApp.dialogue;return d?JSON.stringify([d.id,d.title,d.index,d.after,d.lines?.[0]?.[1],d.lines?.[d.index]?.[2]?.rowId,document.querySelector('.ui1-cinematic .story-copy p')?.textContent]):null;}"
    for _ in range(160):
        before=page.evaluate(token)
        if before is None:
            ready=page.evaluate("()=>{const a=HonroApp;return !a.dialogue&&performance.now()>=(a.journeyInputAfter||0)&&(a.screen!=='battle'||a.canInput()&&a.engine?.b?.hpxClock?.tick>0&&a.scene?.worldStats?.frame>2&&a.scene?.actors3d?.entries.has(a.engine?.active?.id));}")
            if ready:return
            observe_wait(page,"()=>{const a=HonroApp;return !!a.dialogue||!a.dialogue&&performance.now()>=(a.journeyInputAfter||0)&&(a.screen!=='battle'||a.canInput()&&a.engine?.b?.hpxClock?.tick>0&&a.scene?.worldStats?.frame>2&&a.scene?.actors3d?.entries.has(a.engine?.active?.id));}",timeout=budget(30000),polling=250)
            continue
        if ACTIVE_REPORT is not None:
            ACTIVE_REPORT.setdefault('actualDialogueInputs',[]).append({'beforeCursor':before,'phase':CURRENT_PHASE,'unixSeconds':time.time()})
        press(page,'[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:has-text("다음"):visible:enabled')
        observe_wait(page,"before=>{const d=HonroApp.dialogue;return !d||JSON.stringify([d.id,d.title,d.index,d.after,d.lines?.[0]?.[1],d.lines?.[d.index]?.[2]?.rowId,document.querySelector('.ui1-cinematic .story-copy p')?.textContent])!==before;}",arg=before,timeout=budget(30000),polling=250)
    raise ObservationUnavailable('Actual dialogue cursor did not finish inside the bounded Next loop')


def rest_ready(page):
    observe_wait(page,"()=>{const a=globalThis.HonroApp,r=a?.ui2Rest;return a?.screen==='rest'&&r?.view.dataset.ready==='true'&&a.root.contains(r.view)&&r.renderer&&!r.renderer.released&&!r.controls.targets.inert;}",timeout=budget(240000),polling=250)
    settle_story(page)


def enter_root_debug_rest(page, base):
    # Copied current UI navigation, with observation budgets only. No storage or
    # profile values are authored by the harness.
    phase('title -> existing actual debug rest UI')
    page.goto(base,wait_until='domcontentloaded',timeout=budget(90000))
    observe_wait(page,"globalThis.HonroApp?.screen==='title'",timeout=budget(180000),polling=250)
    if not page.evaluate('HonroApp.debugMode'):
        press(page,'.honro-title [data-action=settings]')
        press(page,'[data-action=settings-page][data-id=records]')
        press(page,'[data-action=settings-page][data-id=debug]')
        page.locator('#debug-mode-setting').check(timeout=budget(60000))
        observe_wait(page,"HonroApp.debugMode&&HonroApp.screen==='title'",timeout=budget(30000),polling=250)
    action=page.locator('.title-actions [data-action=rest]:visible:enabled')
    if action.count():action.first.click(timeout=budget(60000))
    else:press(page,'.title-actions [data-action=debug-opening]:visible:enabled')
    observe_wait(page,"document.getElementById('campaign-opening')||HonroApp.screen==='rest'||['journey-confirm','debug-opening'].includes(HonroApp.modalKind)",timeout=budget(180000),polling=250)
    if page.evaluate("HonroApp.modalKind==='journey-confirm'"):
        press(page,'[data-action=confirm-journey-launch]:visible:enabled')
        observe_wait(page,"document.getElementById('campaign-opening')||HonroApp.screen==='rest'",timeout=budget(180000),polling=250)
    elif page.evaluate("HonroApp.modalKind==='debug-opening'"):
        press(page,'[data-action=debug-opening-confirm]:visible:enabled')
        observe_wait(page,"document.getElementById('campaign-opening')||HonroApp.screen==='rest'",timeout=budget(180000),polling=250)
    if page.locator('#campaign-opening').count():
        skip=page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
        skip.wait_for(timeout=budget(60000))
        observe_wait(page,"document.getElementById('campaign-opening').dataset.endingBeat!==undefined",timeout=budget(30000),polling=250)
        box=skip.bounding_box();page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
        page.mouse.down()
        try:observe_wait(page,"HonroApp.screen==='rest'",timeout=budget(180000),polling=250)
        finally:page.mouse.up()
    rest_ready(page)
    return page.evaluate('HonroApp.ui2Rest.stage')


def screenshot(page, args, name):
    if args.screenshots:
        page.screenshot(path=str(args.out/name),timeout=budget(60000))


def software_report(args):
    report={'status':'PREPARED_NOT_RUN','functionalStatus':'NOT_RUN','visualReview':'NOT_ASSESSED_SOFTWARE_SCOPE',
      'normalSpeedAcceptance':'NOT_ASSESSED_SOFTWARE_SCOPE','hardwareAcceptance':'NOT_ASSESSED_SOFTWARE_SCOPE',
      'audioAcceptance':'NOT_ASSESSED_SOFTWARE_SCOPE','mode':args.mode,'stage':args.stage,
      'scope':'Software functional observations: real native UI or actual source import/F5; HPX step/clock, movement cost decrease, Space receipts, campaign reload/Continue or F5 source invariance.',
      'timeoutScale':args.timeout_scale,'observationBudgetMs':{k:round(v*args.timeout_scale) for k,v in BASE_BUDGETS.items()},
      'checks':{k:'NOT_RUN' for k in ['native_entry','native_input_ready','hpx_step','clock_progress','move_cost','space_takeoff','space_landing','reload_continue','editor_source_invariance']},
      'limits':['Longer wall-clock observation does not accelerate or validate the actual presentation.',
        'No game clock, grounded method, actor, route implementation, renderer quality, profile, skill or resource values are replaced.',
        'Software rendering cannot establish normal-speed, hardware GPU, audio or final visual acceptance.',
        'Movement cost observation checks a real decrease coupled to physical travel, not full path-cost parity.',
        'F5 is an unsaved custom playtest; campaign save/Continue is a separate check.',
        'A synchronous software renderer can delay evaluate/screenshot transport too. Checkpoints retain completed observations; a terminated or timed-out observation is incomplete.'], 'pageErrors':[]}
    report['checks']['editor_source_invariance' if args.mode=='campaign' else 'reload_continue']='NOT_APPLICABLE_MODE'
    return report


def hpx_progress(report, motion):
    before,after=motion['before'],motion['landed']
    assert before['step']==after['step']==1/30
    c0,c1=before['clock'],after['clock']
    ticks=c1['tick']-c0['tick'];seconds=c1['time']-c0['time']
    assert ticks>0 and abs(seconds-ticks/30)<1e-6,(c0,c1)
    wall=(after['wallMs']-before['wallMs'])/1000
    report['clockObservation']={'fixedStep':1/30,'ticks':ticks,'simulatedSeconds':seconds,
      'wallSeconds':wall,'simulatedPerWallSecond':seconds/wall if wall>0 else None,
      'acceptance':'FUNCTIONAL_CLOCK_ONLY_NORMAL_SPEED_NOT_ASSESSED'}
    for key in ['clock_progress','move_cost','space_takeoff','space_landing']:report['checks'][key]='OBSERVED_PASS'


def preflight(args):
    configure(args)
    files=[ROOT/'topview/tests/cte17-browser.py',ROOT/'topview/tests/full3d_skill_ui_capture.py',
      ROOT/('topview/editable/cte/act1-'+str(args.stage).zfill(2)+'/final.hmap.json'),
      ROOT/'shared/runtime/main.js',ROOT/'topview/src/world3d-view.mjs',ROOT/'topview/editor/editor.mjs',
      ROOT/'topview/src/hpx-world.mjs',ROOT/'topview/src/hpx-body.mjs',ROOT/'topview/src/hpx-parameters.mjs',
      ROOT/'topview/src/world3d-combat.mjs',
      Path(__file__),Path(__file__).with_name('run_native_smoke_software.py')]
    for file in files:assert file.is_file(),str(file)
    return {'python':sys.version,'playwright':importlib.metadata.version('playwright'),
      'files':{str(f.relative_to(ROOT)):hashlib.sha256(f.read_bytes()).hexdigest() for f in files},
      'browserLaunched':False,'dependencyInstall':'NONE'}



LIVE_STATE = """()=>{
 const a=globalThis.HonroApp,e=a?.engine,b=e?.b,r=a?.ui2Rest,p=a?.profile?.honroBattle,s=a?.scene?.worldStats,u=e?.active;
 const short=v=>v==null?null:JSON.parse(JSON.stringify(v));
 return {url:location.href,wallMs:performance.now(),documentFocused:document.hasFocus(),focusedElement:{tag:document.activeElement?.tagName,id:document.activeElement?.id,action:document.activeElement?.dataset?.action},screen:a?.screen,stage:b?.honroStage,restStage:r?.stage,
  modal:a?.modalKind,journeySelection:a?.journeySelection,pendingJourney:a?.pendingJourneyLaunch&&{action:a.pendingJourneyLaunch.action,id:a.pendingJourneyLaunch.id},
  restReady:r?.view?.dataset?.ready,departing:r?.view?.hasAttribute('data-departing'),lastError:a?.lastError,
  dialogue:a?.dialogue&&{id:a.dialogue.id,index:a.dialogue.index,after:a.dialogue.after},canInput:a?.canInput?.(),phase:b?.phase,side:b?.side,active:b?.active,clock:short(b?.hpxClock),activeHpx:short(u?.hpx),hpxBusy:e?.worldBodies?.busy(),worldPhysics:e?.usesWorldPhysics,worldCombat:e?.usesWorldCombat,simulationStep:e?.simulationStep,mapId:b?.tvCteMapId,combatMapId:e?.combat3d?.cte?.mapId,
  saved:p&&{stage:p.honroStage,mapId:p.tvCteMapId,phase:p.phase,clock:short(p.hpxClock),units:p.units?.length,active:p.active,activeHpx:short(p.units?.find(v=>v.id===p.active)?.hpx)},saveState:{dirty:a?.dirty,locked:a?.profileStore?.locked,state:short(a?.profileStore?.state),message:a?.profileStore?.state?.lastWriteError?a.profileStore.saveFailureMessage?.():null},
  render:s&&{device:s.device,frame:s.frame,triangles:s.triangles,frameWorkMs:s.frameWorkMs},
  actions:[...document.querySelectorAll('button[data-action]')].filter(n=>n.getClientRects().length).slice(0,60).map(n=>({action:n.dataset.action,id:n.dataset.id,disabled:n.disabled,text:n.textContent?.trim().slice(0,50)})),
  text:document.body?.innerText?.slice(0,1500)};
}"""


def attach_report(args,report):
    global ACTIVE_ARGS,ACTIVE_REPORT
    ACTIVE_ARGS=args;ACTIVE_REPORT=report
    report['observations']=OBSERVATIONS
    checkpoint(args,report)


def observe_snapshot(surface,label):
    if ACTIVE_REPORT is None:return
    row={'label':label,'phase':CURRENT_PHASE,'currentPointerSelector':CURRENT_PHASE if CURRENT_PHASE.startswith('UI input ') else None,'unixSeconds':time.time()}
    try:row['actual']=surface.evaluate(LIVE_STATE)
    except Exception as error:row['readError']=repr(error)
    actual=row.get('actual',{})
    if actual.get('screen')=='battle' and actual.get('combatMapId')=='act1-'+str(ACTIVE_ARGS.stage).zfill(2)+'-cte3' and actual.get('worldPhysics') and actual.get('simulationStep')==1/30:
        ACTIVE_REPORT['engineEntryObservation']=actual
        ACTIVE_REPORT['checks']['native_entry']='OBSERVED_PASS'
        ACTIVE_REPORT['checks']['hpx_step']='OBSERVED_PASS'
    OBSERVATIONS.append(row)
    if len(OBSERVATIONS)>256:del OBSERVATIONS[0]
    checkpoint(ACTIVE_ARGS,ACTIVE_REPORT)
    actual=row.get('actual',{})
    print('actual observation:',json.dumps({k:actual.get(k) for k in ['screen','stage','restStage','modal','phase','active']},ensure_ascii=False),flush=True)


def observe_wait(surface,expression,**options):
    total=options.pop('timeout',budget(60000));deadline=time.monotonic()+total/1000
    options.setdefault('polling',250)
    while True:
        left=max(1,round((deadline-time.monotonic())*1000))
        try:return surface.wait_for_function(expression,timeout=min(15000,left),**options)
        except PlaywrightTimeout as error:
            observe_snapshot(surface,'waiting '+str(expression)[:160])
            if time.monotonic()>=deadline:
                raise PlaywrightTimeout('Declared wall-clock observation budget '+str(total)+'ms exhausted; last slice: '+str(error)) from error


CTE = runpy.run_path(str(ROOT / 'topview/tests/cte17-browser.py'))

STATE = """()=>{
 const a=globalThis.HonroApp,e=a?.engine,b=e?.b,u=e?.active,s=a?.scene,w=e?.combat3d;
 if(!b)return {screen:a?.screen??null,debug:a?.debugMode??null,lastError:a?.lastError??null,wallMs:performance.now()};
 const copy=q=>q==null?null:JSON.parse(JSON.stringify(q));
 const actor=v=>v?({id:v.id,cls:v.cls,side:v.side,hp:v.hp,dead:!!v.dead,move:v.moveLeft,
   foot:copy(v.hpx?.position),velocity:copy(v.hpx?.velocity),hpxVersion:v.hpx?.version,
   model:s?.actors3d?.entries.get(v.id)?.kind,motion:copy(v.hpx?.motion),ground:copy(v.hpx?.ground),jumping:!!v.jumping,
   level:v.level,ranks:copy(v.ranks),loadout:copy(v.loadout),physicalProfile:copy(e.worldBodies.profile(v))}):null;
 return {wallMs:performance.now(),worldStats:copy(s?.worldStats),devicePixelRatio:devicePixelRatio,configuredPlaybackSpeed:a.playbackSpeed?.(),screen:a.screen,stage:b.honroStage,mode:b.mode,custom:!!a.customMap,
   training:!!a.training,debug:a.debugMode,mapId:b.tvCteMapId,
   combatMapId:w.cte?.mapId,revision:b.tvElevationRevision,renderRevision:s.worldStats?.elevationRevision,
   worldCombat:e.usesWorldCombat,worldPhysics:e.usesWorldPhysics,step:e.simulationStep,
   frame:s.worldStats?.frame,clock:copy(b.hpxClock),phase:b.phase,round:b.round,shot:b.shot,seed:b.seed,rng:b.rng,session:b.session,
   selected:a.selected,inputMode:a.fieldInputMode(),
   actor:actor(u),units:b.units.map(actor),events:copy(b.honroState?.eventLog??[]),
   objectives:copy(b.honroObjectives??[]),convoy:copy(b.honroMap?.convoy??[]),
   waterDepthLimit:w.movement?.waterDepthLimit,waterfall:!!w.waterfall,
   bodyBusy:e.worldBodies.busy(),lastError:a.lastError??null};
}"""

READY = """()=>{
 const a=globalThis.HonroApp,e=a?.engine,u=e?.active;
 return a?.screen==='battle'&&!a.dialogue&&a.canInput()&&
   a.scene?.worldStats?.frame>2&&a.scene.actors3d?.entries.has(u?.id)&&
   u.hpx?.position&&e.usesWorldPhysics&&e.simulationStep===1/30&&e.b.hpxClock?.tick>0;
}"""


def state(frame):
    return frame.evaluate(STATE)


def enter_stage(page, stage):
    # The root-prepared tab uses the ordinary isolated debug profile.
    assert page.evaluate("HonroApp.debugMode&&['rest','journey'].includes(HonroApp.screen)"), \
        'Prepare an actual debug rest/journey tab through the title UI first'
    settle_story(page)
    if page.evaluate("HonroApp.screen==='rest'"):
        rest_ready(page)
        press(page, '.rest-screen [data-action=journey-book]')
    press(page, '[data-action=journey-select][data-id="'+str(stage)+'"]')
    press(page, '[data-action=journey-travel][data-id="'+str(stage)+'"]')
    # A chapter with a rest arrives there before its native departure button.
    # UI confirmations are intentionally accepted only in this isolated run.
    for _ in range(8):
        observe_wait(page,"""n=>{const a=globalThis.HonroApp;
          return a?.modalKind==='journey-confirm'||
            a?.screen==='battle'&&a.engine?.b?.honroStage===n||
            a?.screen==='rest'&&a.ui2Rest?.stage===n;}""",arg=stage,timeout=budget(240000),polling=250)
        if page.evaluate("HonroApp.screen==='battle'"):
            break
        if page.evaluate("HonroApp.ui2Rest?.view.hasAttribute('data-departing')"):
            observe_wait(page,"HonroApp.screen==='battle'", timeout=budget(240000))
            break
        if page.locator('[data-action=confirm-journey-launch]:visible:enabled').count():
            press(page, '[data-action=confirm-journey-launch]:visible:enabled')
        elif page.locator('[data-action=journey-enter]:visible:enabled').count():
            press(page, '[data-action=journey-enter][data-id="'+str(stage)+'"]:visible:enabled')
        elif page.evaluate("HonroApp.screen==='rest'"):
            rest_ready(page)
            # A real asynchronous departure can finish while rest_ready settles
            # its entry dialogue. Re-read the screen before using rest controls.
            if page.evaluate("n=>HonroApp.screen==='battle'&&HonroApp.engine?.b?.honroStage===n",stage):break
            if page.evaluate("HonroApp.screen==='rest'"):
                press(page, '.rest-screen [data-action=rest-departure]')
        else:
            raise AssertionError('Native departure did not expose the expected UI action')
    observe_wait(page,'n=>HonroApp.engine?.b?.honroStage===n', arg=stage, timeout=budget(240000))
    phase('native engine entered; settle actual entry dialogue')
    settle_story(page)
    observe_wait(page,READY, timeout=budget(240000))


def walk_and_jump(frame, host_page, args, report):
    phase('native walk then Space takeoff/landing')
    before = state(frame)
    actor_id=before['actor']['id']
    motion=report['motion']={'before':before}
    checkpoint(args,report)
    if frame.evaluate("HonroApp.fieldInputMode()!=='move'"):
        frame.locator('#move-lock').click()
    # Read the existing native movement planner and scene projection. Choose
    # one nearby visible legal target, then let the real pointer handler act.
    target = frame.evaluate("""()=>{
      const a=HonroApp,e=a.engine,u=e.active,w=e.combat3d,s=a.scene,from=e.actorWorld(u);
      const rect=s.canvas.getBoundingClientRect();
      const occupied=e.walkOccupancy(u),clearance=e.walkClearance(u);
      for(const distance of [.9,1.25,1.6])for(let i=0;i<16;i++){
        const angle=i*Math.PI/8,q=w.movement.surfaceAt(from.x+distance*Math.cos(angle),from.y+distance*Math.sin(angle),from.z+.5);
        if(!q||Math.abs(q.z-from.z)>.18||w.movement.waterDepth(q)>.1)continue;
        if(!w.movement.canStand(q,u.r/w.scale,occupied,true,undefined,false,clearance))continue;
        const p=s.screenXYZ(q);
        if(p.x<30||p.y<100||p.x>rect.width-30||p.y>rect.height-190||document.elementFromPoint(rect.left+p.x,rect.top+p.y)!==s.canvas)continue;
        const hit=s.moveTarget(p.x,p.y);if(!hit)continue;
        const route=e.planWalk(u,hit);
        if(route?.points?.length&&route.cost<u.moveLeft*.65)
          return {canvasX:p.x,canvasY:p.y,world:q,routeCost:route.cost};
      }
      return null;
    }""")
    if not target:raise ObservationUnavailable('No nearby visible native walk target; preserve state and inspect instead of relocating the actor')
    motion['target']=target
    # The existing CTE helper uses the real canvas bounding box, whose
    # Playwright coordinates are relative to the main page even in an iframe.
    box=frame.locator('#battlecanvas').bounding_box()
    if not box:raise ObservationUnavailable('The actual native input canvas has no bounding box')
    target['x']=box['x']+target['canvasX'];target['y']=box['y']+target['canvasY']
    host_page.mouse.click(target['x'], target['y'], button='right')
    observe_wait(frame,"""p=>{const a=HonroApp,u=a.engine.active,q=u?.hpx?.position;
      return q&&u.id===p.actorId&&Math.hypot(q.x-p.x,q.y-p.y)>.3&&!u.tvPath?.length&&a.canInput();}""",
      arg={**before['actor']['foot'],'actorId':actor_id}, timeout=budget(35000))
    moved = state(frame)
    motion['moved']=moved
    assert moved['actor']['move'] < before['actor']['move'], (before, moved)
    assert moved['actor']['id']==actor_id
    report['checks']['move_cost']='OBSERVED_PASS'
    checkpoint(args,report)
    prior = moved['actor']['motion'] or {}
    previous_takeoff = (prior.get('takeoff') or {}).get('sequence', -1)
    # Space is routed through beginSpaceAction -> jump in native move mode.
    # A canvas without tabindex is not focusable. In F5's iframe use the actual
    # existing hero HUD button to move browser keyboard focus into the game;
    # focus alone does not select, move or replace any game state.
    focus_state="()=>({documentFocused:document.hasFocus(),tag:document.activeElement?.tagName,id:document.activeElement?.id,action:document.activeElement?.dataset?.action})"
    report['keyboardFocusBefore']={'game':frame.evaluate(focus_state),'host':host_page.evaluate(focus_state)}
    if frame is host_page:frame.locator('#battlecanvas').focus()
    else:frame.locator('[data-action=select-hero][data-id="'+actor_id+'"]').focus()
    report['keyboardFocusAfter']={'game':frame.evaluate(focus_state),'host':host_page.evaluate(focus_state)}
    checkpoint(args,report)
    if not report['keyboardFocusAfter']['game']['documentFocused']:
        raise ObservationUnavailable('Actual game document did not receive keyboard focus; do not send a key to the parent editor')
    host_page.keyboard.press('Space')
    observe_wait(frame,"""seq=>{const m=HonroApp.engine.active.hpx.motion;
      return m?.takeoff?.sequence>seq&&m.takeoff.voluntary===true;}""", arg=previous_takeoff, timeout=budget(15000))
    airborne = state(frame)
    motion['airborne']=airborne
    assert airborne['actor']['id']==actor_id
    takeoff = airborne['actor']['motion']['takeoff']
    report['checks']['space_takeoff']='OBSERVED_PASS'
    checkpoint(args,report)
    observe_wait(frame,"""seq=>{const a=HonroApp,u=a.engine.active;
      return !u.jumping&&u.hpx.ground&&u.hpx.motion?.land?.sequence>seq&&a.canInput();}""",
      arg=takeoff['sequence'], timeout=budget(25000))
    landed = state(frame)
    motion['landed']=landed
    assert landed['actor']['id']==actor_id
    assert landed['actor']['move']<moved['actor']['move'],'Space must pay its actual jump cost'
    report['checks']['space_landing']='OBSERVED_PASS'
    checkpoint(args,report)
    return motion


def campaign(page, args, report):
    phase('native chapter entry')
    enter_stage(page, args.stage)
    report['entry'] = state(page)
    expected = 'act1-'+str(args.stage).zfill(2)+'-cte3'
    assert report['entry']['combatMapId'] == expected, report['entry']
    assert not report['entry']['custom'] and not report['entry']['training'], report['entry']
    assert report['entry']['worldCombat'] and report['entry']['worldPhysics'] and report['entry']['step']==1/30
    report['checks']['native_entry']='OBSERVED_PASS';report['checks']['hpx_step']='OBSERVED_PASS';report['checks']['native_input_ready']='OBSERVED_PASS'
    checkpoint(args,report)
    screenshot(page,args,'01-native-entry.png')
    report['motion'] = walk_and_jump(page, page, args, report)
    hpx_progress(report,report['motion'])
    # The reload comparison below is a stationary-position contract. A real
    # slope landing can still carry passive tangential velocity; observe its
    # physical settling before pausing instead of widening the 2cm tolerance.
    phase('observe actual supported settling before stationary save comparison')
    report['saveSettleBefore']=state(page)
    checkpoint(args,report)
    observe_wait(page,"()=>{const e=HonroApp.engine,u=e?.active,h=u?.hpx;return !!h?.ground&&!u.jumping&&!u.tvPath?.length&&h.quiet>=.25&&Math.hypot(h.velocity.x,h.velocity.y,h.velocity.z)<.005;}",timeout=budget(35000))
    report['saveSettled']=state(page)
    checkpoint(args,report)
    press(page, '[data-action=pause]')
    report['paused'] = state(page)
    checkpoint(args,report)
    screenshot(page,args,'02-native-walk-jump-paused.png')
    phase('page reload then actual title Continue')
    # pagehide calls the existing flushBattleSave. No direct persist/engine
    # method is invoked by the test, and the user profile is never rewritten.
    page.reload(wait_until='domcontentloaded')
    observe_wait(page,"globalThis.HonroApp?.screen==='title'", timeout=budget(180000))
    saved = page.evaluate("""()=>{const p=HonroApp.profile,b=p.honroBattle;
      return {stage:b?.honroStage,mapId:b?.tvCteMapId,revision:b?.tvElevationRevision,
        clock:b?.hpxClock,units:b?.units.map(u=>({id:u.id,hp:u.hp,dead:!!u.dead,move:u.moveLeft,foot:u.hpx?.position,motion:u.hpx?.motion}))};}""")
    report['saved'] = saved
    checkpoint(args,report)
    assert saved['stage'] == args.stage and saved['mapId'] == report['entry']['mapId'], saved
    if page.locator('.honro-title [data-action=title-resume-choice]:visible:enabled').count():
        press(page,'.honro-title [data-action=title-resume-choice]:visible:enabled')
    press(page,'[data-action=continue]:visible:enabled')
    observe_wait(page,READY, timeout=budget(240000))
    press(page, '[data-action=pause]')
    report['continued'] = state(page)
    checkpoint(args,report)
    for key in ['stage','mapId','revision','round','phase','shot']:
        assert report['continued'][key] == report['paused'][key], key
    prior = report['paused']['actor']
    after = report['continued']['actor']
    for key in ['id','model','hp','dead','move']:
        assert after[key] == prior[key], (key, prior, after)
    assert math.dist([prior['foot'][k] for k in ['x','y','z']],
                     [after['foot'][k] for k in ['x','y','z']]) < .02, (prior, after)
    stored=next(u for u in saved['units'] if u['id']==prior['id'])
    for key in ['takeoff','land']:
        expected=stored['motion'].get(key)
        assert expected and after['motion'].get(key)==expected,(key,expected,after['motion'])
    report['continueClockObservation']={'paused':report['paused']['clock'],'saved':saved['clock'],'continued':report['continued']['clock']}
    report['checks']['reload_continue']='OBSERVED_PASS'
    checkpoint(args,report)
    screenshot(page,args,'03-native-continue.png')
    page.context.storage_state(path=str(args.out/'actual-debug-storage-state.json'))


def editor(context, args, report):
    phase('source import then actual editor F5')
    page = context.new_page()
    configure(args,page)
    try:
        ed = CTE['Editor'](page,args.base)
        source_file = ROOT / ('topview/editable/cte/act1-'+str(args.stage).zfill(2)+'/final.hmap.json')
        source_hash=hashlib.sha256(source_file.read_bytes()).hexdigest()
        report['sourceSha256Before']=source_hash
        checkpoint(args,report)
        ed.import_map(source_file)
        source = json.loads(source_file.read_text())
        assert ed.snap() == source and not ed.status()['issues'], ed.status()
        # Preserve the helper's actual F5 route while scaling only observation.
        ed.key('F5')
        game=page.frame_locator('#test-game')
        game.locator('#battlecanvas').wait_for(timeout=budget(240000))
        frame=page.locator('#test-game').element_handle().content_frame()
        configure(args,frame)
        observe_wait(frame,READY, timeout=budget(240000))
        report['entry'] = state(frame)
        assert report['entry']['custom'] and report['entry']['combatMapId'] == source['mapId'], report['entry']
        assert report['entry']['worldPhysics'] and report['entry']['step'] == 1/30
        report['checks']['native_entry']='OBSERVED_PASS';report['checks']['hpx_step']='OBSERVED_PASS';report['checks']['native_input_ready']='OBSERVED_PASS'
        checkpoint(args,report)
        report['motion'] = walk_and_jump(frame,page,args,report)
        hpx_progress(report,report['motion'])
        press(frame, '[data-action=pause]')
        if args.screenshots:game.locator('#battlecanvas').screenshot(path=str(args.out/'01-native-f5-walk-jump.png'),timeout=budget(60000))
        CTE['close_battle'](ed,source)
        assert hashlib.sha256(source_file.read_bytes()).hexdigest()==source_hash,'Authored source file changed'
        report['sourceSha256Before']=source_hash;report['sourceSha256After']=source_hash
        report['checks']['editor_source_invariance']='OBSERVED_PASS'
        report['returnSourceEqual'] = True
        report['sessionPayloadRemoved'] = True
        report['pageErrors'] += ed.errors
        report['limits'].append('Editor F5 is an unsaved custom playtest by contract; save/Continue is checked only in the real campaign.')
        checkpoint(args,report)
    except Exception:
        report['pageErrors']+=ed.errors if 'ed' in locals() else []
        if 'frame' in locals():
            try:report['lastNativeFrameState']=state(frame)
            except Exception as error:report['lastNativeFrameStateError']=repr(error)
        checkpoint(args,report)
        raise
    finally:
        page.close()



def run_prepared_page(page,args):
    configure(args,page)
    report=software_report(args);report['preflight']=preflight(args)
    report['status']='SOFTWARE_OBSERVING'
    attach_report(args,report)
    started=time.monotonic()
    listener=lambda error:report['pageErrors'].append(str(error))
    page.on('pageerror',listener)
    try:
        if args.mode=='campaign':campaign(page,args,report)
        else:editor(page.context,args,report)
        assert not report['pageErrors'],report['pageErrors']
        report['status']='SOFTWARE_FUNCTIONAL_PASS_PRESENTATION_UNASSESSED'
        report['functionalStatus']='OBSERVED_PASS'
    except ObservationUnavailable as error:
        report['status']='SOFTWARE_OBSERVATION_UNAVAILABLE';report['functionalStatus']='INCOMPLETE'
        report['error']=repr(error)
    except PlaywrightTimeout as error:
        report['status']='SOFTWARE_OBSERVATION_TIMEOUT'
        report['functionalStatus']='INCOMPLETE_TIMEOUT'
        report['error']=repr(error)
    except Exception as error:
        report['status']='SOFTWARE_FUNCTIONAL_FAIL'
        report['functionalStatus']='OBSERVED_FAIL'
        report['error']=repr(error)
    finally:
        report['lastObservationPhase']=CURRENT_PHASE
        report['wallSeconds']=time.monotonic()-started
        try:report['lastHostState']=state(page)
        except Exception as error:report['lastHostStateError']=repr(error)
        page.remove_listener('pageerror',listener)
        checkpoint(args,report)
    return report


def parser():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cdp',help='Root-assigned existing isolated debug browser endpoint')
    p.add_argument('--page-url',help='Exact existing root-prepared debug tab URL')
    p.add_argument('--base',required=True)
    p.add_argument('--stage',type=int,choices=[5,8],required=True)
    p.add_argument('--mode',choices=['campaign','editor'],required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--timeout-scale',type=float,default=1,help='Wall-clock observation budgets only; never changes simulation or renderer quality')
    p.add_argument('--screenshots',action='store_true',help='Optional diagnostic PNGs; no visual or speed verdict')
    p.add_argument('--check-only',action='store_true',help='Dependency/source/budget preparation; no Playwright driver/browser/GPU launch')
    return p


def main():
    p=parser();args=p.parse_args();configure(args);args.out.mkdir(parents=True,exist_ok=True)
    if args.check_only:
        report=software_report(args);report['preflight']=preflight(args)
        (args.out/'native-software-preparation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps({'status':report['status'],'budgets':report['observationBudgetMs'],'browserLaunched':False}))
        return
    if not args.cdp or not args.page_url:p.error('Execution requires --cdp and --page-url assigned by root')
    if (args.out/'native-software-smoke.json').exists():p.error('Use a fresh output directory; existing observations must not be overwritten')
    report=software_report(args)
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.connect_over_cdp(args.cdp,timeout=budget(30000))
            pages=[t for c in browser.contexts for t in c.pages if t.url==args.page_url]
            assert len(pages)==1,'Choose exactly one existing isolated actual tab'
            report=run_prepared_page(pages[0],args)
    except Exception as error:
        report['status']='SOFTWARE_TRANSPORT_INCOMPLETE';report['functionalStatus']='INCOMPLETE'
        report['error']=repr(error);checkpoint(args,report)
    if report['functionalStatus']!='OBSERVED_PASS':raise SystemExit(1)


if __name__=='__main__':main()
