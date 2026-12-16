import {THREE} from '../characters/world-api.mjs';
import {fireDisplay} from "./world3d-fire.mjs";
const flameSockets={
  'cave-candle':[0,.33,0],
  'cave-oil-lamp':[0,.32,0],
  'cave-work-lamp':[0,.303,-.29],
};

export function caveMountRotation(normal,yaw){
  const up=new THREE.Vector3(0,1,0);
  const rotation=new THREE.Quaternion();
  if(Math.abs(normal.y)<.60){
    const down=up.clone().negate().addScaledVector(normal,normal.y).normalize();
    const right=new THREE.Vector3().crossVectors(normal,down).normalize();
    rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,normal,down));
  }else rotation.setFromUnitVectors(up,normal);
  return rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up,yaw));
}

export function caveFlamePosition(placement){
  const {terrainPose,rotation=0,visual}=placement;
  const {scale=1,axes=[1,1,1]}=visual?.act1Model??{};
  const point=new THREE.Vector3(placement.x,placement.z,placement.y);
  const offset=new THREE.Vector3(...(flameSockets[placement.asset]??[0,.3,0]));
  offset.multiply(new THREE.Vector3(...axes)).multiplyScalar(scale);
  if(terrainPose){
    const {x,y,z}=terrainPose.normal;
    const normal=new THREE.Vector3(x,z,y).normalize();
    offset.applyQuaternion(caveMountRotation(normal,rotation));
    point.addScaledVector(normal,-terrainPose.embed);
  }
  return point.add(offset);
}

const V=THREE.Vector3;
const lamps={
  stone_lantern:[.20,6.6,4.25],'tavern-eave-lantern':[.13,8.4,4.8],
  'pine-torch':[.38,7.1,4.4],'cave-oil-lamp':[.13,2.6,3.8],
  'cave-candle':[.08,1.1,2],'cave-work-lamp':[.16,3.6,3.8],
};
function fixture(p,i){
  const {x,y,z,asset,scale=1,rotation=0}=p;
  const stone=asset==='stone_lantern',eave=asset==='tavern-eave-lantern';
  const at=stone?new V(x,z+.871*1.26*scale,y).add(new V(.0,0,.113*scale).applyAxisAngle(new V(0,1,0),rotation)):
    eave?new V(x,z+.18*scale,y):asset==='pine-torch'?new V(x,z+1.54*scale,y):caveFlamePosition(p);
  const light=at.clone();
  if(eave)light.add(new V(.0,-.13,.38).applyAxisAngle(new V(0,1,0),rotation));
  return {id:p.id,parent:p.mount?.parent,at,light,style:lamps[asset],steady:p.visual?.practicalLight,phase:i*2.4,scale};
}

