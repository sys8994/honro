// Rain that stayed in the hollows of a level yard. Each is a thin dark mirror.
import {THREE} from '../../../characters/world-api.mjs';

/** rows: [x, y, z, radius, stretch?, yaw?] in map metres, z the ground they lie on. */
export function createPuddles(ctx,rows){
  const at=[],shade=[],index=[],n=34;
  rows.forEach(([x,y,z,r,stretch=1.5,yaw=0],k)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),first=at.length/3,phase=ctx.rng(k,77)*6.3;
    at.push(x,z+.045,y);shade.push(0,0,0,.80);
    for(const [scale,alpha] of [[.80,.80],[1,0]])for(let i=0;i<n;i++){const a=i/n*Math.PI*2,q=r*scale*(1+.16*Math.sin(a*2+phase)+.10*Math.sin(a*3+phase*2.1)+.05*Math.sin(a*7+phase)),u=Math.cos(a)*q*stretch,v=Math.sin(a)*q;at.push(x+u*c-v*s,z+.045,y+u*s+v*c);shade.push(0,0,0,alpha);}
    for(let i=0;i<n;i++){const j=(i+1)%n,a=first+1+i,b=first+1+j,p=a+n,q=b+n;index.push(first,b,a,a,b,q,a,q,p);}
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(at.map((_,i)=>i%3===1?1:0),3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(shade.map((v,i)=>i%4===3?v:1),4));g.setIndex(index);
  const m=ctx.own(new THREE.MeshStandardMaterial({color:0x1b2a3c,roughness:.07,metalness:.62,vertexColors:true,transparent:true,depthWrite:false,envMapIntensity:3.4,polygonOffset:true,polygonOffsetFactor:-2}));
  const o=ctx.mesh(g,m,{role:'none'});o.name='puddles';o.castShadow=false;o.receiveShadow=false;o.renderOrder=3;o.raycast=()=>{};return o;
}
