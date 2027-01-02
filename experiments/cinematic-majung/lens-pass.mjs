// 진짜 렌즈가 남기는 것: 얕은 심도와 셔터가 열린 동안의 카메라 움직임.
import {THREE} from '../../topview/characters/world-api.mjs';

export function createLensPass(renderer){
  let picture=null;const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),stage=new THREE.Scene(),flat=new THREE.Camera();
  quad.frustumCulled=false;stage.add(quad);
  const before=new THREE.Matrix4(),now=new THREE.Matrix4();let known=false;
  const uniforms={picture:{value:null},depthMap:{value:null},size:{value:new THREE.Vector2()},clip:{value:new THREE.Vector2()},focus:{value:5},aperture:{value:0},
    toClip:{value:new THREE.Matrix4()},toWorld:{value:new THREE.Matrix4()},shutter:{value:0},fade:{value:1},flash:{value:0},press:{value:1},track:{value:new THREE.Vector4()}};
  quad.material=new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 uvv;void main(){uvv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 uvv;uniform sampler2D picture,depthMap;uniform vec2 size,clip;uniform float focus,aperture,shutter,fade,flash,press;uniform vec4 track;uniform mat4 toClip,toWorld;
      float raw(vec2 uv){return texelFetch(depthMap,ivec2(clamp(uv,vec2(0.),vec2(.9999))*vec2(textureSize(depthMap,0))),0).r;}
      float eye(float d){return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));}
      vec3 lin(vec3 c){return c*c*(1.+.9*dot(c*c,vec3(.33)));}
      vec3 back(vec3 c){ // inverse of lin, by its luminance
        float l=dot(c,vec3(.33)),s=l<1e-6?1.:(-1.+sqrt(1.+3.6*l))/(1.8*l);return sqrt(max(c*s,0.));}
      float coc(float z){return clamp(aperture*(1./focus-1./z)*size.y,-size.y*.030,size.y*.022);} // + behind, − before
      float n(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      vec3 shot(vec2 uv){return lin(texture2D(picture,uv).rgb);}
      void main(){
        float d=raw(uvv),z=eye(d),c0=aperture>0.?coc(z):0.,spin=n(gl_FragCoord.xy)*6.2832;
        vec3 sum=shot(uvv);float w=1.;
        if(aperture>0.){
          float reach=max(abs(c0),size.y*.012);
          for(int i=1;i<44;i++){
            float r=sqrt(float(i)/43.),a=float(i)*2.39996+spin;vec2 o=vec2(cos(a),sin(a))*r*reach,uv=uvv+o/size;
            float zz=eye(raw(uv)),c=coc(zz);
            // 뒤의 것은 앞의 선명한 것 위로 번지지 않는다.
            float covers=zz>z+.05*z?min(abs(c),abs(c0)):abs(c);
            float k=smoothstep(r*reach-1.5,r*reach+.5,covers);
            sum+=shot(uv)*k;w+=k;
          }
        }
        vec3 col=sum/w;
        if(shutter>0.){
          vec4 p=toWorld*vec4(vec3(uvv,d)*2.-1.,1.);p/=p.w;vec4 q=toClip*p;vec2 v=(uvv-(q.xy/q.w*.5+.5))*shutter;
          // 카메라가 따라가는 것은 번지지 않는다.
          if(track.w>0.)v*=smoothstep(track.w,track.w*1.35,distance(p.xyz,track.xyz));
          float len=length(v*size);if(q.w<=0.)len=0.;v*=min(1.,size.y*.05/max(len,1e-3));
          if(len>1.){vec3 s=col;float m=1.;float j=n(gl_FragCoord.xy+17.)-.5;
            for(int i=-6;i<=6;i++){if(i==0)continue;vec2 at=uvv+v*(float(i)+j)/13.;float k=track.w>0.&&eye(raw(at))<z*.7?0.:1.;s+=shot(at)*k;m+=k;}col=mix(col,s/m,smoothstep(1.,3.,len));}
        }
        col=back(col);
        // 인화: 검은 데는 더 검게, 등불은 그대로.
        col=max(col-.030*press,0.)/(1.-.030*press);col=mix(col,col*col*(3.-2.*col),.55*press);float y=dot(col,vec3(.299,.587,.114));
        col+=press*(vec3(-.010,.000,.016)*(1.-smoothstep(0.,.45,y))+vec3(.014,.004,-.012)*smoothstep(.35,.9,y));
        col=mix(col,vec3(1.,.97,.9),flash)*fade;
        gl_FragColor=vec4(col,1.);
      }`});
  return {cut(){known=false;},
    render(camera,pipeline,{focus,aperture,shutter,fade,flash,track}){if(track)uniforms.track.value.set(track.x,track.y,track.z,track.r);else uniforms.track.value.set(0,0,0,0);
      renderer.getDrawingBufferSize(uniforms.size.value);const {x:w,y:h}=uniforms.size.value;
      if(!picture||picture.image.width!==w||picture.image.height!==h){picture?.dispose();picture=new THREE.FramebufferTexture(w,h);picture.minFilter=picture.magFilter=THREE.LinearFilter;uniforms.picture.value=picture;}
      now.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      renderer.setRenderTarget(null);renderer.copyFramebufferToTexture(picture);
      uniforms.depthMap.value=pipeline.compose.depthMap.value;uniforms.clip.value.set(camera.near,camera.far);
      uniforms.focus.value=focus;uniforms.aperture.value=aperture;uniforms.shutter.value=known?shutter:0;uniforms.fade.value=fade;uniforms.flash.value=flash;
      uniforms.toClip.value.copy(known?before:now);uniforms.toWorld.value.copy(now).invert();before.copy(now);known=true;
      const old=renderer.autoClear,tone=renderer.toneMapping;renderer.autoClear=false;renderer.toneMapping=THREE.NoToneMapping;renderer.render(stage,flat);renderer.autoClear=old;renderer.toneMapping=tone;
    }};
}
