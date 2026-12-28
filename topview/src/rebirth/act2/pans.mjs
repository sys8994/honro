import {THREE} from '../../../characters/world-api.mjs';
import {createRunnels} from './upflow.mjs';

// Pans of rimstone, finer than the ground can hold them: the lip each stands behind, a finger high and curved, the
// seams where two rounds of one level have grown together, the water right up to them, and the films that go over.
// Nothing here stands high enough to stop a step or a shot; the ground under it does that.
//   const p=createPans(ctx,{pans,edgeOf}); p.update() once a frame
const cell=.25,sm=(v,a,b)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
export function createPans(ctx,{pans,edgeOf}){
  const c=ctx.spatial?.collision,ground=(x,y)=>c?.support(x,y,Infinity,f=>f.surfaceId==='ground')?.z??ctx.land(x,y);
  const rim={p:[],c:[],i:[]},sheet={p:[],d:[],b:[],i:[]},spills=[];
  const wave=(x,y)=>Math.sin(x*1.9+Math.sin(y*1.3)*2)*.5+Math.sin(y*2.7+x*.8)*.3+Math.sin(x*6.1-y*5.3)*.2;
  pans.forEach((row,own)=>{const [level,...rounds]=row;
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y,r] of rounds){x0=Math.min(x0,x-r);y0=Math.min(y0,y-r);x1=Math.max(x1,x+r);y1=Math.max(y1,y+r);}
    x0-=1.4;y0-=1.4;const nx=Math.ceil((x1+1.4-x0)/cell)+1,ny=Math.ceil((y1+1.4-y0)/cell)+1,d=new Float32Array(nx*ny),seam=new Float32Array(nx*ny),over=new Float32Array(nx*ny);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+i*cell,y=y0+j*cell,q=j*nx+i,[a,b]=edgeOf(own,x,y);d[q]=a;seam[q]=b;
      let o=9;if(a<1)for(let k=0;k<own;k++)o=Math.min(o,edgeOf(k,x,y)[0]);over[q]=o;}
    const at=(f,x,y)=>{const u=Math.max(0,Math.min(nx-1.001,(x-x0)/cell)),v=Math.max(0,Math.min(ny-1.001,(y-y0)/cell)),i=u|0,j=v|0,a=u-i,b=v-j,q=j*nx+i;return (f[q]*(1-a)+f[q+1]*a)*(1-b)+(f[q+nx]*(1-a)+f[q+nx+1]*a)*b;};
    const slope=(f,x,y)=>{const a=at(f,x+.12,y)-at(f,x-.12,y),b=at(f,x,y+.12)-at(f,x,y-.12),l=Math.hypot(a,b)||1;return [a/l,b/l];};
    // The water, to the lip and under the foot of the next higher.
    const id=new Int32Array(nx*ny).fill(-1),vertex=q=>{if(id[q]>=0)return id[q];let x=x0+(q%nx)*cell,y=y0+((q/nx)|0)*cell;const e=d[q];
      if(e>-.05){const [a,b]=slope(d,x,y);x-=a*(e+.05);y-=b*(e+.05);}
      id[q]=sheet.p.length/3;sheet.p.push(x,level+.014,y);sheet.d.push(Math.min(-Math.min(-.02,e),Math.max(.02,over[q]+.15)));sheet.b.push(level-ground(x,y));return id[q];};
    if(!row.dry)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const q=j*nx+i;for(const t of (i+j)&1?[[q,q+nx,q+1],[q+1,q+nx,q+nx+1]]:[[q,q+nx,q+nx+1],[q,q+nx+1,q+1]])
      if(t.some(v=>d[v]<-.05)&&t.every(v=>d[v]<cell*1.45)&&t.some(v=>over[v]>-.1))sheet.i.push(...t.map(vertex));}
    // Lines through a field where it is nought, a strip laid along each piece. The ends meet: both are worked out from the place alone.
    const lines=(f,where,rows,wide)=>{const place=new Map();
      const cross=(q,r)=>{const key=q*4+(r-q===1?0:1),old=place.get(key);if(old!==undefined)return old;const t=f[q]/(f[q]-f[r]),x=x0+((q%nx)+(r-q===1?t:0))*cell,y=y0+(((q/nx)|0)+(r-q===1?0:t))*cell;
        const k=where(x,y);let n=-1;if(k>0){n=rim.p.length/3;const [a,b]=slope(f,x,y),w=wide*Math.max(.45,1+.5*wave(x,y));
          for(const [s,h,tone] of rows){const px=x+a*s*w,py=y+b*s*w,z=h===null?Math.min(level-.02,ground(px,py)-.03):level+h*k*(1+.3*wave(x+3,y));rim.p.push(px,z,py);const v=tone*(.82+.26*wave(x*1.7+h*9,y*1.7)+.16*wave(x*4.3,y*4.9));rim.c.push(v,v*.90,v*.70);}}
        place.set(key,n);return n;};
      for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const q=j*nx+i,s=[f[q]<0,f[q+1]<0,f[q+nx+1]<0,f[q+nx]<0],cut=[];
        if(s[0]!==s[1])cut.push([q,q+1]);if(s[1]!==s[2])cut.push([q+1,q+nx+1]);if(s[2]!==s[3])cut.push([q+nx,q+nx+1]);if(s[3]!==s[0])cut.push([q,q+nx]);
        for(let m=0;m+1<cut.length;m+=2){let a=cross(...cut[m]),b=cross(...cut[m+1]);if(a<0||b<0)continue;
          // All pieces run the same way round, or their faces cancel out where they meet.
          {const P=rim.p,e=rows.length-1,ux=P[b*3]-P[a*3],uy=P[b*3+2]-P[a*3+2],vx=P[(a+e)*3]-P[a*3],vy=P[(a+e)*3+2]-P[a*3+2];if(ux*vy-uy*vx>0)[a,b]=[b,a];}
          for(let r=1;r<rows.length;r++)rim.i.push(a+r,a+r-1,b+r,b+r,a+r-1,b+r-1);}}
      return place;};
    lines(d,(x,y)=>at(over,x,y)>-.05?1:0,[[-1.7,-.09,.13],[-.8,.03,.24],[-.1,.07,.36],[.6,.02,.27],[1.7,null,.17]],.2);
    // Two rounds of one level: a seam no wider than a hand, open here and there.
    const half=new Float32Array(nx*ny);
    rounds.forEach((r,n)=>{for(let m=n+1;m<rounds.length;m++){const s=rounds[m];if(Math.hypot(r[0]-s[0],r[1]-s[1])>r[2]+s[2]-.3)continue;if(Math.max(r[2],s[2])<1.75)continue;
      for(let q=0;q<nx*ny;q++){const [a]=edgeOf.one(r,x0+(q%nx)*cell,y0+((q/nx)|0)*cell),[b]=edgeOf.one(s,x0+(q%nx)*cell,y0+((q/nx)|0)*cell);half[q]=a-b;}
      const f=half.slice();lines(f,(x,y)=>{const e=at(d,x,y);return e<-.02&&at(over,x,y)>.05&&at(seam,x,y)-e<.35&&Math.sin(x*.9+y*1.7)+Math.sin(x*2.1-y*.6)>-.75?1:0;},[[-1.7,-.12,.11],[-.6,.012,.20],[0,.036,.29],[.6,.012,.20],[1.7,-.12,.11]],.12);}});
    // Where it goes over: the lowest stretches of the lip.
    if(!row.dry)for(let q=nx;q<nx*(ny-1);q+=1){const i=q%nx,j=(q/nx)|0;if(i<1||i>nx-2||d[q]>=0||(d[q+1]<0&&d[q+nx]<0&&d[q-1]<0)||over[q]<.8)continue;const x=x0+i*cell,y=y0+j*cell,[a,b]=slope(d,x,y);
      if(b<-.2&&a<.5||ground(x+a*1.3,y+b*1.3)>level-.3||ctx.rng(q,own,61)>.2||spills.some(s=>Math.hypot(s[0][0]-x,s[0][1]-y)<1.1))continue;
      const w=.22+.4*ctx.rng(q,own,62);spills.push([[x-a*.35,y-b*.35,w*.8],[x+a*.35,y+b*.35,w],[x+a*1,y+b*1,w*1.15],[x+a*1.7,y+b*1.7,w*1.2]]);}
  });
  const build=(o,extra)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));extra(g);g.setIndex(o.i);g.computeVertexNormals();return g;};
  const lip=ctx.mesh(build(rim,g=>g.setAttribute('color',new THREE.Float32BufferAttribute(rim.c,3))),crust(ctx),{role:'none'});
  lip.name='rims';lip.castShadow=false;lip.receiveShadow=true;lip.raycast=()=>{};
  // Milk of lime: clear at the lip, green grey over the depth.
  const m=ctx.own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.16,metalness:0,transparent:true,depthWrite:false}));
  m.customProgramCacheKey=()=>'rebirth-pan-water';
  m.onBeforeCompile=s=>{s.vertexShader='attribute float deep,bank;varying float vDeep,vBank;varying vec2 vPan;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDeep=deep;vBank=bank;vPan=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader='varying float vDeep,vBank;varying vec2 vPan;\n'+s.fragmentShader.replace('#include <map_fragment>','float bed=sin(vPan.x*2.3+sin(vPan.y*1.7)*1.6)*.5+sin(vPan.y*3.7-vPan.x*1.3+sin(vPan.x*2.9))*.32+sin(vPan.x*7.9+vPan.y*6.1)*.12;float shoal=vBank+bed*.07,in_=min(vDeep,max(0.,shoal)*4.);float dp=smoothstep(.0,1.25,in_+bed*.2*smoothstep(.05,.5,in_));diffuseColor=vec4(mix(vec3(.066,.098,.082),vec3(.013,.030,.030),dp),mix(.46,.95,sqrt(dp))*smoothstep(.0,.05,vDeep)*smoothstep(-.03,.13,shoal));').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=.10;');};
  const water=ctx.mesh(build(sheet,g=>{g.setAttribute('deep',new THREE.Float32BufferAttribute(sheet.d,1));g.setAttribute('bank',new THREE.Float32BufferAttribute(sheet.b,1));}),m,{role:'none'});
  water.name='pan water';water.renderOrder=3;water.castShadow=false;water.receiveShadow=true;water.raycast=()=>{};
  createRunnels(ctx,{lines:spills,lit:0x9db0b0,shade:0x1c2a28});
  return {lip,water};
}

