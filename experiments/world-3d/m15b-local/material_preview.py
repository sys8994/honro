"""View 512px material substitutions without writing into the game or its assets."""

import argparse
from io import BytesIO
from pathlib import Path
import re

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

from bench import HERE, enter_chapter, frame, ready, upper_bridge


SLOTS = {"forest": "pine-litter", "track": "packed-earth", "granite": "weathered-rock"}
MATERIAL_URL = re.compile(r"/topview/assets/world3d/materials/(forest|track|granite)-(color|normal|rough)\.webp$")


def fields(browser, base, substitute):
    context = browser.new_context(viewport={"width": 1180, "height": 760}, device_scale_factor=1)
    page = context.new_page()
    substitutions = set()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def route_map(route):
        slot, role = MATERIAL_URL.search(route.request.url).groups()
        path = HERE / "materials/runtime" / SLOTS[slot] / "512" / f"{role}.webp"
        substitutions.add((slot, role))
        route.fulfill(path=path, content_type="image/webp")

    if substitute:
        page.route(MATERIAL_URL, route_map)
    page.goto(base, wait_until="domcontentloaded")
    enter_chapter(page)
    ready(page)
    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
    assert page.evaluate("HonroApp.scene.world3d")
    views = {
        "Forest road": page.evaluate("HonroTopview.space.point('cart')"),
        "Granite cut": page.evaluate("""()=>{
            const [a,b]=HonroTopview.space.map.relief.connectors.find(m=>m.kind==='ramp').axis;
            return HonroTopview.projection.inverse((a[0]+b[0])/2,(a[1]+b[1])/2);
        }"""),
        "Upper bridge (far)": upper_bridge(page),
    }
    images = []
    for label, point in views.items():
        view = frame(page, point["x"], point["y"], label.endswith("(far)"))
        page.wait_for_function("n=>HonroApp.scene.worldStats.frame>=n+4", arg=view["frame"])
        data = page.locator(".tv-world3d").screenshot()
        images.append((label, Image.open(BytesIO(data)).convert("RGB")))
    if substitute:
        assert len(substitutions) == 9, substitutions
    assert not errors, errors
    context.close()
    return images


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("--base", required=True)
    arg.add_argument("--browser", type=Path, required=True)
    arg.add_argument("--out", type=Path, required=True)
    options = arg.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=options.browser)
        before = fields(browser, options.base, substitute=False)
        after = fields(browser, options.base, substitute=True)
        browser.close()
    width, height = before[0][1].size
    board = Image.new("RGB", (2 * width, len(before) * (height + 30)), "#15201d")
    draw = ImageDraw.Draw(board)
    for index, ((label, original), (_, candidate)) in enumerate(zip(before, after)):
        y = index * (height + 30)
        draw.text((12, y + 6), f"{label} | M1.5", fill="white", font_size=17)
        draw.text((width + 12, y + 6), f"{label} | 512 px candidates", fill="white", font_size=17)
        board.paste(original, (0, y + 30))
        board.paste(candidate, (width, y + 30))
    options.out.parent.mkdir(parents=True, exist_ok=True)
    board.save(options.out, quality=89, optimize=True)


if __name__ == "__main__":
    main()
