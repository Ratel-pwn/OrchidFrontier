"""Blender native modelling stage. Run with --background --factory-startup.
Guide coordinates: millimetres, Y up, +Z front. Blender objects: metres, Z up.
The control file, including its unapplied subdivision stack, can be edited and
passed back with --reuse. Only meshes tagged with an orchid_role are compiled.
"""
import sys, json, math
from pathlib import Path
import bpy, bmesh
import numpy as np
from mathutils import Vector
from math import sin,cos,pi
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'output'/'atelier'
OUT.mkdir(exist_ok=True,parents=True)
ARGS=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if '--reuse' in ARGS:
    bpy.ops.wm.open_mainfile(filepath=str(Path(ARGS[ARGS.index('--reuse')+1]).resolve()),load_ui=False)
    if '--edit-check' in ARGS:
        OUT=OUT/'edit-check'
        OUT.mkdir(exist_ok=True)
        key=bpy.data.objects['SM_Moling_Face'].data.shape_keys.key_blocks['Jaw line']
        key.value=0 if key.value>.5 else 1
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=24
scene.render.image_settings.file_format='PNG'
bpy.context.preferences.filepaths.save_version=0

def group(name):
    if name in bpy.data.collections:return bpy.data.collections[name]
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

def to_blender(p):
    x,y,z=p
    return (x/1000,-z/1000,y/1000)

def mesh(name,verts,faces,uv,role,coll,shade):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    ob=bpy.data.objects.new(name,data)
    group(coll).objects.link(ob)
    ob['orchid_role']=role
    ob['value']=float(shade)
    mat=bpy.data.materials.get(role) or bpy.data.materials.new(role)
    mat.diffuse_color=(.52,.44,.75,1) if role=='locks' else (.34,.05,.25,1)
    data.materials.append(mat)
    layer=data.uv_layers.new(name='Flow')
    for l in data.loops:
        layer.data[l.index].uv=uv[l.vertex_index]
    for p in data.polygons:p.use_smooth=True
    return ob

def sheet(region,rows,s=1,light=1.,flow=False):
    # Each lock has an independently shaped leading edge, a low ridge, and a
    # thin returning edge. The tangent rolls around the part, temple and curl.
    cross=[(-1,0),(-.74,.57),(-.22,1),(.44,.88),(.84,.49),(1,0),(.47,-.39),(-.48,-.45)]
    v=[]; uv=[]; faces=[]
    n=len(cross)
    origin=np.array([r[:3] for r in rows])
    for i,(x,y,z,w,h,angle) in enumerate(rows):
        a=math.radians(angle)
        tangent=Vector(origin[min(len(rows)-1,i+1)]-origin[max(0,i-1)]).normalized()
        b=Vector((cos(a),0,-sin(a)))
        d=tangent.cross(b).normalized()
        if d.z<0:d=-d
        b=(b-tangent*b.dot(tangent)).normalized()
        for j,(u,lift) in enumerate(cross):
            p=Vector((x,y,z))+b*(u*w)+d*(lift*h)
            v.append(to_blender((p.x*s,p.y,p.z)))
            uv.append((.5+.49*u,1-i/(len(rows)-1)))
            if i:
                a0=(i-1)*n+j
                a1=(i-1)*n+(j+1)%n
                faces.append((a0,a1,a1+n,a0+n))
    faces.append(tuple(range(n)))
    faces.append(tuple(range(len(v)-n,len(v))))
    ob=mesh('SM_HairCard_'+region+('_R' if s<0 else '_L'),v,faces,uv,'locks','COL_Hair_Moling',light)
    ob['motion']='fall' if flow else 'head'
    sub=ob.modifiers.new('Silhouette','SUBSURF')
    sub.levels=2
    sub.render_levels=2
    sub.uv_smooth='PRESERVE_BOUNDARIES'
    return ob

