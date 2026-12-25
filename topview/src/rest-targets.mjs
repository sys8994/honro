const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
export const restBodyWidth=(width,height)=>clamp(Math.min(width*.075,height*.115),44,92);
const rectangle=(x,y,width,height)=>({left:x-width/2,top:y-height/2,right:x+width/2,bottom:y+height/2});
const overlaps=(a,b,gap=0)=>a.left<b.right+gap&&a.right>b.left-gap&&a.top<b.bottom+gap&&a.bottom>b.top-gap;

// Selection follows the posed head and both boots, including seated actors.
// The speech button keeps its own 44px target above that selection region.
export function restPersonTarget({root,head,feet=[],width,viewportWidth}){
  const bottom=Math.max(root.y,...feet.map(foot=>foot.y+6));
  const height=Math.max(44,bottom-(head.y-4)),top=bottom-height;
  const body={left:root.x-width/2,top,right:root.x+width/2,bottom};
  let x=clamp(head.x,23,viewportWidth-23),y=Math.max(62,Math.min(head.y,top+8));
  if(y-16>top-8){
    const right=body.right+8+22,left=body.left-8-22;
    x=right<=viewportWidth-23?right:left;
    x=clamp(x,23,viewportWidth-23);
  }
  return {body,height,talk:{x,y,rect:rectangle(x,y-38,44,44)}};
}

// Move only the nearby object's label/44px target, never its world prop.
// Labels stay 20px off the side edges, where phone back-swipes eat taps.
// The closest free candidate retains the world anchor whenever it is clear.
export function restObjectTarget({x,y,width,height,viewportWidth,viewportHeight,occupied,gap=4}){
  const minX=width/2+20,maxX=Math.max(minX,viewportWidth-minX);
  const minY=height/2+8,maxY=Math.max(minY,viewportHeight-minY);
  x=clamp(x,minX,maxX);y=clamp(y,minY,maxY);
  const free=rect=>occupied.every(other=>!overlaps(rect,other,gap));
  const original=rectangle(x,y,width,height);
  if(free(original))return {x,y,rect:original,clear:true};
  const xs=new Set([x]),ys=new Set([y]);
  for(const other of occupied){
    xs.add(clamp(other.left-gap-width/2,minX,maxX));
    xs.add(clamp(other.right+gap+width/2,minX,maxX));
    ys.add(clamp(other.top-gap-height/2,minY,maxY));
    ys.add(clamp(other.bottom+gap+height/2,minY,maxY));
  }
  let best;
  for(const cx of xs)for(const cy of ys){
    const rect=rectangle(cx,cy,width,height),distance=(cx-x)**2+(cy-y)**2;
    if((!best||distance<best.distance)&&free(rect))best={x:cx,y:cy,rect,clear:true,distance};
  }
  return best??{x,y,rect:original,clear:false};
}

// Physical hit regions never follow a displaced label. Include the depth of
// the low hearth and open pages as seen from an elevated lens.
const bounds={
  campfire:[1.24,.95,.54],supplies:[.94,.76,.36],journal:[.92,.68,.34],
  practice:[.76,1.14,.08],departure:[.76,1.18,.07]
};
export function restPropTarget(role,foot,camera,width,height,point,tavern=false){
  const [span,rise,depth]=bounds[role],scale=tavern?(role==='journal'?.78:role==='campfire'?.83:1):1;
  point.set(foot.x,foot.z,foot.y).project(camera);
  const x=(point.x+1)*width/2,base=(1-point.y)*height/2;
  point.set(foot.x,foot.z+scale*(tavern&&role==='departure'?.96:rise),foot.y);
  const pixels=height*.5*camera.projectionMatrix.elements[5]/-point.applyMatrix4(camera.matrixWorldInverse).z;
  const top=(1-point.applyMatrix4(camera.projectionMatrix).y)*height/2;
  const pad=scale*depth*pixels*Math.abs(camera.matrixWorld.elements[9]);
  const w=Math.max(44,span*scale*pixels),h=Math.max(44,base-top+pad*2),y=(top+base)/2;
  return {x,y,w,h,rect:rectangle(x,y,w,h)};
}

export function restLabels(props,people,width,height){
  const occupied=[...people.map(person=>person.body),...props.map(prop=>prop.rect)];
  const place=(x,y,w,h)=>{
    const target=restObjectTarget({x,y,width:w,height:h,viewportWidth:width,viewportHeight:height,occupied});
    occupied.push(target.rect);
    return target;
  };
  for(const person of people){
    if(person.talk)person.bubble=place(person.talk.x,person.talk.y-38,44,44);
  }
  for(const prop of props){
    const {x,rect,labelWidth,labelHeight}=prop,below=rect.bottom+labelHeight/2+5;
    // A name that would land on another object goes over its own instead.
    const taken=props.some(other=>other!==prop&&overlaps(rectangle(x,below,labelWidth,labelHeight),other.rect,4));
    const above=prop.role==='practice'||taken||rect.bottom+labelHeight+14>height;
    prop.label=place(x,above?rect.top-labelHeight/2-5:below,labelWidth,labelHeight);
  }
}
