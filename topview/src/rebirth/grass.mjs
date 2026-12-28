import {THREE} from '../../characters/world-api.mjs';
import {seeded} from './ground.mjs';
import {foliageMaterial} from './foliage.mjs';

// Mountain grass as real blades. A patch covers roughly .8 m; neighbouring
// patches overlap so the meadow reads as one coat instead of separate tufts.
const kinds={
  turf:{height:[.06,.19],blades:[124,36],width:[.0033,.0115],radius:.44,curl:.75,dry:.18},
  meadow:{height:[.18,.43],blades:[104,32],width:[.0042,.0142],radius:.42,curl:.85,dry:.34},
  tall:{height:[.34,.74],blades:[74,18],width:[.0050,.021],radius:.34,curl:.95,dry:.62},
};
export const grassKinds=Object.keys(kinds);

// Level 2 stands where level 1 stood, blade for blade: root, height, lean and
// colour. Only the bend inside a blade is drawn straight, at the same coverage.
export function grassPatch(kind,tier,variant){
  const plain=tier===2,level=plain?1:tier;
  const {height,blades,width,radius,curl,dry}=kinds[kind],count=blades[level],steps=level?2:kind==='turf'?2:4;
  const r=k=>seeded(variant*97+level*13,k,kind.length*31+7);
  const p=[],n=[],c=[],index=[];
  let k=0;
  for(let b=0;b<count;b++){
    const a=r(k++)*6.2832,d=Math.sqrt(r(k++))*radius,x=Math.cos(a)*d,z=Math.sin(a)*d;
    const edge=1-(d/radius)**2*.45,h=(height[0]+(height[1]-height[0])*r(k++)**1.4)*edge;
    const heading=a*.35+r(k++)*6.2832,bend=curl*(.35+.9*r(k++)),w=width[level]*(.7+.7*r(k++));
    const dx=Math.cos(heading),dz=Math.sin(heading),sx=-dz,sz=dx,hue=Math.min(1,Math.max(0,dry+(r(k++)-.5)*.9)),start=p.length/3;
    let px=x,py=0,pz=z,angle=.10+r(k++)*.22;
    for(let s=0;s<=steps;s++){
      const t=s/steps,half=w*(1-t*t*.35)*(s===steps?0:1)*(t<.2?.8:1);
      // Blades light as one soft surface: mostly the ground's normal, a little of their own.
      const nx=-Math.sin(angle)*dx*.42+sx*.0,nz=-Math.sin(angle)*dz*.42,ny=.92;
      const len=Math.hypot(nx,ny,nz),occ=.40+.60*Math.min(1,(py/height[1])*1.5+t*.25);
      if(s===steps){p.push(px,py,pz);n.push(nx/len,ny/len,nz/len);c.push(occ,t*t*h/.45,hue);}
      else{
        p.push(px+sx*half,py,pz+sz*half,px-sx*half,py,pz-sz*half);
        for(const side of [.30,-.30]){const l=Math.hypot(nx+sx*side,ny,nz+sz*side);n.push((nx+sx*side)/l,ny/l,(nz+sz*side)/l);c.push(occ,t*t*h/.45,hue);}
      }
      const seg=h/steps;px+=dx*Math.sin(angle)*seg;pz+=dz*Math.sin(angle)*seg;py+=Math.cos(angle)*seg;angle+=bend/steps*1.5;
    }
    if(plain){
      // The two root corners, spread to keep the area of the bent blade, and its tip.
      for(const o of [0,3]){p[start*3+o]=x+(p[start*3+o]-x)*1.6;p[start*3+o+2]=z+(p[start*3+o+2]-z)*1.6;}
      index.push(start,start+1,start+steps*2);continue;
    }
    for(let s=0;s<steps-1;s++){const o=start+s*2;index.push(o,o+1,o+2,o+1,o+3,o+2);}
    const o=start+(steps-1)*2;index.push(o,o+1,o+2);
  }
  const g=new THREE.BufferGeometry();
  // Every segment is height/steps long. Bound even a fully curled blade
  // about the root, including the wider base of the distant tier.
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),radius+height[1]+(plain?2.3:1.4)*width[level]);
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(index);
  return g;
}

export function grassMaterial(fade){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78,metalness:0});
  material.name='REBIRTH grass';
  return foliageMaterial(material,{sway:.16,fade,key:'grass',thin:[1.15,1.05,.42],blade:true});
}
