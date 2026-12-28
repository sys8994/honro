import {THREE as T} from '../../characters/world-api.mjs';
import {layerGLSL,layerVertex} from '../rebirth/ground.mjs';
import {waterMaterial} from '../rebirth/water.mjs';
import {createFalls} from '../rebirth/act1/falls.mjs';
import {radius,noise,height,road,roadside,obstacles,smooth,waterLevel} from './land.mjs';

export function normalAt(x,z,out){
  return out.set(height(x-.5,z)-height(x+.5,z),1,height(x,z-.5)-height(x,z+.5)).normalize();
}

// The same GENESIS surface library is sampled in world metres, including the
// height-aware layers, their normal maps and the three-axis cliff projection.
function soilMaterial(art){
  const material=new T.MeshStandardMaterial({roughness:.93});
  material.name='골짜기 • 솔잎과 수레바퀴 자국';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{rbLayers:{value:art.color},rbNormals:{value:art.normal}});
    shader.vertexShader='attribute vec4 marks; varying vec4 field;\n'+layerVertex(shader.vertexShader)
      .replace('#include <begin_vertex>','#include <begin_vertex>\nfield=marks;');
    shader.fragmentShader='varying vec4 field;\n'+layerGLSL+shader.fragmentShader
      .replace('#include <map_fragment>',`
        rbN=normalize(vRbNormal);rbDx=dFdx(vRbWorld);rbDy=dFdy(vRbWorld);
        float away=distance(vRbWorld,cameraPosition);
        float farther=smoothstep(7.,36.,away);
        float drift=textureLod(rbLayers,vec3(vRbWorld.xz*.072,6.),2.).a;
        float side=field.x+(drift-.5)*1.12;
        float track=abs(field.w+.16*(drift-.5));
        float dirt=1.-smoothstep(1.,2.7,side);
        float wet=1.-smoothstep(.0,.58,vRbWorld.y+(drift-.5)*.22);
        float rock=1.-smoothstep(.63,.84,rbN.y+(drift-.5)*.16);
        Patch earth=rbTop(0.,.54,.72,farther);
        rbStack=earth.c;rbTilt=earth.n;rbRough=.94;
        // Exposed ridges grow straw, shaded ground gathers fallen needles.
        float sunlit=smoothstep(.2,.78,field.z*.78+drift*.32);
        if(sunlit>rbEmpty&&dirt<rbFull){
          Patch grass=rbTop(1.,.46,.67,farther);
          grass.c.rgb=rbAutumn(grass.c,drift)*vec3(1.13,1.23,1.04);
          rbLay(grass,sunlit,.93);
        }
        if(dirt>rbEmpty){
          Patch wheel=rbTop(2.,.42,.96,farther*.5);
          float rut=(1.-smoothstep(.04,.30,abs(track-.67)))*(.54+.4*drift);
          Patch pressed=rbTop(3.,.43,.78,farther*.4);
          float path=.76-.58*smoothstep(.22,1.55,side);
          wheel.c=mix(wheel.c,pressed.c,path);
          wheel.c.rgb*=vec3(1.12,1.06,1.0)*(1.-.32*rut);
          wheel.n=mix(wheel.n,pressed.n,path);
          rbLay(wheel,dirt,.96-.045*rut);
        }
        if(wet>rbEmpty){
          Patch shore=rbTop(6.,.38,.88,farther*.45);
          shore.c.rgb*=vec3(.65,.69,.68);
          rbLay(shore,wet,.45);
        }
        if(rock>rbEmpty){
          Patch stone=rbSides(4.,.3,1.);
          Patch rift=rbSides(4.,.058,.72);
          stone.c.rgb*=mix(vec3(1.),rift.c.rgb*6.,.6)*vec3(1.05,1.,.94);
          stone.n+=rift.n*.5;
          rbLay(stone,rock,.87);
          float moss=rock*smoothstep(.38,.64,drift*.64+field.z*.25+rbN.y*.21);
          if(moss>rbEmpty)rbLay(rbSides(5.,.28,.9),moss,.98);
        }
        float cold=smoothstep(31.,60.,vRbWorld.y+drift*6.)*(1.-dirt*.68);
        float clay=smoothstep(160.,269.,vRbWorld.x)*(1.-wet);
        float salt=smoothstep(168.,242.,vRbWorld.z)*(1.-smoothstep(.4,3.,vRbWorld.y))*(1.-wet);
        rbStack.rgb*=mix(vec3(1.),vec3(1.22,.91,.73),clay);
        rbStack.rgb*=mix(vec3(1.),vec3(1.42,1.38,1.22),salt);
        rbStack.rgb=mix(rbStack.rgb,vec3(.29,.33,.36)*(.58+drift),cold*rbN.y*.62);
        diffuseColor.rgb*=rbStack.rgb*field.y*mix(vec3(.8,.84,.90),vec3(1.12,1.09,1.0),field.z);`)
      .replace('#include <normal_fragment_maps>','normal=normalize(mat3(viewMatrix)*normalize(rbN+rbTilt));')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=rbRough;')
      .replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=.65+.35*smoothstep(.16,.64,rbStack.a);');
  };
  return material;
}