// Editor and battle use the same four shadowless slots. Cache only immutable
// packet rows. The editor supplies a live iterable as placements are moved.
export function cavePracticalLights(world){
  let sources,fixtures=[],display,lit=0;
  const group=new THREE.Group();group.name='Practical light slots';
  const slots=Array.from({length:4},()=>{const l=new THREE.PointLight(0xffae62,0,4,2);group.add(l);return l;});
  const ndc=new V();
  return {
    dispose(){display?.dispose();group.removeFromParent();},
    stats:()=>({lights:lit,tongues:display?.count??0,fixtures:fixtures.length,motes:display?.motes??0,smoke:display?.smoke??0}),
    update(rows,camera,frame){
      const {battle:b,time=0,gain=1,skip=false,field,scenery}=frame??{};
      if(!frame||rows!==sources){
        fixtures=Array.from(rows).filter(p=>lamps[p.asset]&&!p.invalid).map(fixture);
        sources=rows;
      }
      lit=0;
      if(skip||!fixtures.length&&!b?.fires?.length&&!b?.embers?.length&&!scenery?.heat.size&&!scenery?.cinders.length){
        group.removeFromParent();
        for(const l of slots){l.intensity=0;l.name='';}
        display?.begin();display?.end();
        return;
      }
      if(!group.parent)world.add(group);
      display??=fireDisplay(group);
      display.begin();
      const options=[];
      const visible=at=>{
        ndc.copy(at).project(camera);
        return ndc.z<=1&&ndc.z>=-1&&Math.abs(ndc.x)<1.48&&Math.abs(ndc.y)<1.55;
      };
      const candidate=(id,at,power,reach,phase,priority,color=0xffae62)=>{
        if(power<.05)return;
        if(!visible(at))return;
        const flicker=1+.065*Math.sin(time*5+phase)+.042*Math.sin(time*10.3+phase);
        const cost=(1+ndc.x**2+ndc.y**2+.012*at.distanceTo(camera.position))/
          (priority*(slots.some(l=>l.name===id)?1.18:1));
        options.push({id,at,power:power*flicker,reach,cost,color});
      };
      for(const {id,parent,at,light,style:[h,power,reach],phase,steady,scale} of fixtures){
        if(field?.broken.has(id)||field?.broken.has(parent)||at.distanceToSquared(camera.position)>80**2||!visible(at))continue;
        const k=steady?1:Math.min(1,gain*1.35);
        if(k>.04){
          display.flame(at,h*scale*Math.sqrt(k),time,phase);
          candidate(id,light,k*power,reach,phase,1);
        }
      }
      for(const f of scenery?.heat.values()??b?.fires??[]){
        const row=field?.lookup(f.id);
        if(!row||field.broken.has(f.id))continue;
        const p=new V(f.x,f.z,f.y),phase=f.seed*6.28;
        const tree=row.family==='tree',roof=row.family==='house';
        if(roof){
          const angle=Math.atan2(f.y-row.y,f.x-row.x);
          p.set(row.x+Math.cos(angle)*1.7*row.scale,row.z+2.22*row.scale,row.y+Math.sin(angle)*1.7*row.scale);
        }else if(row.family==='logs')p.y=Math.min(p.y,row.z+.48*row.scale);
        if(!visible(p)||scenery?.inside&&field.room?.id===f.id)continue;
        const heat=f.shown??f.level,level=Math.ceil(heat);
        if(f.cool<1)display.wisp(p,f.cool,phase,!f.level);
        if(heat<.02)continue;
        const h=(.39*heat+.106*Math.max(0,heat-1))*(.9+.17*f.seed)*(tree||roof?1.27:1);
        display.flame(p,h,time,phase,level);
        if(tree||roof){
          for(let i=1;i<level;i++){
            const a=phase+i*2.4;
            const side=tree?new V(row.x+.31*Math.sin(a),Math.min(p.y+i*(.42+.19*f.seed)*row.scale,row.z+row.height*.81),row.y+.28*Math.cos(a)):
              p.clone().add(new V(.64*i,.21*i,0).applyAxisAngle(new V(0,1,0),row.rotation));
            display.flame(side,h*.73,time,phase+i*2.7,level-1);
          }
        }
        p.y+=h*.52;
        candidate(f.id,p,heat*(.75+1.65*heat),2.4+heat*1.28,phase,1.4+heat*.68);
      }
      for(const p of b?.embers??[])if(visible(ndc.set(p.x,p.z,p.y)))display.patch(p,time,field?.fire.slope(p));
      for(const c of scenery?.cinders??[]){
        if(!visible(c.at))continue;
        display.coals(c);
        if(!c.land)candidate(c.id,c.at,1.65*(1-c.age/1.18)**2,1.92,c.phase,.75,0xff4219);
      }
      display.end();
      const selected=[];
      for(const entry of options.sort((a,b)=>a.cost-b.cost)){
        if(selected.every(s=>s.at.distanceToSquared(entry.at)>2.25))selected.push(entry);
        if(selected.length===4)break;
      }
      // Keep surviving slots in place. Fade out a displaced source before reuse.
      const waiting=selected.filter(e=>!slots.some(l=>l.name===e.id));
      for(const l of slots){
        let next=selected.find(e=>e.id===l.name);
        if(!next&&l.intensity>.12&&options.some(e=>e.id===l.name))l.intensity*=.63;
        else{
          if(!next){next=waiting.shift();l.intensity=0;}
          if(!next){l.name='';continue;}
          l.name=next.id;l.color.setHex(next.color);l.position.copy(next.at);l.distance=next.reach;
          l.intensity+=(next.power-l.intensity)*(scenery?.heat.has(l.name)?.64:.39);
        }
        if(l.intensity>.05)lit++;
      }
    }
  };
}
