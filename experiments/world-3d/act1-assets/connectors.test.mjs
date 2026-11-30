import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {THREE} from '../../../topview/characters/world-api.mjs';
import {buildWorldCollision} from '../../../topview/src/world3d-collision.mjs';
import {addAct1Connectors} from './connectors.mjs';

const load=name=>JSON.parse(readFileSync(new URL(`../../../topview/data/${name}.json`,import.meta.url)));
const map=load('yeonmok'), packet=load('yeonmok-world3d');
const terrain={textures:new Map()};

test('four finishes retain the authored Yeonmok passage and stay out of raycasts',async()=>{
  const source=JSON.stringify(packet);
  const defaultScene=new THREE.Scene();
  const defaultView=addAct1Connectors({THREE,scene:defaultScene,map,packet,terrain});
  assert.deepEqual(defaultView.parts.map(part=>part.style),['stone-stair']);
  await defaultView.ready;
  defaultView.dispose();
  for(const style of ['natural','bedrock','timber']){
    const scene=new THREE.Scene();
    const ramp=packet.connectors.find(link=>link.kind==='ramp');
    const view=addAct1Connectors({THREE,scene,map,packet,terrain,styles:{[ramp.id]:style}});
    await view.ready;
    assert.deepEqual(view.parts.map(({style:key})=>key),[style,'stone-stair']);
    assert.ok(view.parts.every(part=>part.triangles>0&&part.triangles<400));
    assert.ok(view.group.children.every(mesh=>mesh.receiveShadow&&!mesh.castShadow));
    for(const mesh of view.group.children){
      mesh.geometry.computeBoundingBox();
      assert.ok(mesh.geometry.boundingBox.getSize(new THREE.Vector3()).length()>1);
      assert.deepEqual(new THREE.Raycaster(new THREE.Vector3(41,4,8),new THREE.Vector3(0,-1,0))
        .intersectObject(mesh),[]);
    }
    view.dispose();
    assert.equal(scene.children.length,0);
  }
  assert.equal(JSON.stringify(packet),source);
});

test('a second, wider rotated ramp conforms to its own two tilted support faces',()=>{
  const source=packet.connectors.find(link=>link.kind==='ramp');
  const id='fixture-ramp-2';
  // X/Z atlas values equal render metres in this fixture. The upper end is
  // wider and the right upper corner rises .18m above the left one.
  const a=[1,2,1.5],b=[1,5,1.54],c=[5.7,1.7,3.01],d=[6.2,5.3,3.19];
  const second={id,kind:'ramp',sides:[[a.slice(0,2),b.slice(0,2)],[c.slice(0,2),d.slice(0,2)]],
    levels:[1,2],steps:1};
  const scene=new THREE.Scene();
  const fixture={...packet,metersPerCell:1,connectors:[source,second],collision:{version:1,surfaces:[
    ...packet.collision.surfaces.filter(s=>s.id===source.id&&s.kind==='ramp'),
    {id,kind:'ramp',landable:true,points:[...a,...c,...d,...a,...d,...b]},
  ]}};
  const floor=buildWorldCollision(fixture);
  const styles={[source.id]:'off',[id]:'bedrock'};
  const view=addAct1Connectors({THREE,scene,map:{tileWidth:1,tileHeight:1},packet:fixture,terrain,styles});
  assert.equal(view.parts.length,1);
  assert.ok(view.parts[0].width>3&&view.parts[0].length>4.8);
  const positions=view.group.children[0].geometry.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const support=floor.support(positions.getX(i),positions.getZ(i));
    assert.equal(support?.id,id);
    const height=positions.getY(i)-support.z;
    assert.ok(height>-.0141&&height<.0381,`relief ${height}m`);
  }
  view.dispose();
});
