"""One real browser edit, JSON reload, GLB parity, reset and legacy isolation."""

import os, sys, pathlib, json, hashlib, subprocess, tempfile
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
base = sys.argv[1].rstrip("/") + "/topview/face-editor/?hero=hwigyeom"
expected = (root / "topview/assets/characters3d/hwigyeom.glb").read_bytes()
out = root / "_local/hwigyeom"
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROME_BIN", "/usr/bin/google-chrome"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--no-sandbox"],
    )
    page = browser.new_page(
        accept_downloads=True, viewport={"width": 1440, "height": 950}
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    stage = page.locator("#stage")

    def ready():
        page.wait_for_selector(
            '#stage[data-character="hwigyeom"][data-drawn-generation]', timeout=40000
        )
        page.wait_for_function(
            "document.querySelector('#stage').getAttribute('aria-busy')==='false'"
        )

    def download(key):
        with page.expect_download(timeout=20000) as event:
            page.locator(key).click()
        return pathlib.Path(event.value.path()).read_bytes()

    def slider(group, control, value):
        page.locator("#group").select_option(group)
        el = page.locator("#slider-" + control)
        rev = int(stage.get_attribute("data-drawn-revision"))
        el.evaluate(
            """(el,n)=>{el.value=n;for(let type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}))}""",
            value,
        )
        page.wait_for_function(
            'rev=>Number(document.querySelector("#stage").dataset.drawnRevision)>rev',
            arg=rev,
        )
        assert abs(float(el.input_value()) - value) < 1e-5

    def load(name, data):
        page.locator("#file-input").set_input_files(
            {"name": name, "mimeType": "application/json", "buffer": data}
        )

    page.goto(base, wait_until="domcontentloaded")
    try:
        ready()
        assert "인게임" in page.locator("#model-version").inner_text()
        page.locator(".files-panel summary").click()
        page.wait_for_function(
            "document.querySelector('#reference').naturalWidth===1024"
        )
        page.locator(".files-panel summary").click()
        assert download("#save-glb") == expected
        before = page.locator("#canvas").screenshot()
        (out / "default.png").write_bytes(before)
        for args in [
            ("eye", "eyeOpeningHeight", 0.55),
            ("brow", "browAngle", -0.48),
            ("brow", "beardDensity", -0.72),
            ("brow", "beardWidth", 0.56),
            ("hair", "sideburnLength", -0.52),
            ("hair", "napeLength", 0.62),
            ("face", "jawWidth", 0.6),
        ]:
            slider(*args)
        assert before != page.locator("#canvas").screenshot()
        edited = download("#save-glb")
        assert edited != expected
        saved = download("#save")
        draft = json.loads(saved)
        assert draft["sessions"]["hwigyeom"]["parameters"]["napeLength"] == 0.62
        (out / "edited.json").write_bytes(saved)
        (out / "edited.glb").write_bytes(edited)
        page.locator("#group").select_option("all")
        page.locator("#reset").click()
        assert download("#save-glb") == expected
        load("roundtrip.json", saved)
        page.wait_for_function(
            'document.querySelector("#feedback").textContent.includes("roundtrip.json")'
        )
        ready()
        assert download("#save-glb") == edited
        assert json.loads(download("#save")) == draft
        page.reload(wait_until="domcontentloaded")
        ready()
        assert download("#save-glb") == edited
        page.goto(base + "&hwigyeom=mint1", wait_until="domcontentloaded")
        ready()
        assert "이전 1차" in page.locator("#model-version").inner_text()
        prior = (
            root / "topview/face-editor/candidates/hwigyeom-mint-1.glb"
        ).read_bytes()
        assert download("#save-glb") == prior
        slider("face", "jawWidth", 0.31)
        first_json = download("#save")
        first_glb = download("#save-glb")
        assert first_glb != prior
        page.reload(wait_until="domcontentloaded")
        ready()
        assert download("#save-glb") == first_glb
        page.goto(base, wait_until="domcontentloaded")
        ready()
        load("mint1.json", first_json)
        page.wait_for_function(
            'document.querySelector("#feedback").textContent.includes("불러오지 못했습니다")'
        )
        assert download("#save-glb") == edited
        page.goto(base + "&hwigyeom=legacy", wait_until="domcontentloaded")
        ready()
        assert "이전 R3" in page.locator("#model-version").inner_text()
        old = download("#save")
        page.goto(base, wait_until="domcontentloaded")
        ready()
        load("old.json", old)
        page.wait_for_function(
            'document.querySelector("#feedback").textContent.includes("불러오지 못했습니다")'
        )
        assert download("#save-glb") == edited
        assert not errors, errors
        with tempfile.TemporaryDirectory() as work:
            cli = pathlib.Path(work) / "baked"
            subprocess.run(
                [
                    "node",
                    "tools/character-pipeline/bake-character.mjs",
                    out / "edited.json",
                    "--output",
                    cli,
                    "--hero",
                    "hwigyeom",
                ],
                cwd=root,
                check=True,
            )
            assert (cli / "hwigyeom/hwigyeom.glb").read_bytes() == edited
        print(
            "HCE browser/CLI PASS",
            hashlib.sha256(expected).hexdigest(),
            hashlib.sha256(edited).hexdigest(),
        )
    except Exception:
        print(errors, page.locator("body").inner_text()[:900])
        raise
    finally:
        browser.close()
