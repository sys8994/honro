/* Z-buffered strand rasteriser: paints straw, fibres, needles, weaves as height/albedo/normal/alpha maps. */
#include <math.h>
#include <stdlib.h>
static inline float h1(unsigned n){n=(n<<13)^n;n=n*(n*n*15731u+789221u)+1376312589u;return (n&0x7fffffff)/2147483648.0f;}
static inline float n1(float x,unsigned s){float f=floorf(x);unsigned i=(unsigned)(int)f;x-=f;x=x*x*(3-2*x);return h1(i*7919u+s)*(1-x)+h1((i+1)*7919u+s)*x;}
/* P: x,y,z,w per point; C: r,g,b,flat,seed,streak per strand */
void strands(int W,int H,int wx,int wy,int ns,const int*off,const float*P,const float*C,float*Z,float*RGB,float*N,float*A){
 for(int s=0;s<ns;s++){const float*c=C+6*s;unsigned seed=(unsigned)c[4];float acc=0;
  for(int i=off[s];i<off[s+1]-1;i++){const float*a=P+4*i,*b=a+4;float dx=b[0]-a[0],dy=b[1]-a[1],L=sqrtf(dx*dx+dy*dy);if(L<1e-4f)continue;float ux=dx/L,uy=dy/L,m=fmaxf(a[3],b[3])+1;
   int x0=(int)floorf(fminf(a[0],b[0])-m),x1=(int)ceilf(fmaxf(a[0],b[0])+m),y0=(int)floorf(fminf(a[1],b[1])-m),y1=(int)ceilf(fmaxf(a[1],b[1])+m);
   for(int y=y0;y<=y1;y++){int py=y;if(wy)py=((y%H)+H)%H;else if(y<0||y>=H)continue;
    for(int x=x0;x<=x1;x++){int px=x;if(wx)px=((x%W)+W)%W;else if(x<0||x>=W)continue;
     float qx=x+.5f-a[0],qy=y+.5f-a[1],t=(qx*ux+qy*uy)/L;t=t<0?0:t>1?1:t;
     float ex=qx-t*dx,ey=qy-t*dy,d=sqrtf(ex*ex+ey*ey),w=a[3]+(b[3]-a[3])*t;if(w<=.05f||d>=w)continue;
     float p=d/w,sg=(-uy*ex+ux*ey)<0?-1.f:1.f,sp=p*sg;
     float round=sqrtf(1-p*p),fl=c[3];
     float h=a[2]+(b[2]-a[2])*t+w*((1-fl)*round+fl*(.22f*(1-p*p)+.12f*fmaxf(0,1-p*5)));
     int k=py*W+px;if(h<=Z[k])continue;Z[k]=h;
     float np=(1-fl)*p*.92f+fl*(p*.25f+(p<.2f?.35f:0));
     float dl=d>1e-3f?1/d:0;N[2*k]=ex*dl*np;N[2*k+1]=ey*dl*np;
     float al=acc+t*L;
     float v=1+c[5]*((n1(sp*3.2f+50,seed+17)-.5f)*.9f+(n1(al*.02f,seed+3)-.5f)*1.1f+(n1(al*.35f+sp*2,seed+9)-.5f)*.35f);
     for(int q=0;q<3;q++)RGB[3*k+q]=c[q]*v;
     A[k]=1;
    }}
   acc+=L;}}
}
