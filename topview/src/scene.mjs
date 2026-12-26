import {followField} from './field-camera.mjs';
import {center} from './terrain.mjs';
import {actorBody,bowPlane} from './body.mjs';
import {tacticalZoom} from './perspective.mjs';

export function groundScene(Base, _space, _images, projection, field) {
  const worldScale=projection.forward(1,1);
  return class FieldScene extends Base {
    constructor(canvas){
      super(canvas);
      this.zoomLevel=tacticalZoom(canvas.clientWidth,canvas.clientHeight).normal;
      this.groundShapes=[];
      this.reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
    }
    event(ev){
      if(ev.type==='topviewActorLaunch'){this.recordActorMotion(ev);return;}
      if(ev.type==='monsterPattern')this.recordActorMotion(ev);
      if(ev.type!=='fx'||ev.damage>0&&ev.targetId)return super.event(ev);
      if(ev.name==='skillGeometry'&&ev.text){this.groundShapes.push({shape:JSON.parse(ev.text),age:0});return;}
      // Preserve physical effect coordinates; the native effect painter selects
      // its plane when drawing, so an ongoing flash follows a panning camera.
      if(ev.name==='lightningBolt'&&ev.targetId){
        const u=this.lastEngine?.unit(ev.targetId);
        if(u){const foot=center(u),b=actorBody(u);ev={...ev,x:foot.x,y:foot.y,x2:foot.x,y2:foot.y};this.boltHeight=b.size+b.lift;}
      }
      super.event(ev);
      if(ev.name==='lightningBolt'){const f=this.arcFx?.fxs?.at(-1);if(f?.kind==='lightningBolt')f.headHeight=this.boltHeight??bowPlane;this.boltHeight=undefined;}
    }
    damageNumberAnchor(u,ev){
      if(!u)return this.screenPoint(ev.x,ev.y,bowPlane);
      const b=actorBody(u),foot=center(u);return this.screenPoint(foot.x,foot.y,b.size+b.lift+4);
    }
    initializeFieldCamera(u){
      const p=u?projection.forward(u.x,center(u).y):{x:field.width/2,y:field.height/2},{w,h}=this.size();
      this.placeCamera(p.x,p.y-(u?actorBody(u).size*.51:0),tacticalZoom(w,h).normal);
    }
    storyActorBounds(u){
      const {size,lift}=actorBody(u),p=center(u);
      const half=size*.42/worldScale.x,above=(size+lift+9)/worldScale.y;
      return {x:p.x-half,y:p.y-above,w:half*2,h:above+3/worldScale.y};
    }
    placeCamera(x,y,zoom=this.zoomLevel){
      const v=this.cameraLimits(x,y,zoom);
      this.cx=v.x;this.cy=v.y;this.zoomLevel=v.zoom;
      const world=projection.inverse(v.x,v.y);this.x=world.x;this.y=world.y;this.scale=v.zoom*worldScale.x;
    }
    pan(x,y,gesture=false){globalThis.HonroReinforcementCamera.cancel(this,gesture);this.placeCamera(this.cx+x,this.cy+y);}
    centerAt(x,y,gesture=false){
      const x0=this.cx,y0=this.cy,p=projection.forward(x,y);
      this.placeCamera(p.x,p.y);
      if(Math.hypot(this.cx-x0,this.cy-y0)>.001)globalThis.HonroReinforcementCamera.cancel(this,gesture);
    }
    prepareFrame(e,dt,paused){
      this.lastEngine=e;
      const old=this.viewport,b=e.b,{w,h}=this.viewport=this.size(b);
      if(old&&(old.w!==w||old.h!==h)&&!this.storyFrame&&!this.storyTween){
        this.placeCamera(this.cx,this.cy,this.zoomLevel*tacticalZoom(w,h).normal/tacticalZoom(old.w,old.h).normal);
      }
      this.battle=b;this.settleHitFeedback?.(e,paused||this.storyFrozen);
      followField(this,e,dt,projection,w,h);
      return this.viewport;
    }
  };
}
