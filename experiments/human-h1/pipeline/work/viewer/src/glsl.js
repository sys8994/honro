// Shaders. World units are metres, light values are the ones of the offline rig, so the numbers below are physical and not tuned per scene.
const common = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;
#define NL 5
#define PI 3.14159265
uniform vec3 uLP[NL]; uniform vec3 uLX[NL]; uniform vec3 uLY[NL]; uniform vec3 uLN[NL]; uniform vec3 uLC[NL]; uniform vec2 uLT[NL]; // LT: 1 = area, equal area radius
uniform vec3 uR0, uR1, uR2; uniform float uRm; uniform float uExp; uniform float uClay; uniform float uSeed;
uniform sampler3D uLut; uniform vec3 uLutP; uniform vec3 uCam;
vec3 env(float z){ float x = z*.5+.5; return x < uRm ? mix(uR0,uR1,x/uRm) : mix(uR1,uR2,(x-uRm)/(1.-uRm)); }
vec3 envB(float z, float s){ return (env(clamp(z-s,-1.,1.)) + 2.*env(z) + env(clamp(z+s,-1.,1.)))*.25; }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float hash1(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
// scene linear -> display values through the same view transform as the offline renders
vec3 tone(vec3 c){
  c = max(c*uExp, 1e-7); vec3 i = clamp((log2(c)-uLutP.y)*uLutP.z, 0., 1.)*(uLutP.x-1.);
  vec3 o = texture(uLut, (i+.5)/uLutP.x).rgb;
  return o + (hash(gl_FragCoord.xy + uSeed*17.)-.5)/255.;
}
float ggxD(float a, float nh){ float a2 = a*a, d = nh*nh*(a2-1.)+1.; return a2/(PI*d*d); }
float ggxV(float a, float nl, float nv){ float a2 = a*a; return .5/(nl*sqrt(nv*nv*(1.-a2)+a2) + nv*sqrt(nl*nl*(1.-a2)+a2) + 1e-5); }
float schlick(float f0, float c){ float x = 1.-c; float x2 = x*x; return f0 + (1.-f0)*x2*x2*x; }
float envBrdf(float f0, float r, float nv){ vec4 q = r*vec4(-1.,-.0275,-.572,.022) + vec4(1.,.0425,1.04,-.04); float a = min(q.x*q.x, exp2(-9.28*nv))*q.x + q.y; vec2 ab = vec2(-1.04,1.04)*a + q.zw; return f0*ab.x + ab.y; }
// perpendicular irradiance of light i at P, and direction to its centre
vec3 lightE(int i, vec3 P, out vec3 L, out float d){ vec3 q = uLP[i]-P; float d2 = dot(q,q); d = sqrt(d2); L = q/d; return uLC[i]*(uLT[i].x > .5 ? max(-dot(L,uLN[i]),0.) : 1.)/d2; }
// point of the light closest to the mirror ray
vec3 closest(int i, vec3 P, vec3 R){
  vec3 c = uLP[i];
  if (uLT[i].x > .5) { float k = dot(R,uLN[i]); if (k > -1e-3) return normalize(c-P); vec3 q = P + R*(dot(c-P,uLN[i])/k) - c;
    return normalize(c + uLX[i]*clamp(dot(q,uLX[i])/dot(uLX[i],uLX[i]),-1.,1.) + uLY[i]*clamp(dot(q,uLY[i])/dot(uLY[i],uLY[i]),-1.,1.) - P); }
  vec3 l = c-P, q = dot(l,R)*R - l; return normalize(l + q*clamp(uLT[i].y/max(length(q),1e-5),0.,1.));
}
float lobe(float a, float w, vec3 N, vec3 V, vec3 L, float nv){ vec3 H = normalize(L+V); float nl = max(dot(N,L),0.), b = min(1., a + w); return nl*ggxD(b,max(dot(N,H),0.))*ggxV(b,nl,nv); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
`;
const vs = /* glsl */`precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam;
float hash1(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
`;
export const skinV = vs + /* glsl */`
in vec3 position; in vec2 oct; in vec2 uvq; in float wet; uniform vec2 uBox; out vec3 vP; out vec3 vN; out vec2 vUv; out float vWet;
void main(){ vP = uBox.x + position*uBox.y; vec3 n = vec3(oct, 1.-abs(oct.x)-abs(oct.y)); float t = max(-n.z,0.); n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t); vN = normalize(n); vUv = uvq; vWet = wet; gl_Position = uVP*vec4(vP,1.); }`;
export const skinF = common + /* glsl */`
in vec3 vP; in vec3 vN; in vec2 vUv; in float vWet; out vec4 o;
uniform sampler2D uAlb, uLm, uVis, uBump, uMicro; uniform sampler2D uAlbF, uBumpF; uniform vec4 uWin; uniform float uSlopeF;   // full resolution window over the face, uWin.w = 0 when absent
uniform float uEmax, uSlope, uMicroAmt;
float vis(int i){ vec2 u = vec2(vUv.x,1.-vUv.y); u = clamp(u,.002,.998); float a = texture(uVis, vec2((u.x+float(i%3))/3., (u.y+float(i/3))/2.)).r; return a*a; }
vec3 bend(vec3 N, vec3 g){ return normalize(N-g); }
void main(){
  vec3 N = normalize(vN), V = normalize(uCam-vP); if (!gl_FrontFacing) N = -N; vec2 st = vec2(vUv.x,1.-vUv.y);
  vec4 b = texture(uBump,st); vec2 h = (b.rg*255.-128.)/127.; h *= abs(h)*uSlope;                        // dh/du, dh/dv in metres
  vec2 wq = (st-uWin.xy)*uWin.z; vec2 we = min(wq,1.-wq); float win = uWin.w*smoothstep(0.,.04,min(we.x,we.y));
  vec2 wx_ = dFdx(st)*uWin.z, wy_ = dFdy(st)*uWin.z; if (win > 0.) { vec4 b2 = textureGrad(uBumpF,wq,wx_,wy_); vec2 h2 = (b2.rg*255.-128.)/127.; h = mix(h, h2*abs(h2)*uSlopeF, win); b.b = mix(b.b,b2.b,win); }
  vec2 mu = texture(uMicro,st*37.).rg*2.-1.; mu += .6*(texture(uMicro,st.yx*83.+.37).rg*2.-1.); h += mu*uMicroAmt;
  vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 r1 = cross(dy,N), r2 = cross(N,dx); float det = dot(dx,r1); det = abs(det) < 1e-16 ? 1e-16 : det;
  vec3 g = ((h.x*ux.x+h.y*ux.y)*r1 + (h.x*uy.x+h.y*uy.y)*r2)/det; float gl = length(g); g *= min(1., .9/max(gl,1e-5));
  if (vWet > 0.) g *= 1.-.8*vWet;
  vec3 Nd = bend(N,g); float nv = max(dot(Nd,V),.03); if (dot(Nd,V) < .03) { Nd = normalize(Nd + V*(.03-dot(Nd,V))); }
  vec3 e = texture(uLm,st).rgb; if (uClay > .5) e = e.rrr; e = e*e*uEmax; e = mix(e, vec3(lum(e))*vec3(1.12,.98,.9), .75*vWet); vec3 R = reflect(-V,Nd); float ao = vis(5);
  float rough = mix(clamp(b.b,.2,.9),.16,vWet); if (uClay > .5) rough = .58;
  float a1 = rough*rough, a2 = .078, f0 = uClay > .5 ? .028 : .030, fc = mix(.12,.5,vWet);
  // pore scale shading of the diffused light: blue follows the detail normal, red mostly the smooth one
  vec3 Nr = bend(N,g*.45), Ng = bend(N,g*.80), Nb = bend(N,g*.95); vec3 num = vec3(0.); float den = 0.; vec3 spec = vec3(0.);
  for (int i = 0; i < NL; i++) {
    vec3 L; float d; vec3 E = lightE(i,vP,L,d); float w = lum(E); if (w <= 0.) continue; float s = vis(i);
    float k = w*(s*.9+.02); num += k*max(vec3(dot(Nr,L),dot(Ng,L),dot(Nb,L)),0.); den += k*max(dot(N,L),0.);
    if (s < .004) continue;
    vec3 Lr = closest(i,vP,R); float wd = uLT[i].y/(2.*d); vec3 H = normalize(Lr+V); float vh = max(dot(V,H),0.);
    float n1 = a1/(a1+wd), sp = schlick(f0,vh)*lobe(a1,0.,Nd,V,Lr,nv)*n1*n1;
    if (uClay < .5) { float n2 = a2/(a2+wd); sp = sp*(1.-fc*.05) + fc*schlick(.028,vh)*lobe(a2,0.,Nd,V,Lr,nv)*n2*n2; }
    spec += E*s*sp;
  }
  float amb = lum(e)*PI*.35; vec3 det3 = clamp((num+amb)/(den+amb), .25, 2.2);
  vec3 alb = uClay > .5 ? vec3(.36,.345,.33) : win > 0. ? mix(texture(uAlb,st).rgb, textureGrad(uAlbF,wq,wx_,wy_).rgb, win) : texture(uAlb,st).rgb;
  float so = clamp(pow(nv+ao, exp2(-16.*a1-1.)) - 1. + ao, 0., 1.);
  spec += envB(R.z,.7*rough)*so*(envBrdf(f0,rough,nv) + (uClay > .5 ? 0. : fc*envBrdf(.028,.28,nv)));
  vec3 c = alb*e*det3*(uClay > .5 ? vec3(.97) : vec3(1.04,.945,.905)) + spec;   // random walk saturates the base colour slightly, measured against Cycles
  //DBG

  o = vec4(tone(c),1.);
}`;
export const eyeV = vs + /* glsl */`
in vec3 position; in vec2 oct; uniform vec2 uBox; out vec3 vP; out vec3 vN;
void main(){ vP = uBox.x + position*uBox.y; vec3 n = vec3(oct, 1.-abs(oct.x)-abs(oct.y)); float t = max(-n.z,0.); n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t); vN = normalize(n); gl_Position = uVP*vec4(vP,1.); }`;
export const eyeF = common + /* glsl */`
in vec3 vP; in vec3 vN; out vec4 o;
uniform sampler2D uEye, uES, uEV; uniform vec3 uC; uniform float uSide, uEyeMax, uIris, uCrop;
vec2 pl(vec2 q){ return vec2(q.x/.034+.5, .5-q.y/.034); }
vec2 at(vec2 u, float r){ return vec2((clamp(u.x,.02,.98)+uSide)*.5, clamp(u.y,.02,.98)); }
float ev(vec2 u, int i){ vec2 q = at(u,0.); return texture(uEV, vec2((q.x+float(i%3))/3.,(q.y+float(i/3))/2.)).r; }
void main(){
  vec3 N = normalize(vN), V = normalize(uCam-vP); vec2 q0 = vP.xz-uC.xz; float r = length(q0);
  // the film of tears is never perfectly smooth
  vec2 wq = q0*900.; N = normalize(N + .010*vec3(sin(wq.x*1.7+sin(wq.y*2.1)),0.,sin(wq.y*1.9+sin(wq.x*1.3+2.)))*smoothstep(.0055,.0075,r));
  float inside = smoothstep(.0068,.0056,r); vec2 q = q0;
  if (inside > 0.) { vec3 T = refract(-V,N,1./1.336); float t = (uIris-vP.y)/max(T.y,.12); q = mix(q0, vP.xz + T.xz*t - uC.xz, inside); }   // iris plane behind the refracting cornea
  vec2 u = pl(q); vec3 col = uClay > .5 ? vec3(.36,.345,.33) : texture(uEye, (u-uCrop)/(1.-2.*uCrop)).rgb;
  float ri = length(q); vec3 e = texture(uES, at(u,0.)).rgb; e = e*e*uEyeMax; vec3 e0 = texture(uES, at(pl(q0),0.)).rgb; e0 = e0*e0*uEyeMax; e = mix(e0, e, .6*inside);
  vec3 c = col*e*.965; vec2 u0 = pl(q0);
  if (uClay < .5) {
    float nv = max(dot(N,V),.02), F = schlick(.025,nv); vec3 R = reflect(-V,N); float ao = ev(u0,5);
    vec3 sp = envB(R.z,.05)*mix(1.,ao,.3)*2.; c *= 1.-F;
    for (int i = 0; i < NL; i++) {
      if (lum(uLC[i]) <= 0.) continue; float s = ev(u0,i); if (s < .005) continue;
      if (uLT[i].x > .5) { float k = dot(R,uLN[i]); if (k > -.02) continue; vec3 p = vP + R*(dot(uLP[i]-vP,uLN[i])/k) - uLP[i]; vec2 m = abs(vec2(dot(p,uLX[i])/dot(uLX[i],uLX[i]), dot(p,uLY[i])/dot(uLY[i],uLY[i])));
        float w = .10 + 2.*fwidth(m.x+m.y); w = min(w,.5); vec2 z = smoothstep(1.+w*.5,1.-w*.5,m); sp += uLC[i]/(4.*length(uLX[i])*length(uLY[i]))*z.x*z.y*smoothstep(.0,.22,s); }
      else { vec3 l = uLP[i]-vP; float d = length(l), ang = acos(clamp(dot(R,l/d),-1.,1.)), sz = asin(min(uLT[i].y/d,.99)); float w = .02+1.5*fwidth(ang); sp += uLC[i]/(PI*uLT[i].y*uLT[i].y)*smoothstep(sz+w,sz-w,ang)*smoothstep(.0,.22,s); }
    }
    c += F*sp;
  }
  o = vec4(tone(c),1.);
}`;
export const hairV = vs + /* glsl */`
precision highp usampler2D;
in vec3 position; uniform usampler2D uPos; uniform sampler2D uV0, uV1; uniform int uK, uW; uniform vec3 uLo; uniform float uStep, uRmax, uWide, uPix, uMin, uTip;
out vec3 vP; out vec3 vT; out float vA; flat out float vR; out vec4 vVa; out vec2 vVb; out float vS;
ivec2 tx(int i){ return ivec2(i%uW, i/uW); }
void main(){
  int b = gl_InstanceID*uK; float f = position.x*float(uK-1); int k = min(int(f),uK-2); float t = f-float(k);
  vec4 b1 = vec4(texelFetch(uPos,tx(b+k),0)), b2 = vec4(texelFetch(uPos,tx(b+k+1),0)); vec3 p1 = b1.xyz, p2 = b2.xyz;
  vec3 p0 = k > 0 ? vec3(texelFetch(uPos,tx(b+k-1),0).xyz) : 2.*p1-p2, p3 = k < uK-2 ? vec3(texelFetch(uPos,tx(b+k+2),0).xyz) : 2.*p2-p1;
  vec3 A = 3.*p1-p0-3.*p2+p3, B = 2.*p0-5.*p1+4.*p2-p3, C = p2-p0; vec3 P = uLo + uStep*(p1 + .5*t*(C + t*(B + t*A))); vec3 T = C + t*(2.*B + 3.*t*A);
  vT = normalize(T + vec3(1e-6)); vec3 V = uCam-P; float d = length(V); vec3 S = cross(vT,V); S /= max(length(S),1e-6);
  float r = mix(b1.w,b2.w,t)/65535.*uRmax*uWide, px = d*uPix, w = 2.*r/px; vA = min(1.,w/uMin); r = max(r,.5*uMin*px);
  P += S*position.y*r; vP = P; vS = position.y; vR = hash1(float(gl_InstanceID)+uTip*977.);
  vVa = mix(texelFetch(uV0,tx(b+k),0),texelFetch(uV0,tx(b+k+1),0),t); vVb = mix(texelFetch(uV1,tx(b+k),0).rg,texelFetch(uV1,tx(b+k+1),0).rg,t);
  gl_Position = uVP*vec4(P,1.);
}`;
export const hairF = common + /* glsl */`
in vec3 vP; in vec3 vT; in float vA; flat in float vR; in vec4 vVa; in vec2 vVb; in float vS; out vec4 o;
uniform float uDark, uVar, uKind, uNoise, uAl;   // uVar = longitudinal variance of the reflection lobe
float ga(float x, float v){ return exp(-.5*x*x/v)/sqrt(2.*PI*v); }
void main(){
  float a = vA*uAl + (hash(gl_FragCoord.xy*1.37 + vR*91. + uSeed*7.13)-.5)*uNoise; if (a < .125) discard;
  vec3 T = normalize(vT), V = normalize(uCam-vP); float sv = dot(T,V), cv = sqrt(max(1.-sv*sv,1e-4)); float ao = vVb.y; vec3 c = vec3(0.);
  if (uClay > .5) {
    for (int i = 0; i < NL; i++) { vec3 L; float d; vec3 E = lightE(i,vP,L,d); float s = i < 4 ? vVa[i] : vVb.x; float sl = dot(T,L); c += E*s*sqrt(max(1.-sl*sl,0.))*(.35+.65*clamp(.5+.5*dot(L,V),0.,1.)); }
    c = vec3(.36,.345,.33)*(c*.55/PI + env(.3)*ao); o = vec4(tone(c),a); return;
  }
  float u = vR; vec3 base = u < .55 ? mix(vec3(.0055,.0058,.0070),vec3(.0120,.0122,.0142),u/.55) : u < .86 ? mix(vec3(.0120,.0122,.0142),vec3(.0200,.0195,.0205),(u-.55)/.31) : mix(vec3(.0200,.0195,.0205),vec3(.0340,.0270,.0230),(u-.86)/.14);
  if (uKind > .5) base = vec3(.30,.20,.13);                                              // vellus
  vec3 sg = log(max(base*uDark,1e-4))/5.83; sg *= sg; vec3 Ta = exp(-sg*1.7/max(.35,cv)); float rv = hash1(u*733.)*.5+.75; float vr = uVar*rv*rv;
  for (int i = 0; i < NL; i++) {
    vec3 L; float d; vec3 E = lightE(i,vP,L,d); float s = i < 4 ? vVa[i] : vVb.x; if (s <= .002 || lum(E) <= 0.) continue;
    float sl = dot(T,L), cl = sqrt(max(1.-sl*sl,1e-4)), cp = clamp(dot(L-sl*T,V-sv*T)/(cl*cv),-1.,1.), x = sl+sv, ls = .30*uLT[i].y/d; ls *= ls;
    float F = schlick(.0465,sqrt(clamp(.5+.5*dot(L,V),0.,1.))), R = ga(x+.055,vr+ls)*.25*sqrt(.5+.5*cp)*F;
    float ph = PI-acos(cp), tt = ga(x-.03,.25*vr+ls+.004)*.8*exp(-2.*ph*ph)*(1.-F)*(1.-F); float trt = ga(x-.09,4.*vr+ls)*.16*(1.-F)*(1.-F)*.06;
    c += E*(s*R + pow(s,.7)*(1.6*tt*Ta + trt*Ta*Ta));        // dark fibres still pass some light on to the next ones
  }
  if (uKind > .5) { for (int i = 0; i < NL; i++) { vec3 L; float d; vec3 E = lightE(i,vP,L,d); float s = i < 4 ? vVa[i] : vVb.x, sl = dot(T,L); c += E*s*base*.22*sqrt(max(1.-sl*sl,0.)); } c += env(.2)*ao*base*.8; }
  c += ao*(env(clamp(V.z*.5+.25,-1.,1.))*.085 + env(-V.z*.6)*Ta*.16*ao);
  o = vec4(tone(c),a);
}`;
export const clothV = vs + /* glsl */`
in vec3 position; in vec2 oct; in vec2 uvq; in vec2 uv2q; in vec4 col; in vec3 aS; in vec3 aVa; in vec3 aVb; uniform vec2 uBox; uniform vec2 uUv;
out vec3 vP; out vec3 vN; out vec2 vUv; out vec2 vU2; out vec4 vC; out vec3 vE; out vec3 vVa; out vec3 vVb;
void main(){ vP = uBox.x + position*uBox.y; vec3 n = vec3(oct, 1.-abs(oct.x)-abs(oct.y)); float t = max(-n.z,0.); n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t); vN = normalize(n); vUv = uvq*uUv.x; vU2 = uv2q*uUv.y; vC = vec4(col.rgb*col.rgb, col.a*2.55); vE = aS; vVa = aVa*17.; vVb = aVb*17.; gl_Position = uVP*vec4(vP,1.); }`;
export const clothF = common + /* glsl */`
in vec3 vP; in vec3 vN; in vec2 vUv; in vec2 vU2; in vec4 vC; in vec3 vE; in vec3 vVa; in vec3 vVb; out vec4 o;
uniform sampler2D uWeave, uCrease; uniform float uClothMax, uTile, uKind;   // kind 0 green, 1 white, 2 leather, 3 thread, 4 base
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17; }
float leaH(vec2 p){ float a = vn(p*900.)*.5+vn(p*430.+9.)*.5; return a*.00010 + fb(p*26.)*.0007 - .00018*pow(1.-abs(vn(vec2(p.x*300.,p.y*45.))-.5)*2.,10.); }
void main(){
  vec3 N = normalize(vN), V = normalize(uCam-vP); if (!gl_FrontFacing) N = -N; vec3 col = vC.rgb; vec2 h = vec2(0.); float rough = .8, f0 = .018, sheen = 0.; vec3 sc = vec3(1.);
  if (uKind < 1.5) {
    vec2 w = vUv/uTile + .045*(vec2(vn(vUv*30.),vn(vUv*30.+19.))-.5); vec2 e = vec2(1./1024.,0.); vec2 a = vec2(.5,1.); w = fract(w); vec2 dxw = dFdx(vUv/uTile), dyw = dFdy(vUv/uTile);
    #define WV(q) textureGrad(uWeave, vec2(clamp(fract((q).x),.0007,.9993)*.5,(q).y), dxw*vec2(.5,1.), dyw*vec2(.5,1.)).r
    #define WT(q) textureGrad(uWeave, vec2(clamp(fract((q).x),.0007,.9993)*.5+.5,(q).y), dxw*vec2(.5,1.), dyw*vec2(.5,1.)).r
    float amp = uKind < .5 ? .00020 : .00016, t = WT(w), gap = uKind < .5 ? .45 : .22, va = uKind < .5 ? .08 : .045;
    h = vec2(WV(w+e.xy)-WV(w-e.xy), WV(w+e.yx)-WV(w-e.yx))*amp/(2.*e.x*uTile);
    vec2 cu = vUv*3.1; float ce = 1./512.; float camp = (uKind < .5 ? .0011 : .0005)*3.1; h += vec2(texture(uCrease,cu+vec2(ce,0.)).r-texture(uCrease,cu-vec2(ce,0.)).r, texture(uCrease,cu+vec2(0.,ce)).r-texture(uCrease,cu-vec2(0.,ce)).r)*camp/(2.*ce);
    float k = mix(1.-gap,1.+gap*.55,clamp((t-.05)/.70,0.,1.)); k *= 1.+va*(2.*fb(vUv*9.)-1.)*1.6; k *= 1.+va*.6*(2.*fb(vUv*42.)-1.)*1.6; k *= 1.+va*.45*(2.*vn(vUv*vec2(760.,22.))-1.) + va*.45*(2.*vn(vUv*vec2(26.,760.)+5.)-1.);
    col *= k*(uKind < .5 ? .97 : .92); col *= mix(vec3(1.), uKind < .5 ? vec3(1.05,.985,.90) : vec3(1.015,.997,.965), smoothstep(.35,.7,fb(vUv*17.))); rough = uKind < .5 ? .84 : .80; sheen = uKind < .5 ? .28 : .12; sc = uKind < .5 ? vec3(.74,.76,.70) : vec3(1.,.97,.92);
  } else if (uKind < 2.5) {
    float big = fb(vUv*26.), fine = fb(vUv*260.), edge = vU2.x, wear = clamp(edge*mix(.25,1.,smoothstep(.35,.65,big)) + .3*smoothstep(.55,.75,big),0.,1.), gr = .5*vn(vUv*900.)+.5*vn(vUv*430.);
    col = mix(vec3(.050,.0215,.0115),vec3(.108,.048,.026),smoothstep(.3,.7,big)); col = mix(col,vec3(.215,.112,.064),wear); col = mix(col,vec3(.030,.013,.008),.5*(1.-smoothstep(.25,.6,gr))); col = mix(col,vec3(.24,.14,.085),.10*smoothstep(.70,.80,vn(vUv*vec2(40.,900.))));
    rough = mix(.34,.54,smoothstep(.3,.7,big))+.12*wear+.2*(fine-.5); f0 = .046; col *= 1.12; float fw = max(length(fwidth(vUv)),1e-6); float ee = max(.00025,fw); h = vec2(leaH(vUv+vec2(ee,0.))-leaH(vUv-vec2(ee,0.)),leaH(vUv+vec2(0.,ee))-leaH(vUv-vec2(0.,ee)))/(2.*ee)*smoothstep(.0012,.0002,fw);
  } else if (uKind < 3.5) { rough = .7; f0 = .024; sheen = .3; sc = vec3(.8); col *= .75+.5*smoothstep(-.6,.6,sin((vU2.y*9.+vU2.x*900.)*2.)); }
  vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vUv), uy = dFdy(vUv); vec3 r1 = cross(dy,N), r2 = cross(N,dx); float det = dot(dx,r1); det = abs(det) < 1e-16 ? 1e-16 : det;
  // uv are metres on the cloth, so grad(uv) is close to orthonormal
  vec3 g = ((h.x*ux.x+h.y*ux.y)*r1 + (h.x*uy.x+h.y*uy.y)*r2)/det; float gl = length(g); g *= min(1.,.8/max(gl,1e-5)); vec3 Nd = normalize(N-g); float nv = max(dot(Nd,V),.05);
  vec3 e = vE*vE*uClothMax; float ao = vVb.z, num = 0., den = 0.; vec3 spec = vec3(0.), R = reflect(-V,Nd); if (uClay > .5) { col = vec3(.36,.345,.33); rough = .58; f0 = .028; sheen = 0.; } float a1 = rough*rough;
  for (int i = 0; i < NL; i++) { vec3 L; float d; vec3 E = lightE(i,vP,L,d); float w = lum(E); if (w <= 0.) continue; float s = i < 3 ? vVa[i] : vVb[i-3]; float k = w*(s*.9+.02); num += k*max(dot(Nd,L),0.); den += k*max(dot(N,L),0.); vec3 Lr = closest(i,vP,R); float wd = uLT[i].y/(2.*d), n1 = a1/(a1+wd); spec += E*s*schlick(f0,max(dot(V,normalize(Lr+V)),0.))*lobe(a1,0.,Nd,V,Lr,nv)*n1*n1; }
  float amb = lum(e)*PI*.3; e *= clamp((num+amb)/(den+amb),.2,2.4); spec += envB(R.z,.6)*ao*envBrdf(f0,rough,nv);
  float sh = sheen*(.04+.55*pow(1.-nv,4.)); o = vec4(tone(col*e*(1.-sh) + sc*sh*e + spec),1.);
}`;
export const quadV = `precision highp float; in vec3 position; out vec2 vUv; void main(){ vUv = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }`;
export const packF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D a, b, c; void main(){ o = vec4(texture(a,vUv).r, texture(b,vUv).r, texture(c,vUv).r, 1.); }`;
export const copyF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D a; uniform float w; void main(){ o = vec4(texture(a,vUv).rgb, w); }`;
export const showF = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D a; float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } void main(){ vec3 c = texture(a,vUv).rgb; o = vec4(c + (h(gl_FragCoord.xy)-.5)/255., 1.); }`;
