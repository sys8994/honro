import {THREE} from '../characters/world-api.mjs';

const unit=2*Math.PI;
const random=n=>{
  const h=Math.imul(n^(n>>>16),0x45d9f3b);
  return ((h^(h>>>16))>>>0)/4294967296;
};
const seedFor=id=>Array.from(id).reduce((sum,ch)=>Math.imul(sum,31)+ch.codePointAt(0)|0,123);

function groundHeight(positions,x,z,hint){
  for(let i=0;i<positions.length;i+=9){
    const [ax,ay,az,bx,by,bz,cx,cy,cz]=positions.slice(i,i+9);
    if(Math.abs(ay-hint)>.21&&Math.abs(by-hint)>.21&&Math.abs(cy-hint)>.21)continue;
    const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,dx=x-ax,dz=z-az;
    const area=ux*vz-uz*vx;
    if(Math.abs(area)<1.e-6)continue;
    const b=(dx*vz-dz*vx)/area,c=(ux*dz-uz*dx)/area;
    if(b>=0&&c>=0&&b+c<=1)return ay+b*(by-ay)+c*(cy-ay);
  }
  return null;
}

function chipGeometry(){
  const outline=[[-.94,-.29],[-.41,-.83],[.49,-.76],[.91,-.17],[.61,.63],[-.23,.81]];
  const shoulder=outline.map(([x,z],i)=>[x*(.63+i*.022),.62+(i%3)*.12,z*.71]);
  const foot=outline.map(([x,z])=>[x,-.08,z]);
  const vertices=[];
  const face=(a,b,c)=>vertices.push(...a,...b,...c);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    face(foot[i],shoulder[i],foot[j]);face(foot[j],shoulder[i],shoulder[j]);
    face(shoulder[j],shoulder[i],[.12,1,-.16]);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  return geo;
}

