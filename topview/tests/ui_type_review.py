"""Capture role sizes and real game screens for the UI-TYPE comparison."""
import argparse
import json
import os
from pathlib import Path

from ui3b_review import (
    check_actions, check_crew, coordinates, debug_rest, open_camp, skill, stable, tab,
)
from playwright.sync_api import TimeoutError as PlaywrightTimeout

from ui3a_review import enter_rest, press, preview, record_health, settle_rest, sync_playwright, watch

PC = [(1920, 1080), (1440, 900), (1140, 720)]
TOUCH = [(390, 844), (390, 700), (333, 592), (844, 390), (667, 333)]
ROLES = {
    'titleAction': '.honro-title .title-actions button.primary', 'titleNote': '.title-tagline',
    'narrative': '.he-root .he-line,.narration-card p,.act-ending-copy',
    'dialogue': '#story-line,.ui1-cinematic p', 'speaker': '#story-speaker,.ui1-cinematic h2',
    'turn': '#turn-banner strong', 'turnRound': '#turn-banner small',
    'identity': '.maintenance-identity h2', 'level': '.maintenance-identity span',
    'budget': '.maintenance-budget strong', 'tab': '.maintenance-tabs [aria-selected=true]',
    'rank': '.ui3b-medallions .maintenance-tile small', 'skillName': '.ui3b-medallions .maintenance-tile strong',
    'skillTitle': '.ui3b-detail-head h2', 'summary': '.ui3b-skill-summary', 'skillValue': '.ui3b-skill-values dd',
    'bagTitle': '.ui3b-inventory h2', 'itemTitle': '.ui3b-item-detail h2',
    'itemDescription': '.ui3b-item-copy p:last-child', 'itemAction': '.ui3b-item-actions button',
    'xpTitle': '.ui3b-xp h2', 'xp': '.ui3b-xp span', 'trait': '.ui3b-traits dt', 'traitValue': '.ui3b-traits dd',
    'gainsTitle': '.ui3b-training-gains h2', 'gainsCopy': '.ui3b-training-gains :is(p,dd)',
    'debugSelect': '.debug-level-control select', 'debugCopy': '.debug-level-control p',
    'journeyTitle': '.journey-heading h1', 'journeyPlace': '.journey-detail h2', 'journeyCopy': '.journey-detail p',
    'menuTitle': '.menu-header h2', 'menuAction': '.menu-row', 'menuDetail': '.menu-row small',
    'practiceTitle': '.training-heading h2,.maintenance-training-dialog h2', 'practiceText': '.training-card-desc',
    'reportTitle': '.report-header h2,.result-title,.equipment-reward-head h2'
}


def read(page):
    return page.evaluate("""roles=>{
      const result={environment:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio,
        scale:visualViewport.scale,ua:navigator.userAgent,serif:document.fonts.check('500 18px "Honro Serif"','혼로'),
        viewport:document.querySelector('meta[name=viewport]').content}};
      for(const [role,selector] of Object.entries(roles)){
        const el=[...document.querySelectorAll(selector)].find(el=>el.getBoundingClientRect().height>0 && !el.closest('[hidden]'));
        if(!el) continue;
        const cs=getComputedStyle(el),r=el.getBoundingClientRect(),range=document.createRange();
        range.selectNodeContents(el);
        result[role]={size:cs.fontSize,line:cs.lineHeight,weight:cs.fontWeight,family:cs.fontFamily,
          color:cs.color,rect:[r.x,r.y,r.width,r.height].map(x=>+x.toFixed(2)),
          scroll:[el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight],
          lines:[...range.getClientRects()].filter(b=>b.width&&b.height).length,text:el.textContent.trim()};
      }
      return result;
    }""", ROLES)


def capture(page, out, name, rows, save=True):
    page.evaluate('document.fonts.ready.then(()=>true)')
    rows[name] = read(page)
    if save:
        page.screenshot(path=out / f'{name}.png', timeout=60000)
    print(name, flush=True)


def context(browser, width, height, mobile=False):
    return browser.new_page(viewport={'width':width,'height':height},
                            has_touch=mobile,is_mobile=mobile,device_scale_factor=1,
                            reduced_motion='reduce')


