import {THREE} from '../characters/world-api.mjs';

// Expression for faces painted on one closed skin. Nothing on such a head can
// move by itself: eyes, brows and mouth are pigment. The rig slides that pigment
// in the fragment shader, on the skin it lies on, the way muscle slides skin over
// bone. It adds no geometry, texture or draw call, and each figure carries its own
// expression in three spare rows of its bone texture. A face whose skin is cut
// into many charts brings one small flat sheet of itself (tools/bake-face-sheets.mjs),
// so nothing slides across a cut.
//
// Everything is measured on one map of the head, the cylinder the townsfolk's
// faces were first projected through: 128+angle*52 across, 202-height*980 down,
// about a millimetre a step. y grows downward.
const clamp=THREE.MathUtils.clamp;
// ball: the iris at rest (across, down), its half widths, its colour and the white.
export const faceSheets={
  hwigyeom:{eye:[26.6,13,97,93.6,3.4,2.9],ball:[24.9,94.7,4.24,5.98,[.044,.0185,.0100],[.60,.51,.45]],brow:[10,85.5,25,80.2,42,78],mouth:[161.2,2.5,22,154,166.5],nose:139},
  damheo:{eye:[20.4,9.6,95.9,93.6,2.5,3.1],ball:[19.6,94.9,3.21,5.78,[.060,.040,.0275],[.57,.48,.38]],brow:[5.5,87.5,17,79.5,29.5,81.5],mouth:[158,2,16.4,154,164.7],nose:137},
  sodan:{eye:[19.5,12,108.8,104.9,4.2,2.7],ball:[18.05,106,3.67,6.08,[.073,.033,.0245],[.68,.57,.54]],brow:[6.3,95.5,20,88.7,33.7,91.5],mouth:[166.7,-.4,12.6,162,180],nose:148},
};
// The party keep their own full-size skins, bound where their makers left them:
// the axis of the head and the height of the sheet's foot.
export const skins={
  hwigyeom:{name:/^Hwigyeom skin$/,x0:-.036,y0:.603,z0:.16},
  sodan:{name:/^Sodan_F03_R6_SkinInk$/,x0:0,y0:1.3485,z0:.038},
  damheo:{name:/aged head skin$/,x0:0,y0:1.442,z0:.020},
};
// Where a flat sheet lies on that map: its corner, and one step across and down.
const flatFrame=[78,56,1/100,1/140],headFrame=[8,56-100/2.4,2.4/576,2.4/512];

// Bone rows the rig writes to. Higher than any cast skeleton, so every painted
// face shares one program.
const slot=92,rows=3;

