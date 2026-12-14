"""Build the rigged characters after npm run forma. Python dependencies in requirements.txt.

From the repository root, build all characters or pass individual output stems.
    python tools/actors/make.py
    python tools/actors/make.py moling moling-hd

Test the GLBs with Three.js and optionally render local inspection sheets.
    node tools/actors/check.mjs
    node tools/actors/render.mjs moling main,face,pose,run,rear,blink

Coordinates are in metres in the exported GLBs. Y is up and +Z is forward.
Clip names are idle, run, aim and inspect. The Vial bone follows the right palm.
"""
from pathlib import Path
import sys, os
from loom import Loom
from motion import clips, rig
from cast import short_hair, uniform, updo, golden_halo
from portrait import portrait,hair
from couture import basque, regalia, arms, legs, skirt, vial

OUT=Path(os.environ.get('ORCHID_ACTORS_OUT',Path(__file__).resolve().parents[2]/'public'/'actors'))

PALETTES={
    'moling':'ffe2d4 653d56 68338e eeb4ff 534069 b9a6d8 fff0ff d5b7ed 292449 2a2054 444d9a 993883 c63066 f1e2fd 1dd8c7',
    'moyu':'ffdfcc 29415e 315479 9fdaeb 222333 535565 858ba2 e2e7f3 21334b 177675 e0f4ee 339f98 76dacb f5dfa0 55e7cf',
    'yu':'ffe2d3 522436 ad501f ffdb68 1b1321 463045 925858 643133 3d192a 7f2439 e7a039 f5c866 a3162e ffd887 ffb545',
    'tutor':'f0ccba 3a2a34 604a3c ffe39d 26202b 463847 826978 9d8c9c 241f2a 26283f 38365a 966139 6a383c ceba91 eec275'
}
def build(filename,animations):
    who=filename.split('-')[0]
    g=Loom(who,filename.endswith('-hd'))
    palette=PALETTES[who].split()
    g.skin,g.brow,g.iris,g.irisLight=palette[:4]
    g.hair=palette[4:8]
    g.glove,g.velvet,g.cloth,g.accent,g.trim,g.silver,g.jade=palette[8:]
    g.male=who in ("moyu","tutor")
    if who=='moling':
        study = str(Path(__file__).resolve().parents[1]/'still')
        if study not in sys.path: sys.path.insert(0,study)
        from live import dress
        dress(g,OUT/(filename+'.glb'),animations)
        return
    rig(g)
    portrait(g)
    if g.male:
        short_hair(g)
        uniform(g)
    else:
        if who=='yu': updo(g)
        else: hair(g)
        basque(g)
    for s in (-1,1):
        arms(g,s)
        legs(g,s)
    if not g.male:
        regalia(g)
        skirt(g)
    if who=='yu': golden_halo(g)
    vial(g,[-271,848,33],1.05,'Vial',who=='tutor')
    g.save(OUT/(filename+'.glb'),animations)

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    animations=clips()
    for name in sys.argv[1:] or [*PALETTES,'moling-hd']: build(name,animations)
