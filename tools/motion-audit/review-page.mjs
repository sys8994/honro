// Browser half of review.mjs.
import {THREE as T} from '/topview/characters/world-api.mjs';
import {motionField} from '/tools/motion-audit/field.mjs';
import {loadWorldActors} from '/topview/src/world3d-actors.mjs';

globalThis.HonroTopview??={world3d:true};globalThis.HonroWorld??={archetypes:{}};
const C=window.HONRO_CORE;
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setClearColor(0x69707c);
const library=await loadWorldActors(new URL('/topview/',location.href),{finish:true},[],new Set(['seolo']));
const lines=['l','r'].flatMap(s=>[['clavicle_','upperarm_',0xffffff],['upperarm_','lowerarm_',s==='l'?0xff3020:0x2060ff],
  ['lowerarm_','hand_',s==='l'?0xffb14a:0x4ae0ff],['hand_','middle_01_',s==='l'?0xffe24a:0xb0ffea],
  ['thigh_','calf_',s==='l'?0xff3020:0x2060ff],['calf_','foot_',s==='l'?0xffb14a:0x4ae0ff]].map(([a,b,c])=>[a+s,b+s,c]))
  .concat([['pelvis','spine_03',0xffffff],['spine_03','head',0xffffff]]);
const watched=['spine_03','head',...['l','r'].flatMap(s=>['clavicle_','upperarm_','lowerarm_','hand_','thigh_','calf_','foot_'].map(b=>b+s))];

const scenes={
  idle:'r.hold(4.2)',
  run:'r.hold(.4);r.walk(1,0,2);r.hold(1)',
  walk:'r.hold(.4);r.walk(.35,0,2);r.hold(1)',
  turn:'r.hold(.3);r.yaw(120,.7);r.hold(.5);r.yaw(-150,.8);r.hold(.5)',
  jump:'r.hold(.3);r.e.worldBodies.jump(r.owner);r.hold(1.6)',
  hurt:"r.hold(.3);r.owner.hp-=20;r.hold(1.2)",
  cast:'r.hold(.4);r.aim();r.hold(.6);r.charge(.7,0,1);r.charge(.4,1,1);r.fire();r.hold(1.8)',
  cancel:'r.hold(.3);r.aim();r.hold(.6);r.charge(.7*at,0,at);r.charge(.2,at,at);r.cancel();r.hold(1.6)',
  repeat:'r.hold(.3);r.aim();r.hold(.5);r.charge(.5,0,1);r.cancel(true);r.hold(.12);r.charge(.5,0,1);r.fire();r.hold(.35);r.aim();r.hold(.8)'
};

async function stage(spec,skill){
  const {e,b,owner,events,scale}=motionField(C,spec.kind,skill);
  await library.ensure(spec.kind);await library.ensure('damheo');
  const world=new T.Scene(),group=new T.Group();world.add(group);
  world.add(new T.HemisphereLight(0xfff9f3,0xcfc6c4,2.2));
  for(const [x,y,z,n,c] of [[-4,6,5,2.6,0xffefe0],[3,2,-4,2.5,0xcde2ff],[4,0,4,.8,0xd7eaff]]){
    const light=new T.DirectionalLight(c,n);light.position.set(x,y,z);world.add(light);
  }
  const actors=library.create(group,{scale},{forward:(x,y)=>({x,y})});
  e.worldBodies.get(owner);
  const view={motionAlpha:0,aiming:false,motionTime:0,lastEngine:e,aimMode(){return this.aiming;},uiBlocked:()=>false,reducedMotion:{matches:false},
    directView:()=>false,directPhase:()=>'move',viewport:{w:1280,h:720},artilleryElevation:0};
  const step=e.simulationStep,dt=1/60;
  let owed=0,told=0,charging=false,power=0,yaw=owner.angle;
  const deliver=()=>{for(const event of events.slice(told))if(event.type==='topviewActorLaunch')actors.recordMotion(view,event,view.motionTime);told=events.length;};
  const r={e,b,owner,actors,view,world,T,n:0};
  const face=()=>e.face(owner,Math.cos(yaw*Math.PI/180),-Math.sin(yaw*Math.PI/180));
  r.frame=input=>{
    owed+=dt;
    for(let k=0;k<8&&owed>=step-1e-9;k++){input?.(step);e.tick(step);owed-=step;}
    deliver();view.motionAlpha=Math.min(1,owed/step);view.motionTime+=dt;
    actors.update(e,dt,charging,view.motionTime,view,null,null,{skill:C.SKILLS[skill],power});
    r.entry=actors.entries.get(owner.id);r.entry.root.updateWorldMatrix(true,true);
    r.n++;r.seen();
  };
  r.hold=(s,input)=>{for(let i=0;i<Math.round(s*60);i++)r.frame(input);};
  r.walk=(x,y,s)=>r.hold(s,q=>e.walkVector(owner,x,y,q));
  r.yaw=(angle,s)=>{const from=yaw,n=Math.round(s*60);for(let i=1;i<=n;i++){yaw=from+angle*i/n;face();r.frame();}};
  r.aim=()=>{view.aiming=true;face();};
  r.elev=value=>{view.artilleryElevation=value;e.setAimElevation(owner,C.SKILLS[skill],value);};
  r.charge=(s,from=0,to=1)=>{charging=true;const n=Math.round(s*60);for(let i=1;i<=n;i++){power=from+(to-from)*i/n;r.frame();}charging=false;};
  r.fire=()=>{const ok=e.fire(skill,owner.angle??0,Math.max(power,.2));deliver();view.aiming=false;power=0;if(!ok)console.error('fire refused '+skill);};
  r.cancel=(stay=false)=>{power=0;if(!stay)view.aiming=false;};
  return r;
}

