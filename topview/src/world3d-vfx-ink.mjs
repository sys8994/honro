import {vfxProfile} from './world3d-vfx-profile.mjs';
import {THREE} from '../characters/world-api.mjs';
import {add,sub,tetraEdges,tetraFaces,shellPoint} from './world3d-skill-geometry.mjs';

const cap=24576;
const white=new THREE.Color(0xf4eee0);
const ink=new THREE.Color(0xb5cdca);
const rust=new THREE.Color(0xa85e51);
const wound=new THREE.Color(0xc49280);
const base=vfxProfile('');
const sat=t=>Math.max(0,Math.min(1,t));
const lerp=(a,b,t)=>add(a,sub(b,a),t);
const spatialOf=v=>({x:v.x,y:v.z,z:v.y});
const rimPoint=(at,r,a,lift=0)=>({x:at.x+Math.cos(a)*r,y:at.y+Math.sin(a)*r,z:at.z+lift});
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});

// One depth-tested mesh for live brush strokes, washes, and small wound marks.
export class WorldInk{
  constructor(parent,polished=true){
    this.polished=polished;
    const g=new THREE.BufferGeometry();
    this.points=new THREE.BufferAttribute(new Float32Array(cap*3),3).setUsage(THREE.DynamicDrawUsage);
    this.paint=new THREE.BufferAttribute(new Float32Array(cap*4),4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position',this.points);
    g.setAttribute('color',this.paint);
    this.mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
      depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false}));
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.renderOrder=1;
    this.mesh.name='confirmed skill brushwork';
    this.mesh.raycast=()=>{};
    parent.add(this.mesh);
  }

  begin(camera){
    this.count=0;
    this.eye=camera?spatialOf(camera.position):{x:0,y:-15,z:20};
  }

  finish(){
    this.mesh.visible=this.count>0;
    this.mesh.geometry.setDrawRange(0,this.count);
    for(const a of [this.points,this.paint]){
      a.clearUpdateRanges();
      if(this.count){a.addUpdateRange(0,this.count*a.itemSize);a.needsUpdate=true;}
    }
  }

  dispose(){
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  tri(a,b,c,ca,cb,cc,ma,mb=ma,mc=ma){
    if(this.count+3>cap)return;
    this.vertex(a,ca,ma);this.vertex(b,cb,mb);this.vertex(c,cc,mc);
  }

  vertex(p,c,a){
    this.points.setXYZ(this.count,p.x,p.z,p.y);
    this.paint.setXYZW(this.count++,c.r,c.g,c.b,a);
  }

  quad(a,b,c,d,color,va,vb,vc,vd){
    this.tri(a,b,c,color,color,color,va,vb,vc);
    this.tri(a,c,d,color,color,color,va,vc,vd);
  }

  line(points,width,power,tint=white,taper=true,profile){
    let prev,oldOpacity;
    for(const [i,p] of points.entries()){
      const v=sub(points[Math.min(points.length-1,i+1)],points[Math.max(0,i-1)]);
      let side=cross(v,sub(this.eye,p)), norm=Math.hypot(side.x,side.y,side.z);
      if(norm<1e-6){side=cross(v,{x:0,y:0,z:1});norm=Math.hypot(side.x,side.y,side.z);}
      if(norm<1e-6)continue;
      const t=i/(points.length-1), pinch=taper?.38+.62*Math.sin(Math.PI*t)**.65:1;
      const widthAt=width*pinch*(.85+.15*Math.sin(t*16+1)**2)/norm;
      const next=[-1,-.27,.24,1].map(k=>add(p,side,k*widthAt));
      const opacity=power*(profile?.(t)??1);
      if(prev){
        const a=[0,oldOpacity,oldOpacity*.85,0],b=[0,opacity,opacity*.85,0];
        for(let j=0;j<3;j++)this.quad(prev[j],prev[j+1],next[j+1],next[j],tint,a[j],a[j+1],b[j+1],b[j]);
      }
      prev=next;oldOpacity=opacity;
    }
  }

  cut(shape,t,growth,passive){
    const {at,radius,angle=0,span=2*Math.PI,variant=0}=shape;
    const full=span>5, lifetime=(1-t)**1.08, glow=growth.glow;
    const width=Math.max(growth.width,passive?.width??1);
    const pass=sat((full?.32:.54)+t*(full?2.47:2.9));
    const count=Math.max(14,Math.ceil(40*span/(2*Math.PI)));
    const reverse=variant===1?-1:1;
    const tilt=variant===2?.41:variant===3?.09:.33*reverse;
    const strong=Math.min(.34,(full?.265:variant===2?.27:.255)*growth.alpha);
    const rim=[];
    const feather=f=>(.16+.84*f)**1.52;
    let priorNarrow,priorWide;
    for(let i=0;i<=count;i++){
      const f=i/count, theta=angle+reverse*(f*pass-.50)*span;
      const rise=full?.077*Math.sin(theta):Math.sin(theta-angle)*radius*tilt;
      const outer=rimPoint(at,radius,theta,rise);
      const narrow=rimPoint(at,radius*.88,theta,rise*.88);
      const wide=rimPoint(at,radius*(.53-.10*Math.sin(f*Math.PI)),theta,rise*.53);
      if(i){
        const alpha=strong*lifetime*feather(f), lastAlpha=strong*lifetime*feather((i-1)/count);
        this.quad(priorNarrow,rim.at(-1),outer,narrow,white,lastAlpha*.85,lastAlpha,alpha,alpha*.85);
        this.quad(priorWide,priorNarrow,narrow,wide,variant===2?rust:ink,0,lastAlpha*.85,alpha*.85,0);
      }
      rim.push(outer);priorNarrow=narrow;priorWide=wide;
    }
    const accent=this.polished&&(shape.skill==='S03'||full)?1-sat(t/.36):0;
    this.line(rim,Math.min(.047,radius*.035)*(1+.25*accent)*width,Math.min(1,lifetime*glow),white,true,feather);
    if(accent>0){
      const tip=rim.slice(-Math.max(4,Math.ceil(count*.25)));
      this.line(tip,Math.min(.024,radius*.018)*width,Math.min(.94,.72*accent*glow),white,true,f=>f**.8);
    }
  }

  support(at,kind,tint,t,growth=base){
    const ward=kind==='ward',circulation=kind==='circulation'||kind==='summon';
    const crown=kind==='curse';
    const rise=((crown?.57:ward?.15:.29)+t*(crown?.48:ward?.24:.96))*growth.size;
    for(let i=0;i<2;i++){
      const arc=Array.from({length:13},(_,j)=>rimPoint(at,((ward?.46:.31)+t*.22)*growth.size,
        i*Math.PI+t*(circulation?3.3:1.45)+(j/12)*Math.PI*.82,rise+j*(ward?.009:.022)));
      this.line(arc,(ward?.034:.025)*growth.width,Math.min(.94,.88*(1-t)**1.4*growth.alpha),tint);
    }
  }

  wound(at,outward,flash=0,growth=base){
    const d=outward??{x:1,y:0,z:0};
    const p=add(at,d,.027),end={x:p.x+.072,y:p.y+.022,z:p.z-.068};
    this.line([{x:p.x-.06,y:p.y-.02,z:p.z+.058},p,end],.015*growth.width,Math.min(.95,(.62+flash*.25)*growth.alpha),flash>0?white:wound);
    if(flash>0)this.line([p,add(end,d,.13)],.020*growth.width,Math.min(.95,flash*.78*growth.alpha),white);
  }

  shape(shape,t,growth=base,passive){
    if(shape.kind==='slash'){this.cut(shape,t,growth,passive);return true;}
    const energy=Math.min(1,(1-t)**1.28*growth.glow);
    const wash=Math.min(.18,energy*.133*Math.max(growth.alpha,passive?.alpha??1));
    const inkWidth=growth.width;
    if(shape.kind==='ricochet'){
      for(const [a,b] of [...shape.outbound,...shape.returning]){
        const v=sub(b,a),span=Math.hypot(v.x,v.y);
        if(span<1e-6)continue;
        const n={x:-v.y/span,y:v.x/span,z:0},r=shape.width*.5;
        this.quad(add(a,n,-r),add(a,n,r),add(b,n,r),add(b,n,-r),ink,wash,wash,wash,wash);
        this.line([a,lerp(a,b,.5),b],Math.min(.115,r*.55)*inkWidth,energy);
      }
      return true;
    }
    if(shape.kind==='tetra'){
      const v=shape.vertices;
      for(const [i,j,k] of tetraFaces){
        const mid=lerp(lerp(v[i],v[j],.5),v[k],1/3);
        for(const [a,b] of [[i,j],[j,k],[k,i]])this.tri(v[a],v[b],mid,ink,white,ink,wash*1.23,wash*.99,wash*.53);
      }
      for(const [i,j] of tetraEdges)this.line([v[i],lerp(v[i],v[j],.49),v[j]],Math.min(.094,shape.edgeWidth*.49)*inkWidth,energy);
      return true;
    }
    if(shape.kind==='arcShell'||shape.kind==='ringShell'){
      const rows=[-1,-.49,0,.46,1],strength=[0,.34,1,.47,0],steps=shape.kind==='ringShell'?48:27;
      const band=rows.map(p=>Array.from({length:steps+1},(_,i)=>shellPoint(shape,shape.yaw*(2*i/steps-1),p*shape.pitch)));
      for(let j=1;j<band.length;j++)for(let i=1;i<=steps;i++){
        const a=band[j-1],b=band[j];
        const p=wash*(1.42+.22*Math.sin(i*.87+j+t*12));
        this.quad(a[i-1],a[i],b[i],b[i-1],ink,p*strength[j-1],p*strength[j-1],p*strength[j],p*strength[j]);
      }
      this.line(band[2],Math.min(.087,shape.width*.5)*inkWidth,energy*.92);
      return true;
    }
    if(shape.kind==='baguaWall'){
      const {at,vertices,height}=shape,top=p=>({...p,z:p.z+height});
      for(const [i,b] of vertices.entries())for(const a of [at,vertices[(i+1)%8]]){
        const rail=a!==at;
        this.quad(a,b,top(b),top(a),ink,wash*.76,wash*.76,wash*.96,wash*.96);
        this.line([a,b],.047*inkWidth,energy*(rail?.74:.49));
        this.line([top(a),top(b)],.040*inkWidth,energy*(rail?.87:.48));
        this.line([b,top(b)],.056*inkWidth,energy*(rail?.90:.41));
        const seam=lerp(a,b,.35+.20*Math.sin(i*4.2+t*4));
        this.line([add(seam,{x:0,y:0,z:1},height*(.18+t*.57)),add(seam,{x:0,y:0,z:1},height*(.39+t*.57))],
          .028,energy*.36,ink);
      }
      return true;
    }
    if(shape.kind==='bladePanel'){
      const [a,b,c,d]=shape.vertices;
      this.quad(a,b,c,d,ink,wash*.12,wash*.12,wash*1.52,wash*1.52);
      this.line([d,lerp(d,c,.49),c],Math.min(.071,shape.width/3)*inkWidth,energy);
      return true;
    }
    return false;
  }
}