// Baked to the terrain grid, diffuse contact under stone and tree roots
// remains visible when the travelling shadow camera moves past.
function contact(){
  const stride=radius*2+1,shade=new Float32Array(stride**2).fill(1);
  for(const {x,z,r} of obstacles){
    const reach=r*1.5+1.3;
    for(let a=Math.ceil(x-reach);a<=x+reach;a++)for(let b=Math.ceil(z-reach);b<=z+reach;b++){
      if(Math.abs(a)>radius||Math.abs(b)>radius)continue;
      const i=(b+radius)*stride+a+radius,d=Math.hypot(a-x,b-z);
      shade[i]=Math.min(shade[i],.44+.56*smooth(r*.54,reach,d));
    }
  }
  return (x,z)=>shade[(z+radius)*stride+x+radius];
}
function attr(g,name,values,n){g.setAttribute(name,new T.Float32BufferAttribute(values,n));}
function mesh(scene,g,m,name){
  g.computeBoundingSphere();
  const part=new T.Mesh(g,m);part.name=name;part.receiveShadow=true;part.matrixAutoUpdate=false;
  scene.add(part);return part;
}
function faces(index,i,step){
  index.push(i,i+step,i+1,i+1,i+step,i+step+1);
}

export function surface(scene,art){
  const material=soilMaterial(art),shade=contact(),normal=new T.Vector3();
  const width=56,step=width+1,indices=[];
  for(let b=0;b<width;b++)for(let a=0;a<width;a++)faces(indices,b*step+a,step);
  const index=new T.Uint16BufferAttribute(indices,1);
  const water=waterMaterial(null,[[138,-75,1.1,3.7],[142,-75,.95,2.6],[134,-75,.9,2.6]],{shallow:[.055,.104,.10],deep:[.009,.043,.047],open:.65});
  for(let z0=-radius;z0<radius;z0+=width)for(let x0=-radius;x0<radius;x0+=width){
    const p=[],fields=[],current=[],velocity=[],shore=[],impact=[],wet=[],waterNormal=[];
    const g=new T.BufferGeometry(),pos=[],norm=[],paint=[];
    for(let b=0;b<=width;b++)for(let a=0;a<=width;a++){
      const x=x0+a,z=z0+b,y=height(x,z);
      pos.push(x,y,z);normalAt(x,z,normal);norm.push(normal.x,normal.y,normal.z);
      const hollow=Math.max(0,(height(x-3,z)+height(x+3,z)+height(x,z-3)+height(x,z+3))*.25-y);
      paint.push(Math.min(road(x,z),4),shade(x,z)*(1-.44*smooth(.1,2.4,hollow)),noise(.048*x,.048*z,22)*.66+noise(.141*x,.141*z,17)*.34,roadside(x,z));
      if(a===width||b===width||Math.min(y,height(x+1,z),height(x,z+1),height(x+1,z+1))>=waterLevel)continue;
      faces(wet,p.length/3,2);
      for(let j=z;j<=z+1;j++)for(let i=x;i<=x+1;i++){
        const depth=waterLevel-height(i,j),flow=smooth(117,82,j);
        p.push(i,waterLevel,j);waterNormal.push(0,1,0);
        fields.push(0,0,0,depth);velocity.push(.16*flow*Math.cos(j*.033),.055+.45*flow);
        current.push(0,.23*flow);shore.push(smooth(0,.65,depth));impact.push(0);
      }
    }
    attr(g,'position',pos,3);attr(g,'normal',norm,3);attr(g,'marks',paint,4);g.setIndex(index);
    const tile=mesh(scene,g,material,'고갯길');tile.renderOrder=4;
    // Cull distant arms of the delta as independently as the ground tiles.
    if(wet.length){
      const delta=new T.BufferGeometry();
      for(const [name,data,n] of [['position',p,3],['normal',waterNormal,3],['terrainField',fields,4],['waterCurrent',current,2],['waterVelocity',velocity,2],['waterShore',shore,1],['waterImpact',impact,1]])attr(delta,name,data,n);
      delta.setIndex(wet);
      mesh(scene,delta,water,'서낭나루와 여울').renderOrder=3;
    }
  }
  hillsBeyond(scene);

}

