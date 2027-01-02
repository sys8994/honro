(function(G){'use strict';
// Whether a grounded body has room on a side-view stage: the connected exposed
// contour under its whole width, and whoever or whatever already stands there.
const C=G.HONRO_CORE,alive=u=>!!u&&!u.dead&&u.hp>0;
const overlaps=(a,z)=>a.x+a.w>z.x&&a.x<z.x+z.w&&a.y+a.h>z.y&&a.y<z.y+z.h;
const circleRect=(x,y,r,a)=>Math.hypot(x-Math.max(a.x,Math.min(a.x+a.w,x)),y-Math.max(a.y,Math.min(a.y+a.h,y)))<=r;
function hazards(b,u,box){const out=[];
 for(const v of b.units)if(v.id!==u.id&&alive(v)&&overlaps(box,{x:v.x-v.r-3,y:v.y-v.h-3,w:v.r*2+6,h:v.h+6}))out.push({kind:v.summoned?'summon':v.side===0?'hero':'enemy',id:v.id,label:v.name||'동행'});
 for(const s of b.stakes||[])if(s.active!==false&&(!Number.isFinite(s.expires)||s.expires>=b.round)&&overlaps(box,{x:s.x-24,y:s.y-74,w:48,h:80}))out.push({kind:'stake',id:s.id,label:'진목'});
 for(const p of b.projectiles||[])if(circleRect(p.x,p.y,p.radius||6,box))out.push({kind:'projectile',id:p.id,label:'날아가는 탄'});
 for(const [kind,list]of [['field',b.fields],['zone',b.zones]])for(const f of list||[]){if(f.active===false||Number.isFinite(f.expires)&&f.expires<b.round)continue;const v=f.attached&&b.units.find(v=>v.id===f.attached),x=v?.x??f.x,y=v?v.y-v.h*.5:f.y;if(circleRect(x,y,f.radius||1,box))out.push({kind,id:f.id,label:kind==='field'?'기운의 장':'남아 있는 기예'});}
 return out;
}
// A grounded body meets the connected exposed upward contour, not the entire
// support polygon. Its whole width/head/torso are swept; a roof or cave wall in
// that SAME polygon remains a blocker. This follows the engine contact model
// without treating its narrow locomotion probes as a full r70 body test.
function contacts(e,u){const q=e.contactSurface(u.x,u.y-.2,u.y+.2);if(!q)return[];const t=q.t,ps=C.poly(t),up=i=>ps[(i+1)%ps.length].x-ps[i].x>1e-7,out=[];
 for(const f of C.terrainSurfaces(t,u.x))if(Math.abs(f.y-u.y)<.25){const indices=new Set([f.edge]);for(const d of [-1,1])for(let n=1;n<ps.length;n++){const i=(f.edge+d*n+ps.length)%ps.length;if(!up(i))break;indices.add(i);}out.push({t,indices});}return out;
}
function segmentsCross(a,z,p,q){const dx=z.x-a.x,dy=z.y-a.y,ex=q.x-p.x,ey=q.y-p.y,aa=dx*dx+dy*dy,bb=ex*ex+ey*ey,px=p.x-a.x,py=p.y-a.y;
 const on=(v,c,d)=>{const x=d.x-c.x,y=d.y-c.y,n=x*x+y*y,t=n?Math.max(0,Math.min(1,((v.x-c.x)*x+(v.y-c.y)*y)/n)):0;return Math.hypot(v.x-c.x-t*x,v.y-c.y-t*y)<1e-8;};
 if(aa<1e-14)return on(a,p,q);if(bb<1e-14)return on(p,a,z);const den=dx*ey-dy*ex;
 if(Math.abs(den)<1e-10*Math.sqrt(aa*bb))return Math.abs(px*dy-py*dx)<1e-8*Math.sqrt(aa)&&Math.max(Math.min(a.x,z.x),Math.min(p.x,q.x))<=Math.min(Math.max(a.x,z.x),Math.max(p.x,q.x))+1e-8&&Math.max(Math.min(a.y,z.y),Math.min(p.y,q.y))<=Math.min(Math.max(a.y,z.y),Math.max(p.y,q.y))+1e-8;
 const t=(px*ey-py*ex)/den,u=(px*dy-py*dx)/den;return t>=0&&t<=1&&u>=0&&u<=1;
}
function polygonsOverlap(a,z){const av=C.poly(a),zv=C.poly(z);if(av.some(p=>C.terrainContains(z,p.x,p.y))||zv.some(p=>C.terrainContains(a,p.x,p.y)))return true;for(let i=0;i<av.length;i++)for(let j=0;j<zv.length;j++)if(segmentsCross(av[i],av[(i+1)%av.length],zv[j],zv[(j+1)%zv.length]))return true;return false;}
function terrainBlockers(e,u,from=u,to=u){if(e.b.honroTopview){const a={x:from.x,y:from.y-u.h/2},z={x:to.x,y:to.y-u.h/2},space=G.HonroTopview.space,flying=C.flyingEnemy(u);return !space.legal(z,u.r,flying)||space.nearest(a,z,u.r,flying)?[{kind:'terrain',id:'terrain',label:'전장의 지형'}]:[];}const b=e.b,left=Math.min(from.x,to.x)-u.r,right=Math.max(from.x,to.x)+u.r,top=Math.min(from.y,to.y)-u.h,bottom=Math.max(from.y,to.y);
 if(left<0||right>b.width||top<12||bottom>b.height)return[{kind:'terrain',id:'bounds',label:'전장 가장자리'}];
 const supports=u.fixed?[]:[...contacts(e,from),...contacts(e,to)],lines=[],xs=new Set([left,right]);
 for(const {t,indices}of supports){const ps=C.poly(t);for(const i of indices){const a=ps[i],z=ps[(i+1)%ps.length],lo=Math.max(left,a.x),hi=Math.min(right,z.x);if(hi<lo)continue;const slope=(z.y-a.y)/(z.x-a.x),intercept=a.y-slope*a.x;lines.push({lo,hi,slope,intercept});for(const x of [lo,hi]){xs.add(x);if(x>left)xs.add(Math.max(left,x-.00001));if(x<right)xs.add(Math.min(right,x+.00001));}if(Math.abs(slope)>1e-9){const x=(bottom-intercept)/slope;if(x>lo&&x<hi)xs.add(x);}}}
 // The lowest allowed air contour is the exact lower envelope of the connected
 // support edges and the swept feet. Include every line crossing; this is not
 // a coarse sample which could miss a thin wall or clip a concave roof.
 for(let i=0;i<lines.length;i++)for(let j=0;j<i;j++){const a=lines[i],z=lines[j],d=a.slope-z.slope;if(Math.abs(d)<1e-9)continue;const x=(z.intercept-a.intercept)/d;if(x>Math.max(a.lo,z.lo)&&x<Math.min(a.hi,z.hi))xs.add(x);}
 const floorAt=x=>Math.min(bottom,...lines.filter(l=>x>=l.lo-1e-8&&x<=l.hi+1e-8).map(l=>l.slope*x+l.intercept))-.15;
 const ordered=[...xs].sort((a,z)=>z-a),floor=ordered.filter((x,i)=>!i||ordered[i-1]-x>1e-7).map(x=>({x,y:floorAt(x)}));if(floor.some(p=>p.y<=top))return[{kind:'terrain',id:'body-clearance',label:'몸통 여유가 없는 지형'}];
 const ps=[{x:left,y:top},{x:right,y:top},...floor],vertices=ps,shape={x:left,y:top,w:right-left,h:bottom-top,vertices,broken:false};
 return G.HonroQuestTargets.records(b).filter(t=>!t.broken&&!t.oneWay&&overlaps(shape,t)&&polygonsOverlap(shape,t)).map(t=>({kind:'terrain',id:t.id,label:'막힌 지형'}));
}
G.HonroBodyRoom={terrainBlockers,hazards};
})(globalThis);
