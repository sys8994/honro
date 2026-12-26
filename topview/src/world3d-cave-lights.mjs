import {THREE} from '../characters/world-api.mjs';
import {fireDisplay} from "./world3d-fire.mjs";
// Three r179's point attenuation is zero at and beyond a finite cutoff.
// Skip attenuation and the BRDF there while keeping the original shading
// on receivers within reach (also used by the editor and rest views).
const chunks=THREE.ShaderChunk;
const pointVector='vec3 lVector = pointLight.position - geometryPosition;';
const pointDirect=/(getPointLightInfo\( pointLight, geometryPosition, directLight \);[^}]*?#endif\s*)(RE_Direct\()/;
const practicalUniform={count:0,rows:null};
if(THREE.REVISION==='179'&&chunks.lights_pars_begin.includes(pointVector)&&pointDirect.test(chunks.lights_fragment_begin)){
  chunks.lights_pars_begin=chunks.lights_pars_begin.replace(pointVector,
    `${pointVector}
    if ( pointLight.color == vec3( 0.0 ) || ( pointLight.distance > 0.0 &&
        dot( lVector, lVector ) >= pointLight.distance * pointLight.distance ) ) {
      light.direction = vec3( 0.0 );
      light.color = vec3( 0.0 );
      light.visible = false;
      return;
    }`);
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(pointDirect,'$1if ( directLight.visible ) $2');
}

// ShaderLib clones the uniform descriptor, but shares its plain object value.
// The active world draw binds that value, including when the same material is
// reused after the canvas is handed off. Other renderers see count zero.
function installPracticalLights(){
  if(THREE.REVISION!=='179')return false;
  const pointBlock=/#if NUM_POINT_LIGHTS > 0\s+(struct PointLight \{[\s\S]+?\};)\s+(uniform PointLight pointLights\[ NUM_POINT_LIGHTS \];)\s+([\s\S]+?)#endif/;
  const spotLoop='#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
  if(!pointBlock.test(chunks.lights_pars_begin)||!chunks.lights_fragment_begin.includes(spotLoop))return false;
  chunks.lights_pars_begin=chunks.lights_pars_begin.replace(pointBlock,`
    $1
    #if NUM_POINT_LIGHTS > 0
      $2
    #endif
    $3
    struct HonroPracticalLights {
      int count;
      highp sampler2D rows;
    };
    uniform HonroPracticalLights honroPractical;
  `);
  chunks.lights_fragment_begin=chunks.lights_fragment_begin.replace(spotLoop,`
    #if defined( RE_Direct )
      for(int i=0;i<honroPractical.count;i++){
        vec4 positionAndRange=texelFetch(honroPractical.rows,ivec2(0,i),0);
        vec3 toLight=positionAndRange.xyz-geometryPosition;
        if(positionAndRange.w>0.&&dot(toLight,toLight)>=positionAndRange.w*positionAndRange.w)continue;
        PointLight pointLight;
        pointLight.position=positionAndRange.xyz;
        pointLight.distance=positionAndRange.w;
        pointLight.color=texelFetch(honroPractical.rows,ivec2(1,i),0).rgb;
        pointLight.decay=2.;
        getPointLightInfo(pointLight,geometryPosition,directLight);
        if(directLight.visible)
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      }
    #endif
    ${spotLoop}
  `);
  for(const shader of Object.values(THREE.ShaderLib)){
    if(shader.fragmentShader.includes('<lights_fragment_begin>'))
      shader.uniforms.honroPractical={value:practicalUniform};
  }
  return true;
}
const supportsPracticalTexture=installPracticalLights();

const flameSockets={
  'cave-candle':[0,.33,0],
  'cave-oil-lamp':[0,.32,0],
  'cave-work-lamp':[0,.303,-.29],
};

export function caveMountRotation(normal,yaw){
  const up=new THREE.Vector3(0,1,0);
  const rotation=new THREE.Quaternion();
  if(Math.abs(normal.y)<.60){
    const down=up.clone().negate().addScaledVector(normal,normal.y).normalize();
    const right=new THREE.Vector3().crossVectors(normal,down).normalize();
    rotation.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right,normal,down));
  }else rotation.setFromUnitVectors(up,normal);
  return rotation.multiply(new THREE.Quaternion().setFromAxisAngle(up,yaw));
}

