import {THREE} from '../../../characters/world-api.mjs';

// Small things somebody made or left on the way, at the size they have in a
// hand. Local axes: y up from what they lie on, metres.
const paint=(geometry,color)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry,p=g.attributes.position,data=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)data.set(typeof color==='function'?color(p.getX(i),p.getY(i),p.getZ(i)):color,i*3);
  g.setAttribute('color',new THREE.BufferAttribute(data,3));
  for(const name of Object.keys(g.attributes))if(!['position','normal','color'].includes(name))g.deleteAttribute(name);
  return g;
};
const join=parts=>{
  const out=new THREE.BufferGeometry(),total=parts.reduce((n,g)=>n+g.attributes.position.count,0);
  for(const name of ['position','normal','color']){
    const data=new Float32Array(total*3);let at=0;
    for(const g of parts){data.set(g.attributes[name].array,at);at+=g.attributes[name].array.length;}
    out.setAttribute(name,new THREE.BufferAttribute(data,3));
  }
  return out;
};
const placed=(g,{at=[0,0,0],turn=[0,0,0],scale=[1,1,1]})=>g.applyMatrix4(new THREE.Matrix4().compose(
  new THREE.Vector3(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),new THREE.Vector3(...scale)));
const RED=[.36,.022,.016],LINEN=[.62,.59,.52];

