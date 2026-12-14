"""Offline still study. Never writes to the actors used by the game."""
from pathlib import Path
from datetime import datetime
import os,sys,shutil,hashlib,subprocess,argparse,zipfile,json
if __package__:
    from . import review
else:
    import review
ROOT=Path(__file__).resolve().parents[2]
os.chdir(ROOT)
VENV=ROOT/('.venv/Scripts/python.exe' if os.name=='nt' else '.venv/bin/python')
PY=str(VENV) if VENV.exists() else sys.executable
NPM='npm.cmd' if os.name=='nt' else 'npm'
ENV=dict(os.environ,PYTHONUTF8='1',BLENDER_USER_CONFIG=str(ROOT/'output/toolchain/config'))
for key in ('PYTHONOPTIMIZE','ORCHID_MESH_DIR','PYTHONPATH'):ENV.pop(key,None)
if not VENV.exists():ENV['PYTHONPATH']=os.pathsep.join(str(ROOT/'output'/d) for d in ('geometry','authoring'))
def call(*args):
    print('+',*args,flush=True)
    subprocess.run(list(map(str,args)),env=ENV,check=True)
OUT=Path('output/still')
ART=Path('art/moling/still')
LIVE=Path('public/actors/moling-hd.glb')
DEST=Path('release')
EDIT=ART/'adjust.npz'
STAMP=datetime.now().strftime('%Y%m%d-%H%M%S-%f')
ARCHIVE=OUT/'history'/STAMP
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def blender(*args):
    exe=Path(os.environ.get('BLENDER_BIN') or ROOT/'output/toolchain/blender-4.5.9-windows-x64/blender.exe')
    if not exe.is_file():raise FileNotFoundError('Run npm run character:setup or set BLENDER_BIN')
    call(exe,'--background','--factory-startup','--disable-autoexec','--python-exit-code',1,'-t',6,'--python','tools/still/master.py','--',*args)
def protect(path):
    if path.exists():
        ARCHIVE.mkdir(parents=True,exist_ok=True)
        shutil.copy2(path,ARCHIVE/path.name)
def deploy(src,dst):
    if dst.exists() and sha(src)==sha(dst):return
    protect(dst)
    tmp=dst.with_name(dst.name+'.'+STAMP)
    shutil.copyfile(src,tmp)
    tmp.replace(dst)
def package():
    review.verify()
    target=DEST/'Moling-Sculpt-Workshop.zip'
    tmp=target.with_suffix('.tmp')
    names=['package.json','package-lock.json','docs/静态精雕.md','docs/角色制作流程.md','docs/技能选型.md',
           str(LIVE),'public/art/cover.png','art/moling','.agents/skills','tools/actors','tools/atelier','tools/still','tools/skills-market']
    names += [str(OUT/'references'/f) for f in ('sendagaya_shino.json','hairsample_female.json')]
    names += [str(DEST/('Moling-Sculpt.'+ext)) for ext in ('blend','glb','html')]
    names += [str(DEST/review.RECEIPT)]
    names += [str(OUT/f) for f in [p+'.png' for p in review.PLATES]+list(review.REPORTS)]
    with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for item in names:
            root=Path(item)
            for p in sorted(root.rglob('*')) if root.is_dir() else [root]:
                if p.is_dir():continue
                if not p.is_file():raise FileNotFoundError(p)
                if any(v in p.parts for v in ('__pycache__','proof')) or p.suffix in ('.blend1','.pyc'):continue
                z.write(p,p.as_posix())
    with zipfile.ZipFile(tmp) as z:
        if z.testzip() is not None:raise ValueError('Workshop CRC mismatch')
        for path in [EDIT,DEST/'Moling-Sculpt.html',DEST/'Moling-Sculpt.glb',DEST/'Moling-Sculpt.blend',LIVE]:
            assert hashlib.sha256(z.read(path.as_posix())).hexdigest()==sha(path)
    protect(target)
    tmp.replace(target)
    items=[DEST/('Moling-Sculpt.'+x) for x in ('blend','glb','html')]+[DEST/review.RECEIPT,target]
    (DEST/'Moling-Sculpt-SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.name+'\n' for p in items))
    print('Workshop CRC OK',target.stat().st_size)
def restore_evidence(names):
    # Keep rejected renders available to the sculptor without mixing them into a release.
    draft=ARCHIVE/'draft'
    draft.mkdir(parents=True,exist_ok=True)
    for name in names:
        path=OUT/name
        if path.exists():path.replace(draft/name)
        if (ARCHIVE/name).exists():shutil.copy2(ARCHIVE/name,path)
    print('Rejected review files:',draft,flush=True)

def build(args):
    OUT.mkdir(exist_ok=True,parents=True)
    DEST.mkdir(exist_ok=True,parents=True)
    digest=sha(LIVE)
    evidence=[*review.REPORTS,*(p+'.png' for p in review.PLATES)]
    protect(OUT/'Moling.blend')
    for f in evidence:protect(OUT/f)
    shutil.copyfile(ART/'previous.glb',OUT/'before.glb')
    if not Path('output/forma/glass.stl').is_file():call(NPM,'run','forma')
    previous=None
    try:
        if args.capture:
            blender('--capture',args.capture)
            previous=EDIT.read_bytes() if EDIT.exists() else b''
            deploy(OUT/'retouch.npz',EDIT)
        call(PY,'tools/still/model.py')
        blender()
        call('node','tools/still/plates.mjs','all')
        for name,flag in [('likeness','--hair'),('front','--survey'),('jaw','--clay')]:
            call('node','tools/still/measure.mjs',name,flag)
        call('node','tools/still/lineup.mjs')
        call('node','tools/still/details.mjs')
        call('node','tools/still/sections.mjs')
        call('node','tools/still/joints.mjs')
        call(PY,'tools/still/audit.py')
        call(PY,'tools/still/test_landmarks.py')
        call('node','tools/still/check.mjs')
        if sha(LIVE)!=digest:raise RuntimeError('Runtime model changed during build')
        receipt=review.snapshot(ROOT,draft=True)
        (OUT/review.RECEIPT).write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf8',newline='\n')
    except BaseException:
        if previous is not None:
            if previous:EDIT.write_bytes(previous)
            elif EDIT.exists():EDIT.unlink()
        restore_evidence(evidence)
        raise
    for dest,src in review.OUTPUTS.items():
        deploy(OUT/src,DEST/dest)
    deploy(OUT/review.RECEIPT,DEST/review.RECEIPT)
    if args.pack:package()
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--capture',type=Path,help='Import the Retouch keys from a separate edited .blend')
    parser.add_argument('--pack',action='store_true',help='Include the standalone workshop')
    build(parser.parse_args())
