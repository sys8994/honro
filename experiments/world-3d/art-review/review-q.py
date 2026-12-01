"""Compare the Yeonmok lantern and effect shapes using the existing Radeon probe."""
import argparse
import io
import json
import subprocess
from pathlib import Path
from urllib.parse import urlencode

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
from review import HERE, read_probe

CASES = {
    "before": {"artq": "0"},
    "emissive": {"artqLamp": "emissive"},
    "decal": {"artqLamp": "decal"},
    "spot": {"artqLamp": "spot"},
    "shadow": {"artqLamp": "shadow"},
    "legacy-fx": {"artqFx": "legacy", "artqLamp": "shadow"},
}
VIEWS = (("thunder", 1.34, False), ("fire", 5.38, False), ("frost", 8.96, True))
SIZE = {"width": 1180, "height": 760}


def stand_near_lantern(page, focus):
    """An isolated save places the native lead on existing support near the lamp."""
    return page.evaluate("""p=>{
      const {engine}=HonroApp,u=engine.active,space=HonroTopview.space;
      const foot=space.free({x:p.x+105,y:p.y+144},u.r,null);
      if(!foot)throw Error('No legal actor support close to the lantern.');
      Object.assign(u,{x:foot.x,y:foot.y+u.h/2,tvPath:[]});
      return engine.actorWorld(u);
    }""", focus)


def record(page, focus, path):
    """Shoot frames at explicit effect ages while playing the native camera path."""
    page.emulate_media(reduced_motion="no-preference")
    for i in range(60):
        phase, n=divmod(i,20)
        age=phase*3.8+.80+n/12
        rotate=phase==2
        page.evaluate("""([x,y,age,z])=>new Promise(resolve=>{
          const s=HonroApp.scene;
          s.centerAt(x,y,true);
          s.manual=true;
          s.placeCamera(s.cx,s.cy,z);
          s.art5Preview.seek(age);
          requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
        })""", [focus["x"],focus["y"],age,1.70-.544*n/19 if rotate else 1.70])
        page.screenshot(path=path/f"{i:03}.jpg",quality=91)


def capture(args, probe, browser, mode):
    base = args.baseline if mode=="before" else args.base
    params = {"look":"night", "art5":"local", "art5Ui":"0", **CASES[mode]}
    context, page, errors = probe.chapter(browser, base+"?"+urlencode(params), SIZE, 1)
    page.on("console",lambda line: errors.append(line.text) if "Shader Error" in line.text else None)
    page.emulate_media(reduced_motion="reduce")
    for selector in ("#turn-banner","#equipment-acquired"):
        page.locator(selector).wait_for(state="hidden",timeout=12000)
    page.evaluate("()=>{const s=HonroApp.scene;s.storyTween=s.storyFrame=s.goalFocus=null;}")
    focus=page.evaluate("HonroApp.scene.art5Preview.focus")
    foot=stand_near_lantern(page, focus)
    rows={}
    views=(("lantern",.50,False),("lantern-far",.50,True))+(() if args.light_only else VIEWS)
    for name, time, far in views:
        old=probe.frame(page,focus["x"],focus["y"],far)
        page.evaluate("t=>HonroApp.scene.art5Preview.seek(t)",time)
        page.wait_for_function("n=>HonroApp.scene.worldStats.frame>=n+6", arg=old["frame"])
        page.screenshot(path=args.out/f"{mode}-{name}.png")
        rows[name]=page.evaluate("""()=>{const s=HonroApp.scene;
          const {active}=HonroApp.engine;
          return {...s.worldStats,cx:s.cx,cy:s.cy,zoom:s.zoomLevel,
            actor:s.screenPoint(active.x,active.y-active.h/2),
            preview:s.art5Preview.report()};
        }""")
        rows[name]["actorWorld"]=foot
    if args.ffmpeg and mode in ("before","shadow"):
        path=args.out/mode
        path.mkdir(exist_ok=True)
        record(page, focus, path)
    assert not errors,errors
    context.close()
    return rows


def join_video(output, ffmpeg):
    """Encode a short matched split view with the Playwright FFmpeg or a system FFmpeg."""
    cmd=[str(ffmpeg),"-hide_banner","-loglevel","error","-y","-f","image2pipe","-c:v","mjpeg",
         "-framerate","12","-i","pipe:0","-an","-c:v","libvpx","-pix_fmt","yuv420p",
         "-crf","12","-b:v","1600k",str(output/"artq-lantern-motion.webm")]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as process:
        for i in range(60):
            board=Image.new("RGB",(1180,416),"#1a2228")
            draw=ImageDraw.Draw(board)
            effect=("Thunder / night","Fire / night","Frost / zoom out")[i//20]
            for x,mode,title in ((0,"before","ART-5"),(590,"shadow","ART-Q")):
                draw.text((x+12,11),f"{title}  |  {effect}",fill="#eee4d8")
                with Image.open(output/mode/f"{i:03}.jpg") as source:
                    board.paste(source.resize((590,380),Image.Resampling.LANCZOS),(x,31))
            encoded=io.BytesIO()
            board.save(encoded,format="JPEG",quality=96,subsampling=0)
            process.stdin.write(encoded.getvalue())
        process.stdin.close()
        assert process.wait()==0,"WebM encoding failed"


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base",required=True)
    parser.add_argument("--baseline",required=True)
    parser.add_argument("--browser",required=True,type=Path)
    parser.add_argument("--probe",type=Path,default=HERE.parent/"m15b-local"/"bench.py")
    parser.add_argument("--out",required=True,type=Path)
    parser.add_argument("--modes",nargs="+",choices=CASES,default=[mode for mode in CASES if mode!="legacy-fx"])
    parser.add_argument("--light-only",action="store_true")
    parser.add_argument("--ffmpeg",type=Path)
    args=parser.parse_args()
    if args.ffmpeg and not {"before","shadow"}.issubset(args.modes):
        parser.error("--ffmpeg needs both before and shadow comparison modes")
    args.out.mkdir(parents=True,exist_ok=True)
    probe=read_probe(args.probe, capture_entry=True)
    results={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.browser,headless=False)
        for mode in args.modes:
            results[mode]=capture(args,probe,browser,mode)
            (args.out/"comparison.json").write_text(json.dumps(results,indent=2)+"\n",encoding="utf-8")
            print(mode,{k:(row["zoom"],row["actors"],row.get("artLamp")) for k,row in results[mode].items()},flush=True)
        browser.close()
    if args.ffmpeg:
        join_video(args.out,args.ffmpeg)


if __name__=="__main__":
    main()
