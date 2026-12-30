import OpenEXR,numpy as np,cv2,sys,os;from PIL import Image;from lerhdr import *
PARES=dict(egeu=['hiperion','cronos'],vulcao=['tifao','encelado'],mar=['kraken'],tartaro=['hecatonquiro','equidna'])
COR=dict(hiperion=('5a3f58','ffc890','c98a72'),cronos=('6a4a32','ffdc9c','d6b076'),tifao=('1a0608','c8401c','8a2410'),kraken=('0d3238','8fe0d4','4f949a'),encelado=('241a16','e89a58','a0683c'),equidna=('1c1030','a8d070','62706a'),hecatonquiro=('0a1022','9ab4ec','46598c'))
hx=lambda h:lin(np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32));o=[]
for t,ds in PARES.items():
    if not os.path.exists(f'exr/{t}.exr'): continue
    with OpenEXR.File(f'exr/{t}.exr') as f:
        P={k:v.pixels.astype(np.float32) for p in f.parts for k,v in p.channels.items()};c=P['ViewLayer.Combined'];m=P['ViewLayer.Mist.Z']
    c=c.reshape(c.shape[0],c.shape[1],-1);m=m.reshape(c.shape[0],c.shape[1],-1)[...,0]
    a=np.clip(c[...,3],0,1);L=c[...,:3].mean(2)/np.maximum(a,1e-3);ok=a>.02;p=np.percentile(L[ok],97);l=srgb(np.clip(L/p,0,1));m=np.clip(np.where(ok,m/np.maximum(a,1e-3) if False else m,1),0,1)
    # espalha para fora do contorno (sem halo na borda)
    for q in range(12):
        n=cv2.blur(ok.astype(np.float32),(5,5));l=np.where(ok,l,cv2.blur(l*ok,(5,5))/np.maximum(n,1e-3));m=np.where(ok,m,cv2.blur(m*ok,(5,5))/np.maximum(n,1e-3));ok=ok|(n>.01)
    y=np.arange(384)[:,None]/384;z=np.stack([l,m,l*0,a],2);Image.fromarray((np.clip(z,0,1)*255+.5).astype(np.uint8),'RGBA').save(f'sai/faixa-{t}.webp',quality=80,method=6,alpha_quality=80)
    print(t,os.path.getsize(f'sai/faixa-{t}.webp')//1024,'KB')
    for d in ds:
        s=cv2.resize(np.asarray(Image.open(f'sai/ceu-{d}.webp'),np.float32)/255,(3072,960));s=lin(s);q=np.asarray(Image.open(f'sai/faixa-{t}.webp'),np.float32)/255
        e,c,n=[hx(v) for v in COR[d]];r=e+(c-e)*lin(q[...,:1]);k=1-np.exp(-(q[...,1:2]*2.3+.10));r=r*(1-k)+n*k
        # -5..51.25 em 960 px: 17.07 px/grau ; faixa -4..18.5 (384 px)
        y0=int((51.25-18.5)*960/56.25);A=q[...,3:];s[y0:y0+384]=s[y0:y0+384]*(1-A)+r*A;i=(srgb(np.clip(s,0,1))*255).astype(np.uint8)[430:935];o.append(cv2.resize(i,(1536,252),interpolation=cv2.INTER_AREA))
cv2.imwrite('f_faixa.jpg',np.vstack(o)[...,::-1])