export function caveFlamePosition(placement){
  const {terrainPose,rotation=0,visual}=placement;
  const {scale=1,axes=[1,1,1]}=visual?.act1Model??{};
  const point=new THREE.Vector3(placement.x,placement.z,placement.y);
  const offset=new THREE.Vector3(...(flameSockets[placement.asset]??[0,.3,0]));
  offset.multiply(new THREE.Vector3(...axes)).multiplyScalar(scale);
  if(terrainPose){
    const {x,y,z}=terrainPose.normal;
    const normal=new THREE.Vector3(x,z,y).normalize();
    offset.applyQuaternion(caveMountRotation(normal,rotation));
    point.addScaledVector(normal,-terrainPose.embed);
  }
  return point.add(offset);
}

const V=THREE.Vector3;
const flameColor=new THREE.Color(0xffae62),emberColor=new THREE.Color(0xff7438),cinderColor=new THREE.Color(0xff4219),coldColor=new THREE.Color(0x5f9dff);
const lamps={
  stone_lantern:[.20,6.6,4.25],'tavern-eave-lantern':[.13,8.4,4.8],
  'pine-torch':[.38,15,8],'cave-oil-lamp':[.13,2.6,3.8],
  'cave-candle':[.08,1.1,2],'cave-work-lamp':[.16,3.6,3.8],
  // Its flames are drawn by rebirth/act1/hearths.mjs.
  watch_fire:[0,22,10],
  // Dark until the battle lights it: the level comes from rebirth/m1.
  'pass-lamp':[.15,15,8.2],
  // Act 2. No flame of their own: paper lit from behind, or candles in the model.
  'act2-lantern-post':[0,5.4,6.4],'act2-offerings':[0,1.2,2.6],'act2-sent-lamp':[0,1.0,2.3],
  'act2-house-a':[0,3.4,4.6,'still'],'act2-house-b':[0,3.4,4.6,'still'],'act2-house-c':[0,3.6,5.6,'still'],
  'act2-house-a-cold':[0,3.6,5.2,'cold'],'act2-house-b-cold':[0,3.6,5.2,'cold'],'act2-house-c-cold':[0,3.8,6,'cold'],
};
// Where that light leaves them, in the model's own metres.
const outlets={
  'act2-lantern-post':[.52,1.60,0],'act2-offerings':[-.05,.42,-.02],'act2-sent-lamp':[.05,.20,.02],
  'act2-house-a':[.92,1.16,2.05],'act2-house-b':[-.68,1.30,1.75],'act2-house-c':[-.42,2.85,2.35],
};
for(const k of ['a','b','c'])outlets['act2-house-'+k+'-cold']=outlets['act2-house-'+k];
function fixture(p,i){
  const {x,y,z,asset,scale=1,rotation=0}=p;
  const stone=asset==='stone_lantern',eave=asset==='tavern-eave-lantern';
  const kept=asset==='pass-lamp',outlet=outlets[asset];
  if(outlet){
    const at=new V(...outlet).multiplyScalar(scale).applyAxisAngle(new V(0,1,0),rotation).add(new V(x,z,y));
    return {id:p.id,parent:p.mount?.parent,at,light:at,style:lamps[asset],steady:p.visual?.practicalLight,phase:i*2.4,scale};
  }
  const at=kept?new V(x,z+1.45*scale,y):stone?new V(x,z+.871*1.26*scale,y).add(new V(.0,0,.113*scale).applyAxisAngle(new V(0,1,0),rotation)):
    eave?new V(x,z+.18*scale,y):asset==='pine-torch'?new V(x,z+1.54*scale,y):asset==='watch_fire'?new V(x,z+.66*scale,y):caveFlamePosition(p);
  const light=at.clone();
  if(eave)light.add(new V(.0,-.13,.38).applyAxisAngle(new V(0,1,0),rotation));
  return {id:p.id,kept,parent:p.mount?.parent,at,light,style:lamps[asset],steady:p.visual?.practicalLight,phase:i*2.4,scale};
}