const functions=`
uniform highp sampler2D boneTexture;
varying vec2 vFaceAt;
vec4 facePart(int i){int s=textureSize(boneTexture,0).x,j=${slot*4}+i;return texelFetch(boneTexture,ivec2(j%s,j/s),0);}
float faceBump(vec2 d,vec2 r){d/=r;return exp(-dot(d,d));}
// Hair on the brow moves as one piece: level over its breadth, then gone.
float faceBrow(vec2 d,vec2 r){d/=r;float s=d.x*d.x,t=d.y*d.y;return exp(-s-t*t);}
// Where on the sheet the pigment now seen at q came from. cavity: how far
// inside the open mouth; crease: a closed lid or a knit brow.
vec2 faceSource(vec2 q,out float cavity,out float crease,out float under){
  vec4 A=facePart(0),B=facePart(1),C=facePart(2),D=facePart(3),E=facePart(4),F=facePart(5);
  float side=q.x<128.?-1.:1.,left=side*.5+.5;
  // a: brow in x,y · brow mid y · brow out y; b: lid upper, lower · corner x,y
  vec4 a=mix(facePart(6),facePart(8),left),b=mix(facePart(7),facePart(9),left),m=facePart(10),n=facePart(11);
  cavity=crease=0.;under=9.;
  vec2 p=vec2(abs(q.x-128.),q.y);
  float mid=smoothstep(0.,4.,p.x); // sideways pulls vanish on the midline
  // The lid stays on its ball when the brow goes up: drawn on past its fold the
  // eye would lie on the bulge above it, and the iris break in two.
  float fold=A.z-E.x*max(0.,1.-pow((p.x-A.x)/A.y,2.)),lift=1.-.9*smoothstep(-3.,0.,p.y-fold);
  vec2 pull=vec2(a.x*mid,a.y<0.?a.y*lift:a.y)*faceBrow(p-B.xy,vec2(9.,12.))
    +vec2(0.,a.z<0.?a.z*lift:a.z)*faceBrow(p-B.zw,vec2(9.,12.))+vec2(0.,a.w<0.?a.w*lift:a.w)*faceBrow(p-C.xy,vec2(11.,12.))
    +vec2(b.z*mid,b.w)*faceBump(p-vec2(D.z*1.1,D.x+D.y),vec2(D.z*.85,11.))
    +vec2(m.w*.35*mid,-m.w)*faceBump(p-vec2(A.x+2.,mix(A.z,D.x,.42)),vec2(15.,17.))
    +vec2(0.,-n.x)*faceBump(p-vec2(7.,D.w),vec2(8.,6.));
  crease=a.x<0.?-a.x*(faceBump(p-vec2(3.4,B.y-1.),vec2(1.1,5.))):0.;
  float skin=fold-(fold-p.y)*.35-1.2;
  p-=pull;
  if(q.y<fold)p.y=mix(p.y,min(p.y,max(skin,q.y)),1.-smoothstep(A.x+A.y,A.x+A.y*2.,abs(q.x-128.)));
  // Lids: four heights (under the brow, upper lid, lower lid, cheek) slide.
  float u=(p.x-A.x)/A.y,arc=max(0.,1.-u*u);
  float axis=mix(A.z,A.w,clamp(u*.5+.5,0.,1.)),up=axis-E.x*arc,low=axis+E.y*arc;
  float newLow=mix(low,up,b.y),newUp=b.x>0.?mix(up,newLow,b.x):up+b.x*2.6*arc;
  if(arc>0.){
    float reach=6.5*sqrt(arc)+1.,top=min(up,newUp)-reach,foot=max(low,newLow)+7.*sqrt(arc);
    float y=p.y;
    if(y>top&&y<foot){
      if(y<newUp)p.y=top+(y-top)*(up-top)/max(.05,newUp-top);
      else if(y<=newLow){
        // Lids pass over the eye; only one drawn wide stretches what is there.
        if(b.x<0.)p.y=up+(y-newUp)*(low-up)/max(.05,newLow-newUp);
        // The eye turns inside the opening.
        under=y-newUp;
        // Shade the lid throws.
        crease+=.55*max(0.,b.x)*(1.-smoothstep(0.,2.2,y-newUp));
      }else p.y=foot-(foot-y)*(foot-low)/max(.05,foot-newLow);
    }
    crease+=.42*max(0.,b.x)*exp(-pow((y-newLow)/1.1,2.))*smoothstep(0.,.3,arc);
  }
  // Mouth: rounded or drawn, and parted along the line of the lips.
  float near=faceBump(vec2(p.x,p.y-D.x),vec2(D.z*1.5,13.));
  p.x*=1.+n.y*near;
  float w=clamp(p.x/D.z,0.,1.4),line=D.x+D.y*w*w,open=m.z*sqrt(max(0.,1.-w*w*1.12)),d=p.y-line,rise=open*.24,fall=open*.76;
  if(w<1.&&open>.5){
    float hu=(line-D.w)*.8,hd=26.;
    if(d>-rise&&d<fall){cavity=1.;p.y=line;crease=(d+rise)/open;}
    else if(d<=-rise&&d>-hu)p.y=line-hu+(d+hu)*hu/max(.1,hu-rise);
    else if(d>=fall&&d<hd)p.y=line+hd-(hd-d)*hd/(hd-fall);
  }
  // Pressed lips roll in.
  d=p.y-line;p.y=line+d*(1.+n.z*.55*exp(-d*d/26.)*step(w,1.15));
  return vec2(128.+side*p.x,p.y);
}
`;
// A sheet leaves the eye itself out: its alpha is the opening between the lids,
// and behind it the ball turns whole, both sides to the same point.
const ball=`
uniform vec4 faceIrisAt;uniform vec3 faceIris,faceWhite;
vec3 faceBall(vec2 q,float under){
  vec2 turn=facePart(10).xy;float side=q.x<128.?-1.:1.;
  vec2 rest=vec2(abs(q.x-128.)-faceIrisAt.x,q.y-faceIrisAt.y),d=(rest-vec2(side*turn.x,turn.y))/faceIrisAt.zw;
  float r=length(d),soft=max(fwidth(r),.05),a=atan(d.y,d.x*side);
  vec3 white=faceWhite*(1.-.30*smoothstep(1.,2.3,abs(rest.x)/faceIrisAt.z));
  // Flesh in the inner corner.
  white=mix(white,vec3(.33,.105,.085),(1.-smoothstep(-2.6,-1.75,rest.x/faceIrisAt.z))*.8);
  vec3 iris=faceIris*(1.+.16*sin(a*23.)+.1*sin(a*41.+1.3))*(.7+1.25*smoothstep(-.4,.9,d.y));
  iris*=1.-.78*smoothstep(.72,.98,r);iris*=smoothstep(.36,.36+max(.10,soft),r);
  vec3 c=mix(iris,white,smoothstep(1.-soft*.6,1.+soft*.6,r));
  c*=1.-.72*(1.-smoothstep(-.2,3.2,under));
  // The light stays where it is, whichever way the eye turns.
  float g=length((rest-vec2(-side*.30*faceIrisAt.z,-.26*faceIrisAt.w+turn.y*.5))/faceIrisAt.zw);
  return mix(c,vec3(.86),(1.-smoothstep(.10,.10+max(.09,soft),g))*(1.-smoothstep(.9,1.05,r)));
}
`;
const place=`
  vec2 faceSlide=vec2(0.);float faceCavity=0.,faceCrease=0.,faceUnder=9.;
  if(vFaceAt.x>78.&&vFaceAt.x<178.&&vFaceAt.y>56.&&vFaceAt.y<196.)faceSlide=faceSource(vFaceAt,faceCavity,faceCrease,faceUnder)-vFaceAt;
  #include <map_fragment>
  float faceMoved=0.;vec3 facePigment=vec3(0.);
  if(vFaceAt.x>78.&&vFaceAt.x<178.&&vFaceAt.y>56.&&vFaceAt.y<196.){
    vec4 sheet=texture2D(faceSheet,(vFaceAt+faceSlide-faceFrame.xy)*faceFrame.zw);
    float bare=(1.-sheet.a)*step(faceUnder,8.9);
    faceMoved=max(smoothstep(.01,.3,length(faceSlide)),bare);
    facePigment=mix(sheet.rgb,bare>0.?faceBall(vFaceAt,faceUnder):vec3(0.),bare);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*facePigment,faceMoved);
  }
  if(faceCavity>0.){
    // Teeth catch a little light under the upper lip, then the dark.
    float t=faceCrease;
    diffuseColor.rgb=mix(vec3(.42,.35,.29),vec3(.028,.008,.007),smoothstep(.16,.34,t));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.045,.04),smoothstep(.66,.95,t)*.8);
    diffuseColor.rgb*=.5+.5*smoothstep(0.,.2,t);
  }else diffuseColor.rgb*=1.-min(.5,faceCrease*.42)*vec3(.75,1.,1.);
`;