def head():
    # Correspondence is kept by ring and segment index across both tiers.
    from types import SimpleNamespace
    sys.path.insert(0,str(ROOT/'tools/actors'))
    from portrait import head_form
    grid,_=head_form(SimpleNamespace(hd=True,name='moling',male=False))
    rows,cols=grid.shape[:2]
    verts=[to_blender(p) for p in grid.reshape(-1,3)]
    faces=[]
    uv=[]
    for i in range(rows):
        for j in range(cols):
            uv.append((j/cols,i/(rows-1)))
            if i<rows-1:
                k=i*cols+j
                l=i*cols+(j+1)%cols
                faces.append((k,l,l+cols,k+cols))
    ob=mesh('SM_Moling_Face',verts,faces,uv,'face','COL_Face_Moling',1)
    ob['motion']='head'
    ob.data.materials[0].diffuse_color=(1,.73,.67,1)
    ob['rows']=rows
    ob['cols']=cols
    ob.shape_key_add(name='Basis')
    xyz=grid.reshape(-1,3)
    x,y,z=xyz.T
    # Shape keys are local edits to a shared quad cage, in millimetres.
    def sculpt(name,dx,dy,dz):
        key=ob.shape_key_add(name=name,from_mix=False)
        key.slider_min=-1
        key.slider_max=1.6
        for p,k in zip(xyz+np.stack(np.broadcast_arrays(dx,dy,dz),-1),key.data):k.co=to_blender(p)
        key.value=1.
    bell=lambda a,b:np.exp(-(a/b)**2)
    sculpt('Jaw line',-.038*x*bell(y-1474,20),-1.3*bell(y-1455,11),1.1*bell(y-1461,11)*bell(x,25))
    sculpt('Malar plane',1.3*np.sign(x)*bell(y-1520,20)*bell(abs(x)-68,20),0,
           1.2*bell(y-1523,15)*bell(abs(x)-48,23)*(z>0))
    sculpt('Profile',0,0,(z>0)*bell(x,13)*(1.45*bell(y-1511,8)-.8*bell(y-1497,4)+1.0*bell(y-1488,7)))
    ob.active_shape_key_index=1

