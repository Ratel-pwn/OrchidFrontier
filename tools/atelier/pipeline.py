"""Build the native controls, both GLB tiers and an editable Blender project."""
import argparse, hashlib, json, os, shutil, struct, subprocess, sys, time
from datetime import datetime, timezone
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
os.chdir(ROOT)
ART=Path('art/moling')
OUT=Path('output/atelier')
OUT.mkdir(parents=True,exist_ok=True)
VENV=Path('.venv/Scripts/python.exe' if os.name=='nt' else '.venv/bin/python')
PY=str(VENV.resolve()) if VENV.is_file() else sys.executable
NPM='npm.cmd' if os.name=='nt' else 'npm'
ENV=dict(os.environ, PYTHONUTF8='1', BLENDER_USER_CONFIG=str(ROOT/'output/toolchain/config'))
for key in ('ORCHID_MESH_DIR','ORCHID_ACTORS_OUT','PYTHONOPTIMIZE'):
    ENV.pop(key,None)
if not VENV.exists():
    ENV['PYTHONPATH']=os.pathsep.join(str(ROOT/'output'/d) for d in ('geometry','authoring'))
else:
    ENV.pop('PYTHONPATH',None)
SPEC=json.loads((ART/'brief.json').read_text(encoding='utf8'))
NAMES=list(SPEC['targets'])
MODELS=Path('public/actors')
def checksum(f):return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def check(ok,reason):
    if not ok: raise ValueError(reason)
def call(*cmd,**overrides):
    print('+',*cmd,flush=True)
    subprocess.run(list(map(str,cmd)),env={**ENV,**overrides},check=True)
def blender(script,*args):
    bin=os.environ.get('BLENDER_BIN') or str(ROOT/'output/toolchain/blender-4.5.9-windows-x64/blender.exe')
    check(Path(bin).is_file(),'Set BLENDER_BIN to blender.exe or run npm run character:setup')
    call(bin,'--background','--factory-startup','--disable-autoexec','--python-exit-code',1,
         '-t',6,'--python',f'tools/atelier/{script}.py','--',*args)
def reference():
    boards=SPEC['boards']
    for name,size in boards.items():
        with open(name,'rb') as f: header=f.read(24)
        check(header[:8]==b'\x89PNG\r\n\x1a\n' and list(struct.unpack('>2I',header[16:24]))==size,name)
        call(PY,'-c','from PIL import Image;import sys;Image.open(sys.argv[1]).verify()',name)
    hashes={k:checksum(k) for k in boards}
    check(len(set(hashes.values()))==len(boards),'Duplicate reference')
    return hashes
def sculpt():
    params=[] if options.redesign else ['--reuse',ART/'controls.blend']
    blender('design',*params)
    files=['detail.npz','field.npz']
    call(PY,'-c',"""import numpy as np
for file in ['field','detail']:
    with np.load('output/atelier/'+file+'.npz',allow_pickle=False) as d:
        n=len(d.files)//3
        roles=[d['m'+str(i)][0] for i in range(n)]
        assert roles.count('locks')>=26 and roles.count('brocade')==2 and roles.count('face')==1
        for i in range(n):
            v=d['v'+str(i)]; tri=d['f'+str(i)]
            assert np.isfinite(v).all() and tri.min()>=0 and tri.max()<len(v)
            assert v.shape[1]==8 and abs(v[:,3:6]**2).sum(axis=1).min()>.85
""")
    (OUT/'source.sha256').write_text(checksum(ART/'controls.blend'))
    return {k:checksum(OUT/k) for k in files}
def measure(path,name):
    with path.open('rb') as f:
        header=f.read(20)
        check(header[:4]==b'glTF',name)
        doc=json.loads(f.read(struct.unpack_from('<I',header,12)[0]))
    tris=sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives'])
    sizes={'triangles':tris,'bytes':path.stat().st_size}
    check(all(sizes[k]<=limit for k,limit in SPEC['targets'][name].items()),(name,sizes))
    check({a['name'] for a in doc['animations']}==set(SPEC['actions']),name+' clips')
    extras=doc['asset']['extras']
    check(extras['sculptSha256']==checksum('release/Moling-Sculpt.glb'),name+' sculpt mismatch')
    check(extras['beltPhials']==2 and len(doc['skins'][0]['joints'])==58,name+' rig')
    face=next(m for m in doc['meshes'] if m['name']=='Face')
    check(face['extras']['targetNames']==SPEC['expressions'],name+' shapes')
    return {**sizes,'sha256':checksum(path),'bones':len(doc['skins'][0]['joints']),
            'surfaces':extras['blenderSurfaces'],'studyLayers':extras['studyLayers'],
            'sculptSha256':extras['sculptSha256'],
            'maxHeadEditMm':doc['asset']['extras']['maxHeadEditMm']}
