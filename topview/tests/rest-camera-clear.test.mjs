import {restBodyWidth,restLabels,restPropTarget,restPersonTarget} from '../src/rest-targets.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {test} from 'node:test';
import {THREE} from '../characters/world-api.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {placeMapRest,restCameraPose,restViewAudit,visibleWatchPath} from '../src/rest-layout.mjs';
import {createRestOccluders} from '../src/rest-occluders.mjs';

// Every rest camera is checked against drawn scenery, not only collision:
// rest view controls are limited, so a crown or boulder in front of the lens
// leaves the party unseen and untappable. Add new rest chapters here.
const chapters=[1,2,3,4,5,6,7,8,9,10];
const roster=['archer','mage','occultist','knight'];
// A rest seats its chapter's own people, whoever else a save has met (rest-journey.js restPeople).
const party=['archer','mage','knight'],castOf=stage=>stage<3?[['archer']]:stage<6?[['archer'],['archer','mage']]:[['archer','mage'],party];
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

// Exercise the same projected button and label solver as the live view,
// including both ends of the seated/standing variation and each walk sample.
function checkTargets(layout,camera,width,height,where){
  const v=new THREE.Vector3(),project=(p,h=0)=>{
    v.set(p.x,p.z+h,p.y).project(camera);
    return {x:(1+v.x)*width/2,y:(1-v.y)*height/2};
  };
  const props=['campfire','supplies','journal','practice','departure'].filter(k=>layout[k]).map(role=>({
    role,...restPropTarget(role,layout[role],camera,width,height,v,!!layout.tavernSeat),
    labelWidth:['journal','practice'].includes(role)?52:36,labelHeight:22
  }));
  const inside=(p,r)=>p.x>r.left&&p.x<r.right&&p.y>r.top&&p.y<r.bottom;
  for(const p of props){
    assert(p.x>=22&&p.x<=width-22&&p.y>=22&&p.y<=height-22,where+' edge '+p.role);
    for(const other of props)if(p!==other)assert(!inside(p,other.rect),where+' '+p.role+' under '+other.role);
  }
  function sample(standing,walker,point){
    const people=[...layout.actors].map(([cls,site])=>{
      const seat=layout.logSeats.get(cls),stand=standing&&seat?.stand;
      const p=cls===walker?point:layout.tavernSeat||stand||site;
      const seated=!!layout.tavernSeat||seat&&!stand&&cls!==walker;
      const head=project(p,seated?1.42:1.88),root=project(p);
      const target=restPersonTarget({root,head,width:restBodyWidth(width,height),viewportWidth:width});
      return {...target,cls,center:project(p,seated?.79:1.02)};
    });
    restLabels(props,people,width,height);
    for(const p of props)assert(p.label.clear,where+' label '+p.role);
    for(const person of people){
      assert(person.bubble.clear,where+' bubble '+person.cls);
      for(const other of people)if(person!==other)assert(!inside(person.center,other.body),where+' '+person.cls+' under '+other.cls);
      for(const prop of props){
        assert(!inside(person.center,prop.rect),where+' '+person.cls+' under '+prop.role);
        assert(!inside(prop,person.body),where+' '+prop.role+' under '+person.cls);
      }
    }
  }
  sample(false);sample(true);
  for(const [cls,paths] of [['archer',layout.stroll],['knight',layout.watchPaths],['occultist',layout.treePaths]]){
    const path=visibleWatchPath(layout,camera,paths);
    for(const p of path?.points??[])sample(true,cls,p);
  }
}

test('every rest lens sees the whole party and its objects past drawn scenery',async()=>{
  for(const stage of chapters){
    const data=await packet(stage),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
    for(const cast of castOf(stage)){
      const layout=placeMapRest(data,spatial,cast);
      assert(layout.visual?.rows.length>50,`stage ${stage} rest layout carries scenery volumes`);
      for(const [width,height] of screens){
        const aspect=width/height,pose=restCameraPose(layout,aspect),camera=lens(pose,aspect),result=restViewAudit(layout,camera,aspect);
        const where=`stage ${stage} ${cast.join(',')} at ${width}x${height}`;
        checkTargets(layout,camera,width,height,where);
        // The approved V4 tavern keeps its authored camera and yard framing;
        // it must still see every hero and rest object.
        if(layout.rest.camera)assert.deepEqual(result.blocked,[],`${where}: ${describe(result)}`);
        else {
          assert(result.clear,`${where} is obstructed: ${describe(result)}`);
          // The old mobile composition could pass every visibility check at
          // 41–58 degrees while reducing an adult to 55–75 CSS pixels.
          if(width===390&&[4,5,7].includes(stage)){
            const [ex,ey,ez]=pose.eye,[tx,ty,tz]=pose.target;
            const pitch=Math.atan2(ez-tz,Math.hypot(ex-tx,ey-ty))*180/Math.PI;
            assert(pitch<=30,`${where}: cinematic mobile pitch ${pitch.toFixed(1)}°`);
            for(const p of layout.actors.values()){
              const feet=new THREE.Vector3(p.x,p.z,p.y).project(camera);
              const head=new THREE.Vector3(p.x,p.z+1.88,p.y).project(camera);
              assert((head.y-feet.y)*height/2>=84,`${where}: hero is too small`);
            }
          }
        }
      }
    }
  }
});

test('a fully blocked rest keeps its first equal fallback and a complete public audit',()=>{
  let rays=0;
  const layout={
    rest:{},forward:[0,1],supplies:{x:0,y:0,z:0},journal:{x:2,y:0,z:0},
    actors:new Map([['archer',{x:-2,y:0,z:0}]]),logSeats:new Map(),
    sweep:()=>true,visual:{first(){rays++;return null;}}
  };
  const pose=restCameraPose(layout,1.6);
  assert.equal(pose.eye[0],0);
  assert.equal(rays,280,'only the first fallback needs the full foreground grid');
  const result=restViewAudit(layout,lens(pose,1.6),1.6);
  assert.equal(rays,560);
  assert.equal(result.clear,false);
  assert.equal(result.score,result.blocked.length*100);
});

test('the audit sees a pine crown that hides the party where collision reports a clear line',async()=>{
  const data=await packet(6),spatial=createWorldCombat(cteCampaignMap(data,data.campaign.manifest),data);
  const layout=placeMapRest(data,spatial,['archer','mage','knight']),fire=layout.campfire;
  // As on 2026-12-15: a lens just behind the camp's nearest pine, its trunk beside the line and its crown across it.
  const pine=data.placements.filter(row=>row.asset==='pine_a').sort((a,b)=>Math.hypot(a.x-fire.x,a.y-fire.y)-Math.hypot(b.x-fire.x,b.y-fire.y))[0];
  const d=Math.hypot(pine.x-fire.x,pine.y-fire.y),[dx,dy]=[(pine.x-fire.x)/d,(pine.y-fire.y)/d];
  const eye=[pine.x+dx*3-dy*.9,pine.y+dy*3+dx*.9,pine.z+3.6],lensThere={eye,target:[fire.x,fire.y,fire.z+.6],fov:38};
  assert.equal(layout.sweep({x:eye[0],y:eye[1],z:eye[2]},{x:fire.x,y:fire.y,z:fire.z+.6}),false);
  const result=restViewAudit(layout,lens(lensThere,1.6),1.6);
  assert(!result.clear);
  assert(result.cover>.3&&result.covering.includes(pine.id),describe(result));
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
