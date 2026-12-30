import bpy as b, mathutils, os
b.ops.wm.read_factory_settings(use_empty=True)
b.ops.import_scene.gltf(filepath=os.path.abspath('public/apex.glb'))
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.use_denoising=False;s.render.film_transparent=True
s.render.resolution_x=768;s.render.resolution_y=576;s.render.resolution_percentage=100
s.world=b.data.worlds.new('Softbox');s.world.color=(.62,.7,.85)
b.ops.object.camera_add(location=(0,-7,2.8));cam=b.context.object;s.camera=cam;cam.data.lens=70
cam.rotation_euler=(mathutils.Vector((0,0,.33))-cam.location).to_track_quat('-Z','Y').to_euler()
b.ops.object.light_add(type='SUN',location=(0,0,5));light=b.context.object;light.data.energy=3;light.rotation_euler=(.5,-.6,0)
s.view_settings.view_transform='Standard'
for name in ['ember','tide']:
 s.render.filepath=os.path.abspath('public/'+name+'.png');b.ops.render.render(write_still=True)
 b.data.materials['Solar'].node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.01,.46,1,1)
