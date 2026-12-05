"""Prepare or run isolated SOFTWARE functional native05/08/F5 observations.

No normal-speed, GPU hardware, final visual or audio acceptance is possible from
this runner. --timeout-scale only expands wall-clock observation budgets. The
browser uses DPR1 and the actual product quality settings. Storage input must
be an unedited export from a real isolated debug UI run; it is never authored.
"""
import argparse
import hashlib
import importlib.util
import json
import math
import os
from pathlib import Path
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[2]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--storage-state',type=Path)
parser.add_argument('--base',default='http://localhost:3000/')
parser.add_argument('--stage',type=int,choices=[5,8],required=True)
parser.add_argument('--mode',choices=['campaign','editor'],required=True)
parser.add_argument('--out',type=Path,required=True)
parser.add_argument('--timeout-scale',type=float,default=1)
parser.add_argument('--screenshots',action='store_true')
parser.add_argument('--check-only',action='store_true',help='Preflight only; never starts Playwright driver/browser/GPU')
args=parser.parse_args()
if not math.isfinite(args.timeout_scale) or args.timeout_scale<=0:parser.error('timeout-scale must be finite and positive')
args.out.mkdir(parents=True,exist_ok=True)
spec=importlib.util.spec_from_file_location('native_software_smoke',Path(__file__).with_name('native05_08_f5_smoke_software.py'))
smoke=importlib.util.module_from_spec(spec);spec.loader.exec_module(smoke)
smoke.configure(args)
preflight=smoke.preflight(args)
executable=Path(os.environ.get('CHROMIUM','/usr/bin/chromium'))
if not executable.is_file():raise RuntimeError('Required existing Chromium executable is missing: '+str(executable)+'; no dependency is installed automatically')
input_hash=None
origins=[]
if args.storage_state:
    if not args.storage_state.is_file():raise RuntimeError('Actual storage export is missing: '+str(args.storage_state))
    storage=json.loads(args.storage_state.read_text())
    if not isinstance(storage.get('origins'),list):raise RuntimeError('Storage input is not a Playwright storage_state export')
    origins=[row.get('origin') for row in storage['origins']]
    base_url=urlsplit(args.base);base_origin=base_url.scheme+'://'+base_url.netloc
    if base_origin not in origins:raise RuntimeError('Base origin does not match the actual storage export; do not rewrite storage origins')
    input_hash=hashlib.sha256(args.storage_state.read_bytes()).hexdigest()
prepared=smoke.software_report(args)
prepared['preflight']={**preflight,'chromiumExecutable':str(executable)}
prepared['launcher']={'backendRequested':'SwiftShader software','viewport':{'width':960,'height':640},
    'deviceScaleFactor':1,'productQualityOverride':'NONE','browserLaunched':False,
    'storageInputSha256':input_hash,'storageInputOrigins':origins,
    'storageInputAuthorship':'Unedited actual export supplied by root; schema alone does not prove its provenance.'}
(args.out/'native-software-preparation.json').write_text(json.dumps(prepared,ensure_ascii=False,indent=2)+'\n')
if args.check_only:
    print(json.dumps({'status':prepared['status'],'browserLaunched':False,'budgets':prepared['observationBudgetMs']}));raise SystemExit(0)
if (args.out/'native-software-smoke.json').exists():raise RuntimeError('Use a fresh output directory; an existing observation must not be overwritten')
report=None;errors=[];browser=None;launched=False
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=str(executable),args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        launched=True
        prepared['launcher']['browserLaunched']=True
        try:
            context=browser.new_context(viewport={'width':960,'height':640},device_scale_factor=1,
                **({'storage_state':str(args.storage_state)} if args.storage_state else {}))
            context.set_default_timeout(smoke.budget(60000));context.set_default_navigation_timeout(smoke.budget(90000))
            page=context.new_page();page.on('pageerror',lambda error:errors.append(str(error)))
            smoke.configure(args,page)
            prepared['status']='SOFTWARE_OBSERVING_ROOT_ENTRY'
            smoke.attach_report(args,prepared)
            if args.mode=='campaign':
                # Real title/settings/current-rest navigation only; a fresh profile must
                # pass its actual opening and can legitimately time out here.
                prepared['launcher']['actualInitialRestStage']=smoke.enter_root_debug_rest(page,args.base)
            # Editor F5 has no campaign-profile dependency and does not need an
            # unrelated live rest renderer running in another foreground tab.
            report=smoke.run_prepared_page(page,args)
            if errors and not report['pageErrors']:report['pageErrors']=errors
            if errors and report['functionalStatus']=='OBSERVED_PASS':
                report['status']='SOFTWARE_FUNCTIONAL_FAIL';report['functionalStatus']='OBSERVED_FAIL'
            smoke.checkpoint(args,report)
            context.close()
        finally:
            browser.close();browser=None
except Exception as error:
    if report is None:report=smoke.software_report(args)
    report['status']='SOFTWARE_HARNESS_OR_ENTRY_INCOMPLETE';report['functionalStatus']='INCOMPLETE'
    report['error']=repr(error);report['pageErrors']=errors
    smoke.checkpoint(args,report)
finally:
    if browser:
        try:browser.close()
        except Exception as error:
            if report is not None:report['cleanupError']=repr(error)
    final_hash=hashlib.sha256(args.storage_state.read_bytes()).hexdigest() if args.storage_state and args.storage_state.is_file() else None
    launcher={**prepared['launcher'],'browserLaunched':launched,'storageInputSha256After':final_hash,
      'storageInputUnchanged':final_hash==input_hash if input_hash else None,'pageErrors':errors,
      'normalSpeedAcceptance':'NOT_ASSESSED_SOFTWARE_SCOPE','hardwareAcceptance':'NOT_ASSESSED_SOFTWARE_SCOPE',
      'functionalStatus':report['functionalStatus'] if report else 'INCOMPLETE'}
    (args.out/'launcher-software.json').write_text(json.dumps(launcher,ensure_ascii=False,indent=2)+'\n')
if final_hash!=input_hash:raise AssertionError('The provided actual storage export was changed')
if not report or report['functionalStatus']!='OBSERVED_PASS':raise SystemExit(1)
