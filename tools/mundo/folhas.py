import bpy,sys,math,numpy as np,mathutils
R=sys.argv[1];SO=sys.argv[2:]
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
rg=np.random.default_rng(21);n3=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def mat_cor(n,c,r=.8):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Specular IOR Level'].default_value=.1;return m
def mat_vc(n):
    m=mat_cor(n,(1,1,1));a=m.node_tree.nodes.new('ShaderNodeVertexColor');a.layer_name='cor';m.node_tree.links.new(a.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color']);return m
def mat_foto(n,arq,ganho=1.,cor=(1,1,1),sat=1.):
    m=mat_cor(n,(1,1,1));t=m.node_tree;i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(arq);b=t.nodes['Principled BSDF'];h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=ganho;mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;mx.inputs[7].default_value=(*cor,1)
    t.links.new(i.outputs[0],h.inputs['Color']);t.links.new(h.outputs[0],mx.inputs[6]);t.links.new(mx.outputs[2],b.inputs['Base Color'])
    bw=t.nodes.new('ShaderNodeRGBToBW');g=t.nodes.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=.012;t.links.new(i.outputs[0],bw.inputs[0]);t.links.new(bw.outputs[0],g.inputs[0]);t.links.new(g.outputs[0],b.inputs['Alpha']);return m
V,F,UV,C,MI=[],[],[],[],[];MATS=[]
def zera(): [x.clear() for x in (V,F,UV,C,MI,MATS)];[bpy.data.objects.remove(o) for o in list(sc.objects)]
def add(v,f,uv=None,c=(1,1,1),mi=0):
    b=sum(len(a) for a in V);v=np.asarray(v,float);V.append(v);f=np.asarray(f);F.append(f+b);UV.append(np.zeros((len(v),2)) if uv is None else np.asarray(uv,float));C.append(np.broadcast_to(np.asarray(c,float),(len(v),3)).copy());MI.append(np.full(len(f),mi))
def monta():
    v,f,uv,c,mi=(np.concatenate(x) for x in (V,F,UV,C,MI));m=bpy.data.meshes.new('m');m.vertices.add(len(v));m.vertices.foreach_set('co',v.astype(np.float32).ravel());m.loops.add(f.size);m.loops.foreach_set('vertex_index',f.ravel());m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1]));m.polygons.foreach_set('loop_total',np.full(len(f),f.shape[1]));m.polygons.foreach_set('material_index',mi);m.polygons.foreach_set('use_smooth',np.ones(len(f),bool))
    l=m.uv_layers.new(name='uv');l.data.foreach_set('uv',uv[f.ravel()].astype(np.float32).ravel());a=m.color_attributes.new('cor','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel());m.update();m.validate()
    for x in MATS: m.materials.append(x)
    o=bpy.data.objects.new('m',m);sc.collection.objects.link(o);return o
def folha(p,d,nor,L,W,ret,curva=.25,mi=0,c=(1,1,1),seg=4):
    d=n3(np.asarray(d,float));nor=np.asarray(nor,float);nor=n3(nor-d*(nor@d));s=np.cross(d,nor);t=np.linspace(0,1,seg+1);q=np.asarray(p)+np.outer(t*L,d)-np.outer(curva*L*t**2,nor);x0,y0,x1,y1=ret
    v=np.concatenate([q-s*W/2,q+s*W/2]);uv=np.concatenate([np.c_[np.full(seg+1,x0),y0+(y1-y0)*t],np.c_[np.full(seg+1,x1),y0+(y1-y0)*t]]);i=np.arange(seg);add(v,np.stack([i,i+1,i+seg+2,i+seg+1],1),uv,c,mi)
def tubo(P,r,mi=0,c=(1,1,1),n=6):
    P=np.asarray(P,float);k=len(P);r=np.broadcast_to(r,k) if np.ndim(r)==0 else np.asarray(r);T=n3(np.gradient(P,axis=0));u=n3(np.cross(T,[.31,.2,.93]));w=np.cross(T,u);a=np.arange(n)*2*np.pi/n
    v=(P[:,None]+r[:,None,None]*(np.cos(a)[None,:,None]*u[:,None]+np.sin(a)[None,:,None]*w[:,None])).reshape(-1,3);i=np.arange((k-1)*n).reshape(k-1,n);j=np.roll(i,-1,1);add(v,np.stack([i,j,j+n,i+n],-1).reshape(-1,4),None,c,mi)
LF=[(.012,.60,.150,.985),(.160,.61,.335,.975),(.362,.60,.485,.97),(.52,.63,.655,.985),(.015,.02,.185,.375),(.215,.0,.355,.42)]
LF=[(a,b,c,d) for a,b,c,d in LF]
ISL=R+'/mod/island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg'
def curva(p,d,L,g=0.,n=10,ondas=.12):
    P=[np.asarray(p,float)];d=n3(np.asarray(d,float))
    for i in range(n): d=n3(d+rg.normal(0,ondas,3)*[1,.6,1]+[0,0,g/n]);P.append(P[-1]+d*L/n)
    return np.array(P)
# espaco da celula: x -0.5..0.5, z 0..1, camera olha +y (vem de -y)
def ramo(nf,L,W,ab,larg,altura=.92,sub=5,ts=1.):
    MATS[:]=[mat_foto('f',ISL,1.5*ts),mat_cor('g',(.20,.14,.09))]
    eixos=[curva((0,0,0),(rg.normal(0,.05),0,1),altura,0,14,.07)]
    for k in range(sub):
        q=.10+.62*(k+.5)/sub;e=eixos[0][int(q*14)];s=1 if k%2 else -1;eixos.append(curva(e,(s*rg.uniform(.7,1.05)*larg,rg.normal(0,.35),rg.uniform(.55,.9)),altura*(1-q)*rg.uniform(.62,.86),.25,9,.09))
    for E in eixos:
        tubo(E,np.linspace(.0075,.002,len(E)),1);m=max(4,int(nf*len(E)/15));T=np.gradient(E,axis=0)
        for i in range(m):
            t=(i+.8)/m*(len(E)-1);a=int(min(t,len(E)-2));p=E[a]+(E[a+1]-E[a])*(t-a);d=n3(T[a]);s=1 if i%2 else -1;lado=n3(np.cross(d,[0,-1,0]))*s;dd=d*rg.uniform(.45,.95)+lado*ab*rg.uniform(.7,1.2)+np.array([0,rg.normal(0,.45),0]);folha(p,dd,[rg.normal(0,.5),-1,rg.normal(.25,.4)],L*rg.uniform(.75,1.15)*(1-.35*t/len(E)),W*rg.uniform(.85,1.15),LF[rg.choice([0,1,1,3,4,4,5])],rg.uniform(-.05,.3))
def oliva1(): ramo(26,.165,.040,.85,.95,ts=1.05)
def oliva2(): ramo(24,.15,.038,.95,1.25,.86,7,1.05)
def louro1(): ramo(15,.235,.085,.85,.95,.86,4,.9)
def louro2():
    ramo(15,.21,.062,.8,1.05,.84,5,.95);m=mat_foto('fl',R+'/mod/periwinkle_plant/textures/periwinkle_plant_diff_1k.jpg',1.35);MATS.append(m)
    for _ in range(26):
        a=rg.uniform(0,6.28);r=.33*rg.uniform(.1,1)**.6;p=np.array([math.cos(a)*r*1.05,-.13-rg.uniform(0,.1),.62+math.sin(a)*r*.85]);folha(p,[rg.normal(),rg.normal(0,.25),rg.normal()],[rg.normal(0,.45),-1,rg.normal(.2,.45)],.115,.115,(.283,.505,.535,.76),.05,2)
def cip(seed,larg):
    MATS[:]=[mat_vc('v')];E=curva((0,0,0),(0,0,1),.95,0,20,.03);tubo(E,np.linspace(.012,.002,21),0,(.10,.075,.045))
    for i in range(120):
        t=(i/120)**.92;p=E[min(19,int(t*20))];s=1 if i%2 else -1;L=larg*(1-t*.80)*rg.uniform(.75,1.1);e=curva(p,(s*rg.uniform(.35,.8),rg.normal(0,.5),1),L,.6,7,.08);v=rg.uniform(.7,1.25);tubo(e,np.linspace(.0085,.0025,8),0,np.array([.075,.135,.055])*v,5)
        for k in range(8):
            q=e[rg.integers(1,8)];f=curva(q,(rg.normal(0,.7),rg.normal(0,.4),1),L*.34*rg.uniform(.5,1.1),.4,4,.1);tubo(f,np.linspace(.0085,.003,5),0,np.array([.085,.165,.06])*v*rg.uniform(.8,1.3),4)
def cipreste1(): cip(1,.40)
def cipreste2(): cip(2,.52)
def pin(sub,ag):
    MATS[:]=[mat_vc('v')];ex=[curva((0,0,0),(0,0,1),.62,0,8,.06)]
    for k in range(sub): s=1 if k%2 else -1;ex.append(curva(ex[0][2+k%6],(s*rg.uniform(.6,1.2),rg.normal(0,.4),.8),.36*rg.uniform(.7,1.1),.4,6,.08))
    for E in ex:
        tubo(E,np.linspace(.013,.006,len(E)),0,(.16,.10,.06))
        for q in range(ag):
            a=rg.integers(len(E)//2,len(E));p=E[a];d=n3(E[a]-E[a-1]);w=n3(d*rg.uniform(-.1,1.3)+rg.normal(0,.75,3));L=rg.uniform(.16,.25);e=np.array([p+w*L*t+[0,0,.035*t*t] for t in np.linspace(0,1,5)]);tubo(e,np.array([.0032,.0034,.003,.0022,.0008]),0,np.array([.10,.19,.055])*rg.uniform(.65,1.45),3)
def pinho1(): pin(6,115)
def pinho2(): pin(9,85)
def lamina(x,L,inc,W,c0,c1,y=0.):
    n=9;t=np.linspace(0,1,n);s=rg.choice([-1,1]);z=L*(t-.22*abs(inc)*t**2.4);xx=x+inc*L*.62*t**2;P=np.c_[xx,np.full(n,y)+rg.normal(0,.05)*t,z];w=W*np.clip(1.15-t,0,1)**.7*np.where(t<.1,.7,1);v=np.concatenate([P-np.c_[w/2,0*w,0*w],P+np.c_[w/2,0*w,0*w]]);i=np.arange(n-1);c=np.array(c0)[None]*(1-t[:,None])+np.array(c1)[None]*t[:,None];b=sum(len(a) for a in V);add(v,np.stack([i,i+1,i+n+1,i+n],1),None,(1,1,1));C[-1]=np.concatenate([c,c])*rg.uniform(.75,1.25);return P
def relva1():
    MATS[:]=[mat_vc('v')]
    for _ in range(150): x=rg.normal(0,.15);lamina(np.clip(x,-.34,.34),rg.uniform(.35,.95)*(1-.7*abs(x)),rg.normal(x*1.6,.35),rg.uniform(.010,.020),(.045,.07,.02),(.24,.31,.09),rg.uniform(-.1,.1))
def relva2():
    MATS[:]=[mat_vc('v')]
    for k in range(105):
        x=rg.normal(0,.13);P=lamina(np.clip(x,-.32,.32),rg.uniform(.35,.98)*(1-.6*abs(x)),rg.normal(x*1.5,.32),rg.uniform(.007,.013),(.12,.09,.035),(.50,.38,.16),rg.uniform(-.1,.1))
        if k%4==0 and P[-1,2]>.45:
            for j in range(16): q=P[-1-min(j//5,3)]+rg.normal(0,.007,3);tubo(np.array([q,q+[rg.normal(0,.012),0,.035]]),np.array([.007,.0015]),0,np.array([.62,.46,.22])*rg.uniform(.7,1.2),4)
def asfodelo():
    MATS[:]=[mat_vc('v')]
    for _ in range(60): x=rg.normal(0,.12);lamina(x,rg.uniform(.25,.5),rg.normal(x*3,.4),rg.uniform(.012,.022),(.05,.08,.03),(.20,.29,.12),rg.uniform(-.1,.1))
    for k in range(9):
        x=rg.uniform(-.24,.24);e=curva((x*.4,rg.uniform(-.1,.1),0),(x*.9,0,1),rg.uniform(.68,.96),.2,12,.05);tubo(e,np.linspace(.007,.003,13),0,(.16,.20,.09))
        for j in range(34):
            t=.52+.48*j/34;p=e[min(12,int(t*12))]+(e[min(12,int(t*12)+1)]-e[min(12,int(t*12))])*((t*12)%1);r=.034*(1.15-(t-.5)*1.7)
            for q in range(5): a=q*1.257+j;d=np.array([math.cos(a),math.sin(a)*.8,.35]);tubo(np.array([p,p+d*r*.6,p+d*r]),np.array([.003,.0095,.003]),0,np.array([.72,.52,.68])*rg.uniform(.75,1.25),4)
def modelo(n,ob,giro=0,e=1.,ganho=1.):
    bpy.ops.import_scene.gltf(filepath=f'{R}/mod/{n}/{n}.gltf');os_=[o for o in sc.objects if o.type=='MESH'];k=[o for o in os_ if o.name.startswith(ob)][0]
    for o in os_:
        if o is not k: bpy.data.objects.remove(o)
    bb=np.array([k.matrix_world@mathutils.Vector(c) for c in k.bound_box]);c=(bb.min(0)+bb.max(0))/2;s=.96/max(bb[:,0].max()-bb[:,0].min(),bb[:,2].max()-bb[:,2].min())*e;k.matrix_world=mathutils.Matrix.Scale(s,4)@mathutils.Matrix.Translation((-c[0],-c[1],-bb[:,2].min()))@k.matrix_world
def gazania(): modelo('flower_gazania','flower_gazania_h')
def samambaia(): modelo('fern_02','fern_02_b')
def galhos(p,d,L,r,n,mi,c,ang,plano,E,fator=.76):
    e=curva(p,d,L,.1,5,.10 if not plano else .06);E.append((e,r,r*.72));
    if n==0: return
    for s in ((-1,1) if rg.random()<.86 else (-1,0,1)):
        t=e[-1]-e[-2];t=n3(t);a=ang*rg.uniform(.6,1.25)*s;ca,sa=math.cos(a),math.sin(a);q=np.array([t[0]*ca+t[2]*sa,t[1]+(0 if plano else rg.normal(0,.3)),-t[0]*sa+t[2]*ca]);galhos(e[-1],q,L*fator*rg.uniform(.75,1.15),r*.70,n-1,mi,c,ang,plano,E,fator)
def seco():
    MATS[:]=[mat_vc('v')];E=[];galhos((0,0,0),(0,0,1),.27,.022,6,0,None,.55,False,E,.77)
    for e,a,b in E: tubo(e,np.linspace(a,b,len(e)),0,np.array([.26,.19,.14])*rg.uniform(.7,1.2))
def leque():
    MATS[:]=[mat_vc('v')];E=[];galhos((0,0,0),(0,0,1),.17,.021,8,0,None,.42,True,E,.86)
    for e,a,b in E: tubo(e,np.linspace(a,b,len(e)),0,np.array([.80,.80,.80])*rg.uniform(.7,1.2),5)
CEL=['oliva1','oliva2','louro1','louro2','cipreste1','cipreste2','pinho1','pinho2','relva1','relva2','gazania','asfodelo','samambaia','seco','leque']
sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.use_denoising=False;sc.cycles.transparent_max_bounces=24;sc.render.film_transparent=True;sc.render.threads_mode='FIXED';sc.render.threads=4;sc.render.resolution_x=sc.render.resolution_y=512;sc.view_settings.view_transform='Raw'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_mode='RGBA'
for i,n in enumerate(CEL):
    if SO and n not in SO: continue
    zera();rg=np.random.default_rng(40+i);globals()[n]()
    if V: monta()
    v=np.concatenate([np.array([o.matrix_world@q.co for q in o.data.vertices]) for o in sc.objects if o.type=='MESH']);x0,x1,z1=v[:,0].min(),v[:,0].max(),v[:,2].max();e=max(x1-x0,z1)*1.02;xc=0 if abs(x0+x1)<.35*e else (x0+x1)/2
    cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=max(e,2*max(abs(x0-xc),abs(x1-xc))*1.01);co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(xc,-5,cam.ortho_scale/2-.004);co.rotation_euler=(math.pi/2,0,0)
    l=bpy.data.lights.new('s','SUN');l.energy=1.6;l.angle=.6;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.5,.25,0);sc.collection.objects.link(lo)
    sc.render.filepath=f'{R}/cel/{n}.exr';bpy.ops.render.render(write_still=True);print('ok',n,round(cam.ortho_scale,2),flush=True)
