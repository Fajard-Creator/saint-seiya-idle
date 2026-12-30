# faixa do horizonte: relevo em coordenadas polares + arquitetura; saida RGBA (luz, distancia, detalhe, alfa)
import bpy,sys,math,numpy as np,mathutils
R=sys.argv[1];TIPO=sys.argv[2];AM=int(sys.argv[3]) if len(sys.argv)>3 else 48
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
rg=np.random.default_rng({'egeu':5,'vulcao':8,'mar':3,'tartaro':14}[TIPO])
P=rg.permutation(4096)
def val(x,y,s=0):
    xi,yi=np.floor(x).astype(int),np.floor(y).astype(int);u,v=x-xi,y-yi;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10)
    h=lambda a,b:P[(P[(a+s*131)&4095]+b)&4095]/4095.
    a,b,c,d=h(xi,yi),h(xi+1,yi),h(xi,yi+1),h(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v
def fbm(x,y,o=5,s=0):
    r=0;a=1;t=0
    for k in range(o): r=r+a*val(x*2**k,y*2**k,s+k);t+=a;a*=.5
    return r/t
def crista(x,y,o=7,s=0):
    r=0;a=1;t=0;w=1
    for k in range(o):
        n=1-np.abs(val(x*2.03**k,y*2.03**k,s+k)*2-1);n=n*n*w;w=np.clip(n*1.8,0,1);r=r+a*n;t+=a;a*=.52
    return r/t
def malha(n,v,f,mat=None,suave=False):
    m=bpy.data.meshes.new(n);m.vertices.add(len(v));m.vertices.foreach_set('co',np.asarray(v,np.float32).ravel())
    f=np.asarray(f);m.loops.add(f.size);m.loops.foreach_set('vertex_index',f.ravel());m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1]));m.polygons.foreach_set('loop_total',np.full(len(f),f.shape[1]))
    if suave: m.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    m.update();m.validate();o=bpy.data.objects.new(n,m);sc.collection.objects.link(o)
    return o
def mat(n,c,r=.9):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(c,c,c,1);b.inputs['Roughness'].default_value=r;return m
ROCHA,PEDRA,MATO=mat('rocha',.42),mat('pedra',.78,.7),mat('mato',.16)
# x para a direita da tela, y para a frente, z para cima; az em graus
pol=lambda az,r:(math.sin(math.radians(az))*r,math.cos(math.radians(az))*r)
def serra(r0,r1,f,na=900,nr=70,m=ROCHA):
    A,Q=np.meshgrid(np.radians(np.linspace(-97,97,na)),np.linspace(0,1,nr));r=r0+(r1-r0)*Q;x,y=np.sin(A)*r,np.cos(A)*r;z=f(x,y,Q,np.degrees(A))
    i=np.arange(na*nr).reshape(nr,na);F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    o=malha('serra',np.stack([x,y,z],-1).reshape(-1,3),F,suave=True);o.data.materials.append(m)
    def pega(az,q): k=(int(q*(nr-1)),int((az+97)/194*(na-1)));return x[k],y[k],z[k]
    return pega
jan=lambda q,a=.35,b=.65:np.clip(q/a,0,1)**.8*np.clip((1-q)/(1-b),0,1)**.7
# ---------- pecas de arquitetura
V,F=[],[]
def junta(v,f):
    b=sum(len(a) for a in V);V.append(np.asarray(v,float));F.append(np.asarray(f)+b)
def cx(c,s,M=None):
    v=np.array([[i,j,k] for i in(-.5,.5) for j in(-.5,.5) for k in(-.5,.5)])*s+c
    if M is not None: v=v@M[:3,:3].T+M[:3,3]
    junta(v,[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])