function warpMaterial(material,sheet,look,at){
  if(material.userData.face)return;
  const previous=material.onBeforeCompile,name=material.customProgramCacheKey();
  const uniforms={faceSheet:{value:sheet},faceFrame:{value:new THREE.Vector4(...at)},faceIrisAt:{value:new THREE.Vector4(...look.slice(0,4))},faceIris:{value:new THREE.Vector3(...look[4])},faceWhite:{value:new THREE.Vector3(...look[5])}};
  material.userData.face=true;material.userData.rebirth??='face';
  material.customProgramCacheKey=()=>`${name}|face`;
  material.onBeforeCompile=function(shader,renderer){
    previous?.call(this,shader,renderer);
    Object.assign(shader.uniforms,uniforms);
    shader.vertexShader='attribute vec2 faceAt;varying vec2 vFaceAt;\n'+
      shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFaceAt=faceAt;');
    shader.fragmentShader='uniform sampler2D faceSheet;uniform vec4 faceFrame;'+functions+ball+shader.fragmentShader.replace('#include <map_fragment>',place)
      // Skin that lights itself does so with the same pigment.
      .replace('#include <emissivemap_fragment>',`
        #ifdef USE_EMISSIVEMAP
          totalEmissiveRadiance*=mix(texture2D(emissiveMap,vEmissiveMapUv).rgb,facePigment,faceMoved);
        #else
          #include <emissivemap_fragment>
        #endif
        if(faceCavity>0.)totalEmissiveRadiance=vec3(0.);`)
      // No sky shines out of an open mouth.
      .replace('#include <opaque_fragment>','if(faceCavity>0.)outgoingLight=diffuseColor.rgb*min(vec3(1.),outgoingLight/max(vec3(.02),diffuseColor.rgb))*.8;\n#include <opaque_fragment>');
  };
}

