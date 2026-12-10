const handles = [
  ['nw',-1,-1],['n',0,-1],['ne',1,-1],['e',1,0],
  ['se',1,1],['s',0,1],['sw',-1,1],['w',-1,0]
];
const rounded=value=>Number(value.toFixed(4));

export function objectGizmo(row,placement,screen) {
  const {x,y}=row.attachment||row.mount?placement:row;
  // Three's positive yaw is negative in the map's XY plane, where +Y is +Z.
  const z=placement.z+.09,angle=-(placement.rotation??0);
  const rx=Math.max(.28,placement.radius??.35);
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const toLocal=({x:px,y:py})=>[(px-x)*cos+(py-y)*sin,(py-y)*cos-(px-x)*sin];
  const footprint=placement.foundations?.flat().map(toLocal);
  const width=footprint?.length?Math.max(.28,...footprint.map(([a])=>Math.abs(a))):rx;
  const depth=footprint?.length?Math.max(.28,...footprint.map(([,b])=>Math.abs(b))):rx;
  const point=(a,b)=>({x:x+a*cos-b*sin,y:y+a*sin+b*cos,z});
  const screenOf=({x,y,z})=>screen(x,y,z);
  const center=screenOf(point(0,0));
  const pixels=pos=>Math.max(.25,Math.hypot(pos.x-center.x,pos.y-center.y));
  const minWidth=15/pixels(screenOf(point(1,0)));
  const minDepth=15/pixels(screenOf(point(0,-1)));
  const halfWidth=Math.max(width,minWidth),halfDepth=Math.max(depth,minDepth);
  const grips=handles.map(([id,a,b])=>({id,...point(a*halfWidth,b*halfDepth),
    opposite:point(-a*halfWidth,-b*halfDepth),pivot:point(-a*width,-b*depth)}));
  grips.push({id:'rotate',...point(0,-halfDepth-Math.max(.35,depth*.5,minDepth))});
  return {row,x,y,z,grips,radius:placement.radius};
}

export function dragObject(gizmo,handle,start,point) {
  const {row}=gizmo;
  if(handle.id==='rotate'){
    const angle=at=>Math.atan2(at.y-gizmo.y,at.x-gizmo.x);
    const turn=2*Math.PI,rotation=(row.rotation??0)-angle(point)+angle(start);
    return {...row,rotation:((rotation%turn)+turn)%turn};
  }
  const {opposite,pivot}=handle;
  const u=handle.x-opposite.x,v=handle.y-opposite.y;
  const initial=row.scale??1;
  const proposed=initial*(1+((point.x-start.x)*u+(point.y-start.y)*v)/(u*u+v*v));
  const prop=row.kind==='doodad';
  const scale=rounded(Math.max(prop ? .55 : .25,Math.min(prop ? 1.6 : row.kind==='terrainBody'?4:3,proposed)));
  if(row.attachment||row.mount)return {...row,scale};
  const fraction=scale/initial;
  return {...row,scale,x:rounded(pivot.x+(row.x-pivot.x)*fraction),y:rounded(pivot.y+(row.y-pivot.y)*fraction),
    ...(row.kind==='unit'||row.radius?{radius:(row.radius??gizmo.radius)*fraction}:null)};
}
