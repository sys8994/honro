// Landform preset library for the composition pipeline (preset → composed draft → game edit).
// L0 backdrop, L1 archetype (whole map) and L2 landform modules. Every module is a pure
// height field in world metres; modules may carry path connectors and game tags so a
// stage brief can thread routes through them. Nothing here knows about a specific stage.
import {terrainNoise} from '../src/cte/terrain-noise.mjs';

export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const mix=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const smax=(a,b,k)=>{if(k<=0)return Math.max(a,b);const h=clamp(.5+.5*(b-a)/k,0,1);return mix(a,b,h)+k*h*(1-h);};
export const smin=(a,b,k)=>-smax(-a,-b,k);

export function seedOf(seed,channel){
  let h=(seed>>>0)^0x9e3779b9;
  for(const c of String(channel))h=Math.imul(h^c.charCodeAt(0),0x01000193)>>>0;
  return h>>>0;
}
export function fbm(seed,x,y,scale,octaves=4,gain=.5){
  let sum=0,amp=1,norm=0,f=1/scale;
  for(let o=0;o<octaves;o++){sum+=amp*terrainNoise(seedOf(seed,o),x*f,y*f);norm+=amp;amp*=gain;f*=2.03;}
  return sum/norm;
}
export function ridged(seed,x,y,scale,octaves=4,gain=.55){
  let sum=0,amp=1,norm=0,f=1/scale,w=1;
  for(let o=0;o<octaves;o++){
    const n=1-Math.abs(terrainNoise(seedOf(seed,'r'+o),x*f,y*f));
    const v=n*n*w;w=clamp(v*1.6,0,1);
    sum+=amp*v;norm+=amp;amp*=gain;f*=2.11;
  }
  return sum/norm;
}
export function warpPoint(seed,x,y,amp,scale){
  if(!amp)return [x,y];
  return [x+amp*fbm(seedOf(seed,'wx'),x,y,scale,3),y+amp*fbm(seedOf(seed,'wy'),x,y,scale,3)];
}

// ---------- polyline geometry ----------
export function chaikin(points,rounds=3){
  let p=points.map(q=>[q[0],q[1],q[2]]);
  for(let r=0;r<rounds;r++){
    const next=[p[0]];
    for(let i=0;i<p.length-1;i++){
      const [a,b]=[p[i],p[i+1]];
      next.push(a.map((v,k)=>v===undefined?undefined:.75*v+.25*b[k]),a.map((v,k)=>v===undefined?undefined:.25*v+.75*b[k]));
    }
    next.push(p.at(-1));p=next;
  }
  return p;
}
export function resample(points,step){
  const out=[points[0]];let carry=0;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    let t=step-carry;
    while(t<=len){const u=t/len;out.push(a.map((v,k)=>v===undefined?undefined:v+(b[k]-v)*u));t+=step;}
    carry=len-(t-step);
  }
  const last=points.at(-1);
  if(Math.hypot(out.at(-1)[0]-last[0],out.at(-1)[1]-last[1])>step*.25)out.push(last);
  return out;
}
export function polylineLength(p){let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;}
/** Perpendicular sinuous displacement; amplitude fades to zero at both ends so endpoints stay put. */
export function meander(points,{amplitude=0,wavelength=20,seed=1,step=1,jitter=.35}={}){
  const base=resample(chaikin(points,2),step);
  if(!amplitude)return base;
  const L=polylineLength(base);let s=0;const phase=terrainNoise(seed,.37,.91)*Math.PI;
  return base.map((p,i)=>{
    if(i)s+=Math.hypot(p[0]-base[i-1][0],p[1]-base[i-1][1]);
    const a=base[Math.max(0,i-1)],b=base[Math.min(base.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;
    const fade=smooth(Math.min(s,L-s)/Math.min(wavelength*.5,L*.25));
    const off=amplitude*fade*(Math.sin(s/wavelength*Math.PI*2+phase)+jitter*terrainNoise(seed,s/wavelength*2.3,4.1));
    return [p[0]-dy/n*off,p[1]+dx/n*off,p[2]];
  });
}
/** Nearest point on a dense polyline: distance, arc index (fractional), signed side (+ = left). */
export function nearest(path,x,y){
  let best=Infinity,at=0,side=1;
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;
    const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/l2,0,1),px=a[0]+dx*t,py=a[1]+dy*t,d=(x-px)**2+(y-py)**2;
    if(d<best){best=d;at=i+t;side=dx*(y-a[1])-dy*(x-a[0])>=0?1:-1;}
  }
  return {d:Math.sqrt(best),at,side};
}
export const valueAt=(values,at)=>{const i=Math.floor(at),t=at-i;return i>=values.length-1?values.at(-1):mix(values[i],values[i+1],t);};
export function bboxOf(points,pad){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  return [Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad];
}
export function pointInPolygon(poly,x,y){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,yi]=poly[i],[xj,yj]=poly[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
/** Signed distance to a shape {circle|rect|polygon}: negative inside. */
export function shapeSigned(shape,x,y){
  if(shape.circle)return Math.hypot(x-shape.circle.center[0],y-shape.circle.center[1])-shape.circle.radius;
  if(shape.rect){
    const [l,t,r,b]=shape.rect,dx=Math.max(l-x,x-r),dy=Math.max(t-y,y-b);
    return dx>0||dy>0?Math.hypot(Math.max(dx,0),Math.max(dy,0)):Math.max(dx,dy);
  }
  const poly=shape.polygon;let d=Infinity;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j],b=poly[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
    d=Math.min(d,Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t));
  }
  return pointInPolygon(poly,x,y)?-d:d;
}
export function shapeBox(shape,pad=0){
  if(shape.circle){const {center:[x,y],radius:r}=shape.circle;return [x-r-pad,y-r-pad,x+r+pad,y+r+pad];}
  if(shape.rect)return [shape.rect[0]-pad,shape.rect[1]-pad,shape.rect[2]+pad,shape.rect[3]+pad];
  return bboxOf(shape.polygon,pad);
}

