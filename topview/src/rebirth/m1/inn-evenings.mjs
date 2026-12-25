// The two evenings as the rest scene plays them: the woodcutter at the first
// lamp, the lamps and the cart, the bell, the hour, and where the lens stands
// while the two of them talk. When things happen is in two-evenings.mjs.
import {THREE} from '../../../characters/world-api.mjs';
import {invalidateStaticShadows} from '../../world3d-shadow.mjs';
import {tavernSpatialCue} from '../../ui2-rest-audio.mjs';
import {wind} from '../foliage.mjs';
import {createEvenings,eveningLooks,firstTalk,kindling,lamps,listening,roadAt,secondTalk} from './two-evenings.mjs';
import {createPackBell} from './pack-bell.mjs';
import {innDrift} from './inn-life.mjs';
import {PASS} from './pass.mjs';

const {clamp,lerp,smoothstep,smootherstep}=THREE.MathUtils,V=THREE.Vector3;
// World points are x east, y up, z south. `on` is where the subject sits on
// the screen, above the words; `wide` the half width a narrow screen must keep.
const shots={
  kindling:{eye:[31.9,3.06,41.4],at:[28.5,3.51,35.6],on:[-.16,0],fov:40,wide:.22},
  // Between the crowns: five lamps up the pass, the lit roofs below them.
  valley:{eye:[-18.2,2.7,68.6],at:[1.6,8.5,8.6],on:[0,.136],slim:[.27,.12],fov:55,wide:.44,most:.82},
  pair:{eye:[-21.4,-1.35,63.7],at:[-21.2,-1.87,59.55],on:[-.016,.27],fov:38,wide:.43},
  over:{eye:[-23.9,-1.5,61.3],at:[-19.81,-2.03,59.4],on:[.38,.22],slim:[.36,.24],fov:40,wide:.36},
  guest:{eye:[-20.6,-1.85,61.6],at:[-19.81,-2.03,59.4],on:[.064,.357],fov:36,wide:.17},
  // Over the roofs to the road up: the first lamp at the right, the next far left.
  pass:{eye:[-21.4,-.7,63.6],at:[28.5,3.51,35.6],on:[.62,.25],fov:44,wide:.52,most:.8},
};
const staging={
  [firstTalk]:['pair','over','pass','guest'],
  [secondTalk]:['pair','pass','over','guest','pair','pair'],
};
const stand=[29.5,36.6],wick=[28.5,35.6],away=roadAt(10);

// Turn a level lens at `eye` until `at` lands on that place of the screen.
export function frameShot(camera,eye,at,[nx,ny],half,aspect){
  const dx=at.x-eye.x,dy=at.y-eye.y,dz=at.z-eye.z,far=Math.hypot(dx,dy,dz)||1;
  const rx=nx*half*aspect,ry=ny*half,size=Math.hypot(rx,ry,1);
  const pitch=Math.asin(clamp(dy/far*size/Math.hypot(ry,1),-1,1))-Math.atan2(ry,1);
  const back=ry*Math.sin(pitch)-Math.cos(pitch),yaw=Math.atan2(dx,dz)-Math.atan2(rx,back);
  camera.position.copy(eye);camera.quaternion.setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
  camera.fov=Math.atan(half)*360/Math.PI;
}

