import {THREE} from '../characters/world-api.mjs';

const {lerp,smoothstep}=THREE.MathUtils;
const row=[0,.14,.43,.78,1];
const column=[0,.09,.22,.43,.62,.80,.93,1];

export function isConnectorSurface(key){
  return key==='ramp'||key==='stairs'||key==='riser';
}

function colorMix(from,to,amount){
  return from.map((value,i)=>lerp(value,to[i],amount));
}

function wornStep(u,v,index,riser,steps){
  const drift=Math.sin(index*2.37+.67), side=Math.cos(index*1.81-.3);
  const joint=.442+.17*drift;
  const slab=u<joint?1.04:.91+.14*side;
  // Carry the asymmetrical buried corners across the top lip and its riser.
  const lip=riser?0:v;
  const cropLeft=.135+.105*drift+.075*Math.sin(lip*2.9+index);
  const cropRight=.87+.092*side-.069*Math.sin(lip*3.4+index+.6);
  const wear=smoothstep(u,cropLeft-.033,cropLeft+.14)*
    (1-smoothstep(u,cropRight-.14,cropRight+.033));
  const gap=(1-smoothstep(Math.abs(u-joint+(v-.5)*.045),.008,.047))*
    (.29+.55*Math.sin(index*.95+1)**2);
  const footing=riser?lerp(1.28,1.65+.18*drift,smoothstep(v,.10,.96)):
    lerp(.98,1.21+.1*side,1-smoothstep(v,.02,.52));
  const age=1+.127*drift+.092*side;
  const ledge=colorMix([1.22,1.47,1.67],[1.52,1.40,1.20],.50+.5*side);
  const dirt=colorMix([.99,1.34,.79],[1.31,1.23,.83],.5+.5*drift);
  // A skewed soil line at each landing breaks up the square first and last cap.
  const end=riser?1:index===0?smoothstep(v,0,.42+.38*u):
    index===steps-1?1-smoothstep(v,.24+.31*u,1):1;
  const stone=wear*end;
  return colorMix(dirt,ledge,stone)
    .map(value=>value*footing*lerp(1,age*slab*(1-.42*gap),stone));
}

function rampProfile(packet,map,ramp=packet.connectors.find(link=>link.kind==='ramp')){
  if(!ramp)return null;
  const center=side=>[(side[0][0]+side[1][0])/2,(side[0][1]+side[1][1])/2];
  const [a,b]=ramp.sides.map(side=>center(side));
  const xScale=packet.metersPerCell/map.tileWidth, zScale=packet.metersPerCell/map.tileHeight;
  const x0=a[0]*xScale,z0=a[1]*zScale;
  const dx=(b[0]-a[0])*xScale,dz=(b[1]-a[1])*zScale;
  const length=Math.hypot(dx,dz);
  const [p,q]=ramp.sides[0];
  const width=Math.hypot((p[0]-q[0])*xScale,(p[1]-q[1])*zScale);
  const project=([x,,z])=>{
    const t=((x-x0)*dx+(z-z0)*dz)/(length*length);
    const s=((x-x0)*dz-(z-z0)*dx)/(length*width)+.5;
    return [s,t];
  };
  return {project,foot:ramp.levels[0]*packet.metersPerLevel};
}

const footTrackWeight=s=>.76*smoothstep(s,.23,.45)*(1-smoothstep(s,.70,.97));