def camp(browser, url, out, touch, strict):
    sizes = TOUCH if touch else PC
    page = context(browser, *sizes[0], touch)
    events = watch(page)
    enter_rest(page, url, touch)
    debug_rest(page, touch)
    open_camp(page, touch)
    result = {}
    for w, h in sizes:
        page.set_viewport_size({'width':w, 'height':h})
        prefix = f'{w}x{h}'
        tab(page, 'training', touch)
        page.wait_for_timeout(180)
        capture(page, out, f'{prefix}-training', result)
        if strict:
            check_crew(page)
            check_actions(page)
            assert page.locator('.ui3b-training-gains dd').count() == page.evaluate('HONRO_CORE.STAT_KEYS.length')
            debug = page.locator('.debug-level-control')
            assert debug.locator('p').evaluate('e=>e.scrollHeight<=e.clientHeight')
            assert debug.locator('select').evaluate('e=>e.getBoundingClientRect().height>=44')
            if (w,h) == (390,700):
                debug.locator('p').scroll_into_view_if_needed()
                capture(page,out,f'{prefix}-training-debug',result)
            before = coordinates(page)
            press(page, '[data-action=invest-stat]', touch)
            stable(before, coordinates(page), prefix+' invest')
            press(page, '[data-action=refund-stat]', touch)
            stable(before, coordinates(page), prefix+' refund')
        tab(page, 'skills', touch)
        skill(page, 'A14', touch)
        live = preview(page, 'A14', 'p.fired')
        capture(page, out, f'{prefix}-skills', result)
        result[f'{prefix}-skills']['preview'] = live['stats']
        if strict:
            check_actions(page)
            summary = result[f'{prefix}-skills']['summary']
            assert summary['scroll'][2] == summary['scroll'][3], (prefix, summary)
            before = coordinates(page)
            press(page, '[data-action=maintenance-rank][data-id="1"]', touch)
            stable(before, coordinates(page), prefix+' rank')
            press(page, '[data-action=maintenance-rank][data-id="-1"]', touch)
        tab(page, 'equipment', touch)
        capture(page, out, f'{prefix}-bag', result)
        press(page, '[data-action=maintenance-equipment-focus]', touch)
        capture(page, out, f'{prefix}-equipment', result)
    record_health(page, events)
    page.close()
    return {'screens':result, 'health':events}


