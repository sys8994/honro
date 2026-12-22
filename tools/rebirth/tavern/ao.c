/* Small BVH ambient-occlusion tracer for per-vertex AO. */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <omp.h>
typedef struct{float lo[3],hi[3];int a,n;}Node; /* n>0 leaf: tris a..a+n, else children a,a+1 */
static Node*N_;static int nn;static const float*T;static int*ix;static float*cen;
static void box(Node*o,int a,int n){for(int k=0;k<3;k++){o->lo[k]=1e30f;o->hi[k]=-1e30f;}for(int i=a;i<a+n;i++){const float*t=T+9*ix[i];for(int v=0;v<3;v++)for(int k=0;k<3;k++){float x=t[3*v+k];if(x<o->lo[k])o->lo[k]=x;if(x>o->hi[k])o->hi[k]=x;}}}
static void build(int id,int a,int n){Node*o=N_+id;box(o,a,n);o->a=a;o->n=n;if(n<=6)return;
 float lo[3]={1e30f,1e30f,1e30f},hi[3]={-1e30f,-1e30f,-1e30f};for(int i=a;i<a+n;i++)for(int k=0;k<3;k++){float c=cen[3*ix[i]+k];if(c<lo[k])lo[k]=c;if(c>hi[k])hi[k]=c;}
 int ax=0;for(int k=1;k<3;k++)if(hi[k]-lo[k]>hi[ax]-lo[ax])ax=k;float m=.5f*(lo[ax]+hi[ax]);int i=a,j=a+n-1;
 while(i<=j){if(cen[3*ix[i]+ax]<m)i++;else{int t=ix[i];ix[i]=ix[j];ix[j]=t;j--;}}int l=i-a;if(l==0||l==n)l=n/2;
 int c=nn;nn+=2;o->a=c;o->n=0;build(c,a,l);build(c+1,a+l,n-l);}
static float nearest(const float*p,const float*d,float tm,int*who){float id[3]={1/d[0],1/d[1],1/d[2]};int st[64],s=0;st[s++]=0;float best=tm;
 while(s){Node*o=N_+st[--s];float t0=0,t1=best;for(int k=0;k<3;k++){float a=(o->lo[k]-p[k])*id[k],b=(o->hi[k]-p[k])*id[k];if(a>b){float q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;}if(t0>t1)continue;
  if(!o->n){st[s++]=o->a;st[s++]=o->a+1;continue;}
  for(int i=o->a;i<o->a+o->n;i++){const float*t=T+9*ix[i];float e1[3],e2[3],q[3],r[3],w[3];for(int k=0;k<3;k++){e1[k]=t[3+k]-t[k];e2[k]=t[6+k]-t[k];w[k]=p[k]-t[k];}
   r[0]=d[1]*e2[2]-d[2]*e2[1];r[1]=d[2]*e2[0]-d[0]*e2[2];r[2]=d[0]*e2[1]-d[1]*e2[0];float det=e1[0]*r[0]+e1[1]*r[1]+e1[2]*r[2];if(fabsf(det)<1e-12f)continue;det=1/det;
   float u=(w[0]*r[0]+w[1]*r[1]+w[2]*r[2])*det;if(u<0||u>1)continue;q[0]=w[1]*e1[2]-w[2]*e1[1];q[1]=w[2]*e1[0]-w[0]*e1[2];q[2]=w[0]*e1[1]-w[1]*e1[0];
   float v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*det;if(v<0||u+v>1)continue;float h=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*det;if(h>1e-4f&&h<best){best=h;*who=ix[i];}}}
 return best;}
static float hit(const float*p,const float*d,float tm){int w;return nearest(p,d,tm,&w);}
void ao(int nt,const float*tri,int nv,const float*P,const float*Nr,int rays,float dist,float eps,float*out,int thr){
 T=tri;ix=malloc(nt*4);cen=malloc(nt*12);N_=malloc(sizeof(Node)*(2*nt+2));for(int i=0;i<nt;i++){ix[i]=i;for(int k=0;k<3;k++)cen[3*i+k]=(tri[9*i+k]+tri[9*i+3+k]+tri[9*i+6+k])/3;}nn=1;build(0,0,nt);
 omp_set_num_threads(thr);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nv;i++){const float*n=Nr+3*i;float a[3]={fabsf(n[0])>.9f?0:1.f,fabsf(n[0])>.9f?1.f:0,0},t[3],b[3];
  t[0]=a[1]*n[2]-a[2]*n[1];t[1]=a[2]*n[0]-a[0]*n[2];t[2]=a[0]*n[1]-a[1]*n[0];float l=1/sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]+1e-12f);for(int k=0;k<3;k++)t[k]*=l;
  b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];float p[3];for(int k=0;k<3;k++)p[k]=P[3*i+k]+n[k]*eps;
  float rot=(i*0.61803398f);rot-=floorf(rot);float occ=0;
  for(int r=0;r<rays;r++){float u=(r+.5f)/rays,ph=6.2831853f*(r*0.7548777f+rot),sr=sqrtf(u),cz=sqrtf(1-u);float d[3];for(int k=0;k<3;k++)d[k]=t[k]*sr*cosf(ph)+b[k]*sr*sinf(ph)+n[k]*cz+1e-6f;
   float h=hit(p,d,dist);if(h<dist)occ+=1-h/dist*.85f;}
  out[i]=1-occ/rays;}
 free(ix);free(cen);free(N_);}
