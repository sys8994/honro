"""Run against a built checkout served at HONRO_RPO_ROOT with Python Playwright."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--enable-unsafe-swiftshader','--no-sandbox'])
    p=browser.new_page(viewport={'width':540,'height':740},reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.add_init_script("""let active;
    Object.defineProperty(globalThis,'HonroCampaignLoader',{get:()=>active,set(loader){globalThis.chapterLoader??=loader;active=loader}})""")
    p.goto(os.getenv('HONRO_RPO_ROOT','http://127.0.0.1:3000/'),wait_until='domcontentloaded')
    p.wait_for_function("window.HonroApp?.screen==='title'",timeout=90000)
    campaign=set()
    for stage in range(1,11):
        result=p.evaluate("""async stage=>{
         const {battleModels,modelKind}=await import('/topview/src/world3d-actors.mjs');
         const {prepareMap3,siteBody}=await import('/topview/src/campaign-field.mjs');
         const {cteCampaignMap}=await import('/topview/src/cte/campaign-placement.mjs');
         const st=HONRO_CONTENT.stages[stage-1],profile=structuredClone(HonroApp.profile);
         await chapterLoader.ensureStage(stage);
         profile.recruited=HonroStageRules.stageParty(stage);
         const b=HonroWorld.build(st,profile,false);HonroStageRules.sanitizeStageBattle(b);
         const response=await fetch('/topview/data/cte-act1-'+String(stage).padStart(2,'0')+'-world3d.json.gz');
         const packet=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
         const map=cteCampaignMap(packet,packet.campaign.manifest);
         prepareMap3(b,{map,cell:map.cell},st);
         const members=[...b.units,...Object.values(b.honroStaging?.hidden??{})];
         // Include the authored identities normally bound by projectBattle.
         for(const u of members)if(map.actorSites[u.id])Object.assign(u,siteBody(map.actorSites[u.id]));
         for(const [id,site] of Object.entries(map.spawnSites))if(HonroWorld.archetypes[site.kind]){
          const u=HonroWorld.createEnemy(b,{kind:site.kind,level:site.level,x:site.x*map.cell,y:site.y*map.cell,absolute:true});
          Object.assign(u,{id},siteBody(site));members.push(u)}
         const cast=battleModels(packet,profile.recruited);
         const {act1Cutscenes}=await import('/topview/src/act1-cutscenes.mjs');
         const byId=new Map(members.map(u=>[u.id,u])),shots=new Set();
         function collect(node){
           if(!node||typeof node!=='object')return;
           if(typeof node.actor==='string'&&!node.actor.startsWith('$'))shots.add(node.actor);
           for(const value of Object.values(node))collect(value);
         }
         for(const scene of Object.values(act1Cutscenes))if(scene.stage===stage)collect(scene.beats);
         for(const id of shots)if(!byId.has(id))members.push({id});
         const waves=HonroMonsterDiversity.definitions()[stage]?.waves??{};
         for(const entry of Object.values(waves).flat().filter(Boolean))
           members.push({honroMonsterSpecies:Array.isArray(entry)?entry[0]:entry});
         const missing=members.filter(u=>!cast.includes(modelKind(u,b))).map(u=>[u.id,modelKind(u,b)]);
         return {stage,actors:members.length,shots:shots.size,cast,missing};
        }""",stage)
        campaign.update(result['cast'])
        print(result,flush=True)
        assert result['actors'] and result['shots'] and not result['missing'],result
    print(p.evaluate("""async campaign=>{
      const {battleModels,loadWorldActors,modelKind}=await import('/topview/src/world3d-actors.mjs');
      const {worldResources}=await import('/topview/src/world3d-renderer.mjs');
      const {objectArt}=await import('/topview/src/world3d-object-art.mjs');
      const {THREE}=await import('/topview/characters/world-api.mjs');
      function check(ok,what){if(!ok)throw Error(what)}
      const base=new URL('/topview/',location.href),art=objectArt('');
      const practice=battleModels({campaign:{mode:'practice',stage:1}});
      const heroes=['archer','mage','knight','occultist'].map(cls=>modelKind({id:'p-'+cls},{}));
      const summons=['stalker','lantern','charger','warden','host','eater','echo','earthbound']
        .map(summonKind=>modelKind({summoned:true,summonKind},{}));
      for(const kind of [...heroes,...summons])check(practice.includes(kind),kind);
      const lib=await loadWorldActors(base,art,practice);
      await Promise.all(campaign.map(lib.ensure));
      function snapshot(node){
        const state=[];
        node.traverse(o=>state.push([o.position,o.quaternion.toArray(),o.scale,o.visible,o.geometry?.uuid,
          o.geometry?.drawRange,[].concat(o.material??[]).map(m=>[m.uuid,m.color,m.opacity,m.emissive,m.emissiveIntensity,m.map?.uuid])]));
        return JSON.stringify(state);
      }
      const create=()=>lib.create(new THREE.Group(),{},{});
      const a=create(),b=create(),cam=new THREE.PerspectiveCamera();
      const kinds=[...heroes,'hound','crow',...summons],sources=new Map();
      for(const kind of kinds){
        const model=lib.models.get(kind),source=snapshot(model.scene);
        sources.set(kind,source);
        const x=a.createEntry({id:'first'},kind),y=a.createEntry({id:'second'},kind),z=b.createEntry({id:'other'},kind);
        const sibling=snapshot(y.root),other=snapshot(z.root);
        check(x.model===z.model&&x.meshes[0].part.geometry===y.meshes[0].part.geometry,kind+' shared source');
        if(x.poseNodes.length){
          check(x.poseNodes[0]!==y.poseNodes[0]&&x.poseNodes[0]!==z.poseNodes[0],kind+' bone');
          x.motionPose.seek(model.clips.get('Idle'),.2);
          x.poseNodes[0].position.x+=1;
        }
        x.root.position.x=1;x.root.rotation.y=.5;
        for(const style of ['hurt','forecast','concealed','spirit','sightSpirit']){
          a.setFeedback(x,style);
          check(x.meshes[0].part.material!==y.meshes[0].part.material,kind+' '+style);
        }
        a.setFeedback(y,'sightSpirit');
        check(x.meshes[0].part.material!==y.meshes[0].part.material,kind+' pulse');
        a.setFeedback(x,null);a.setFeedback(y,null);
        if(heroes.includes(kind)){
          check(x.signature&&x.signature!==y.signature&&x.eyeBone!==y.eyeBone,kind+' signature');
          const masks=x.meshes.map(({part})=>[part.layers.mask,part.geometry,part.castShadow]);
          const reset=a.focusView('first',cam),focused=x.meshes.filter(row=>row.focus);
          x.meshes.forEach(({part,focus},i)=>{
            if(focus===null)check(!part.layers.isEnabled(0)&&part.layers.isEnabled(8)&&part.geometry===masks[i][1]&&
              part.castShadow===masks[i][2],kind+' shadow-only focus');
          });
          check(focused.length,kind+' focus');
          for(const {part} of focused)part.onBeforeRender(null,null,cam);
          reset();
          check(x.meshes.every(({part},i)=>part.layers.mask===masks[i][0]),kind+' focus masks restored');
          for(const {part,focus} of focused){
            const g=part.geometry,original=y.meshes[x.meshes.findIndex(r=>r.part===part)].part.geometry;
            check(g.drawRange.start===0&&g.drawRange.count===focus.count&&g!==original,kind+' restore');
            if(original.index)check(original.index.array.every((v,i)=>v===g.index.array[i]),kind+' indices');
          }
        }
        let freed=0;
        if(kind==='hwigyeom'){
          check(x.bladeGlow.material!==y.bladeGlow.material,kind+' glow');
          for(const asset of [x.bladeGlow.material,x.bladeGlow.geometry])asset.addEventListener('dispose',()=>freed++);
        }
        a.remove('first',x);
        check(!x.root.parent&&(kind!=='hwigyeom'||freed===2),kind+' removal');
        check(sibling===snapshot(y.root)&&other===snapshot(z.root)&&source===snapshot(model.scene),kind+' contamination');
        a.remove('second',y);b.remove('other',z);
      }
      a.dispose();b.dispose();
      worldResources(new THREE.Group(),true,undefined,lib.models);
      check(lib===await loadWorldActors(base,art,practice),'CPU cache');
      const next=create();
      for(const [kind,source] of sources){
        const entry=next.createEntry({id:kind},kind);
        check(snapshot(entry.model.scene)===source,kind+' released source');
      }
      next.dispose();
      return {campaign:campaign.length,practice:practice.length,decoded:lib.models.size,isolated:kinds.length};
    }""",sorted(campaign)),flush=True)
    assert not errors,errors
    browser.close()
