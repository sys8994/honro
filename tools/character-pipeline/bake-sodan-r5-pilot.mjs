import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ASSET_SHA256,ASSET_PATH,parsePilotGlb,readProfile,exportPilotGlb} from '../../topview/face-editor/sodan-r5-pilot-core.mjs';
const [profile,out='sodan-r5-edited.glb']=process.argv.slice(2);
if(!profile)throw Error('Usage: node tools/character-pipeline/bake-sodan-r5-pilot.mjs profile.json output.glb');
const raw=readFileSync(new URL('../../art/characters3d/sodan/vita-review/r5/sodan-r5-pilot.glb',import.meta.url));
if(createHash('sha256').update(raw).digest('hex')!==ASSET_SHA256)throw Error('R5 source asset hash mismatch');
writeFileSync(out,exportPilotGlb(parsePilotGlb(raw),readProfile(JSON.parse(readFileSync(profile,'utf8')))));
