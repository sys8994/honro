# From repository root. Real browser decoding, existing engine and shipped data.
import json, sys, pathlib, os
from playwright.sync_api import sync_playwright
root=sys.argv[1].rstrip('/')+'/'
with sync_playwright() as api:
    b=api.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    page=b.new_page()
    page.goto(root+'README.md')
    native=json.loads(pathlib.Path('topview/generated/native.json').read_text())
    core=next(x for x in native['modules'] if '/core.' in x)
    manifest=json.loads(pathlib.Path('web/manifest.json').read_text())
    packet=next(f['path'] for f in manifest['files'] if '/HONRO_SKILL_AUDIO.' in f['path'] and f['path'].endswith('.json'))
    data=page.evaluate("""async ([core,packet,root])=>{
      globalThis.HONRO_SKILL_AUDIO=await (await fetch(root+packet)).json()
      for(const a of Object.values(HONRO_SKILL_AUDIO.assets))a.src=root+a.src.$honroAsset
      await import(root+core)
      const a=new HONRO_CORE.AudioEngine(),p=a.skills
      await a.wake(true)
      const ids=['A01','A14','A05','A09','A11','A15','M11','M13','O01','S00']
      p.prepareParty([{id:'p',side:0,loadout:ids}]);await p.prepareWanted()
      const calls=[]
      for(let i=0;i<400;i++){
        const skill=ids[i%ids.length],ev={phase:skill==='S00'?'swing':'launch',skill,actor:'p',cast:String(i),rank:4,strength:.75,autonomous:false}
        const then=performance.now()
        p.event(ev)
        calls.push(performance.now()-then)
        if(i%10===9){p.stopAll();await new Promise(r=>setTimeout(r,28))}
      }
      calls.sort((a,b)=>a-b)
      const r={rate:a.context.sampleRate, ...p.stats(),usPerEvent:Math.round(calls.reduce((a,b)=>a+b)*1000/calls.length),p95us:Math.round(calls[379]*1000)}
      // Render isolated release peaks on the same player with the already
      // decoded buffers. This offline host is only a clock and a node factory.
      r.releasePeaks={}
      for(const id of ['A14','A05','A11']){
        const offline=new OfflineAudioContext(1,a.context.sampleRate,a.context.sampleRate)
        const context={state:'running',currentTime:0}
        for(const name of ['createGain','createBiquadFilter','createBufferSource'])context[name]=offline[name].bind(offline)
        const master=offline.createGain()
        master.gain.value=.55;master.connect(offline.destination)
        const player=new p.constructor({enabled:true,volume:.55,context,master,voices:new Set()})
        player.entries=new Map(p.entries)
        if(!player.event({phase:'launch',skill:id,actor:'p',cast:id,rank:8,strength:1,autonomous:false}))throw Error(id)
        const pcm=(await offline.startRendering()).getChannelData(0)
        r.releasePeaks[id]=pcm.reduce((peak,x)=>Math.max(peak,Math.abs(x)),0)
        player.dispose()
      }
      a.dispose()
      return r
    }""",[core,packet,root])
    print(json.dumps(data))
    b.close()
    assert data['starts']==data['stops']==400
    assert not (data['errors'] or data['dropped'] or data['active'])
    assert all(0<x<1 for x in data['releasePeaks'].values())
