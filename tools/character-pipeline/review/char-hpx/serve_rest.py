import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

parser=argparse.ArgumentParser()
parser.add_argument('root', type=Path)
parser.add_argument('port', type=int)
parser.add_argument('--baseline')
args=parser.parse_args()
os.chdir(args.root)
module='topview/src/ui2-rest.mjs'
fixed=subprocess.check_output(['git','show',f'{args.baseline}:{module}']).decode() if args.baseline else None

def instrument(source):
    stage='''
      const trace=globalThis.__charHpxRest;
      const layers=trace&&site.seated?{at:performance.now(),time,current,kind:entry.kind,before:trace.pose(entry)}:null;
      if(layers){trace.actor=entry;trace.seat=layout.tavernDaybed;}
'''
    source=source.replace('      if(departure&&actor===active.get(\'archer\'))continue;','      if(departure&&actor===active.get(\'archer\'))continue;'+stage,1)
    source=source.replace("      const beat=reduced.matches?0:Math.sin", "      if(layers)layers.base=trace.pose(entry);\n      const beat=reduced.matches?0:Math.sin",1)
    source=source.replace('      const selected=mode===\'maintenance\'', "      if(layers){layers.beat=beat;layers.sample=entry.sample?.phase;layers.after=trace.pose(entry);layers.pelvis=entry.rig.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3()).toArray();trace.frames.push(layers);}\n      const selected=mode==='maintenance'",1)
    assert 'trace.frames.push' in source
    return source.encode()

class Server(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path=='/'+module:
            data=instrument(fixed or Path(module).read_text())
            self.send_response(200)
            self.send_header('Content-Type','text/javascript')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()

ThreadingHTTPServer(('127.0.0.1',args.port),Server).serve_forever()