function hillsBeyond(scene){
  // All four edges share their first row with the playable mesh. The cliff
  // silhouettes continue up beyond the camera's horizon.
  const p=[],faces_=[];
  for(let side=0;side<4;side++){
    const base=p.length/3;
    for(let ring=0;ring<=24;ring++)for(let i=-radius;i<=radius;i++){
      const x=[i,radius,-i,-radius][side],z=[-radius,i,radius,-i][side],f=1+ring*ring*.0034;
      const y=height(x,z),ridge=noise(x*f*.013,z*f*.013,8)*74+noise(x*f*.047,z*f*.047,64)*16;
      p.push(x*f,y+smooth(0,21,ring)*ridge,z*f);
      if(ring<24&&i<radius)faces(faces_,base+ring*(radius*2+1)+i+radius,radius*2+1);
    }
  }
  const g=new T.BufferGeometry();attr(g,'position',p,3);g.setIndex(faces_);g.computeVertexNormals();
  mesh(scene,g,new T.MeshLambertMaterial({color:0x546058,side:T.DoubleSide}),'겹산');
}

export function fallingWater(scene,look){
  // Each stream is measured from its outer edge towards the middle.
  // Divert only the lower part so the water keeps running above the gap.
  const sheets=[];
  for(const side of [-1,1]){
    const rows=[];
    for(const [u,v] of [[0,4.1],[4.1,7.4]])for(const [a,b] of [[0,1.6],[1.6,6],[6,18],[18,29]]){
      const uv=[u,a,u,b,v,a,v,a,u,b,v,b],curtain=[];
      for(let i=0;i<uv.length;i+=2){
        const x=138+side*(7.28-uv[i]),y=29-uv[i+1];
        curtain.push(x,y,-83.4+8.1*smooth(-.3,5,uv[i+1]));
      }
      rows.push({auto:true,stream:'폭포 틈',curtain,uv,ritualWindow:u===4.1&&a===18,impacts:[{flow:[0,1],width:v-u}]});
    }
    const falls=createFalls(rows,look);scene.add(falls.group);
    // On this 29 m drop the water begins turning much higher than the
    // original cave lip. It continues accelerating around the opening.
    const film=falls.group.children.find(o=>o.name==='falls sheets').material;
    const prepare=film.onBeforeCompile;
    film.customProgramCacheKey=()=>'roam-falls';
    film.onBeforeCompile=shader=>{
      prepare(shader);
      shader.fragmentShader=shader.fragmentShader
        .replace('rbGap.z-1.5,rbGap.z+.5,s','rbGap.z-7.,rbGap.z+3.,s+ragged*.75');
    };
    // As the current parts, the spray at its former centre dies away.
    const mist=falls.group.children.find(o=>o.name==='falls mist').material;
    const retreat=mist.uniforms.retreat={value:0};
    mist.vertexShader='uniform float retreat;\n'+mist.vertexShader
      .replace('vCard=position.xy;', 'fade*=mix(.65,.07+.32*smoothstep(2.,5.,abs(at.x-138.)),retreat);vCard=position.xy;');
    sheets.push({falls,retreat});
  }
  let part=0,last=0;
  return (now,open,eye,sun)=>{
    part+=Math.sign(Number(open)-part)*Math.min(Math.abs(Number(open)-part),Math.max(0,now-last)*2.2);
    for(const {falls,retreat} of sheets){
      falls.group.visible=(eye.x-138)**2+(eye.z+78)**2<190**2;
      falls.light(sun.color,sun.intensity,look.fog.sunDir.value);
      falls.part(part);retreat.value=part;
    }
    last=now;
  };
}
