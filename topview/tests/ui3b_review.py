"""Exercise the UI-3B pilot with native renderer, player input and fixed-anchor comparisons."""
import argparse
import json
import os
from pathlib import Path

from ui3a_review import enter_rest, press, preview, record_health, settle_rest, shot, sync_playwright, watch

SIZES = [(1440, 900), (1140, 720), (390, 844), (333, 592), (844, 390), (667, 333)]
CREW = ['archer', 'mage', 'knight', 'occultist']


def coordinates(page):
    return page.evaluate("""()=>{
      const out={},rect=el=>{
        if (!el.getClientRects().length) return null;
        const r=el.getBoundingClientRect();
        return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*100)/100);
      };
      for(const el of document.querySelectorAll('.ui3b-camp [data-anchor]')){
        const r=rect(el);
        if(r)out[el.dataset.anchor]=r;
      }
      for(const [group,selector] of Object.entries({
          workspace:'.maintenance-workspace',scene:'.maintenance-rest-pane',
          header:'.maintenance-context > *',tabs:'.maintenance-tabs button',
          budget:'.maintenance-budget',loadout:'.ui3b-wells button',
          actions:'.ui3b-loadout-actions button',branches:'.ui3b-branches button',
          nodes:'.ui3b-medallions button',medallions:'.ui3b-medallions .maintenance-tile-icon',
          rank:'.ui3b-rank > *',worn:'.ui3b-party-row .ui3b-socket,.ui3b-party-compact .ui3b-socket',
          filters:'.ui3b-inventory nav button',cells:'.ui3b-bag button',
          equip:'.ui3b-item-actions button',stats:'.ui3b-traits > div',
          training:'.ui3b-training-work button,.ui3b-training-actions button'
      })){
        const root=document.querySelector('.ui3b-camp');
        for(const [i,el] of [...root.querySelectorAll(selector)].entries()){
          const r=rect(el);
          if(r)out[group+':'+(group==='cells'?el.dataset.id:i)]=r;
        }
      }
      return out;
    }""")


def stable(before, after, context):
    assert before.keys() == after.keys(), (context, before.keys()-after.keys(), after.keys()-before.keys())
    differences = {key: max(abs(a-b) for a,b in zip(rect,after[key])) for key,rect in before.items()}
    delta = max(differences.values(), default=0)
    assert delta <= 1, (context, {key: value for key,value in differences.items() if value > 1})
    return delta


def check_actions(page):
    problems = page.evaluate("""()=>{
      const root=document.querySelector('.maintenance-workspace'),r=root.getBoundingClientRect();
      return [...root.querySelectorAll('button:enabled')].filter(el=>{
        const b=el.getBoundingClientRect();
        if(!b.width||!b.height||b.bottom<=r.top||b.top>=r.bottom) return false;
        return b.left < r.left-.5 || b.right > r.right+.5 || b.width<43.9 || b.height<43.9;
      }).map(b=>[b.dataset.action,b.getBoundingClientRect().width,b.getBoundingClientRect().height]);
    }""")
    assert not problems, problems


def check_crew(page):
    positions=page.locator('.maintenance-rest-pane').evaluate("""pane=>{
      const p=pane.getBoundingClientRect();
      return [...pane.querySelectorAll('.rest-person')].map(a=>{
        const b=a.getBoundingClientRect(),l=a.lastElementChild.getBoundingClientRect();
        const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
        return {cls:a.dataset.class,hit:a.contains(hit),
          label:l.left>=p.left&&l.right<=p.right&&l.bottom<=p.bottom,
          rect:[b.x,b.y,b.width,b.height]};
      });
    }""")
    assert [p['cls'] for p in positions] == CREW, positions
    assert all(p['hit'] and p['label'] for p in positions), positions
    return positions


