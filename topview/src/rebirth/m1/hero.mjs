import {THREE} from '../../../characters/world-api.mjs';
import {applyShadowPolicy} from '../../world3d-shadow.mjs';
import {loadModels} from '../cover.mjs';
import {seeded} from '../ground.mjs';
import {bridgeModel,skidModel} from './hero-span.mjs';
import {createBinder} from './hero-kit.mjs';
import {furrowMaterial,furrows,layOn} from './hero-ground.mjs';
import {heroLayout} from './hero-layout.mjs';
import {clothMaterial,createTree,loadTree} from './hero-tree.mjs';

// The made things of the pass: the sacred tree and its stones, the woodcutters'
// yard, the wreck, the footbridge. One factory, one frame step, one dispose.
const quiet=(what,job)=>job.catch(error=>{console.warn('REBIRTH pass set missing',what,error?.message);return null;});
export const loadHero=()=>Promise.all([quiet('tree',loadTree()),quiet('kit',loadModels('pass/pass-kit.glb'))]).then(([tree,kit])=>({tree,kit}));

// Before the prop set is built: the kit borrows the pictures of the R2 sets
// (order as loaded by rebirth/index.mjs) and then stands among them.
export function openHero(assets,inn,sets){
  const [pine,shrubs,,props]=sets;
  if(!assets||!inn||!pine||!shrubs||!props)return null;
  const binder=createBinder({inn,pine,shrubs,props});
  binder.bind(assets.kit);
  return {...assets,binder};
}
export const ownedBridges=packet=>new Set((packet.cte?.links??[]).filter(l=>l.kind==='bridge'&&l.style==='timber'&&l.members).map(l=>l.id));
// What is left of the deck surface once those bridges are taken out of it.
export function otherDecks(packet,geometry,owned=ownedBridges(packet)){
  const links=packet.cte.links.filter(l=>owned.has(l.id)),p=geometry.getAttribute('position'),from=geometry.index,index=[];
  const count=(from??p).count,at=i=>from?from.getX(i):i;
  for(let i=0;i<count;i+=3){
    const ids=[at(i),at(i+1),at(i+2)],x=ids.reduce((s,k)=>s+p.getX(k)/3,0),y=ids.reduce((s,k)=>s+p.getZ(k)/3,0);
    if(!links.some(({start,dir,across,length,width})=>{const a=x-start[0],b=y-start[1],t=a*dir[0]+b*dir[1],u=a*across[0]+b*across[1];return t>-.8&&t<length+.8&&Math.abs(u)<width/2+.4;}))index.push(...ids);
  }
  if(!index.length)return null;
  const rest=geometry.clone();rest.setIndex(index);return rest;
}

