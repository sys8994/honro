import {THREE} from '../../../characters/world-api.mjs';
import {meshTerrainBody} from '../../cte/terrain-sculpt.mjs';
import {rockNormals} from '../../cte/terrain-finish.mjs';

// Living rock of the same make as the map's own crags (tools/rebirth/map-c/crag.mjs),
// for a face the map itself already closes, such as the wall around a cave. It
// carries nothing and stops nothing. Rows: {seed, at:[east, south, height], half, yaw, lean, kind, step}.
export function createLedges(rows,ground,name='REBIRTH ledges'){
  const at=[];
  for(const {seed,at:center,half,yaw=0,lean=0,kind='wall',step=.34} of rows){
    const pad=[half[0]*.42+.6,half[1]*.42+.6,half[2]*.24+.6];
    const body={version:1,id:'ledge-'+seed,step,ops:[],domain:[-1,1].map(s=>center.map((v,i)=>v+s*(half[i]+pad[i]+.017))),
      base:{shape:'island',center,half,seed,variation:.85,outcrop:{kind,lean}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw}};
    for(const face of meshTerrainBody(body))for(let i=2;i<face.length;i++)for(const [x,y,z] of [face[0],face[i],face[i-1]])at.push(x,z,y);
  }
  const geometry=new THREE.BufferGeometry(),positions=new Float32Array(at);
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(rockNormals(positions),3));
  const mesh=new THREE.Mesh(geometry,ground.material('rock'));
  mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;mesh.raycast=()=>{};
  return {mesh,dispose(){mesh.removeFromParent();geometry.dispose();}};
}
