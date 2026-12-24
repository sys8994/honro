import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {skillAudioSources} from '../../shared/build.mjs';
import {ENVIRONMENT_SFX as env} from '../../topview/src/ui2-rest-audio.mjs';
import {bellSounds} from '../../topview/src/rebirth/m1/pack-bell.mjs';

export const signature=({asset,gain,eq,hz,db,rate,tail})=>JSON.stringify([asset,gain,eq,hz,db,rate,tail]);
export function validate(C,bank){
  const {PLAYER_SKILL_AUDIO:profiles,SFX_RECIPES:recipes}=C;
  const ids=[...C.CLASS_IDS.map(C.baseSkill),...C.TALENTS.map(t=>t.id)].filter(id=>!C.SKILLS[id].passive);
  assert.deepEqual(Object.keys(profiles).sort(),ids.sort(),'active skills and event registry differ');
  const used=new Set(),linked=new Set(),checked=new Set();
  function asset(name){
    if(name.startsWith('synth:'))assert(C.SYNTH_SFX[name.slice(6)],'unknown synth '+name);
    else{assert(Object.hasOwn(bank,name),'unknown asset '+name);used.add(name);}
  }
  function rule(r){
    const base=recipes[r.recipe];assert(base,'unknown recipe '+r.recipe);
    assert(Number.isFinite(base.gain)&&base.gain>0&&r.priority>0&&r.policy,'invalid recipe '+r.recipe);
    if(base.eq)assert(base.hz>0);
    linked.add(r.recipe);asset(base.asset);
  }
  for(const id of ids){
    const p=profiles[id];
    for(const r of Object.values(p.events))rule(r);
    const prepared=C.skillAudioAssets(id);
    assert(C.GESTURES[id]&&p.events[C.gesturePhase(id)],'missing gesture '+id);
    assert(p.events.launch||p.quiet?.launch||C.SKILLS[id].mode==='prepare'&&p.events.status,'missing action '+id);
    assert(p.events.hit||p.quiet?.hit||p.events.status,'missing contact decision '+id);
    for(const phase of Object.keys(p.quiet??{}))assert(!p.events[phase]&&p.quiet[phase],'contradictory silence '+id+'.'+phase);
    for(const name of Object.values(C.CHARGE_RECIPES[p.charge]))asset(name);
    for(const phase of Object.keys(p.events)){
      for(const autonomous of [false,true]){
        const cue=C.skillAudioCue({skill:id,phase,autonomous,rank:4,strength:.5});
        assert(cue&&Number.isFinite(cue.gain),'unresolved '+id+'.'+phase);
        asset(cue.asset);
        assert(cue.asset.startsWith('synth:')||prepared.includes(cue.asset),'missing preload '+id+'.'+phase);
        checked.add(id+'.'+phase);
      }
    }
  }
  for(const name of C.fieldAssets())asset(name);
  for(const r of Object.values(C.CONTACT_SFX))rule(r);
  for(const r of Object.values(C.RECORDED_SFX))asset(r.asset);
  assert.deepEqual([...used].sort(),Object.keys(bank).sort(),'orphan bank');
  assert.deepEqual([...linked].sort(),Object.keys(recipes).sort(),'orphan recipe');
  const cue=skill=>C.skillAudioCue({skill,phase:'launch',rank:4,strength:.5});
  assert(new Set(['distance','speed','drop'].map(k=>signature(recipes['bow.'+k]))).size===3,'unintended shared bow preset');
  const bow=['A02','A04','A09'].map(cue);
  assert(bow.every(c=>c.asset==='bow_release')&&new Set(bow.map(signature)).size===3,'unintended shared bow preset');
  for(const id of ids.filter(id=>profiles[id].family==='spirit'))
    assert(cue(id).asset==='sodan_release'&&cue(id).policy==='single','lost single bell '+id);
  return checked;
}
const digest=b=>createHash('sha256').update(b).digest('hex');
export async function inventory(C){
  const bank=await skillAudioSources(),checked=validate(C,bank);
  const web=JSON.parse(await readFile('web/manifest.json'));
  const packet=web.files.find(f=>f.path.includes('/HONRO_SKILL_AUDIO.')&&f.path.endsWith('.json'));
  const live=JSON.parse(await readFile(packet.path)).assets;
  assert.deepEqual(Object.keys(live).sort(),Object.keys(bank).sort());
  const rows=[];
  for(const [id,{file,credits,metadata}] of Object.entries(bank)){
    const bytes=await readFile(file),link=live[id].src.$honroAsset;
    assert.equal(digest(bytes),digest(await readFile(link)),id+' published packet mismatch');
    assert.equal(metadata.file,live[id].file);
    const notice=await readFile(credits,'utf8');
    assert(notice.length>0);
    if(file.includes('/foley-v1/')){
      assert.equal(bytes.length,metadata.bytes,id+' metadata');
      assert.equal(metadata.license,'CC0-1.0');
      assert(metadata.source&&notice.includes('creativecommons.org/publicdomain/zero/1.0/')&&
        notice.includes('opengameart.org/content/')&&notice.split('\n').some(line=>line.startsWith(id+' ')),id+' license and processing');
    }
    rows.push([id,file,bytes.length,metadata.loopEnd?'loop':'일회',credits]);
  }
  const base='shared/assets/sfx/',bell=base+'mukjong-b.mp3';
  assert.deepEqual((await readdir(base,{recursive:true})).filter(x=>/\.(?:wav|mp3|ogg|m4a)$/i.test(x)).map(x=>base+x).sort(),
    [...rows.map(r=>r[1]),bell].sort(),'unregistered recording');
  rows.push(['mukjong-b',bell,(await readFile(bell)).length,'서사',base+'mukjong-b-LICENSE.txt']);
  const dir='topview/assets/sound/yeonmok/',ids=[...env.steps,...env.recordings,env.waterfall.asset,...Object.values(bellSounds).flat()];
  assert.deepEqual((await readdir(dir)).filter(x=>x.endsWith('.mp3')).sort(),ids.map(x=>x+'.mp3').sort());
  const credits=await readFile(dir+'SOURCES.md','utf8');
  for(const id of ids){
    const file=dir+id+'.mp3';
    if(id==='songbird'||id==='cascade')assert(credits.split('\n').some(line=>line.includes(id+'.mp3')&&line.includes('opengameart.org/content/')));
    assert(credits.includes((id.startsWith('step-')?'step-1':id)+'.mp3'));
    rows.push([id,file,(await readFile(file)).length,id in env.safe||id===env.waterfall.asset||id==='cascade'?'loop':'일회',dir+'SOURCES.md']);
  }
  return {bank,rows,checked};
}
