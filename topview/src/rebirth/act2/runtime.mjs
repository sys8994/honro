import {THREE,GLTFLoader,MeshoptDecoder} from '../../../characters/world-api.mjs';
import {applyShadowPolicy,invalidateStaticShadows} from '../../world3d-shadow.mjs';
import {loadPropVariant} from '../../world3d-object-art.mjs';
import {seeded} from '../ground.mjs';
import {dressMaterial} from '../props.mjs';
import {createPlaces} from './places.mjs';

// What a chapter of act 2 may own beyond its map: its light, and the few large
// things that move. It reads the battle and never changes it.
const V=THREE.Vector3,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const loader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const folder=new URL('../../../assets/rebirth/act2/',import.meta.url),propFolder=new URL('../../../assets/world3d/props/',import.meta.url);

/** Files a chapter names in `assets:{gate:'places/x.glb'}` arrive before its scene is built. */
// A moving thing is one tier of its model in the same materials the still ones wear.
const placeParts=async(places,id)=>{const root=await places.object(id),parts=[];root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh){o.userData.dressed=true;parts.push(o);}});return parts;};
export async function loadChapter(chapter,packet){
  const rows=Object.entries(chapter.assets??{}),moving=(packet?.placements??[]).filter(p=>chapter.traits?.moving?.includes(p.id));
  const places=moving.some(p=>p.visual.act1Model.library==='act2')?createPlaces():null;
  const [found,parts]=await Promise.all([Promise.all(rows.map(([,file])=>loader().loadAsync(new URL(file,folder).href))),
    Promise.all(moving.map(p=>p.visual.act1Model.library==='act2'?placeParts(places,p.visual.act1Model.model):loadPropVariant(p.visual.act1Model.model,propFolder)))]);
  return new Map([...rows.map(([key],i)=>[key,found[i].scene]),...moving.map((p,i)=>[`moving:${p.id}`,parts[i]]),...(places?[['places',places]]:[])]);
}