window.review=async spec=>{
  let [name,detail='']=spec.scene.split(':');const [skill,at='1']=detail.split('@');
  const known=scenes[name],body=known??spec.scene,first={seolo:'A01',damheo:'M01',hwigyeom:'S01',sodan:'O01'}[spec.kind];
  const inline=!known&&/\b([AMSO]\d\d)\b/.exec(spec.scene)?.[1];
  const r=await stage(spec,(known&&skill)||inline||first);
  const [w,h]=spec.cell,frames=[],speeds={},marks=[],last=new Map(),q=new T.Quaternion(),p=new T.Vector3();
  renderer.setSize(w,h);
  const overlay=new T.Group();r.world.add(overlay);
  if(spec.elev!==null)r.elev(spec.elev);
  r.seen=()=>{
    const t=r.n/60,{rig,root,sample}=r.entry;
    const label=`${t.toFixed(2)}s ${sample?.clip} ${(sample?.phase??0).toFixed(2)}`;
    if(t<spec.from-1e-6||t>spec.to+1e-6){last.clear();return;}
    if(spec.speeds){
      marks.push(label);
      const note=(key,value)=>(speeds[key]??=[]).push(value);
      for(const bone of watched){
        const node=rig.getObjectByName(bone),was=last.get(bone);
        note(bone,was?2*Math.acos(Math.min(1,Math.abs(was.dot(node.quaternion))))*180/Math.PI:0);
        last.set(bone,node.quaternion.clone());
      }
      const chest=rig.getObjectByName('spine_03');
      for(const bone of ['lowerarm_l','hand_l','lowerarm_r','hand_r']){
        const place=chest.worldToLocal(rig.getObjectByName(bone).getWorldPosition(new T.Vector3())),was=last.get('@'+bone);
        note(bone+' cm',was?was.distanceTo(place)*100:0);last.set('@'+bone,place);
      }
    }
    if((r.n-Math.round(spec.from*60))%spec.every)return;
    for(const [id,entry] of r.actors.entries)if(id!==r.owner.id)entry.root.visible=false;
    root.visible=true;overlay.clear();
    if(spec.bones)for(const [a,b,color] of lines){
      const A=rig.getObjectByName(a),B=rig.getObjectByName(b);if(!A||!B)continue;
      const line=new T.Line(new T.BufferGeometry().setFromPoints([A.getWorldPosition(new T.Vector3()),B.getWorldPosition(new T.Vector3())]),
        new T.LineBasicMaterial({color,depthTest:false,transparent:true}));
      line.renderOrder=999;line.frustumCulled=false;overlay.add(line);
    }
    rig.getObjectByName(spec.focus).getWorldPosition(p);
    const images=spec.views.map(([deg,rise=.25])=>{
      const a=deg*Math.PI/180+root.rotation.y,half=spec.span/2,camera=new T.OrthographicCamera(-half*w/h,half*w/h,half,-half,.01,30);
      camera.position.set(p.x+6*Math.sin(a),p.y+6*rise,p.z+6*Math.cos(a));camera.lookAt(p);
      renderer.render(r.world,camera);return renderer.domElement.toDataURL('image/png');
    });
    frames.push({label,images});
  };
  await new Function('r','at',`return (async()=>{${body}})()`)(r,+at);
  r.actors.dispose();
  return {frames,speeds,marks};
};
