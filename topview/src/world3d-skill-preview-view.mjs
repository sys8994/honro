import {THREE} from '../characters/world-api.mjs';
import {WorldProjectiles} from './world3d-projectiles.mjs';

function previewSurface(packet,textures){
  const surfaces=new Map();
  const grass=new Set(['grass','valley','cteGround']);
  const track=new Set(['path','pathEdge','dirt','ramp','bridgeSupport','cteDeck']);
  const styles={
    grass:{map:'cc0-forest-color',color:0xb0bca2,frequency:.37},
    track:{map:'cc0-track-color',color:0xc9bc9c,frequency:.57},
    water:{color:0x436c70,frequency:.54},
    stone:{map:'cc0-granite-color',color:0xa8a69c,frequency:.53},
  };
  for(const [kind,points] of Object.entries(packet.surfaces)){
    const upright=['cliff','bank','riser'].includes(kind);
    const style=styles[grass.has(kind)?'grass':track.has(kind)?'track':kind==='water'?'water':'stone'];
    if(!surfaces.has(style))surfaces.set(style,{positions:[],uv:[]});
    const {positions,uv}=surfaces.get(style);
    for(let i=0;i<points.length;i+=9){
      const x=[points[i],points[i+3],points[i+6]],y=[points[i+2],points[i+5],points[i+8]];
      if(Math.max(...x)<0||Math.min(...x)>31||Math.max(...y)<5||Math.min(...y)>37)continue;
      for(let p=i;p<i+9;p+=3){
        const x=points[p],y=points[p+1],z=points[p+2];
        positions.push(x,y,z);
        uv.push((upright?x+z*.28:x)*style.frequency,(upright?z*.53+y:z)*style.frequency);
      }
    }
  }
  const group=new THREE.Group();
  for(const [style,{positions,uv}] of surfaces){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:style.color,map:textures.get(style.map)??null,
      side:THREE.DoubleSide,roughness:.96,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})));
  }
  return group;
}

