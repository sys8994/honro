"""허공터: 본편과 같은 HUD와 정비창, 동행 교체, 다시 세우기, 여정 기록 보존을 실제 화면에서 확인한다."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


def wait_tactical_aim(page):
    if page.evaluate('HonroApp.scene.artilleryView'):
        page.keyboard.press('v')
    page.wait_for_function("""()=>{const s=HonroApp.scene;
      return s.aimMode()&&!s.artilleryView&&!s.artilleryVisible&&!s.artilleryTransition;
    }""")


def wait_field(page):
    page.wait_for_function("HonroApp.screen==='battle'&&HonroApp.training&&HonroApp.scene?.worldStats?.frame>1&&HonroApp.canInput()",
                           timeout=180000)


def press(page, selector, mobile=False):
    control = page.locator(selector).first
    (control.tap if mobile else control.click)(timeout=60000)


def take(page, skill, rank=8, mobile=False):
    """정비창에서 기예의 주인을 고르고 경지를 맞춘 뒤, 빈칸이 없으면 2번 칸에 넣고 전장으로 돌아온다."""
    cls, branch = page.evaluate('id=>[HONRO_CORE.SKILLS[id].cls,HONRO_CORE.TALENT_MAP[id]?.branch??-1]', skill)
    press(page, '[data-action=training-kit]', mobile)
    page.locator('.armory-screen[data-over-field]').wait_for()
    press(page, f'[data-action=hero][data-class={cls}]', mobile)
    press(page, '#maintenance-tab-skills', mobile)
    if branch >= 0:
        press(page, f'[data-action=maintenance-branch][data-id="{branch}"]', mobile)
        press(page, f'[data-action=maintenance-skill][data-skill={skill}]', mobile)
        for _ in range(8):
            now = page.evaluate('([c,id])=>HonroApp.profile.heroes[c].ranks[id]||0', [cls, skill])
            if now == rank:
                break
            press(page, f'[data-action=maintenance-rank][data-id="{1 if now < rank else -1}"]', mobile)
        if not page.evaluate('([c,id])=>HonroApp.profile.loadouts[c].includes(id)', [cls, skill]):
            press(page, f'[data-action=maintenance-equip][data-skill={skill}]', mobile)
            if not page.evaluate('([c,id])=>HonroApp.profile.loadouts[c].includes(id)', [cls, skill]):
                press(page, '.armory-slots [data-slot="1"]', mobile)
    press(page, '.maintenance-close', mobile)
    page.wait_for_function('([c,id])=>HonroApp.engine.active.cls===c&&HonroApp.engine.active.loadout.includes(id)', arg=[cls, skill])
    page.evaluate('id=>HonroApp.pickSkill(id)', skill)


def test(page, base, out, mobile=False):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(base, wait_until='domcontentloaded')
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=90000)
    assert not page.locator('.title-actions [data-action=training]').count(), '본편 타이틀에는 허공터가 없다'
    campaign = page.evaluate('JSON.stringify(HonroApp.profile)')
    page.evaluate('HonroApp.setDebugMode(true)')
    press(page, '.title-actions [data-action=training]', mobile)
    wait_field(page)
    state = page.evaluate("""()=>({mode:HonroApp.engine.b.mode,foes:HonroApp.engine.b.units.filter(u=>u.side===1).length,
      own:HonroApp.profile!==HonroApp.normalProfile,hud:[...document.querySelectorAll('#battle-bottom,.minimap-dock,.battle-head')].length})""")
    assert state['mode'] == 'practice' and state['own'] and state['hud'] == 3, state
    taken = []
    for skill in ('S06', 'O13', 'M13', 'A05'):
        take(page, skill, 8, mobile)
        taken.append(page.evaluate('()=>[HonroApp.engine.active.cls,HonroApp.selected,HonroApp.engine.active.ranks[HonroApp.selected]]'))
        assert taken[-1][1:] == [skill, 8], taken
    page.screenshot(path=out / 'field.jpg', quality=86)
    page.evaluate("()=>{const u=HonroApp.engine.b.units.find(u=>u.side===1);u.hp=0;u.dead=true;}")
    press(page, '[data-action=training-reset]', mobile)
    page.wait_for_function("n=>HonroApp.engine.b.units.filter(u=>u.side===1&&!u.dead).length===n", arg=state['foes'], timeout=60000)
    wait_field(page)
    assert page.evaluate("()=>HonroApp.engine.active.cls==='archer'&&HonroApp.engine.active.loadout.includes('A05')"), '고른 기예가 남는다'
    press(page, '[data-action=pause]', mobile)
    press(page, '.dialog [data-action=title], .dialog [data-action=practice-return]', mobile)
    page.wait_for_function("HonroApp.screen==='title'", timeout=60000)
    page.evaluate('HonroApp.setDebugMode(false)')
    assert page.evaluate('JSON.stringify(HonroApp.profile)') == campaign, '허공터가 여정 기록을 바꾸지 않는다'
    assert not errors, errors
    return {'state': state, 'taken': taken, 'profileUnchanged': True}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--mobile', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        context = browser.new_context(viewport={'width': 820, 'height': 412} if args.mobile else {'width': 1180, 'height': 760},
                                      is_mobile=args.mobile, has_touch=args.mobile)
        result = test(context.new_page(), args.base, args.out, args.mobile)
        (args.out / 'result.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps(result, ensure_ascii=False), flush=True)
        browser.close()


if __name__ == '__main__':
    main()
