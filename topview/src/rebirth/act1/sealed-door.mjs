import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {add,curve,fbm,len,lerp,mix,Model,mul,noise,rng,round,smooth,square,sub,sweep,TAU,unit} from '../m1/hero-mesh.mjs';
import {log,raise} from './spans.mjs';

// 막힌 굴: the slab in the mouth of the hole, and everything a valley of people
// put over it, year after year, to keep it there. Points are [east, height, south].
export const WIDE=5.5,TALL=4.95,THICK=.56;
const PAPERS=1180,RIPPED=6.5;
const wood=(v,g=0)=>[v,v*(.97-g*.03),v*(.90-g*.08)];

// Paper seals. Eight sheets are brushed once into one picture: cinnabar on paper
// dyed with gardenia, and two so old that the rain has nearly washed them white.
function sheets(){
  const W=160,H=384,n=8,canvas=document.createElement('canvas');canvas.width=W*4;canvas.height=H*2;
  const c=canvas.getContext('2d');
  for(let k=0;k<n;k++){
    const q=rng(900+k*37),old=k>5,x0=(k%4)*W,y0=(k>>2)*H;
    c.save();c.beginPath();c.rect(x0,y0,W,H);c.clip();c.translate(x0,y0);
    const paper=c.createLinearGradient(0,0,0,H),warm=old?[186,176,148]:[201+q()*18,156+q()*16,62+q()*18];
    paper.addColorStop(0,`rgb(${warm.map(v=>v*.90|0)})`);paper.addColorStop(.4,`rgb(${warm.map(v=>v|0)})`);paper.addColorStop(1,`rgb(${warm.map(v=>v*.82|0)})`);
    c.fillStyle=paper;c.fillRect(0,0,W,H);
    for(let i=0;i<260;i++){c.fillStyle=`rgba(${q()>.5?'60,38,10':'255,236,180'},${q()*.09})`;c.fillRect(q()*W,q()*H,1+q()*18,1);}
    for(let i=0;i<3;i++){const x=q()*W,y=q()*H,r=18+q()*50,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(70,40,12,.22)');g.addColorStop(1,'rgba(70,40,12,0)');c.fillStyle=g;c.fillRect(0,0,W,H);}
    const ink=old?'rgba(128,40,26,.62)':'rgba(150,14,10,.96)';c.strokeStyle=c.fillStyle=ink;c.lineCap='round';c.lineJoin='round';
    // A dry brush: every stroke is a row of dabs, heavy where it turns.
    const stroke=(points,w)=>{const p=curve(points.map(([x,y])=>[x,y,0]),2.2);p.forEach(([x,y],i)=>{const t=i/p.length,r=w*(.62+.55*Math.sin(t*Math.PI)+.3*noise(t*9,k,w))*(1-.35*t);c.beginPath();c.arc(x+(q()-.5),y+(q()-.5),Math.max(1.1,r),0,TAU);c.fill();});};
    const mid=W/2;
    // The order from above: three dots, a roof, the word.
    for(const i of [-1,0,1])stroke([[mid+i*30-3,20+Math.abs(i)*8],[mid+i*30+4,32+Math.abs(i)*8]],6);
    stroke([[22,64],[mid,50],[W-20,66]],6);stroke([[24,64],[20,92]],5);stroke([[W-22,66],[W-18,94]],5);
    const words=[()=>{stroke([[44,86],[116,84]],5);stroke([[44,86],[46,132]],5);stroke([[116,84],[114,132]],5);stroke([[46,108],[114,107]],4);stroke([[44,132],[116,131]],5);},
      ()=>{stroke([[mid,76],[mid-6,140]],7);stroke([[36,98],[124,94]],6);stroke([[mid-4,112],[36,146]],5);stroke([[mid+2,112],[126,146]],6);},
      ()=>{for(const i of [0,1,2])stroke([[40,86+i*22],[120,84+i*22]],5);stroke([[mid,82],[mid,146]],6);}];
    words[k%3]();
    // Then what nobody can read: a cord that winds down the sheet and ties itself.
    const winds=[];for(let i=0;i<=9;i++)winds.push([mid+(i%2?1:-1)*(34-i*1.5)*(.8+.4*q()),162+i*17]);stroke(winds,4.4);
    if(k%2)for(const s of [-1,1])stroke([[mid+s*56,160],[mid+s*(44+q()*14),220],[mid+s*58,300]],3.6);
    for(let i=0;i<3;i++){const y=196+i*38,r=11;stroke([[mid+r,y],[mid,y+r],[mid-r,y],[mid,y-r],[mid+r,y]],3);}
    stroke([[mid-40,330],[mid,344],[mid+44,328],[mid+10,362],[mid-36,352]],5.6);
    if(!old){c.fillStyle='rgba(172,20,14,.85)';c.fillRect(W-50,H-58,30,30);c.fillStyle=`rgb(${warm.map(v=>v|0)})`;for(let i=0;i<3;i++)c.fillRect(W-45,H-52+i*8,20,2.6);}
    // Rain from the nail down, and edges that the years have eaten.
    c.fillStyle='rgba(58,30,12,.42)';c.beginPath();c.arc(mid,10,5,0,TAU);c.fill();for(let i=0;i<4;i++){c.fillStyle=`rgba(80,42,14,${.08+q()*.12})`;c.fillRect(mid-8+q()*16,10,1+q()*3,60+q()*200);}
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<46;i++){const side=q()*4|0,t=q(),r=1.5+q()*(old?7:4);c.beginPath();c.arc(side<2?side*W:t*W,side<2?t*H:side===2?0:H,r,0,TAU);c.fill();}
    if(k%3===2){c.beginPath();c.moveTo(W*.3,H);c.lineTo(W*.42,H*.86);c.lineTo(W*.58,H*.9);c.lineTo(W*.74,H);c.fill();}
    c.restore();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}

// Where a sheet hangs. `kind` 0: on the rock, 1: on the slab and goes up with it,
// 2: across the crack between the two, pasted on both. Those are what gives.
function papers(rows,ground){
  const shape=new THREE.PlaneGeometry(1,1,2,5);shape.translate(0,-.5,0);
  const g=new THREE.InstancedBufferGeometry();g.setIndex(shape.index);for(const k of ['position','normal','uv'])g.setAttribute(k,shape.attributes[k]);
  const n=rows.length,at=new Float32Array(n*3),look=new Float32Array(n*4),form=new Float32Array(n*4),tone=new Float32Array(n*3);
  rows.forEach((r,i)=>{at.set(r.at,i*3);look.set([r.yaw,r.roll,r.pitch??0,r.kind],i*4);form.set([r.w,r.h,r.cell,r.seed],i*4);tone.set(r.tone,i*3);});
  g.setAttribute('slipAt',new THREE.InstancedBufferAttribute(at,3));g.setAttribute('slipLook',new THREE.InstancedBufferAttribute(look,4));
  g.setAttribute('slipForm',new THREE.InstancedBufferAttribute(form,4));g.setAttribute('slipTone',new THREE.InstancedBufferAttribute(tone,3));g.instanceCount=n;
  // Where each would come down: the yard falls away below the sill.
  const fract=v=>v-Math.floor(v);
  g.setAttribute('slipLand',new THREE.InstancedBufferAttribute(Float32Array.from(rows,r=>r.kind===2?ground.height(r.at[0]+(fract(r.seed*31.1)-.5)*5.5,r.at[2]+3.4+5.2*fract(r.seed*23.3)):0),1));
  const uniforms={slipUp:{value:0},slipTorn:{value:-1},slipDraft:{value:0}},map=sheets();
  const material=new THREE.MeshStandardMaterial({map,alphaTest:.5,side:THREE.DoubleSide,roughness:.96,metalness:0});
  material.userData.rbDressed=true;material.customProgramCacheKey=()=>'rebirth-paper-seal';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms,{rbWind:wind.rbWind});
    shader.vertexShader=`attribute float slipLand;attribute vec3 slipAt,slipTone;attribute vec4 slipLook,slipForm;uniform float slipUp,slipTorn,slipDraft;uniform vec4 rbWind;varying vec3 vTone;
      mat3 slipTurn(float y,float r,float p){float a=cos(y),b=sin(y),c=cos(r),d=sin(r),e=cos(p),f=sin(p);return mat3(a,0.,-b,0.,1.,0.,b,0.,a)*mat3(1.,0.,0.,0.,e,f,0.,-f,e)*mat3(c,d,0.,-d,c,0.,0.,0.,1.);}
      mat3 slipBase;vec3 slipPlace(vec3 p){
        float s=-p.y,seed=slipForm.w,t=rbWind.z;vec3 o=vec3(p.x*slipForm.x,p.y*slipForm.y,.012+seed*.03);
        // Held at its head; below that it lifts, and lifts all at once when the hole breathes.
        float loose=mix(.10,1.,fract(seed*7.3)),gust=.5+.5*sin(t*(1.1+seed)+slipAt.x*.9+seed*20.),lift=s*s*slipForm.y*loose*(.06+.10*gust*rbWind.w+slipDraft*(.45+.25*sin(t*19.+seed*50.)));
        o.z+=lift;o.y+=lift*.35;o.z+=.02*s*sin(t*7.+seed*40.+p.x*3.)*loose*(.4+slipDraft*3.);
        slipBase=slipTurn(slipLook.x,slipLook.y,slipLook.z);vec3 at=slipAt;
        float k=slipLook.w;
        if(k>.5&&k<1.5)at.y+=slipUp;
        if(k>1.5&&slipTorn>=0.){
          // Torn off: thrown out by what is behind it, then only paper in the air.
          float u=slipTorn-fract(seed*13.7)*.55;
          if(u>0.){
            float out1=1.-exp(-u*1.5);vec3 go=vec3((fract(seed*31.1)-.5)*5.5,1.6+2.6*fract(seed*17.9),3.4+5.2*fract(seed*23.3));
            at+=go*out1;at.y-=.62*u*u/(1.+.45*u)+.0;float sway=out1*exp(-u*.45);at.x+=.7*sin(u*2.3+seed*30.)*sway;at.z+=.5*cos(u*1.9+seed*12.)*sway;
            float spin=u*(2.+5.*fract(seed*41.));slipBase=slipTurn(slipLook.x+spin,slipLook.y+spin*.7,1.2*sin(u*3.+seed*9.));
            if(at.y<slipLand+.05+seed*.04){at.y=slipLand+.05+seed*.04;slipBase=slipTurn(seed*40.,0.,-1.5);}
          }
        }
        return at+slipBase*o;
      }
      `+shader.vertexShader
      .replace('#include <beginnormal_vertex>','vec3 placed=slipPlace(position);vec3 objectNormal=slipBase*normal;\n#ifdef USE_TANGENT\nvec3 objectTangent=vec3(1.,0.,0.);\n#endif')
      .replace('#include <begin_vertex>','vec3 transformed=placed;vTone=slipTone;')
      .replace('#include <uv_vertex>','#include <uv_vertex>\n{vec2 c=vec2(mod(slipForm.z,4.),1.-floor(slipForm.z/4.));vMapUv=(uv+c)*vec2(.25,.5);}');
    shader.fragmentShader='varying vec3 vTone;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vTone;')
      // Thin paper: the moon behind it shows through a little.
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.018;');
  };
  const mesh=new THREE.Mesh(g,material);mesh.name='REBIRTH paper seals';mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.raycast=()=>{};
  return {mesh,uniforms,dispose(){mesh.removeFromParent();g.dispose();shape.dispose();map.dispose();material.dispose();}};
}

