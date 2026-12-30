import numpy as np,cv2,sys,os;from PIL import Image;from lerhdr import *
hexl=lambda h:lin(np.array([int(h[i:i+2],16)/255 for i in (0,2,4)],np.float32))
# nome: hdr, espelha, exposicao, contraste, mistura da cor original, rampa (escuro, meio, claro), topo, horizonte, forca do horizonte
D=dict(
 hiperion=('citrus_orchard_road_puresky',0,.86,1.9,.10,('3a2850','d0745c','ffe2a4'),'4a4488','ffb464',.46),
 cronos=('belfast_sunset_puresky',0,.86,1.7,.0,('4c443c','b4905c','ffeec8'),'2f5562','f0c078',.42),
 tifao=('overcast_soil_puresky',0,.60,2.3,.0,('0c0406','6a180e','ff8a34'),'0c0407','ff4a14',.46),
 kraken=('kloppenheim_07_puresky',0,.70,1.9,.12,('05202a','2a7480','d4fff2'),'04222e','5fd0c8',.32),
 encelado=('mud_road_puresky',0,.70,2.8,.0,('16110f','664430','ffc478'),'2a2422','f08a34',.55),
 equidna=('citrus_orchard_puresky',0,.70,1.8,.10,('160b22','62407e','d2ffa0'),'1a0e2c','9ad860',.42),
 hecatonquiro=('overcast_soil_puresky',1,.80,2.1,.0,('060a18','30426e','dbe8ff'),'060916','6e8cd0',.35))
W,H=2048,640;E0,E1=-5.,51.25;AZS=24.
def faz(n):
    f,esp,ex,ct,orig,rp,topo,hz,fh=D[n];a=ler(f'hdr4/{f}.hdr')
    if esp: a=a[:,::-1]
    h,w=a.shape[:2];s=int(np.argmax(cv2.GaussianBlur(a.mean(2),(0,0),20)[:h//2+40].max(0)))
    c=s-int(AZS/360*w)                       # centro da vista (a tela cresce para a direita)
    a=np.roll(a,w//2-c,1)[:,w//2-w//4:w//2+w//4]
    y0,y1=int((90-E1)/180*h),int((90-E0)/180*h);a=cv2.resize(a[y0:y1],(W,H),interpolation=cv2.INTER_AREA)
    L=a@np.array([.25,.6,.15],np.float32);med=np.median(L[H//3:]);L=L/med
    # tira o gradiente largo para as nuvens ganharem corpo
    base=cv2.GaussianBlur(L,(0,0),110);d=np.log(np.maximum(L,1e-4)/base);v=np.log(base/np.median(base))
    q=.5+.5*np.tanh((d*ct*1.15+v*.42*ct*.6)*.9)*1.0;q=np.clip(q*ex+.05,0,1)
    r=[hexl(x) for x in rp];q=q[...,None];m=np.where(q<.5,r[0]+(r[1]-r[0])*(q*2),r[1]+(r[2]-r[1])*(np.maximum(q*2-1,0)**1.3))
    co=a/np.maximum(a.mean(2,keepdims=True),1e-4)*q[...,0:1]*.8;m=m*(1-orig)+co*orig
    el=(E1-(E1-E0)*(np.arange(H)+.5)/H)[:,None,None];az=((np.arange(W)+.5)/W*180-90)[None,:,None]
    kt=np.clip((el-(8 if n=='cronos' else 14))/(26 if n=='cronos' else 40),0,1)**.8*(.72 if n=='cronos' else .55);m=m*(1-kt)+(hexl(topo)*(.55+.9*q))*kt
    dist=np.sqrt(((az-AZS)/1.5)**2+(np.maximum(el-1,0)*1.0)**2);b=np.exp(-dist/22);ho=np.exp(-np.abs(el-1)/9)
    m=m+hexl(hz)*(fh*.55*ho+fh*1.5*b)*(.45+.75*q)
    m=np.where(el<0,m*(1+el/5*.15),m);m=np.clip(m,0,1.0)
    i=(srgb(m)*255+.5).astype(np.uint8);Image.fromarray(i).save(f'sai/ceu-{n}.webp',quality=84,method=6)
    bx=lambda e0,e1:'%02x%02x%02x'%tuple((srgb(m[int((E1-e1)/(E1-E0)*H):max(1,int((E1-e0)/(E1-E0)*H))].mean((0,1)))*255).astype(int))
    print(n,os.path.getsize(f'sai/ceu-{n}.webp')//1024,'KB horizonte',bx(0,4),'meio',bx(10,25),'topo',bx(42,51),flush=True);return i
o=[cv2.resize(faz(n),(920,288),interpolation=cv2.INTER_AREA) for n in (sys.argv[1:] or D)];o+=[np.zeros_like(o[0])]*(len(o)%2)
cv2.imwrite('f_ceu.jpg',np.vstack([np.hstack(o[i:i+2]) for i in range(0,len(o),2)])[...,::-1])