// Editor and battle share the same shadowless point lights. Only immutable
// packet rows are cached. The editor supplies a live iterable as placements move.
export function cavePracticalLights(world,renderer){
  let sources,fixtures=[],display,lit=0;
  const group=new THREE.Group();group.name='Practical lights';
  const slots=[],burning=[];
  const textureLimit=supportsPracticalTexture?(renderer?.capabilities?.maxTextureSize??0):0;
  let rowsTexture,packed=false,nativeCount=0;
  const lightEye=new V();
  const lightRow=new Float32Array(8);
  const ndc=new V(),fireAt=new V();
  const frustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4(),influence=new THREE.Sphere();
  function light(at,power,reach,time,phase,color=flameColor){
    if(power<=0)return;
    influence.center.copy(at);
    influence.radius=reach;
    // Three's attenuation is exactly zero outside this sphere. The flame's
    // projected origin is irrelevant to the illumination of visible surfaces.
    if(!frustum.intersectsSphere(influence))return;
    if(lit===slots.length){
      for(let i=0;i<4;i++){
        const slot=new THREE.PointLight(flameColor,0,1,2);
        slots.push(slot);
      }
    }
    const slot=slots[lit++];
    slot.position.copy(at);slot.color.copy(color);slot.distance=reach;
    slot.intensity=phase===null?power:power*(1+.065*Math.sin(time*5+phase)+.042*Math.sin(time*10.3+phase));
  }
  function uploadLights(camera){
    packed=textureLimit>0&&slots.length<=textureLimit;
    const wanted=packed?0:slots.length;
    while(nativeCount>wanted)slots[--nativeCount].removeFromParent();
    while(nativeCount<wanted)group.add(slots[nativeCount++]);
    if(!packed){
      rowsTexture?.dispose();
      rowsTexture=null;
      return;
    }
    if(!lit)return;
    group.updateWorldMatrix(true,false);
    if(rowsTexture?.image.height!==slots.length){
      rowsTexture?.dispose();
      rowsTexture=new THREE.DataTexture(new Float32Array(slots.length*8),2,slots.length,THREE.RGBAFormat,THREE.FloatType);
    }
    const {data}=rowsTexture.image;
    let dirty=!rowsTexture.version;
    for(let i=0;i<lit;i++){
      const slot=slots[i],color=slot.color,intensity=slot.intensity;
      lightEye.copy(slot.position).applyMatrix4(group.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
      const at=i*8;
      lightRow[0]=lightEye.x;lightRow[1]=lightEye.y;lightRow[2]=lightEye.z;lightRow[3]=slot.distance;
      lightRow[4]=color.r*intensity;lightRow[5]=color.g*intensity;lightRow[6]=color.b*intensity;
      for(let j=0;j<7;j++){
        const value=lightRow[j];
        if(data[at+j]===value)continue;
        data[at+j]=value;
        dirty=true;
      }
    }
    if(dirty)rowsTexture.needsUpdate=true;
  }
  return {
    burning, // the fixtures' own lights this frame, for the air around them
    dispose(){display?.dispose();rowsTexture?.dispose();group.removeFromParent();},
    prepareFixtures(draws){if(fixtures.length)display?.prepareFixtures(draws);},
    render(draw){
      const {count,rows}=practicalUniform;
      practicalUniform.count=packed?lit:0;
      practicalUniform.rows=practicalUniform.count?rowsTexture:null;
      try{return draw();}
      finally{practicalUniform.count=count;practicalUniform.rows=rows;}
    },
    stats:()=>({lights:lit,tongues:display?.count??0,fixtures:fixtures.length,motes:display?.motes??0,smoke:display?.smoke??0,
      slots:slots.length,textureBytes:rowsTexture?.image.data.byteLength??0}),
    update(rows,camera,frame){
      // `scale`: how far a chapter's lamps carry. `lights`: lamps of its own scenery.
      const {battle:b,time=0,gain=1,skip=false,field,scenery,kept:levelOf,scale:carry,lights:own}=frame??{};
      if(!frame||rows!==sources){
        fixtures=Array.from(rows).filter(p=>lamps[p.asset]&&!p.invalid).map(fixture);
        sources=rows;
      }
      const previousLit=lit;
      lit=burning.length=0;
      let attached;
      if(frame?.actors)for(const entry of frame.actors.values()){
        if(entry.attachedLights&&entry.root.visible)(attached??=[]).push(...entry.attachedLights);
      }
      if(skip||!attached&&!own?.length&&!fixtures.length&&!b?.fires?.length&&!b?.embers?.length&&!scenery?.heat.size&&!scenery?.cinders.length){
        group.removeFromParent();
        for(let i=0;i<previousLit;i++)slots[i].intensity=0;
        display?.begin();display?.end();
        return;
      }
      if(!group.parent)world.add(group);
      display??=fireDisplay(group);
      display.begin();
      camera.updateWorldMatrix(true,false);
      frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const visible=at=>{
        ndc.copy(at).project(camera);
        return ndc.z<=1&&ndc.z>=-1&&Math.abs(ndc.x)<1.48&&Math.abs(ndc.y)<1.55;
      };
      if(attached)for(const lamp of attached){
        light(lamp.getWorldPosition(fireAt),lamp.intensity,lamp.distance,time,null,lamp.color);
      }
      if(own)for(const l of own)light(l.at,l.intensity*(1+l.flicker*(.065*Math.sin(time*5+l.phase)+.042*Math.sin(time*10.3+l.phase))),l.reach,time,null,l.color);
      for(const {id,kept,parent,at,light:origin,style:[h,power,reach,nature],phase,steady,scale} of fixtures){
        if(field?.broken.has(id)||field?.broken.has(parent)||field?.absent.has(id)||field?.absent.has(parent))continue;
        const k=levelOf?.(id)??(kept?0:steady?1:Math.min(1,gain*1.35));
        if(k<=0)continue;
        const from=lit;
        // A lamp somebody tends stands still; what is not a lamp gutters without a draught.
        const cold=nature==='cold',gutter=cold?.42+.40*Math.sin(time*2.3)*Math.sin(time*5.1+1)+(Math.sin(time*1.7+Math.sin(time*.9)*3)>.72?.26:0):1;
        light(origin,k*power*gutter*(carry?.power??1),reach*(carry?.reach??1),time,nature?null:phase,cold?coldColor:undefined);
        if(lit>from)burning.push(slots[from]);
        if(h&&k>.04&&at.distanceToSquared(camera.position)<=80**2&&visible(at))
          display.flame(at,h*scale*Math.sqrt(k),time,phase);
      }
      for(const f of scenery?.heat.values()??b?.fires??[]){
        const row=field?.lookup(f.id);
        if(!row||field.broken.has(f.id))continue;
        const p=fireAt.set(f.x,f.z,f.y),phase=f.seed*6.28;
        const tree=row.family==='tree',roof=row.family==='house';
        if(roof){
          const angle=Math.atan2(f.y-row.y,f.x-row.x);
          p.set(row.x+Math.cos(angle)*1.7*row.scale,row.z+2.22*row.scale,row.y+Math.sin(angle)*1.7*row.scale);
        }else if(row.family==='logs')p.y=Math.min(p.y,row.z+.48*row.scale);
        if(scenery?.inside&&field.room?.id===f.id)continue;
        const draw=visible(p),heat=f.shown??f.level,level=Math.ceil(heat);
        if(draw&&f.cool<1)display.wisp(p,f.cool,phase,!f.level);
        if(heat<.02)continue;
        const h=(.39*heat+.106*Math.max(0,heat-1))*(.9+.17*f.seed)*(tree||roof?1.27:1);
        if(draw)display.flame(p,h,time,phase,level);
        if(draw&&(tree||roof)){
          for(let i=1;i<level;i++){
            const a=phase+i*2.4;
            const side=tree?new V(row.x+.31*Math.sin(a),Math.min(p.y+i*(.42+.19*f.seed)*row.scale,row.z+row.height*.81),row.y+.28*Math.cos(a)):
              p.clone().add(new V(.64*i,.21*i,0).applyAxisAngle(new V(0,1,0),row.rotation));
            display.flame(side,h*.73,time,phase+i*2.7,level-1);
          }
        }
        p.y+=h*.52;
        light(p,heat*(.75+1.65*heat),2.4+heat*1.28,time,phase);
      }
      for(const p of b?.embers??[]){
        fireAt.set(p.x,p.z,p.y);
        if(visible(fireAt))display.patch(p,time,field?.fire.slope(p));
        fireAt.y+=.075;
        light(fireAt,.32,1.15,time,p.x,emberColor);
      }
      for(const c of scenery?.cinders??[]){
        if(visible(c.at))display.coals(c);
        if(!c.land)light(c.at,1.65*Math.max(0,1-c.age/1.18)**2,1.92,time,c.phase,cinderColor);
      }
      display.end();
      // The pool retains its shader variant. Clear only the slots that went
      // dark this frame; inactive slots are already at zero intensity.
      for(let i=lit;i<previousLit;i++)slots[i].intensity=0;
      uploadLights(camera);
    }
  };
}