export function chart(mesh,own){
  const g=mesh.geometry;
  if(g.getAttribute('faceAt'))return;
  const {count}=g.getAttribute('position'),at=new Float32Array(count*2),v=new THREE.Vector3();
  for(let i=0;i<count;i++){
    v.fromBufferAttribute(g.getAttribute('position'),i).applyMatrix4(mesh.bindMatrix);
    const front=v.z>own.z0;
    at[i*2]=front?128+Math.atan2(v.x-own.x0,v.z-own.z0)*52:0;at[i*2+1]=front?202-(v.y-own.y0)*980:250;
  }
  g.setAttribute('faceAt',new THREE.BufferAttribute(at,2));
}

// The flat sheets, fetched beside their models. Without one a face stays still.
export function faceSheet(kind){
  if(!skins[kind])return null;
  return new THREE.TextureLoader().loadAsync(new URL(`../assets/rebirth/characters/face-${kind}.webp`,import.meta.url).href).then(sheet=>{
    sheet.flipY=false;sheet.colorSpace=THREE.SRGBColorSpace;sheet.anisotropy=4;return sheet;
  },error=>{console.warn('Face sheet unavailable',kind,error);return null;});
}

// Once per loaded model, before it is cloned.
export function dressFace(scene,kind,flat){
  const own=skins[kind];
  if(!own||!flat)return false;
  scene.updateMatrixWorld(true);
  scene.traverse(node=>{
    if(!node.isSkinnedMesh||!own.name.test(node.material.name)||node.skeleton.bones.length>slot)return;
    chart(node,own);warpMaterial(node.material,flat,faceSheets[kind].ball,flatFrame);node.userData.face=scene.userData.face=kind;
  });
  return !!scene.userData.face;
}
// The same for a head of the townsfolk (npc-heads.mjs), whose skin is its own sheet.
export function dressHead(scene,mesh,{head,iris,white,rest}){
  const like=head==='woman'?'sodan':'damheo',{ball}=faceSheets[like];
  warpMaterial(mesh.material,mesh.material.map,[...ball.slice(0,4),iris,white??ball[5]],headFrame);
  mesh.userData.face=scene.userData.face=like;scene.userData.faceRest=rest;
}

