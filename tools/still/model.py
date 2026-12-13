from form import *
from likeness import face,drops
from coils import fringe,plaits,waves
from pigment import bake

def main():
    g=Study()
    face(g)
    drops(g)
    fringe(g)
    from vault import parting
    parting(g)
    plaits(g)
    waves(g)
    if '--head' not in sys.argv:
        from tailoring import tailor
        tailor(g)
    patches=ART/'adjust.npz'
    if patches.is_file() and '--head' not in sys.argv and '--base' not in sys.argv:retouch(g,patches)
    if '--quick' not in sys.argv:bake(g)
    export(g,OUT/'study.glb')

if __name__=='__main__':main()
