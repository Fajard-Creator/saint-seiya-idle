# gera tools/hades/rosto.npz (cabeça esculpida a partir da base CC0 do MakeHuman)
from cabeca import *
import bpy, sys
V,VT,F,FT,G=cabeca(); P=(V-[0,7.36,.45])*.134+[0,1.83,.03]
# olhos um pouco mais abertos e altos
x,y,z=P.T; ax=abs(x); d=np.exp(-((ax-.040)/.020)**4)*(z>.135)
P[:,1]+=.0006*d*np.exp(-((y-1.9505)/.0035)**2)-.0006*d*np.exp(-((y-1.9365)/.0035)**2)
T=[]
for f,g in zip(F,G):
    if g=='body': T+=[[f[0],f[1],f[2]]]+([[f[0],f[2],f[3]]] if len(f)>3 and f[3]!=f[0] else [])
T=np.array(T); N=normais_face(P,T,.58)
q=P[T]; c=q.mean(1); orelha=(abs(c[:,0])>.078)&(c[:,1]>1.875)&(c[:,1]<2.0)&(c[:,2]>-.03)&(c[:,2]<.06)
fora=(c[:,1]<1.672)|(abs(q[:,:,0]).max(1)>.145)|((c[:,1]>2.066))|((c[:,2]<-.005)&(c[:,1]>1.90)&~orelha)|((c[:,2]<.075)&(c[:,1]>2.012))
from mathutils.bvhtree import BVHTree
from mathutils import Vector
EV=[];ET=[]
for sg in (1,-1):   # os olhos entram na conta do que se vê
    k=len(P)+len(EV); g=[(np.array([.0373*sg,1.9452,.1440])+.0213*np.array([np.sin(t)*np.cos(f),np.sin(t)*np.sin(f),np.cos(t)])) for t in np.linspace(.02,1.4,9) for f in np.linspace(0,2*np.pi,17)[:-1]]; EV+=g
    for i in range(8):
        for j in range(16): a_,b_=k+i*16+j,k+i*16+(j+1)%16; ET+=[(a_,b_,b_+16),(a_,b_+16,a_+16)]
bv=BVHTree.FromPolygons([Vector(p) for p in P]+[Vector(p) for p in EV],[tuple(int(a) for a in t) for t in T]+ET); fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]); fn/=np.maximum(1e-12,np.linalg.norm(fn,axis=1,keepdims=True))
D=[np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]) for a in np.radians(np.linspace(-85,85,13)) for e in np.radians([-50,-30,-12,5,22,40,60])]
some=np.zeros(len(T),bool)
for i in np.where((c[:,2]>.05)&(c[:,1]>1.838)&(c[:,1]<1.98)&(abs(c[:,0])<.072)&(c[:,2]>.085))[0]:
    pts=[c[i]]+[c[i]*.35+q[i][k]*.65 for k in range(3)]; some[i]=not any(np.dot(d,fn[i])>.03 and bv.ray_cast(Vector(o+fn[i]*3e-4),Vector(d))[0] is None for o in pts for d in D)
# a boca sai inteira e volta como um remendo liso, com os lábios fechados e esculpidos aqui
cav=((c[:,0]/.0275)**2+((c[:,1]-1.8505)/.0150)**2<1)&(c[:,2]>.09)
from scipy.ndimage import gaussian_filter
gx=np.linspace(-.036,.036,61); gy=np.linspace(1.828,1.874,47); Z=np.zeros((61,47))
for i,xx in enumerate(gx):
    for j,yy in enumerate(gy): h=bv.ray_cast(Vector((xx,yy,.3)),Vector((0,0,-1))); Z[i,j]=h[0][2] if h[0] is not None else np.nan