// The lip is grown, not poured: a crimped edge, beads of lime along it and thin sheets one behind another on its face.
function crust(ctx){
  const m=ctx.own(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:0,side:THREE.DoubleSide}));
  m.customProgramCacheKey=()=>'rebirth-pan-crust';
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 vLip;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLip=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 vLip;
      float lpH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float lpN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lpH(i),lpH(i+vec2(1,0)),f.x),mix(lpH(i+vec2(0,1)),lpH(i+vec2(1,1)),f.x),f.y);}
      float lpUp(vec3 p){vec2 q=p.xz;float slow=lpN(q*3.1),crimp=1.-abs(2.*lpN(q*9.+slow*2.)-1.),bead=lpN(q*31.+p.y*17.);
        float sheet=abs(fract(p.y*26.+slow*2.6+crimp*.5)-.5)*2.;return crimp*crimp*.55+bead*.28+sheet*.17;}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float lpHigh=lpUp(vLip),lpFine=1.-smoothstep(.012,.05,fwidth(vLip.x)+fwidth(vLip.z));
      diffuseColor.rgb*=mix(1.,.50+.95*lpHigh,.35+.65*lpFine);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.80,.62,.42),smoothstep(.55,.82,lpN(vLip.xz*2.3+5.))*.7);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
       vec3 grad=sign(det)*(dFdx(lpHigh)*r1+dFdy(lpHigh)*r2)*.030*lpFine;normal=normalize(abs(det)*normal-grad);}`);
  };
  return m;
}
