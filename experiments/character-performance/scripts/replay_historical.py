"""Replay the earlier published 24-walk case with each compositor and its original assets."""
import argparse
import importlib.util
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OLD=ROOT.parent/'party-3d-live'
spec=importlib.util.spec_from_file_location('old_benchmark',OLD/'scripts/benchmark.py')
old=importlib.util.module_from_spec(spec)
spec.loader.exec_module(old)

ADAPTER='''  if (mode==='webgl-live'&&new URL(location.href).searchParams.has('replayP1')) {
    const {loadWorkerAtlas}=await import('/topview/characters/mailbox.mjs');
    const manifest=Object.fromEntries(names.map(name=>[name,{clips:common.durations[name]}]));
    const source=await loadWorkerAtlas(new URL('lod/',base),manifest,{path:'retained',pace:true,budget:true,
      shareSkin:true,specialize:true,profile:true,projection:{ppm:common.ppm,sine:common.sine}});
    engine={draw(units,zoom){
      source.draw(units.map(u=>({id:u.id,kind:u.partyKind,clip:u.partyClip,phase:u.partyPhase,yaw:u.partyYaw,active:false})),
        new Set(units.map(u=>u.id)),zoom,performance.now()/1000);
    },paint(ctx,u,x,y){
      const entry=source.entries.get(u.id);if(entry)source.paint(ctx,entry,x,y);
    },get serial(){return source.serial;},stats(){
      const s=source.stats();return {...s,renderer:s.device.renderer,renderMs:s.submitMs,copyMs:s.publishMs,pixel:160};
    }};
  }
'''


def replay(output):
    with TemporaryDirectory(prefix='honro-historical-') as work:
        overlay=Path(work)/'overlay'
        shutil.copytree(OLD/'overlay',overlay,symlinks=True)
        script=overlay/'topview/src/party-live.mjs'
        content=script.read_text()
        entry='  if (opt.models) {'
        assert content.count(entry)==1
        script.write_text(content.replace(entry,ADAPTER+'  else if (opt.models) {'))
        server=old.server(overlay)
        report=dict(viewport=old.VIEW,dpr=1,flags=old.FLAGS,runs=[])
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=old.FLAGS)
                report['chromium']=browser.version
                for version,query in [('historic-sync',''),('historic-p1','&replayP1=1')]:
                    ctx,page,errors=old.recover_context(browser,f'http://127.0.0.1:{server.server_port}/?partyRender=webgl-live{query}')
                    page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
                    old.study(page,24,'Walk')
                    page.wait_for_function('HonroPartyStudy.stats().serial>0')
                    for rep in range(3):
                        sample=page.evaluate(old.MEASURE,[3200,1100,24]);stats=sample['stats']
                        assert sample['visible']==24 and stats['count']==24 and stats['triangles']==182898 and not stats.get('error'),stats
                        report['runs'].append(dict(mode=version,count=24,rep=rep+1,**sample))
                        (output/'raw.json').write_text(json.dumps(report,indent=2)+'\n')
                        print(version,rep+1,round(1000*sample['rendered']/sample['wall'],2),
                              round(1000*sample['actorPoses']/sample['wall'],2),flush=True)
                    assert not errors,errors
                    ctx.close()
                browser.close()
        finally:
            server.shutdown()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    replay(args.output)


if __name__=='__main__':
    main()
