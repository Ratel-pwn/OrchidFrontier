"""UV maps and ray-traced short-range occlusion, stored in the GLB."""
from io import BytesIO
from functools import lru_cache
from PIL import Image, ImageDraw
from loom import A,np,unit,pi,tau
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

def bake(g):
    # Do not let the transparent glass, lash cards and catchlights cast shadows.
    scene=EmbreeScene()
    geometry=[]
    groups=('metal','skin','satin','locks','hair','brocade')
    for name in groups:
        entries=g.surfaces[name]
        if not entries:continue
        tris=np.concatenate([s[0][s[5]] for s in entries])
        area=np.linalg.norm(np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]),axis=1)
        geometry.append(TriangleMesh(scene,tris[area>.0001].astype(np.float32)))
    samples=28 if g.hd else 18
    for name in groups:
        entries=g.surfaces[name]
        if not entries:continue
        p,n=[np.vstack(a) for a in list(zip(*entries))[:2]]
        length=np.linalg.norm(n,axis=1)
        n[length<.5]=[0,1,0]
        origin=(p+n*1.65).astype('f')
        v=unit(np.cross(n,np.where(abs(n[:,:1])>.91,[0,1,0],[1,0,0])))
        u=np.cross(v,n)
        occlusion=np.zeros(len(p))
        radius=30 if name in ('skin','locks','hair') else 48
        for i in range(samples):
            a=i*pi*(3-5**.5)
            height=(i+.5)/samples
            ray=n*np.sqrt(height)+(u*np.cos(a)+v*np.sin(a))*np.sqrt(1-height)
            dist=scene.run(origin,ray.astype('f'),query='DISTANCE')
            occlusion+=np.clip(1-dist/radius,0,1)**1.2
        occlusion/=samples
        # Diffuse together over adjacent vertices only, never across material seams.
        start=0
        for i,s in enumerate(entries):
            q=occlusion[start:start+len(s[0])]
            start+=len(q)
            faces=s[5]
            ii=faces.ravel()
            w=1+np.bincount(ii,minlength=len(q))
            for j in range(2):
                q=(q+np.bincount(ii,weights=np.repeat(q[faces].mean(1),3),minlength=len(q)))/w
            tone=A([.39,.58,.53]) if name=='skin' else A([.78,.80,.68])
            lit=s[2]*(1-q[:,None]*tone)
            entries[i]=(*s[:2],lit,*s[3:])

def silk():
    # Grain follows the long UV axis, with thin migrating highlights on the crown.
    v,u=np.mgrid[0:1024,0:512]/A([1023,511])[:,None,None]
    s=u+.014*np.sin(6.8*v+u*6)+.011*np.sin(11*v+u*3)
    g=.854+.037*np.cos(s*47)+.022*np.sin(s*138+2*v)
    rng=np.random.default_rng(223)
    for i in range(92):
        center,phase,width,brightness=rng.uniform([-.03,0,.00075,-.21],[1.03,6,.007,.18])
        dx=(s-center+.004*np.sin(v*5+phase))/width
        g+=brightness*np.exp(-dx*dx)*(.52+.43*np.cos(v*7+phase))
    g+=.026*np.cos(s*835+v*2)+.015*np.sin(s*2461+v*3)
    g+=.14*np.exp(-((v-.37+.022*np.sin(s*25))/.033)**2)*(.48+.5*np.sin(s*88))
    g-=.13*(2*u-1)**6
    return Image.fromarray(np.uint8(np.clip(g[:,:,None]*[248,245,255],0,255)))

def jacquard():
    # Woven lattice under a hand-drawn, mirrored honeysuckle border.
    size=2048
    im=Image.new('RGB',(size,size),(200,192,220))
    draw=ImageDraw.Draw(im)
    def line(pts,tint,w):
        draw.line([(round(x*2),round(y*2)) for x,y in pts],fill=tint,width=round(w*2),joint='curve')
    for j in range(-1,24):
        for i in range(-1,17):
            x,y=i*66+33*(j%2),j*46
            line([(x-33,y),(x,y-46),(x+33,y),(x,y+46),(x-33,y)],(189,181,212),1.7)
            line([(x,y-17),(x-4,y-2),(x,y+4),(x+4,y-2),(x,y-17)],(215,207,229),2)
            for k in [-1,1]:
                line([(x+3*k,y+5),(x+10*k,y-1),(x+8*k,y+6),(x,y+11)],(180,174,209),2)
    def bez(pts):
        t=np.linspace(0,1,45)[:,None]
        return np.hstack([(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3])@A(pts)
    for s in [-1,1]:
        def twig(pts,r,c=(248,227,245),taper=False):
            path=bez(pts)
            path[:,0]=512+s*(path[:,0]-512)
            line(path+[0,3],(122,106,166),r+1)
            if not taper: line(path,c,r)
            else:
                n=np.gradient(path,axis=0)
                n=unit(np.stack([n[:,1],-n[:,0]],axis=1))
                d=n*(np.sin(np.linspace(0,pi,len(n)))*r)[:,None]
                poly=np.vstack((path+d,(path-d)[::-1]))
                draw.polygon([tuple(p*2) for p in poly],fill=c)
                line(path,(194,156,202),1.4)
        twig([(507,965),(723,933),(875,758),(953,424)],3.5)
        twig([(596,939),(736,885),(914,909),(918,688)],3)
        twig([(781,883),(902,846),(834,730),(801,810)],3)
        twig([(803,809),(780,881),(883,817),(817,800)],2.5)
        twig([(678,901),(737,887),(740,788),(671,831)],2.7)
        twig([(671,831),(630,870),(722,868),(688,839)],2.5)
        for curve in [
            [(715,878),(816,793),(747,757),(799,721)],
            [(822,852),(901,801),(854,772),(907,738)],
            [(608,939),(689,917),(720,940),(799,897)],
            [(870,662),(877,571),(819,605),(890,490)],
            [(886,618),(938,568),(914,488),(970,465)],
            [(776,815),(789,733),(844,764),(857,686)],
        ]: twig(curve,10,(250,231,246),True)
        for x,y,r in [(908,665,46),(774,904,24),(623,891,21),(892,531,20)]:
            for i in range(5):
                a=tau*i/5
                d=A([np.cos(a),np.sin(a)])*r
                side=A([d[1],-d[0]])*.26
                twig(A([x,y])+A([d*.08,d*.74-side,d*.92,d*1.2+side]),r*.20,(255,234,213),True)
    for y,w,c in [(998,7,(251,213,195)),(988,2,(135,123,195)),(958,4,(248,225,255))]:
        line([(0,y),(1024,y)],c,w)
    for x in range(0,1025,32):
        line([(x,961),(x+16,975),(x,988),(x-16,975),(x,961)],(249,224,213),2.4)
    return im

@lru_cache(None)
def texture(mat,hd):
    out=BytesIO()
    im=silk() if mat=='locks' else jacquard()
    if mat=='thread':
        white=np.clip((np.asarray(im).astype(float)[:,:,0]-218)/28,0,1)
        im=Image.fromarray(np.uint8(white*255))
    size=(512,1024) if mat=='locks' else (1024,1024)
    if not hd:size=tuple(k//2 for k in size)
    im.resize(size,Image.Resampling.LANCZOS).save(out,'PNG',compress_level=6)
    return out.getvalue()