// ---------- L1 archetypes ----------
// An archetype returns the base height field for the whole grid. All share one
// grammar: an axis (valley floor / ridge crest), a profile per side, macro relief noise.
export const ARCHETYPES={
  /** 강·골짜기 마을: 낮은 축(강/계곡) 양쪽으로 서로 다른 높이의 산자락이 오목하게 솟는 지세. */
  'river-valley':{tags:['water','village','two-banks'],defaults:{floor:0,left:[14,40],right:[6,30],power:1.6,relief:2.2,reliefScale:22,ridgedShare:.55}},
  /** 협곡: 평탄한 고원 두 개를 가르는 깊은 골. 가장자리 경사가 급하다. */
  'gorge':{tags:['gorge','bridge','rim-routes'],defaults:{floor:-2,left:[9,16],right:[9,16],power:3.2,relief:1.6,reliefScale:18,ridgedShare:.45}},
  /** 능선 사찰·산마루: 높은 축에서 양쪽으로 흘러내리는 등줄기. */
  'ridge-crest':{tags:['ridge','temple','overlook'],defaults:{floor:12,left:[-8,34],right:[-10,30],power:1.4,relief:2.4,reliefScale:20,ridgedShare:.6}},
  /** 산중 분지: 낮은 중앙을 산이 감싼다(축=중앙 폐곡선). */
  'basin':{tags:['enclosed','village'],defaults:{floor:1,left:[10,26],right:[10,26],power:1.8,relief:2,reliefScale:20,ridgedShare:.5}}
};
export function archetypeField(spec,seed){
  const def=ARCHETYPES[spec.preset];
  if(!def)throw Error('Unknown landform archetype '+spec.preset);
  const p={...def.defaults,...spec};
  const axis=resample(chaikin(p.axis,3),1);
  const s=seedOf(seed,'archetype');
  return (x,y)=>{
    const [wx,wy]=warpPoint(s,x,y,p.warp??4,p.warpScale??26);
    const {d,side}=nearest(axis,wx,wy);
    const [rise,width]=side>0?p.left:p.right;
    const k=d/width;
    const profile=1-Math.exp(-Math.pow(k,p.power));
    let h=p.floor+rise*profile;
    if(p.tilt)h+=p.tilt[0]*(x-p.tilt[2][0])+p.tilt[1]*(y-p.tilt[2][1]);
    // Macro relief grows away from the axis: the floor stays readable.
    const away=smooth(d/(width*.6));
    const macro=mix(fbm(s,wx,wy,p.reliefScale,4),ridged(s,wx,wy,p.reliefScale*1.3,4)*2-1,p.ridgedShare);
    return h+p.relief*(.35+.65*away)*macro;
  };
}