export async function createInnEvenings({app,view,mapView,layout,actors,reduced,ground,first}){
  const {rebirth}=mapView,world=mapView.group.parent,journey=()=>globalThis.HonroRestJourney;
  const bell=createPackBell(),point=new V(),eye=new V(),aim=new V(),turned=new THREE.Quaternion();
  const cartAt=new V(PASS.cart.xy[0],ground(...PASS.cart.xy)+.9,PASS.cart.xy[1]),fire=layout.campfire;
  // The wreck the battle keeps: on the first evening the cart is still rolling.
  const wreck=[],calmWind=wind.rbWind.value.w;
  world?.traverse(o=>{if(/cart_wreck|drag marks/.test(o.name))wreck.push([o,o.layers.mask]);});
  let gone=false;
  function clearWreck(away){
    if(gone===away)return;
    gone=away;
    const baked=new Set();
    for(const [part,mask] of wreck){
      part.layers.mask=away?0:mask;
      for(let up=part;up;up=up.parent)if(up.userData.shadowRevision!==undefined){baked.add(up);break;}
    }
    for(const group of baked)invalidateStaticShadows(group);
  }
  const ledger={calm:true,honroMarkers:lamps.map(({id})=>({id,type:'rest',collected:false}))};
  let carrier=null;
  if(first&&rebirth?.pass&&!reduced.matches)try{
    await actors.load('woodcutter');
    carrier=actors.createEntry({id:'rest-woodcutter'},'woodcutter');carrier.root.visible=false;
  }catch(error){console.warn('Opening woodcutter',error);}

  let tale=null,left=null,level=1,input=null,shown=null,near=0,line=null,home=0;
  const sheet=document.createElement('div'),word=document.createElement('p');
  sheet.className='ui2-evening-veil';word.className='ui2-evening-word';word.setAttribute('role','status');
  sheet.hidden=word.hidden=true;view.append(sheet,word);

  // The first talk is over and the second has not begun: a night lies between.
  const waiting=()=>!!tale&&!tale.settled&&tale.evening===1&&!!app.profile.seen[firstTalk];
  const passing=()=>!!tale?.passing||waiting();
  function listen(){
    input=new AbortController();
    const wave=event=>{
      if(app.modal.classList.contains('open'))return;
      if(event.type==='keydown'){
        if(event.key==='Tab'||event.ctrlKey||event.metaKey||event.altKey)return;
        event.preventDefault();event.stopImmediatePropagation();
        if(event.repeat||!['Space','Enter','Escape'].includes(event.code))return;
      }
      tale.hurry();
    };
    for(const type of ['pointerdown','keydown'])window.addEventListener(type,wave,{capture:true,signal:input.signal});
  }
  const source=from=>{
    if(from==='cart')return cartAt;
    if(from==='beyond')return point.set(-6,58,-150);
    if(from==='crest')return point.set(23.4,27,-41.2);
    const p=roadAt((tale.now.man?.s??0)+(from==='ahead'?9:2.5));
    return point.set(p.x,ground(p.x,p.y)+1.25,p.y);
  };

  return {
    // Read once, when this visit to the inn begins.
    begin(reveal){
      const {profile}=app,{seen}=profile,battle=profile.honroBattle;
      left=journey().canSuspend(profile)&&battle?.honroStage===1?battle:null;
      const second=seen[secondTalk]||profile.honroJourney?.story?.id===secondTalk;
      tale=createEvenings({evening:left||second?2:1,home:!left&&!!profile.cleared?.[1]&&!!seen[firstTalk],left:!!left,
        cold:reveal&&!!carrier&&!seen[firstTalk],quiet:reduced.matches||!rebirth?.pass});
    },
    get tale(){return tale;},
    get now(){return tale.now;},
    get waiting(){return passing();},
    get kindling(){return !!tale?.kindling;},
    get leaning(){return !!shown;},
    // No score plays under these hours, so a menu must not take the air away too.
    get unscored(){return !!tale&&tale.now.music<.5;},
    hurry(){tale.hurry();},
    call(){tale.call();},
    pull(){tale.pull();},
    // Time, lamps, hour and air. A menu over the scene stops all of it.
    step(dt,camera,{asleep=false,calm=false,gust=0}={}){
      if(waiting()&&!tale.passing&&!asleep&&!app.dialogue&&
        tale.pass(()=>{input?.abort();input=null;journey().nextStory(app);}))listen();
      const now=tale.step(dt,{asleep,calm});
      for(const row of ledger.honroMarkers)row.collected=now.lit.has(row.id);
      rebirth?.pass?.update(left??ledger,asleep?0:dt,camera,tale.kindling?app:null,asleep);
      if(rebirth)rebirth.late=Math.max(0,now.hour-1);
      wind.rbWind.value.w=calmWind*(1+1.5*Math.max(now.gust,gust));
      clearWreck(!tale.settled&&tale.evening===1);
      view.toggleAttribute('data-passing',passing());
      sheet.hidden=!now.veil;sheet.style.opacity=now.veil.toFixed(3);
      word.hidden=!now.caption;word.style.opacity=now.caption.toFixed(3);
      if(!word.hidden!==!!word.textContent)word.textContent=word.hidden?'':'이튿날 저녁';
      return now;
    },
    // The bell and the wind, from where they are to where 설오 (or the lens) is.
    sound(camera,ear=camera.position){
      bell.prepare(app);
      for(const cue of tale.now.cues){
        if(cue.sound==='gust'){
          const from=source(cue.from).sub(ear).setLength(9).add(ear);
          tavernSpatialCue(app,'gust',{x:from.x,y:from.z,z:from.y},{x:ear.x,y:ear.z,z:ear.y},camera,.62);
        }else bell.ring(app,cue.sound,source(cue.from),ear,camera,cue.gain);
      }
    },
    // The yard's fire is heard in the yard: `fireDistance` past the standing picture.
    air(camera){
      const {hush,gust}=tale.now;
      if(!fire)return {hush,gust};
      const far=Math.hypot(camera.position.x-fire.x,camera.position.z-fire.y);
      return {hush,gust,fireDistance:Math.max(0,far-Math.max(home,8))};
    },
    music(dt,gain=1){
      const goal=tale.now.music*gain,next=goal>level?Math.min(goal,level+dt*.8):Math.max(goal,level-dt*.8);
      if(next===level)return;
      level=next;app.audio?.music?.sceneVolume(level);
    },
    // He strikes, waits for the paper to fill with light, and goes on up.
    act(time){
      if(!carrier)return;
      const {root}=carrier,on=root.visible=tale.kindling;
      if(!on)return;
      const t=tale.age,k=kindling,go=smoothstep(t,k.leave,k.leave+.8);
      const s=Math.max(0,t-k.leave-.35),walked=k.pace*(s<.6?s*s/1.2:s-.3);
      const dx=away.x-stand[0],dy=away.y-stand[1],size=Math.hypot(dx,dy),x=stand[0]+dx/size*walked,y=stand[1]+dy/size*walked;
      const face=Math.atan2(wick[0]-stand[0],wick[1]-stand[1]),turn=Math.atan2(dx,dy)-face;
      root.position.set(x,ground(x,y),y);
      root.rotation.y=face+Math.atan2(Math.sin(turn),Math.cos(turn))*go;
      const {clips}=carrier.model,reach=smoothstep(t,.25,.95)*(1-smoothstep(t,k.lower,k.leave));
      const strike=Math.exp(-(((t-k.strike-.02)/.05)**2))+Math.exp(-(((t-k.strike-.29)/.05)**2));
      const walking=smoothstep(t,k.leave+.3,k.leave+.65);
      const pose={clip:'Idle',phase:(time/clips.get('Idle').duration)%1,active:true};
      if(walking)pose.blend={name:'Walk',phase:(walked/actors.manifest.woodcutter.strideM)%1,amount:walking};
      actors.setPose(carrier,pose,time,{gestures:[{name:'reach',weight:reach,additive:{
        head:[-.22*reach,0,0],torso:[-.16*reach,0,0],rightArm:[(-.72-.05*strike)*reach,0,0],rightElbow:[(-.30+.22*strike)*reach,0,0]}}]});
    },
    // Who turns to the pass now, for the poses of both.
    looks(dialogue,age){return dialogue&&staging[dialogue.id]?eveningLooks(dialogue.id,dialogue.index,age):listening(dialogue?Infinity:tale.sinceRing);},
    // Places the lens for the passage and the talk; `camera` holds the standing
    // picture when it is called, and keeps it when this returns false.
    lens(camera,{dialogue,dt,time,aspect,clear,still=false}){
      if(fire&&!tale.kindling)home=Math.hypot(camera.position.x-fire.x,camera.position.z-fire.y);
      const talk=dialogue&&!passing()?staging[dialogue.id]?.[dialogue.index]:null;
      const name=tale.kindling?'kindling':tale.now.view??talk;
      const key=talk?`${dialogue.id}:${dialogue.index}`:null;
      // The lamp and the valley are not a step away from the yard.
      if(shown?.name==='kindling'&&name!=='kindling'||shown?.name==='valley'&&!name){shown=null;near=0;}
      if(key!==line){
        line=key;
        // He comes to the next lamp just as she points him out.
        if(key===`${firstTalk}:2`)tale.reach();
      }
      if(name&&name!==shown?.name){
        // From the standing picture the lens walks in; within the talk it cuts.
        near=!shown&&talk&&!still&&clear(camera.position,point.fromArray(shots[name].eye))?0:1;
        shown={name,age:0,walks:near===0};
      }else if(!name&&shown){
        near=still||near===1&&!clear(point.fromArray(shots[shown.name].eye),camera.position)?0:Math.max(0,near-dt/1.05);
        if(!near)shown=null;
      }else if(name)near=Math.min(1,near+dt/1.65);
      if(!shown)return false;
      shown.age+=dt;
      const shot=shots[shown.name],tall=Math.tan(shot.fov*Math.PI/360);
      const half=Math.max(tall,Math.min(shot.most??.95,shot.wide/aspect));
      eye.fromArray(shot.eye);aim.fromArray(shot.at);
      if(!still){
        eye.lerp(aim,.035*(1-Math.exp(-shown.age*.16)));
        innDrift(time,shown.name==='valley'||shown.name==='pass'?.35:.55,eye,aim,eye);
      }
      const slim=smoothstep(1.25-aspect,0,.6),on=shot.slim?shot.on.map((v,i)=>lerp(v,shot.slim[i],slim)):shot.on;
      const k=smootherstep(near,0,1),{fov}=camera;
      point.copy(camera.position);turned.copy(camera.quaternion);
      frameShot(camera,eye,aim,on,half,aspect);
      if(k<1){
        camera.position.lerpVectors(point,camera.position,k);
        camera.quaternion.slerpQuaternions(turned,camera.quaternion.clone(),k);
        camera.fov=lerp(fov,camera.fov,k);
      }
      camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld();
      return true;
    },
    depart(){shown=null;near=0;line=null;},
    // The scene is no longer ours to colour: give back what was turned down.
    leave(){
      if(level!==1)app.audio?.music?.sceneVolume(1);
      level=1;bell.still();
      if(rebirth)rebirth.late=0;
      wind.rbWind.value.w=calmWind;
    },
    dispose(){this.leave();input?.abort();clearWreck(false);bell.dispose();sheet.remove();word.remove();},
  };
}