def cil(c,r0,r1,h,M=None,n=10):
    a=np.arange(n)*2*np.pi/n;v=np.concatenate([np.stack([np.cos(a)*r0,np.sin(a)*r0,0*a],1),np.stack([np.cos(a)*r1,np.sin(a)*r1,0*a+h],1)])+c
    if M is not None: v=v@M[:3,:3].T+M[:3,3]
    i=np.arange(n);j=(i+1)%n;junta(v,np.stack([i,j,j+n,i+n],1));k=np.arange(n//2-1);junta(v[n:],np.stack([0*k,2*k+1,2*k+2,2*k+3-(2*k+3>=n)],1))
def fecha(n,m=PEDRA):
    o=malha(n,np.concatenate(V),np.concatenate(F));o.data.materials.append(m);V.clear();F.clear();return o
def pos(p,e,g): c,s=math.cos(math.radians(g)),math.sin(math.radians(g));M=np.eye(4);M[:3,:3]=np.array([[c,-s,0],[s,c,0],[0,0,1]])*e;M[:3,3]=p;return M
def templo(p,e,g,nx=6,ny=10,ruina=0):
    M=pos(p,e,g);W,L,h=nx*2.,ny*2.,6.5
    for k in range(3): cx([0,0,k*.5+.25],[W+3-k,L+3-k,.5],M)
    cx([0,0,-6],[W+4,L+4,12],M)
    for i in range(nx):
        for j in range(ny):
            if i in(0,nx-1) or j in(0,ny-1):
                q=rg.random()<ruina;cil([(i-(nx-1)/2)*2.1,(j-(ny-1)/2)*2.1,1.5],.62,.5,h*(rg.uniform(.2,.8) if q else 1),M)
    if ruina<.3:
        cx([0,0,1.5+h+.7],[W+1.4,L+1.4,1.4],M);cx([0,0,4],[W-4,L-5,6],M)
        v=np.array([[-W/2-1,-L/2-1,0],[W/2+1,-L/2-1,0],[0,-L/2-1,2.9],[-W/2-1,L/2+1,0],[W/2+1,L/2+1,0],[0,L/2+1,2.9]])+[0,0,1.5+h+1.4];v=v@M[:3,:3].T+M[:3,3];junta(v,[[0,1,4,3],[0,2,5,3],[1,4,5,2]]);junta(np.array([v[0],v[1],v[2],(v[0]+v[1])/2]),[[0,3,1,2]]);junta(np.array([v[3],v[4],v[5],(v[3]+v[4])/2]),[[0,3,1,2]])
def aqueduto(a,b,n,h,fundo,falta=()):
    a,b=np.array(a),np.array(b);d=(b-a)/n;L=np.hypot(*d[:2]);g=math.degrees(math.atan2(d[1],d[0]))
    for i in range(n):
        if i in falta: continue
        M=pos(np.append((a+d*(i+.5))[:2],h),1,g);cx([0,0,-L*.05],[L*1.01,L*.34,L*.12],M)
        for s in(-1,1): cx([s*L*.43,0,-fundo/2],[L*.15,L*.3,fundo],M)
        for k in range(9):
            t=(k+.5)/9*math.pi;cx([math.cos(t)*L*.37,0,-L*.47+math.sin(t)*L*.37],[L*.17,L*.3,L*.14],M)
def escultura(arq,p,alt,g):
    ant=set(sc.objects);bpy.ops.import_scene.gltf(filepath=f'{R}/mod/{arq}/{arq}.gltf');o=[x for x in sc.objects if x not in ant and x.type=='MESH'][0];bpy.context.view_layer.update()
    bb=np.array([o.matrix_world@mathutils.Vector(c) for c in o.bound_box]);s=alt/(bb[:,2].max()-bb[:,2].min());o.data.materials.clear();o.data.materials.append(PEDRA)
    o.matrix_world=mathutils.Matrix.Translation(p)@mathutils.Matrix.Rotation(math.radians(g),4,'Z')@mathutils.Matrix.Scale(s,4)@mathutils.Matrix.Translation((0,0,-bb[:,2].min()))@o.matrix_world;return o
def arvores(f,n,az,qs,e=1.):
    for _ in range(n):
        p=f(rg.uniform(*az),rg.uniform(*qs));h=rg.uniform(5,10)*e;cil([0,0,0],h*.17,.05,h,pos([p[0],p[1],p[2]-1],1,0),7)
if TIPO=='egeu':
    serra(2600,4200,lambda x,y,q,a:jan(q)*(180+760*crista(x*.0011,y*.0011,7,3)*(.55+.9*fbm(a*.035,q*0+3,3,9))))
    serra(1300,2100,lambda x,y,q,a:-40+jan(q)*(40+430*crista(x*.0021,y*.0021,7,11)*np.clip(.15+1.5*fbm(a*.045+4,q*0,3,17)-.2,.1,1.2)))
    def m(x,y,q,a):
        ac=np.exp(-((a+31)/8.5)**2)*105+np.exp(-((a-52)/10)**2)*120;h=-50+jan(q,.3,.7)*(30+150*crista(x*.0052,y*.0052,6,23)*(.4+.6*fbm(a*.09,q*0+2,3,5))+ac);t=16;k=(h+50)/t;return np.where(h>0,h+(np.floor(k)+np.clip((k%1-.55)/.45,0,1)-k)*t*.7,h)
    f=serra(560,900,m)
    p=f(-31,.5);templo([p[0],p[1],p[2]+4],3.4,20,8,14);p2=f(-38,.42);templo([p2[0],p2[1],p2[2]+2],2.0,-10);p3=f(-24,.4);templo([p3[0],p3[1],p3[2]+1],1.7,40,ruina=.5);p=f(52,.45);templo([p[0],p[1],p[2]+3],2.6,-30)
    aqueduto(pol(2,760),pol(44,640),17,62,130,(9,));fecha('arq');arvores(f,150,(-60,70),(.25,.5),2.2);fecha('arv',MATO)
    x,y=pol(24,600);escultura('gothic_statue',(x,y,-40),190,-20);x,y=pol(-62,560);escultura('horse_statue_01',(x,y,-30),120,60)
elif TIPO=='vulcao':
    def vc(x,y,q,a):
        cxv,cyv=pol(20,3000);d=np.hypot(x-cxv,y-cyv);c=1050*np.exp(-d/900)-np.clip(1-d/210,0,1)*330;s=crista(np.arctan2(x-cxv,y-cyv)*5,d*.0012,6,4);return -60+c*(.80+.34*s)+jan(q)*(60+330*crista(x*.0014,y*.0014,7,3))
    serra(2000,4300,vc,1100,120)
    serra(1100,1800,lambda x,y,q,a:-60+jan(q)*(30+520*crista(x*.0031,y*.0031,7,11)**1.5*np.clip(1.7*fbm(a*.05,q*0,3,17)-.3,.05,1.3)))
    f=serra(520,860,lambda x,y,q,a:-60+jan(q,.3,.7)*(20+330*crista(x*.008,y*.0045,6,23)**2.*(.3+.9*fbm(a*.08,q*0+2,3,5))))
    for az,q,e,ru in((-34,.45,2.6,.55),(-20,.4,1.8,.7),(50,.45,2.4,.6)): p=f(az,q);templo([p[0],p[1],p[2]+4],e,rg.uniform(-40,40),ruina=ru)
    for az in(-55,-12,38,64):
        x,y=pol(az,620);cil([x,y,-60],16,9,rg.uniform(120,210),n=12);cx([x,y,60],[24,24,7])
    fecha('arq');x,y=pol(-42,560);escultura('gothic_statue',(x,y,-60),190,30)
elif TIPO=='mar':
    serra(3000,4300,lambda x,y,q,a:-70+jan(q)*(560*crista(x*.0011,y*.0011,7,3)*np.clip(2.0*fbm(a*.03,q*0+3,3,9)-.72,0,1)),700)
    def pilha(az,r,w,h,s):
        n,mm=64,44;t=np.linspace(0,2*np.pi,n,False);z=np.linspace(0,1,mm);T,Z=np.meshgrid(t,z);X,Y=pol(az,r);k=.40+.62*crista(np.cos(T)*1.5+s,np.sin(T)*1.5+Z*.9,6,s)+.30*fbm(np.cos(T)*3+s,np.sin(T)*3+Z*3,4,s+2);zz=Z*h/13;k*=1+.10*(np.clip(((zz+fbm(np.cos(T)*2+s,np.sin(T)*2,2,s))%1)/.75,0,1)-.5);k*=np.where(Z>.9,np.sqrt(np.clip(1-((Z-.9)/.1)**2,0,1)),1)*(1.15-.35*Z+.25*np.exp(-Z*14))
        v=np.stack([X+np.cos(T)*w*k,Y+np.sin(T)*w*k*.8,-24+Z*(h+24)*(1+.12*fbm(np.cos(T)*2+s,np.sin(T)*2,4,s+3))],-1).reshape(-1,3);i=np.arange(n*mm).reshape(mm,n);j=np.roll(i,-1,1);malha('pilha',v,np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4),suave=True).data.materials.append(ROCHA)
    for az,r,w,h,s in((-58,700,75,170,1),(-49,760,40,120,2),(-30,980,60,190,3),(-25,1050,34,110,4),(-6,1500,70,150,5),(14,1150,48,170,6),(19,1180,26,90,7),(37,720,60,190,8),(45,800,90,130,9),(63,760,60,210,10),(74,700,90,150,11),(-76,620,80,200,12)): pilha(az,r,w,h,s)
    x,y=pol(37,720);templo([x,y,188],2.4,20,ruina=.35);x,y=pol(-58,700);templo([x,y,168],2.8,-15,ruina=.1)
    aqueduto(pol(39,720),pol(60,760),12,120,170,(5,6));aqueduto(pol(-52,660),pol(-31,960),11,96,140,(7,))
    for i in range(13):
        x,y=pol(-14+i*1.25,430+rg.uniform(-8,8));cil([x,y,-20],4.2,3.4,rg.uniform(32,66),n=12)
    x,y=pol(-9,432);cx([x,y,46],[40,10,8]);fecha('arq');x,y=pol(8,560);escultura('gothic_statue',(x,y,-60),190,-10)