// 버선: the side of a foot with its turned-up toe, stuffed only by its own
// seams, lying flat to dry. The heel has been darned with red thread.
function sock(){
  const s=new THREE.Shape();
  s.moveTo(-.047,.205);s.quadraticCurveTo(.004,.214,.052,.203);s.quadraticCurveTo(.041,.152,.050,.122);
  s.quadraticCurveTo(.066,.086,.118,.074);s.quadraticCurveTo(.148,.068,.170,.088);s.quadraticCurveTo(.166,.040,.132,.018);
  s.quadraticCurveTo(.086,-.004,.022,.000);s.quadraticCurveTo(-.046,.002,-.058,.032);s.quadraticCurveTo(-.062,.072,-.046,.118);s.quadraticCurveTo(-.040,.160,-.047,.205);
  const body=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelThickness:.011,bevelSize:.007,bevelSegments:4,curveSegments:9});
  const p=body.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),top=z>.006?1:0;
    // Creases round the ankle and the empty shaft falling in on itself.
    p.setZ(i,(z+.011)*(1-.42*Math.max(0,(y-.13)/.08))+top*.0035*Math.sin(y*92+x*30)*Math.min(1,Math.max(0,(y-.05)/.05)));
  }
  body.computeVertexNormals();
  const parts=[paint(body,(x,y)=>{const damp=.80+.20*Math.min(1,Math.max(0,(y-.02)/.16)),patch=Math.hypot(x+.030,y-.030)<.030?.86:1;return LINEN.map(v=>v*damp*patch);})];
  for(let i=0;i<9;i++){
    const a=-.35+i*.42,r=.030;
    parts.push(paint(placed(new THREE.BoxGeometry(.010,.0018,.0018),{at:[-.030+Math.cos(a)*r,.030+Math.sin(a)*r,.0352],turn:[0,0,a+.2*Math.sin(i*5)]}),RED));
  }
  return join(parts).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI/2));
}
// One dried persimmon on its stick, flattened, creased, with the bloom of its own sugar.
const dried=(i,x,y)=>{
  const g=new THREE.SphereGeometry(.031,14,10),p=g.attributes.position;
  for(let k=0;k<p.count;k++){const a=Math.atan2(p.getZ(k),p.getY(k)),w=1+.05*Math.sin(a*5+i*2)+.03*Math.sin(a*9+i);p.setXYZ(k,p.getX(k)*.50,p.getY(k)*w*.94,p.getZ(k)*w);}
  g.computeVertexNormals();
  return paint(placed(g,{at:[x,y,0],turn:[.3*i,0,.10*Math.sin(i*3)]}),(x,y,z)=>{const bloom=.5+.5*Math.sin(x*310+z*170)*Math.sin(y*260-z*90),b=.10+.34*bloom*bloom;return [.33*(1-b)+.62*b,.075*(1-b)+.52*b,.018*(1-b)+.42*b];});
};
const makers={
  socks:()=>join([placed(sock(),{turn:[0,.32,0],at:[-.10,0,.05]}),placed(sock(),{turn:[0,-.18,.03],at:[.10,.002,.07]})]),
  sock:()=>placed(sock(),{}),
  // 곶감 한 꼬치: five to a stick, and one of them gone.
  persimmons:()=>{
    const parts=[paint(placed(new THREE.CylinderGeometry(.0028,.0022,.30,6),{turn:[0,0,Math.PI/2],at:[.012,.031,0]}),[.34,.25,.13]),
      paint(placed(new THREE.DodecahedronGeometry(.17,1),{scale:[1.18,.17,.78],at:[0,-.018,0],turn:[0,.4,0]}),(x,y)=>[.105,.10,.093].map(v=>v*(.8+y*5)))];
    for(let i=0;i<4;i++)parts.push(dried(i,-.088+i*.041,.031));
    return join(parts);
  },
  // One whole skewer, held by the end of its stick (x), five and not one gone.
  skewer:()=>{
    const parts=[paint(placed(new THREE.CylinderGeometry(.0028,.0022,.33,6),{turn:[0,0,Math.PI/2],at:[.150,0,0]}),[.34,.25,.13])];
    for(let i=0;i<5;i++)parts.push(dried(i,.085+i*.041,0));
    return join(parts);
  },
  // 국그릇: turned from one piece of wood and dark with use; what is in it is still hot.
  bowl:()=>{
    const wall=[[.001,.004],[.034,0],[.036,.010],[.056,.022],[.072,.046],[.078,.066],[.074,.067],[.066,.047],[.001,.046]].map(([x,y])=>new THREE.Vector2(x,y));
    const g=new THREE.LatheGeometry(wall,26);
    return paint(g,(x,y,z)=>{const r=Math.hypot(x,z);if(r<.0665&&y>.044)return [.36,.25,.105].map(v=>v*(.86+.25*Math.sin(x*160+1)*Math.sin(z*140)));const grain=.84+.16*Math.sin(y*620+x*40);return [.235,.105,.045].map(v=>v*grain*(y>.064?1.25:1));});
  },
  // 팽이: round below, still square where the knife stopped; the shavings lie round it.
  top:()=>{
    const wood=[.60,.42,.235],parts=[paint(placed(new THREE.ConeGeometry(.031,.046,10),{turn:[Math.PI,0,0],at:[0,-.022,0]}),wood),paint(placed(new THREE.CylinderGeometry(.031,.031,.018,10),{at:[0,.010,0]}),wood),
      paint(placed(new THREE.CylinderGeometry(.034,.031,.034,5),{at:[0,.036,0]}),[.44,.30,.17]),paint(placed(new THREE.BoxGeometry(.0016,.012,.010),{at:[.0314,.010,.002]}),[.03,.028,.026])];
    const body=join(parts).applyMatrix4(new THREE.Matrix4().makeRotationZ(1.12)).applyMatrix4(new THREE.Matrix4().makeTranslation(0,.031,0));
    const curls=Array.from({length:9},(_,i)=>paint(placed(new THREE.TorusGeometry(.010+.004*Math.sin(i*3),.0016,4,9,3.6+Math.sin(i)),{at:[.075*Math.cos(i*2.4),.004,.075*Math.sin(i*2.4)*(.7+.4*Math.sin(i))],turn:[1.2+i,i*1.7,0],scale:[1,1,2.4]}),[.68,.50,.29]));
    return join([body,...curls]);
  },
  // 주먹밥: pressed by a hand that was in a hurry, in an oak leaf that has gone limp.
  riceball:()=>{
    const g=new THREE.IcosahedronGeometry(.047,4),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i),grain=Math.sin(x*640+z*210)*Math.sin(y*590-x*180)*Math.sin(z*610+y*150),k=1+.030*grain+.06*Math.sin(x*48+1)*Math.cos(z*41);
      p.setXYZ(i,x*k*1.06,y*k*(y<0?.62:.86),z*k);
    }
    g.computeVertexNormals();
    const leaf=new THREE.CircleGeometry(.082,18).rotateX(-Math.PI/2),q=leaf.attributes.position;
    for(let i=0;i<q.count;i++){const x=q.getX(i),z=q.getZ(i),r=Math.hypot(x,z)/.082,a=Math.atan2(z,x);q.setXYZ(i,x*(1+.10*Math.sin(a*6)*r),-.030+.046*r*r+.006*Math.sin(a*6+1)*r,z*.78*(1+.08*Math.sin(a*6+2)*r));}
    leaf.computeVertexNormals();
    const under=leaf.clone();under.index.array.reverse();under.computeVertexNormals();
    return join([paint(g,(x,y)=>[.80,.78,.71].map(v=>v*(.86+2.2*Math.max(-.03,y)))),paint(leaf,(x,y,z)=>{const vein=Math.abs(z)<.003?1.35:1;return [.125*vein,.150*vein,.058*vein];}),paint(under,()=>[.17,.19,.10])]);
  },
};
export function createKeepsake(kind,{at,turn=0,tilt=[0,0],scale=1}){
  const geometry=makers[kind](),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});
  material.userData.rbDressed=true;
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='REBIRTH '+kind;mesh.position.set(at[0],at[2],at[1]);mesh.rotation.set(tilt[0],turn,tilt[1],'YXZ');mesh.scale.setScalar(scale);
  mesh.castShadow=mesh.receiveShadow=true;
  return {mesh,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