def story(browser, url, out, strict):
    page = context(browser,1440,900)
    rows = {}
    events = watch(page)
    page.goto(url, wait_until='domcontentloaded')
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=90000)
    capture(page, out, '1440x900-title', rows)
    press(page, '.title-actions [data-action=rest]')
    page.wait_for_selector('#campaign-opening :is(.he-line,.he-dialog)', timeout=30000)
    for w,h in [(1440,900),(390,700),(667,333)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(750)
        capture(page,out,f'{w}x{h}-opening',rows)
    page.set_viewport_size({'width':1440,'height':900})
    enter_rest(page,url)
    capture(page,out,'1440x900-rest',rows)
    press(page, '.rest-screen-controls [data-action=settings]')
    for w,h in [(1440,900),(390,700),(667,333)]:
        page.set_viewport_size({'width':w,'height':h})
        capture(page,out,f'{w}x{h}-settings',rows)
    page.keyboard.press('Escape')
    press(page, '.rest-actions [data-action=journey-book]')
    capture(page,out,'667x333-journey',rows)
    press(page, '[data-journey-close]')
    debug_rest(page)
    talk = page.locator('.ui2-rest [data-action=rest-talk]:visible').first
    if talk.count():
        talk.click()
        page.wait_for_selector('#story-line')
        for w,h in [(1440,900),(390,700),(667,333)]:
            page.set_viewport_size({'width':w,'height':h})
            capture(page,out,f'{w}x{h}-talk',rows)
        settle_rest(page)
    press(page,'.rest-actions [data-action=journey-book]')
    for action in ['.journey-pin[data-id="10"]','.journey-records > summary','[data-action=debug-journal-ending-preview]']:
        press(page,action)
    page.wait_for_selector('#act-ending :is(.he-line,.act-ending-copy)', timeout=45000)
    for w,h in [(1440,900),(390,700),(667,333)]:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_timeout(750)
        capture(page,out,f'{w}x{h}-ending',rows)
    record_health(page,events)
    page.close()
    page=context(browser,667,333)
    battle_events=watch(page)
    enter_rest(page,url)
    press(page,'.rest-actions [data-action=journey-enter]')
    page.wait_for_selector('.battle canvas',timeout=60000)
    page.wait_for_function('HonroApp.scene?.worldStats?.triangles>0',timeout=85000)
    caption = page.locator('.ui1-cinematic p,.story-guide,#story-line')
    try:
        caption.first.wait_for(timeout=20000)
        capture(page,out,'667x333-battle-entry',rows)
    except PlaywrightTimeout:
        rows['battleEntryUnavailable'] = True
    page.evaluate("""()=>{
      const a=HonroApp;
      for(let i=0;a.dialogue&&i<40;i++)HonroStory.finish(a);
      a.close();
    }""")
    for side in ('player','enemy'):
        page.evaluate("""side=>{
          const a=HonroApp,b=a.engine.b;b.phase='aim';b.side=side==='player'?0:1;
          HonroStory.turn(a,true);
          a.turnNotice.until=a.turnNotice.pauseUntil=performance.now()+20000;
        }""", side)
        capture(page,out,f'667x333-turn-{side}',rows)
        if strict:
            assert page.locator('#turn-banner strong').inner_text()==('아군 턴' if side=='player' else '적군 턴')
            assert page.locator('#turn-banner').evaluate("e=>getComputedStyle(e).pointerEvents")== 'none'
    page.evaluate("""()=>{
      HonroApp.turnNotice=null;
      document.getElementById('turn-banner').hidden=true;
      HonroMenuUI.pause(HonroApp);
    }""")
    capture(page,out,'667x333-pause',rows)
    page.evaluate("""()=>{
      const a=HonroApp;a.close();a.engine.b.phase='lost';a.outcome();
    }""")
    page.wait_for_selector('.result-title')
    capture(page,out,'667x333-result',rows)
    record_health(page,battle_events)
    page.close()
    return {'screens':rows,'health':events,'battleHealth':battle_events}


def zoom(browser, url, out):
    page = context(browser,390,700,True)
    events = watch(page)
    rows = {}
    enter_rest(page,url,True)
    debug_rest(page,True)
    session = page.context.new_cdp_session(page)
    for scale in (1.5,2):
        session.send('Emulation.setPageScaleFactor',{'pageScaleFactor':scale})
        assert page.evaluate('visualViewport.scale') == scale
        rows[f'pinch-{scale}'] = read(page)
    session.send('Emulation.setPageScaleFactor',{'pageScaleFactor':1})
    talk=page.locator('.ui2-rest [data-action=rest-talk]:visible').first
    talk.tap()
    page.wait_for_selector('#story-line')
    for width,height,scale in [(853,600,1.5),(640,450,2)]:
        page.set_viewport_size({'width':width,'height':height})
        capture(page,out,f'reflow-{scale}-dialogue',rows)
        assert page.locator('[data-action=dialogue-next]').is_visible()
    settle_rest(page,True)
    open_camp(page,True)
    tab(page,'training',True)
    for width,height,scale in [(853,600,1.5),(640,450,2)]:
        page.set_viewport_size({'width':width,'height':height})
        capture(page,out,f'reflow-{scale}-camp',rows)
        debug=page.locator('.debug-level-control p')
        debug.scroll_into_view_if_needed()
        assert debug.evaluate("""e=>{
          const p=e.getBoundingClientRect(), v=e.closest('.ui3b-training-scroll').getBoundingClientRect();
          return p.top>=v.top-1&&p.bottom<=v.bottom+1;
        }""")
    press(page,'[data-action=maintenance-close]',True)
    press(page,'.rest-screen-controls [data-action=settings]',True)
    for width,height,scale in [(853,600,1.5),(640,450,2)]:
        page.set_viewport_size({'width':width,'height':height})
        capture(page,out,f'reflow-{scale}-settings',rows)
        press(page,'[data-action=settings-page][data-id=play]',True)
        assert page.locator('.menu-body').is_visible()
        press(page,'.menu-back',True)
    record_health(page,events)
    page.close()
    return {'screens':rows,'health':events}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', default='http://127.0.0.1:39431')
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--case', choices=['pc','touch','story','zoom'], required=True)
    parser.add_argument('--baseline', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'),
                                    args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        url = args.base.rstrip('/')+'/HONRO.html?ui=3b'
        if args.case == 'story':
            data = story(browser,url,args.out,not args.baseline)
        elif args.case == 'zoom':
            data = zoom(browser,url,args.out)
        else:
            data = camp(browser,url,args.out,args.case=='touch',not args.baseline)
        (args.out/(args.case+'.json')).write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n')
        browser.close()


if __name__ == '__main__':
    main()
