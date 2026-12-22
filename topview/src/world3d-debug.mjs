import {THREE} from '../characters/world-api.mjs';

// The developer overlay inspects the actual authored collision packet.
export function showCollisionShapes(world,packet){
  const group=new THREE.Group();
  group.name='World collision debug';
  const colors={water:0x66c6ea,rock:0xeea35f,cliff:0xe57373,rail:0xecd88c,pier:0xd7a5f1,trunk:0xe8bc91};
  const layers=new Map();
  for(const face of packet.collision.surfaces){
    const color=colors[face.kind]??(face.landable?0x8dda89:0xe8ada1);
    if(!layers.has(color))layers.set(color,[]);
    const out=layers.get(color),data=face.points;
    for(let i=0;i<data.length;i+=9)for(const j of [0,3,3,6,6,0]){
      out.push(data[i+j],data[i+j+2]+.008,data[i+j+1]);
    }
  }
  for(const [color,positions] of layers){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    const material=new THREE.LineBasicMaterial({color,transparent:true,opacity:.45,depthTest:false,depthWrite:false});
    const lines=new THREE.LineSegments(geometry,material);
    lines.renderOrder=80;
    group.add(lines);
  }
  world.add(group);
  return group;
}

function dispose(group){
  group?.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});
  group?.removeFromParent();
}

function lines(world,name,positions,color){
  const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const mark=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color,depthWrite:false,depthTest:false,
    transparent:true,opacity:.78,toneMapped:false}));
  mark.name=name;mark.renderOrder=81;world.add(mark);
  return mark;
}

function wireEnvelope(buffer,shape){
  const {x,y,low,high,radius:r,grounded}=shape;
  const point=(a,z,d=r)=>[x+Math.cos(a)*d,z,y+Math.sin(a)*d];
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,b=a+Math.PI/8;
    for(const z of [low,high])buffer.push(...point(a,z),...point(b,z));
    if(i%4===0){
      buffer.push(...point(a,low),...point(a,high));
      if(!grounded)for(const [z,dir] of [[low,-1],[high,1]])for(let j=0;j<4;j++){
        const p=j*Math.PI/8,q=p+Math.PI/8;
        buffer.push(...point(a,z+dir*r*Math.sin(p),r*Math.cos(p)),...point(a,z+dir*r*Math.sin(q),r*Math.cos(q)));
      }
    }
  }
}

function hitboxes(world,e){
  const group=new THREE.Group(),ground=[],air=[];
  group.name='World actor hitboxes';
  for(const u of e.b.units){
    if(u.dead||u.hp<=0||u.eaterCapturedBy||u.honroMonsterState?.mergedInto||u.honroMonsterState?.attachedTo)continue;
    const shape=e.attackShape(u);
    for(const part of shape.parts??[shape])wireEnvelope(part.grounded?ground:air,part);
  }
  lines(group,'Ground opponent envelopes',ground,0xe1b362);
  lines(group,'Capsule envelopes',air,0x82d1e4);
  world.add(group);
  return group;
}

function impactLines(world,e,name,xyz,mark,blast,color){
  if(!xyz)return null;
  const {x,y,z}=xyz,pos=[x-.14,z+.012,y,x+.14,z+.012,y,x,z+.012,y-.14,x,z+.012,y+.14,x,z-.05,y,x,z+.24,y];
  if(mark||blast){
    const {at,radius}=mark??blast;
    let last;
    for(let i=0;i<=40;i++){
      const a=i*Math.PI/20,x=at.x+radius*Math.cos(a),y=at.y+radius*Math.sin(a);
      const point=mark?e.dropSurfacePoint(mark,x,y):{x,y,z:at.z+.03};
      if(last&&point)pos.push(last.x,last.z,last.y,point.x,point.z,point.y);
      last=point;
    }
  }
  return lines(world,name,pos,color);
}

export class WorldBattleDiagnostics {
  constructor(world,packet){
    this.world=world;this.packet=packet;
    this.queryCollision=new URLSearchParams(location.search).get('collision')==='1';
  }
  update(e,pred,options){
    const world=this.world;
    if(this.queryCollision||options?.debugWorldCollision){
      this.collision??=showCollisionShapes(world,this.packet);
    }else if(this.collision){dispose(this.collision);this.collision=null;}
    if(options?.debugWorldHitboxes){
      const key=JSON.stringify(e.b.units.map(u=>[u.id,u.x,u.y,u.hp>0,u.dead,u.honroVariant,u.honroType,u.tvHeading,
        u.airborne&&e.actorWorld(u),u.summonXYZ?.z,u.eaterCapturedBy,u.honroMonsterState]));
      if(key!==this.bodyKey){dispose(this.actors);this.actors=hitboxes(world,e);this.bodyKey=key;}
    }else if(this.actors){dispose(this.actors);this.actors=this.bodyKey=null;}
    if(e.inspectWorldImpact){
      if(this.prediction!==pred){
        dispose(this.expected);this.prediction=pred;
        this.expected=impactLines(world,e,'Expected impact',pred?.spatialImpact?.xyz??pred?.xyz,
          pred?.footprint,pred?.spatialImpact?.blast,0x97dfcf);
      }
      if(this.receipt!==e.lastWorldImpact){
        dispose(this.actual);this.receipt=e.lastWorldImpact;
        this.actual=impactLines(world,e,'Latest impact',this.receipt?.xyz,this.receipt?.footprint,this.receipt?.blast,0xf2a472);
      }
    }else if(this.prediction||this.receipt){
      dispose(this.expected);dispose(this.actual);
      this.prediction=this.receipt=this.expected=this.actual=null;delete e.lastWorldImpact;
    }
  }
  dispose(){
    for(const group of [this.collision,this.actors,this.expected,this.actual])dispose(group);
  }
}