/* Light of a small flame: irradiance (n·l / d²) with soft shadows from a sphere of radius rad. */
void lamp(int nt,const float*tri,int nv,const float*P,const float*Nr,const float*L,float rad,int rays,float eps,float*out,int thr){
 T=tri;ix=malloc(nt*4);cen=malloc(nt*12);N_=malloc(sizeof(Node)*(2*nt+2));for(int i=0;i<nt;i++){ix[i]=i;for(int k=0;k<3;k++)cen[3*i+k]=(tri[9*i+k]+tri[9*i+3+k]+tri[9*i+6+k])/3;}nn=1;build(0,0,nt);
 omp_set_num_threads(thr);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nv;i++){const float*n=Nr+3*i;float p[3],sum=0;for(int k=0;k<3;k++)p[k]=P[3*i+k]+n[k]*eps;float rot=i*0.61803398f;rot-=floorf(rot);
  for(int r=0;r<rays;r++){float z=1-2*(r+.5f)/rays,s=sqrtf(1-z*z),ph=2.3999632f*r+6.2831853f*rot,d[3]={L[0]+rad*s*cosf(ph)-p[0],L[1]+rad*s*sinf(ph)-p[1],L[2]+rad*z-p[2]};float l=sqrtf(d[0]*d[0]+d[1]*d[1]+d[2]*d[2])+1e-6f;for(int k=0;k<3;k++)d[k]=d[k]/l+1e-7f;
   float c=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];if(c<=0)continue;if(hit(p,d,l)<l*.999f)continue;sum+=c/(l*l);}
  out[i]=sum/rays;}
 free(ix);free(cen);free(N_);}
/* 1 if any ray of the hemisphere travels reach metres without a hit, else 0. */
static int blocked(const float*p,const float*d,float tm){float id[3]={1/d[0],1/d[1],1/d[2]};int st[64],s=0;st[s++]=0;
 while(s){Node*o=N_+st[--s];float t0=0,t1=tm;for(int k=0;k<3;k++){float a=(o->lo[k]-p[k])*id[k],b=(o->hi[k]-p[k])*id[k];if(a>b){float q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;}if(t0>t1)continue;
  if(!o->n){st[s++]=o->a;st[s++]=o->a+1;continue;}
  for(int i=o->a;i<o->a+o->n;i++){const float*t=T+9*ix[i];float e1[3],e2[3],q[3],r[3],w[3];for(int k=0;k<3;k++){e1[k]=t[3+k]-t[k];e2[k]=t[6+k]-t[k];w[k]=p[k]-t[k];}
   r[0]=d[1]*e2[2]-d[2]*e2[1];r[1]=d[2]*e2[0]-d[0]*e2[2];r[2]=d[0]*e2[1]-d[1]*e2[0];float det=e1[0]*r[0]+e1[1]*r[1]+e1[2]*r[2];if(fabsf(det)<1e-14f)continue;det=1/det;
   float u=(w[0]*r[0]+w[1]*r[1]+w[2]*r[2])*det;if(u<0||u>1)continue;q[0]=w[1]*e1[2]-w[2]*e1[1];q[1]=w[2]*e1[0]-w[0]*e1[2];q[2]=w[0]*e1[1]-w[1]*e1[0];
   float v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*det;if(v<0||u+v>1)continue;float h=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*det;if(h>1e-5f&&h<tm)return 1;}}
 return 0;}
void outlook(int nt,const float*tri,int nv,const float*P,const float*Nr,int rays,float reach,float eps,float*out,int thr){
 T=tri;ix=malloc(nt*4);cen=malloc(nt*12);N_=malloc(sizeof(Node)*(2*nt+2));for(int i=0;i<nt;i++){ix[i]=i;for(int k=0;k<3;k++)cen[3*i+k]=(tri[9*i+k]+tri[9*i+3+k]+tri[9*i+6+k])/3;}nn=1;build(0,0,nt);
 omp_set_num_threads(thr);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nv;i++){const float*n=Nr+3*i;float a[3]={fabsf(n[0])>.9f?0:1.f,fabsf(n[0])>.9f?1.f:0,0},t[3],b[3];
  t[0]=a[1]*n[2]-a[2]*n[1];t[1]=a[2]*n[0]-a[0]*n[2];t[2]=a[0]*n[1]-a[1]*n[0];float l=1/sqrtf(t[0]*t[0]+t[1]*t[1]+t[2]*t[2]+1e-12f);for(int k=0;k<3;k++)t[k]*=l;
  b[0]=n[1]*t[2]-n[2]*t[1];b[1]=n[2]*t[0]-n[0]*t[2];b[2]=n[0]*t[1]-n[1]*t[0];float p[3];for(int k=0;k<3;k++)p[k]=P[3*i+k]+n[k]*eps;
  float rot=i*0.61803398f;rot-=floorf(rot);out[i]=0;
  for(int r=0;r<rays;r++){float u=(r+.5f)/rays,ph=6.2831853f*(r*0.7548777f+rot),sr=sqrtf(u),cz=sqrtf(1-u);float d[3];for(int k=0;k<3;k++)d[k]=t[k]*sr*cosf(ph)+b[k]*sr*sinf(ph)+n[k]*cz+1e-6f;
   if(!blocked(p,d,reach)){out[i]=1;break;}}}
 free(ix);free(cen);free(N_);}