def check_skill_spacing(page):
    spacing = page.evaluate("""()=>{
      const box=selector=>document.querySelector(selector).getBoundingClientRect();
      const preview=box('.ui3b-preview-frame'), copy=box('.ui3b-skill-copy');
      const summary=document.querySelector('.ui3b-skill-summary');
      const range=document.createRange();
      range.selectNodeContents(summary);
      const lines=[...range.getClientRects()];
      const values=box('.ui3b-skill-values');
      return {
        previewGap:Math.max(copy.left-preview.right,copy.top-preview.bottom),
        descriptionLines:lines.length,
        descriptionGap:values.top-Math.max(...lines.map(line=>line.bottom)),
        summaryHeight:summary.clientHeight,
        summaryScroll:summary.scrollHeight,
        valuesHeight:values.height,
        visibleValues:[...document.querySelectorAll('.ui3b-skill-values .maintenance-values > div')]
          .map(row=>row.getBoundingClientRect()).filter(row=>row.height>0&&row.bottom<=values.bottom+.5).length
      };
    }""")
    assert spacing['previewGap'] >= 12 and spacing['descriptionGap'] >= 8, spacing
    assert spacing['summaryHeight'] == spacing['summaryScroll'] and spacing['visibleValues'] == 2, spacing
    return spacing


def check_inventory_spacing(page):
    spacing = page.evaluate("""()=>{
      const scroll=document.querySelector('.ui3b-inventory-scroll');
      const viewport=scroll.getBoundingClientRect();
      const cells=[...scroll.querySelectorAll('.ui3b-bag button')].map(cell=>cell.getBoundingClientRect());
      const firstRow=cells.filter(cell=>cell.top===cells[0].top);
      return {
        columns:firstRow.length,
        firstRowBottom:viewport.bottom-firstRow[0].bottom,
        unusedRight:viewport.left+scroll.clientWidth-firstRow.at(-1).right
      };
    }""")
    assert spacing['columns'] >= 5 and spacing['firstRowBottom'] >= 0, spacing
    assert abs(spacing['unusedRight']) <= 1, spacing
    return spacing


def press_actor(page, cls, touch=False):
    target = page.locator(f'.maintenance-rest-pane .rest-person[data-class={cls}]')
    box = target.bounding_box()
    assert box
    x,y = box['x']+box['width']/2,box['y']+box['height']/2
    assert target.evaluate('(el,[x,y])=>el.contains(document.elementFromPoint(x,y))',[x,y])
    action = page.touchscreen.tap if touch else page.mouse.click
    action(x,y)


def debug_rest(page, touch=False):
    for selector in ['.rest-screen-controls [data-action=settings]', '[data-action=settings-page][data-id=records]',
                     '[data-action=settings-page][data-id=debug]', 'label[for=debug-mode-setting]']:
        press(page, selector, touch)
    settle_rest(page, touch)
    for selector in ['.rest-actions [data-action=journey-book]', '.journey-pin[data-id="9"]',
                     '[data-action=journey-travel][data-id="9"]']:
        press(page, selector, touch)
    settle_rest(page, touch)
    assert page.locator('.ui2-rest .rest-person').count() == 4


def skill(page, key, touch=False):
    press(page, f'[data-action=maintenance-skill][data-skill={key}]', touch)


def skill_basic(page, touch=False):
    press(page, '[data-action=maintenance-slot][data-slot="0"]', touch)


def tab(page, name, touch=False):
    press(page, f'#maintenance-tab-{name}', touch)


def open_camp(page, touch=False):
    press(page, '.rest-person[data-class=archer]', touch)
    page.wait_for_selector('.ui3b-camp .maintenance-workspace')


def one_equipment(page, key, touch=False):
    press(page, f'[data-action=maintenance-equipment-focus][data-id="{key}"]', touch)


