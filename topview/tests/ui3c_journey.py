"""Exercise Full 3D journey suspension and replacement in an isolated browser profile."""

import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from ui3a_review import enter_rest, hold_departure_skip, press, record_health, settle_rest, shot, watch
from ui3b_review import open_camp, tab

parser = argparse.ArgumentParser()
parser.add_argument("base")
parser.add_argument("out", type=Path)
parser.add_argument("--touch", action="store_true")
parser.add_argument("--portrait", action="store_true")
parser.add_argument("--extended", action="store_true")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
touch = args.touch or args.portrait
width, height = (390, 844) if args.portrait else (667, 333) if args.touch else (1360, 900)


def battle_ready(page, stage):
    page.wait_for_function(
        "id=>HonroApp.engine?.b.honroStage===id&&HonroApp.scene?.worldStats?.width>0&&!HonroCampaignEntry.isPending(HonroApp)",
        arg=stage,
        timeout=150000,
    )
    for _ in range(24):
        if not page.evaluate("!!HonroApp.dialogue"):
            break
        page.locator(
            "[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:visible:enabled"
        ).last.click(timeout=20000)
    page.wait_for_function("HonroApp.canInput()", timeout=60000)


def saved(page):
    return page.evaluate("""() => {
      const battle = JSON.parse(localStorage.getItem(HonroTopview.profileKey)).honroBattle;
      if (battle.revision !== HONRO_CORE.BATTLE_REVISION || !HonroProfileStore.validTurn(battle))
        throw Error('New campaign turn cannot be resumed, revision ' + battle.revision);
      const actors = battle.units.filter(u => u.side === 0).map(u =>
        [u.x, u.y, u.tvElevation, u.hp, u.focus, u.loadout, u.equipmentIds]);
      return [battle.session, battle.honroStage, battle.round, battle.phase, actors, battle.tvSavedView];
    }""")


def serialized_battle(page):
    return page.evaluate("""() =>
      JSON.stringify(JSON.parse(localStorage.getItem(HonroTopview.profileKey)).honroBattle)""")


