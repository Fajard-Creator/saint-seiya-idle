import OpenEXR,numpy as np,cv2,os;from PIL import Image;from lerhdr import *
CEL=['oliva1','oliva2','louro1','louro2','cipreste1','cipreste2','pinho1','pinho2','relva1','relva2','gazania','asfodelo','samambaia','seco','leque','casca'];G=dict(cipreste1=1.5,cipreste2=1.5,pinho1=1.15,pinho2=1.15,oliva1=1.25,oliva2=1.25,louro1=1.1,seco=1.2,leque=1.)
c0=256;At=np.zeros((1024,1024,4),np.float32)
for i,n in enumerate(CEL):
    if n=='casca':
        t=cv2.imread('mod/searsia_lucida/textures/searsia_lucida_diff_1k.jpg')[...,::-1].astype(np.float32)/255;t=t[300:860,690:1010];t=lin(cv2.resize(t,(c0,c0),interpolation=cv2.INTER_AREA));q=np.dstack([t*1.25,np.ones((c0,c0))]).astype(np.float32);ok=None
    else:
        if not os.path.exists(f'cel/{n}.exr'): continue
        with OpenEXR.File(f'cel/{n}.exr') as f: ch=f.channels();k=ch.get('RGBA') or ch.get('RGB');q=k.pixels.astype(np.float32)
        q=cv2.resize(q,(c0,c0),interpolation=cv2.INTER_AREA);a=np.clip(q[...,3],0,1);rgb=q[...,:3]/np.maximum(a,1e-3)[...,None]*G.get(n,1.);ok=a>.05
        o=ok.copy()
        for _ in range(40):
            m=cv2.blur(o.astype(np.float32),(3,3));z=cv2.blur(rgb*o[...,None],(3,3))/np.maximum(m,1e-3)[...,None];rgb=np.where(o[...,None],rgb,z);o=o|(m>.01)
        a=np.clip(a*1.35,0,1);a[:2]=0;a[:,:2]=0;a[:,-2:]=0;q=np.dstack([rgb,a])
    At[i//4*c0:(i//4+1)*c0,i%4*c0:(i%4+1)*c0]=q
At[...,:3]=srgb(np.clip(At[...,:3],0,1));i=Image.fromarray((np.clip(At,0,1)*255+.5).astype(np.uint8),'RGBA');i.save('sai/folhas.webp',quality=82,method=6,alpha_quality=70);print(os.path.getsize('sai/folhas.webp')//1024,'KB')
b=Image.new('RGB',(1024,1024),(120,125,140));b.paste(i,(0,0),i);b.save('f_atlas.jpg',quality=85)