// ---------- L2 modules ----------
// Each module: {bounds, sample(x,y,h) -> {v, w, rock}} with a blend mode. `v` is the module
// height, `w` its weight 0..1. `rock` marks exposed rock for materials/erosion masks.
// Connectors are construction hints, never a guarantee of traversal.
const crest=(heights,at)=>valueAt(heights,at);
export const MODULES={
  /** Broken high wall (+rise) or descending summit rim (−rise). The spine
   * runs along the brink. Extend its ends outside the map for an open edge. */
  'cliff-rim'(m,seed){
    const path=resample(chaikin(m.points,3),.8),s=seedOf(seed,m.id);
    const face=m.face??3,reach=m.reach??26,rise=m.rise??18,side=m.side==='right'?-1:1;
    const variation=m.variation??.8;
    return {blend:'add',bounds:bboxOf(path,reach),tags:['cliff','boundary'],sample(x,y){
      const {d,side:bank,at}=nearest(path,x,y);
      if(d>=reach)return null;
      const offset=d*side*bank+variation*fbm(s,x,y,8,2)*face;
      const edge=smooth(offset/face+.5);
      const buttress=ridged(s^33,x,y,14,3);
      const relief=1+variation*(.55*(buttress-.35)+.28*fbm(s^71,x,y,22,2));
      const taper=m.taper?smooth(Math.min(at,path.length-1-at)*.8/m.taper):1;
      return {v:rise*edge*relief,w:taper*smooth((reach-d)/(reach*.32)),
        rock:clamp(1.2-Math.abs(offset)/face,0,1)};
    }};
  },
  /** 능선 지맥: 날카로운 등마루 + 리지드 노이즈. 고지대 저격 경로의 뼈대. */
  spur(m,seed){
    const path=resample(chaikin(m.points,3),.8),heights=path.map(p=>p[2]);
    const width=m.width??10,rough=m.rough??1.2,s=seedOf(seed,m.id);
    return {blend:m.blend??'smax',k:m.k??2.5,bounds:bboxOf(path,width*1.4),tags:['high-ground','ridge',...(m.tags??[])],
      sample(x,y){
        const {d,at}=nearest(path,x,y);
        if(d>width*1.4)return null;
        const t=d/width,top=crest(heights,at)+rough*(ridged(s,x,y,7,3)-.5);
        const prof=Math.pow(clamp(1-t,0,1),m.shape??1.35);
        return {v:mix(m.footZ??-50,top,prof),w:smooth((1.4-t)/.4),rock:clamp((m.rockiness??.3)*(1-t*1.5),0,1)};
      }};
  },
  /** 암괴(토르/바위군): 겹친 바위 덩어리, 층리 계단과 급사면. 엄폐·고지·지름길. */
  tor(m,seed){
    const s=seedOf(seed,m.id),[cx,cy]=m.center,r=m.radius??6,H=m.height??5,lobes=m.lobes??4;
    const blobs=Array.from({length:lobes},(_,i)=>{
      const a=i/lobes*Math.PI*2+terrainNoise(s,i*.7,1.3)*1.2,rr=r*(.25+.3*Math.abs(terrainNoise(s,i,2.2)));
      return [cx+Math.cos(a)*rr*(i?1:0),cy+Math.sin(a)*rr*(i?1:0),r*(i?.55+.25*Math.abs(terrainNoise(s,i,5.1)):.8),H*(i?.55+.4*Math.abs(terrainNoise(s,i,7.9)):1)];
    });
    const layer=m.layer??1.1;
    return {blend:'smax',k:m.k??.6,bounds:[cx-r*1.6,cy-r*1.6,cx+r*1.6,cy+r*1.6],tags:['cover','high-ground','rock',...(m.tags??[])],
      sample(x,y,h){
        let best=-Infinity,rock=0;
        const [wx,wy]=warpPoint(s,x,y,r*.094,r*.96);
        for(const [bx,by,br,bh] of blobs){
          // Interlocking granite beds. The fractures continue across lobes.
          const u=(wx-bx)/br,v=(wy-by)/br;
          const joint=(wx-cx+.31*(wy-cy))/r;
          const q=Math.max(Math.abs(u-.26*v),Math.abs(.72*v+.64*u),Math.abs(v+.14*u),Math.abs(.4*u-.79*v));
          if(q>=1.35)continue;
          const crown=1-.13*u-.1*v-.19*Math.max(0,1-5*Math.abs(joint+.29));
          let z=bh*clamp(Math.min(crown,(1.09-q)*2.14),0,1.12);
          if(layer){const f=z/layer,k=Math.floor(f);z=(k+smooth((f-k-.35)/.3))*layer;}
          best=Math.max(best,z+(m.topRough??.25)*fbm(s,x,y,2.2,2));
          rock=Math.max(rock,clamp((1.25-q)*3,0,1));
        }
        if(best===-Infinity)return null;
        const ground=m.groundZ??h;
        return {v:ground+best,w:1,rock};
      }};
  },
  /** 단애대(낙차 띠): 한쪽을 들어 올린 급경사면. 면선은 노이즈로 휘어 직선이 되지 않는다. */
  scarp(m,seed){
    const path=resample(chaikin(m.points,3),.6),s=seedOf(seed,m.id),reach=m.reach??14,face=m.face??1.6;
    const drop=m.drop??4,high=m.highSide==='right'?-1:1;
    return {blend:'add',bounds:bboxOf(path,reach),tags:['cliff','high-ground',...(m.tags??[])],
      sample(x,y){
        const {d,at,side}=nearest(path,x,y);
        if(d>reach)return null;
        const along=at/(path.length-1),ends=smooth(Math.min(along,1-along)/(m.taper??.12));
        const sd=d*side*high+(m.wobble??1.2)*fbm(s,x,y,5,3);
        const rise=drop*ends*(1+.18*fbm(s^7,x,y,9,2));
        const t=smooth((sd+face*.5)/face);
        return {v:rise*t,w:smooth((reach-d)/3),rock:clamp(1-Math.abs(sd)/(face*1.2),0,1)*ends};
      }};
  },
  /** 계단식 다랑이/마을 축대: 영역 안 높이를 층으로 양자화, 각 단 앞은 짧은 석축. */
  terraces(m,seed){
    const s=seedOf(seed,m.id),step=m.step??1.2,sharp=m.sharp??.22,feather=m.feather??3;
    return {blend:'replace',bounds:shapeBox(m.shape,feather),tags:['village','terrace',...(m.tags??[])],
      sample(x,y,h){
        const sd=shapeSigned(m.shape,x,y);
        if(sd>feather)return null;
        const off=(m.offset??0)+.25*fbm(s,x,y,6,2)*step;
        const f=(h-off)/step,k=Math.floor(f),u=f-k;
        const v=off+(k+smooth((u-(1-sharp))/sharp))*step;
        return {v,w:smooth((feather-sd)/feather),rock:clamp((u-(1-sharp))/sharp,0,1)*(m.riserRock??.3)};
      }};
  },
  /** 대지/턱(bench): 영역을 한 고도로 평탄화(자연 기복 약간). 전투 공간·건물 터. */
  bench(m,seed){
    const s=seedOf(seed,m.id),feather=m.feather??4;
    return {blend:'replace',bounds:shapeBox(m.shape,feather),tags:['flat','arena',...(m.tags??[])],level:m.z,
      sample(x,y,h){
        const sd=shapeSigned(m.shape,x,y);
        if(sd>feather)return null;
        const z=(this.level??h)+(m.rough??.18)*fbm(s,x,y,5,2);
        return {v:z,w:smooth((feather-sd)/feather)*(m.weight??1),rock:0};
      }};
  },
  /** 언덕/봉우리. */
  knoll(m,seed){
    const s=seedOf(seed,m.id),[cx,cy]=m.center,r=m.radius??8,H=m.height??3;
    return {blend:m.blend??'smax',k:1.2,bounds:[cx-r*1.3,cy-r*1.3,cx+r*1.3,cy+r*1.3],tags:['high-ground',...(m.tags??[])],
      sample(x,y,h){
        const [wx,wy]=warpPoint(s,x,y,r*.2,r);
        const q=Math.hypot(wx-cx,wy-cy)/r;
        if(q>1.3)return null;
        const z=(m.baseZ??h)+H*Math.exp(-Math.pow(q*1.5,2))*(1+.12*fbm(s,x,y,3,2));
        return {v:z,w:1,rock:clamp((m.rockiness??0)*(1-q),0,1)};
      }};
  },
  /** 골짜기/도랑: V자 또는 U자 단면으로 파낸다. */
  gully(m,seed){
    const path=resample(chaikin(m.points,3),.6),s=seedOf(seed,m.id),width=m.width??6,depth=m.depth??2;
    const floors=m.points[0].length>2?path.map(p=>p[2]):null;
    return {blend:'smin',k:m.k??.8,bounds:bboxOf(path,width*1.3),tags:['low-ground','cover',...(m.tags??[])],
      sample(x,y,h){
        const {d,at}=nearest(path,x,y);
        if(d>width*1.3)return null;
        const t=d/width,bed=floors?valueAt(floors,at):h-depth;
        const v=bed+(m.wall??1)*depth*Math.pow(t,m.shape??1.4)*1.6+.2*fbm(s,x,y,3,2);
        return {v,w:smooth((1.3-t)/.3),rock:clamp((m.rockiness??.2)*(1-t),0,1)};
      }};
  },
  /** 협곡 절개: 가파른 벽 + 중간 바위턱. 다리/징검다리와 짝. */
  gorge(m,seed){
    const path=resample(chaikin(m.points,3),.6),s=seedOf(seed,m.id),half=m.width??5,bed=m.bed??-2,wall=m.wall??3;
    const beds=m.points[0].length>2?path.map(p=>p[2]):null;
    return {blend:'smin',k:.5,bounds:bboxOf(path,half+wall+2),tags:['gorge','choke',...(m.tags??[])],
      sample(x,y,h){
        const {d,at}=nearest(path,x,y);
        const dd=d+(m.wobble??.8)*fbm(s,x,y,4,3);
        if(dd>half+wall+1.5)return null;
        const b=beds?valueAt(beds,at):bed;
        const u=clamp((dd-half*.55)/(half*.45+wall),0,1);
        const ledge=(m.ledge??.35)*Math.sin(u*Math.PI*2)*(1-u);
        const v=b+(h-b+1)*Math.pow(u,m.shape??.7)+ledge*(h-b)*.25;
        return {v,w:1,rock:clamp(1.4-Math.abs(u-.5)*2,0,1)*(m.rockiness??.85)};
      }};
  },
  /** 바위 너덜/돌무더기 지면 요철(작은 엄폐 굴곡). */
  boulders(m,seed){
    const s=seedOf(seed,m.id),size=m.size??1.6,amp=m.height??.7,feather=m.feather??2;
    return {blend:'add',bounds:shapeBox(m.shape,feather),tags:['cover','rough',...(m.tags??[])],
      sample(x,y){
        const sd=shapeSigned(m.shape,x,y);
        if(sd>feather)return null;
        const n=ridged(s,x,y,size*2.5,2);
        return {v:amp*Math.pow(clamp(n,0,1),3)*2.2,w:smooth((feather-sd)/feather),rock:clamp(n*1.4-.6,0,1)};
      }};
  }
};
function interp(values,n){
  if(n<=1)return [values[0]];
  return Array.from({length:n},(_,i)=>valueAt(values,i/(n-1)*(values.length-1)));
}

// ---------- L0 backdrop ----------
/** Outside Play Bounds: tall ridged silhouettes that frame the field. Never touches the play rect. */
export function backdropField(spec,playBounds,seed){
  const s=seedOf(seed,'backdrop'),sides=spec.sides??{};
  return (x,y)=>{
    let rise=0;
    for(const [side,{height=18,band=12,start=2}] of Object.entries(sides)){
      const out=side==='north'?playBounds[1]-y:side==='south'?y-playBounds[3]:side==='west'?playBounds[0]-x:x-playBounds[2];
      if(out<=start)continue;
      const crest=height*(.5+.5*ridged(seedOf(s,side),x,y,spec.scale??26,4));
      rise=Math.max(rise,crest*smooth((out-start)/band));
    }
    return rise;
  };
}