with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page(
        viewport={"width": width, "height": height},
        has_touch=touch,
        is_mobile=touch,
    )
    page.set_default_timeout(30000)
    errors = watch(page)
    tap = lambda selector: press(page, selector, touch)
    enter_rest(page, args.base, touch)
    tap(".rest-screen [data-action=rest-departure]")
    hold_departure_skip(page, touch)
    battle_ready(page, 1)
    if not touch:
        b = page.locator("#battlecanvas").bounding_box()
        x, y = b["x"] + b["width"] * 0.54, b["y"] + b["height"] * 0.46
        page.mouse.move(x, y)
        page.keyboard.down("Control")
        page.mouse.down()
        page.mouse.move(x + 85, y - 28, steps=6)
        page.mouse.up()
        page.keyboard.up("Control")
        page.mouse.wheel(0, -164)
        page.wait_for_timeout(150)
    else:
        tap("#aim3d-view")
    tap(".battle-head [data-action=pause]")
    tap(".pause-menu [data-action=rest]")
    settle_rest(page, touch)
    assert page.locator(".rest-suspended").is_visible()
    assert not page.locator(".journey-confirm").count()
    assert not page.locator('.rest-actions').count()
    assert page.locator('.rest-world-object button').count() == 3
    assert page.locator('.rest-world-object button').evaluate_all(
        'buttons=>buttons.every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.width>=44;})'
    )
    old = saved(page)
    original_battle = serialized_battle(page)
    assert old[-1], old
    shot(page, args.out, "saved-battle-hub")
    tap(".rest-screen [data-action=journey-book]")
    assert page.locator(".journey-overlay .journey-chapter[aria-current]").count() == 1
    assert page.locator(".journey-detail [data-action=continue]").is_visible()
    shot(page, args.out, "journey-list")
    page.keyboard.press("Escape")
    assert page.evaluate("HonroApp.screen") == "rest"
    assert page.locator(".rest-screen [data-action=journey-book]").evaluate(
        "el=>el===document.activeElement"
    )
    open_camp(page, touch)
    tab(page, "equipment", touch)
    tap('[data-action="maintenance-equipment-slot"][data-id="personal"]:visible')
    assert page.locator('[data-action=equipment-remove]').is_enabled()
    tap('[data-action=equipment-remove]')
    assert page.evaluate('HonroApp.profile.equipment.equippedByClass.archer.personal') is None
    assert serialized_battle(page) == original_battle
    tab(page, "training", touch)
    tap("[data-action=invest-stat]")
    live = page.evaluate("HonroApp.profile.heroes.archer.statTraining")
    assert live > 0 and saved(page) == old, (live, old, saved(page))
    tap("[data-action=maintenance-close]")
    # The tavern has no practice target. Visit an unlocked ordinary camp.
    page.evaluate("()=>{const a=HonroApp;a.profile.cleared[1]=true;a.profile.cleared[2]=true;a.persist()}")
    tap(".rest-screen [data-action=journey-book]")
    tap('.journey-chapter[data-id="3"]')
    tap(".journey-detail [data-action=journey-travel]")
    settle_rest(page, touch)
    tap(".rest-screen [data-action=training]")
    page.wait_for_selector(".maintenance-training-dialog", timeout=150000)
    tap('[data-training-action=branch][data-value="0"]')
    for _ in range(2):
        tap('[data-training-action=rank-step][data-value="1"]')
    assert page.locator(".ui3b-practice-rank output").inner_text() == "경지 3 / 8"
    shot(page, args.out, "practice-chooser")
    tap(".maintenance-training-dialog [data-training-action=apply]")
    assert page.evaluate("Math.max(...Object.values(HonroApp.trainingRanks))") == 3
    assert saved(page) == old and serialized_battle(page) == original_battle
    tap(".battle-head [data-action=pause]")
    tap(".pause-menu [data-action=practice-return]")
    settle_rest(page, touch)
    assert saved(page) == old
    assert page.locator(".rest-screen [data-action=training]").evaluate("el=>el===document.activeElement")
    tap(".rest-screen [data-action=rest-departure]")
    tap("#modal [data-action=journey-enter]")
    assert page.locator(".journey-confirm").is_visible()
    tap("[data-action=cancel-journey-launch]")
    assert saved(page) == old
    tap(".rest-screen [data-action=journey-book]")
    tap('.journey-chapter[data-id="1"]')
    tap(".journey-detail [data-action=journey-travel]")
    settle_rest(page, touch)
    page.reload(wait_until="domcontentloaded", timeout=90000)
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=120000)
    assert page.locator(".title-actions .primary").get_attribute("data-action") == "title-resume-choice"
    assert not page.locator(".title-actions [data-action=training]").count()
    tap(".title-actions .primary")
    tap("#modal [data-action=rest]")
    settle_rest(page, touch)
    assert saved(page) == old
    tap(".rest-screen [data-action=journey-book]")
    tap(".journey-detail [data-action=continue]")
    battle_ready(page, 1)
    states = page.evaluate("""()=>{const a=HonroApp,b=a.engine.b,s=a.scene;
            return {state:[b.session,b.honroStage,b.round,b.phase,b.units.filter(u=>u.side===0).map(u=>[u.x,u.y,u.tvElevation,u.hp,u.focus,u.loadout,u.equipmentIds])],
                    view:[s.cx,s.cy,s.zoomLevel,s.viewYaw,s.viewPitch,s.artilleryView],
                    oldTraining:b.heroes.archer.statTraining,prepared:a.profile.heroes.archer.statTraining};}""")
    assert states["state"] == old[:5], (old, states)
    assert states["prepared"] == live and states["oldTraining"] != live, states
    view = old[-1]
    if view["manual"]:
        assert all(
            abs(states["view"][i] - view[key]) < 0.005
            for i, key in enumerate(["cx", "cy", "zoomLevel", "viewYaw", "viewPitch"])
        ), states
    if view["artilleryView"]:
        assert states["view"][-1], states
    tap(".battle-head [data-action=pause]")
    tap(".pause-menu [data-action=rest]")
    settle_rest(page, touch)
    tap(".rest-screen [data-action=rest-departure]")
    tap("#modal [data-action=journey-enter]")
    tap("[data-action=confirm-journey-launch]")
    battle_ready(page, 1)
    fresh = saved(page)
    assert old[4][0][-1] == ['itm_se_01'], old
    assert not fresh[4][0][-1], fresh
    assert fresh[0] != old[0] and page.evaluate("HonroApp.engine.b.heroes.archer.statTraining") == live
    if args.extended:
        tap(".battle-head [data-action=pause]")
        tap(".pause-menu [data-action=rest]")
        settle_rest(page, touch)
        # Unlock only the test destination in this isolated profile.
        page.evaluate(
            """()=>{const a=HonroApp;a.profile.cleared[1]=true;a.profile.cleared[2]=true;a.persist();}"""
        )
        previous = saved(page)
        tap(".rest-screen [data-action=journey-book]")
        tap('.journey-chapter[data-id="3"]')
        assert saved(page) == previous
        tap(".journey-detail [data-action=journey-travel]")
        settle_rest(page, touch)
        assert page.evaluate("HonroRestJourney.restNext(HonroApp).stageId") == 3
        assert saved(page) == previous
        route = "**/topview/data/act1-03-world3d-map3.json.gz"
        if page.evaluate("HonroTopview.cteCampaign"):
            # Traveling to a CTE rest already loads the terrain. Interrupt the
            # native campaign data that the subsequent departure still needs.
            stage_path = page.evaluate("""async () => {
                const {project} = await (await fetch('web/manifest.json')).json();
                const {catalog,stages} = await (await fetch(project)).json();
                return stages[catalog.findIndex(stage=>stage.metadata.stageId===3)];
            }""")
            route = f"**/{stage_path}"
        page.route(
            route, lambda intercepted: intercepted.fulfill(status=503, body="UI3C injected map failure")
        )
        tap(".rest-screen [data-action=rest-departure]")
        tap("#modal [data-action=journey-enter]")
        tap("[data-action=confirm-journey-launch]")
        page.get_by_role("button", name="다시 시도", exact=True).first.wait_for(timeout=60000)
        assert saved(page) == previous and page.locator(".rest-screen").is_visible()
        shot(page, args.out, "replacement-load-failure")
        assert any("503" in e for e in errors["consoleErrors"]), errors
        assert all("503" in e or "Topview chapter 3 entry" in e for e in errors["consoleErrors"]), errors
        errors["consoleErrors"].clear()
        page.unroute(route)
        tap(".campaign-loading button:first-of-type")
        battle_ready(page, 3)
        replaced = saved(page)
        assert replaced[0] != previous[0] and replaced[1] == 3
    record_health(page, errors)
    report = {
        "differentHubLoadFailureRetried": args.extended,
        "saved": old,
        "resume": states,
        "freshSession": fresh[0],
        "health": errors,
        "viewport": page.viewport_size,
    }
    (args.out / "flow.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf8")