const {lerp}=THREE.MathUtils,tierAt=[17,38];
export function createHero({tree,kit,binder},{ground,look,pass,packet,props}){
  const group=new THREE.Group(),owned=[],own=r=>{owned.push(r);return r;},rows=heroLayout(pass);
  group.name='REBIRTH pass';
  const carried=new Map();for(const p of packet.placements??[])if(!carried.has(p.id))carried.set(p.id,p);
  const still=(geometry,material,name,shadow=true)=>{const m=new THREE.Mesh(geometry,material);m.name='REBIRTH '+name;m.castShadow=shadow;m.receiveShadow=true;m.raycast=()=>{};m.matrixAutoUpdate=false;group.add(m);return m;};
  const v=new THREE.Vector3(),stand=(mesh,row,y)=>{mesh.position.set(row.x,y,row.y);mesh.rotation.y=row.rotation??0;mesh.scale.setScalar(row.scale??1);mesh.updateMatrix();mesh.updateMatrixWorld(true);return mesh;};
  const cloths=[],tiered=[];let cloth=null,crown=null;
  const drape=(asset,row,y)=>{for(const {geometry} of kit?.get(asset+'_cloth')?.[0]??[]){cloth??=own(clothMaterial(binder));cloths.push([stand(still(geometry,cloth,asset+' cloth',false),row,y),row]);}};

  // Whatever the packet carries is drawn by the prop set, with its own body,
  // tiers and shadows. The rest is only seen.
  const wanted=new Map(rows.map(row=>[row.id,row]));
  for(const p of packet.placements??[])if(p.asset==='dangsan'||kit?.has(p.asset))wanted.set(p.id,{...p,carried:true});
  for(const row of wanted.values()){
    const height=ground.height(row.x,row.y);
    if(row.asset==='dangsan'){
      if(row.carried)props.hidden.add(row.id);
      if(!tree||crown)continue;
      crown=createTree(tree,{binder,look,ground,at:[row.x,row.y],yaw:row.rotation??0});group.add(crown.group,crown.carpet);
      continue;
    }
    const y=row.carried?(row.z??height)+(ground.lift?.(row.x,row.y)??0):height-.03;
    drape(row.asset,row,y);
    if(row.carried||!kit?.has(row.asset))continue;
    const levels=kit.get(row.asset),meshes=levels.map(parts=>parts.map(({geometry,material})=>stand(still(geometry,material,row.asset,false),row,y)));
    // The lens chooses what is drawn, never what casts: the nearest copy keeps the shade.
    for(const {geometry,material} of levels[0])if(material.name!=='HR_ash')applyShadowPolicy(stand(still(geometry,material,row.asset+' shade'),row,y),'proxy');
    meshes.forEach((list,i)=>{for(const m of list)m.visible=!i;});tiered.push({at:new THREE.Vector3(row.x,y+.8,row.y),meshes,level:0});
  }

  // Shaped here, because only here is the ground final.
  const shaped=(model,name)=>{for(const [key,part] of model.parts){
    const g=own(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(part.position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(part.normal,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(part.uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(part.color,3));g.setIndex(part.index);
    still(g,binder.material(key),name).updateMatrixWorld(true);}};
  const height=(x,y)=>ground.height(x,y),bridges=ownedBridges(packet);
  for(const [i,link] of (packet.cte?.links??[]).filter(l=>bridges.has(l.id)).entries())shaped(bridgeModel(link,height,i+1),'footbridge');
  for(const [i,chute] of (pass.logs??[]).entries())shaped(skidModel(chute,height,i+1,(x,y)=>1-THREE.MathUtils.smoothstep(ground.road(x,y),.8,2.5)),'log chute');

  // Chips where the axe falls, bark along the chute, furrows round the wreck.
  const strewn=[],near=(row,x,y)=>{const c=Math.cos(row.rotation??0),s=Math.sin(row.rotation??0);return [row.x+c*x+s*y,row.y+c*y-s*x];},cell=i=>[i*.25+.004,.754,i*.25+.246,.996];
  const strew=(row,count,reach,cells,size,salt)=>{for(let i=0;i<count;i++){const a=seeded(i,salt,55)*6.283,r=reach*seeded(i,salt+1,55)**.6,[x,y]=near(row,Math.cos(a)*r,Math.sin(a)*r),t=.55+.45*seeded(i,salt+2,55);strewn.push({x,y,size:size*(.7+.6*seeded(i,salt+3,55)),spin:seeded(i,salt+4,55)*6.283,cell:cell(cells[i%cells.length]),rgb:[t,t*.90,t*.74]});}};
  for(const row of wanted.values()){
    if(row.asset==='chop_block')strew(row,11,1.25,[0,1,1],.85,3);
    if(/^wood_rick/.test(row.asset))strew(row,5,1.5,[1,2],.8,11);
    if(row.asset==='lean_to')strew(row,5,1.5,[2,3],1.0,19);
  }
  for(const [k,chute] of (pass.logs??[]).entries())for(let i=0;i<9;i++){const t=chute.run*seeded(i,k,57),l=Math.hypot(...chute.dir),u=(seeded(i,k,58)-.5)*2.4;strew({x:chute.xy[0]+(chute.dir[0]*t-chute.dir[1]*u)/l,y:chute.xy[1]+(chute.dir[1]*t+chute.dir[0]*u)/l},1,.3,[i%2?1:2],.8,31+i);}
  const chips=binder.material('HR_fringe');
  if(strewn.length&&chips)still(own(layOn(ground,strewn,cell(1))),chips,'chips',false).updateMatrixWorld(true);
  // What came down between the poles scored the bed the whole way.
  const furrow=own(furrowMaterial());
  for(const [k,{xy:[x,y],dir:[cx,cy],run}] of (pass.logs??[]).entries()){
    const l=Math.hypot(cx,cy),line=(from,to,u,width,strength,salt)=>({width,strength,points:Array.from({length:6},(_,i)=>{const t=lerp(from,to,i/5)*run,v=u+(seeded(i,salt+k*9,93)-.5)*.30;return [x+(cx*t-cy*v)/l,y+(cy*t+cx*v)/l];})});
    const bed=still(own(furrows(ground,[line(.02,.55,-.18,.10,.8,1),line(.30,.98,.24,.085,.9,2),line(.62,.99,-.34,.07,.75,3)])),furrow,'chute furrows',false);bed.renderOrder=905;bed.updateMatrixWorld(true);
  }
  const wreck=[...wanted.values()].find(r=>r.asset==='cart_wreck');
  if(wreck){
    const track=(points,width,strength)=>({points:points.map(p=>near(wreck,...p)),width,strength});
    // Two rims that locked and slid; then hooves, straight off the path.
    const marks=still(own(furrows(ground,[track([[-7.4,-1.5],[-5.2,-1.3],[-3.2,-.5],[-1.7,.5],[-.5,1.1]],.085,1),track([[-7.2,-.2],[-5.0,.1],[-3.4,1.0],[-2.2,2.0],[-.6,2.2],[.8,1.6]],.095,.95),
      track([[2.5,.4],[3.3,.2],[3.9,.5]],.075,.9),track([[3.4,.9],[4.3,.7],[5.0,1.0]],.07,.8),track([[4.8,.2],[5.7,.3],[6.5,-.1]],.065,.7),track([[3.0,1.6],[4.4,1.5],[6.1,.9],[7.6,.7]],.035,.8)])),furrow,'drag marks',false);marks.renderOrder=905;marks.updateMatrixWorld(true);
  }

  return {
    group,tree:crown,rows,
    // Placements whose old look is replaced; the prop set skips them.
    hidden:[...wanted.values()].filter(r=>r.carried&&r.asset==='dangsan').map(r=>r.id),
    update(time,camera,above=null){
      crown?.update(time,camera,above);
      for(const t of tiered){
        const d=t.at.distanceTo(camera.position),next=d<tierAt[0]?0:d<tierAt[1]?1:2,level=Math.min(next,t.meshes.length-1);
        if(level===t.level||Math.abs(d-tierAt[Math.min(level,t.level)])<.8)continue;
        t.meshes.forEach((list,i)=>{for(const m of list)m.visible=i===level;});t.level=level;
      }
      for(const [m,row] of cloths)m.visible=v.set(row.x,m.position.y,row.y).distanceTo(camera.position)<45;
    },
    dispose(){crown?.dispose();for(const r of owned)r.dispose();binder.dispose();},
  };
}
