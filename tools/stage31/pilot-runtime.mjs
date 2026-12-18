// The model-only test runtime omits App-only Act 4 modules. Load the same
// pilot implementation used by the production App before a tagged stage is
// compiled; do not replace its combat behavior with a stub.
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
export async function loadPilotRuntime(g){
 if(g.HonroAct4PilotCombat)return;
 vm.runInContext(await readFile('shared/runtime/act4-pilot-combat.js','utf8'),g);
 if(!g.HonroAct4PilotCombat)throw Error('Stage31 production pilot runtime failed to load');
}