// The one seal that is larger than a man: 封, and under it the cord that is never
// to be untied. It is pasted on the stone alone, so the eye sees it go up.
function greatSeal(){
  const W=512,H=1088,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d'),q=rng(4441);
  const paper=c.createLinearGradient(0,0,W*.3,H);paper.addColorStop(0,'rgb(206,172,92)');paper.addColorStop(.5,'rgb(222,192,112)');paper.addColorStop(1,'rgb(176,138,66)');c.fillStyle=paper;c.fillRect(0,0,W,H);
  for(let i=0;i<1500;i++){c.fillStyle=`rgba(${q()>.5?'70,44,12':'255,238,186'},${q()*.08})`;c.fillRect(q()*W,q()*H,2+q()*46,1);}
  for(let i=0;i<9;i++){const x=q()*W,y=q()*H,r=50+q()*150,g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(74,42,12,.20)');g.addColorStop(1,'rgba(74,42,12,0)');c.fillStyle=g;c.fillRect(0,0,W,H);}
  c.fillStyle='rgb(140,10,8)';
  const stroke=(points,w)=>{const p=curve(points.map(([x,y])=>[x,y,0]),3);p.forEach(([x,y],i)=>{const t=i/p.length,r=w*(.72+.45*Math.sin(t*Math.PI)+.22*noise(t*11,w,x*.01))*(1-.25*t);if(q()<.05+.16*t)return;c.beginPath();c.arc(x+(q()-.5)*2,y+(q()-.5)*2,Math.max(2,r),0,TAU);c.fill();});};
  for(const i of [-1,0,1])stroke([[256+i*92-8,50+Math.abs(i)*22],[256+i*92+10,86+Math.abs(i)*22]],15);
  stroke([[54,176],[256,128],[458,180]],17);stroke([[60,176],[48,250]],13);stroke([[452,180],[464,254]],13);
  // 封
  stroke([[84,262],[262,254]],13);stroke([[172,206],[174,330]],14);stroke([[66,330],[276,322]],15);stroke([[88,396],[260,390]],13);stroke([[172,344],[172,470]],14);stroke([[58,476],[284,464]],17);
  stroke([[290,300],[466,290]],14);stroke([[398,214],[404,470],[392,500],[352,478]],17);stroke([[318,362],[350,404]],15);
  const winds=[];for(let i=0;i<=11;i++)winds.push([256+(i%2?1:-1)*(168-i*7),548+i*34]);stroke(winds,13);
  for(let i=0;i<4;i++){const y=600+i*84;stroke([[290,y],[256,y+34],[222,y],[256,y-34],[290,y]],8);}
  for(const k of [-1,1])stroke([[256+k*204,540],[256+k*176,720],[256+k*208,930]],11);
  stroke([[96,962],[256,1010],[424,956],[300,1050],[120,1030]],17);
  for(let i=0;i<14;i++){const x=30+q()*(W-60);c.fillStyle=`rgba(92,16,8,${.10+q()*.20})`;c.fillRect(x,300+q()*300,2+q()*5,120+q()*420);}
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<150;i++){const side=q()*4|0,t=q();c.beginPath();c.arc(side<2?side*W:t*W,side<2?t*H:side===2?0:H,4+q()*16,0,TAU);c.fill();}
  c.beginPath();c.moveTo(W,H*.80);c.lineTo(W*.86,H*.86);c.lineTo(W*.90,H*.93);c.lineTo(W*.72,H);c.lineTo(W,H);c.fill();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const shape=new THREE.PlaneGeometry(2.05,4.32,10,20),p=shape.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.05*(noise(p.getX(i)*2.3,p.getY(i)*1.7,5)-.3)+.03*Math.abs(p.getX(i))**2);shape.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({map,alphaTest:.5,roughness:.95,metalness:0,side:THREE.DoubleSide});material.userData.rbDressed=true;
  const mesh=new THREE.Mesh(shape,material);mesh.name='REBIRTH great seal';mesh.receiveShadow=true;mesh.raycast=()=>{};mesh.rotation.z=-.035;
  return {mesh,dispose(){map.dispose();shape.dispose();material.dispose();}};
}