function tuftGeometry(){
  const vertices=[];
  for(let i=0;i<5;i++){
    const theta=i*2.39, dx=Math.cos(theta), dz=Math.sin(theta), height=.52+.47*random(i+24);
    const a=[dx*.12-dz*.16,0,dz*.12+dx*.16],b=[dx*.12+dz*.13,0,dz*.12-dx*.13];
    const c=[dx*.50-dz*.10,height*.64,dz*.50+dx*.10], d=[dx*.51+dz*.08,height*.57,dz*.51-dx*.08];
    vertices.push(...a,...b,...c,...b,...d,...c,...c,...d,dx*.94,height,dz*.94);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.computeVertexNormals();
  return geo;
}

/** Scatters respond to existing props and surface triangles, in metres. */
export function environmentInstances(map,packet,placed){
  const rocks=[],tufts=[],toes=[];
  const {grass,cliff,bank}=packet.surfaces;
  const [x0,z0,x1,z1]=packet.bounds;
  const inField=(x,z)=>x>=x0&&x<=x1&&z>=z0&&z<=z1;
  const crosses=packet.connectors.concat(packet.bridges).map(link=>{
    const [a,b]=link.sides, mx=packet.metersPerCell/map.tileWidth, mz=packet.metersPerCell/map.tileHeight;
    const from=[(a[0][0]+a[1][0])*.5*mx,(a[0][1]+a[1][1])*.5*mz];
    const to=[(b[0][0]+b[1][0])*.5*mx,(b[0][1]+b[1][1])*.5*mz];
    const margin=Math.hypot((a[0][0]-a[1][0])*mx,(a[0][1]-a[1][1])*mz)*.5+.44;
    return {from,to,margin};
  });
  function clear(x,z){
    return inField(x,z)&&crosses.every(({from:[a,b],to:[c,d],margin})=>{
      const u=c-a,v=d-b,t=THREE.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1);
      return Math.hypot(a+t*u-x,b+t*v-z)>margin;
    });
  }
  function stone(x,y,z,s,n,wet=false){
    const shade=wet?0x626155:random(n+90)>.48?0x595b50:0x6b6c61;
    rocks.push([x,y-.022,z,s,s*(.32+.36*random(n+17)),s*(.54+.44*random(n+3)),shade,n]);
  }
  function tuft(x,y,z,s,n,wet=false){
    const shade=wet?0x666c47:random(n+72)>.38?0x778059:0x575e46;
    tufts.push([x,y-.006,z,s,s*(.63+.65*random(n-15)),s,shade,n]);
  }
  function scatter(x,y,z,seed,kind){
    const pine=kind==='pine',talus=kind==='talus';
    const heading=random(seed+501)*unit;
    for(let i=0;i<(talus?5:pine?11:8);i++){
      const n=seed+i*3121, radius=(pine?.28:.23)+random(n-1)*(talus?.79:1.06);
      const angle=heading+(random(n)*2-1)*(pine?1.62:2.18);
      const px=x+Math.cos(angle)*radius,pz=z+Math.sin(angle)*radius;
      if(!clear(px,pz))continue;
      const py=groundHeight(grass,px,pz,y);
      if(py===null)continue;
      if(i%3===0||talus)stone(px,py,pz,.075+random(n+6)*(talus?.27:.19),n);
      else tuft(px,py,pz,.10+random(n+6)*.18,n);
    }
  }
  for(const [id,{asset,transform}] of placed){
    const {x,y,z}=transform.at;
    if(asset.startsWith('pine'))scatter(x,y,z,seedFor(id),'pine');
    if(asset.startsWith('rock')||['bedrock','schist','shrine','stump'].includes(asset)){
      scatter(x,y,z,seedFor(id),'stone');
    }
  }
  for(let i=0;i<cliff.length&&rocks.length<275;i+=9){
    if(random(i+1251)>.055)continue;
    const v=[0,3,6].reduce((low,j)=>cliff[i+j+1]<cliff[i+low+1]?j:low,0)+i;
    const x=cliff[v],y=cliff[v+1],z=cliff[v+2],base=Math.round(y/packet.metersPerLevel)*packet.metersPerLevel;
    if(Math.abs(y-base)<.13&&clear(x,z)&&!rocks.some(p=>Math.hypot(p[0]-x,p[2]-z)<.66)){
      scatter(x,base,z,i+882,'talus');
    }
  }
  // Fit low weathered skirts to the original dry side of a surveyed scarp.
  // Both ends stay under the visual face and the outer lip follows the survey.
  const mx=packet.metersPerCell/map.tileWidth,mz=packet.metersPerCell/map.tileHeight;
  for(const {line,high,low} of map.relief.faces){
    for(let i=1;i<line.length;i++){
      const [ax,az]=line[i-1],[bx,bz]=line[i];
      const dx=(bx-ax)*mx,dz=(bz-az)*mz,length=Math.hypot(dx,dz);
      if(length<.62)continue;
      const ux=dx/length,uz=dz/length, y=low*packet.metersPerLevel;
      for(let j=.46;j<length-.3;j+=.72+random(Math.round(j*130+ax+az*5))*.79){
        const x=ax*mx+ux*j,z=(az+high*map.relief.rise)*mz+uz*j;
        if(!clear(x,z))continue;
        const seed=Math.round(x*93+z*77);
        if(random(seed+323)>.78)continue;
        const outward=[1,-1].find(s=>groundHeight(grass,x+uz*.36*s,z-ux*.36*s,y)!==null);
        if(!outward)continue;
        const nx=uz*outward,nz=-ux*outward;
        const point=(along,recess,dy)=>[x+ux*along+nx*recess,y+dy,z+uz*along+nz*recess];
        const spread=.71+.61*random(seed+7);
        const a=point(-.39*spread,-.11,.02),b=point(-.26*spread,-.09,.085+random(seed+19)*.10);
        const c=point(.28*spread,-.16,.11+random(seed+41)*.09);
        const d=point(.47*spread,.11,.014),e=point(.21,.36+random(seed+23)*.18,.018),f=point(-.24*spread,.28,.016);
        if([d,e,f].some(([x,,z])=>!clear(x,z)||groundHeight(grass,x,z,y)===null))continue;
        toes.push(...a,...b,...f,...b,...c,...e,...b,...e,...f,...c,...d,...e);
      }
    }
  }
  for(let i=0;i<bank.length;i+=9){
    if(random(i+829)>.026)continue;
    const x=(bank[i]+bank[i+3]+bank[i+6])/3,y=(bank[i+1]+bank[i+4]+bank[i+7])/3,z=(bank[i+2]+bank[i+5]+bank[i+8])/3;
    const shelf=Math.ceil(y/packet.metersPerLevel)*packet.metersPerLevel-y;
    if(shelf<.03||shelf>.13||!clear(x,z)||rocks.some(p=>Math.hypot(p[0]-x,p[2]-z)<.42))continue;
    stone(x,y,z,.08+random(i+13)*.13,i,true);
    if(shelf<.07&&random(i+91)>.64)tuft(x,y,z,.15+random(i)*.07,i,true);
  }
  return {rocks,tufts,toes};
}

export function buildWorldEnvironment(map,packet,propsReport,group,textures){
  const {rocks,tufts,toes}=environmentInstances(map,packet,propsReport.placed);
  const pose=new THREE.Object3D();
  const color=new THREE.Color();
  function batch(name,geometry,instances,side){
    const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.91,side});
    const mesh=new THREE.InstancedMesh(geometry,material,instances.length);
    mesh.name=name;
    instances.forEach(([x,y,z,w,h,d,shade,seed],i)=>{
      pose.position.set(x,y,z);
      pose.scale.set(w,h,d);
      pose.rotation.y=random(seed-12)*unit;
      pose.updateMatrix();
      mesh.setMatrixAt(i,pose.matrix);
      mesh.setColorAt(i,color.setHex(shade));
    });
    mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  // Added to its own scene group. Movement, aim and selection never raycast it.
  batch('Weathered fragments',chipGeometry(),rocks,THREE.FrontSide);
  batch('Pine verge and creek grass',tuftGeometry(),tufts,THREE.DoubleSide);
  if(toes.length){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(toes,3));
    const uv=[];
    for(let i=0;i<toes.length;i+=3)uv.push(toes[i]*.53,toes[i+2]*.53);
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({
      color:0x94968a,roughness:1,side:THREE.DoubleSide,
      map:textures?.get('cc0-granite-color')??null,normalMap:textures?.get('cc0-granite-normal')??null,
      normalScale:new THREE.Vector2(.37,.37),
    });
    const skirt=new THREE.Mesh(geometry,material);
    skirt.name='Weathered scarp toe';
    skirt.receiveShadow=true;
    group.add(skirt);
  }
  return {stones:rocks.length,tufts:tufts.length,toeTriangles:toes.length/9};
}
