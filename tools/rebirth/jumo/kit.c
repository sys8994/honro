// Small native helpers for the jumo build: XPBD cloth, UV rasteriser, ray-cast ambient occlusion.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC kit.c -o kit.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <float.h>
typedef double R;
#define F3(i) (3*(size_t)(i))
static inline R dot(const R*a,const R*b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}

// ---- point hash --------------------------------------------------------------------------------------------------
typedef struct {R lo[3],h;int n[3];int*start,*item;} Hash;
static void hash_build(Hash*H,const R*p,int n,R h){
  R hi[3];for(int k=0;k<3;k++){H->lo[k]=1e9;hi[k]=-1e9;}
  for(int i=0;i<n;i++)for(int k=0;k<3;k++){R v=p[F3(i)+k];if(v<H->lo[k])H->lo[k]=v;if(v>hi[k])hi[k]=v;}
  H->h=h;for(int k=0;k<3;k++){H->n[k]=(int)((hi[k]-H->lo[k])/h)+1;if(H->n[k]>400)H->n[k]=400;}
  size_t N=(size_t)H->n[0]*H->n[1]*H->n[2];H->start=calloc(N+2,sizeof(int));H->item=malloc(sizeof(int)*(n+1));
  int*c=malloc(sizeof(int)*(n+1));
  for(int i=0;i<n;i++){int q[3];for(int k=0;k<3;k++){q[k]=(int)((p[F3(i)+k]-H->lo[k])/h);if(q[k]<0)q[k]=0;if(q[k]>=H->n[k])q[k]=H->n[k]-1;}
    c[i]=(q[0]*H->n[1]+q[1])*H->n[2]+q[2];H->start[c[i]+2]++;}
  for(size_t i=1;i<N+2;i++)H->start[i]+=H->start[i-1];
  for(int i=0;i<n;i++)H->item[H->start[c[i]+1]++]=i;
  free(c);
}
static void hash_free(Hash*H){free(H->start);free(H->item);}