// The slab: dressed once, long ago, by people who were in a hurry.
function slab(){
  const m=new Model(),q=rng(31),h=TALL,w=WIDE/2,d=THICK/2;
  const at=(x,y,z)=>{const n=(fbm(x*1.1+3,y*1.1,z*1.1,3)-.5)*.16+(noise(x*5,y*5,z*5)-.5)*.03,rim=Math.max(smooth(Math.abs(x),w-.22,w),smooth(Math.abs(y-h/2),h/2-.22,h/2));return [x*(1-.018*rim)+n*.3,y+n*.25,z*(1-.20*rim*rim)+Math.sign(z)*n];};
  const wall=(u,v,f,nu,nv,n)=>{const rows=[];for(let j=0;j<=nv;j++){const row=[];for(let i=0;i<=nu;i++){const p=f(lerp(-1,1,i/nu),j/nv),a=at(...p),b=at(...f(lerp(-1,1,i/nu)+.02,j/nv)),c=at(...f(lerp(-1,1,i/nu),j/nv+.01));
      const s=unit(add([n[0]*3,n[1]*3,n[2]*3],unit([ (b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])])));
      const damp=smooth(a[1],1.3,0)*.45+.35*smooth(noise(a[0]*1.7,a[1]*.35,8),.55,.8),g=.66*(.8+.4*noise(a[0]*3,a[1]*3,a[2]*3));
      row.push(m.vertex('HR_rock',a,s,[u(a)*.42,v(a)*.42],mix([g,g*.985,g*.95],[g*.42,g*.46,g*.34],damp)));}rows.push(row);}
    for(let j=1;j<=nv;j++)for(let i=1;i<=nu;i++)m.face('HR_rock',rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1]);};
  wall(a=>a[0],a=>-a[1],(i,t)=>[i*w,t*h,d],22,20,[0,0,1]);wall(a=>a[0],a=>-a[1],(i,t)=>[-i*w,t*h,-d],8,8,[0,0,-1]);
  wall(a=>a[2],a=>-a[1],(i,t)=>[w,t*h,-i*d],3,18,[1,0,0]);wall(a=>a[2],a=>-a[1],(i,t)=>[-w,t*h,i*d],3,18,[-1,0,0]);
  wall(a=>a[0],a=>a[2],(i,t)=>[i*w,h,lerp(d,-d,t)],22,3,[0,1,0]);wall(a=>a[0],a=>a[2],(i,t)=>[i*w,0,lerp(-d,d,t)],22,3,[0,-1,0]);
  // The sling that lifts it: under, up both faces and into one knot.
  for(const s of [-1,1])for(const k of [0,1]){
    const x=s*(1.25+k*.11),path=curve([[x,.05,d+.02],[x,-.05,0],[x,.05,-d-.02],[x,h-.05,-d-.03],[x*.98,h+.09,0],[x,h-.03,d+.05],[x*1.01,h*.5,d+.06],[x,.05,d+.02]],.22);
    cordage(m,path,.045,k+s);
    cordage(m,curve([[x*.98,h+.08,0],[x*.55,h+.34,.0],[0,h+.62,0]],.16),.045,k+s*3);
  }
  cordage(m,curve(Array.from({length:15},(_,i)=>[Math.cos(i*1.3)*.10,h+.52+i*.018,Math.sin(i*1.3)*.10]),.06),.045,9);
  return m;
}
function cordage(m,path,r,seed,tone=.92){
  sweep(m,'HR_fibre',path,{ring:round(7),size:()=>r,uv:(p,l)=>[p+l*3.2/Math.max(.5,r*18),l*4],jitter:(t,j)=>1+.17*Math.sin(t*path.length*2.2+j*.9+seed),tint:t=>{const v=tone*(.80+.32*noise(t*path.length*.4,seed,2));return [v,v*.95,v*.80];}});
}
// 금줄: new straw over old. It hangs from nail to nail, its ends left untrimmed, with slips of white.
// `cut` [from,to] keeps part of one, measured from the nail at `home`: what is left on each side once it has parted.
function strawRope(m,a,b,sag,r,seed,age,cut=[0,1],home=[0,0,0]){
  const q=rng(3000+seed*17),whole=len(sub(b,a)),n=Math.ceil(whole/.045),path=Array.from({length:n+1},(_,i)=>{const t=i/n;return sub(add(mix(a,b,t),[0,-4*t*(1-t)*sag+.02*Math.sin(t*40+seed),.03*Math.sin(t*23+seed)]),home);}).slice(Math.round(cut[0]*n),Math.round(cut[1]*n)+1),long=whole*(cut[1]-cut[0]),tone=lerp(1.15,.36,age);
// Three strands laid left-handed, as for no rope anyone uses; the grooves between them stay dark.
const lay=j=>.5+.5*Math.cos(3*j/15*TAU);
  sweep(m,'HR_thatch',path,{ring:round(15),size:()=>r,roll:t=>t*long*.75/Math.max(.05,r),uv:(p,l)=>[p*2.4,l*2.2],jitter:(t,j)=>.72+.46*Math.sqrt(lay(j))+.05*(noise(t*long*14,j*.7,seed)-.5),tint:(t,j)=>{const v=tone*(.30+.95*lay(j))*(.84+.32*noise(t*long*5,j*.5,seed));return [v*1.30,v*1.0,v*.56];}});
  const tufts=Math.round(long/.52);
  for(let i=1;i<tufts;i++){
    const p=path[Math.round(i/tufts*(path.length-1))],l=q.in(.22,.52),lean=q.in(-.10,.10);
    if(i%3===1&&age<.7){
      const w=.055,z=p[2]+r*.9,n=[0,0,1],zig=[[0,0],[w*.9,.16],[-w*.5,.17],[w*.7,.33],[-w*.7,.35],[w*.4,.52]];
      for(let k=1;k<zig.length;k++){const o=zig[k-1],c=zig[k],row=[[-w+o[0],o[1]],[w+o[0],o[1]],[w+c[0],c[1]],[-w+c[0],c[1]]].map(([x,y],j)=>m.vertex('HR_hemp',[p[0]+x,p[1]-y,z+.02*k],n,[x*2,y*2],mul([1.5,1.5,1.46],lerp(1,.6,age)*(.9+.1*j/3))));m.face('HR_hemp',row[3],row[2],row[1],row[0]);m.face('HR_hemp',...row);}
    }else for(let k=0;k<4;k++){const a0=q()*TAU,x=Math.cos(a0)*.03,s=Math.sin(a0)*.03;sweep(m,'HR_fringe',[[p[0]+x*.4,p[1],p[2]+r*.5+s*.4],[p[0]+x+lean*.4,p[1]-l*.5,p[2]+r*.6+s],[p[0]+x*2.2+lean,p[1]-l*q.in(.8,1.1),p[2]+r*.5+s*2]],{ring:round(4),size:t=>.016*(1-.65*t),uv:(u,v)=>[u*.3+seed*.17,.15+v*.9],tint:()=>mul([1,.93,.74],tone*q.in(.8,1.1))});}
  }
}
// 대못: as long as a forearm, driven into living rock. `bow` bends it.
function spike(m,foot,d,long,r,bow=0){
  const path=Array.from({length:6},(_,i)=>{const t=i/5;return add(add(foot,d,-.12+long*t),[0,-bow*t*t*long,0]);}),tint=(t,j)=>mix([.56,.40,.30],[.30,.19,.13],noise(t*6+foot[0]*3,j,foot[1]));
  sweep(m,'HR_iron',path,{ring:square(.2),soft:false,size:t=>r*lerp(.72,1,t),uv:(u,k)=>[.52+u*.08,.978+k*.12],tint,caps:'flat'});
  const tip=path.at(-1),e=unit(sub(tip,path.at(-2)));sweep(m,'HR_iron',[tip,add(tip,e,r*.9)],{ring:round(9),size:()=>r*2.2,uv:(u,k)=>[.52+u*.08,.980+k*.12],tint,caps:'flat'});
}

