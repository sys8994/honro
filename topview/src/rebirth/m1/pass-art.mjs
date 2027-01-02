// What the pass shows beyond its standing models: a lamp catching and burning,
// the roped stack coming apart, dust, and where the logs came to lie.
// Reads the battle only; nothing here can change it.
import {createLookout} from './lookout.mjs';
import {createGimmickArt} from '../../gimmicks/art.mjs';
import {roundStone,sculptGimmicks,stoneSkin,wedge} from '../../gimmicks/models.mjs';
import {siteLayout} from './log-sim.mjs';
import {THREE} from '../../../characters/world-api.mjs';
import {PASS} from './pass.mjs';
import {hasLamps,keepLamps,lampLit,restingLogs,rollSite} from './pass-rules.mjs';
import {FLAME,lampPanes,logGeometry,looseParts,sculptPass,tagPoint} from './pass-models.mjs';
import {createPassSound} from './pass-sound.mjs';
import {addLight} from '../water.mjs';

const V=THREE.Vector3;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const LIGHT=new THREE.Color(1,.56,.23);
const SPARKS=26,EMBERS=9,DUST=72;

// Flint twice, a small blue-edged start, then the paper fills with light.
export function catching(t){
  if(t<.44)return t<.02?0:.10*Math.exp(-((t-.03)*(t-.03))/.0009)+.16*Math.exp(-((t-.30)*(t-.30))/.0012);
  const grow=.10+.24*ease(t,.44,.72)+.94*ease(t,.70,1.75);
  return grow-.28*ease(t,1.75,2.9);
}

// Blown out: the flame lies down, catches itself once, and is gone.
export const guttering=t=>(1-.74*ease(t,0,.30)+.38*Math.exp(-((t-.46)*(t-.46))/.006))*(1-ease(t,.56,.92));