// ---- cloth -------------------------------------------------------------------------------------------------------
// x,v (n,3); w inverse mass; c (m,2) pairs, L rest, a compliance, t type (0 both ways, 1 only when shorter, 2 only when longer)
// cp,cn (nc,3) collider points and outward normals, cv collider point velocity (per second); th thickness; rs self radius
void cloth_step(int n,R*x,R*v,const R*w,int m,const int*c,const R*L,const R*a,const int*t,
  int nc,const R*cp,const R*cn,const R*cv,R th,R reach,R mu,R rs,const R*rest,R dt,int sub,const R*pin,const R*g,R damp,R wmax,int iters){
  R h=dt/sub;R*p=malloc(sizeof(R)*3*n);Hash C;if(nc)hash_build(&C,cp,nc,reach);
  int*near_=malloc(sizeof(int)*(n+1)*6);
  for(int s=0;s<sub;s++){
    R kd=exp(-damp*h);
    for(int i=0;i<n;i++){
      memcpy(p+F3(i),x+F3(i),24);
      if(w[i]<=0){R f=1./(sub-s);for(int k=0;k<3;k++)x[F3(i)+k]+=(pin[F3(i)+k]-x[F3(i)+k])*f;continue;}
      R q=sqrt(dot(v+F3(i),v+F3(i)));if(q>wmax)for(int k=0;k<3;k++)v[F3(i)+k]*=wmax/q;
      for(int k=0;k<3;k++){v[F3(i)+k]=v[F3(i)+k]*kd+g[k]*h;x[F3(i)+k]+=v[F3(i)+k]*h;}
    }
    for(int it=0;it<iters;it++)
    for(int e0=0;e0<m;e0++){
      int e=(s+it)&1?m-1-e0:e0;int i=c[2*e],j=c[2*e+1];R W=w[i]+w[j];if(W<=0)continue;
      R d[3]={x[F3(i)]-x[F3(j)],x[F3(i)+1]-x[F3(j)+1],x[F3(i)+2]-x[F3(j)+2]};R l=sqrt(dot(d,d))+1e-12,C_=l-L[e];
      if(t[e]==1&&C_>0)continue;if(t[e]==2&&C_<0)continue;
      R q=-C_/(W+a[e]/(h*h))/l;
      for(int k=0;k<3;k++){x[F3(i)+k]+=w[i]*q*d[k];x[F3(j)+k]-=w[j]*q*d[k];}
    }
    if(rs>0&&s%2==1){
      Hash S;hash_build(&S,x,n,rs);R*dx=calloc(3*n,sizeof(R));int*cnt=calloc(n,sizeof(int));
      #pragma omp parallel for schedule(dynamic,512)
      for(int i=0;i<n;i++){if(w[i]<=0)continue;int q[3];for(int k=0;k<3;k++)q[k]=(int)((x[F3(i)+k]-S.lo[k])/S.h);
        for(int A=q[0]-1;A<=q[0]+1;A++)if(A>=0&&A<S.n[0])for(int B=q[1]-1;B<=q[1]+1;B++)if(B>=0&&B<S.n[1])for(int D=q[2]-1;D<=q[2]+1;D++)if(D>=0&&D<S.n[2]){
          int cell=(A*S.n[1]+B)*S.n[2]+D;for(int z=S.start[cell];z<S.start[cell+1];z++){int j=S.item[z];if(j==i)continue;
            R d[3]={x[F3(i)]-x[F3(j)],x[F3(i)+1]-x[F3(j)+1],x[F3(i)+2]-x[F3(j)+2]};R l2=dot(d,d);if(l2>=rs*rs||l2<1e-16)continue;
            R r0[3]={rest[F3(i)]-rest[F3(j)],rest[F3(i)+1]-rest[F3(j)+1],rest[F3(i)+2]-rest[F3(j)+2]};R rl=sqrt(dot(r0,r0));if(rl<rs*2.1)continue;
            R l=sqrt(l2),f=(rs-l)/l*(w[j]>0?.5:1.);for(int k=0;k<3;k++)dx[F3(i)+k]+=f*d[k];cnt[i]++;}}}
      for(int i=0;i<n;i++)if(cnt[i])for(int k=0;k<3;k++){R q=dx[F3(i)+k]/cnt[i]*1.2;x[F3(i)+k]+=q;p[F3(i)+k]+=q*.6;}
      free(dx);free(cnt);hash_free(&S);
    }
    if(nc){
      R adv=h*(s+1);
      #pragma omp parallel for schedule(dynamic,512)
      for(int i=0;i<n;i++){if(w[i]<=0)continue;R*X=x+F3(i);int q[3];for(int k=0;k<3;k++)q[k]=(int)floor((X[k]-C.lo[k])/C.h);
        R best[4];int bi[4];for(int k=0;k<4;k++){best[k]=reach*reach;bi[k]=-1;}
        for(int A=q[0]-1;A<=q[0]+1;A++)if(A>=0&&A<C.n[0])for(int B=q[1]-1;B<=q[1]+1;B++)if(B>=0&&B<C.n[1])for(int D=q[2]-1;D<=q[2]+1;D++)if(D>=0&&D<C.n[2]){
          int cell=(A*C.n[1]+B)*C.n[2]+D;for(int z=C.start[cell];z<C.start[cell+1];z++){int j=C.item[z];
            R d[3];for(int k=0;k<3;k++)d[k]=X[k]-cp[F3(j)+k]-cv[F3(j)+k]*adv;R l2=dot(d,d);
            if(l2<best[3]){int k=3;while(k>0&&l2<best[k-1]){best[k]=best[k-1];bi[k]=bi[k-1];k--;}best[k]=l2;bi[k]=j;}}}
        if(bi[0]<0)continue;
        R N[3]={0,0,0},Q=0,D=0,V[3]={0,0,0};
        for(int z=0;z<4;z++)if(bi[z]>=0){int j=bi[z];R u=1./(best[z]+1e-6);if(z&&dot(cn+F3(j),cn+F3(bi[0]))<.2)continue;Q+=u;R e=0;for(int k=0;k<3;k++){N[k]+=u*cn[F3(j)+k];V[k]+=u*cv[F3(j)+k];e+=(X[k]-cp[F3(j)+k]-cv[F3(j)+k]*adv)*cn[F3(j)+k];}D+=u*e;}
        D/=Q;R l=sqrt(dot(N,N))+1e-12;for(int k=0;k<3;k++){N[k]/=l;V[k]/=Q;}
        if(D<th&&D>-reach*.95){
          R push=th-D;for(int k=0;k<3;k++)X[k]+=N[k]*push;
          R dx[3];for(int k=0;k<3;k++)dx[k]=X[k]-p[F3(i)+k]-V[k]*h;R dn=dot(dx,N);R tg[3];for(int k=0;k<3;k++)tg[k]=dx[k]-dn*N[k];
          R tl=sqrt(dot(tg,tg))+1e-12,fr=mu*push/tl;if(fr>1)fr=1;for(int k=0;k<3;k++)X[k]-=tg[k]*fr;
        }}
    }
    for(int i=0;i<n;i++)for(int k=0;k<3;k++)v[F3(i)+k]=(x[F3(i)+k]-p[F3(i)+k])/h;
  }
  free(p);free(near_);if(nc)hash_free(&C);
}

