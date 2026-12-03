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
export function previewView(canvas,{packet,spatial,terrain,projection,actorLibrary,projectileModels,polished,growth},fixture,cover){
  const renderer=new THREE.WebGLRenderer({antialias:true});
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
  const facing=new THREE.Vector3();
  const focus=new THREE.Vector3(),sample=new THREE.Vector3(),point=new THREE.Vector3(),fitCenter=new THREE.Vector3();
  let fittedView;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const ctx=canvas.getContext('2d');
  return {
    skillPreview:true,reducedMotion:reduced,
    effectsPlaying(){return projectiles.effects.some(effect=>effect.action!==undefined)||!!projectiles.reactions?.shots.length;},
    reset(e){projectiles.clearEffects();projectiles.battle=e.b;projectiles.bindFlight(e);},
    event(e,ev){if(ev.type==='fx')projectiles.record(ev,e);actors.recordMotion(this,ev);},
    draw(e,dt,age,pred,focusPoint,sweep,charging,yaw=-.28,tilt=.64,power=0,framing){
      const w=Math.min(960,Math.max(280,Math.round(canvas.clientWidth*(devicePixelRatio>1?1.3:1))));
      const h=Math.min(540,Math.max(150,Math.round(canvas.clientHeight*(devicePixelRatio>1?1.3:1))));
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;renderer.setSize(w,h,false);}
      else if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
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
      ctx.drawImage(renderer.domElement,0,0,w,h);
      for(const {renderFoot,body,u} of visible.values()){
        if(u.side===0)continue;
        sample.copy(renderFoot);sample.y+=body.size/40+.12;
        point.copy(sample).project(camera);
        const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
        ctx.fillStyle='#241f20';ctx.fillRect(x-12,y,24,3);
        ctx.fillStyle='#c98670';ctx.fillRect(x-12,y,24*Math.max(0,u.hp/u.maxHp),3);
      }
      return {...projectiles.stats,actors:visible.size,sceneTriangles:renderer.info.render.triangles};
    },
    dispose(){
      actors.dispose();projectiles.dispose();
      surface.traverse(mesh=>{if(mesh.isMesh){mesh.geometry.dispose();mesh.material.dispose();}});
      renderer.dispose();renderer.forceContextLoss();
    }
  };
}