def desktop(browser, url, out):
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
    events=watch(page)
    enter_rest(page, url)
    debug_rest(page)
    page.evaluate("""()=>{
       const a=HonroApp; a.profile.loadouts.archer=['A01','A14','A03','A15'];
       a.profile.heroes.archer.xp=HONRO_CORE.xpAtLevel(12);
    }""")
    open_camp(page)
    tab(page,'skills')
    empty=coordinates(page)
    skill(page,'A14')
    detail=preview(page,'A14','p.fired')
    equal={'none-to-active':stable(empty,coordinates(page),'empty to active')}
    press(page,'[data-action=maintenance-rank][data-id="1"]')
    assert page.evaluate('HonroApp.profile.heroes.archer.ranks.A14') == 2
    equal['rank-plus']=stable(empty,coordinates(page),'rank plus')
    press(page,'[data-action=maintenance-rank][data-id="-1"]')
    equal['rank-minus']=stable(empty,coordinates(page),'rank minus')
    press(page,'[data-action=maintenance-equip]')
    equal['slot-prompt']=stable(empty,coordinates(page),'slot prompt')
    press(page,'[data-action=maintenance-slot][data-slot="2"]')
    assert page.evaluate('HonroApp.profile.loadouts.archer[2]') == 'A14'
    equal['slot-swap']=stable(empty,coordinates(page),'slot swap')
    press(page,'[data-action=maintenance-remove][data-slot="2"]')
    assert page.evaluate('HonroApp.profile.loadouts.archer[2]') == ''
    equal['slot-remove']=stable(empty,coordinates(page),'slot remove')
    skill_basic(page)
    preview(page,'A01','p.fired')
    equal['basic']=stable(empty,coordinates(page),'basic')
    press(page,'[data-action=maintenance-special]')
    equal['ultimate']=stable(empty,coordinates(page),'ultimate')
    press(page,'[data-action=maintenance-branch][data-id="3"]')
    skill(page,'AP01')
    passive=preview(page,'AP01','p.fired&&p.comparison')
    equal['passive']=stable(empty,coordinates(page),'passive')
    press(page,'[data-action=maintenance-skill-info]')
    assert page.locator('.ui3b-info-dialog').is_visible()
    page.keyboard.press('Escape')
    press(page,'[data-action=maintenance-branch][data-id="0"]')
    skill(page,'A14')
    for _ in range(7):
        press(page,'[data-action=maintenance-rank][data-id="1"]')
    assert page.evaluate('HonroApp.profile.heroes.archer.ranks.A14') == 8
    assert page.locator('[data-action=maintenance-rank][data-id="1"]').is_disabled()
    equal['rank-eight']=stable(empty,coordinates(page),'rank eight')
    tab(page,'equipment')
    bag=coordinates(page)
    assert len([key for key in bag if key.startswith('cells:')]) == 52
    assert len([key for key in bag if key.startswith('worn:')]) == 8
    personal, common, incompatible=page.evaluate("""()=>{
      const rows=HONRO_CORE.EQUIPMENT_ITEMS;
      return [rows.find(i=>i.characterClass==='archer').itemId,rows.find(i=>!i.characterClass).itemId,
              rows.find(i=>i.characterClass==='mage').itemId];
    }""")
    one_equipment(page,incompatible)
    assert page.locator('[data-action=equipment-equip]').is_disabled()
    equal['incompatible']=stable(bag,coordinates(page),'incompatible')
    one_equipment(page,personal)
    press(page,'[data-action=equipment-equip]')
    assert page.evaluate('HonroApp.profile.equipment.equippedByClass.archer.personal')==personal
    equal['equip']=stable(bag,coordinates(page),'equip')
    one_equipment(page,common)
    press(page,'[data-action=equipment-equip]')
    equal['common']=stable(bag,coordinates(page),'common')
    press(page,'[data-action=maintenance-equipment-filter][data-id=free]')
    assert page.locator(f'[data-id="{common}"][data-worn=true][data-filtered=true]').count()==1
    equal['filter']=stable(bag,coordinates(page),'filter')
    press_actor(page,'mage')
    equal['companion']=stable(bag,coordinates(page),'companion')
    one_equipment(page,common)
    press(page,'[data-action=equipment-equip]')
    assert page.locator('.ui3b-transfer').inner_text()
    equal['transfer-prompt']=stable(bag,coordinates(page),'transfer prompt')
    press(page,'[data-action=equipment-transfer-cancel]')
    assert page.evaluate('HonroEquipment.wearer(HonroApp.profile, "'+common+'")')=='archer'
    press(page,'[data-action=equipment-equip]')
    press(page,'[data-action=equipment-transfer]')
    assert page.evaluate('HonroEquipment.wearer(HonroApp.profile, "'+common+'")')=='mage'
    equal['transfer']=stable(bag,coordinates(page),'transfer')
    shot(page,out,'1440-party-equipment')
    press(page,'[data-action=equipment-remove]')
    assert not page.evaluate('HonroEquipment.wearer(HonroApp.profile, "'+common+'")')
    equal['unequip']=stable(bag,coordinates(page),'unequip')
    tab(page,'training')
    static=coordinates(page)
    start=page.evaluate('HONRO_CORE.statTrainingRank(HonroApp.profile.heroes.mage)')
    press(page,'[data-action=invest-stat]')
    assert page.evaluate('HONRO_CORE.statTrainingRank(HonroApp.profile.heroes.mage)')==start+1
    equal['stat-invest']=stable(static,coordinates(page),'stat invest')
    press(page,'[data-action=refund-stat]')
    equal['stat-refund']=stable(static,coordinates(page),'stat refund')
    press(page,'[data-action=maintenance-confirm][data-id=reset-talents]')
    equal['stat-confirm']=stable(static,coordinates(page),'stat confirm')
    press(page,'[data-action=maintenance-confirm]:not([data-id])')
    shot(page,out,'1440-training')
    check_actions(page)
    record_health(page,events)
    page.close()
    return {'deltas':equal,'select':detail,'passive':passive,'equipment':bag,'skills':empty,**events}


