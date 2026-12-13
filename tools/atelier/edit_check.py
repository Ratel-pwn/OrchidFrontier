"""Prove that changing a native Blender control reaches both game meshes."""
from pathlib import Path
import os, sys, json, struct, hashlib, subprocess
root=Path(__file__).resolve().parents[2]
os.chdir(root)
out=root/'output/atelier/edit-check'
out.mkdir(exist_ok=True,parents=True)
venv=root/('.venv/Scripts/python.exe' if os.name=='nt' else '.venv/bin/python')
if '--worker' not in sys.argv:
    env=os.environ.copy()
    if not venv.is_file():
        env['PYTHONPATH']=os.pathsep.join(str(root/'output'/k) for k in ['geometry','authoring'])
    else:env.pop('PYTHONPATH',None)
    subprocess.run([venv if venv.is_file() else sys.executable,__file__,'--worker'],env=env,check=True)
    sys.exit(0)
import numpy as np
src=root/'art/moling/controls.blend'
names=['moling','moling-hd']
def fingerprints():
    paths=[src]+[root/'public/actors'/(name+'.glb') for name in names]
    return [hashlib.sha256(p.read_bytes()).hexdigest() for p in paths]
def geometry(path):
    data=path.read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+size])
    arrays={}
    for mesh in doc['meshes']:
        for p in mesh['primitives']:
            a=doc['accessors'][p['attributes']['POSITION']]
            v=doc['bufferViews'][a['bufferView']]
            offset=28+size+v.get('byteOffset',0)+a.get('byteOffset',0)
            arrays[doc['materials'][p['material']]['name']]=np.frombuffer(
                data,dtype='<f4',count=3*a['count'],offset=offset).reshape(-1,3)
    return arrays
before=fingerprints()
binary=os.environ.get('BLENDER_BIN') or root/'output/toolchain/blender-4.5.9-windows-x64/blender.exe'
env=dict(os.environ,BLENDER_USER_CONFIG=str(root/'output/toolchain/config'),
         ORCHID_ACTORS_OUT=str(out),ORCHID_MESH_DIR=str(out))
def run(*args):subprocess.run(list(map(str,args)),check=True,env=env)
run(binary,'--background','--factory-startup','--disable-autoexec','--python-exit-code',1,
    '--python','tools/atelier/design.py','--','--reuse',src,'--edit-check')
run(sys.executable,'tools/actors/make.py',*names)
run('node','tools/actors/check.mjs',*names)
report={}
for name in names:
    baseline=geometry(root/'public/actors'/(name+'.glb'))
    changed=geometry(out/(name+'.glb'))
    for mat in ('metal','brocade','locks'):
        assert np.array_equal(changed[mat],baseline[mat]),mat+' moved unexpectedly'
    p=baseline['skin']
    diff=np.linalg.norm(p-changed['skin'],axis=1)*1000
    assert np.max(diff[p[:,1]<1.4])<.001
    moved=int((diff>.1).sum())
    assert moved>100 and .55<diff.max()<4
    report[name]={'verticesOver0.1mm':moved,'maxMm':round(float(diff.max()),4)}
assert before==fingerprints(),'Published files changed'
print(report)
(out/'difference.json').write_text(json.dumps(report,indent=2))
