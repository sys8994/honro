import argparse,json
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('--port',type=int,required=True);p.add_argument('--out',type=Path,required=True)
p.add_argument('--small',action='store_true')
args=p.parse_args();args.out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-angle=d3d11','--disable-gpu-shader-disk-cache'])
    ctx=b.new_context(viewport={'width':1180,'height':760})
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{args.port}/topview/world3d.html?shake=0',wait_until='domcontentloaded')
    page.locator('.honro-title [data-action=training]').click(timeout=60000)
    page.wait_for_function('HonroApp.scene?.worldStats.frame>1',timeout=65000)
    page.locator('[data-training-action=apply]').click()
    for path in ['topview/tests/world3d-vfx.js','topview/tests/world3d-stake-profile.js']:
        page.evaluate(Path(path).read_text(encoding='utf8'))
    cdp=ctx.new_cdp_session(page);report={}
    for group in ((48,) if args.small else (7,24,48)):
        for state in (('multi',) if args.small else ('none','wait','active','edge','multi')):
            profiling=group==48 and state=='multi'
            if profiling:
                cdp.send('Profiler.enable');cdp.send('Profiler.setSamplingInterval',{'interval':750});cdp.send('Profiler.start')
            row=page.evaluate('o=>q2StakeBench(...o)',[group,state])
            if profiling:
                profile=cdp.send('Profiler.stop')['profile']
                (args.out/'stake-multi.cpuprofile').write_text(json.dumps(profile,separators=(',',':')),encoding='utf8')
            if state in ('wait','active','multi'):
                page.screenshot(path=args.out/f'{group}-{state}.jpg',type='jpeg',quality=85)
            def q(k):
                values=sorted(f[k] for f in row['frames']);return round(values[int(len(values)*.95)-1],3)
            print(group,state,q('physics'),q('render'),q('interval'),row['peak'],row['frames'][10]['tickCalls'],flush=True)
            report[f'{group}-{state}']=row
            (args.out/'receipt.json').write_text(json.dumps(report,separators=(',',':')),encoding='utf8')
    assert not errors,errors
