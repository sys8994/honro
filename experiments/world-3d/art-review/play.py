"""Verify native input, clock and saved-battle restoration on the art review entry."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from review import HERE, read_probe


ENTRY = "HonroApp.scene?.world3d && HonroApp.scene.worldStats.actors > 0"
CLOCK = """() => {
  const app = HonroApp, {b} = app.engine, stats = app.scene.worldStats;
  return {round:b.round, text:HonroTimeOfDay.clockText(b),
    minutes:stats.lookMinutes, profile:stats.lookProfile, active:b.active,
    shadowBakes:stats.shadowBakes};
}"""


def restore_clock(page, probe):
    start = page.evaluate(CLOCK)
    assert start["round"] == 1 and start["minutes"] == 930, start
    for _ in range(12):
        probe.ready(page)
        if page.evaluate("HonroApp.engine.b.round > 1"):
            break
        page.locator('[data-action="defend"]:visible').first.click()
        page.wait_for_timeout(260)
    page.wait_for_function("HonroApp.engine.b.round === 2")
    changing = page.evaluate(CLOCK)
    page.wait_for_function("Math.abs(HonroApp.scene.worldStats.lookMinutes - (930 + 90/7)) < .15", timeout=15000)
    settled = page.evaluate(CLOCK)
    assert start["minutes"] <= changing["minutes"] <= settled["minutes"], (start, changing, settled)
    assert settled["text"].endswith("15:43"), settled
    assert settled["shadowBakes"] > start["shadowBakes"], (start, settled)
    stored = page.evaluate("""()=>{
      const a=HonroApp;
      a.dirty=true;
      a.flushBattleSave();
      return {round:a.profile.honroBattle?.round,key:HonroTopview.profileKey};
    }""")
    assert stored == {"round": 2, "key": "honro-yeonmok-world3d-review-v1"}, stored
    page.reload(wait_until="domcontentloaded")
    resume = page.locator('.honro-title [data-action="continue"]:visible').first
    if not resume.count():
        page.wait_for_selector('.honro-title button[data-action]', timeout=60000)
    resume.click(timeout=30000)
    page.wait_for_function(ENTRY)
    restored = page.evaluate(CLOCK)
    assert restored["round"] == settled["round"] and restored["text"] == settled["text"], restored
    assert abs(restored["minutes"] - (930 + 90/7)) < .001, restored
    assert restored["shadowBakes"] == 1, restored

    # Sample the end of the authored interpolation without skipping real gameplay in the build.
    page.evaluate("HonroApp.engine.b.round = 8")
    page.wait_for_function("Math.abs(HonroApp.scene.worldStats.lookMinutes - 1020) < .15", timeout=17000)
    endpoint = page.evaluate(CLOCK)
    assert endpoint["text"].endswith("17:00"), endpoint
    return {"entry":start,"duringTransition":changing,"settled":settled,"stored":stored,
            "restored":restored,"round8Fixture":endpoint}


def record_play(page, probe):
    page.evaluate((probe.HERE / "sample.js").read_text(encoding="utf-8"))
    raw = probe.native_input(page)
    return {"summary":probe.summary(raw),"nativeInput":raw["inputs"]}


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("--base", required=True)
    arg.add_argument("--browser", required=True, type=Path)
    arg.add_argument("--probe", type=Path, default=HERE.parent / "m15b-local" / "bench.py")
    arg.add_argument("--out", required=True, type=Path)
    arg.add_argument("--video", action="store_true")
    args = arg.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    probe = read_probe(args.probe)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser, headless=False)
        recording = {"record_video_dir":args.out / ".recording","record_video_size":{"width":944,"height":608}} if args.video else {}
        context = browser.new_context(viewport={"width":1180,"height":760},device_scale_factor=1,**recording)
        errors = []
        page = context.new_page()
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.on("console",lambda msg:errors.append(msg.text) if "Shader Error" in msg.text else None)
        page.add_init_script("window.addEventListener('keydown', e => window.m15RecordKey?.(e), true)")
        page.goto(args.base,wait_until="domcontentloaded")
        probe.enter_chapter(page)
        probe.ready(page)
        page.wait_for_function(ENTRY)
        if args.video:
            ans = record_play(page,probe)
        else:
            ans = restore_clock(page,probe)
        page.screenshot(path=args.out/("hit.jpg" if args.video else "clock-end.jpg"),quality=94)
        ans["renderer"] = page.evaluate("HonroApp.scene.worldStats.device")
        assert "swiftshader" not in ans["renderer"].lower(), ans["renderer"]
        assert not errors and not page.evaluate("HonroApp.lastError ?? null"), errors
        context.close()
        if page.video:
            page.video.save_as(args.out / "yeonmok-play.webm")
            page.video.delete()
        browser.close()
    (args.out/("play.json" if args.video else "clock.json")).write_text(json.dumps(ans,indent=2)+"\n",encoding="utf-8")


if __name__ == "__main__":
    main()
