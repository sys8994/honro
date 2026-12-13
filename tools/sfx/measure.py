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
      // Bounded stress passage at normal gain. Actual player, decoded samples,
      // one flight path, one shared reflection, a stream, and competing cues.
      const rate=24000,offline=new OfflineAudioContext(1,rate*3,rate)
      const ctx={state:'running',currentTime:0}
      for(const name of ['createGain','createDelay','createBiquadFilter','createBufferSource'])ctx[name]=offline[name].bind(offline)
      const master=offline.createGain()
      master.gain.value=.55;master.connect(offline.destination)
      const mix=new p.constructor({enabled:true,volume:.55,context:ctx,master,voices:new Set()})
      mix.entries=new Map(p.entries)
      const stream=offline.createBufferSource(),bed=offline.createGain()
      stream.buffer=await offline.decodeAudioData(await (await fetch(root+'topview/assets/sound/yeonmok/cascade.mp3')).arrayBuffer())
      bed.gain.value=.10;stream.connect(bed);bed.connect(master);stream.start()
      let max=0,ms=0
      const at=t=>{ms=t;ctx.currentTime=t/1000;max=Math.max(max,mix.stats().active)}
      const field=(phase,model)=>mix.field({phase,model,actor:model},ms)
      const event=(skill,phase,extra)=>mix.event({skill,phase,actor:'p',cast:skill,rank:7,strength:.86,...extra},ms)
      mix.setRoom(.82)
      at(10);field('prepare','hound')
      at(176);event('A11','launch')
      at(214);event('A11','flight',{state:'start',speed:9,target:'1'})
      at(348);field('attack','hound');event('M11','launch')
      at(410);event('A11','flight',{state:'update',speed:19,target:'1'})
      at(520);event('M11','reflect',{target:'wall'});event('A11','accelerate')
      at(644);event('A11','flight',{state:'stop',target:'1'});event('A11','hit',{targetKind:'hound',target:'hound'});field('react','hound')
      at(715);event('M11','burst');field('attack','crow')
      at(763);event('M11','hit',{targetKind:'wood',target:'post'});field('receive','steel')
      at(900);event('S00','swing');event('M13','launch')
      at(1050);event('S00','hit',{targetKind:'ghost',target:'ghost'})
      at(1140);event('M13','fracture');event('M13','burst');field('receive','boar')
      at(1250);event('M13','chain');field('death','boar')
      at(1400);event('O01','launch')
      at(1660);event('O01','hit',{targetKind:'spirit',target:'shade'})
      at(1800)
      const stats=mix.stats(),pcm=(await offline.startRendering()).getChannelData(0)
      let peak=0,energy=0
      for(const v of pcm){peak=Math.max(peak,Math.abs(v));energy+=v*v}
      r.compound={max,starts:stats.starts,drops:stats.dropped,peak,fullScalePeak:peak/.55,rmsDB:10*Math.log10(energy/pcm.length)}
      if(!mix.room||mix.stats().flying)throw Error('unexpected room or flight')
      mix.stopAll()
      if(mix.room||mix.stats().active)throw Error('voices survived stop')
      mix.dispose()
      globalThis.rendered=Array.from(pcm)
      a.dispose()
      return r
    }""",[core,packet,root])
    if len(sys.argv)>2:
        import wave, array
        with wave.open(sys.argv[2],'wb') as f:
            f.setparams((1,2,24000,0,'NONE','NONE'))
            f.writeframes(array.array('h',(min(32767,max(-32768,round(v*32767))) for v in page.evaluate('rendered'))))
    print(json.dumps(data))
    b.close()
    assert data['starts']==data['stops']==400
    assert not (data['errors'] or data['dropped'] or data['active'])
    mix=data['compound']
    assert mix['max']<=16 and mix['starts']>=20 and mix['drops']==0 and 0<mix['fullScalePeak']<1
    assert all(0<x<1 for x in data['releasePeaks'].values())
