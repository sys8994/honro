(function(G){'use strict';
const C=G.HONRO_CORE,clamp=C.clamp;
function seedHash(v){let h=2166136261>>>0;for(const ch of String(v)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function seeded(v){let s=seedHash(v)||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296;};}
function irregularRock(id,terrain,opt={}){
 const x=opt.x,w=opt.w||120,h=opt.h||90,support=opt.support,ref=opt.reference,base=surfaceY(terrain,x,ref,support);if(!base)throw Error(`No rock support ${id}@${x}`);
 const r=seeded(`${opt.seed??id}:${x}`),n=Math.max(10,opt.nodes||18),embed=opt.embed??.28,rx=w*.5,ry=h*.5,cx=x,cy=base.y+(embed-.5)*h,pts=[];
 for(let i=0;i<n;i++){const a=i*Math.PI*2/n,rad=.82+r()*.28,skew=1+(r()-.5)*.16;pts.push([cx+Math.cos(a)*rx*rad,cy+Math.sin(a)*ry*rad*skew]);}
 return solid(id,pts,{...opt,mat:opt.mat||'rock',surfaceKind:opt.surfaceKind||'boulder',indestructible:opt.indestructible??true,route:false});
}

function solid(id,points,opt={}){let v=C.canonicalPolygon(points.map(([x,y])=>({x,y})));const xs=v.map(p=>p.x),ys=v.map(p=>p.y),x=Math.min(...xs),y=Math.min(...ys),hp=opt.indestructible?99999:(opt.hp??(opt.mat==='wood'?360:99999));return{id,x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y,vertices:v,mat:opt.mat||'rock',hp,maxHp:hp,route:opt.route??true,indestructible:!!opt.indestructible,oneWay:!!opt.oneWay,surfaceKind:opt.surfaceKind||opt.mat||'rock',device:opt.device,link:opt.link,honroSeal:opt.honroSeal,honroBlocker:opt.honroBlocker,artSeed:opt.artSeed||1};}
function ground(id,top,floor,opt={}){return solid(id,[...top,[top.at(-1)[0],floor],[top[0][0],floor]],{...opt,indestructible:opt.indestructible??true});}
function ribbon(id,top,thickness,opt={}){let bottom;if(opt.organic){const r=seeded(`${opt.seed??id}:ribbon`),n=top.length;bottom=top.slice().reverse().map(([x,y],ri)=>{const i=n-1-ri,t=n<=1?0:i/(n-1),edge=.18+.82*Math.sin(Math.PI*t),depth=Math.max(12,thickness*edge*(.80+r()*.34));return[x+(r()-.5)*8,y+depth];});}else bottom=top.slice().reverse().map(([x,y])=>[x,y+thickness]);return solid(id,[...top,...bottom],{...opt,indestructible:opt.indestructible??true});}
function branch(id,path,width,opt={}){
 const widths=Array.isArray(width)?width:path.map((_,i)=>width*(1-i/(path.length-1)*.42)),upper=[],lower=[];
 for(let i=0;i<path.length;i++){
  const p=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1,ux=dy/n,uy=-dx/n,w=(widths[i]??width)*.5;
  upper.push([p[0]+ux*w,p[1]+uy*w]);lower.push([p[0]-ux*w,p[1]-uy*w]);
 }
 return solid(id,[...upper,...lower.reverse()],{...opt,mat:opt.mat||'wood',surfaceKind:opt.surfaceKind||'branch',indestructible:opt.indestructible??false,route:false,oneWay:opt.oneWay??true,hp:opt.hp??420});
}
function surfaceY(terrain,x,reference,support){let hits=[];for(const t of terrain){if(t.broken||support&&t.id!==support||x<t.x-1e-6||x>t.x+t.w+1e-6)continue;for(const h of C.terrainSurfaces(t,x)){if(Math.abs(h.slope)>1.35)continue;hits.push({t,y:h.y,d:reference===undefined?h.y:Math.abs(h.y-reference)});}}if(!hits.length)return null;return(reference===undefined?hits.sort((a,b)=>a.y-b.y):hits.sort((a,b)=>a.d-b.d))[0];}
function sampleSupport(terrain,support,x1,x2,step=36,reference){const out=[],n=Math.max(2,Math.ceil(Math.abs(x2-x1)/Math.max(12,step)));for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,h=surfaceY(terrain,x,reference,support);if(!h)throw Error(`No support sample ${support||''}@${x.toFixed(1)}`);out.push([+x.toFixed(2),+h.y.toFixed(2)]);}return out;}
G.HonroMapEngine={solid,ground,ribbon,branch,irregularRock,surfaceY,sampleSupport};
})(globalThis);