/** `at` [east, south] of the slab's middle, `sill` the height it stands on, `bench` that of the ledge above, `face(x,y)` how far south the rock comes there. */
export function createSealedDoor({binder,ground,look:_},{at:[cx,cy],sill,bench,face}){
  const group=new THREE.Group(),made=[],front=cy+THICK/2,put=(model,name,own)=>{const r=raise(model,binder,name,own);made.push(r);group.add(r.group);return r.group;};
  group.name='REBIRTH sealed door';
  // Nothing at all behind it.
  const black=new THREE.Mesh(new THREE.PlaneGeometry(WIDE+2.4,TALL+1.6),new THREE.MeshBasicMaterial({color:0x010102,fog:false}));
  black.position.set(cx,sill+(TALL+1.6)/2-.4,cy-.86);black.raycast=()=>{};group.add(black);made.push({dispose(){black.geometry.dispose();black.material.dispose();}});
  const stone=put(slab(),'sealing stone');stone.position.set(cx,sill-.06,cy);
  const great=greatSeal();great.mesh.position.set(.08,TALL*.51,THICK/2+.14);stone.add(great.mesh);made.push(great);
  // The way it slides: a trunk let into the rock on either side, black with grease, and over them a beam.
  const q=rng(11),still=new Model(),beam=bench+3.3;
  for(const s of [-1,1]){
    const x=cx+s*(WIDE/2+.20);
    log(still,[x+s*.12,sill-.5,front-.02],[x,bench+1.1,front-.14],.25,20+s);
    log(still,[cx+s*1.55,bench-.9,cy-.95],[cx+s*.92,beam+.45,cy-.05],.155,30+s);
    log(still,[cx+s*1.05,bench-.3,cy-3.2],[cx+s*.95,beam-.25,cy-.15],.115,40+s);
    for(let i=0;i<5;i++)cordage(still,curve(Array.from({length:12},(_,k)=>[cx+s*.93+Math.cos(k*1.25)*.20,beam-.06+(k/11-.5)*.20+i*.008,cy-.05+Math.sin(k*1.25)*.21]),.09),.022,i+s);
  }
  log(still,[cx-1.75,beam,cy+.02],[cx+1.75,beam+.05,cy+.02],.17,33);
  // Old ropes first, rotted to string, then the ones above them, then this year's.
  const nail=[],ends=[],wall=(x,z)=>Math.max(front+.12,face(x,z)+.05);
  const hang=(x0,z0,x1,z1,sag,r,seed,age)=>{const a=[x0,z0,wall(x0,z0)+.10],b=[x1,z1,wall(x1,z1)+.10];nail.push([x0,z0],[x1,z1]);
    if(z0>TALL+sill||z1>TALL+sill){strawRope(still,a,b,sag,r,seed,age);return;}
    // One that is stretched over the stone parts when the stone goes, and both ends swing down from their nails.
    const part=.36+.28*q();
    for(const [home,cut,s] of [[a,[0,part],1],[b,[part,1],-1]]){
      const m=new Model();strawRope(m,a,b,sag,r,seed,age,cut,home);
      const one=raise(m,binder,'parted rope'),g=one.group,long=len(sub(b,a))*(cut[1]-cut[0]),high=Math.max(.2,home[1]-sill-.12);made.push(one);group.add(g);
      const slope=Math.atan2((b[1]-a[1])*s-sag,long),rest=-Math.asin(Math.min(1,high/long));
      g.position.set(...home);ends.push({g,s,turn:Math.min(0,rest-slope),pace:Math.sqrt(14/long),delay:.38*q(),out:.16+.2*q()});
    }};
  const L=cx-WIDE/2,R=cx+WIDE/2;
  for(const [a,za,b,zb,sag,r,age] of [
    [L-1.3,4.6,R+1.0,4.2,.75,.045,1],[L-.9,3.5,R+1.3,3.9,.95,.05,.9],[L-1.6,2.5,R+.8,2.9,.7,.045,1],[L-.8,1.7,R+1.4,1.5,.5,.05,.85],
    [L-2.1,5.6,R+2.2,5.5,1.0,.075,.5],[L-1.2,4.1,R+1.7,4.9,1.05,.07,.55],[L-1.9,3.0,R+1.2,2.3,.85,.07,.45],[L-3.6,6.4,R+3.4,6.5,1.1,.10,.15],[L-4.6,7.4,R+4.4,7.2,1.3,.11,.05],[L-2.8,4.9,L-.5,7.6,.5,.07,.3],[R+2.9,4.7,R+.4,7.7,.5,.07,.3],
  ])hang(a,sill+za,b,sill+zb,sag,r,(a*7+za*3)|0,age);
  // Iron: round the crack a hand's breadth apart, farther out wherever there was still rock to take it.
  for(const [x,z] of nail)spike(still,[x,z+.02,wall(x,z)-.05],unit([q.in(-.15,.15),q.in(.0,.25),1]),.44,.030);
  for(let i=0;i<64;i++){
    const s=i%2?1:-1,ring=i%3,up=(i>>1)/32*(TALL+1.2),x=cx+s*(WIDE/2+.42+ring*.52+q.in(-.12,.12)),z=sill+.4+up;
    spike(still,[x,z,wall(x,z)-.04],unit([q.in(-.3,.3)-s*.25,q.in(-.1,.3),1]),q.in(.30,.52),q.in(.022,.036),q()<.3?q.in(.2,.7):0);
  }
  for(let i=0;i<17;i++){const x=cx-3.6+i*.45+q.in(-.1,.1),z=sill+TALL+.55+q.in(-.15,.5);spike(still,[x,z,wall(x,z)-.04],unit([q.in(-.3,.3),q.in(-.1,.3),1]),q.in(.30,.50),q.in(.024,.036),q()<.3?.5:0);}
  put(still,'seals of the hole');
  // One of them is looked at from close by when it gives.
  const bolt=new THREE.Group(),iron=new Model();spike(iron,[0,0,0],[0,0,1],.62,.045);
  const own=raise(iron,binder,'great nail');made.push(own);bolt.add(own.group);{const x=cx-WIDE/2-.44,z=sill+2.25;bolt.position.set(x,z,wall(x,z)-.05);}group.add(bolt);
  // What they leaned on it with their own hands, worn smooth where the hands were.
  const props=[[-1.95,-2.35,3.5,2.5,.13],[-.75,-.35,3.9,2.9,.115],[.85,1.25,3.6,2.7,.14],[2.05,2.5,3.3,2.35,.12]].map(([x,foot,z,out,r],i)=>{
    const m=new Model(),top=[x-foot,z,-out],path=Array.from({length:9},(_,k)=>add([0,-.25,.12],add(top,[0,.25,-.12]),k/8)),s=i*7.1;
    sweep(m,'HR_heart',path.map((p,k)=>add(p,[.03*Math.sin(k+s),0,0])),{ring:round(10),size:t=>r*lerp(1.05,.86,t),uv:(u,l)=>[u+s,l*.7],jitter:(t,j)=>1+.10*(noise(t*5+s,j,3)-.5),
      tint:(t,j)=>{const hand=smooth(Math.abs(t-.36),.16,.05),v=.60*(.8+.3*noise(t*8+s,j,2));return mix(wood(v,.4),[.19,.115,.07],hand*.85);},caps:{name:'HR_old',cell:[.875,.125,.1,.1],tint:wood(.6)}});
    const g=new THREE.Group(),one=raise(m,binder,'prop');made.push(one);g.add(one.group);const fx=cx+foot,fy=front+out+.12;g.position.set(fx,ground.height(fx,fy),fy);g.userData={side:i<2?-1:1,delay:[.55,.0,.9,.3][i],turn:Math.atan2(out,Math.hypot(z)),lean:[.12,-.2,.16,-.1][i]};group.add(g);return g;
  });
  const rows=[],r=rng(77),tones=[[1,1,1],[.86,.80,.72],[.62,.56,.48],[1.06,1.0,.86]];
  const sheet=(x,z,y,kind,scale=1,lean=.16)=>{const h=(.34+.34*r())*scale;rows.push({at:[x,z,y],yaw:r.in(-.10,.10),roll:r.in(-lean,lean),kind,w:h*r.in(.40,.47),h,cell:Math.min(7,r()*8|0),seed:r(),tone:tones[r()<.45?0:r()<.5?3:r()<.6?1:2]});};
  // Thick as paste on the slab: laid like shingles from the foot up, and then again.
  for(let layer=0;layer<3;layer++)for(let i=0;i<150;i++){const u=(i%15+.5+r.in(-.45,.45))/15,v=((i/15|0)+.6+r.in(-.4,.4))/10,edge=Math.abs(u-.5)*2;
    if(edge<.30||layer>1&&r()<.45*(1-edge))continue;sheet(cx+(u-.5)*(WIDE-.3),sill+.35+v*(TALL-.35),front+.03+layer*.022+.05*noise(u*9,v*9,2),1,1.05);}
  // Across the crack, both sides and along the top.
  for(let i=0;i<150;i++){const s=i%3===2?0:i%3?1:-1,x=s?cx+s*(WIDE/2+r.in(-.16,.30)):cx+r.in(-.5,.5)*WIDE,z=s?sill+.4+r()*(TALL+.2):sill+TALL+r.in(.02,.42);sheet(x,z,Math.max(front+.10,wall(x,z)-.10)+r()*.06,2,1.15,.4);}
  // And on the rock as far as an arm with a ladder went.
  for(let i=0;rows.length<PAPERS&&i<4000;i++){
    const a=r()*TAU,d=Math.pow(r(),.72)*5.4,x=cx+Math.cos(a)*(WIDE/2+.2+d*.95),z=sill+2.4+Math.sin(a)*(2.9+d*.85);
    if(z<sill+.35||Math.abs(x-cx)<WIDE/2+.62&&z<sill+TALL+.55||z>bench+1.2)continue;
    const y=face(x,z);if(!(y>cy-3.2))continue;
    sheet(x,z,y+.05,0,1.1,.22);
  }
  const slips=papers(rows,ground);group.add(slips.mesh);
  return {
    group,slips,bolt,stone,beam:[cx,beam+.18,cy+.02],top:up=>[cx,sill-.06+TALL+.62+up,cy],
    // `up` metres, `torn` seconds since the seals gave (-1: whole), `bent` 0..1 for the great nail, `draft` what comes out of the crack.
    pose({up,torn,bent,draft}){
      stone.position.y=sill-.06+up;const u=slips.uniforms;
      u.slipUp.value=up;u.slipTorn.value=torn;u.slipDraft.value=draft;
      bolt.rotation.set(.95*bent,-.35*bent,0);
      for(const {g,s,turn,pace,delay,out} of ends){
        const t=torn<0?0:Math.max(0,torn-delay),k=1-Math.exp(-t*1.25)*Math.cos(t*pace);
        g.rotation.set(0,-s*out*Math.min(1,k),s*turn*Math.min(1.12,k));
      }
      for(const g of props){const {side,delay,turn,lean}=g.userData,t=torn<0?0:Math.max(0,torn-delay),k=Math.min(1,t/.85),fall=k*k*(3-2*k);
        // The stone they stood against is gone: each goes over sideways and stays there.
        g.rotation.set(fall*(Math.PI/2-.06-turn)*-1*0+0,fall*lean,-side*fall*1.50,'YXZ');g.position.y=ground.height(g.position.x,g.position.z)+.10*fall;}
    },
    dispose(){group.removeFromParent();slips.dispose();for(const o of made)o.dispose();},
  };
}
export const SETTLED=RIPPED;

