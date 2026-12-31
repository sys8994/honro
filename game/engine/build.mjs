import ts from 'typescript';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export async function buildCore({topview=false}={}){
  const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'../../shared/engine/src');
  const exports=['equipmentCombat','equipment','planarFlight','playerRange','skillAudioMap','waterfallPhysics','audio','bgm','campUI','icons','art','engine','data','world','store','math','progression','enemyAI','balance','balanceModel','passiveBalance','spBalanceModel','stageRules','physics','projectileGrowth','mageGeometry','gateTravel','totemBehavior','skillMechanics','skillRules','skillEffects','skillVisuals','warriorData','warriorMechanics','combatPassives','warriorVisuals','summons','locomotion','existence','damageVariance','monsterKinds'];
  // The planar enemy navigator delegates authored pattern turns and targeting to the native owner.
  if(topview)exports.push('spatialPolicy','beastMelee');
  const pending=[...exports,...(topview?['monsterPatterns']:[])],compiled=new Map();
  for(const id of pending){
    if(compiled.has(id))continue;
    if(!/^[A-Za-z][A-Za-z0-9-]*$/.test(id))throw Error('Invalid internal engine module: '+id);
    const file=id+(id==='movementBudget'?'.mjs':'.ts'),source=await readFile(path.join(dir,file),'utf8');
    const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,strict:true},fileName:file.replace(/\.mjs$/,'.js')});
    compiled.set(id,outputText);
    for(const [,dependency]of outputText.matchAll(/require\("\.\/([\w-]+)(?:\.mjs)?"\)/g))pending.push(dependency);
  }
  const modules=[...compiled].sort(([a],[b])=>a.localeCompare(b)).map(([id,source])=>`${JSON.stringify(id)}: function(module,exports,require){\n${source}\n}`);
  const patterns=topview?",monsterTurn:load('monsterPatterns').monsterTurn,monsterPriorityTarget:load('monsterPatterns').monsterPriorityTarget,questGuideCues:load('fieldAudio').QUEST_GUIDE_CUES":"";
  return `const modules={${modules.join(',\n')}};const cache={};function load(id){id=id.replace(/^\\.\\//,'').replace(/\\.(?:mjs|js)$/,'');if(cache[id])return cache[id].exports;if(!modules[id])throw new Error('Missing internal module: '+id);const m={exports:{}};cache[id]=m;modules[id](m,m.exports,load);return m.exports;}\nglobalThis.HONRO_CORE={${exports.map(id=>`...load('${id}')`).join(',')}${patterns}};`;
}