export function createChapter(chapter,{packet,look,ground,props,stone,assets=new Map(),textures}){
  const {traits={}}=chapter,owned=new Set(),lights=[],follows=new Map();
  // `group` moves and casts live shadows. `still` belongs to the ground: its shadow is baked once.
  const group=new THREE.Group(),still=new THREE.Group();group.name='act2 scene';still.name='act2 still scene';
  const manifest=packet.campaign?.manifest,placed=new Map((packet.placements??[]).map(p=>[p.id,p]));
  let rock,slab,spatial=null,time=0,session,mood=0,ready=false,battle=null,landscape=null,disposed=false;
  if(assets.has('places'))owned.add(assets.get('places'));
  const own=o=>{if(disposed)o.dispose?.();else owned.add(o);return o;};
  const dressed=(root,role)=>{
    root.traverse(o=>{
      if(!o.isMesh)return;
      own(o.geometry);
      for(const m of [o.material].flat()){dressMaterial(m);own(m);for(const v of Object.values(m))if(v?.isTexture)own(v);}
      applyShadowPolicy(o,role);
    });
    return root;
  };
  for(const id of traits.moving??[])props.hidden.add(id);
  const overlays=new Map();
  const ctx={
    packet,look,ground,props,stone,group,still,traits,
    /** World metres (map x, y, height) as a scene point. */
    at:(x,y,z=0)=>new V(x,z,y),
    rng:(i,j=0,salt=0)=>seeded(i,j,salt+1201),
    own,
    get spatial(){return spatial;},get time(){return time;},get mood(){return mood;},get battle(){return battle;},
    placement:id=>placed.get(id)??null,
    /** Height of the floor under a point; `ceiling` keeps to the floor below it. */
    land:(x,y,ceiling=Infinity,surfaceId)=>spatial?.collision.support(x,y,ceiling,f=>f.landable&&(!surfaceId||f.surfaceId===surfaceId))?.z??stone?.field.height(x,y)??ground.height(x,y),
    /** A named anchor of campaign.json (or a placement) standing on its floor. */
    anchor(id){
      let row=manifest?.anchors?.[id]??manifest?.actorSites?.[id]?.site??id;
      for(let i=0;typeof row==='string'&&i<6;i++){const next=manifest?.anchors?.[row];if(!next)break;row=next;}
      if(typeof row==='string'){const p=placed.get(row);return p?{x:p.x,y:p.y,z:p.z}:null;}
      const [x,y,z]=Array.isArray(row)?row:row.xy??row.at,range=row.heightRange;
      return {...(Array.isArray(row)?null:row),x,y,z:Number.isFinite(z)?z:ctx.land(x,y,range?range[1]+.5:Infinity,row.surfaceId)};
    },
    /** World stone, wood and iron for things built in code. */
    materials:{
      /** Stands still in the world. For a slab that moves use `slab`. */
      get rock(){return rock??=own(stone?.material()??ground.material('rock'));},
      get slab(){return slab??=own(stone?.material({moving:true})??ground.material('rock'));},
      library:name=>{for(const levels of props.models.values())for(const parts of levels)for(const p of parts??[])if(p.material.name===name)return dressMaterial(p.material);return null;},
    },
    mesh(geometry,material,{role='surface',parent=group}={}){
      const o=new THREE.Mesh(own(geometry),material);applyShadowPolicy(o,role);parent.add(o);return o;
    },
    /** `material` for a colour laid over the triangles of `source`: where the camera opens the stone, it opens the colour too. */
    over(material,source){
      if(!source.userData.cutAs)return material;
      const kept=overlays.get(material)??new Map();overlays.set(material,kept);let own_=kept.get(source);
      if(!own_){own_=own(material.clone());own_.userData={};own_.onBeforeCompile=material.onBeforeCompile;own_.customProgramCacheKey=material.customProgramCacheKey;source.userData.cutAs(own_);kept.set(source,own_);}
      return own_;
    },
    /** A named asset of this chapter, ready to place. */
    prop(key,role){const root=assets.get(key);return root?dressed(root.clone(true),role):null;},
    /** A placed thing this chapter moves by itself. Name it in `traits.moving`: the
        map keeps its place and its collision, this group is what one sees. */
    moving(id){
      const p=placed.get(id),parts=assets.get(`moving:${id}`);if(!p||!parts)return null;
      const root=new THREE.Group();root.name=id;root.position.set(p.x,p.z,p.y);root.rotation.y=p.rotation??0;root.scale.setScalar(p.scale??1);
      for(const part of parts){
        const m=new THREE.Mesh(part.geometry,part.userData.dressed?part.material:own(part.material.clone()));if(!part.userData.dressed)dressMaterial(m.material);applyShadowPolicy(m,'surface');
        part.matrixWorld.decompose(m.position,m.quaternion,m.scale);root.add(m);
      }
      group.add(root);return root;
    },
    /** Any other file under assets/rebirth/act2/. Resolves to a dressed group, or null once the map is gone. */
    async loadProp(file,role){const {scene}=await loader().loadAsync(new URL(file,folder).href);dressed(scene,role);return disposed?null:scene;},
    /** The journey's memory of one thing. */
get landscape(){return landscape;},lights,
    flag:(name,b=battle)=>b?.honroJourney?.flags?.[name]??false,
    /** 0..1 that travels toward `on` over `seconds`. A loaded save finds it already there. */
    follow(key,on,seconds=2){
      const goal=clamp(Number(on)||0);let row=follows.get(key);
      if(!row||row.session!==session)follows.set(key,row={session,value:goal});
      const step=ctx.dt/Math.max(.01,seconds);
      row.value=row.value<goal?Math.min(goal,row.value+step):Math.max(goal,row.value-step);
      return row.value;
    },
    dt:0,
    /** A lamp without a shadow. Change `intensity`, `at` or `color` at any time. */
    light({at,color=0xffae62,intensity=8,reach=9,flicker=.6,halo=1}){
      const row={at:at.isVector3?at.clone():ctx.at(...at),color:new THREE.Color(color),intensity,reach,flicker,halo,phase:lights.length*2.4};
      lights.push(row);return row;
    },
    /** The place in view: where an authored shot or an aiming eye stands, or the
        ground a tactical view is set on. Light follows this, whoever walks there. */
    eye(b=battle,app){
      const scene=app?.scene,shot=scene?.cutscene?.mediumPose?.position,lens=ctx.camera;
      if(shot)return {x:shot.x,y:shot.z,z:shot.y};
      if(scene&&lens){
        const arm=scene.artilleryPose||scene.artilleryTransition?0:scene.lens?.distance??16;
        probe.copy(lens.position).addScaledVector(lens.getWorldDirection(direction),arm);
        return {x:probe.x,y:probe.z,z:probe.y};
      }
      return b?.units?.find(u=>u.id==='p-archer')?.hpx?.position??null;
    },
    /** 0 at (or before) `a`, 1 at (or past) `b`, along the straight line between two anchors or points. */
    between(p,a,b){
      const at=v=>typeof v==='string'?ctx.anchor(v):Array.isArray(v)?{x:v[0],y:v[1]}:v,m=at(a),n=at(b);
      if(!p||!m||!n)return 0;
      const dx=n.x-m.x,dy=n.y-m.y;return clamp(((p.x-m.x)*dx+(p.y-m.y)*dy)/Math.max(1e-6,dx*dx+dy*dy));
    },
    /** 1 within `radius` of (x, y), 0 past `soft` metres more. */
    near(p,[x,y,radius,soft=4]){const d=p?Math.hypot(p.x-x,p.y-y):Infinity;return clamp(1-(d-radius)/soft);},
  };
  const halos=[];
  let last=null,seen=null,owed=0,viewed=null;
  const probe=new V(),direction=new V();
  const pass={
    ctx,group,still,lights,
    lampScale:traits.lamp??null,
    level:()=>1,
    get mood(){return mood;},
    dress(parent,space){
      spatial=space;landscape=parent;
      chapter.dress?.(ctx);
      if(still.children.length){parent.add(still);still.updateMatrixWorld(true);}
      ready=true;
    },
    mount(world){world.add(group);chapter.mount?.(ctx,world);},
    update(b,dt,camera,app){
      // The battle's clock stands still while people talk. The place does not.
      if(app?.dialogue||app?.scene?.cutscene)dt=Math.min(.1,owed);owed=0;
      if(!ready||!b)return;
      battle=b;ctx.dt=dt;ctx.app=app;ctx.camera=camera;time+=dt;
      const now=b.session??b.honroSession??b,fresh=now!==last;
      if(fresh){last=now;session=(session??0)+1;chapter.begin?.(ctx);}
      const target=clamp(Number(chapter.blend?.(b,app,ctx))||0);
      // A cut to another place arrives in that place's light.
      const cut=camera&&seen&&camera.position.distanceToSquared(seen)>196;if(camera)(seen??=new V()).copy(camera.position);
      if(fresh||cut||!dt&&!app)mood=target;
      else if(target!==mood)mood=Math.abs(target-mood)<.004?target:mood+(target-mood)*(1-Math.exp(-dt*1.9));
      chapter.update?.(ctx,b,dt);
    },
    /** What glows in the air this frame: the chapter's own lights. */
    air(){
      halos.length=0;
      for(const l of lights)if(l.halo>0&&l.intensity>0)halos.push({at:l.at,light:{color:l.color,intensity:l.intensity*l.halo}});
      const more=chapter.air?.(ctx);
      if(more)halos.push(...more);
      return halos;
    },
    // Halls lie many metres under and over one another. The shadow map belongs
    // to the floor in view, not to the middle of the mountain.
    focusHeight(camera){
      const field=stone?.field;
      camera.getWorldDirection(direction);
      let low=Infinity;
      for(let t=3;t<72;t+=1.5){
        probe.copy(camera.position).addScaledVector(direction,t);
        const floor=field?field.height(probe.x,probe.z):ground.height(probe.x,probe.z);
        if(floor>field?.low-20)low=Math.min(low,floor);
        if(probe.y<=floor+.3)return Math.round(floor/2)*2;
      }
      return Number.isFinite(low)?Math.round(Math.max(low,camera.position.y-34)/2)*2:null;
    },
    refreshShadows(){if(landscape)invalidateStaticShadows(landscape);},
    view(time){owed+=Math.max(0,time-(viewed??time));viewed=time;},
    hush(){chapter.hush?.(ctx);},
    dispose(){
      if(disposed)return;
      chapter.dispose?.(ctx);disposed=true;
      group.removeFromParent();still.removeFromParent();
      for(const o of owned)o.dispose?.();owned.clear();lights.length=0;
    },
  };
  ctx.pass=pass;
  return pass;
}
