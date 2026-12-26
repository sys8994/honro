import {tacticalDistanceScale} from './tactical-camera.mjs';
// Coordinates in this module are baked-map pixels. Physics stays in isotropic XY.
export const strengths=Object.freeze({off:0,weak:.11,medium:.23,strong:.33});
const defaultPerspectiveAmount=.30;
const maxPlayerStrength=.20;
export function perspectiveAmount(value){
  return Number.isFinite(value)?Math.max(0,Math.min(1,value)):defaultPerspectiveAmount;
}
export function fieldStrength(settings,preset){
  if(settings?.perspective===false)return 0;
  return strengths[preset]??perspectiveAmount(settings?.perspectiveAmount)*maxPlayerStrength;
}
export function fieldZoom(w,h){
  const proportion=Math.min(1,w/Math.max(1,h)/1.28);
  const normal=.81+.89*proportion;
  return {normal:normal/tacticalDistanceScale,min:normal*(.56+.12*proportion),max:Math.max(2.15,normal*1.5)};
}
// The tactical view of a low screen (a phone held sideways, a small window)
// stands back at least as far as that of a 620 px high one, about 11 m: the
// place to fight on is read by its metres, not by the pixels of the figure.
export function tacticalZoom(w,h){
  const {normal,min,max}=fieldZoom(w,h),back=Math.min(1,Math.max(1,h)/620);
  return {normal:normal*back,min:min*back,max};
}
export function perspectiveCamera(W,H,w,h,want,x,y,s,minZoom){
  const profile=fieldZoom(w,h),back=1/(1-s),front=1/(1+s);
  const min=Math.max(minZoom??profile.min,w*back/W,h*(front+back)/(2*H));
  const zoom=Math.max(min,Math.min(Math.max(min,profile.max),want));
  const nearHalf=w*front/(2*zoom),up=h*back/(2*zoom),down=h*front/(2*zoom);
  // Use the narrow near edge for the pan stops, so the bottom map corners
  // remain reachable. The wider far edge looks into the exterior environment.
  const bounds={x:nearHalf,right:W-nearHalf,y:up,bottom:H-down};
  return {x:Math.max(bounds.x,Math.min(bounds.right,x)),y:Math.max(bounds.y,Math.min(bounds.bottom,y)),
    bounds,min,max:Math.max(min,profile.max),zoom};
}
export function fieldLens(cx,cy,k,w,h,strength){
  const a=2*strength*k/h,opticalX=w/2;
  function screen(x,y){
    const dx=x-cx,dy=y-cy,q=k/Math.max(.08,1-a*dy);
    return {x:opticalX+dx*q,y:h/2+dy*q,scale:q};
  }
  function ground(x,y){
    const dx=(x-opticalX)/k,dy=(y-h/2)/k,q=1/(1+a*dy);
    return {x:cx+dx*q,y:cy+dy*q};
  }
  // Re-express a raised point on the ground sheet seen by the compositor.
  // Limit distant off-screen tops before they reach the virtual horizon.
  function lifted(x,y,z=0){
    if(!z)return {x,y};
    const q=1/Math.max(.42,1-1.24*a*z);
    return {x:cx+(x-cx)*q,y:cy+(y-cy-z)*q};
  }
  function planeTransform(axis,z){
    const origin=lifted(0,0,z),scale=1/Math.max(.42,1-1.24*a*z);
    return [axis.x*scale,0,0,axis.y*scale,origin.x,origin.y];
  }
  function unlift(x,y,z){
    const d=Math.max(.42,1-1.24*a*z);
    return {x:cx+(x-cx)*d,y:cy+(y-cy)*d+z};
  }
  // An upright image keeps its authored proportions; its base and cap use
  // different sight lines. Horizontal ground decks keep the plane transform.
  function upright(at,height,raised=0,fraction=1){
    const base=lifted(at.x,at.y,raised),z=height*fraction;
    const top=lifted(at.x,at.y-height+z,raised+z);
    const width=1/Math.max(.49,1-a*1.24*(raised+z*.45));
    const shear=(base.x-top.x)/height,vertical=(base.y-top.y)/height;
    return [width,0,shear,vertical,base.x-width*at.x-shear*at.y,base.y-vertical*at.y];
  }
  const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>ground(x,y));
  const view={x:corners[0].x,right:corners[1].x,y:corners[0].y,bottom:corners[2].y};
  // One homography covers both the baked DOM tiles and the dynamic ground sheet.
  // Input pixels map to atlas units as origin + localPixel * unitsPerPixel.
  function css(originX,originY,unitsPerPixel){
    const dx=originX-cx,dy=originY-cy,d=1-a*dy,n=unitsPerPixel;
    // Homogeneous coordinates allow a common factor. Keep the small depth
    // coefficient precise when CSS serializes matrices for the compositor.
    return 'matrix3d('+[k*n,0,0,0,-opticalX*a*n,(k-h*.5*a)*n,0,-a*n,0,0,1,0,opticalX*d+k*dx,h*.5*d+k*dy,0,d].map(v=>v*128).join(',')+')';
  }
  return {cx,cy,k,w,h,strength,opticalX,screen,ground,lifted,planeTransform,unlift,upright,corners,view,css};
}
// Clip the viewport to the playable map for the minimap. The outdoor
// extension has no tracks, targets or clickable destinations of its own.
export function minimapFootprint(corners,width,height,left=0,top=0){
  let shape=corners;
  const edges=[['x',left,1],['x',left+width,-1]];
  if(Number.isFinite(height))edges.push(['y',top,1],['y',top+height,-1]);
  for(const [axis,edge,sign] of edges){
    shape=shape.flatMap((point,i,ring)=>{
      const prev=ring[(i+ring.length-1)%ring.length];
      const inside=p=>(p[axis]-edge)*sign>=0;
      const p=inside(prev),q=inside(point);
      if(p===q)return q?[point]:[];
      const t=(edge-prev[axis])/(point[axis]-prev[axis]);
      const cross={x:prev.x+(point.x-prev.x)*t,y:prev.y+(point.y-prev.y)*t,[axis]:edge};
      return q?[cross,point]:[cross];
    });
  }
  return shape;
}
export function transformAt(m,p){
  return {x:m[0]*p.x+m[2]*p.y+m[4],y:m[3]*p.y+m[5]};
}
export function projectedBox(m,x,y,w,h){
  const base=transformAt(m,{x,y}),side=m[2]*h;
  return {left:base.x+Math.min(0,side),right:base.x+w*m[0]+Math.max(0,side),
    top:base.y,bottom:base.y+h*m[3]};
}
export function inverseAt(m,p){
  const y=(p.y-m[5])/m[3];return {x:(p.x-m[4]-m[2]*y)/m[0],y};
}
export function groundSheet(canvas){
  const sheet=document.createElement('canvas');
  sheet.className='tv-ground-ink';sheet.setAttribute('aria-hidden','true');canvas.before(sheet);
  const c=sheet.getContext('2d');
  return (lens,dpr)=>{
    const {view,k,w,h,strength}=lens;
    const width=Math.ceil(w/(1-strength))+2,height=Math.ceil(h/(1-strength*strength))+2;
    // The perspective sheet includes the unused wedges outside its trapezoid.
    // Give those dynamic pixels a bounded budget. Baked terrain, UI and text
    // still use their original resolution. Small handheld views retain DPR.
    const area=width*height;
    const density=Math.min(dpr,1.65,Math.max(1,Math.sqrt(1300000/area)),Math.sqrt(5500000/area));
    const bw=Math.round(width*density),bh=Math.round(height*density);
    if(sheet.width!==bw||sheet.height!==bh){sheet.width=bw;sheet.height=bh;}
    if(sheet.style.width!==width+'px'){sheet.style.width=width+'px';}if(sheet.style.height!==height+'px')sheet.style.height=height+'px';
    const ox=view.x-1/k,oy=view.y-1/k;
    sheet.style.transform=lens.css(ox,oy,1/k);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,bw,bh);
    c.setTransform(bw/width*k,0,0,bh/height*k,-ox*k*bw/width,-oy*k*bh/height);
    return c;
  };
}
