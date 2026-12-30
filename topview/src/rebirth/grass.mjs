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

export function grassPatch(kind,level,variant){
  const {height,blades,width,radius,curl,dry}=kinds[kind],count=blades[level],steps=level?2:kind==='turf'?2:4;
  const r=k=>seeded(variant*97+level*13,k,kind.length*31+7);
  const p=[],n=[],c=[],index=[],medium=[],low=[];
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
    for(let s=0;s<steps-1;s++){const o=start+s*2;index.push(o,o+1,o+2,o+1,o+3,o+2);}
    const o=start+(steps-1)*2;index.push(o,o+1,o+2);
    if(level){
      // Far grass only. Collapse the bend to a triangle, keeping the exact
      // root centre, tip, wind weights and approximate projected leaf area.
      const flat=p.length/3;
      for(let side=0;side<2;side++){
        const i=3*(start+side);
        p.push(x+1.6*(p[i]-x),p[i+1],z+1.6*(p[i+2]-z));
        n.push(n[i],n[i+1],n[i+2]);c.push(c[i],c[i+1],c[i+2]);
      }
      low.push(flat,flat+1,o+2);
      if(b%2)medium.push(flat,flat+1,o+2);
      else medium.push(...index.slice(-9));
    }
  }
  const g=new THREE.BufferGeometry();
  // Every segment is height/steps long. Bound even a fully curled blade
  // about the root, including the wider base of the distant tier.
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(),radius+height[1]+(level?2:1.4)*width[level]);
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  g.setIndex(index.concat(medium,low));
  if(level){
    const ranges=[[0,index.length],[index.length,medium.length],[index.length+medium.length,low.length]];
    g.userData.detail=q=>g.setDrawRange(...ranges[q]);
    g.userData.detail(0);
  }
  return g;
}

/** The same distant patch, one triangle a blade, on the same buffers. */
export function slivers(patch){
  const g=new THREE.BufferGeometry();
  for(const [name,row] of Object.entries(patch.attributes))g.setAttribute(name,row);
  g.setIndex(patch.index);g.boundingSphere=patch.boundingSphere;
  patch.userData.detail(2);g.setDrawRange(patch.drawRange.start,patch.drawRange.count);
  patch.userData.detail(0);
  return g;
}

export function grassMaterial(fade){
  const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.78,metalness:0});
  material.name='REBIRTH grass';
  return foliageMaterial(material,{sway:.16,fade,key:'grass',thin:[1.15,1.05,.42],blade:true});
}
