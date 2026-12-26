import {THREE} from '../../../characters/world-api.mjs';

// Bare feet in wet ground. `walks`: [{from:[x,y],to:[x,y],bend,small}] in map
// metres; every walk is one person, heel first, toes toward `to`.
function sole(){
  const canvas=document.createElement('canvas');canvas.width=32;canvas.height=64;
  const c=canvas.getContext('2d'),dab=(x,y,rx,ry,a)=>{
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.72,`rgba(255,255,255,${a*.85})`);g.addColorStop(1,'rgba(255,255,255,0)');
    c.save();c.translate(x,y);c.scale(rx,ry);c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore();};
  dab(17,50,8,10,1);dab(13.5,36,5,12,.7);dab(16,23,10,9,1);
  dab(8,9,4.2,5,1);[[15,7.4],[20.4,8.8],[24.6,11.6],[27.6,15.4]].forEach(([x,y],i)=>dab(x,y,2.7-i*.2,3.2-i*.2,.95));
  const texture=new THREE.CanvasTexture(canvas);texture.anisotropy=4;return texture;
}
export function footprints(ctx,walks,{color=0x0b0806,opacity=.66}={}){
  const rows=[];
  walks.forEach(({from,to,bend=0,small=1},who)=>{
    const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy),stride=.56*small,n=Math.floor(length/stride);
    for(let i=0;i<n;i++){
      const t=(i+ctx.rng(who,1,3))/n,sway=Math.sin(t*Math.PI)*bend,turn=Math.cos(t*Math.PI)*Math.PI*bend/length;
      const ux=dx/length,uy=dy/length,side=(i%2?1:-1)*(.085*small+.02*ctx.rng(who,i,5));
      const x=from[0]+dx*t-uy*(sway+side)+(ctx.rng(who,i,1)-.5)*.06,y=from[1]+dy*t+ux*(sway+side)+(ctx.rng(who,i,2)-.5)*.06;
      rows.push({x,y,angle:Math.atan2(uy,ux)+turn*1+(ctx.rng(who,i,4)-.5)*.16+(i%2?.09:-.09),size:small*(.94+.1*ctx.rng(who,0,6)),flip:i%2?1:-1});
    }
  });
  const material=ctx.own(new THREE.MeshStandardMaterial({color,roughness:.95,transparent:true,opacity,alphaMap:ctx.own(sole()),depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
  material.alphaMap.colorSpace=THREE.NoColorSpace;
  const mesh=new THREE.InstancedMesh(ctx.own(new THREE.PlaneGeometry(.15,.31).rotateX(-Math.PI/2)),material,rows.length);
  const m=new THREE.Matrix4(),q=new THREE.Quaternion(),tilt=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),z0=new THREE.Vector3();
  rows.forEach((p,i)=>{
    const h=ctx.land(p.x,p.y),e=.14;
    n.set(ctx.land(p.x-e,p.y)-ctx.land(p.x+e,p.y),2*e,ctx.land(p.x,p.y-e)-ctx.land(p.x,p.y+e)).normalize();
    // The plane's toes look along -z: north on the map.
    q.setFromAxisAngle(up,-p.angle-Math.PI/2);tilt.setFromUnitVectors(up,n);
    mesh.setMatrixAt(i,m.compose(z0.set(p.x,h+.012,p.y),tilt.multiply(q),new THREE.Vector3(p.size*p.flip,1,p.size)));
  });
  material.side=THREE.DoubleSide;mesh.name='footprints';mesh.receiveShadow=true;mesh.castShadow=false;mesh.renderOrder=95;mesh.raycast=()=>{};
  mesh.frustumCulled=false;ctx.still.add(mesh);
  return mesh;
}
