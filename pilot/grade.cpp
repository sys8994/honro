// 864x360 RGB frames. Thresholded bloom, blue shadows, warm rolloff, film grain.
#include <algorithm>
#include <cmath>
#include <cstdio>
using namespace std;
constexpr int W=864,H=360,X=W/4,Y=H/4;
using rgb=unsigned char[3];
rgb img[H][W]; float glow[Y][X][3],temp[Y][X][3],mask[H][W];
unsigned seed=53;
float noise(){seed=seed*1664525u+1013904223u;return (seed>>16)/65536.f-.5f;}
int main(int argc,char**argv){
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  float u=(x-W*.5f)/(W*.5f),v=(y-H*.48f)/(H*.5f),d=u*u+v*v*.67f;
  mask[y][x]=1.055f-.12f*d-.097f*d*d;}
 while(fread(img,1,sizeof img,stdin)==sizeof img){
 for(int y=0;y<Y;y++)for(int x=0;x<X;x++){
  auto p=glow[y][x];p[0]=p[1]=p[2]=0;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++){auto v=img[y*4+j][x*4+i];
   float w=max(0.f,(max({v[0],v[1],v[2]})-148.f)/107.f);
   for(int c=0;c<3;c++)p[c]+=v[c]*w*w*.0625f;}}
 for(int b=0;b<3;b++){
 for(int y=0;y<Y;y++)for(int x=0;x<X;x++)for(int c=0;c<3;c++){float z=0;for(int k=-4;k<=4;k++)z+=glow[y][clamp(x+k,0,X-1)][c];temp[y][x][c]=z/9;}
 for(int y=0;y<Y;y++)for(int x=0;x<X;x++)for(int c=0;c<3;c++){float z=0;for(int k=-3;k<=3;k++)z+=temp[clamp(y+k,0,Y-1)][x][c];glow[y][x][c]=z/7;}}
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  auto p=img[y][x];float l=.29f*p[0]+.59f*p[1]+.12f*p[2],gr=(noise()+noise())*5.f;
  for(int c=0;c<3;c++){
   float z=(l*.12f+.88f*p[c]-19)*1.055f;
   z=max(z,0.f)+float(4+c*4);
   z+=glow[y/4][x/4][c]*.65f;
   z*=mask[y][x];
   if(z>198)z=198+(z-198)*55/(z-143);
   p[c]=clamp(int(z+gr+.5f),0,255);
  }}
 fwrite(img,1,sizeof img,stdout);
 }}
