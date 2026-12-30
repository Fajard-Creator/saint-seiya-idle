# Forja o Hades: python tools/hades/forjar.py [pasta de rascunho]  ->  js/data/herois3d/hades-novo.js
# Tudo por conta (malha.py, corpo.py, cabelo.py, tinta.py); só o rosto parte de uma base CC0 (ORIGEM.md). Precisa de numpy, scipy, Pillow e bpy (mathutils, só para a sombra de contato).
import sys,os,io,json,base64,zlib,time; import numpy as np
from corpo import *; from cabelo import cabeca,cabelo; import tinta,porte
import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
AQ=os.path.dirname(os.path.abspath(__file__)); t0=time.time(); R=tinta.R; NB=len(OSSOS)
REG={'rosto':1,'olho':2,'cilio':1,'lamina':3,'guarda':3,'cabo':3,'pomo':3,'pena':4,'gancho':4,'alma':5}
def pesos(q,V):
    W=q.W; esp=isinstance(W,tuple)
    d=(W[1](V*[-1,1,1]) if esp else W(V)); M=np.zeros((len(V),NB))
    for n,w in d.items():
        if esp: n={'E':n[:-1]+'D','D':n[:-1]+'E'}.get(n[-1],n) if not n.startswith(('pena','asa','dedos','cb')) else n.replace('penaE','penaD').replace('asaE','asaD').replace('dedosE','dedosD')
        if esp and n in('maoD','maoE') and q.nome=='':pass
        M[:,NO[n]]+=w
    return M/np.maximum(1e-9,M.sum(1,keepdims=True))
def junta_pecas(L):
    V=[];N=[];U=[];F=[];G=[];W=[];A=[];TG=[];n=0
    for q in L:
        Wq=pesos(q,q.V); q.V=porte.pontos(q.V,Wq,q.nome); v,nn,uv,f,fl,de=vinca(q,180. if q.N is not None else 40.); V.append(v);N.append(nn);U.append(uv);F.append(f+n);G.append(fl+n);W.append(Wq[de]);A.append(np.full(len(v),REG.get(q.nome,0)));TG.append(q.tan[de] if q.tan is not None else np.zeros_like(v)); n+=len(v)
    return [np.concatenate(x) for x in (V,N,U,F,G,W,A,TG)]
P1=corpo(R)+cabeca(R); P2=cabelo(R); M1=junta_pecas(P1); M2=junta_pecas(P2)
print('corpo',len(M1[0]),len(M1[3]),'longe',len(M1[4]),'| cabelo',len(M2[0]),len(M2[3]),'longe',len(M2[4]))
# sombra de contato por ponto
VT=np.concatenate([M1[0],M2[0]]); FT=np.concatenate([M1[3],M2[3]+len(M1[0])]); bv=BVHTree.FromPolygons([Vector(p) for p in VT],[tuple(map(int,f)) for f in FT])
i=np.arange(36)+.5; ph=np.arccos(1-1*i/36*.96); th=np.pi*(1+5**.5)*i; H=np.stack([np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)],1)
def ao(M,alc=.30,so=None):
    V,N=M[0],M[1]; o=np.ones(len(V))
    for k in range(len(V)):
        n=N[k]; a=np.array([1.,0,0]) if abs(n[0])<.8 else np.array([0,1.,0]); t=nz(np.cross(n,a)); b=np.cross(n,t); D=H@np.stack([t,b,n]); p=Vector(V[k]+n*.0025); s=0.; m=0.
        for d,c in zip(D,H[:,2]):
            h=bv.ray_cast(p,Vector(d),alc); m+=c
            if h[3] is not None: s+=c*(1-h[3]/alc)**.8
        o[k]=1-s/m
    return np.clip(o,0,1)
