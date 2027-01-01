import {artLife,skyFall} from './world3d-vfx-arts.mjs';
import {vfxProfile} from './world3d-vfx-profile.mjs';
import {uploadPrefix} from './world3d-instance-upload.mjs';
import {THREE} from '../characters/world-api.mjs';
import {add,sub,tetraEdges,tetraFaces,shellPoint,spherePoints,wavePlan,waveSlices,WAVE_FRONT_SPEED} from './world3d-skill-geometry.mjs';

const cap=24576;
const white=new THREE.Color(0xfffaf2);
const ink=new THREE.Color(0xb5cdca);
const rust=new THREE.Color(0xa85e51);
const wound=new THREE.Color(0xc49280);
const questBlue=new THREE.Color(0x7eb8bf),questPale=new THREE.Color(0xd4efe3);
const base=vfxProfile('');
const sat=t=>Math.max(0,Math.min(1,t));
const lerp=(a,b,t)=>add(a,sub(b,a),t);
const spatialOf=v=>({x:v.x,y:v.z,z:v.y});
const rimPoint=(at,r,a,lift=0)=>({x:at.x+Math.cos(a)*r,y:at.y+Math.sin(a)*r,z:at.z+lift});
const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x});
const ease=t=>1-(1-sat(t))**3;
const blood=new THREE.Color(0xd2675b),bloodPale=new THREE.Color(0xf1c8bd);
const cordInk=new THREE.Color(0x120e0d),cordWear=new THREE.Color(0x7b6951);
const ricochetBeat=count=>Math.min(.20,.85/Math.max(1,count-1));
function drawTime(shape){
  if(shape.propagate)return wavePlan(shape).duration;
  switch(shape.kind){
    case 'ricochet': {
      const count=shape.outbound.length+shape.returning.length;
      return .20+Math.max(0,count-1)*ricochetBeat(count);
    }
    case 'tetra':return .54;
    case 'ringShell':return .30;
    case 'arcShell':return .24;
    case 'baguaWall':return .40;
    case 'bladeHook':return .30;
    default:return 0;
  }
}
export function worldShapeLife(shape){const time=drawTime(shape);return shape.kind==='bladeRelease'?.15:shape.kind==='skyColumn'?artLife.sky:time?time+.34:.43;}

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

  // Where walls stop each front, measured once per wave.
  fronts=new WeakMap();
  begin(camera){
    this.count=0;
    this.eye=camera?spatialOf(camera.position):{x:0,y:-15,z:20};
  }

  finish(){
    this.mesh.visible=this.count>0;
    this.mesh.geometry.setDrawRange(0,this.count);
    uploadPrefix(this.points,this.count);
    uploadPrefix(this.paint,this.count);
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

  // 팔괘진의 한 면. 땅의 획이 가장 진하고, 솟은 기운은 결을 이루며 위로 갈수록 옅어진다.
  trigramWall({height},a,b,group,age,energy,wash,width){
    const rim=group==='rim',up=(q,h)=>({...q,z:q.z+h}),rows=[0,.22,.55,1],alpha=rim?[1.5,.86,.34,0]:[.62,.30,.10,0];
    for(let k=1;k<rows.length;k++){const lo=height*rows[k-1],hi=height*rows[k];
      this.quad(up(a,lo),up(b,lo),up(b,hi),up(a,hi),ink,wash*alpha[k-1],wash*alpha[k-1],wash*alpha[k],wash*alpha[k]);}
    const seed=a.x*3.1+a.y*5.7;
    this.line(Array.from({length:7},(_,i)=>up(lerp(a,b,i/6),.05)),(rim?.105:.062)*width,energy*(rim?1:.74),white,true,q=>.58+.42*Math.sin(q*9+seed)**2);
    if(!rim)return;
    for(let k=0;k<5;k++){
      const q=lerp(a,b,(k+.5)/5),reach=height*(.42+.58*Math.abs(Math.sin(seed+k*2.4))),sway=.11*Math.sin(seed+k);
      this.line(Array.from({length:6},(_,i)=>{const h=i/5;return {x:q.x+sway*Math.sin(h*4+age*7+k),y:q.y+sway*Math.cos(h*3.4+age*6+k),z:q.z+reach*h};}),.052*width,energy*.62,white,true,h=>(1-h)**1.2);
    }
    this.line([up(a,height),up(lerp(a,b,.5),height),up(b,height)],.024*width,energy*.30,white,true,q=>Math.sin(q*Math.PI));
  }

  // 여덟 방위의 괘. 세 효를 땅에 눕혀 그린다. 끊긴 효가 음이다.
  trigrams({at,vertices},reach,energy,width){
    for(const [i,v] of vertices.entries()){
      const shown=sat(reach*8-i);if(!shown)continue;
      const w=vertices[(i+1)%8],mid=lerp(v,w,.5),out=sub(mid,at),n=Math.hypot(out.x,out.y)||1,side={x:-out.y/n,y:out.x/n,z:0},half=n*.13*shown;
      for(let row=0;row<3;row++){
        const c={...lerp(at,mid,.66+row*.075)};c.z+=.06;
        for(const [from,to] of i>>row&1?[[-1,-.2],[.2,1]]:[[-1,1]])
          this.line([add(c,side,half*from),add(c,side,half*(from+to)/2),add(c,side,half*to)],n*.030*width,energy*.92,white,true,q=>.72+.28*Math.sin(q*Math.PI));
      }
    }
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

  /** 카메라를 보는 둥근 빛. 가운데에서 테두리로 풀린다. */
  glow(at,r,power,tint){
    const view=sub(this.eye,at),flat=Math.hypot(view.x,view.y)||1e-6,far=Math.hypot(flat,view.z);
    const right={x:-view.y/flat,y:view.x/flat,z:0},up=cross(view,right),n=1/(Math.hypot(up.x,up.y,up.z)||1);
    const rim=a=>add(add(at,right,r*Math.cos(a)),up,r*n*Math.sin(a)),lit=power*Math.min(1,Math.max(0,far-.5));
    for(let i=0,a=rim(0);i<12;i++){const b=rim((i+1)*Math.PI/6);this.tri(at,a,b,tint,tint,tint,lit,0,0);a=b;}
  }
  bead(x,y,z,age,fade,r){
    const dx=y-this.eye.y,dy=this.eye.x-x,k=r/(Math.hypot(dx,dy)||1);
    const left={x:x-dx*k,y:y-dy*k,z},right={x:x+dx*k,y:y+dy*k,z};
    const tip={x,y,z:z+r*(1.3+Math.max(0,age-.18)*6)};
    const low={x:x-dx*k*.6,y:y-dy*k*.6,z:z-r*.84},edge={x:x+dx*k*.6,y:y+dy*k*.6,z:low.z};
    const glint={x:x-dx*k*.26,y:y-dy*k*.26,z:z+r*.29};
    this.tri(left,tip,glint,questPale,ink,white,.69*fade,.12*fade,fade);
    this.tri(tip,right,glint,ink,questBlue,white,.12*fade,.46*fade,fade);
    this.tri(right,edge,glint,questBlue,questPale,white,.46*fade,.74*fade,fade);
    this.tri(edge,low,glint,questPale,questBlue,white,.74*fade,.61*fade,fade);
    this.tri(low,left,glint,questBlue,questPale,white,.61*fade,.69*fade,fade);
  }

  // Tapered spirit folds in the same depth-tested brush batch as combat.
  // The fragments lift close to the actor; their centres never reach the goal.
  questWisps({direction:{from,angle},age}){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    for(let i=0;i<3;i++){
      const t=(age-i*83)/570;
      if(t<=0||t>=1)continue;
      const alpha=.82*Math.sin(Math.PI*t),drift=.67+t*(.69-i*.13);
      const across=(i-1)*(.15+.12*t),sz=.14-i*.028;
      const x=from.x+dx*drift-dy*across,y=from.y+dy*drift+dx*across,z=from.z+.29+.58*t+i*.095;
      const vx=y-this.eye.y,vy=this.eye.x-x,n=Math.hypot(vx,vy)||1;
      const px=vx*sz/n,py=vy*sz/n;
      const foot={x:x-dx*.065,y:y-dy*.065,z:z-sz*.91};
      const left={x:x-px,y:y-py,z},right={x:x+px,y:y+py,z};
      const tip={x:x+dx*.12+px*.37,y:y+dy*.12+py*.37,z:z+sz*2.45};
      const heart={x,y,z:z+sz*.20};
      this.tri(foot,left,heart,questBlue,questBlue,questPale,.04,0,alpha);
      this.tri(left,tip,heart,questBlue,questBlue,questPale,0,.03,alpha);
      this.tri(tip,right,heart,questBlue,questBlue,questPale,.03,0,alpha*.84);
      this.tri(right,foot,heart,questBlue,questBlue,questPale,0,.04,alpha*.82);
    }
  }

  cut(shape,t,growth,passive){
    const {at,radius,angle=0,span=2*Math.PI,variant=0}=shape;
    const full=span>5, lifetime=(1-t)**1.08, glow=growth.glow;
    const width=Math.max(growth.width,passive?.width??1);
    const pass=sat((full?.46:.64)+t*(full?3.05:3.2));
    const count=Math.max(14,Math.ceil(40*span/(2*Math.PI)));
    const reverse=variant===1?-1:1;
    const tilt=variant===2?.41:variant===3?.09:.33*reverse;
    const strong=Math.min(.36,(full?.31:variant===2?.30:.29)*growth.alpha);
    const pitchLift=full?0:Math.sin((shape.pitch??0)*Math.PI/180);
    const rim=[];
    const feather=f=>(.16+.84*f)**1.52;
    let priorNarrow,priorWide;
    for(let i=0;i<=count;i++){
      const f=i/count, theta=angle+reverse*(f*pass-.50)*span;
      // A pitched slash (shape.pitch, degrees) leans the whole fan up or down its heading.
      const rise=(full?.077*Math.sin(theta):Math.sin(theta-angle)*radius*tilt)+pitchLift*Math.cos(theta-angle)*radius;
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
    const accent=this.polished?1-sat(t/.39):0;
    const edge=shape.skill==='S08'?new THREE.Color(0xe7e1d0):white;
    const rimSize=Math.min(.080,radius*.063)*width;
    this.line(rim,rimSize*1.45,Math.min(.28,lifetime*.29),ink,true,feather);
    this.line(rim,rimSize*(1+.18*accent),Math.min(1,lifetime*glow*1.23),edge,true,feather);
    if(shape.trace?.length>1&&t<.44){
      this.line(shape.trace,.018,Math.min(.62,(1-t/.44)*growth.alpha),edge,true,feather);
    }
    if(accent>0){
      const tip=rim.slice(-Math.max(4,Math.ceil(count*.25)));
      this.line(tip,Math.min(.034,radius*.029)*width,Math.min(.96,.84*accent*glow),edge,true,f=>f**.8);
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

  // 견인참: a sword-qi hook closes behind the target, then ink cords run back
  // along the reversed blade path and draw taut, reeling toward 휘겸.
  // Cords hung in a throw's way. Each cut leaves fewer of them and slacker.
  cordScreen({x,y,z,nx,ny,half,height,cut=0},time){
    const top=z+height,count=9;
    const at=(s,h,out=0)=>({x:x-ny*s+nx*out,y:y+nx*s+ny*out,z:h});
    const sag=s=>top-.16*(1-(s/half)**2)*(1+cut);
    const rail=Array.from({length:13},(_,i)=>{const s=(i/6-1)*half;return at(s,sag(s));});
    this.line(rail,.070,.94,cordInk,false);
    this.line(rail,.018,.50,cordWear,false);
    for(let i=0;i<count;i++){
      if(cut&&i%3===1)continue;
      const s=((i+.5)/count*2-1)*half*.94,from=sag(s),drop=(from-z)*(.80+.17*Math.sin(i*4.1+1));
      const points=Array.from({length:7},(_,j)=>{
        const t=j/6,sway=t*t*(.05+.05*cut)*Math.sin(time*1.7+i*1.9);
        return at(s+.03*Math.sin(i*2.3+t*5),from-drop*t,sway);
      });
      this.line(points,.052,.92,cordInk,false);
      this.line(points,.014,.42,cordWear,false);
    }
  }

  hook({at,axis,length,radius,rank=1,blood:bleed,cord},age,growth=base,reduced=false){
    const up={x:0,y:0,z:1};
    let side=cross(axis,up),n=Math.hypot(side.x,side.y,side.z);
    if(n<1e-4){side={x:1,y:0,z:0};n=1;}
    side={x:side.x/n,y:side.y/n,z:side.z/n};
    const lift=cross(side,axis);
    const edge=cord?cordInk:bleed?bloodPale:white,wash=cord?cordInk:bleed?blood:ink;
    const fade=1-sat((age-.30)/.34),energy=Math.min(1.1,fade**1.25*growth.glow);
    const width=growth.width*(1+.05*(rank-1));
    const along=(s,o=0,l=0)=>add(add(add(at,axis,s),side,o),lift,l);
    // Hook: a crescent sweeping round the far side of the target in .12 s.
    const close=reduced?1:ease(age/.12),r=radius*1.3,back=add(at,axis,-radius*.12);
    if(close>0&&!cord){
      const arc=Array.from({length:15},(_,i)=>{
        const th=(i/14-.5)*2*1.95*close;
        return add(add(add(back,axis,-Math.cos(th)*r),side,Math.sin(th)*r),lift,.18*r*Math.sin(th)+.10*r*Math.cos(th));
      });
      this.line(arc,.12*width,Math.min(.42,energy*.38),wash,true);
      this.line(arc,.062*width,Math.min(1,energy*(1.05-.45*sat((age-.12)/.2))),edge,true,f=>.45+.55*Math.sin(Math.PI*f));
    }
    // Bite: a short crossed nick at contact as the hook closes.
    const bite=sat((age-.08)/.05)*(1-sat((age-.26)/.16));
    if(bite>0&&!cord)for(const k of [-1,1])
      this.line([along(-.04,-k*radius*.42,radius*.30),along(.03,k*radius*.38,-radius*.26)],.034*width,bite*.92*fade,edge);
    // Reel cords: heads race toward the caster, tails follow and the slack straightens.
    const head=length*(reduced?1:ease((age-.03)/.17)),tail=length*ease((age-.20)/.30);
    const taut=sat((age-.10)/.22);
    for(let i=0;i<3;i++){
      if(head-tail<.02)break;
      const o=(i-1)*radius*.46,l=(i===1?.12:-.06)*radius,phase=i*2.1;
      const pts=Array.from({length:12},(_,j)=>{
        const s=tail+(head-tail)*j/11,k=s/Math.max(length,1e-6),slack=.075*(1-taut)*Math.sin(k*9+phase-age*22);
        return along(s,o*(1-.72*k)+slack,l*(1-k)+slack*.5);
      });
      this.line(pts,(i===1?.052:.034)*width*(cord?1.7:1),Math.min(1,energy*(i===1?.98:.72)),i===1?edge:wash,true,f=>.35+.65*(1-f)**.6);
    }
    // Speed dashes and a faint wash band along the pull axis.
    if(head>.05&&!cord){
      const band=Math.min(.18,energy*.15),w=radius*.38;
      this.quad(along(tail,-w),along(tail,w),along(head,w*.25),along(head,-w*.25),wash,band,band,band*.2,band*.2);
      if(!reduced)for(let i=0;i<4;i++){
        const s=((age*2.6+i*.27)%1)*head,len=.14+.06*rank/8;
        if(s<tail||s+len>head)continue;
        const o=(i%2?1:-1)*radius*(.62-.2*s/length);
        this.line([along(s,o),along(s+len,o*.9)],.022*width,energy*.62,edge,true);
      }
    }
  }

  // 동심파. 굵은 획은 언제나 실제 파면의 지금 반경에 있고, 지나온 물결은 뒤에서 가늘게 마른다.
  // 바깥에 닿으면 한 번 짙게 맺혔다가 그 자리에서 풀린다.
  resonance(shape,extent,rest,energy,width,reduced){
    if(extent<=0)return;
    const {at,radius}=shape,r=radius*extent,steps=radius>4?56:40;
    const row=this.fronts.get(shape)??{};this.fronts.set(shape,row);
    const wall=this.wallReach&&((i,n,far)=>{
      row.wall??=Array.from({length:n},(_,k)=>this.wallReach(at,(shape.startAngle??0)+k/n*Math.PI*2,far));
      return row.wall[i];
    });
    // The ground does not change under one breath: read it once every .4 m along
    // each ray, and the front, its crest and the ripples all share it.
    const reach=.4,known=row.ground??=new Map(),read=(i,k)=>{
      const key=i*64+k;
      if(!known.has(key)){const a=(shape.startAngle??0)+i/steps*Math.PI*2;known.set(key,this.floorZ({x:at.x+Math.cos(a)*k*reach,y:at.y+Math.sin(a)*k*reach,z:at.z+1.2}));}
      return known.get(key);
    };
    const floor=this.floorZ&&((_,i,far)=>{
      const k=Math.floor(far/reach),u=far/reach-k,a=read(i,k),b=read(i,k+1);
      // A ledge stays a ledge; only a slope is blended.
      return a===undefined||b===undefined||Math.abs(a-b)>.5?(u<.5?a:b):a+(b-a)*u;
    });
    const front=(q,lift)=>spherePoints(shape,q,{floor,wall,lift,steps});
    const grain=(f,k)=>.34+.66*(.5+.5*Math.sin(f*53+k*2.3)*Math.sin(f*19+k))**.7;
    const brush=(points,w,power,tint,k)=>{
      // A wall cuts the front into the arcs that really went on.
      for(let from=0;from<points.length;){
        if(!points[from].open){from++;continue;}
        let to=from;while(to+1<points.length&&points[to+1].open)to++;
        if(to>from){const a=from/steps,span=(to-from)/steps;this.line(points.slice(from,to+1),w,power,tint,span<1,f=>grain(a+f*span,k)*(span<1?sat(Math.min(f,1-f)*(to-from)/3+.08):1));}
        from=to+1;
      }
    };
    // Gathers as it reaches the edge, once, and lets go.
    const edge=sat((extent-.82)/.18),bead=reduced?0:edge*Math.exp(-rest*9);
    const birth=.72+.28*sat(r/1.2),foot=front(r,.07),crest=front(r,.46),power=energy*(.86+.14*bead);
    const main=Math.min(.15,.078+.008*radius)*width*birth*(1+.75*bead);
    for(let i=1;i<=steps;i++)if(foot[i-1].open&&foot[i].open){
      // The wash thins out with the stroke beside an opening.
      const whole=[-2,1].every(n=>foot[(i+n+steps)%steps].open),k=(.72+.28*Math.sin(i*1.7))*(whole?1:.4);
      this.quad(foot[i-1],foot[i],crest[i],crest[i-1],ink,.34*power*k,.34*power*k,.05*power,.05*power);
    }
    brush(foot,main*1.8,power*.72,ink,1);
    brush(crest.map((p,i)=>({x:(p.x+foot[i].x)/2,y:(p.y+foot[i].y)/2,z:(p.z+foot[i].z)/2,open:p.open})),main*.82,power*.94,white,2);
    // The same sphere overhead: what stands on a ledge or flies meets this part.
    const high=Math.min(r*.55,1.7),top=Math.sqrt(r*r-high*high);
    brush(crest.map(p=>{const x=p.x-at.x,y=p.y-at.y,n=Math.hypot(x,y)||1;return {x:at.x+x/n*top,y:at.y+y/n*top,z:at.z+high,open:p.open};}),.022*width,power*.28,white,3);
    for(let i=0;i<steps;i+=2)if(crest[i].open){
      const p=foot[i],x=(p.x-at.x)/r,y=(p.y-at.y)/r,tall=(.28+.62*Math.abs(Math.sin(i*2.3)))*(1+.35*bead)*birth;
      this.line([p,{x:p.x+x*tall*.22,y:p.y+y*tall*.22,z:p.z+tall*.6},{x:p.x+x*tall*.5,y:p.y+y*tall*.5,z:p.z+tall}],.040*width,power*.55,i%4?white:ink,true,f=>(1-f)**1.1);
    }
    // What it has already passed: thin, close behind, and dry before the next breath.
    for(const [k,lag] of [.55,1.25,2.15].entries()){
      const q=r-lag*(.6+.05*radius)-rest*1.4;
      if(q<.25)continue;
      const dry=energy*(.44-.12*k)*(1-sat(rest*6));
      if(dry>.02)brush(front(q,.05),(.030-.006*k)*width,dry,white,4+k);
    }
  }

  shape(shape,t,growth=base,passive,reduced=false){
    if(shape.kind==='slash'){this.cut(shape,t,growth,passive);return true;}
    if(shape.kind==='bladeRelease'){
      const {heel,edge,tip,at,axis}=shape,fade=(1-t)**2;
      const lead=add(at,axis,.18);
      this.tri(heel,edge,at,ink,white,ink,.08*fade,.30*fade,.28*fade);
      this.tri(edge,tip,at,white,ink,ink,.30*fade,0,.28*fade);
      this.line([heel,edge,tip],.018,.78*fade);
      this.line([at,lead],.032,.57*fade,ink);
      return true;
    }
    if(shape.kind==='bladeHook'){this.hook(shape,t*worldShapeLife(shape),growth,reduced);return true;}
    if(shape.kind==='skyColumn'){skyFall(this,shape,t*artLife.sky,growth,reduced);return true;}
    const duration=drawTime(shape),age=t*worldShapeLife(shape),fade=duration?sat((age-duration)/.34):t;
    const progress=(start,length)=>shape.propagate?sat((age-start)/Math.max(length,1e-6)):reduced?1:age<start?0:Math.max(.02,sat((age-start)/length));
    const energy=Math.min(1.14,(1-fade)**1.32*growth.glow);
    const wash=Math.min(.18,energy*.133*Math.max(growth.alpha,passive?.alpha??1));
    const inkWidth=growth.width;
    if(shape.propagate&&['ricochet','tetra','baguaWall'].includes(shape.kind)){
      // Live age is the engine's saved pulse clock, not a visual-only timer.
      const plan=wavePlan(shape),lines=waveSlices(shape,0,Math.min(age,plan.duration));
      for(const {a,b,width,group} of lines){
        if(shape.kind==='ricochet'){
          const v=sub(b,a),span=Math.hypot(v.x,v.y),n=span>1e-6?{x:-v.y/span,y:v.x/span,z:0}:{x:1,y:0,z:0},r=width*.5;
          this.quad(add(a,n,-r),add(a,n,r),add(b,n,r),add(b,n,-r),ink,wash*.45,wash*.45,wash,wash);
          this.line([a,b],Math.min(.125,r*.59)*inkWidth,energy,white,false);
        }else if(shape.kind==='tetra')this.line([a,b],Math.min(.11,width*.53)*inkWidth,energy,white,false);
        else this.trigramWall(shape,a,b,group,age,energy,wash,inkWidth);
      }
      if(shape.kind==='tetra'&&age>=plan.faceAt-1e-8){
        const v=shape.vertices;
        for(const [i,j,k] of tetraFaces){
          const mid=lerp(lerp(v[i],v[j],.5),v[k],1/3);
          for(const [a,b] of [[i,j],[j,k],[k,i]])this.tri(v[a],v[b],mid,ink,white,ink,wash*1.23,wash*.99,wash*.53);
        }
      }
      if(shape.kind==='baguaWall'&&age>0){
        this.trigrams(shape,age/plan.duration,energy,inkWidth);
        // 가운데 기둥은 굳은 선이 아니라 서로 감기며 오르는 기운이다.
        const {at,radius}=shape,rise=Math.min(shape.height,age*plan.rise);
        for(let k=0;k<4;k++)this.line(Array.from({length:15},(_,n)=>{const q=n/14,a=k*Math.PI/2+q*2.6+age*3;
          return {...rimPoint(at,radius*(.92-.55*q),a),z:at.z+rise*q};}),.050*inkWidth,energy*.72,white,true,q=>.25+.75*Math.sin(q*Math.PI));
      }
      return true;
    }
    if(shape.kind==='ricochet'){
      const path=[...shape.outbound,...shape.returning],beat=ricochetBeat(path.length);
      for(const [i,[a,end]] of path.entries()){
        const reach=progress(i*beat,.20);
        if(reach<=0)continue;
        const b=lerp(a,end,reach),v=sub(b,a),span=Math.hypot(v.x,v.y);
        if(span<1e-6)continue;
        const n={x:-v.y/span,y:v.x/span,z:0},r=shape.width*.5;
        this.quad(add(a,n,-r),add(a,n,r),add(b,n,r),add(b,n,-r),ink,wash*.45,wash*.45,wash,wash);
        this.line([a,lerp(a,b,.64),b],Math.min(.125,r*.59)*inkWidth,energy,white,true,f=>.48+.52*f);
        if(reach<1)this.line([lerp(a,b,.82),b],.039*inkWidth,energy,white,true,f=>f);
      }
      return true;
    }
    if(shape.kind==='tetra'){
      const v=shape.vertices;
      const faceAlpha=wash*progress(.37,.17);
      if(faceAlpha>0)for(const [i,j,k] of tetraFaces){
        const mid=lerp(lerp(v[i],v[j],.5),v[k],1/3);
        for(const [a,b] of [[i,j],[j,k],[k,i]])this.tri(v[a],v[b],mid,ink,white,ink,faceAlpha*1.23,faceAlpha*.99,faceAlpha*.53);
      }
      for(const [index,[i,j]] of tetraEdges.entries()){
        const reach=progress((index<3?0:.20)+(index%3)*.045,.25);
        if(reach<=0)continue;
        const end=lerp(v[i],v[j],reach);
        this.line([v[i],lerp(v[i],end,.60),end],Math.min(.11,shape.edgeWidth*.53)*inkWidth,energy,white,true,f=>.50+.50*f);
      }
      return true;
    }
    if(shape.kind==='ringShell'){this.resonance(shape,progress(0,duration),Math.max(0,age-duration),energy,inkWidth,reduced);return true;}
    if(shape.kind==='arcShell'){
      const rows=[-1,-.49,0,.46,1],strength=[0,.34,1,.47,0],steps=14;
      const extent=progress(0,duration);
      if(extent<=0)return true;
      const count=Math.ceil(steps*extent),start=shape.startAngle??0;
      for(const side of [-1,1]){
        const band=rows.map(p=>Array.from({length:count+1},(_,i)=>shellPoint(shape,
          start+shape.yaw*side*Math.min(extent,i/steps),p*shape.pitch)));
        for(let j=1;j<band.length;j++)for(let i=1;i<=count;i++){
          const a=band[j-1],b=band[j],alpha=wash*(1.40+.19*Math.sin(i*.87+j+t*12));
          this.quad(a[i-1],a[i],b[i],b[i-1],ink,alpha*strength[j-1],alpha*strength[j-1],alpha*strength[j],alpha*strength[j]);
        }
        // 한 굵기의 관으로 보이지 않도록 붓결을 살려 굵기가 숨 쉬고, 위아래로 가는 결이 따른다.
        const breathe=i=>.52+.30*Math.sin(i*1.31+side)+.18*Math.sin(i*2.7+t*9);
        this.line(band[2],Math.min(.085,shape.width*.46)*inkWidth,energy*.95,white,true,f=>(.30+.70*f)*(.62+.38*breathe(f*count)));
        for(const row of [1,3])this.line(band[row].map((p,i)=>({...p,z:p.z+.06*Math.sin(i*1.9+row+t*7)})),.022*inkWidth,energy*.50,white,true,f=>.35+.65*breathe(f*count+row));
      }
      return true;
    }
    if(shape.kind==='baguaWall'){
      const {at,vertices}=shape,extent=progress(0,duration);
      for(const [i,a] of vertices.entries())for(const [from,to,group] of [[at,a,'ray'],[a,vertices[(i+1)%8],'rim']])
        if(extent>0)this.trigramWall(shape,from,lerp(from,to,extent),group,extent*duration,energy,wash,inkWidth);
      this.trigrams(shape,extent,energy,inkWidth);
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
