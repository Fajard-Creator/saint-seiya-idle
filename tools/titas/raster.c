#include <math.h>
// rasteriza triângulos no espaço UV (px). tid: -1 vazio. bar: 2 floats por texel
void raster(const float*uv,const int*F,int nf,int R,int*tid,float*bar){
 for(int f=0;f<nf;f++){const float*a=uv+2*F[3*f],*b=uv+2*F[3*f+1],*c=uv+2*F[3*f+2];
  float d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);if(fabsf(d)<1e-9)continue;
  int x0=floorf(fminf(a[0],fminf(b[0],c[0]))-1),x1=ceilf(fmaxf(a[0],fmaxf(b[0],c[0]))+1),y0=floorf(fminf(a[1],fminf(b[1],c[1]))-1),y1=ceilf(fmaxf(a[1],fmaxf(b[1],c[1]))+1);
  if(x0<0)x0=0;if(y0<0)y0=0;if(x1>R)x1=R;if(y1>R)y1=R;
  float la=hypotf(c[0]-b[0],c[1]-b[1]),lb=hypotf(a[0]-c[0],a[1]-c[1]),lc=hypotf(a[0]-b[0],a[1]-b[1]),ad=fabsf(d);
  for(int y=y0;y<y1;y++)for(int x=x0;x<x1;x++){float px=x+.5f,py=y+.5f;
   float u=((px-a[0])*(c[1]-a[1])-(c[0]-a[0])*(py-a[1]))/d,v=((b[0]-a[0])*(py-a[1])-(px-a[0])*(b[1]-a[1]))/d,w=1-u-v;
   float m=fminf(w*ad/(la+1e-9f),fminf(u*ad/(lb+1e-9f),v*ad/(lc+1e-9f)));  // distância (px) ao lado mais próximo
   int k=y*R+x;if(m<-.75f)continue;if(m>=0||tid[k]<0){tid[k]=f;bar[2*k]=u;bar[2*k+1]=v;}}}}