a1=ao(M1); a2=ao(M2,.16); print('ao',round(time.time()-t0,1),'s', a1.mean().round(2),a2.mean().round(2))
def col16(x): d=np.diff(np.concatenate([[0],x.astype(np.int64)])); d=((d+32768)&65535)-32768; z=np.where(d>=0,2*d,-2*d-1).astype(np.uint16); return (z&255).astype('u1').tobytes()+(z>>8).astype('u1').tobytes()
def col8(x): return np.diff(np.concatenate([[0],x.astype(np.int64)])).astype('u1').tobytes()
def octa(N): N=N/np.maximum(1e-9,abs(N).sum(1,keepdims=True)); x,y,z=N.T; a=np.where(z<0,(1-abs(y))*np.where(x<0,-1,1),x); b=np.where(z<0,(1-abs(x))*np.where(y<0,-1,1),y); return [np.round((c+1)*127.5).clip(0,255) for c in (a,b)]
def empac(M,ao_,tan):
    V,N,U,F,FL,W,A,TG=M; ordem=np.unique(F.ravel(),return_index=True); o=ordem[0][np.argsort(ordem[1])]; inv=np.full(len(V),-1); inv[o]=np.arange(len(o)); F=inv[F]; FL=FL[(inv[FL]>=0).all(1)]; FL=inv[FL]; V,N,U,W,A,TG,ao_=V[o],N[o],U[o],W[o],A[o],TG[o],ao_[o]
    mn,mx=V.min(0),V.max(0); q=np.round((V-mn)/(mx-mn)*65535); k=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,k,1); w/=w.sum(1,keepdims=True); w=np.round(w*255); w[:,0]+=255-w.sum(1); b=b''
    for c in range(3): b+=col16(q[:,c])
    for c in octa(N): b+=col8(c)
    for c in range(2): b+=col16(np.round(U[:,c]*65535))
    for c in range(4): b+=k[:,c].astype('u1').tobytes()
    for c in range(3): b+=w[:,c].astype('u1').tobytes()
    b+=col8(np.round(ao_*255)); b+=A.astype('u1').tobytes()
    if tan: 
        for c in octa(TG): b+=col8(c)
    def ind(F):
        x=F.ravel().astype(np.int64); alto=np.maximum.accumulate(np.concatenate([[-1],x]))[:-1]+1; d=alto-x; return d
    d=ind(F); b+=(d&255).astype('u1').tobytes()+(d>>8).astype('u1').tobytes(); x=FL.ravel().astype(np.int64); d=np.diff(np.concatenate([[0],x])); z=np.where(d>=0,2*d,-2*d-1); b+=(z&255).astype('u1').tobytes()+(z>>8).astype('u1').tobytes()
    co=zlib.compressobj(9,zlib.DEFLATED,-15); z=co.compress(b)+co.flush(); return dict(nv=len(V),nt=len(F),nl=len(FL),tan=int(tan),caixa=[mn.round(5).tolist(),mx.round(5).tolist()],b=base64.b64encode(z).decode())
D=dict(ossos=[dict(n=n,pai=-1 if p is None else NO[p],p=[round(float(x),4) for x in porte.osso(n,q)]) for n,p,q in OSSOS],R={n:[round(float(x),6) for x in r] for n,r in R.items()},cab=porte.cadeias(),porte=porte.PORTE,corpo=empac(M1,a1,False),cabelo=empac(M2,a2,True))
ras=sys.argv[1] if len(sys.argv)>1 else None
if ras and '--mesma-tinta' in sys.argv:
    from PIL import Image; im=[Image.open(ras+'/'+n+'.png') for n in ('cor','mat','nrm')]
else:
    im=tinta.pinta(np.load(AQ+'/rosto.npz')['V'].astype(float),np.load(AQ+'/rosto.npz')['N'].astype(float)); 
    if ras: [i.save(ras+'/'+n+'.png') for i,n in zip(im,('cor','mat','nrm'))]
def webp(i,l,q): i=i.resize((l,l),1) if i.width!=l else i; b=io.BytesIO(); i.save(b,'WEBP',quality=q,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
D['cor']=webp(im[0],2048,89); D['mat']=webp(im[1],1024,84); D['nrm']=webp(im[2],1536,84)
s='/* GERADO por tools/hades/forjar.py - nao editar a mao. Corpo do Hades (js/personagens/hades-novo.js): %d triangulos de perto, %d de longe. Origem: tools/hades/ORIGEM.md */\nwindow.HADES_NOVO_DADOS = '%(D['corpo']['nt']+D['cabelo']['nt'],D['corpo']['nl']+D['cabelo']['nl'])+json.dumps(D,separators=(',',':'))+';\n'
open(AQ+'/../../js/data/herois3d/hades-novo.js','w').write(s); print('pacote',len(s)//1024,'KB | malha',(len(D['corpo']['b'])+len(D['cabelo']['b']))//1024,'cor',len(D['cor'])//1024,'mat',len(D['mat'])//1024,'nrm',len(D['nrm'])//1024,'| ossos',NB,'|',round(time.time()-t0,1),'s')
