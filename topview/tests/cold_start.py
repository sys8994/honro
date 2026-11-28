"""Cold public-entry trace. The battle milestone is the native engine mount, not texture idle."""
import argparse
import json
import os
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from native_entry import enter_chapter

parser = argparse.ArgumentParser()
parser.add_argument('--base', required=True)
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--runs', type=int, default=3)
parser.add_argument('--mobile', action='store_true')
parser.add_argument('--baseline', action='store_true', help='Record an older build without the Act I loading gates.')
args = parser.parse_args()
assert args.runs > 0
policy = dict(offline=False, latency=40, downloadThroughput=4*1024*1024, uploadThroughput=1024*1024)
results = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'), args=['--no-sandbox'])
    for _ in range(args.runs):
        context = browser.new_context(viewport={'width': 844 if args.mobile else 1080, 'height': 480 if args.mobile else 650},
                                      is_mobile=args.mobile, has_touch=args.mobile)
        page = context.new_page()
        client = context.new_cdp_session(page)
        client.send('Network.enable')
        client.send('Network.setCacheDisabled', {'cacheDisabled': True})
        client.send('Network.emulateNetworkConditions', policy)
        started, errors = [], []
        client.on('Network.requestWillBeSent', lambda v: started.append(urlsplit(v['request']['url']).path))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("""performance.setResourceTimingBufferSize(3000);
            new MutationObserver(()=>{
              if(!window.coldTitleReady && document.documentElement?.dataset.honroReady==='true')
                window.coldTitleReady=performance.now();
            }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-honro-ready']});""")
        page.goto(args.base, wait_until='commit')
        page.wait_for_function("window.coldTitleReady && window.HonroApp", timeout=90000)
        def snapshot(title=False):
            return page.evaluate("""title=>{
              const r=performance.getEntriesByType('resource');
              return {ms: Math.round(title?window.coldTitleReady:performance.now()),requests:r.length,
                      encodedBytes:r.reduce((n,e)=>n+e.encodedBodySize,0)};
            }""", title)
        row = {'title': snapshot(True)}
        row['fieldRequestsBeforeTitle'] = [s for s in started if '/topview/assets/' in s or '/topview/data/' in s or '/web/data/chapter-' in s]
        row['laterCampaignPackets'] = [s for s in started if any(x in s for x in ['HONRO_ACT2_COMPACT_PACKAGES', 'HONRO_STAGE11_COMPACT_DATA', 'HONRO_SPLIT_V1'])]
        enter_chapter(page, args.mobile)
        row['field'] = snapshot()
        row['partySheets'] = sorted(set(s.rsplit('/',1)[1] for s in started if '/actors/party-' in s))
        row['errors'] = errors
        results.append(row)
        print('title', row['title'], 'field', row['field'], flush=True)
        context.close()
    browser.close()
report = {'url': args.base, 'cache':'disabled; fresh profile per run', 'network':policy, 'device':'touch emulation' if args.mobile else 'desktop',
          'runs':results, 'median':{stage:{k: int(median(r[stage][k] for r in results)) for k in results[0][stage]} for stage in ['title','field']}}
args.out.parent.mkdir(parents=True,exist_ok=True)
args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
assert all(not r['errors'] for r in results)
if not args.baseline:
    assert all(not r['fieldRequestsBeforeTitle'] and not r['laterCampaignPackets'] and r['partySheets']==['party-seolo.webp'] for r in results)
