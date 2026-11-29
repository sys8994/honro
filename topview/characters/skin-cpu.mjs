import {BufferAttribute, BufferGeometry, DynamicDrawUsage, Matrix4} from 'three';

const sources=new WeakMap();

function readSources(geometry){
  const count=geometry.attributes.position.count;
  const position=new Float32Array(3*count),normal=new Float32Array(3*count);
  const weights=new Float32Array(4*count),indices=new Uint32Array(4*count);
  const get=['getX','getY','getZ','getW'];
  for(let i=0;i<count;i++){
    for(let k=0;k<3;k++){
      position[i*3+k]=geometry.attributes.position[get[k]](i);
      normal[i*3+k]=geometry.attributes.normal[get[k]](i);
    }
    for(let k=0;k<4;k++){
      weights[i*4+k]=geometry.attributes.skinWeight[get[k]](i);
      indices[i*4+k]=geometry.attributes.skinIndex[get[k]](i)*16;
    }
  }
  return {position,normal,weights,indices};
}

// Four-weight linear skinning using the same mixer, bind matrices and material.
export function cpuSkin(mesh){
  const source=mesh.geometry;
  if(!source.attributes.normal||source.attributes.tangent||Object.values(source.morphAttributes).some(a=>a.length))return null;
  const geometry=new BufferGeometry();
  geometry.setIndex(source.index);
  const shared=Object.keys(source.attributes).filter(name=>!['position','normal','skinIndex','skinWeight'].includes(name));
  for(const name of shared)geometry.setAttribute(name,source.attributes[name]);
  for(const group of source.groups)geometry.addGroup(group.start,group.count,group.materialIndex);
  geometry.setDrawRange(source.drawRange.start,source.drawRange.count);
  if(!sources.has(source))sources.set(source,readSources(source));
  const {position,normal,weights,indices}=sources.get(source);
  const posOut=new BufferAttribute(new Float32Array(position.length),3).setUsage(DynamicDrawUsage);
  const normalOut=new BufferAttribute(new Float32Array(normal.length),3).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position',posOut);
  geometry.setAttribute('normal',normalOut);
  // The renderer uses a local sphere center for sort keys even with culling disabled.
  if(!source.boundingSphere)source.computeBoundingSphere();
  mesh.boundingSphere=source.boundingSphere;
  mesh.geometry=geometry;
  mesh.isSkinnedMesh=false;
  const palette=new Float32Array(mesh.skeleton.bones.length*16),matrix=new Matrix4();
  function update(){
    const skin=mesh.skeleton;
    const p=posOut.array,n=normalOut.array;
    for(let i=0;i<skin.bones.length;i++){
      matrix.multiplyMatrices(skin.bones[i].matrixWorld,skin.boneInverses[i]);
      matrix.multiply(mesh.bindMatrix).premultiply(mesh.bindMatrixInverse).toArray(palette,i*16);
    }
    for(let i=0,v=0;i<position.length;i+=3,v+=4){
      const x=position[i],y=position[i+1],z=position[i+2];
      const nx=normal[i],ny=normal[i+1],nz=normal[i+2];
      let a=0,b=0,c=0,d=0,e=0,f=0;
      for(let j=v;j<v+4;j++){
        const w=weights[j];if(!w)continue;
        const k=indices[j];
        const m0=palette[k],m1=palette[k+1],m2=palette[k+2],m4=palette[k+4],m5=palette[k+5],m6=palette[k+6];
        const m8=palette[k+8],m9=palette[k+9],m10=palette[k+10];
        a+=w*(m0*x+m4*y+m8*z+palette[k+12]);b+=w*(m1*x+m5*y+m9*z+palette[k+13]);c+=w*(m2*x+m6*y+m10*z+palette[k+14]);
        d+=w*(m0*nx+m4*ny+m8*nz);e+=w*(m1*nx+m5*ny+m9*nz);f+=w*(m2*nx+m6*ny+m10*nz);
      }
      p[i]=a;p[i+1]=b;p[i+2]=c;n[i]=d;n[i+1]=e;n[i+2]=f;
    }
    posOut.needsUpdate=true;normalOut.needsUpdate=true;
  }
  function dispose(){
    // The model templates own the shared WebGL buffers.
    geometry.setIndex(null);
    for(const name of shared)geometry.deleteAttribute(name);
    geometry.dispose();
  }
  return {update,dispose,bytes:posOut.array.byteLength+normalOut.array.byteLength};
}
