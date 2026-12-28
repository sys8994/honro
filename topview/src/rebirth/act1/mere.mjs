import {THREE} from '../../../characters/world-api.mjs';

// 거울못: water that nothing has stirred for a long time. What stands round it is
// drawn once more from under the surface, at a part of the size, and the water
// (water.mjs, `glass`) shows that picture. The only thing that ever moves in it
// is the ring round somebody's shins.
const {Matrix4,Plane,Quaternion,Vector3,Vector4}=THREE,RINGS=10;
const phone=()=>typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;

// `level` the water's height; `at`,`half` the ellipse it fills, map metres.
// `hide(object,steep)` tells which children of the world and of its scenery stay out of
// the picture; `steep` when the lens looks down into the water, and sees no banks in it.
export function createMere({level,at,half,asleep=false}){
  const target=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,generateMipmaps:false,depthBuffer:true});
  target.texture.name='REBIRTH mere';
  const lens=new THREE.PerspectiveCamera(),held=new Matrix4(),eye=new Vector3(),look=new Vector3(),plane=new Plane(),clip=new Vector4(),q=new Vector4(),size=new THREE.Vector2(),turn=new Quaternion();
  const sphere=new THREE.Sphere(new Vector3(at[0],level,at[1]),Math.max(...half)*1.06),frustum=new THREE.Frustum(),product=new Matrix4();
  const glass={rbGlass:{value:target.texture},rbGlassAt:{value:new Matrix4()},rbRings:{value:Array.from({length:RINGS},()=>new Vector4(0,0,0,0))}};
  const rings=[],shut=[];let drawn=0,last=-1,stale=true,cost=0;
  return {
    glass,level,
    get cost(){return cost;},
    wet:(x,y)=>((x-at[0])/half[0])**2+((y-at[1])/half[1])**2<1.02,
    // A step in the water, or something falling into it: [east, south], metres of the first ring, strength.
    stir(x,y,strength=1){if(rings.length>=RINGS)rings.shift();rings.push({x,y,age:0,strength});stale=true;},
    update(dt){
      if(!rings.length)return;
      for(const r of rings)r.age+=dt;
      while(rings.length&&rings[0].age>4.2)rings.shift();
      glass.rbRings.value.forEach((v,i)=>{const r=rings[i];if(r)v.set(r.x,r.y,r.age,r.strength*Math.exp(-r.age*.85)*Math.min(1,r.age*5));else v.w=0;});
    },
    // Draws the other side of the water for this lens. While neither the lens nor
    // anything in the picture moves (`busy`), the last one will do.
    draw(renderer,world,camera,{hide,before,after,busy=true,time=0}={}){
      if(asleep)return false;
      product.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(product);
      if(camera.position.y<level+.05||!frustum.intersectsSphere(sphere))return false;
      const moved=!held.equals(product);held.copy(product);
      if(!moved&&!stale&&!(busy&&time-last>.11)&&drawn>3)return false;
      stale=false;last=time;drawn++;
      renderer.getDrawingBufferSize(size);const k=Math.min(phone()?.42:.55,(phone()?560:1100)/size.x),w=Math.max(4,Math.round(size.x*k)),h=Math.max(4,Math.round(size.y*k));
      if(target.width!==w||target.height!==h)target.setSize(w,h);
      // The same lens on the other side of the surface.
      eye.setFromMatrixPosition(camera.matrixWorld);camera.getWorldDirection(look);
      lens.position.set(eye.x,2*level-eye.y,eye.z);
      lens.up.set(0,1,0).applyQuaternion(turn.setFromRotationMatrix(camera.matrixWorld));lens.up.y*=-1;
      lens.lookAt(eye.x+look.x,2*level-eye.y-look.y,eye.z+look.z);
      lens.near=camera.near;lens.far=camera.far;lens.fov=camera.fov;lens.aspect=camera.aspect;lens.layers.mask=camera.layers.mask;
      lens.updateMatrixWorld(true);lens.projectionMatrix.copy(camera.projectionMatrix);lens.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
      glass.rbGlassAt.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(lens.projectionMatrix).multiply(lens.matrixWorldInverse);
      // Nothing below the surface may come between.
      plane.set(new Vector3(0,1,0),-(level-.03)).applyMatrix4(lens.matrixWorldInverse);
      clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      const e=lens.projectionMatrix.elements;
      q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);clip.multiplyScalar(2/clip.dot(q));
      e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
      const steep=look.y<-.42;shut.length=0;const close=o=>{if(o.visible&&hide?.(o,steep)){o.visible=false;shut.push(o);}else if(o.visible&&o.isGroup)for(const c of o.children)close(c);};
      for(const o of world.children)close(o);
      before?.();
      const old=renderer.getRenderTarget(),{autoClear,shadowMap}=renderer,cast=shadowMap.render,began=performance.now();
      shadowMap.render=()=>{};renderer.autoClear=true;
      try{renderer.setRenderTarget(target);renderer.render(world,lens);}
      finally{shadowMap.render=cast;renderer.autoClear=autoClear;renderer.setRenderTarget(old);for(const o of shut)o.visible=true;after?.();cost=performance.now()-began;}
      return true;
    },
    dispose(){target.dispose();},
  };
}