// The part of the rig one figure owns.
export class PaintedFace{
  constructor(rig){
    this.meshes=[];
    rig.traverse(node=>{if(node.isSkinnedMesh&&node.userData.face)this.meshes.push(node);});
    if(!this.meshes.length)return;
    this.sheet=faceSheets[this.meshes[0].userData.face];
    this.cells=Array.from({length:rows},()=>{const o=new THREE.Object3D();o.name='face';return o;});
    this.values=new Float32Array(rows*16);
    const {eye,ball,brow,mouth,nose}=this.sheet;
    // A,B,C,D,E: eye · brow in, mid · brow out, iris · mouth line, sag, half width, nose foot · lids
    this.values.set([eye[0],eye[1],eye[2],eye[3], ...brow.slice(0,4), brow[4],brow[5],ball[0],ball[1], mouth[0],mouth[1],mouth[2],nose, eye[4],eye[5],mouth[3],mouth[4], 0,0,0,0]);
    for(const mesh of this.meshes){
      const {bones,boneInverses}=mesh.skeleton,all=bones.slice(),inverses=boneInverses.slice(),still=new THREE.Matrix4();
      while(all.length<slot){all.push(this.cells[0]);inverses.push(still);}
      all.push(...this.cells);inverses.push(...this.cells.map(()=>still));
      mesh.skeleton=new THREE.Skeleton(all,inverses);
    }
  }
  // `f`: the muscle values of human-face.mjs, sides given as [right, left].
  apply(f,gaze){
    if(!this.meshes.length)return;
    const v=this.values,side=(at,k)=>{
      // Brow: knit pulls inward, inner and outer heights; then lids and mouth corner.
      const one=name=>Array.isArray(f[name])?f[name][k]:f[name]??0;
      const inner=one('browIn'),outer=one('browOut'),knit=one('knit');
      v[at]=-2.0*knit;v[at+1]=-4.6*inner+1.1*Math.max(0,knit);v[at+2]=-1.5*inner-2.4*outer;v[at+3]=-3.8*outer;
      v[at+4]=clamp(one('lid'),-.16,1);v[at+5]=clamp(one('lower')*.5,0,1);
      v[at+6]=2.4*one('stretch');v[at+7]=-5*one('corner');
    };
    side(24,0);side(32,1);
    // The ball is some 12 mm in radius: a turned eye carries its iris that far round.
    const [,,rx,ry]=this.sheet.ball,ax=2*rx,ay=2*ry,lx=1.15*rx,ly=.5*ry;
    v[40]=clamp(Math.sin(gaze.yaw)*ax,-lx,lx);v[41]=clamp(-Math.sin(gaze.pitch)*ay,-ly*.8,ly);v[42]=Math.max(0,f.open)*13;v[43]=2.6*f.cheek;
    v[44]=1.9*f.sneer;v[45]=.42*f.round-.10*f.wide;v[46]=clamp(f.press,0,1);v[47]=0;
    for(let i=0;i<rows;i++)this.cells[i].matrixWorld.fromArray(v,i*16);
  }
}

