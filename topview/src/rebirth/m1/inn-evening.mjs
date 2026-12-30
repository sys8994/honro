// The evening at the inn as the rest scene plays it: the dead lamps and the
// bell up the road, the hour, and where the lens stands while the two of them
// talk. When things happen is in evening.mjs.
import {THREE} from '../../../characters/world-api.mjs';
import {tavernSpatialCue} from '../../ui2-rest-audio.mjs';
import {wind} from '../foliage.mjs';
import {atWork,createEvening,inn,talk} from './evening.mjs';
import {frameShot} from './camera-path.mjs';
import {createPackBell} from './pack-bell.mjs';
import {innDrift} from './inn-life.mjs';
import {PASS} from './pass.mjs';

const {lerp,smoothstep,smootherstep}=THREE.MathUtils,V=THREE.Vector3;
// World points are x east, y up, z south. `on` is where the subject sits on
// the screen, above the words; `wide` the half width a narrow screen must keep.
const shots={
  pair:{eye:[-22.15,-1.2,64.35],at:[-21.25,-2.1,60.1],on:[-.016,.36],fov:42,wide:.43},
  over:{eye:[-23.9,-1.5,61.3],at:[-19.81,-2.03,59.4],on:[.38,.22],slim:[.36,.24],fov:40,wide:.36},
  host:{eye:[-20.75,-1.6,59.5],at:[-22.72,-1.72,60.4],on:[.32,.33],slim:[.05,.33],fov:40,wide:.26},
  guest:{eye:[-20.6,-1.85,61.6],at:[-19.81,-2.03,59.4],on:[.34,.27],slim:[.06,.34],fov:37,wide:.17},
  // Past her arm to the road up, where no lamp burns.
  pass:{eye:[-25.1,-1.15,61.75],at:[-22.4,-1.72,60.2],on:[-.12,.16],fov:44,wide:.52,most:.8},
};

export async function createInnEvening({app,view,mapView,layout,ground}){
  const {rebirth}=mapView,journey=()=>globalThis.HonroRestJourney;
  const bell=createPackBell(),point=new V(),eye=new V(),aim=new V(),turned=new THREE.Quaternion(),stood=new THREE.Quaternion();
  const cartAt=new V(PASS.cart.xy[0],ground(...PASS.cart.xy)+.9,PASS.cart.xy[1]),beyond=new V(-6,58,-150),fire=layout.campfire;
  const calmWind=wind.rbWind.value.w;
  const ledger={calm:true,honroMarkers:PASS.lamps.map(({id})=>({id,type:'rest',collected:false}))};
  let tale=null,left=null,level=1,shown=null,near=0,home=0;
  const lines=dialogue=>dialogue?.id===inn?talk[dialogue.index]:undefined;

  return {
    // Read once, when this visit to the inn begins.
    begin(){
      const {profile}=app,battle=profile.honroBattle;
      left=journey().canSuspend(profile)&&battle?.honroStage===1?battle:null;
      tale=createEvening({home:!left&&!!profile.cleared?.[1],left:!!left});
      for(const row of ledger.honroMarkers)row.collected=tale.now.lit.has(row.id);
    },
    get tale(){return tale;},
    get leaning(){return !!shown;},
    // Time, lamps, hour and air. A menu over the scene stops all of it.
    step(dt,camera,{asleep=false,calm=false,gust=0}={}){
      const now=tale.step(dt,{asleep,calm});
      rebirth?.pass?.update(left??ledger,asleep?0:dt,camera,null,asleep);
      wind.rbWind.value.w=calmWind*(1+1.5*gust);
      return now;
    },
    // The bell, from where it hangs to where 설오 (or the lens) is.
    sound(camera,ear=camera.position){
      bell.prepare(app);
      for(const {sound,from} of tale.now.cues)bell.ring(app,sound,from==='cart'?cartAt:beyond,ear,camera);
      tale.heard();
    },
    // The yard's fire is heard in the yard: `fireDistance` past the standing picture.
    air(camera){
      const {hush}=tale.now;
      if(!fire)return {hush};
      const far=Math.hypot(camera.position.x-fire.x,camera.position.z-fire.y);
      return {hush,fireDistance:Math.max(0,far-Math.max(home,8))};
    },
    // The inn's own theme plays until the road has it out; `gain` is what is left.
    music(gain){
      if(gain===level)return;
      level=gain;app.audio?.music?.sceneVolume(level);
    },
    // What 주모 is about, `age` seconds into this line (or on her own).
    host(dialogue,age,time){return lines(dialogue)?.host(age)??atWork(time,dialogue||!tale?Infinity:tale.sinceRing);},
    // Places the lens for the talk; `camera` holds the standing picture when it
    // is called, and keeps it when this returns false.
    lens(camera,{dialogue,dt,time,aspect,clear,still=false}){
      if(fire)home=Math.hypot(camera.position.x-fire.x,camera.position.z-fire.y);
      const name=lines(dialogue)?.shot;
      if(name&&name!==shown?.name){
        // From the standing picture the lens walks in; within the talk it cuts.
        near=!shown&&!still&&clear(camera.position,point.fromArray(shots[name].eye))?0:1;
        shown={name,age:0};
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
        innDrift(time,shown.name==='pass'?.35:.55,eye,aim,eye);
      }
      const slim=smoothstep(1.25-aspect,0,.6),on=shot.slim?shot.on.map((v,i)=>lerp(v,shot.slim[i],slim)):shot.on;
      const k=smootherstep(near,0,1),{fov}=camera;
      point.copy(camera.position);turned.copy(camera.quaternion);
      frameShot(camera,eye,aim,on,half,aspect);
      if(k<1){
        camera.position.lerpVectors(point,camera.position,k);
        camera.quaternion.slerpQuaternions(turned,stood.copy(camera.quaternion),k);
        camera.fov=lerp(fov,camera.fov,k);
      }
      camera.zoom=1;camera.updateProjectionMatrix();camera.updateMatrixWorld();
      return true;
    },
    depart(){shown=null;near=0;},
    // The scene is no longer ours to colour: give back what was turned down.
    leave(){this.music(1);bell.still();wind.rbWind.value.w=calmWind;},
    dispose(){this.leave();bell.dispose();},
  };
}
