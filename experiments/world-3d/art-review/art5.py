"""Capture matched native-camera ART-4/5 comparisons with the existing Radeon probe."""
import argparse
import io
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from review import HERE, read_probe


SCENES = {
    "bridge": ("night", (("near", 1.34, False), ("far", 1.34, True),
                         ("fire", 5.18, False), ("frost", 8.96, False))),
    "entry": ("cave", (("near", 5.18, False), ("far", 8.96, True))),
    "occlusion": ("night", (("near", 1.38, False), ("far", 1.38, True))),
}


def url(base, mode, scene, look):
    query = {"look": look}
    if mode != "before":
        query.update(art5=mode, art5Scene=scene, art5Ui="0")
    return base + "?" + urlencode(query)


def capture(probe, browser, args, scene, mode, focus):
    look, views = SCENES[scene]
    base = args.baseline if mode == "before" else args.base
    ctx, page, errors = probe.chapter(browser, url(base, mode, scene, look),
                                      {"width": 1180, "height": 760}, 1)
    page.on("console", lambda message: errors.append(message.text) if "Shader Error" in message.text else None)
    page.emulate_media(reduced_motion="reduce")
    for selector in ("#turn-banner", "#equipment-acquired"):
        page.locator(selector).wait_for(state="hidden", timeout=12000)
    page.evaluate("()=>{const s=HonroApp.scene;s.storyTween=s.storyFrame=s.goalFocus=null;}")
    if mode != "before":
        current = page.evaluate("HonroApp.scene.art5Preview.focus")
        assert focus is None or focus == current, (current, focus)
        focus = current
    else:
        assert page.evaluate("!HonroApp.scene.art5Preview")
    records = {}
    for name, time, far in views[:2] if args.quick else views:
        sample = probe.frame(page, focus["x"], focus["y"], far)
        if mode != "before":
            page.evaluate("t=>HonroApp.scene.art5Preview.seek(t)",time)
        page.wait_for_function("n=>HonroApp.scene.worldStats.frame>=n+6",arg=sample["frame"])
        page.screenshot(path=args.out / f"{scene}-{mode}-{name}.png")
        records[name] = page.evaluate("""()=>{
          const s=HonroApp.scene, b=HonroApp.engine.b;
          return {...s.worldStats,x:s.cx,y:s.cy,zoom:s.zoomLevel,round:b.round,shot:b.shot,
            art5:s.art5Preview?.report()??null};
        }""")
    if scene == "occlusion" and mode != "before":
        for row in records.values():
            for key in ("coreOcclusion","impactOcclusion"):
                assert (row["art5"][key] or {}).get("surface")=="cliff", row["art5"]
    if args.ffmpeg and scene == "bridge" and mode in ("before","local"):
        page.emulate_media(reduced_motion="no-preference")
        page.evaluate("""([x,y]) => {
          const scene=HonroApp.scene;
          scene.centerAt(x,y,true);
          scene.manual=true;
          scene.placeCamera(scene.cx,scene.cy,1.7);
        }""",[focus["x"],focus["y"]])
        for i in range(60):
            section, tick=divmod(i,20)
            time=section*3.8+.78+tick/12
            page.evaluate("""([t,section,tick])=>new Promise(resolve=>{
              const s=HonroApp.scene;
              s.art5Preview?.seek(t);
              if(section===2)s.placeCamera(s.cx,s.cy,1.7-.52*tick/19);
              requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
            })""",[time,section,tick])
            page.screenshot(path=args.out/f"video-{mode}-{i:03}.jpg",quality=90)
    assert not errors, errors
    ctx.close()
    print(scene, mode, {name:(v["zoom"],v["actors"],v["art5"]) for name,v in records.items()}, flush=True)
    return focus, records


def join_video(output, ffmpeg):
    result=output/"art5-camera-comparison.webm"
    args=[str(ffmpeg),"-hide_banner","-loglevel","error","-y","-f","image2pipe","-c:v","mjpeg",
          "-framerate","12","-i","pipe:0","-an",
          "-c:v","libvpx","-pix_fmt","yuv420p","-crf","13","-b:v","1600k",str(result)]
    with subprocess.Popen(args,stdin=subprocess.PIPE) as proc:
        for i in range(60):
            frame=Image.new("RGB",(1180,416),"#1a2228")
            pen=ImageDraw.Draw(frame)
            title=("Thunder / base zoom","Fire / base zoom","Frost / zoom out")[i//20]
            for x,mode,label in ((0,"before","ART-4"),(590,"local","ART-5")):
                pen.text((x+10,11),f"{label}  |  {title}",fill="#f2efe7")
                with Image.open(output/f"video-{mode}-{i:03}.jpg") as source:
                    frame.paste(source.resize((590,380),Image.Resampling.LANCZOS),(x,31))
            encoded=io.BytesIO()
            frame.save(encoded, format="JPEG", quality=96, subsampling=0)
            proc.stdin.write(encoded.getvalue())
        proc.stdin.close()
        assert proc.wait()==0,"WebM encoding failed"


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--base",required=True)
    cli.add_argument("--baseline",required=True)
    cli.add_argument("--browser",required=True,type=Path)
    cli.add_argument("--probe",default=HERE.parent/"m15b-local"/"bench.py",type=Path)
    cli.add_argument("--out",required=True,type=Path)
    cli.add_argument("--scenes",nargs="+",choices=SCENES,default=list(SCENES))
    cli.add_argument("--variants",nargs="+",choices=["local","emissive","halo","before"],default=["local","before"])
    cli.add_argument("--quick",action="store_true")
    cli.add_argument("--ffmpeg",type=Path,help="Also record a five-second matched camera WebM")
    args=cli.parse_args()
    if args.ffmpeg and not ("bridge" in args.scenes and {"before","local"}<=set(args.variants)):
        cli.error("--ffmpeg needs the bridge scene and the local and before variants")
    args.out.mkdir(parents=True,exist_ok=True)
    probe=read_probe(args.probe, capture_entry=True)
    results={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.browser,headless=False)
        for name in args.scenes:
            focus,results[name]=None,{}
            for mode in args.variants:
                focus,results[name][mode]=capture(probe,browser,args,name,mode,focus)
            if "before" in results[name]:
                for variant in args.variants:
                    for view, data in results[name][variant].items():
                        reference=results[name]["before"][view]
                        for key in ("x","y","zoom","actors","round","shot","width","height","lookProfile"):
                            assert data[key]==reference[key],(name,variant,view,key,data[key],reference[key])
            (args.out/"matched-views.json").write_text(json.dumps(results,indent=2)+"\n",encoding="utf-8")
        browser.close()
    if args.ffmpeg:
        join_video(args.out,args.ffmpeg)


if __name__=="__main__":
    main()