// Faces that are truly modelled come with eyes, lids and lips that move. The
// brows, cheeks and corners of the mouth are given to them here, as soft pulls
// on the finished skin: morph targets computed at load, nothing to download.
// Landmarks are read off the targets the head already has.
export function shapeFace(scene){
  const meshes=[];
  scene.updateMatrixWorld(true);
  scene.traverse(n=>{if(n.isSkinnedMesh&&n.morphTargetDictionary&&'blink' in n.morphTargetDictionary&&!('corner' in n.morphTargetDictionary))meshes.push(n);});
  const skin=meshes.sort((a,b)=>b.geometry.getAttribute('position').count-a.geometry.getAttribute('position').count)[0];
  if(!skin)return;
  const at=new THREE.Vector3(),move=new THREE.Vector3(),base=skin.geometry.getAttribute('position');
  const where=(name,axis)=>{
    const target=skin.geometry.morphAttributes.position[skin.morphTargetDictionary[name]];let sum=0,peak=0;const c=new THREE.Vector3();
    for(let i=0;i<base.count;i++)peak=Math.max(peak,Math.abs(target.getComponent(i,axis)));
    for(let i=0;i<base.count;i++){
      const w=Math.max(0,Math.abs(target.getComponent(i,axis))/peak-.55);if(!w)continue;
      at.fromBufferAttribute(base,i).applyMatrix4(skin.bindMatrix);c.x+=Math.abs(at.x)*w;c.y+=at.y*w;c.z+=at.z*w;sum+=w;
    }
    return c.multiplyScalar(1/sum);
  };
  const eye=where('blink',1),corner=where('wide',0);
  const inner=[eye.x*.42,eye.y+.017],outer=[eye.x+.015,eye.y+.021];
  // [side pull (+ is outward), up, forward] at a place, over a breadth.
  const pulls={
    browIn:[[inner,[0,.0072,0],[.012,.014]],[[eye.x,eye.y+.021],[0,.0022,0],[.012,.013]]],
    browOut:[[outer,[0,.0050,0],[.016,.014]]],
    knit:[[inner,[-.0030,-.0012,.0008],[.011,.014]]],
    corner:[[[corner.x+.002,corner.y],[.0018,.0058,-.0008],[.013,.014]],[[corner.x+.010,corner.y+.018],[.0010,.0020,.0014],[.014,.014]]],
    cheek:[[[eye.x+.002,eye.y-.028],[.0008,.0034,.0022],[.018,.015]]],
    lower:[[[eye.x,eye.y-.007],[0,.0024,.0004],[.013,.006]]],
  };
  for(const mesh of meshes){
    if(/^RB_mouth/.test(mesh.material.name))widenMouth(mesh);
    const g=mesh.geometry,source=g.getAttribute('position'),{count}=source,normals=g.morphAttributes.normal;
    const back=mesh.bindMatrix.clone().invert(),rest=normals&&g.index?g.clone():null;
    let still;if(rest){rest.morphAttributes={};rest.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));for(let i=0;i<count;i++)rest.getAttribute('position').setXYZ(i,source.getX(i),source.getY(i),source.getZ(i));rest.computeVertexNormals();still=rest.getAttribute('normal').array.slice();}
    for(const [name,lobes] of Object.entries(pulls)){
      const delta=new Float32Array(count*3);
      for(let i=0;i<count;i++){
        at.fromBufferAttribute(source,i).applyMatrix4(mesh.bindMatrix);
        if(at.z<eye.z-.045)continue;
        const side=at.x<0?-1:1,x=Math.abs(at.x),middle=Math.min(1,x/.006);move.set(0,0,0);
        for(const [[px,py],pull,[rx,ry]] of lobes){
          const w=Math.exp(-(((x-px)/rx)**2)-(((at.y-py)/ry)**2));
          move.x+=side*pull[0]*w*middle;move.y+=pull[1]*w;move.z+=pull[2]*w;
        }
        const e=back.elements;
        delta[i*3]=e[0]*move.x+e[4]*move.y+e[8]*move.z;delta[i*3+1]=e[1]*move.x+e[5]*move.y+e[9]*move.z;delta[i*3+2]=e[2]*move.x+e[6]*move.y+e[10]*move.z;
      }
      const slot=g.morphAttributes.position.push(new THREE.BufferAttribute(delta,3))-1;
      if(normals){
        const turn=new Float32Array(count*3);
        if(rest){
          const p=rest.getAttribute('position');for(let i=0;i<count;i++)p.setXYZ(i,source.getX(i)+delta[i*3],source.getY(i)+delta[i*3+1],source.getZ(i)+delta[i*3+2]);
          rest.computeVertexNormals();const after=rest.getAttribute('normal').array;
          // Slivers of the scan have no steady normal of their own: leave those be.
          for(let i=0;i<turn.length;i+=3){
            const d=[0,1,2].map(j=>after[i+j]-still[i+j]),far=Math.hypot(...d);
            if(far<.45&&Math.hypot(delta[i],delta[i+1],delta[i+2])>2e-4)for(let j=0;j<3;j++)turn[i+j]=d[j];
          }
        }
        normals.push(new THREE.BufferAttribute(turn,3));
      }
      mesh.morphTargetDictionary[name]=slot;mesh.morphTargetInfluences[slot]=0;
    }
  }
}

// The dark behind the innkeeper's lips stops short of their corners: drawn out,
// a wide word no longer shows daylight through the cheek.
function widenMouth(mesh){
  const from=mesh.geometry.getAttribute('position'),to=new Float32Array(from.count*3),v=new THREE.Vector3(),back=mesh.bindMatrix.clone().invert(),lip=new Float32Array(16).fill(-9);
  const each=run=>{for(let i=0;i<from.count;i++)run(v.fromBufferAttribute(from,i).applyMatrix4(mesh.bindMatrix),i,Math.min(15,Math.floor(Math.abs(v.x)/.002)));};
  each((v,i,row)=>{lip[row]=Math.max(lip[row],v.z);});
  // The lining of the lips stays; only the wall behind it moves.
  each((v,i,row)=>{const deep=THREE.MathUtils.smoothstep(lip[row]-v.z,.0105,.013);v.x*=1+.75*deep;v.z-=.10*Math.abs(v.x)*deep;v.applyMatrix4(back).toArray(to,i*3);});
  mesh.geometry.setAttribute('position',new THREE.BufferAttribute(to,3));
}