Z=np.where(np.isnan(Z),np.nanmean(Z),Z); Z=(Z+Z[::-1])/2; ZS=gaussian_filter(Z,(2.2,4.2),mode='nearest')
from scipy.interpolate import RegularGridInterpolator as RG
fz,fs=RG((gx,gy),Z),RG((gx,gy),ZS); ss=np.sin(np.linspace(-1,1,15)*np.pi/2*.98)/np.sin(np.pi/2*.98); tt=np.array([-1,-.80,-.64,-.50,-.34,-.18,-.06,0,.06,.16,.30,.44,.56,.76,1])
SS,TT=np.meshgrid(ss,tt,indexing='ij'); XX=.0302*SS; ln=1.8512-.0011*np.clip(abs(XX)/.024,0,1)**2; YY=ln+TT*.0172*np.sqrt(1-SS**2*.86); q_=np.stack([XX,YY],-1); r_=np.sqrt((XX/.0302)**2+((YY-1.8505)/.0172)**2); w_=sm(1.0,.62,r_); ab=np.maximum(0,1-(abs(XX)/.0245)**2.6)
bu=lambda t,c,l: np.exp(-((t-c)/l)**2); ZZ=fz(q_)*(1-w_)+fs(q_)*w_+ab*(.0021*bu(TT,-.30,.20)+.0013*bu(TT,.22,.17)-.0010*bu(TT,-.72,.14)-.0030*bu(TT,0,.045))-.0007*sm(.84,1.,r_)-.0009*bu(abs(XX),.0255,.003)*bu(TT,0,.12)
PM=np.stack([XX,YY,ZZ],-1); iM=np.arange(225).reshape(15,15); gd=lambda i: np.concatenate([np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:]],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,3)]); TM=gd(iM); PM=PM.reshape(-1,3); NM=nv(PM,TM)
boca=narina=olho=(some&~((abs(c[:,0])<.034)&(abs(c[:,1]-1.8505)<.021)))|cav
T=T[~(fora|boca|narina|olho)]; print('tri cheio',len(T),'boca',int(cav.sum()))
def dec(T,alvo,gv):
    u,k=np.unique(T,return_inverse=True); k=k.reshape(-1,3); me=bpy.data.meshes.new('m'); me.from_pydata(P[u].tolist(),[],k.tolist()); ob=bpy.data.objects.new('o',me); bpy.context.collection.objects.link(ob)
    # solda pontos soltos não é preciso: a base já é única
    vg=ob.vertex_groups.new(name='g'); w=gv(P[u]); [vg.add([i],float(a),'REPLACE') for i,a in enumerate(w)]
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=alvo/len(T); m.vertex_group='g'; m.vertex_group_factor=2.5; m.use_symmetry=True; m.symmetry_axis='X'
    dg=bpy.context.evaluated_depsgraph_get(); e=ob.evaluated_get(dg).to_mesh(); vv=np.array([v.co for v in e.vertices]); tt=np.array([list(p.vertices) for p in e.polygons]); return vv,tt
def peso(p):
    x,y,z=p.T; ax=abs(x); imp=np.maximum(np.exp(-(np.hypot((ax-.040)/.030,(y-1.944)/.018))**4),np.exp(-(np.hypot(x/.034,(y-1.851)/.020))**4)); imp=np.maximum(imp,np.exp(-(np.hypot(x/.022,(y-1.90)/.030))**4)*.9); imp=np.where(z<.10,0,imp); imp=np.maximum(imp,np.where(z>.05,.45,.0)); imp=np.maximum(imp,.62*((ax>.078)&(y>1.875)&(y<2.0)&(z>-.03)&(z<.06))); return np.clip(1-imp,0.02,1)
v1,t1=dec(T,int(sys.argv[1]),peso); v2,t2=dec(T,520,peso); print(len(v1),len(t1),len(v2),len(t2))
from scipy.spatial import cKDTree
k=cKDTree(P); n1=N[k.query(v1)[1]]; rM=r_.ravel()[:,None]; wM=sm(.70,1.,rM); NM=NM*(1-wM)+N[k.query(PM)[1]]*wM; NM/=np.linalg.norm(NM,axis=1,keepdims=True); j=cKDTree(v1).query(v2)[1]; t2=j[t2]; t2=t2[(t2[:,0]!=t2[:,1])&(t2[:,1]!=t2[:,2])&(t2[:,0]!=t2[:,2])]
k0=len(v1); sb=np.array([0,3,5,7,9,11,14]); v1=np.concatenate([v1,PM]); n1=np.concatenate([n1,NM]); t1=np.concatenate([t1,TM+k0]); t2=np.concatenate([t2,gd(iM[np.ix_(sb,sb)])+k0])
# cílios de cima: fita da malha auxiliar, encurtada
cil=[]
for nm in ('helper-l-eyelashes-2',):
    f=[q for q,g in zip(F,G) if g==nm]; ids=np.unique(np.concatenate(f)); cil=(P[ids],np.array([[np.searchsorted(ids,a) for a in q] for q in f]))
np.savez_compressed(os.path.dirname(os.path.abspath(__file__))+'/../rosto.npz',V=v1.astype('f4'),N=n1.astype('f4'),F=t1.astype('i4'),FL=t2.astype('i4'),cil=cil[0].astype('f4'),cilF=cil[1].astype('i4'))
O=[dict(p=v1.round(5).ravel().tolist(),i=t1.ravel().tolist(),n=n1.round(3).ravel().tolist(),cor=0xd8c4b8),dict(p=(v1+[.35,0,0]).round(5).ravel().tolist(),i=t2.ravel().tolist(),n=n1.round(3).ravel().tolist(),cor=0xd8c4b8)]

