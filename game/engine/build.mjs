import ts from 'typescript';
import {readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export function scopeNormal51Engine(s){
  const bytes=Buffer.from(s),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!=='96f779291a66749bc5a76b7066a87a73ca0299ba')throw Error('Unexpected pinned Stage51 engine '+hash);
  const a='get stage() { return STAGES[this.b.stageId - 1]; }';
  if(s.split(a).length!==2)throw Error('Stage51 live engine hook source drift');
  return s.replace(a,'get stage() { return normal51Provider.content(this.b) || STAGES[this.b.stageId - 1]; }');
}
export async function buildCore({normal51=false,topview=false}={}){
  const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../shared/engine/src');
  const files=(await readdir(dir)).filter(f=>f.endsWith('.ts')||f==='movementBudget.mjs').sort();
  const modules=[];
  for(const f of files){
    let code=await readFile(path.join(dir,f),'utf8');
    if(normal51&&f==='engine.ts')code=scopeNormal51Engine(code);
    // The shared browser ESM keeps one implementation; a logical .js filename permits CJS lowering.
    const out=ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},fileName:f.replace(/\.mjs$/,'.js')});
    modules.push(`${JSON.stringify(f.replace(/\.(?:ts|mjs)$/,''))}: function(module,exports,require){\n${out.outputText}\n}`);
  }
  const exports=['equipmentCombat','equipment','planarFlight','playerRange','skillAudioMap','waterfallPhysics','audio','bgm','campUI','icons','atlasControls','art','engine','data','world','store','math','progression','enemyAI','balance','balanceModel','passiveBalance','spBalanceModel','stageRules','atlasLayout','physics','projectileGrowth','mageGeometry','gateTravel','totemBehavior','skillMechanics','skillVisuals','warriorData','warriorMechanics','combatPassives','warriorVisuals','summons','locomotion','existence','damageVariance'];
  // The planar enemy navigator delegates authored pattern turns and targeting to the native owner.
  if(topview)exports.push('spatialPolicy','beastMelee');
  const patterns=topview?",monsterTurn:load('monsterPatterns').monsterTurn,monsterPriorityTarget:load('monsterPatterns').monsterPriorityTarget":"";
  return `const modules={${modules.join(',\n')}};const cache={};function load(id){id=id.replace(/^\\.\\//,'').replace(/\\.(?:mjs|js)$/,'');if(cache[id])return cache[id].exports;if(!modules[id])throw new Error('Missing internal module: '+id);const m={exports:{}};cache[id]=m;modules[id](m,m.exports,load);return m.exports;}\nglobalThis.HONRO_CORE={${exports.map(id=>`...load('${id}')`).join(',')}${patterns}};`;
}