def coiffure():
    # Asymmetric part: one arc crosses the centre, one lifts above the brow.
    sheet('part_A',[
        (-6,1708,10,4,3,0),(-17,1718,44,17,8,0),(-30,1697,94,31,11,-10),
        (-32,1658,127,29,12,-13),(-30,1619,136,22,9,-16),(-21,1582,127,15,6,-12),
        (-9,1556,116,6,3,0),(8,1540,106,.18,.14,6)],light=1.12)
    sheet('part_B',[
        (-7,1709,9,6,4,0),(8,1725,50,15,8,0),(24,1700,96,28,12,13),(28,1661,126,26,12,14),
        (29,1625,134,19,9,13),(23,1596,127,13,6,14),(14,1578,119,7,3,13),
        (1,1561,114,.13,.1,12)],light=1.17)
    sheet('underpart',[(-9,1709,12,10,5,0),(1,1714,51,14,7,0),(6,1683,100,19,7,0),
        (9,1650,116,17,6,4),(13,1602,116,12,5,6),(8,1570,115,5,3,0),(1,1557,110,.15,.12,0)], light=1.)
    sheet('centre',[(-8,1710,43,6,4,0),(-6,1688,112,18,6,-4),(-4,1648,140,16,6,-4),
        (-3,1610,138,12,4,-7),(1,1578,126,6,2,-6),(12,1545,110,.1,.1,5)],light=1.24)
    for s in (-1,1):
        sheet('temple',[(4,1714,10,9,4,16),(32,1713,68,23,11,12),
            (52,1679,106,25,11,17),(58,1634,118,23,10,24),
            (67,1592+4*s,105,20,8,34),(80,1568,92,13,5,39),
            (103,1549-6*s,65,6,3,55),(129,1547-5*s,31,.15,.1,68)],s,1.03)
        sheet('veil',[(5,1706,27,3,3,0),(29,1690,98,10,4,12),(38,1649,133,12,5,15),
            (43,1615,131,10,5,21),(56,1580,113,7,3,26),(84,1555,100,.15,.08,32)],s,1.16)
        sheet('sweep',[(29,1697,80,3,1.5,17),(64,1664,111,11,6,31),(77,1618,110,12,6,49),
            (94,1581,89,9,4,52),(118,1551,56,3,2,65),(143,1556,19,.12,.09,72)],s,1.08)
        sheet('frame',[(76,1615,83,8,5,49),(89,1586,68,17,8,57),(91,1549,53,15,7,55),
            (83,1517,77,10,4,53),(69,1500,84,7,3,42),(53,1504,79,.18,.12,21)],s,1.10)
        sheet('cheek',[(88,1569,59,5,2,46),(88,1540,64,6,3,45),(84,1518,73,4,2,39),
            (72,1499,80,2,1,45),(57,1497,86,.12,.08,22)],s,.9)
        sheet('sideburn',[(86,1572,29,6,3,36),(92,1548,26,10,5,41),(93,1523,26,8,4,34),
            (87,1492,19,5,3,20),(79,1464,34,4,2,20),(70,1446,47,2,1,14),(71,1434,59,.08,.08,20)],s,.99)
        sheet('outer_loop',[(88,1556,-94,7,4,27),(106,1518,-130,14,6,16),
            (119,1457,-151,18,8,17),(159,1403,-182,17,8,12),(191,1375,-214,11,6,12),
            (220,1336+13*s,-237,10,4,0),(216,1295,-246,9,4,-8),
            (193,1270,-258,5,3,-19),(171,1274,-284,.15,.12,-20)],s,1.08,True)
        sheet('cascade',[(64,1510,-157,12,9,4),(97,1456,-177,25,10,16),
            (142,1401,-184,32,13,22),(159,1336,-202,29,13,16),
            (197,1278,-223,29,14,22),(233,1227+21*s,-258,26,11,-3),
            (223,1171,-287,21,10,-10),(189,1124+17*s,-295,15,6,-22),
            (147,1107,-314,8,4,-19),(130,1116,-303,.15,.08,-21)],s,1.06,True)
        sheet('curl',[(102,1440,-147,10,5,19),(132,1366,-194,20,9,12),
            (193,1292,-235,25,10,21),(238,1248,-267,20,8,23),
            (256,1204,-275,17,7,17),(244,1151,-295,12,6,12),
            (207,1117,-309,7,4,7),(185,1079+11*s,-322,5,3,11),(194,1052,-301,.15,.11,16)],s,1.17,True)
        for k in (0,1):
            sheet('flyaway'+str(k),[(43,1680,68,2,1,23),(81,1640,101,3,2,47),
                (99+2*k,1602,89,2,1,48),(106+6*k,1573,62,1.7,1,52),
                (132+4*k,1558+16*k,47,.9,.7,54),(146,1573+23*k,36,.08,.08,40)],s,1.25)

