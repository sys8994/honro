import base64
from concurrent.futures import ThreadPoolExecutor
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from os import environ
from pathlib import Path
import subprocess
from threading import Thread
from urllib.parse import urlsplit
import sys

from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent.resolve()
ROOT = Path(environ.get('HONRO_CAPTURE_ROOT', '/workspace/honro-q3'))
OVERLAY = Path(environ['HONRO_CAPTURE_OVERLAY']) if 'HONRO_CAPTURE_OVERLAY' in environ else None
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True,exist_ok=True)
PAGE = b"""<!doctype html><meta charset=utf-8><script type=module>
import {stage} from '/actor.mjs';
try {
 const s=await stage('current');
 window.capture=(spec)=>{
  const {canvas,...info}=s.capture(spec);
  return {...info,png:canvas.toDataURL().split(',')[1]};
 };
} catch(e) {window.error=e.stack;}
</script>"""

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path != "/":
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type","text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(PAGE)
    def translate_path(self,p):
        p=urlsplit(p).path
        if p=="/actor.mjs":
            return str(HERE/'actor.mjs')
        if not p.startswith("/current/topview/"):
            return str(HERE/"missing")
        relative = p.removeprefix("/current/")
        if OVERLAY and (OVERLAY / relative).is_file():
            return str(OVERLAY / relative)
        return str(ROOT / relative)
    def log_message(self,*args):
        pass

def shot(page, **spec):
    payload=page.evaluate("spec=>window.capture(spec)",spec)
    png=base64.b64decode(payload.pop('png'))
    return png,payload

def capture(url):
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=environ.get('CHROMIUM', '/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
        page=browser.new_page()
        page.goto(url)
        page.wait_for_function("typeof window.capture === 'function' || !!window.error",timeout=80000)
        error=page.evaluate('window.error')
        if error: raise ValueError(error)
        st={}
        views=[('retarget-level',0,True),('runtime-low',-20,False),('runtime-level',0,False),('runtime-mid',25,False),
               ('runtime-up',40,False),('runtime-steep',60,False),('runtime-75',75,False),('runtime-80',80,False)]
        for label,pitch,raw in views:
            for yaw in (-72,65):
                name=f'{label}-{yaw:+}'
                png,receipt=shot(page,width=1000,height=940,pitch=pitch,clip='Hold',phase=.42,
                    reset=True,yaw=yaw,distance=4,centerHeight=1.05,viewPitch=8,raw=raw)
                (OUT/f'{name}.png').write_bytes(png)
                st[name]=receipt
                print(name,flush=True)
        (OUT/'aim-measures.json').write_text(json.dumps(st,indent=2))
        if '--stills-only' in sys.argv: return
        for label,raw in [('retarget-1x',True),('renderer-1x',False)]:
            outfile=OUT/f'{label}.mp4'
            cmd=['ffmpeg','-y','-loglevel','error','-threads','2','-f','image2pipe','-framerate','24','-vcodec','png','-i','-',
                '-c:v','libx264','-crf','19','-threads','2','-pix_fmt','yuv420p','-movflags','faststart',str(outfile)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as ff:
                for i in range(234):
                    png,_=shot(page,width=760,height=720,sequence='archery',time=i/24,reset=i==0,yaw=-72,
                               distance=3.75,centerHeight=.98,viewPitch=8,raw=raw)
                    ff.stdin.write(png)
                ff.stdin.close()
                if ff.wait(): raise RuntimeError(f"Failed to encode {outfile}")
            print(label,flush=True)

with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    capture(f'http://127.0.0.1:{server.server_port}/')