// `home`: the first pass itself, with its lamps and the look back to the inn.
export function createPassArt(packet,props,look,ground,home=true){
  const placed=packet.placements??[],find=(rows,asset)=>rows.map(r=>placed.find(p=>p.id===r.id&&p.asset===asset)).filter(Boolean);
  const lamps=find(PASS.lamps,'pass-lamp'),sites=placed.map(p=>[p,rollSite(p)]).filter(([,s])=>s);
  const traps=new Set(placed.filter(p=>/^trap-/.test(p.asset)).map(p=>p.asset));
  if(!lamps.length&&!sites.length&&!traps.size)return null;
  const mats=sculptPass(props.models,sites.filter(([,s])=>!s.boulder).map(([p])=>p.id));
  if(!mats)return null;
  sculptGimmicks(props.models,mats,traps);
  const owned=[],own=o=>{owned.push(o);return o;};
  const group=new THREE.Group();group.name='REBIRTH pass';
  const sound=createPassSound();
  let lookout=null;
  const up=new V(0,1,0),q=new THREE.Quaternion(),m=new THREE.Matrix4(),one=new V(1,1,1),at=new V();

  // --- Lamps ---------------------------------------------------------------
  const rows=lamps.map((p,i)=>{
    const lift=ground.lift(p.x,p.y),yaw=p.rotation??0,size=p.scale??1;
    const local=(x,y,z)=>new V(x,y,z).multiplyScalar(size).applyAxisAngle(up,yaw).add(new V(p.x,p.z+lift,p.y));
    return {id:p.id,i,yaw,size,foot:local(0,0,0),flame:local(0,FLAME,0),tag:local(...tagPoint),born:null,died:-9,level:0,phase:i*2.4+1.1};
  });
  const n=Math.max(1,rows.length);
  const glow=new THREE.InstancedBufferAttribute(new Float32Array(n),1);glow.setUsage(THREE.DynamicDrawUsage);
  const paper=own(new THREE.MeshStandardMaterial({color:new THREE.Color(.50,.43,.33),roughness:.92,metalness:0,side:THREE.DoubleSide,emissive:new THREE.Color(1,1,1)}));
  paper.name='RB_pass_paper';
  paper.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float glow;varying float vGlow;varying vec2 vPane;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGlow=glow;vPane=uv;');
    shader.fragmentShader='varying float vGlow;varying vec2 vPane;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float fibre=.90+.10*sin(vPane.x*41.+3.*sin(vPane.y*9.))*sin(vPane.y*33.+2.*sin(vPane.x*13.));
        diffuseColor.rgb*=fibre*(.72+.28*smoothstep(0.,.18,vPane.y));`)
      .replace('#include <emissivemap_fragment>',`
        vec2 q=(vPane-vec2(.5,.40))*vec2(1.,1.25);
        float core=exp(-dot(q,q)*13.),body=exp(-dot(q,q)*2.6);
        float edge=smoothstep(0.,.09,vPane.x)*smoothstep(0.,.09,1.-vPane.x)*smoothstep(0.,.07,vPane.y);
        totalEmissiveRadiance=(vec3(1.,.40,.105)*body*2.3+vec3(1.25,.78,.34)*core*3.4)*fibre*(.62+.38*edge)*vGlow;`);
  };
  paper.customProgramCacheKey=()=>'rb-pass-paper';
  const paneGeometry=own(lampPanes());paneGeometry.setAttribute('glow',glow);
  // As tall as the lamp they belong to: what opens before the lens takes both.
  paneGeometry.setAttribute('cutTall',new THREE.InstancedBufferAttribute(new Float32Array(n).fill(Math.max(...(props.models.get('pass_lamp')?.[0]??[]).map(({geometry:g})=>{if(!g.boundingBox)g.computeBoundingBox();return g.boundingBox.max.y;}),1)),1));
  const panes=new THREE.InstancedMesh(paneGeometry,paper,n);
  panes.name='REBIRTH pass panes';panes.count=rows.length;panes.frustumCulled=false;panes.raycast=()=>{};panes.receiveShadow=false;panes.castShadow=false;
  for(const r of rows)panes.setMatrixAt(r.i,m.compose(r.foot,q.setFromAxisAngle(up,r.yaw),at.set(r.size,r.size,r.size)));
  if(rows.length)group.add(panes);

  // Halo, cold tag glint and the light on wet air: camera-facing cards drawn
  // after the fog, with a floor on their size so a lit lamp is a point of the
  // mountain and not a speck.
  const cardAt=new THREE.InstancedBufferAttribute(new Float32Array(n*2*4),4),cardLook=new THREE.InstancedBufferAttribute(new Float32Array(n*2*3),3);
  const quad=own(new THREE.InstancedBufferGeometry());
  quad.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));quad.setIndex([0,1,2,0,2,3]);
  quad.setAttribute('spot',cardAt);quad.setAttribute('look',cardLook);
  cardLook.setUsage(THREE.DynamicDrawUsage);
  rows.forEach((r,i)=>{cardAt.setXYZW(i*2,r.flame.x,r.flame.y,r.flame.z,r.phase);cardAt.setXYZW(i*2+1,r.tag.x,r.tag.y,r.tag.z,r.phase);});
  const haloUniforms={time:{value:0}};
  const haloMaterial=own(new THREE.ShaderMaterial({uniforms:haloUniforms,transparent:true,depthWrite:false,...addLight,vertexShader:`
    attribute vec4 spot;attribute vec3 look;varying vec2 vAt;varying vec3 vLook;
    void main(){
      vec4 eye=viewMatrix*vec4(spot.xyz,1.);float far=-eye.z;
      float size=max(look.y,far*look.z);
      vAt=position.xy;vLook=vec3(look.x*(look.x<0.?1.:mix(1.,.62,smoothstep(14.,60.,far))),look.x<0.?1.:0.,smoothstep(1.6,6.,far));
      // Toward the lens, clear of the lamp's own post and frame.
      eye.xyz+=normalize(-eye.xyz)*min(.55,far*.2);
      eye.xy+=position.xy*size;gl_Position=projectionMatrix*eye;
      if(look.x==0.)gl_Position=vec4(2.,2.,2.,1.);
    }`,fragmentShader:`
    varying vec2 vAt;varying vec3 vLook;
    void main(){
      float r=length(vAt);if(r>=1.)discard;
      float fade=(1.-r)*(1.-r);
      if(vLook.y>.5){
        // Cold light caught by the knot: a small four-pointed wink.
        float ray=exp(-abs(vAt.x)*26.)*exp(-abs(vAt.y)*5.)+exp(-abs(vAt.y)*26.)*exp(-abs(vAt.x)*5.);
        gl_FragColor=vec4(vec3(.50,.72,1.)*(ray*.9+exp(-r*r*60.)*1.3)*fade*-vLook.x,1.);return;
      }
      float veil=fade*(.055+.20*exp(-r*r*14.))+.55*exp(-r*r*150.);
      gl_FragColor=vec4(vec3(1.,.50,.17)*veil*vLook.x*mix(.35,1.,vLook.z),1.);
    }`}));
  const halo=new THREE.Mesh(quad,haloMaterial);quad.instanceCount=rows.length*2;
  halo.name='REBIRTH pass halo';halo.frustumCulled=false;halo.raycast=()=>{};halo.renderOrder=6;

  // Sparks from the flint, then a few embers that go on rising from the eaves.
  const motes=rows.length*(SPARKS+EMBERS),mote=own(new THREE.BufferGeometry());
  {
    const base=new Float32Array(motes*3),seed=new Float32Array(motes*4),who=new Float32Array(motes*2);
    let k=0;const rand=j=>{const v=Math.sin(j*91.7+4.1)*47453.21;return v-Math.floor(v);};
    for(const r of rows)for(let j=0;j<SPARKS+EMBERS;j++,k++){
      base.set([r.flame.x,r.flame.y,r.flame.z],k*3);seed.set([rand(k),rand(k+.31),rand(k+.57),rand(k+.83)],k*4);who.set([r.i,j<SPARKS?0:1],k*2);
    }
    mote.setAttribute('position',new THREE.BufferAttribute(base,3));mote.setAttribute('seed',new THREE.BufferAttribute(seed,4));mote.setAttribute('who',new THREE.BufferAttribute(who,2));
  }
  const moteUniforms={time:{value:0},px:{value:720},age:{value:new Float32Array(n)},level:{value:new Float32Array(n)}};
  const moteMaterial=own(new THREE.ShaderMaterial({uniforms:moteUniforms,transparent:true,depthWrite:false,...addLight,vertexShader:`
    uniform float time,px;uniform float age[${n}];uniform float level[${n}];attribute vec4 seed;attribute vec2 who;varying vec3 vHeat;
    void main(){
      int i=int(who.x+.5);float t=age[i],l=level[i];vec3 p=position;float heat=0.,wide=1.;
      if(who.y<.5){
        // Two strokes of the steel.
        float start=seed.x<.42?.02:.29,s=t-start,life=.26+.34*seed.y;
        float a=seed.z*6.283,v=.9+1.9*seed.w;
        p+=vec3(cos(a)*v*.75,1.1+1.7*seed.y,sin(a)*v*.75)*s-vec3(0.,4.9,0.)*s*s;p.y-=.05;
        heat=s>0.&&s<life?1.-s/life:0.;heat*=heat;wide=.85;
      }else{
        float rate=.13+.12*seed.x,life=fract(time*rate+seed.y),h=life*(.75+1.5*seed.z),a=seed.w*6.283;
        // The catch throws a handful up at once; after that they are rare.
        float burst=t<2.6?1.:step(.62,seed.x);
        p+=vec3(cos(a)*(.17+.10*life)+sin(h*3.1+seed.y*20.+time*.8)*.13*life+life*.30,.18+h,sin(a)*(.17+.10*life)+cos(h*2.6+seed.x*17.)*.12*life);
        heat=(1.-life)*(1.-life)*smoothstep(0.,.08,life)*(.5+.5*sin(time*8.*(1.+seed.z)+seed.w*30.))*min(1.,l)*burst*.8;
      }
      vHeat=mix(vec3(5.2,1.5,.20),vec3(7.5,4.6,2.0),heat*heat*(1.-who.y))*heat;
      vec4 eye=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
      gl_PointSize=max(1.25,px*.0105*wide*(.55+.7*seed.z)/max(.3,-eye.z));
      if(heat<=0.002)gl_Position=vec4(2.,2.,2.,1.);
    }`,fragmentShader:'varying vec3 vHeat;void main(){float a=(1.-smoothstep(.12,.5,length(gl_PointCoord-.5)));gl_FragColor=vec4(vHeat*a,1.);}'}));
  const sparks=new THREE.Points(mote,moteMaterial);sparks.name='REBIRTH pass sparks';sparks.frustumCulled=false;sparks.raycast=()=>{};sparks.renderOrder=7;sparks.userData.overAir=true;

  // --- Logs ----------------------------------------------------------------
  const {geometry:logShape}=logGeometry(0);own(logShape);
  let stoneShape;
  const stacks=sites.map(([p,site])=>{
    const shapes=siteLayout(site).logs;
    if(site.boulder){
      const box=new THREE.Group(),body=new THREE.Group();
      body.position.set(p.x,p.z+ground.lift(p.x,p.y),p.y);body.rotation.y=site.yaw;body.scale.setScalar(site.scale);
      for(const {geometry,material} of wedge(mats,0,false,props.models)){own(geometry);const o=new THREE.Mesh(geometry,material);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};body.add(o);}
      stoneShape??=own(roundStone(props.models,4));
      const logs=new THREE.InstancedMesh(stoneShape,stoneSkin(props.models,mats,4),1);
      logs.castShadow=logs.receiveShadow=true;logs.frustumCulled=false;logs.raycast=()=>{};
      box.name='REBIRTH loose '+p.id;box.add(body,logs);box.visible=false;group.add(box);
      return {id:p.id,site,shapes:shapes.map(o=>({...o,wide:o.r})),box,body,stakes:[],rope:{},logs,seen:null,heard:0,shown:[],since:0};
    }
    const parts=looseParts(mats,p.id);
    const lift=ground.lift(p.x,p.y),body=new THREE.Group();
    body.position.set(p.x,p.z+lift,p.y);body.rotation.y=site.yaw;body.scale.setScalar(site.scale);
    for(const g of [parts.bearers,parts.stake,parts.rope])own(g);
    const mesh=(geometry,material,parent=body)=>{const o=new THREE.Mesh(geometry,material);o.castShadow=o.receiveShadow=true;o.raycast=()=>{};parent.add(o);return o;};
    mesh(parts.bearers,mats.bark);
    const stakes=[-1.02,1.02].map((x,i)=>{const pivot=new THREE.Group();pivot.position.set(x,0,parts.depth+.085);mesh(parts.stake,mats.wood,pivot);body.add(pivot);pivot.userData.side=i?1:-1;return pivot;});
    const rope=mesh(parts.rope,mats.rope);rope.position.z=parts.depth+.36;
    const logs=new THREE.InstancedMesh(logShape,mats.bark,site.count);
    logs.castShadow=logs.receiveShadow=true;logs.frustumCulled=false;logs.raycast=()=>{};
    const box=new THREE.Group();box.name='REBIRTH loose '+p.id;box.add(body,logs);box.visible=false;group.add(box);
    return {id:p.id,site,shapes,box,body,stakes,rope,logs,lift,seen:null,heard:0,shown:[],since:0};
  });
  // Dust and torn turf under the roll.
  const puffAt=new THREE.InstancedBufferAttribute(new Float32Array(DUST*4),4),puffLook=new THREE.InstancedBufferAttribute(new Float32Array(DUST*4),4);
  puffAt.setUsage(THREE.DynamicDrawUsage);puffLook.setUsage(THREE.DynamicDrawUsage);
  const puffShape=own(new THREE.InstancedBufferGeometry());
  puffShape.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));puffShape.setIndex([0,1,2,0,2,3]);
  puffShape.setAttribute('spot',puffAt);puffShape.setAttribute('look',puffLook);puffShape.instanceCount=0;
  const puffMaterial=own(new THREE.ShaderMaterial({uniforms:{air:look.fog.fogColor,glow:look.fog.fogGlow},transparent:true,depthWrite:false,vertexShader:`
    attribute vec4 spot,look;varying vec2 vAt;varying vec4 vLook;
    void main(){vAt=position.xy;vLook=look;vec4 eye=viewMatrix*vec4(spot.xyz,1.);eye.xy+=position.xy*spot.w*vec2(1.,.72);gl_Position=projectionMatrix*eye;}`,fragmentShader:`
    uniform vec3 air,glow;varying vec2 vAt;varying vec4 vLook;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    void main(){
      float r=length(vAt);if(r>=1.)discard;
      float curl=n(vAt*2.3+vLook.zz*17.+vec2(0.,vLook.y*1.1))*.62+n(vAt*5.1-vLook.zz*9.)*.38;
      float a=(1.-smoothstep(.15,1.,r+.42*(curl-.42)))*vLook.x;
      if(a<.006)discard;
      gl_FragColor=vec4(mix(vec3(.17,.135,.098),air*1.15+glow*.22,.52)*(.80+.40*curl),a);
    }`}));
  const dust=new THREE.Mesh(puffShape,puffMaterial);dust.name='REBIRTH pass dust';dust.frustumCulled=false;dust.raycast=()=>{};dust.renderOrder=5;dust.visible=false;
  const puffs=[];
  function puff(x,y,z,size,strength,seed){
    if(puffs.length>=DUST)puffs.shift();
    puffs.push({x,y,z,size,strength,seed:seed%1,age:0,life:.85+.75*(seed*7%1),drift:.25+.3*(seed*3%1)});
  }

  const tricks=traps.size?createGimmickArt(packet,{mats,models:props.models,ground,puff,sound}):null;
  let battle=null,clock=0,warming=3;
  function pose(stack,list,dt){
    list.forEach((row,i)=>{
      if(!row){m.makeScale(0,0,0);stack.logs.setMatrixAt(i,m);return;}
      const {l,r,wide=l}=stack.shapes[i],prior=stack.shown[i];
      let [x,y,z,qx,qy,qz,qw]=row;
      const goal=[x,y,z],turn=new THREE.Quaternion(qx,qy,qz,qw);
      // The battle steps at 30 Hz; the eye gets the way between.
      if(prior&&dt>0){
        const k=1-Math.exp(-dt*34);
        prior.p.lerp(at.set(...goal),k);prior.q.slerp(turn,k);
      }else stack.shown[i]={p:new V(...goal),q:turn};
      const s=stack.shown[i];
      stack.logs.setMatrixAt(i,m.compose(at.copy(s.p).setY(s.p.y+ground.lift(s.p.x,s.p.z)),s.q,one.set(wide,r,r)));
    });
    one.set(1,1,1);stack.logs.instanceMatrix.needsUpdate=true;
  }
  function settle(stack,t){
    // Stakes go over with the first log; the rope lies where it fell.
    for(const pivot of stack.stakes){
      const s=pivot.userData.side,k=clamp((t-.03-(s>0?.07:0))/.42),fall=1.50*k*k*(1.06-.06*Math.cos(k*9));
      pivot.rotation.set(fall,s*.35*k,0);pivot.position.y=.055*k;
    }
    stack.rope.visible=t>.10;
  }
  function update(b,dt,camera,app,paused=false){
    if(!b)return;
    const fresh=battle!==b;
    if(fresh){battle=b;puffs.length=0;}
    clock+=dt;
    haloUniforms.time.value=moteUniforms.time.value=clock;lookout?.update(clock);
    const active=hasLamps(b);
    let catches=false,news=fresh;
    for(const r of rows){
      const lit=active&&lampLit(b,r.id);
      if(!lit){
        if(r.born!==null&&!fresh){r.died=clock;r.was=Math.min(1,r.level);}
        r.born=null;r.level=fresh||clock-r.died>=.92?0:r.was*guttering(clock-r.died);
      }else if(r.born===null){
        r.born=fresh?-1e3:clock;news=true;
        if(!fresh)sound.flint(app,camera,r.flame);
      }
      const age=lit?clock-r.born:1e3;
      if(lit){
        const flicker=1+.045*Math.sin(clock*5.1+r.phase)+.030*Math.sin(clock*11.7+r.phase*1.7)+.02*Math.sin(clock*23+r.phase);
        r.level=(age<3.2?catching(age):1)*flicker;
        if(age<3.2)catches=true;
      }
      r.age=age;
      glow.array[r.i]=r.level;moteUniforms.age.value[r.i]=lit?age:1e3;moteUniforms.level.value[r.i]=r.level;
      const swell=lit&&age<3.2?1+.5*ease(age,.7,1.5)*(1-ease(age,1.6,3.1)):1;
      cardLook.setXYZ(r.i*2,r.level>0?r.level*1.0:0,1.75*swell,.030);
      // A cold wink every few seconds from the knot under a dark lamp.
      const beat=(clock*.27+r.phase*.37)%1,dark=active&&!lit&&!b.calm,wink=!dark?0:Math.pow(Math.max(0,1-Math.abs(beat-.12)/.12),2)*(.75+.25*Math.sin(clock*31));
      cardLook.setXYZ(r.i*2+1,dark?-(.16+1.05*wink):0,.30,.0105);
    }
    glow.needsUpdate=cardLook.needsUpdate=true;
    if(news&&active)keepLamps(b);

    let loud=0,where=null;
    const link=warming>0;if(link)warming--;
    sound.prepare(app);
    for(const stack of stacks){
      const state=b.m1?.logs?.[stack.id],rest=restingLogs(b,stack.id),rolling=state?.logs;
      const loose=!!(rolling||rest);
      stack.box.visible=loose||link;stack.box.scale.setScalar(loose?1:1e-5);
      if(!loose){stack.seen=null;stack.shown=[];continue;}
      if(rolling){
        if(stack.seen!==state){
          stack.seen=state;stack.heard=0;stack.since=0;stack.shown=[];
          if(!fresh){
            sound.snap(app,camera,at.set(stack.site.x,stack.site.z+.8,stack.site.y));
            for(let i=0;i<9;i++)puff(stack.site.x+(i%3-1)*.7,stack.site.z+.12,stack.site.y+(i/3|0)*.5-.5,.42,.30,i*.137+.1);
          }
        }
        stack.since+=dt;
        pose(stack,rolling.map(l=>l.gone?null:[...l.p,...l.q]),dt);
        for(const [i,l] of rolling.entries()){
          if(l.gone||l.still>=12)continue;
          const v=Math.hypot(...l.v),near=l.air?0:1;
          loud+=near*Math.min(1,v/6);
          if(!where||v>where.v)where={v,x:l.p[0],y:l.p[1],z:l.p[2]};
          if(near&&v>1.4&&dt>0&&Math.random()<dt*Math.min(16,v*2.6)){
            const s=Math.random()*2-1,along=stack.shapes[i].l*s;
            const a=new V(1,0,0).applyQuaternion(q.set(...l.q));
            puff(l.p[0]+a.x*along-l.v[0]*.05,l.p[1]-stack.shapes[i].r*.6,l.p[2]+a.z*along-l.v[2]*.05,.30+.05*v,Math.min(.42,.10+.045*v),Math.random());
          }
        }
        for(const [t,x,y,z,force,kind] of state.bumps){
          if(t<=stack.heard)continue;
          sound.knock(app,camera,at.set(x,y,z),force,kind);
          if(kind!==1)for(let i=0;i<2+3*force;i++)puff(x+(Math.random()-.5)*.7,y+.05,z+(Math.random()-.5)*.7,.34+.35*force,.20+.24*force,Math.random());
        }
        stack.heard=state.bumps.at(-1)?.[0]??stack.heard;
        settle(stack,stack.since);
      }else{
        if(stack.seen!==rest){stack.seen=rest;if(fresh)stack.shown=[];stack.still=0;}
        if(stack.still<.6){pose(stack,rest,stack.shown.length?dt:0);settle(stack,9);stack.still+=dt;}
      }
    }
    sound.rumble(app,camera,where,paused?0:Math.min(1,loud/3.2));

    tricks?.update(b,dt,camera,app);
    let k=0;
    for(let i=puffs.length-1;i>=0;i--)if((puffs[i].age+=dt)>=puffs[i].life)puffs.splice(i,1);
    for(const p of puffs){
      const t=p.age/p.life,open=1-Math.pow(1-t,2.4);
      puffAt.setXYZW(k,p.x+p.drift*t*.8,p.y+p.size*.5+.42*open*p.size,p.z,p.size*(.55+2.1*open));
      puffLook.setXYZW(k++,p.strength*Math.pow(1-t,1.5)*Math.min(1,t*14),p.age,p.seed,0);
    }
    puffShape.instanceCount=k;dust.visible=k>0||link;
    if(k)puffAt.needsUpdate=puffLook.needsUpdate=true;
    return catches;
  }
  return {
    group,rows,openWith:install=>install(paper),
    // Direct children of the world. Marks are drawn over the evening air, and
    // logs belong with the moving shadow casters, not the baked ground.
    mount(world,renderer){
      lookout?.dispose();lookout=home?createLookout(look,ground):null;
      world.add(group,halo,sparks,dust,...lookout?.meshes??[]);tricks?.mount(world);
      moteUniforms.px.value=renderer.domElement.height;
    },
    update,
    record(ev){tricks?.record(ev);},
    hush(){sound.rumble();},
    resize(height){moteUniforms.px.value=height;},
    level:id=>rows.find(r=>r.id===id)?.level,
    // For the volumetric glow of the film pass.
    air:()=>[...rows.filter(r=>r.level>.02).map(r=>({at:r.flame,light:{color:LIGHT,intensity:24*r.level}})),...tricks?.air()??[]],
    dispose(){tricks?.dispose();for(const o of [halo,sparks,dust,group])o.removeFromParent();for(const o of owned)o.dispose();for(const s of stacks)s.logs.dispose();panes.dispose();sound.dispose();lookout?.dispose();},
  };
}
