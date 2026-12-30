# Blender coordinates: +Y is forward, +Z up
import bpy as b, math as m
b.ops.wm.read_factory_settings(use_empty=True)
def material(name,hex,rough=.32,metal=.35):
 a=b.data.materials.new(name);a.use_nodes=True
 s=a.node_tree.nodes['Principled BSDF']
 s.inputs['Base Color'].default_value=[((hex>>i&255)/255)**2.2 for i in (16,8,0)]+[1]
 s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough
 return a
paint=material('Solar',0xff4511,.23,.48);lime=material('Flash',0xd7ff23);carbon=material('Carbon',0x1d2430,.48);rubber=material('Rubber',0x22232a,.87,0);steel=material('Steel',0xb6cbe0,.2,.86);visor=material('Visor',0x11405b,.12,.8)
def finish(a,bev=0):
 o=b.context.object;o.data.materials.append(a)
 if bev:
  w=o.modifiers.new('Edge','BEVEL');w.width=bev;w.segments=2
 return o
def box(a,x,y,z,w,l,h,r=.008):
 b.ops.mesh.primitive_cube_add(size=1,location=(x,y,z));o=b.context.object;o.dimensions=w,l,h;b.ops.object.transform_apply(location=False,rotation=False,scale=True);return finish(a,r)
def orb(a,x,y,z,w,l,h):
 b.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=(x,y,z));o=finish(a);o.scale=w,l,h;b.ops.object.shade_smooth()
def axle(a,x,y,z,r,l):
 b.ops.mesh.primitive_cylinder_add(vertices=40,radius=r,depth=l,location=(x,y,z),rotation=(0,m.pi/2,0));return finish(a,.012)
def shell(a,x,sections):
 v=[];f=[]
 for j,(y,z,w,h) in enumerate(sections):
  for i in range(16):
   t=i*m.pi/8;v.append((x+w*m.cos(t),y,z+h*m.sin(t)))
   k=j*16+i;n=j*16+(i+1)%16
   if j:f.append((k-16,k,n,n-16))
 f.extend([tuple(range(16)),tuple(range(len(v)-1,len(v)-17,-1))])
 mesh=b.data.meshes.new('Fairing');mesh.from_pydata(v,[],f);mesh.materials.append(a)
 o=b.data.objects.new('Body',mesh);b.context.collection.objects.link(o)
 for p in mesh.polygons:p.use_smooth=True
box(carbon,0,-.25,.115,1.62,2.75,.1)
shell(paint,0,[(-1.8,.35,.16,.17),(-.72,.55,.35,.46),(-.34,.49,.36,.35),(.55,.39,.34,.22),(1.44,.36,.17,.13),(2.18,.21,.115,.09)])
orb(carbon,0,.09,.66,.32,.55,.13);orb(lime,0,.04,.81,.199,.21,.21);orb(visor,0,.105,.83,.203,.18,.095)
orb(carbon,0,-.55,.96,.19,.27,.15);orb(paint,0,-.61,1.015,.156,.33,.12)
for i in range(-5,6):box(carbon,i*.122,-1.71,.195,.023,.68,.22).rotation_euler.x=-.19
box(carbon,0,-1.96,.53,.17,.19,.61)
box(paint,0,-2.068,.4,.14,.025,.12)
for s in [-1,1]:
 shell(paint,s*.497,[(-1.28,.26,.12,.1),(-.55,.345,.24,.2),(.17,.39,.29,.224),(.59,.415,.235,.14)])
 box(carbon,s*.54,.59,.41,.38,.05,.18)
 box(lime,s*.71,-.08,.42,.06,1.12,.075)
 box(carbon,s*.28,.18,.825,.045,.82,.045)
 box(paint,s*.432,.56,.685,.19,.09,.085)
 for y in [-1.38,1.39]:
  w=.41 if y<0 else .34
  axle(rubber,s*.87,y,.36,.36,w)
  for d in [-1,1]:
   x=s*(.87+d*w/2)
   axle(lime,x,y,.36,.28,.012);axle(carbon,x+.009*s*d,y,.36,.256,.018);axle(steel,x+.021*s*d,y,.36,.087,.02)
   for j in range(7):box(steel,x+.021*s*d,y,.36,.014,.43,.017,0).rotation_euler.x=j*m.pi/7
  for h in [.24,.46]:
   for d in [-1,1]:box(carbon,s*.5,y+.12*d,h,.79,.043,.04).rotation_euler.z=-s*d*.36
 box(paint,s*.77,-1.89,.806,.055,.54,.47)
 box(carbon,s*.98,2,.15,.04,.55,.26)
for j in range(3):
 box(carbon,0,2.17-j*.15,.091+j*.047,1.96,.17,.044)
 box(paint if j==2 else carbon,0,-1.73-j*.146,.742+j*.119,1.52,.19,.088).rotation_euler.x=-.34
box(lime,0,-2.115,1.033,1.51,.026,.025)
# Join by material to reduce draw calls
for a in list(b.data.materials):
 obs=[o for o in b.context.scene.objects if o.active_material==a]
 if not obs:continue
 b.ops.object.select_all(action='DESELECT')
 for o in obs:o.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.convert(target='MESH');b.ops.object.join()
b.ops.export_scene.gltf(filepath=__import__('os').path.abspath('public/apex.glb'),export_format='GLB')
