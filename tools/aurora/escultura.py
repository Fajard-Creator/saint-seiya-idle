"""Gera o conjunto votivo do Vale da Alvorada. Blender 4.3, eixos Z para cima."""
import bpy,math,random
from math import sin,cos,pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(81)
V=[];F=[];C=[]
def strip(n,m,fun,col):
 start=len(V)
 for i in range(n+1):
  for j in range(m):
   u=i/n;a=2*pi*j/m
   V.append(fun(u,a));C.append(tuple((v/255)**2.2 for v in col(u,a))+(1,))
   if i:
    k=start+i*m+j;l=start+i*m+(j+1)%m
    F.append((k-m,l-m,l,k))
def mesh(name):
 g=bpy.data.meshes.new(name);g.from_pydata(V,[],F);g.update()
 c=g.color_attributes.new(name='Bronze',type='BYTE_COLOR',domain='POINT')
 for a,v in zip(c.data,C):a.color=v
 obj=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(obj)
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 for p in g.polygons:p.use_smooth=True
 obj.select_set(False);V.clear();F.clear();C.clear()
gold=lambda u,a:(248,184,81) if cos(a)>.1 else (161,79,28)
for side in [-1,1]:
 for layer in range(3):
  for i in range(9-layer):
   h=i/8
   def feather(u,a):
    r=(sin(pi*u)**.63)*(.12+.035*layer)+.001
    x=.51+u*(2.74-1.52*h-.43*layer)
    z=.39-h*.71+u*(.37-1.15*h)+u*u*(1.42-.76*h)+.21*layer
    return (side*(x-r*cos(a)*.46),-.08*layer+.37*u*u+r*.55*sin(a),z+r*cos(a))
   strip(9,8,feather,lambda u,a:gold(u,a) if abs(sin(a))<.01 or u>.86 else [(83,47,29),(166,83,24),(226,147,49)][layer])
for r,w in [(.94,.026),(.83,.057),(.64,.036),(.41,.035)]:
 strip(60,7,lambda u,a:((r+w*cos(a))*sin(2*pi*u),-.24+w*sin(a),(r+w*cos(a))*cos(2*pi*u)),gold)
for j in range(32):
 t=pi*j/16
 def ray(u,a):
  r=.36+u*(1.03 if j%4==0 else .76 if j%2==0 else .42)
  w=.085*sin(pi*u)**.76*cos(a)
  return (r*sin(t)+w*cos(t),-.31+.13*u+.066*sin(a)*sin(pi*u),r*cos(t)-w*sin(t))
 strip(4,4,ray,gold)
strip(14,24,lambda u,a:(.399*sin(pi*u)*cos(a),-.28+.24*cos(pi*u),.399*sin(pi*u)*sin(a)),lambda u,a:(255,202,89) if u>.8 else (188,87,19))
mesh('Helios')
def branch(a,b,r):
 w=Vector(b)-Vector(a);d=w.orthogonal().normalized();e=w.normalized().cross(d)
 strip(4,6,lambda u,t:Vector(a)+w*u+(cos(t)*d+sin(t)*e)*r*(1-.87*u),lambda u,t:(94,62,43))
branch((0,0,-.65),(.15,.04,3.8),.24)
for j in range(15):
 t=j*2.4;h=j/15;R=1.54*(1-h)**.52
 x,y,z=cos(t)*R,sin(t)*R,2.27+h*2.16
 branch((.09,0,1.03+h*2.5),(x,y,z),.11)
 for k in range(3):
  dx,dy,dz=[random.uniform(-.44,.44) for _ in range(3)];f=random.uniform(.75,1.22)
  def leaves(u,a):
   r=sin(pi*u)*(.61+.18*sin(5*a+j)+.16*cos(u*17+a))*f
   return (x+dx+cos(a)*r,y+dy+sin(a)*r,z+dz-.38*cos(pi*u)*f+.18*sin(a*3+u*7+j))
  strip(4,7,leaves,lambda u,a:tuple(min(255,c*f*(.49+.63*u+.1*cos(a))) for c in (157,79+58*h,37)))
  # Pequenos ramos de folhas em leque rompem o contorno da copa.
  for m in range(10):
   a=m*2.4+j
   X=x+dx+.47*cos(a)*f;Y=y+dy+.47*sin(a)*f;Z=z+dz+random.uniform(-.24,.3)
   for q in [-.7,.43]:
    b=a+q;r=random.uniform(.31,.64)
    c=(random.uniform(130,229),random.uniform(62,133)+35*h,random.uniform(18,50))
    i=len(V)
    for u,v,w in [(0,0,0),(.5,-.14,.08),(1,0,random.uniform(-.16,.16)),(.45,.14,.09)]:
     V.append((X+r*u*cos(b)-v*sin(b),Y+r*u*sin(b)+v*cos(b),Z+w))
     C.append(tuple((ch*(.59+.41*u)/255)**2.2 for ch in c)+(1,))
    F.append((i,i+1,i+2,i+3))
mesh('Loureiro')
bpy.ops.export_scene.gltf(filepath='/tmp/aurora.glb',export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_normals=True)
