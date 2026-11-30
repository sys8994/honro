"""Capture matching views from the native Yeonmok entry using the Radeon probe."""

import argparse
import importlib.util
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright


HERE = Path(__file__).resolve().parent


def read_probe(path, *, capture_entry=False):
    spec = importlib.util.spec_from_file_location("honro_radeon", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if capture_entry:
        from native_entry import enter_capture
        module.enter_chapter = enter_capture
    return module


def capture(probe, browser, base, variant, output, views, viewport, stress):
    title, _, query = variant.partition("=")
    url = base + ("?" + query if query else "")
    context, page, errors = probe.chapter(browser, url, viewport, 1)
    page.on("console", lambda message: errors.append(message.text) if "Shader Error" in message.text else None)
    page.wait_for_timeout(900)
    for selector in ("#turn-banner", "#equipment-acquired"):
        page.locator(selector).wait_for(state="hidden", timeout=12000)
    page.evaluate("""()=>{
      const scene=HonroApp.scene;
      scene.storyTween=scene.storyFrame=scene.goalFocus=null;
    }""")
    state = {}
    points = page.evaluate("""() => {
      const {map,point}=HonroTopview.space, p=HonroTopview.projection;
      const mid=([a,b])=>p.inverse((a[0]+b[0])/2,(a[1]+b[1])/2);
      const ramp=mid(map.relief.connectors.find(link=>link.kind==='ramp').axis);
      const prop=id=>{
        const {x,y}=map.objects.find(obj=>obj.id===id);
        return {x:x*map.cell,y:y*map.cell};
      };
      const sectors=Object.fromEntries([[.23,.26],[.72,.26],[.23,.74],[.72,.74]].map(([x,y],i)=>
        ['sector-'+(i+1),{x:x*map.width*map.cell,y:y*map.height*map.cell}]));
      return {entry:p.inverse(288,762),bridge:mid([map.decks[0].start,map.decks[0].end]), shrine:point('marker-4'),
        cart:point('cart'), cliff:mid(map.relief.connectors.find(link=>link.kind==='stairs').axis),
        lower:mid([map.decks[1].start,map.decks[1].end]),ramp,pine:prop('wood-1-3'),
        grove:prop('wood-0-1'),rock:prop('산길 전석'),...sectors};
    }""")
    for view in views:
        at = points[view.removesuffix("-far").removesuffix("-close")]
        previous = probe.frame(page, at["x"], at["y"], view.endswith("-far"))
        if view.endswith("-close"):
            page.evaluate("""()=>{
              const scene=HonroApp.scene;
              scene.placeCamera(scene.cx,scene.cy,2.65);
            }""")
        page.wait_for_function("n=>HonroApp.scene.worldStats.frame>=n+4", arg=previous["frame"])
        page.wait_for_timeout(220)
        page.screenshot(path=output / f"{title}-{view}.jpg", quality=94, animations="disabled")
        state[view] = page.evaluate("""()=>{const s=HonroApp.scene;
          return {...s.worldStats,cx:s.cx,cy:s.cy,zoom:s.zoomLevel,round:HonroApp.engine.b.round};}""")
    if stress:
        probe.camera(page, far=True)
        for count in (24, 48):
            page.evaluate("args=>m15Bench.roster(...args)", [count, 1 if count == 24 else 48])
            page.wait_for_function("n=>HonroApp.scene.worldStats.actors===n", arg=count)
            page.wait_for_timeout(420)
            state[f"load-{count}"] = page.evaluate("HonroApp.scene.worldStats")
            # The roster probe owns the cloned fixture, so use a fresh context for the next size.
            if count == 24:
                context.close()
                context, page, problems = probe.chapter(browser, url, viewport, 1)
                errors.extend(problems)
                probe.camera(page, far=True)
    context.close()
    assert not errors, errors
    return state


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True)
    parser.add_argument("--browser", default=os.environ.get("CHROMIUM"), type=Path, required=False)
    parser.add_argument("--out", required=True, type=Path)
    parser.add_argument("--probe", type=Path, default=HERE.parent / "m15b-local" / "bench.py")
    parser.add_argument("--variant", nargs="+", default=["default"])
    parser.add_argument("--views", nargs="+", default=["entry", "bridge", "bridge-far", "cliff", "shrine", "cart"])
    parser.add_argument("--viewport", default="1180x760")
    parser.add_argument("--stress", action="store_true")
    args = parser.parse_args()
    if args.browser is None:
        parser.error("Pass --browser or set CHROMIUM to the desktop Chrome executable")
    args.out.mkdir(parents=True, exist_ok=True)
    probe = read_probe(args.probe, capture_entry=True)
    width, height = map(int, args.viewport.split("x"))
    viewport = {"width": width, "height": height}
    results = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.browser, headless=False)
        for variant in args.variant:
            print(variant, flush=True)
            title = variant.partition("=")[0]
            results[title] = capture(probe, browser, args.base, variant, args.out, args.views, viewport, args.stress)
            (args.out / "views.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
        browser.close()


if __name__ == "__main__":
    main()