// The path authoring feather treats the cut at the ramp foot as an outer edge.
// Restore the tread there, using only the existing triangles against that cut.
export function dressRampLanding(source,packet,map){
  const ramp=rampProfile(packet,map);
  if(!ramp)return source;
  const names=['position','uv','terrainField'];
  const attrs=names.map(name=>source.getAttribute(name));
  const arrays=attrs.map(()=>[]);
  const read=i=>attrs.map(attr=>Array.from({length:attr.itemSize},(_,axis)=>
    attr.array[i*attr.itemSize+axis]));
  const write=vertex=>vertex.forEach((values,k)=>arrays[k].push(...values));
  let changed=false;
  for(let i=0;i<attrs[0].count;i+=3){
    const points=[read(i),read(i+1),read(i+2)];
    const projected=points.map(([p])=>ramp.project(p));
    const onFoot=([s,t],j)=>s>=-.0001&&s<=1.0001&&Math.abs(t)<.0001&&
      Math.abs(points[j][0][1]-ramp.foot)<.0001;
    const edge=projected.findIndex((p,j)=>onFoot(p,j)&&onFoot(projected[(j+1)%3],(j+1)%3)&&
      projected[(j+2)%3][1]<-.0001);
    if(edge<0){points.forEach(write);continue;}
    const next=(edge+1)%3, opposite=points[(edge+2)%3];
    const left=points[edge], right=points[next];
    const s0=projected[edge][0], s1=projected[next][0];
    const cuts=[.45,.70].map(s=>(s-s0)/(s1-s0)).filter(t=>t>0&&t<1).sort((a,b)=>a-b);
    const rim=[0,...cuts,1].map(t=>{
      const vertex=left.map((values,k)=>values.map((a,j)=>lerp(a,right[k][j],t)));
      vertex[2][3]=Math.max(vertex[2][3],footTrackWeight(lerp(s0,s1,t)));
      return vertex;
    });
    for(let j=1;j<rim.length;j++){
      write(rim[j-1]);write(rim[j]);write(opposite);
    }
    changed=true;
  }
  if(!changed)return source;
  const geometry=new THREE.BufferGeometry();
  names.forEach((name,i)=>geometry.setAttribute(name,new THREE.Float32BufferAttribute(arrays[i],attrs[i].itemSize)));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function wornRamp(s,t,path,rock){
  const fade=smoothstep(t,0,.16)*(1-smoothstep(t,.84,1));
  const rim=smoothstep(Math.min(s,1-s),.02,.17);
  const sway=fade*(.137*Math.sin(t*10.8)+.054*Math.sin(t*20.2+1.8));
  const half=.31+fade*(.049*Math.sin(t*14.8+.36)+.042*Math.sin(t*28.8+1.15));
  const across=Math.abs(s-.5-sway);
  const center=1-smoothstep(Math.abs(s-.5-sway*.65),.15,.27);
  const tread=Math.max(center*.97,(1-smoothstep(across,half-.13,half+.075))*rim);
  const bank=smoothstep(across,.18,.45);
  const shelf=(x,y,width,length,slant)=>{
    const along=(t-y)/length;
    const side=(s-x-(t-y)*slant)/width;
    const cut=Math.max(Math.abs(side)+.35*Math.abs(along),Math.abs(along)+.24*Math.abs(side));
    return 1-smoothstep(cut,.48,1.0);
  };
  // The exposed rock belongs to the shoulders. Leave the central tread
  // continuous in projection, including where it meets both clay landings.
  const shoulder=smoothstep(Math.abs(s-.5),.19,.30);
  const stone=Math.max(shelf(.16,.27,.186,.193,.63),shelf(.84,.64,.199,.183,-.61),
    .63*shelf(.17,.83,.146,.123,.68))*fade*rim*shoulder;
  const track=lerp(lerp(footTrackWeight(s),path,smoothstep(t,0,.15)),tread,fade*.92);
  const clay=colorMix([1,1,1],[1.16,1.035,.84],fade);
  const earth=colorMix(clay,[.94,1.02,.89],bank*fade);
  if(rock){
    const hue=colorMix([.81,.92,.82],[1.29,1.23,1.18],1-bank);
    return {track,stone,color:hue.map(value=>value*(.92+.12*stone))};
  }
  return {track,stone,color:colorMix(earth,[.92,.96,.91],stone)};
}

// Subdivide inside each compiled Hybrid face so artwork follows the same
// piecewise-planar passage that movement and projectile queries use.
function dressHybridRamp(source,packet,map,rock){
  const profiles=packet.connectors.filter(link=>link.kind==='ramp').map(link=>rampProfile(packet,map,link));
  const names=['position','uv','terrainField','normal'];
  const attrs=names.map(name=>source.getAttribute(name));
  const arrays=attrs.map(()=>[]);
  const colors=[],stones=[],divisions=3;
  for(let first=0;first<attrs[0].count;first+=3){
    const sample=(attr,u,v)=>Array.from({length:attr.itemSize},(_,axis)=>{
      const k=first*attr.itemSize+axis;
      return attr.array[k]*(1-u-v)+attr.array[k+attr.itemSize]*u+attr.array[k+attr.itemSize*2]*v;
    });
    const center=sample(attrs[0],1/3,1/3);
    const profile=profiles.find(({project})=>project(center).every(p=>p>=-.01&&p<=1.01));
    const vertex=(u,v)=>{
      const data=attrs.map(attr=>sample(attr,u/divisions,v/divisions));
      const [s,t]=profile?.project(data[0])??[.5,.5];
      const wear=profile?wornRamp(s,t,data[2][3],rock):{track:data[2][3],stone:0,color:[1,1,1]};
      data[2][3]=wear.track;
      data.forEach((values,i)=>arrays[i].push(...values));
      colors.push(...wear.color);
      stones.push(wear.stone);
    };
    for(let u=0;u<divisions;u++)for(let v=0;u+v<divisions;v++){
      vertex(u,v);vertex(u+1,v);vertex(u,v+1);
      if(u+v+1<divisions){vertex(u+1,v);vertex(u+1,v+1);vertex(u,v+1);}
    }
  }
  const geometry=new THREE.BufferGeometry();
  names.forEach((name,i)=>geometry.setAttribute(name,new THREE.Float32BufferAttribute(arrays[i],attrs[i].itemSize)));
  geometry.normalizeNormals();
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('connectorStone',new THREE.Float32BufferAttribute(stones,1));
  geometry.computeBoundingSphere();
  return geometry;
}

/** Dress the fixed passage surface. Every generated point is interpolated
 * inside one authored quad. The stock ray meshes stay untouched.
 */
export function dressConnector(source,key,packet,map,rock=false){
  const ramp=key==='ramp', riser=key==='riser';
  if(ramp&&packet.elevationRevision)return dressHybridRamp(source,packet,map,rock);
  const rampCoords=ramp?rampProfile(packet,map)?.project:null;
  const positions=[], uv=[], fields=[], colors=[], stones=[];
  const pos=source.getAttribute('position');
  const mapUV=source.getAttribute('uv');
  const terrain=source.getAttribute('terrainField');
  for(let first=0;first<pos.count;first+=6){
    const corners=[first,first+1,first+2,first+5];
    const read=attr=>corners.map(i=>Array.from({length:attr.itemSize},(_,axis)=>
      attr.array[i*attr.itemSize+axis]));
    const p=read(pos), f=read(terrain), tex=read(mapUV);
    const index=first/6+(riser?1:0);
    const seam=.442+.17*Math.sin(index*2.37+.67);
    const lateral=(riser?[...column,1-seam-.024,1-seam,1-seam+.024]:ramp?column:
      [...column,seam-.024,seam,seam+.024]).sort((a,b)=>a-b);
    const sample=(series,u,v)=>series[0].map((a,i)=>
      lerp(lerp(a,series[1][i],u),lerp(series[3][i],series[2][i],u),v));
    const grid=row.map(v=>lateral.map(u=>{
      const point=sample(p,u,v), ground=sample(f,u,v);
      let tint,stone=0;
      if(rampCoords){
        const [s,t]=rampCoords(point);
        const profile=wornRamp(s,t,ground[3],rock);
        ground[3]=profile.track;
        tint=profile.color;
        stone=profile.stone;
      }else{
        tint=wornStep(riser?1-u:u,v,index,riser,pos.count/6);
      }
      return {point,uv:sample(tex,u,v),ground,tint,stone};
    }));
    for(let j=0;j<row.length-1;j++){
      for(let i=0;i<lateral.length-1;i++){
        const [a,b]=[grid[j][i],grid[j][i+1]];
        const [d,c]=[grid[j+1][i],grid[j+1][i+1]];
        for(const vertex of [a,b,c,a,c,d]){
          positions.push(...vertex.point);
          uv.push(...vertex.uv);
          fields.push(...vertex.ground);
          colors.push(...vertex.tint);
          if(ramp)stones.push(vertex.stone);
        }
      }
    }
  }
  const visible=new THREE.BufferGeometry();
  visible.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  visible.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  visible.setAttribute('terrainField',new THREE.Float32BufferAttribute(fields,4));
  visible.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  if(ramp)visible.setAttribute('connectorStone',new THREE.Float32BufferAttribute(stones,1));
  visible.computeVertexNormals();
  visible.computeBoundingSphere();
  return visible;
}