else:
    serra(2300,3900,lambda x,y,q,a:-60+jan(q)*(120+1150*crista(x*.0016,y*.0016,7,3)**1.7*(.4+.9*fbm(a*.04,q*0+3,3,9))))
    f=serra(900,1500,lambda x,y,q,a:-60+jan(q,.4,.6)*(40+640*crista(x*.0052,y*.0030,7,11)**2.2*(.3+.9*fbm(a*.05,q*0,3,17))))
    for k in range(27):
        az=-70+k*5.2;x,y=pol(az,760);g=-az
        if k in(11,12): continue
        hh=rg.choice([-46,-22,0,0,14,26]);MM=pos([x,y,hh],1,g);[cx([(i-3)*10.6,0,20-(rg.uniform(4,34) if rg.random()<.22 else 0)],[10.7,30,170],MM) for i in range(7)];[cx([(i-3)*10.5,-13,110],[6,5,12],MM) for i in range(7) if rg.random()<.7];[cx([(i-1.5)*18,-19,4],[7,14,190],MM) for i in range(4)];cx([0,-17,78],[74,6,5],MM);cx([0,-17,42],[74,4,3],MM)
        for i in range(3): cx([(i-1)*18,-15.5,56],[8,2,20],MM)
        if k%4==1: x,y=pol(az,745);cil([x,y,-60],27,23,235,n=16);cil([x,y,172],29,29,8,n=16);[cx([26*math.cos(t),26*math.sin(t),186],[7,7,14],pos([x,y,0],1,0)) for t in np.arange(10)*.628]
    for s in(-1,1): x,y=pol(-10.2+s*4.6,735);cx([x,y,60],[36,44,270]);cx([x,y,200],[46,54,14])
    x,y=pol(-10.2,735);cx([x,y,176],[96,34,30]);[[cil([x+(i-10)*22+0*k,y-60-k*30,150-60*math.sin(i/20*math.pi)],7,7,16,n=8) for i in range(21)] for k in range(2)];fecha('arq')
    for az,r,h,g in((17,600,250,-15),(-36,640,230,25),(46,620,230,-40)): x,y=pol(az,r);escultura('gothic_statue',(x,y,-70),h,g)