/* Shadow casters. The engine draws shadows with the faces turned away from the light, so a hidden face can still be the one that stops the sun.
   P, Nr: points that can be seen. From each, look towards the light: if something is in the way but no face with keep[]=1 would cast its shadow, the nearest
   face in the way is kept as well. dirs: nd directions to the sun, every point tries `per` of them; fire: a point light. */
static int cast(const float*p,const float*d,float tm,float near,const float*keep){float id[3]={1/d[0],1/d[1],1/d[2]};int st[64],s=0;st[s++]=0;
 while(s){Node*o=N_+st[--s];float t0=0,t1=tm;for(int k=0;k<3;k++){float a=(o->lo[k]-p[k])*id[k],b=(o->hi[k]-p[k])*id[k];if(a>b){float q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;}if(t0>t1)continue;
  if(!o->n){st[s++]=o->a;st[s++]=o->a+1;continue;}
  for(int i=o->a;i<o->a+o->n;i++){if(keep[ix[i]]<=0)continue;const float*t=T+9*ix[i];float e1[3],e2[3],q[3],r[3],w[3];for(int k=0;k<3;k++){e1[k]=t[3+k]-t[k];e2[k]=t[6+k]-t[k];w[k]=p[k]-t[k];}
   r[0]=d[1]*e2[2]-d[2]*e2[1];r[1]=d[2]*e2[0]-d[0]*e2[2];r[2]=d[0]*e2[1]-d[1]*e2[0];float det=e1[0]*r[0]+e1[1]*r[1]+e1[2]*r[2];if(det<1e-14f)continue;det=1/det;
   float u=(w[0]*r[0]+w[1]*r[1]+w[2]*r[2])*det;if(u<0||u>1)continue;q[0]=w[1]*e1[2]-w[2]*e1[1];q[1]=w[2]*e1[0]-w[0]*e1[2];q[2]=w[0]*e1[1]-w[1]*e1[0];
   float v=(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])*det;if(v<0||u+v>1)continue;float h=(e2[0]*q[0]+e2[1]*q[1]+e2[2]*q[2])*det;if(h>near&&h<tm)return 1;}}
 return 0;}
void casters(int nt,const float*tri,float*keep,int nv,const float*P,const float*Nr,int nd,const float*dirs,int per,const float*fire,float near,float eps,int thr){
 T=tri;ix=malloc(nt*4);cen=malloc(nt*12);N_=malloc(sizeof(Node)*(2*nt+2));for(int i=0;i<nt;i++){ix[i]=i;for(int k=0;k<3;k++)cen[3*i+k]=(tri[9*i+k]+tri[9*i+3+k]+tri[9*i+6+k])/3;}nn=1;build(0,0,nt);
 omp_set_num_threads(thr);
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nv;i++){const float*n=Nr+3*i;float p[3],f[3];for(int k=0;k<3;k++){p[k]=P[3*i+k]+n[k]*eps;f[k]=fire[k]-p[k];}float l=sqrtf(f[0]*f[0]+f[1]*f[1]+f[2]*f[2]+1e-12f);for(int k=0;k<3;k++)f[k]=f[k]/l+1e-7f;
  for(int r=0;r<=per;r++){const float*d=r<per?dirs+3*((i*7+r*(nd/per))%nd):f;float tm=r<per?14.f:l-.45f;if(n[0]*d[0]+n[1]*d[1]+n[2]*d[2]<.05f||tm<.1f)continue;
   if(cast(p,d,tm,near,keep))continue;int w=-1;float h=nearest(p,d,tm,&w);if(w>=0&&h>near)keep[w]=1;}}
 free(ix);free(cen);free(N_);}