def outfit():
    if not (OUT/'source.sha256').is_file() or (OUT/'source.sha256').read_text()!=checksum(ART/'controls.blend'):
        sculpt()
    call(NPM,'run','forma')
    parts=json.loads(Path('output/forma/report.json').read_text())
    check(len(parts)>=30 and all(p['watertight'] and p['components']==1 and p['signed_volume']>0
          for p in parts.values()),'Forma topology')
    stage=OUT/'staged'
    stage.mkdir(exist_ok=True)
    env=dict(ORCHID_ACTORS_OUT=str(stage.resolve()),ORCHID_MESH_DIR=str(OUT.resolve()))
    call(PY,'tools/actors/make.py',*NAMES,**env)
    call('node','tools/actors/check.mjs',*NAMES,**env)
    call('node','tools/motion/grip.mjs',stage)
    details={k:measure(stage/(k+'.glb'),k) for k in NAMES}
    # Keep previous files by digest. Only publish once both tiers passed.
    items=[(stage/(k+'.glb'),MODELS/(k+'.glb')) for k in NAMES]
    items+=[(OUT/k,ART/k) for k in ['detail.npz','field.npz']]
    if options.redesign:items.append((OUT/'controls.blend',ART/'controls.blend'))
    backups=OUT/'history'
    backups.mkdir(exist_ok=True)
    saved={}
    try:
        for src,dst in items:
            if dst.exists():
                if checksum(src)==checksum(dst):continue
                copy=backups/(checksum(dst)[:16]+'-'+dst.name)
                shutil.copyfile(dst,copy)
                saved[dst]=copy
            else:saved[dst]=None
            temp=dst.with_suffix(dst.suffix+'.partial')
            shutil.copyfile(src,temp)
            temp.replace(dst)
    except BaseException:
        for dst,old in saved.items():
            if old:shutil.copyfile(old,dst)
            else:dst.unlink(missing_ok=True)
        raise
    return dict(solids=len(parts),models=details)
def assemble():
    blender('assemble')
    return json.loads((OUT/'blender.json').read_text())
def shade():
    call('node','tools/npr/check.mjs')
    return json.loads(Path('output/npr/verified/results.json').read_text())
def motion():
    call('node','tools/motion/grip.mjs')
    call('node','tools/motion/check.mjs')
    return json.loads(Path('output/motion/motion.json').read_text())
def verify():
    if not Path('output/forma/corolla.forma').exists():call(NPM,'run','forma')
    call('node','tools/skills-market/probe.mjs')
    call('node','tools/actors/render.mjs','moling-hd','main,face,rear,pose,run,blink')
    call(NPM,'run','verify')
    for key in NAMES:
        name=key+'.glb'
        check(checksum(MODELS/name)==checksum(Path('dist/actors')/name),name+' distribution mismatch')
    return {k:measure(MODELS/(k+'.glb'),k) for k in NAMES}
stages=[reference,sculpt,outfit,assemble,shade,motion,verify]
cli=argparse.ArgumentParser(description=__doc__)
cli.add_argument('stage',choices=['all']+[s.__name__ for s in stages])
cli.add_argument('--redesign',action='store_true',help='Replace the edited control source with a new procedural design')
options=cli.parse_args()
if options.redesign and options.stage!='all':cli.error('--redesign requires all')
report={'character':SPEC['id'],'start':datetime.now(timezone.utc).isoformat(),'steps':{}}
file=OUT/('run.json' if options.stage=='all' else options.stage+'-run.json')
for step in stages:
    if options.stage not in ('all',step.__name__):continue
    start=time.monotonic()
    print('====',step.__name__,'====',flush=True)
    info=report['steps'][step.__name__]={'status':'running'}
    file.write_text(json.dumps(report,indent=2))
    try:
        info['details']=step()
        info['status']='passed'
    except BaseException as e:
        info.update(status='failed',error=str(e))
        raise
    finally:
        info['seconds']=round(time.monotonic()-start,2)
        file.write_text(json.dumps(report,indent=2))
print('Saved',file)