sc.render.engine='CYCLES';sc.cycles.samples=AM;sc.cycles.use_denoising=True;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=4
W,H=3072,384;sc.render.resolution_x,sc.render.resolution_y=W,H
cam=bpy.data.cameras.new('c');cam.type='PANO';co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,0,28);co.rotation_euler=(math.pi/2,0,0);cam.clip_end=20000
for q in(cam,getattr(cam,'cycles',None)):
    if q is not None and hasattr(q,'panorama_type'):
        q.panorama_type='EQUIRECTANGULAR';q.longitude_min,q.longitude_max=-math.pi/2,math.pi/2;q.latitude_min,q.latitude_max=math.radians(-4),math.radians(18.5)
l=bpy.data.lights.new('s','SUN');l.energy=3.6;l.angle=.03;lo=bpy.data.objects.new('s',l);sc.collection.objects.link(lo);d=mathutils.Vector((.93,.12,.36));lo.rotation_euler=d.to_track_quat('Z','Y').to_euler()
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.34
w.mist_settings.start=380;w.mist_settings.depth=3600;w.mist_settings.falloff='LINEAR'
vl=sc.view_layers[0];vl.use_pass_mist=True;sc.view_settings.view_transform='Raw'
try: sc.render.image_settings.media_type='MULTI_LAYER_IMAGE'
except Exception as e: print('mt',e)
sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
sc.render.filepath=f'{R}/exr/{TIPO}.exr';bpy.ops.render.render(write_still=True);print('ok',TIPO,flush=True)