// ---- UV rasteriser: triangle id and barycentrics per texel (v axis down) ------------------------------------------------
void raster_uv(int nt,const double*uv,int W,int H,int*id,float*bc){ // uv (nt,3,2) in pixels
  for(int t=0;t<nt;t++){const double*q=uv+6*(size_t)t;double x0=q[0],y0=q[1],x1=q[2],y1=q[3],x2=q[4],y2=q[5];
    double det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(fabs(det)<1e-12)continue;
    int a=(int)floor(fmin(x0,fmin(x1,x2))-.5),b=(int)ceil(fmax(x0,fmax(x1,x2))-.5),c=(int)floor(fmin(y0,fmin(y1,y2))-.5),d=(int)ceil(fmax(y0,fmax(y1,y2))-.5);
    if(a<0)a=0;if(c<0)c=0;if(b>=W)b=W-1;if(d>=H)d=H-1;double e=1e-6;
    for(int y=c;y<=d;y++)for(int x=a;x<=b;x++){double px=x+.5,py=y+.5;
      double u=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/det,v=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/det;
      if(u<-e||v<-e||u+v>1+e)continue;size_t k=(size_t)y*W+x;id[k]=t;bc[3*k]=1-u-v;bc[3*k+1]=u;bc[3*k+2]=v;}}
}

// ---- BVH ray caster ----------------------------------------------------------------------------------------------------
typedef struct {float lo[3],hi[3];int left,count;} Node;
typedef struct {Node*n;int*tri;float*v0,*e1,*e2;int used;} Bvh;
static int split(Bvh*B,float*cen,float*tb,int first,int count){
  int id=B->used++;Node*N=&B->n[id];for(int k=0;k<3;k++){N->lo[k]=1e9;N->hi[k]=-1e9;}
  float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};
  for(int i=first;i<first+count;i++){int t=B->tri[i];for(int k=0;k<3;k++){if(tb[6*t+k]<N->lo[k])N->lo[k]=tb[6*t+k];if(tb[6*t+3+k]>N->hi[k])N->hi[k]=tb[6*t+3+k];if(cen[3*t+k]<cl[k])cl[k]=cen[3*t+k];if(cen[3*t+k]>ch[k])ch[k]=cen[3*t+k];}}
  int ax=0;for(int k=1;k<3;k++)if(ch[k]-cl[k]>ch[ax]-cl[ax])ax=k;
  if(count<=4||ch[ax]-cl[ax]<1e-7){N->left=first;N->count=count;return id;}
  float m=.5f*(cl[ax]+ch[ax]);int i=first,j=first+count-1;while(i<=j){if(cen[3*B->tri[i]+ax]<m)i++;else{int s=B->tri[i];B->tri[i]=B->tri[j];B->tri[j]=s;j--;}}
  if(i==first||i==first+count)i=first+count/2;
  split(B,cen,tb,first,i-first);int r=split(B,cen,tb,i,first+count-i);B->n[id].count=0;B->n[id].left=r;return id;
}
void*bvh_new(int nt,const float*tri){Bvh*B=malloc(sizeof(Bvh));B->n=malloc(sizeof(Node)*2*(nt+1));B->tri=malloc(4*nt);B->v0=malloc(12*nt);B->e1=malloc(12*nt);B->e2=malloc(12*nt);B->used=0;
  float*c=malloc(12*nt),*b=malloc(24*nt);
  for(int t=0;t<nt;t++){B->tri[t]=t;const float*q=tri+9*(size_t)t;for(int k=0;k<3;k++){B->v0[3*t+k]=q[k];B->e1[3*t+k]=q[3+k]-q[k];B->e2[3*t+k]=q[6+k]-q[k];c[3*t+k]=(q[k]+q[3+k]+q[6+k])/3;b[6*t+k]=fminf(q[k],fminf(q[3+k],q[6+k]));b[6*t+3+k]=fmaxf(q[k],fmaxf(q[3+k],q[6+k]));}}
  split(B,c,b,0,nt);free(c);free(b);return B;}
