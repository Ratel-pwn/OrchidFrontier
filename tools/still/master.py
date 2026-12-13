"""Blender bridge. Basis is the authored rest mesh. Retouch stores the cumulative edit."""
from pathlib import Path
from mathutils import Euler,Matrix
from math import pi
import bpy,sys,hashlib,struct,json,numpy as np
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output/still'
ART=ROOT/'art/moling'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
bpy.context.preferences.filepaths.save_version=0
def digest(x):return hashlib.sha256(np.ascontiguousarray(x).tobytes()).hexdigest()
def coords(v):
    a=np.empty((len(v),3),'f')
    v.foreach_get('co',a.ravel())
    return a
def topology(o):
    ids=np.empty(len(o.data.loops),'<u4')
    o.data.loops.foreach_get('vertex_index',ids)
    return digest(ids)
def check(ok,obj):
    if not ok:raise ValueError('Unsupported changes to '+obj)
def build():
    p=OUT/'study.glb'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(p),import_shading='NORMALS',merge_vertices=False)
    raw=p.read_bytes()
    length=struct.unpack_from('<I',raw,12)[0]
    doc=json.loads(raw[20:20+length])
    sc=bpy.context.scene
    keys={}
    for i,name in [(5,'01 · 五官与耳饰'),(11,'02 · 发束与发簪'),(17,'03 · 上衣与领饰'),(21,'04 · 手套与鞋靴'),(25,'05 · 裙摆与刺绣'),(29,'06 · 腰饰与挂链'),(99,'07 · 原画')]:
        keys[i]=bpy.data.collections.new(name)
        sc.collection.children.link(keys[i])
    edit=ART/'still/adjust.npz'
    previous=dict(np.load(edit,allow_pickle=False)) if edit.exists() and '--base' not in args else {}
    for mesh in doc['meshes']:
        name=mesh['name']
        o=bpy.data.objects[name]
        pos=coords(o.data.vertices)
        a=doc['accessors'][mesh['primitives'][0]['attributes']['POSITION']]
        k=doc['bufferViews'][a['bufferView']]['byteOffset']
        orig=np.frombuffer(raw,'f',count=3*a['count'],offset=28+length+k).reshape(-1,3)
        check(pos.shape==orig.shape and np.max(abs(orig-pos[:,[0,2,1]]*[1,1,-1]))<1e-6,name+' vertex order')
        check(topology(o)==o['topology'],name+' indices')
        for cl in list(o.users_collection):cl.objects.unlink(o)
        keys[next(i for i in keys if int(name[:2])<=i)].objects.link(o)
        basis=o.shape_key_add(name='Basis',from_mix=False)
        target=o.shape_key_add(name='Retouch',from_mix=False)
        if name in previous:
            change=previous.pop(name)
            check(str(previous.pop(name+'_topology'))==o['topology'],name)
            pos-=change[:,[0,2,1]]*[.001,-.001,.001]
            basis.data.foreach_set('co',pos.ravel())
            o.data.vertices.foreach_set('co',pos.ravel())
        target.value=1
        o.active_shape_key_index=1
        o['rest_sha256']=digest(pos)
        o.lock_location=o.lock_rotation=o.lock_scale=(True,)*3
    check(not previous,'orphan edits')
    sc['parts']=json.dumps(sorted(m['name'] for m in doc['meshes']))
    refs=keys[99]
    for file,width,x,z in [('expressions.png',.803,.26,1.45),('turnaround.png',3.217,1.093,.837)]:
        im=bpy.data.images.load(str(ART/file))
        ob=bpy.data.objects.new(file,None)
        ob.empty_display_type='IMAGE'
        ob.data=im
        ob.empty_display_size=width
        ob.location=(x,.46,z)
        ob.rotation_euler=(pi/2,0,0)
        ob.hide_render=True
        refs.objects.link(ob)
    refs.hide_viewport=True
    sc.world=bpy.data.worlds.new('Lavender')
    sc.world.color=(.125,.106,.145)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=bpy.data.objects['01_Cranium__skin']
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.overlay.show_overlays=False
                v.shading.type='SOLID'
                v.shading.color_type='VERTEX'
                v.shading.light='STUDIO'
                v.shading.show_specular_highlight=False
                v.region_3d.view_distance=.38
                v.region_3d.view_location=(0,0,1.565)
                v.region_3d.view_rotation=Euler((pi/2,0,0)).to_quaternion()
                v.region_3d.view_perspective='ORTHO'
    bpy.ops.file.pack_all()
    if '--brush' in args:
        sys.path.insert(0,str(Path(__file__).parent))
        from chisel import soften
        soften(bpy.data.objects,coords)
    target=OUT/('Brush.blend' if '--brush' in args else 'Moling.blend')
    bpy.ops.wm.save_as_mainfile(filepath=str(target),compress=True)
    return target
def capture(path):
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()),load_ui=False,use_scripts=False)
    obs={o.name:o for o in bpy.context.scene.objects if o.type=='MESH'}
    check(sorted(obs)==json.loads(bpy.context.scene['parts']),'mesh names')
    writes={}
    edits={}
    for name,o in obs.items():
        check(not o.modifiers and not o.parent and o.matrix_world==Matrix.Identity(4),name+' transform')
        check(topology(o)==o['topology'],name+' connectivity')
        keys=o.data.shape_keys.key_blocks
        check(list(keys.keys())==['Basis','Retouch'] and keys[1].value==1 and not keys[1].mute,name+' shape keys')
        rest=coords(keys[0].data)
        check(digest(rest)==o['rest_sha256'] and np.array_equal(coords(o.data.vertices),rest),name+' rest')
        delta=coords(keys[1].data)-rest
        check(np.isfinite(delta).all(),name+' coordinates')
        if delta.any():
            d=delta[:,[0,2,1]]*np.array([1000,1000,-1000],'f')
            writes[name]=d
            writes[name+'_topology']=o['topology']
            edits[name]=dict(edited=int(np.any(delta!=0,axis=1).sum()),max_mm=float(np.linalg.norm(d,axis=1).max()))
    packed=[i.name for i in bpy.data.images if i.packed_file]
    check(len(packed)>=4,'missing textures or references')
    report={'meshes':len(obs),'vertices':sum(len(o.data.vertices) for o in obs.values()),'packed':packed,'layers':edits}
    print(report)
    (OUT/'master.json').write_text(json.dumps(report,indent=2),encoding='utf8',newline='\n')
    np.savez_compressed(OUT/'retouch.npz',**writes)
if '--capture' in args:capture(Path(args[args.index('--capture')+1]))
else:capture(build())
