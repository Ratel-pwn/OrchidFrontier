"""Package a rebuildable character workshop and verify the Windows release."""
import json, zipfile, hashlib, re, os, shutil
from pathlib import Path
root=Path(__file__).resolve().parents[2]
os.chdir(root)
out=Path('release')
prefix='OrchidFrontier-Atelier'
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def report(p):return json.loads(Path(p).read_text(encoding='utf8'))
flow=report('output/atelier/run.json')['steps']
checks=flow['verify']['details']
assert len(flow)==7 and all(step['status']=='passed' for step in flow.values())
assert len(report('output/atelier/edit-check/difference.json'))==2
assert len(report('output/forma/report.json'))==30
app=out/prefix
build=out/(prefix+'-Windows-x64.zip')
video=out/(prefix+'.mp4')
album=out/(prefix+'-Compare.html')
with zipfile.ZipFile(build) as z:
    assert z.testzip() is None
    for f in app.rglob('*'):
        if f.is_file():
            assert z.read(f.relative_to(out).as_posix())==f.read_bytes(),f
for item in report('output/market/probe.json')['models']:
    key=item['name']
    for address in (Path('dist'),Path('public'),app/'Game'):
        assert digest(address/'actors'/(key+'.glb'))==checks[key]['sha256']==item['sha256'],address
for f in Path('docs').glob('*.md'):
    for link in re.findall(r'\]\(([^)#]+)\)',f.read_text(encoding='utf8')):
        if '://' not in link:assert (f.parent/link).exists(),(f,link)
master=out/'Moling-Atelier.blend'
shutil.copyfile('output/atelier/Moling.blend',master)
source=out/(prefix+'-Workshop.zip')
files={Path(name) for name in ['.gitattributes','.gitignore','.prettierrc.json','README.md','index.html',
    'package-lock.json','package.json','tsconfig.json','vite.config.ts']}
for folder in ['.agents/skills','art/moling','content','desktop','docs','public','src','tests','tools']:
    for f in Path(folder).rglob('*'):
        if not f.is_file() or {'__pycache__','proof'}&set(f.parts):continue
        if f.suffix not in ['.local','.log','.pyc','.blend1','.partial']:files.add(f)
for p in ('output/atelier/Moling.blend','output/atelier/blender-check.png','output/atelier/blender.json',
          'output/atelier/windows.png','output/atelier/run.json','output/atelier/edit-check/difference.json',
          'output/motion/motion.json','output/motion/expressions.png','output/motion/gallery.png',
          'output/market/probe.json','output/playwright/results.json','output/forma/report.json'):
    files.add(Path(p))
for ref in ('sendagaya_shino.json','hairsample_female.json'):
    files.add(Path('output/still/references')/ref)
for pat in ('output/forma/*.forma','output/stage09/*.jpg','output/npr/verified/*.png','output/npr/verified/results.json'):
    files.update(Path('.').glob(pat))
for stem in ('face','back','academy','profile','vial','hairpin'):
    files.add(Path('output/playwright')/(stem+'.jpg'))
for p in Path('tools/actors/proof').glob('moling-hd-*.png'):
    if p.stem.split('-')[-1] in ('main','face','pose','run','rear','blink'):files.add(p)
assert len([f for f in files if f.name=='SKILL.md' and '.agents' in f.parts])==7
assert len([f for f in files if f.name=='SKILL.md' and 'skills-market' in f.parts])==9
with zipfile.ZipFile(source,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(files):z.write(f,'OrchidFrontier/'+f.as_posix())
with zipfile.ZipFile(source) as z:
    assert z.testzip() is None
    assert z.read('OrchidFrontier/output/atelier/Moling.blend')==master.read_bytes()
    for f in files:
        if f.suffix in ['.glb','.npz','.blend','.md','.forma','.png']:
            assert z.read('OrchidFrontier/'+f.as_posix())==f.read_bytes(),f
sums=[]
for p in (build,source,master,album,video):
    sums.append(digest(p)+'  '+p.name)
    print(p,p.stat().st_size)
(out/(prefix+'-SHA256SUMS.txt')).write_text('\n'.join(sums)+'\n')
print('Verified',len(files),'workshop files and',len(list(app.rglob('*'))),'application entries')