/** Reuse the battle's model library, event painter and geometry in one small canvas. */
// Protected published clients load this module lazily after their older preview
// controller. Retain its fixture input for the 7-day/newest-two release window.
// The current controller always uses the native world and passes no fixture.
export function previewView(canvas,{packet,spatial,terrain,projection,actorLibrary,projectileModels,polished,growth},fixture,cover){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(1);
  const world=new THREE.Scene(),group=new THREE.Group();
  world.background=new THREE.Color(0x1c2729);
  const surface=fixture?new THREE.Mesh(new THREE.PlaneGeometry(fixture.width,14).rotateX(-Math.PI/2),
    new THREE.MeshStandardMaterial({color:0x34423b,roughness:.96})):previewSurface(packet,terrain.textures);
  if(fixture)surface.position.x=fixture.width*.5;
  if(cover)world.add(cover);
  world.add(group,surface,new THREE.HemisphereLight(0xffeadb,0x708980,2.1));
  const light=new THREE.DirectionalLight(0xffe4c9,2.25);
  light.position.set(3,11,18);
  world.add(light);
  const actors=actorLibrary.create(group,terrain,projection);
  const projectiles=new WorldProjectiles(world,fixture?.space??spatial,fixture?.space.scale??terrain.scale,
    projectileModels,true,true,true,polished,growth,!fixture);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,100);
  const drawSize=new THREE.Vector2();
  const health=new THREE.Scene(),healthCamera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2);
  healthCamera.position.z=1;
  const healthGeometry=new THREE.PlaneGeometry(1,1);
  const healthBackground=new THREE.MeshBasicMaterial({color:0x241f20,depthTest:false,depthWrite:false,toneMapped:false});
  const healthFill=new THREE.MeshBasicMaterial({color:0xc98670,depthTest:false,depthWrite:false,toneMapped:false});
  const bars=[];
  const facing=new THREE.Vector3();
  const focus=new THREE.Vector3(),sample=new THREE.Vector3(),point=new THREE.Vector3(),fitCenter=new THREE.Vector3();
  let fittedView;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  return {
    skillPreview:true,reducedMotion:reduced,
    effectsPlaying(){return projectiles.effects.some(effect=>effect.action!==undefined)||!!projectiles.reactions?.shots.length;},
    reset(e){actors.motions.delete(this);this.motionTime=0;projectiles.clearEffects();projectiles.battle=e.b;projectiles.bindFlight(e);},
    event(e,ev,time){this.lastEngine=e;if(ev.type==='fx')projectiles.record(ev,e);actors.recordMotion(this,ev,time);},
    draw(e,dt,age,pred,focusPoint,sweep,charging,yaw=-.28,tilt=.64,power=0,framing){
      const w=Math.min(960,Math.max(280,Math.round(canvas.clientWidth*(devicePixelRatio>1?1.3:1))));
      const h=Math.min(540,Math.max(150,Math.round(canvas.clientHeight*(devicePixelRatio>1?1.3:1))));
      if(renderer.getSize(drawSize).x!==w||drawSize.y!==h)renderer.setSize(w,h,false);
      focus.set(focusPoint.x,focusPoint.z,focusPoint.y);
      facing.set(Math.sin(yaw),tilt,Math.cos(yaw)).normalize();
      let half=Math.max(2.32,sweep*h/w*.5);
      if(framing){
        if(fittedView?.framing!==framing||fittedView.w!==w||fittedView.h!==h){
          camera.position.copy(focus).addScaledVector(facing,31);
          camera.lookAt(focus);camera.updateMatrixWorld(true);
          let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
          for(const {x,y,z} of framing){
            sample.set(x,z,y).applyMatrix4(camera.matrixWorldInverse);
            left=Math.min(left,sample.x);right=Math.max(right,sample.x);
            bottom=Math.min(bottom,sample.y);top=Math.max(top,sample.y);
          }
          fitCenter.set((left+right)*.5,(bottom+top)*.5,-31).applyMatrix4(camera.matrixWorld);
          fittedView={framing,w,h,center:fitCenter.clone(),
            half:Math.max(half,(top-bottom)*.5+.40,((right-left)*.5+.52)*h/w)};
        }
        focus.copy(fittedView.center);half=fittedView.half;
      }
      camera.position.copy(focus).addScaledVector(facing,31);
      camera.lookAt(focus);camera.updateMatrixWorld(true);
      camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=half*w/h;
      camera.updateProjectionMatrix();
      const visible=actors.update(e,dt,charging,age,this,camera,pred?.affected,{skill:e.active?.loadout[0],power});
      projectiles.update(e,pred,'#dfd3b4',dt,age,e.active?.loadout[0],reduced.matches,camera,actors.entries);
      renderer.render(world,camera);
      const sceneTriangles=renderer.info.render.triangles;
      let count=0;
      const barWidth=48/w,barHeight=6/h;
      for(const {renderFoot,body,u} of visible.values()){
        if(u.side===0)continue;
        sample.copy(renderFoot);sample.y+=body.size/40+.12;
        point.copy(sample).project(camera);
        if(!bars[count]){
          const background=new THREE.Mesh(healthGeometry,healthBackground),fill=new THREE.Mesh(healthGeometry,healthFill);
          fill.renderOrder=1;
          health.add(background,fill);bars[count]={background,fill};
        }
        const {background,fill}=bars[count++];
        const fraction=THREE.MathUtils.clamp(u.hp/u.maxHp,0,1);
        background.visible=fill.visible=true;
        background.position.set(point.x,point.y-barHeight/2,0);
        background.scale.set(barWidth,barHeight,1);
        fill.position.set(point.x-(1-fraction)*barWidth/2,point.y-barHeight/2,0);
        fill.scale.set(barWidth*fraction,barHeight,1);
      }
      for(let i=count;i<bars.length;i++)bars[i].background.visible=bars[i].fill.visible=false;
      if(count){
        renderer.autoClear=false;renderer.render(health,healthCamera);renderer.autoClear=true;
      }
      return {...projectiles.stats,actors:visible.size,sceneTriangles};
    },
    dispose(){
      actors.dispose();projectiles.dispose();
      surface.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.dispose();mesh.material.dispose();}});
      healthGeometry.dispose();healthBackground.dispose();healthFill.dispose();
      renderer.dispose();
      // A retained skills panel can attach a new renderer to this same canvas.
      if(!canvas.isConnected)renderer.forceContextLoss();
    }
  };
}