void bvh_free(void*p){Bvh*B=p;free(B->n);free(B->tri);free(B->v0);free(B->e1);free(B->e2);free(B);}
static int cast(const Bvh*B,const float*o,const float*d,float tmin,float*tmax){
  int st[64],sp=0,hit=-1;st[sp++]=0;float iv[3]={1/d[0],1/d[1],1/d[2]};
  while(sp){const Node*N=&B->n[st[--sp]];float a=tmin,b=*tmax;
    for(int k=0;k<3;k++){float p=(N->lo[k]-o[k])*iv[k],q=(N->hi[k]-o[k])*iv[k];if(p>q){float s=p;p=q;q=s;}if(p>a)a=p;if(q<b)b=q;}
    if(a>b)continue;
    if(N->count){for(int i=N->left;i<N->left+N->count;i++){int t=B->tri[i];const float*v0=B->v0+3*t,*e1=B->e1+3*t,*e2=B->e2+3*t;
        float px=d[1]*e2[2]-d[2]*e2[1],py=d[2]*e2[0]-d[0]*e2[2],pz=d[0]*e2[1]-d[1]*e2[0],det=e1[0]*px+e1[1]*py+e1[2]*pz;if(fabsf(det)<1e-14f)continue;
        float f=1/det,s[3]={o[0]-v0[0],o[1]-v0[1],o[2]-v0[2]},u=f*(s[0]*px+s[1]*py+s[2]*pz);if(u<0||u>1)continue;
        float qx=s[1]*e1[2]-s[2]*e1[1],qy=s[2]*e1[0]-s[0]*e1[2],qz=s[0]*e1[1]-s[1]*e1[0],v=f*(d[0]*qx+d[1]*qy+d[2]*qz);if(v<0||u+v>1)continue;
        float T=f*(e2[0]*qx+e2[1]*qy+e2[2]*qz);if(T>tmin&&T<*tmax){*tmax=T;hit=t;}}}
    else{int id=(int)(N-B->n);st[sp++]=N->left;st[sp++]=id+1;}
  }return hit;}
void bvh_cast(void*p,int n,const float*o,const float*d,float tmin,float tmax,float*t,int*hit){Bvh*B=p;
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<n;i++){float T=tmax;hit[i]=cast(B,o+3*(size_t)i,d+3*(size_t)i,tmin,&T);t[i]=T;}}
// cosine-weighted ambient occlusion with distance falloff; result 1 = open
void bvh_ao(void*p,int n,const float*pos,const float*nor,int rays,float bias,float dist,float*out){Bvh*B=p;
  #pragma omp parallel for schedule(dynamic,256)
  for(int i=0;i<n;i++){const float*N=nor+3*(size_t)i;float a[3]={fabsf(N[0])>.8f?0.f:1.f,fabsf(N[0])>.8f?1.f:0.f,0},T[3],Q[3];
    float l;T[0]=a[1]*N[2]-a[2]*N[1];T[1]=a[2]*N[0]-a[0]*N[2];T[2]=a[0]*N[1]-a[1]*N[0];l=1/sqrtf(T[0]*T[0]+T[1]*T[1]+T[2]*T[2]+1e-12f);for(int k=0;k<3;k++)T[k]*=l;
    Q[0]=N[1]*T[2]-N[2]*T[1];Q[1]=N[2]*T[0]-N[0]*T[2];Q[2]=N[0]*T[1]-N[1]*T[0];
    unsigned sd=(unsigned)i*2654435761u+12345u;float r0=(sd>>8)/16777216.f,r1=((sd*48271u)>>8)/16777216.f,sum=0;
    float o[3];for(int k=0;k<3;k++)o[k]=pos[3*(size_t)i+k]+N[k]*bias;
    for(int s=0;s<rays;s++){float u=(s+r0)/rays,f=s*.61803398875f+r1;f-=floorf(f);float r=sqrtf(u),c=cosf(6.2831853f*f),q=sinf(6.2831853f*f),z=sqrtf(1-u);float d[3];
      for(int k=0;k<3;k++)d[k]=T[k]*r*c+Q[k]*r*q+N[k]*z;float t=dist;if(cast(B,o,d,0,&t)>=0){float w=t/dist;sum+=w*w;}else sum+=1;}
    out[i]=sum/rays;}}