def matrix(browser, url, out, touch):
    sizes=[(390,844),(333,592),(844,390),(667,333)] if touch else [(1440,900),(1140,720)]
    page=browser.new_page(viewport=dict(zip(['width','height'],sizes[0])),device_scale_factor=1,
                          has_touch=touch,is_mobile=touch)
    events=watch(page)
    enter_rest(page,url,touch)
    debug_rest(page,touch)
    open_camp(page,touch)
    data={}
    for w,h in sizes:
        page.set_viewport_size({'width':w,'height':h})
        tab(page,'skills',touch)
        page.wait_for_timeout(350)
        visible=check_crew(page)
        canvas=page.locator('.maintenance-rest-pane canvas')
        canvas.evaluate('el=>window.sceneBefore=el')
        for cls in CREW[1:]+CREW[:1]:
            press_actor(page,cls,touch)
            assert page.evaluate('HonroApp.cls')==cls
            assert canvas.evaluate('el=>sceneBefore===el')
        before=coordinates(page)
        check_actions(page)
        shot(page,out,f'{w}-skill-rail')
        skill(page,'A14',touch)
        preview(page,'A14','p.fired')
        active=coordinates(page)
        check_actions(page)
        skill_spacing=check_skill_spacing(page)
        shot(page,out,f'{w}-skill-detail')
        press(page,'[data-action=maintenance-rank][data-id="1"]',touch)
        delta=stable(active,coordinates(page),f'{w} detail rank')
        if page.locator('[data-action=maintenance-pilot-view]').is_visible():
            press(page,'[data-action=maintenance-pilot-view]',touch)
            list_delta=stable(before,coordinates(page),f'{w} list')
        else:
            list_delta=stable(before,coordinates(page),f'{w} dual')
        tab(page,'equipment',touch)
        inventory=coordinates(page)
        check_actions(page)
        inventory_spacing=check_inventory_spacing(page)
        if page.locator('[data-action=maintenance-equipment-party]').is_visible():
            press(page,'[data-action=maintenance-equipment-party]',touch)
            assert page.locator('.ui3b-party-dialog .ui3b-socket').count()==8
            press(page,'#modal [data-action=close]',touch)
        shot(page,out,f'{w}-item-list')
        press(page,'[data-action=maintenance-equipment-focus]',touch)
        item=coordinates(page)
        check_actions(page)
        _, copy_top, _, copy_height = item['item-copy']
        _, actions_top, _, actions_height = item['item-actions']
        detail_bottom = item['item-detail'][1] + item['item-detail'][3]
        assert copy_height >= 64 and copy_top + copy_height <= actions_top, (w, item)
        assert actions_top + actions_height <= detail_bottom, (w, item)
        shot(page,out,f'{w}-item-detail')
        tab(page,'training',touch)
        training=coordinates(page)
        check_actions(page)
        assert page.locator('.ui3b-training-scroll').evaluate("""el=>{
          const traits=el.querySelector('.ui3b-traits');
          return traits.getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom
            && [...traits.querySelectorAll('dt,dd')].every(line=>line.scrollWidth<=line.clientWidth+1);
        }
        """), w
        shot(page,out,f'{w}-training')
        data[str(w)]={'viewport':[w,h], 'actors':visible,'rail':before,'detail':active,
                      'inventory':inventory,'item':item,'training':training,'rankDelta':delta,'railDelta':list_delta,
                      'skillSpacing':skill_spacing,'inventorySpacing':inventory_spacing}
    record_health(page,events)
    page.close()
    return {'matrix':data,**events}


