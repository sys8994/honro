import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {gzipSync} from 'node:zlib';
import {compileFile} from '../tools/cte-map-cli.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {compileRestMetadata,placeMapRest} from '../src/rest-layout.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';

const folder=process.argv[2];
if(!folder)throw Error('Pass the directory containing the Stage 01 HMAP, authoring receipt, and Doodad catalog.');
const file=name=>resolve(folder,name);
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const [source,receipt,manifest,packet]=await Promise.all([
  json(file('final.hmap.json')),
  json(file('tavern-art.receipt.json')),
  json(new URL('../editable/cte/act1-01/campaign.json',import.meta.url)),
  compileFile(file('final.hmap.json'),file('doodads.json')),
]);
if(packet.elevationRevision!==receipt.packetRevision)throw Error('Map and authoring receipt disagree.');

function cameraPose({target,yaw,pitch,span},portrait=false){
  // The MR-MAP receipt stores its target in renderer axes. Rest metadata is XYZ.
  const distance=span/(2*.328*(portrait?1:1.5)),run=distance*Math.cos(pitch);
  return {eye:[target[0]+run*Math.sin(yaw),target[2]+run*Math.cos(yaw),target[1]+distance*Math.sin(pitch)],
    target:[target[0],target[2],target[1]]};
}

const xy=point=>point.slice(0,2),s=receipt.sockets,authored=receipt.departure.samples;
const restInput={
  locationId:receipt.locationId,
  center:xy(s.seolo),
  departure:{route:authored.map(xy)},
  sockets:{campfire:xy(s.fire),practice:xy(s.practiceDirection),departure:xy(s.sign)},
  camera:{...cameraPose(receipt.camera.desktop),portrait:cameraPose(receipt.camera.portrait,true)},
};
const rest=compileRestMetadata(1,source.locations,{...manifest,rest:restInput},packet.placements);
packet.campaign={...packet.campaign,stage:1,manifest,bindingRevision:'cte2-mr1-qa-'+packet.elevationRevision,rest};
const spatial=createWorldCombat(cteCampaignMap(packet,manifest),packet);
const {floor,actors,...layout}=placeMapRest(packet,spatial,['archer']);
await Promise.all([
  writeFile(file('candidate.json.gz'),gzipSync(JSON.stringify(packet))),
  writeFile(file('binding.json'),JSON.stringify({revision:packet.elevationRevision,layout,actors:[...actors],
    routeLength:receipt.departure.length},null,2)+'\n'),
]);
console.log(packet.elevationRevision,rest.id);
