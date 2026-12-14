"""Pack the playable character, native control cages and reference boards together."""
from pathlib import Path
import json
import bpy
from mathutils import Vector, Euler
from math import pi
ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/'art/moling'
OUT=ROOT/'output/atelier'
OUT.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.render.fps=24
scene.unit_settings.system='METRIC'
bpy.ops.import_scene.gltf(filepath=str(ROOT/'public/actors/moling-hd.glb'),
                         import_shading='NORMALS', merge_vertices=False)
rig=next(o for o in scene.objects if o.type=='ARMATURE')
rig.name='Mo Ling'
rig.show_in_front=False
rig.data.display_type='STICK'
for a in bpy.data.actions:a.use_fake_user=True
print('clips',list(bpy.data.actions.keys()),'bones',len(rig.data.bones))
# Keep the subdivision stack available separately from the skinned export.
with bpy.data.libraries.load(str(ART/'controls.blend')) as (data,loaded):
    loaded.collections=[name for name in data.collections if name.startswith('COL_')]
for col in loaded.collections:
    scene.collection.children.link(col)
    col.hide_render=col.hide_viewport=True
refs=bpy.data.collections.new('References')
scene.collection.children.link(refs)
for i,f in enumerate((ART/'turnaround.png',ART/'expressions.png',ROOT/'public/art/cover.png')):
    obj=bpy.data.objects.new(f.stem,None)
    refs.objects.link(obj)
    obj.empty_display_type='IMAGE'
    img=bpy.data.images.load(str(f))
    img.pack()
    obj.data=img
    obj.empty_display_size=2.8
    obj.rotation_euler[0]=pi/2
    obj.location=(-3+3*i,.65,1)
refs.hide_render=refs.hide_viewport=True
studio=bpy.data.collections.new('Portrait studio')
scene.collection.children.link(studio)
center=Vector((0,0,.855))
for i,(pos,energy,size) in enumerate([((-2,-4,3.6),300,3),((3,-2,1.5),130,3),((1,2,3.5),380,2)]):
    light=bpy.data.lights.new(['Key','Fill','Edge'][i],'AREA')
    light.energy=energy
    light.shape='DISK'
    light.size=size
    ob=bpy.data.objects.new(light.name,light)
    studio.objects.link(ob)
    ob.location=pos
    ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
cam=bpy.data.cameras.new('Turnaround')
cam.type='ORTHO'
cam.ortho_scale=2.04
obj=bpy.data.objects.new(cam.name,cam)
studio.objects.link(obj)
scene.camera=obj
obj.location=(0,-4,.855)
obj.rotation_euler=(pi/2,0,0)
scene.render.resolution_x=1024
scene.render.resolution_y=1024
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('Indigo')
scene.world.color=(.086,.096,.137)
scene.frame_set(1)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=rig
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.shading.type='SOLID'
            v.shading.color_type='VERTEX'
            v.shading.light='STUDIO'
            v.region_3d.view_distance=2.48
            v.region_3d.view_location=center
            v.region_3d.view_rotation=Euler((pi/2,0,0)).to_quaternion()
            v.region_3d.view_perspective='ORTHO'
# A distinct face object name keeps Blender's auto-suffixes out of handoffs.
face=next(o for o in scene.objects if o.type=='MESH' and o.data.shape_keys and not o.get('orchid_role'))
face.name='Moling Face'
scene.frame_end=round(4.8*scene.render.fps)
bpy.ops.file.pack_all()
target=OUT/'Moling.blend'
bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(target),load_ui=False)
objects=list(bpy.context.scene.objects)
rig=next(o for o in objects if o.type=='ARMATURE')
cages=[o for o in objects if o.get('orchid_role')]
helpers={b.custom_shape for b in rig.pose.bones}
body=[o for o in objects if o.type=='MESH' and not o.get('orchid_role') and o not in helpers]
shapes=[k.name for o in body if o.data.shape_keys for k in o.data.shape_keys.key_blocks[1:]]
summary=dict(bones=len(rig.data.bones),actions=list(bpy.data.actions.keys()),
             meshes=[o.name for o in body],vertices=sum(len(o.data.vertices) for o in body),
             shapes=shapes,controlMeshes=len(cages),packed=[i.name for i in bpy.data.images if i.packed_file])
print(summary)
assert summary['bones']==58 and rig.data.bones.get('Vial')
assert all(any(k in name for name in summary['actions']) for k in ('idle','run','aim','inspect'))
assert all(k in shapes for k in ('Smile','Focus','Speak','Surprise','Concern','BlinkLeft','BlinkRight'))
assert len(cages)>=29 and len(summary['packed'])>=6
assert all(im.packed_file for im in bpy.data.images if im.source=='FILE' and im.filepath)
assert len(body)==2 and all(o.find_armature()==rig for o in body)
(OUT/'blender.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO'
scene.display.shading.color_type='VERTEX'
scene.display.shading.show_specular_highlight=False
scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='WORLD'
scene.display.shading.curvature_ridge_factor=.4
scene.render.resolution_x=640
scene.render.resolution_y=960
scene.render.filepath=str(OUT/'blender-check.png')
bpy.ops.render.render(write_still=True)