def normal(browser, url, out):
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
    events=watch(page)
    enter_rest(page,url,True)
    assert page.evaluate('HonroTopview.profileKey.startsWith("honro-ui3b:")')
    assert page.locator('.rest-person').count()==1
    press(page,'.rest-actions [data-action=journey-book]',True)
    assert page.locator('.journey-overlay').is_visible()
    press(page,'[data-journey-close]',True)
    open_camp(page,True)
    tab(page,'skills',True)
    base=coordinates(page)
    skill(page,'A02',True)
    wait=page.locator('[data-action=maintenance-rank][data-id="1"]')
    assert wait.is_disabled()
    stable(base,coordinates(page),'normal blocked prereq')
    skill(page,'A14',True)
    press(page,'[data-action=maintenance-rank][data-id="1"]',True)
    assert page.evaluate('HonroApp.profile.heroes.archer.ranks.A14')==1
    stable(base,coordinates(page),'normal one rank')
    tab(page,'training',True)
    for _ in range(2):
        press(page,'[data-action=invest-stat]',True)
    assert page.locator('[data-action=invest-stat]').is_disabled()
    tab(page,'skills',True)
    assert page.locator('[data-action=maintenance-rank][data-id="1"]').is_disabled()
    stable(base,coordinates(page),'zero points')
    key=page.evaluate('localStorage.getItem(HonroTopview.profileKey)')
    old=page.evaluate('localStorage.getItem("honro-topview-1-profile-v1")')
    assert json.loads(key)['heroes']['archer']['ranks']['A14']==1
    assert old is None
    enter_rest(page,url,True)
    assert page.evaluate('HonroApp.profile.heroes.archer.ranks.A14')==1
    open_camp(page,True)
    tab(page,'equipment',True)
    before=coordinates(page)
    event, reward=page.evaluate("""()=>{
      const e=HONRO_CORE.EQUIPMENT_EVENTS.find(e=>e.eventId==='eq_co_t1_choice');
      if(!HonroEquipment.grant(HonroApp.profile,e.eventId))throw Error('grant failed');
      HonroApp.showCamp();return [e.eventId,e.itemIds[0]];
    }""")
    stable(before,coordinates(page),'pending reward')
    press(page,'[data-action=equipment-pending]',True)
    press(page,f'#modal [data-action=equipment-inspect][data-id="{reward}"]',True)
    press(page,'#modal [data-action=equipment-choice-confirm]',True)
    assert page.evaluate('id=>HonroApp.profile.equipment.rewardLedger[id].state',event)=='committed'
    assert not page.locator('#modal.open').count()
    after=coordinates(page)
    stable(before,{k:after[k] for k in before},'reward added at end')
    record_health(page,events)
    page.close()
    return {'saved':True,**events}


def failure(browser, url, out):
    page=browser.new_page(viewport={'width':1140,'height':720},device_scale_factor=1)
    events=watch(page)
    enter_rest(page,url)
    open_camp(page)
    tab(page,'skills')
    before=coordinates(page)
    path='**/topview/data/yeonmok-map3.json'
    page.route(path,lambda route: route.fulfill(status=404,body='injected'))
    skill(page,'A14')
    retry=page.get_by_role('button',name='다시 시도',exact=True)
    retry.wait_for(timeout=60000)
    delta=stable(before,coordinates(page),'failed preview')
    shot(page,out,'1140-preview-error')
    injected=list(events['consoleErrors'])
    assert all('404' in error for error in injected),injected
    events['consoleErrors'].clear()
    page.unroute(path)
    retry.click()
    live=preview(page,'A14','p.fired')
    recovered=stable(before,coordinates(page),'recovered preview')
    record_health(page,events)
    page.close()
    return {'deltas':[delta,recovered],'demo':live,'injected':injected,**events}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--base',default='http://127.0.0.1:39431')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--case',choices=['desktop','matrix','touch','normal','failure'],required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    url=args.base.rstrip('/')+'/HONRO.html?ui=3b'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        run={'desktop':desktop,'normal':normal,'failure':failure,
             'matrix':lambda *a:matrix(*a,False),'touch':lambda *a:matrix(*a,True)}[args.case]
        result=run(browser,url,args.out)
        (args.out/(args.case+'.json')).write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
        browser.close()


if __name__=='__main__':
    main()
