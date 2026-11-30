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
  const slab=u<joint?1:.92+.12*side;
  const cropLeft=.13+.10*drift+.041*Math.sin(v*4+index);
  const cropRight=.89+.095*side-.036*Math.sin(v*3.2+index);
  const wear=smoothstep(u,cropLeft-.055,cropLeft+.115)*
    (1-smoothstep(u,cropRight-.112,cropRight+.062));
  const gap=(1-smoothstep(Math.abs(u-joint+(v-.5)*.045),.008,.047))*
    (.29+.55*Math.sin(index*.95+1)**2);
  const footing=riser?lerp(1.18,1.63,smoothstep(v,.10,.96)):
    lerp(.96,1.25,1-smoothstep(v,.02,.52));
  const age=1+.127*drift+.092*side;
  const ledge=colorMix([1.22,1.47,1.67],[1.52,1.40,1.20],.50+.5*side);
  const dirt=colorMix([.79,1.16,.80],[1.09,1.02,.71],.5+.5*drift);
  // Thin moss and buried corners should extend through the cap and riser.
  // The remaining end of the first/last cap meets the existing dirt landing.
  const end=riser?1:index===0?smoothstep(v,0,.59):index===steps-1?1-smoothstep(v,.37,1):1;
  return colorMix(dirt,ledge,wear*(.38+.62*end))
    .map(value=>value*footing*age*slab*(1-.42*gap*wear));
}

function rampProfile(packet,map){
  const ramp=packet.connectors.find(link=>link.kind==='ramp');
  if(!ramp)return null;
  const center=side=>[(side[0][0]+side[1][0])/2,(side[0][1]+side[1][1])/2];
  const [a,b]=ramp.sides.map(side=>center(side));
  const xScale=packet.metersPerCell/map.tileWidth, zScale=packet.metersPerCell/map.tileHeight;
  const x0=a[0]*xScale,z0=a[1]*zScale;
  const dx=(b[0]-a[0])*xScale,dz=(b[1]-a[1])*zScale;
  const length=Math.hypot(dx,dz);
  const [p,q]=ramp.sides[0];
  const width=Math.hypot((p[0]-q[0])*xScale,(p[1]-q[1])*zScale);
  return ([x,,z])=>{
    const t=((x-x0)*dx+(z-z0)*dz)/(length*length);
    const s=((x-x0)*dz-(z-z0)*dx)/(length*width)+.5;
    return [s,t];
  };
}

function wornRamp(s,t,path,rock){
  const fade=smoothstep(t,0,.16)*(1-smoothstep(t,.84,1));
  const rim=smoothstep(Math.min(s,1-s),.02,.17);
  const sway=fade*(.105*Math.sin(t*12.3)+.052*Math.sin(t*23.1+1.8));
  const half=.34+fade*(.033*Math.sin(t*17.5+.36)+.038*Math.sin(t*34.8+1.15));
  const across=Math.abs(s-.5-sway);
  const center=1-smoothstep(Math.abs(s-.5-sway*.55),.18,.31);
  const tread=Math.max(center*.98,(1-smoothstep(across,half-.16,half+.055))*rim);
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
  const stone=Math.max(shelf(.16,.28,.174,.128,.58),shelf(.83,.61,.179,.167,-.64),
    .53*shelf(.15,.76,.127,.105,.82))*fade*rim*shoulder;
  const track=lerp(path,tread,fade*.92);
  const clay=colorMix([1.31,1.07,.73],[1.23,1.035,.81],fade);
  const earth=colorMix(clay,[.94,1.02,.89],bank);
  if(rock){
    const hue=colorMix([.81,.92,.82],[1.29,1.23,1.18],1-bank);
    return {track,stone,color:hue.map(value=>value*(.92+.12*stone))};
  }
  return {track,stone,color:colorMix(earth,[1.12,1.15,1.16],stone)};
}

/** Dress the fixed passage surface. Every generated point is interpolated
 * inside one authored quad. The stock ray meshes stay untouched.
 */
export function dressConnector(source,key,packet,map,rock=false){
  const ramp=key==='ramp', riser=key==='riser';
  const rampCoords=ramp?rampProfile(packet,map):null;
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
