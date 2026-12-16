import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {placeMapRest,restCameraPose,restViewAudit} from '../src/rest-layout.mjs';
import {createRestOccluders} from '../src/rest-occluders.mjs';

// Every rest camera is checked against drawn scenery, not only collision:
// rest view controls are limited, so a crown or boulder in front of the lens
// leaves the party unseen and untappable. Add new rest chapters here.
const chapters=[1,2,3,4,5,6,7,8,9,10];
const roster=['archer','mage','occultist','knight'];
// Recruitment order: each party a save can bring to a rest.
const parties=[['archer'],['archer','mage'],['archer','mage','knight'],roster];
const storyCast={1:[['archer']],2:[['archer']]};
const screens=[[1280,800],[960,640],[390,844],[844,390]];

const packet=async id=>JSON.parse(gunzipSync(await readFile(new URL(`../data/cte-act1-${String(id).padStart(2,'0')}-world3d.json.gz`,import.meta.url))));
const lens=(pose,aspect)=>{
  const [ex,ey,ez]=pose.eye,[tx,ty,tz]=pose.target;
  const camera=new THREE.PerspectiveCamera(pose.fov,aspect,.08,200);
  camera.position.set(ex,ez,ey);camera.lookAt(tx,tz,ty);camera.updateMatrixWorld();
  return camera;
};
const describe=result=>JSON.stringify({blocked:result.blocked.slice(0,4),cover:+result.cover.toFixed(3),
  central:result.central,by:result.covering});

test('every rest lens sees the whole party and its objects past drawn scenery',async()=>{
  for(const stage of chapters){
    const data=await packet(stage),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
    for(const cast of storyCast[stage]??parties){
      const layout=placeMapRest(data,spatial,cast);
      assert(layout.visual?.rows.length>50,`stage ${stage} rest layout carries scenery volumes`);
      for(const [width,height] of screens){
        const aspect=width/height,result=restViewAudit(layout,lens(restCameraPose(layout,aspect),aspect),aspect);
        const where=`stage ${stage} ${cast.join(',')} at ${width}x${height}`;
        // The approved V4 tavern keeps its authored camera and yard framing;
        // it must still see every hero and rest object.
        if(layout.rest.camera)assert.deepEqual(result.blocked,[],`${where}: ${describe(result)}`);
        else assert(result.clear,`${where} is obstructed: ${describe(result)}`);
      }
    }
  }
});

test('the audit sees the pine crown that hid the party at chapter 6',async()=>{
  const data=await packet(6),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  const layout=placeMapRest(data,spatial,['archer','mage','knight']);
  // The 2026-12-15 lens: collision reported it clear, the crown filled the frame.
  const old={eye:[-12.7306,56.6237,5.8130],target:[-5.65,58,3.0441],fov:38};
  const result=restViewAudit(layout,lens(old,1.6),1.6);
  assert(!result.clear);
  assert(result.blocked.some(row=>row.by==='draft-veg--9-32'),describe(result));
});

test('scenery volumes follow the drawn pine, not its trunk collider',()=>{
  const pine={kind:'doodad',asset:'pine_a',id:'p',x:0,y:0,z:0,radius:.5,visual:{width:192,height:183}};
  const {first}=createRestOccluders([pine]);
  // Bare trunk below the boughs: a ray 1 m to the side at knee height passes.
  assert.equal(first({x:-5,y:1,z:.5},{x:5,y:1,z:.5}),null);
  // The crown at mid height spreads ~3 m.
  assert.equal(first({x:-5,y:2.5,z:2.6},{x:5,y:2.5,z:2.6})?.row.id,'p');
  // A trunk extension lifts the crown: the same mid-height ray now passes.
  const lifted=createRestOccluders([{...pine,trunkExtension:3}]);
  assert.equal(lifted.first({x:-5,y:2.5,z:2.0},{x:5,y:2.5,z:2.0}),null);
  assert.equal(lifted.first({x:-5,y:2.5,z:5.6},{x:5,y:2.5,z:5.6})?.row.id,'p');
  // Grass is low: a lens ray at chest height passes over it.
  const grass=createRestOccluders([{kind:'doodad',asset:'fern',id:'f',x:0,y:0,z:0,radius:.1,visual:{width:50,height:30}}]);
  assert.equal(grass.first({x:-3,y:0,z:1.5},{x:3,y:0,z:1.5}),null);
  assert.equal(grass.first({x:-3,y:0,z:.4},{x:3,y:0,z:.4})?.row.id,'f');
});
