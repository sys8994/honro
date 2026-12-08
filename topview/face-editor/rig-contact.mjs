import {THREE} from '../characters/world-api.mjs';
import {MotionPose} from '../src/motion-pose.mjs';
import {hwigyeomWeaponOwner} from '../src/hwigyeom-motion.mjs';

const groups = {
  seolo: [['Bow','SeoloBowGrip','SeoloGripContact'],
          ['Nock','SeoloStringNock','SeoloGripContact'],['Arrow','SeoloArrowNock','SeoloGripContact']],
  hwigyeom: [['Sheath','SheathHold','SheathPalm'],['Sword','SwordGrip','SwordStow']],
  damheo: [['Held','StaffGrip','hand_r'],['Gourd','GourdMouth','pelvis']],
  sodan: [['Held','BellGrip','hand_r']]
};

export function rigContacts(model,basis,objects){
  const sample=new MotionPose(model.scene,true);
  const indices=new Map(basis.nodes.map((n,i)=>[n.name,i]));
  const plans=groups[basis.characterId];
  const root='Root';
  const rest=new WeakMap();
  const vector=()=>new THREE.Vector3();
  const current=new Map();
  const inverse=new THREE.Matrix3();
  const activeBones=new Set([root,...plans.map(([owner])=>owner)]);
  const names=new Set(['foot_l','foot_r','ball_l','ball_r','toe_l','toe_r','SwordPalm','SeoloDrawContact',
    ...plans.flatMap(([,grip,hand])=>[grip,hand])]);
  const get=name=>objects[indices.get(name)];
  const read=name=>get(name).getWorldPosition(vector());
  const present=[...names].filter(name=>get(name));
  const feet=present.filter(name=>/^(foot|toe|ball)_/.test(name));
  const adjust=(name,world,result)=>{
    const index=indices.get(name),object=objects[index];
    if(!object)return;
    object.parent.updateWorldMatrix(true,false);
    inverse.setFromMatrix4(object.parent.matrixWorld).invert();
    const value=world.applyMatrix3(inverse);
    result.set(index,value);
    object.position.add(value);
    object.updateWorldMatrix(false,true);
  };

  function build(clip,offsets){
    const times=new Set([0,clip.duration]);
    for(let i=1;i<clip.duration*24;i++)times.add(i/24);
    for(const track of clip.tracks)if(track.name.endsWith('.position')&&activeBones.has(track.name.slice(0,-9)))
      for(const time of track.times)times.add(time);
    const sorted=Float32Array.from([...times].sort((a,b)=>a-b));
    const rows=new Map([...activeBones].filter(name=>get(name)).map(name=>[indices.get(name),new Float32Array(sorted.length*3)]));
    for(const [frame,time] of sorted.entries()){
      sample.seek(clip,time);
      model.scene.updateMatrixWorld(true);
      for(const name of present)current.set(name,read(name));
      for(const [i,object] of objects.entries())if(object)object.position.add(offsets.local[i]);
      model.scene.updateMatrixWorld(true);
      const frameOffsets=new Map();
      const freeFall=/^(AirLoop|Fall|Jump|Death)/.test(clip.name);
      if(!freeFall&&feet.length){
        const baseline=Math.min(...feet.map(name=>current.get(name).y));
        const shaped=Math.min(...feet.map(name=>read(name).y));
        adjust(root,vector().set(0,baseline-shaped,0),frameOffsets);
      }
      const phase=time/clip.duration;
      for(const plan of plans){
        let [owner,grip,hand]=plan;
        if(basis.characterId==='seolo'&&owner!=='Bow'&&
            (clip.name==='Hold'||clip.name==='Draw'&&phase>.62||clip.name==='Release'&&phase<.15))hand='SeoloDrawContact';
        if(basis.characterId==='hwigyeom'){
          if(owner==='Sword'&&hwigyeomWeaponOwner(clip.name,phase)==='hand_r')hand='SwordPalm';
          if(owner==='Sheath'&&current.get(grip).distanceTo(current.get(hand))>.07)continue;
        }
        if(!current.has(grip)||!current.has(hand))continue;
        const wanted=current.get(grip).clone().sub(current.get(hand)).add(read(hand));
        adjust(owner,wanted.sub(read(grip)),frameOffsets);
      }
      for(const [i,delta] of frameOffsets)delta.toArray(rows.get(i),frame*3);
    }
    return {times:sorted,rows};
  }

  function curves(clip,result){
    let cache=rest.get(result);
    if(!cache){cache=new Map();rest.set(result,cache);}
    if(!cache.has(clip))cache.set(clip,build(clip,result.retarget));
    return cache.get(clip);
  }

  function apply(clip,time,result){
    const {times,rows}=curves(clip,result);
    let next=times.findIndex(t=>t>=time);
    if(next<0)next=times.length-1;
    const previous=Math.max(0,next-1);
    const t=next===previous?0:THREE.MathUtils.clamp((time-times[previous])/(times[next]-times[previous]),0,1);
    const shift=vector();
    for(const [i,row] of rows){
      const a=3*previous,b=3*next;
      shift.set(THREE.MathUtils.lerp(row[a],row[b],t),THREE.MathUtils.lerp(row[a+1],row[b+1],t),
        THREE.MathUtils.lerp(row[a+2],row[b+2],t));
      objects[i].position.add(shift);
    }
  }
  return {curves,apply};
}
