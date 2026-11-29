"""Take a short CDP trace to distinguish GC from large frame stalls."""
import argparse
from collections import Counter
import json
from pathlib import Path
import shutil
import time

from playwright.sync_api import sync_playwright
from benchmark import BASE_FLAGS, SW_FLAGS, HISTORIC_FLAGS, MEASURE, recover_context, server


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    args=parser.parse_args();args.output.mkdir(parents=True,exist_ok=True)
    http=server()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=BASE_FLAGS+SW_FLAGS+HISTORIC_FLAGS)
            ctx,page,errors=recover_context(browser,f'http://127.0.0.1:{http.server_port}/?characterPerf=balanced')
            page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
            page.evaluate("()=>HonroTopview.characterBench.set({count:24,clip:'Walk'})")
            page.wait_for_function("HonroTopview.characterBench.atlas.lastStats.count===24")
            cdp=ctx.new_cdp_session(page)
            events=[];completed=[]
            cdp.on('Tracing.dataCollected',lambda event:events.extend(event['value']))
            cdp.on('Tracing.tracingComplete',lambda event:completed.append(event))
            cdp.send('Tracing.start',{'categories':'devtools.timeline,v8,disabled-by-default-v8.gc','transferMode':'ReportEvents'})
            data=page.evaluate(MEASURE,[4200,1150,20])
            cdp.send('Tracing.end')
            deadline=time.monotonic()+10
            while not completed and time.monotonic()<deadline:
                page.wait_for_timeout(50)
            assert completed and not errors,errors
            mm=[e for e in events if e.get('name') in ('MinorGC','MajorGC') and e.get('ph')=='X']
            summary=dict(events=len(events),gc=Counter(e['name'] for e in mm),gcMs=sum(e.get('dur',0) for e in mm)/1000,
                         maxGcMs=max((e.get('dur',0) for e in mm),default=0)/1000,
                         heapBytes=[data['heapBefore'],data['heapAfter']],longTasks=data['long'],frameMs=data['intervals'])
            (args.output/'gc.json').write_text(json.dumps(summary,indent=2)+'\n')
            (args.output/'trace.json').write_text(json.dumps({'traceEvents':events})+'\n')
            print({k:v for k,v in summary.items() if k not in ('frameMs','longTasks')})
            ctx.close();browser.close()
    finally:
        http.shutdown()


if __name__=='__main__':
    main()