// 물레 and the trestle the rope runs over. In pieces, because both can be shot to pieces.
export function windlass(binder){
  const parts=[],piece=(make,at)=>{const m=new Model();make(m);parts.push([m,at]);};
  for(const s of [-1,1])piece(m=>{log(m,[s*.78,-.35,-.62],[s*.66,1.62,.04],.095,50+s);log(m,[s*.78,-.35,.62],[s*.66,1.62,-.04],.095,53+s);log(m,[s*.74,.42,-.44],[s*.74,.42,.44],.06,56+s);},[0,0,0]);
  const drum=m=>{
    log(m,[-1.02,0,0],[1.02,0,0],.085,60);
    sweep(m,'HR_heart',[[-.56,0,0],[.56,0,0]],{ring:round(14),size:()=>.27,uv:(u,l)=>[u*2,l],tint:(t,j)=>wood(.5+.1*(j%3)),caps:{name:'HR_old',cell:[.875,.375,.1,.1],tint:wood(.6)}});
    cordage(m,Array.from({length:150},(_,i)=>{const a=i/149*TAU*9;return [-.46+.92*i/149,Math.cos(a)*.315,Math.sin(a)*.315];}),.052,3);
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){const a=i/8*TAU;log(m,[s*.90,Math.cos(a)*.06,Math.sin(a)*.06],[s*.90,Math.cos(a)*.98,Math.sin(a)*.98],.038,70+i+s*20);}
      sweep(m,'HR_heart',Array.from({length:33},(_,i)=>{const a=i/32*TAU;return [s*.90,Math.cos(a)*.80,Math.sin(a)*.80];}),{ring:square(.2),soft:false,size:()=>[.055,.035],uv:(u,l)=>[u*.3,l*.8],tint:t=>wood(.5+.16*noise(t*20,s,2),.3)});
    }
  };
  return built(binder,parts,[[drum,[0,1.24,0],'turns']]);
}
export function trestle(binder){
  const parts=[],piece=(make,at)=>{const m=new Model();make(m);parts.push([m,at]);};
  piece(m=>{for(const s of [-1,1]){log(m,[s*1.05,-.4,.12],[-s*.20,2.08,0],.11,80+s);}for(let i=0;i<4;i++)cordage(m,curve(Array.from({length:13},(_,k)=>[Math.cos(k*1.2)*.19,1.70+(k/12-.5)*.16+i*.02,Math.sin(k*1.2)*.19]),.08),.024,i);},[0,0,0]);
  piece(m=>{log(m,[0,-.4,-1.15],[0,1.72,-.06],.085,84);log(m,[-.72,.34,.08],[.72,.34,.08],.05,86);},[0,0,0]);
  return built(binder,parts,[[m=>{cordage(m,curve(Array.from({length:26},(_,k)=>{const a=k*1.1;return [Math.cos(a)*(.15+.02*Math.sin(k*3)),(k/25-.5)*.26,Math.sin(a)*.16];}),.07),.05,5);},[0,2.0,0],'knot']]);
}
function built(binder,parts,named){
  const group=new THREE.Group(),made=[],rows=[],out={};
  for(const [model,at,name] of [...parts,...named.map(([make,at,name])=>{const m=new Model();make(m);return [m,at,name];})]){
    const [lo,hi]=model.bounds(),mid=lo.map((v,i)=>(v+hi[i])/2),r=raise(model,binder,'works'),pivot=new THREE.Group();made.push(r);
    r.group.position.fromArray(mid.map(v=>-v));pivot.add(r.group);const home=new THREE.Vector3(...at).add(new THREE.Vector3(...mid));pivot.position.copy(home);group.add(pivot);
    rows.push({pivot,home,low:Math.min(...hi.map((v,i)=>v-lo[i]))/2});if(name)out[name]=pivot;
  }
  return {group,...out,
    // `t` seconds since it was broken; -1 stands.
    wreck(t){rows.forEach(({pivot,home,low},i)=>{
      if(t<0){pivot.position.copy(home);if(pivot!==out.turns)pivot.quaternion.identity();return;}
      const a=i*2.4+.7,air=Math.min(t,(2.2+Math.sqrt(4.8+19.6*Math.max(0,home.y-low)))/9.8),k=Math.min(t,air);
      pivot.position.set(home.x+Math.cos(a)*1.9*k,Math.max(low*.8,home.y+2.2*k-4.9*k*k),home.z+Math.sin(a)*1.9*k);
      pivot.rotation.set(Math.sin(a)*2.2*k,0,Math.cos(a)*2.6*k);});},
    dispose(){group.removeFromParent();for(const r of made)r.dispose();}};
}
