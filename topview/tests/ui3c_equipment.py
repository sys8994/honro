"""Exercise expedition equipment, a cold battle resume and a decoded journey map."""

import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
from ui3a_review import enter_rest, hold_departure_skip, press, record_health, settle_rest, watch
from ui3b_review import open_camp, tab


def ready(page):
    page.wait_for_function("HonroApp.engine?.b.honroStage===1", timeout=120000)
    while page.evaluate("!!HonroApp.dialogue"):
        page.locator(
            "[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:visible:enabled"
        ).last.click()
    page.wait_for_function("HonroApp.canInput()")


def battle_stats(page):
    return page.evaluate("""() => {
      const {engine:e}=HonroApp, u=e.active;
      return {session:e.b.session, gear:u.equipmentIds, ranks:u.ranks, loadout:u.loadout,
        attack:u.attack, a01:HONRO_CORE.equipmentCast(u,'A01').damage};
    }""")


def fire_receipt(page, touch, expected):
    # Observe the native projectile at creation while using the actual fire control.
    page.evaluate("""() => {
      const e=HonroApp.engine, fire=e.fire;
      window.equipmentShot=null;
      e.fire=function(...args){
        const result=fire.apply(this,args);
        if(result){
          const p=this.b.projectiles.find(v=>v.skill==='A01'&&v.shot===this.b.shot);
          if(p) window.equipmentShot={items:p.equipment?.items, multiplier:p.equipment?.skillDamage,
            damage:p.damage, rank:p.skillRank};
          this.fire=fire;
        }
        return result;
      };
    }""")
    button = page.locator("#fire").bounding_box()
    x, y = button["x"] + button["width"] / 2, button["y"] + button["height"] / 2
    if touch:
        cdp = page.context.new_cdp_session(page)
        cdp.send(
            "Input.dispatchTouchEvent",
            {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]},
        )
    else:
        page.mouse.move(x, y)
        page.mouse.down()
    page.wait_for_function("HonroApp.spatialCharge?.power>=0.35")
    if touch:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    else:
        page.mouse.up()
    page.wait_for_function("!!window.equipmentShot")
    receipt = page.evaluate("window.equipmentShot")
    assert receipt["items"] == expected["gear"], receipt
    assert (
        receipt["multiplier"] == expected["a01"]
        and receipt["rank"] == expected["ranks"]["A01"]
    ), receipt
    return receipt


def stored_battle(page):
    return page.evaluate(
        "JSON.stringify(JSON.parse(localStorage.getItem(HonroTopview.profileKey)).honroBattle)"
    )


def check(page, base, out, touch):
    errors = watch(page)

    def tap(selector):
        press(page, selector, touch)

    enter_rest(page, base, touch)
    # Provide a second legitimately defined item without editing battle completion.
    assert page.evaluate("""HonroEquipment.transaction(HonroApp,
      p=>HonroEquipment.grant(p,'eq_se_ledger'))""")
    settle_rest(page, touch)
    tap(".rest-screen [data-action=journey-enter]")
    hold_departure_skip(page, touch)
    ready(page)
    old = battle_stats(page)
    assert old["gear"] == ["itm_se_01"] and old["a01"] == 1.06, old
    tap(".battle-head [data-action=pause]")
    tap(".pause-menu [data-action=rest]")
    settle_rest(page, touch)
    saved = stored_battle(page)

    tap(".rest-screen [data-action=journey-book]")
    page.wait_for_function("""() => {
      const image=document.querySelector('.journey-image-host img');
      return image?.complete&&image.naturalWidth>0&&document.querySelector('.journey-image-status').hidden;
    }""")
    map_state = page.evaluate("""() => {
      const image=document.querySelector('.journey-image-host img'), sheet=document.querySelector('.journey-overlay');
      return {pixels:[image.naturalWidth,image.naturalHeight], rendered: image.getBoundingClientRect().width,
        overlay:!!sheet, stage:HonroApp.journeySelection};
    }""")
    page.screenshot(path=out / "journey-ready.png")
    tap("[data-journey-close]")
    assert stored_battle(page) == saved
    open_camp(page, touch)
    tab(page, "equipment", touch)
    tap(".ui3b-bag [data-id=itm_se_02]")
    page.wait_for_function(
        "document.querySelector('.ui3b-item-visual img')?.naturalWidth>0"
    )
    item = page.locator(".ui3b-item-visual img").bounding_box()
    page.screenshot(path=out / "equipment-detail.png")
    tap("[data-action=equipment-equip][data-id=itm_se_02]")
    assert page.evaluate("HonroApp.profile.heroes.archer.equipmentIds") == ["itm_se_02"]
    assert stored_battle(page) == saved
    tap("[data-action=equipment-remove]")
    assert page.evaluate("HonroEquipment.ids(HonroApp.profile, 'archer')") == []
    assert stored_battle(page) == saved
    tap("[data-action=equipment-equip][data-id=itm_se_02]")
    assert page.evaluate("HonroApp.profile.heroes.archer.equipmentIds") == ["itm_se_02"]
    assert stored_battle(page) == saved
    tap("[data-action=maintenance-close]")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_function("window.HonroApp?.screen==='title'")
    resume = page.get_by_role("button", name="이어하기", exact=True)
    choose_rest = resume.get_attribute("data-action") == "title-resume-choice"
    (resume.tap if touch else resume.click)()
    if choose_rest:
        tap("#modal .title-resume [data-action=rest]")
    settle_rest(page, touch)
    assert page.evaluate("HonroApp.profile.heroes.archer.equipmentIds") == ["itm_se_02"]
    assert stored_battle(page) == saved
    tap(".rest-resume")
    ready(page)
    assert battle_stats(page) == old
    assert page.evaluate("HonroApp.profile.heroes.archer.equipmentIds") == ["itm_se_02"]
    old_shot = fire_receipt(page, touch, old)

    tap(".battle-head [data-action=pause]")
    tap(".pause-menu [data-action=rest]")
    settle_rest(page, touch)
    assert page.evaluate("HonroApp.profile.heroes.archer.equipmentIds") == ["itm_se_02"]
    tap(".rest-world-object[data-rest-object=departure] [data-action=journey-enter]")
    tap("[data-action=confirm-journey-launch]")
    ready(page)
    new = battle_stats(page)
    assert new["session"] != old["session"]
    assert new["gear"] == ["itm_se_02"] and new["a01"] == 1, new
    assert new["attack"] != old["attack"] and new["loadout"] == old["loadout"], (
        old,
        new,
    )
    new_shot = fire_receipt(page, touch, new)
    assert old_shot["damage"] > new_shot["damage"], (old_shot, new_shot)
    record_health(page, errors)
    return {
        "old": old,
        "new": new,
        "projectiles": {"resumed": old_shot, "new": new_shot},
        "map": map_state,
        "imageBox": item,
        "health": errors,
        "savedBattleUnchanged": True,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", required=True)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--touch", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv("CHROMIUM"),
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        page = browser.new_page(
            viewport={
                "width": 390 if args.touch else 1440,
                "height": 844 if args.touch else 900,
            },
            is_mobile=args.touch,
            has_touch=args.touch,
        )
        result = check(page, args.base, args.out, args.touch)
        (args.out / "equipment.json").write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
        )


if __name__ == "__main__":
    main()