def drape(s):
    # Two high-low side panels. A falloff on the pin group keeps the pleats at
    # the belt while allowing the long pointed corners to settle independently.
    w,h=11,23
    verts=[];uv=[];faces=[]
    for i in range(h):
        t=i/(h-1)
        for j in range(w):
            u=j/(w-1)
            a=.81+u*1.51+.13*cos(pi*t)
            if s<0:a-=(.36+.16*t)*(1-u)**2
            depth=9*sin(11*a+t*3)*t+12*sin(5*a+t*3.5)*t
            r=169+205*t+25*t*t+depth+32*sin(pi*t)
            x=s*r*sin(a)
            y=963-(641-160*cos(u*pi*2)+20*s+95*(1-u)**2)*t
            z=-9+(135+233*t+depth)*cos(a)-155*t*t
            verts.append(to_blender([x,y,z]))
            uv.append((u,1-t))
            if i and j:
                k=i*w+j
                faces.append((k-w-1,k-w,k,k-1))
    ob=mesh('SM_Moling_Peplum_'+str(s),verts,faces,uv,'brocade','COL_Silk_Moling',1)
    ob['motion']='train'
    pin=ob.vertex_groups.new(name='PIN_Cloth')
    for i in range(h):
        pin.add(list(range(i*w,(i+1)*w)),float(max(.18,1-(i/(h-1))**1.36)),'REPLACE')
    cloth=ob.modifiers.new('Drape','CLOTH')
    cloth.settings.quality=8
    cloth.settings.mass=.12
    cloth.settings.air_damping=3
    cloth.settings.vertex_group_mass=pin.name
    cloth.settings.bending_stiffness=.72
    cloth.collision_settings.use_collision=False
    cloth.point_cache.frame_start=1
    cloth.point_cache.frame_end=10
    smooth=ob.modifiers.new('Seams','SUBSURF')
    smooth.levels=1
    smooth.render_levels=1
    return ob

def capture(objects,hd):
    for obj in objects:
        for mod in obj.modifiers:
            if mod.type=='SUBSURF':mod.levels=(2 if hd else 1) if obj['orchid_role']=='locks' else (1 if hd else 0)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    data={}
    for i,obj in enumerate(objects):
        evalobj=obj.evaluated_get(graph)
        geo=evalobj.to_mesh()
        geo.calc_loop_triangles()
        mat=evalobj.matrix_world
        rot=mat.to_3x3().inverted().transposed()
        def axes(v):return v.x,v.z,-v.y
        p=np.array([axes(mat@v.co) for v in geo.vertices])*1000
        n=np.array([axes((rot@v.normal).normalized()) for v in geo.vertices])
        uv=np.empty((len(p),2))
        flow=geo.uv_layers['Flow']
        for loop in geo.loops:
            u,v=flow.data[loop.index].uv
            uv[loop.vertex_index]=[u,1-v]
        f=np.array([tri.vertices[:] for tri in geo.loop_triangles],np.int32)
        if not (np.isfinite(p).all() and np.isfinite(uv).all() and len(p)>0):
            raise RuntimeError(obj.name)
        role=obj['orchid_role']
        data[f'v{i}']=np.concatenate([p,n,uv],axis=1).astype('f')
        data[f'f{i}']=f
        data[f'm{i}']=np.array([role,obj['motion'],str(obj['value']),obj.name])
        evalobj.to_mesh_clear()
    np.savez_compressed(OUT/('detail.npz' if hd else 'field.npz'),**data)

if '--reuse' not in ARGS:
    head()
    coiffure()
    drape(-1);drape(1)
objs=[ob for ob in scene.objects if ob.get('orchid_role')]
assert len([o for o in objs if o['orchid_role']=='face'])==1
for frame in range(1,11):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    # Evaluate the modifier for each warmup frame, including in background mode.
    for o in objs:
        if o['motion']=='train':o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices[0].co.copy()
for ob in objs:
    if ob.get('motion')=='train' and any(m.type=='CLOTH' for m in ob.modifiers):
        # Freeze the settled shape on the control mesh as an editable shape key.
        bpy.context.view_layer.objects.active=ob
        before=np.array([v.co[:] for v in ob.data.vertices])
        bpy.ops.object.modifier_apply_as_shapekey(keep_modifier=False,modifier='Drape')
        key=ob.data.shape_keys.key_blocks[-1]
        key.value=1
        delta=np.linalg.norm(np.array([v.co[:] for v in key.data])-before,axis=1)
        print('Drape',ob.name,'mm',np.max(delta)*1000)
        assert 0.00001 < np.max(delta) < .25
scene.frame_set(1)
capture(objs,False)
capture(objs,True)
print('Compiled',len(objs),'control meshes')
if '--reuse' not in ARGS:
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'controls.blend'),compress=True)
