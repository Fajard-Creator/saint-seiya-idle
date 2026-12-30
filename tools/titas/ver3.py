# foto rápida de barro/cor com Cycles. uso: foto(V,F,arq,cam,alvo,...) 
import bpy,numpy as np,math,mathutils
def limpa():bpy.ops.wm.read_factory_settings(use_empty=True)
def malha(V,F,nome='m',cor=None,liso=True):
    me=bpy.data.meshes.new(nome);F=[ [int(i) for i in dict.fromkeys(f)] for f in F];me.from_pydata([tuple(map(float,(v[0],-v[2],v[1]))) for v in V],[],F);me.update()
    o=bpy.data.objects.new(nome,me);bpy.context.scene.collection.objects.link(o)
    if liso:me.shade_smooth()
    m=bpy.data.materials.new(nome);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.55;b.inputs['Base Color'].default_value=(.55,.5,.45,1)
    if cor is not None:
        a=me.color_attributes.new('c','FLOAT_COLOR','POINT');c=np.ones((len(V),4),np.float32);c[:,:3]=cor;a.data.foreach_set('color',c.ravel())
        n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='c';m.node_tree.links.new(n.outputs[0],b.inputs['Base Color'])
    me.materials.append(m);return o
def foto(arq,pos,alvo,w=640,h=640,fov=30,amostras=12,ceu=.5,sol=3.5,dirsol=(-.6,-.8,.9)):
    sc=bpy.context.scene;c=lambda p:mathutils.Vector((p[0],-p[2],p[1]))
    cam=sc.objects.get('cam')
    if not cam:
        cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));sc.collection.objects.link(cam);sc.camera=cam
        l=bpy.data.lights.new('sol','SUN');l.energy=sol;l.angle=.1;so=bpy.data.objects.new('sol',l);sc.collection.objects.link(so);so.rotation_euler=mathutils.Vector(dirsol).to_track_quat('Z','Y').to_euler()
        wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.35,.42,.55,1);wd.node_tree.nodes['Background'].inputs[1].default_value=ceu
    cam.data.angle=math.radians(fov);cam.data.clip_end=1e4;cam.location=c(pos);cam.rotation_euler=(c(alvo)-c(pos)).to_track_quat('-Z','Y').to_euler()
    r=sc.render;r.engine='CYCLES';sc.cycles.samples=amostras;sc.cycles.use_denoising=True;r.threads_mode='FIXED';r.threads=3;r.resolution_x=w;r.resolution_y=h;r.image_settings.file_format='JPEG';r.filepath=arq
    bpy.ops.render.render(write_still=True)
