"""Set Forma's millimetre solids on the character in bind space."""
from pathlib import Path
from functools import lru_cache
from loom import A, np, color, mix, unit, sin, cos, tau, pi

OUT=Path(__file__).resolve().parents[2]/'output'/'forma'
SILVER='fff1e1'
GOLD='e6b57c'
JADE='00ada7'
WINE='c21446'
ONYX='5b3f67'

@lru_cache(None)
def part(name):
    path=OUT/(name+'.stl')
    if not path.exists(): raise FileNotFoundError('Build the Forma parts first with npm run forma')
    records=np.fromfile(path,offset=84,dtype='3f,(3,3)f,u2')
    assert len(records)*50+84==path.stat().st_size
    triangles=records['f1'].astype(float)
    # Only polish glass and enamel. Preserve the facets on the stone, bevels and metal.
    xyz,indices=np.unique(triangles.reshape(-1,3),axis=0,return_inverse=True)
    faces=indices.reshape(-1,3)
    normals=unit(np.cross(triangles[:,1]-triangles[:,0],triangles[:,2]-triangles[:,0]))
    assert np.isfinite(normals).all() and np.linalg.norm(normals,axis=1).min()>.999
    if name in ('glass','tincture','circlet','scroll','midrib','strap'):
        n=np.zeros_like(xyz)
        for j in range(3):np.add.at(n,faces[:,j],normals)
        return xyz,unit(n),faces
    keyed=np.column_stack([indices.ravel(),np.repeat(normals.round(4),3,axis=0)])
    key,ind=np.unique(keyed,axis=0,return_inverse=True)
    return xyz[key[:,0].astype(int)],unit(key[:,1:]),ind.reshape(-1,3)

def plane(angle=0,yaw=0,mirror=1):
    a,b=np.radians([angle,yaw])
    return A([[cos(a),-sin(a),0],[sin(a),cos(a),0],[0,0,1]])@A([
        [cos(b)*mirror,0,-sin(b)],[0,1,0],[sin(b)*mirror,0,cos(b)]])

def mount(g,name,p,frame,scale,b,shade,mat='metal'):
    q,n,ix=part(name)
    trans=np.broadcast_to(scale,(3,))[:,None]*frame
    v=q@trans+A(p)
    normals=unit(n@np.linalg.inv(trans).T)
    if np.linalg.det(trans)<0: ix=ix[:,::-1]
    c=np.broadcast_to(color(shade),v.shape).copy()
    if mat in ('ruby','gem'):
        aqua=mat=='gem'
        h=(q[:,1]-q[:,1].min())/max(1,np.ptp(q[:,1]))
        if name in ('seal','tincture'):h=(q[:,2]-q[:,2].min())/np.ptp(q[:,2])
        t=np.clip(.48+.36*np.sin(n[:,0]*8+n[:,1]*4)-.3*n[:,1]+.12*n[:,2],0,1)
        c=mix('07345a' if aqua else '470627',shade,t*.78+.19)
        c=mix(c,'8ffff4' if aqua else 'ff7982',np.clip((.43-h)*1.65+t*.18-.08,0,.8))
        if name=='tincture':
            c=mix('013054' if aqua else '740733',shade,.25+.75*h)
            c=mix(c,'71fff0' if aqua else 'ff99ae',np.clip((.24-h)*3.2,0,.7)+.4*(h>.95))
        else:
            c=mix(c,'fffbf6',(n[:,1]*.68+n[:,2]*.7-n[:,0]*.44>.975)*.7)
    if mat=='metal':
        c*=np.clip(.87+.19*n[:,1]+.33*np.sin(8*n[:,0]+n[:,1]*5)+.16*n[:,2],.2,1.1)[:,None]
    if mat=='glass':
        t=np.clip((q[:,2]-3)/25,0,1)
        c=mix('b1fbff','6776aa',t)
    joints=np.zeros((len(v),4),np.uint8)
    joints[:,0]=g.bones[b][0]
    w=np.zeros((len(v),4))
    w[:,0]=1
    g.surfaces[mat].append((v,normals,c,joints,w,ix,None))
    g.parts[name]+=1

def setting(g,p,b,size=1,angle=0,yaw=0,mirror=1,red=False,lace=True):
    f=plane(angle,yaw,mirror)
    if lace: mount(g,'corolla',p,f,size,b,SILVER)
    mount(g,'bezel',p,f,size,b,GOLD)
    mount(g,'cabochon',p,f,size,b,WINE if red else JADE,'ruby' if red else 'gem')
    if lace:
        for s in (-1,1):
            mount(g,'bud',A(p)+A([0,23*s,1])@f*size,f,.78*size,b,ONYX,'metal')
            if g.hd: mount(g,'scroll',A(p)+A([9*s,-11,1.3])@f*size,np.diag([s,1,1])@f,.87*size,b,GOLD)

def hairpin(g,s):
    # Local x follows the temple towards the nape. Lift the tips clear of the braid.
    origin=A([114*s,1559,-112])
    f=plane(0,133,s)
    for k,(angle,size) in enumerate([(14,1.04),(51,1.76),(91,1.44),(121,.96)]):
        basis=plane(angle)@f
        p=origin+A([0,1,k*1.7])@f
        mount(g,'leafMount',p,basis,size,'Head',GOLD if k%2 else SILVER)
        mount(g,'leaf',p,basis,size,'Head','0abb9b' if k!=2 else '03a5b1','gem')
        mount(g,'midrib',p,basis,size,'Head',SILVER)
        if g.hd:
            for j in [-1,1]:
                for i in [14,21,28]:
                    rail=A([[0,i,5.45],[j*4,i+4,4.5],[j*(7 if i<26 else 4),i+8,2.3]])
                    g.wire(p+rail@basis*size,.37,SILVER,'Head',d=2,n=4)
    # Smaller reverse comb is visible from behind as the hair moves.
    for i,a in enumerate([37,78,127]):
        back=plane(a,172,s)
        root=A([73*s,1547,-168])
        scale=[1.21,1.15,.85][i]
        mount(g,'leafMount',root,back,scale,'Head',SILVER)
        mount(g,'leaf',root,back,scale,'Head','0cad99','gem')
        mount(g,'midrib',root,back,scale,'Head',GOLD)
    setting(g,root+[0,0,-5],'Head',.66,-12,180,s)
    setting(g,origin+f[2]*8,'Head',.63,-24,85,s)
    # A pair of articulated arcs across the back, strung between combs.
    for j in [0,1]:
        rail=[]
        for t in np.linspace(0,1,27):
            rail.append([s*114*(1-t)**.89,1556-29*t-(21+j*14)*sin(pi*t),-115-82*sin(pi*t*.5)**.6-6*sin(pi*t)-j*2])
        g.wire(rail,.93 if j else 1.35,SILVER if j else GOLD,'Head',n=5,d=1)
        if j:
            for i in range(2,26,3):
                g.orb(rail[i],2.45,SILVER,'Head','metal',6,4)
            setting(g,A(rail[15])+[0,-10,-1],'Head',.4,0,180,s,False,False)

def earring(g,s,b):
    setting(g,[s*101,1515,14],b,.26,0,34,s,False,False)
    g.wire([(s*101,1511,14),(s*106,1506,16),(s*108,1497,16)],.95,GOLD,b)
    g.orb([s*106,1505,16],2.5,SILVER,b,'metal')
    setting(g,[s*108,1481,17],b,.59,0,27,s,True)
    mount(g,'bud',[s*108,1461,17],plane(0,27,s),.68,b,GOLD)

def orchid(g,p,b,size,sign=1):
    basis=plane(0,0 if sign>0 else 180)
    for j,(angle,h) in enumerate([(0,1.05),(-66,1.17),(66,1.17),(-135,.83),(135,.83)]):
        f=plane(angle)@basis
        loc=A(p)+f[1]*size*4+f[2]*size*(j*.75)
        mount(g,'petal',loc,f,h*size,b,GOLD if j%2==0 else SILVER)
        mount(g,'enamel',loc,f,h*size,b,g.accent if j%2==0 else g.velvet,'satin')
        mount(g,'bud',loc+A([1,23,3.7])@f*h*size,f,.83*h*size,b,SILVER)
    setting(g,A(p)+basis[2]*size*7,b,.88*size,0,180 if sign<0 else 0)

def flask(g,p,k,b,red):
    vert=A([[1,0,0],[0,0,-1],[0,1,0]])
    shade,mat=(WINE,'ruby') if red else ('00cfb4','gem')
    for name,c,m in [('glass',SILVER,'glass'),('tincture',shade,mat),('neck',GOLD,'metal'),
                     ('foot',GOLD,'metal'),('seal',WINE,'ruby'),('circlet',SILVER,'metal')]:
        mount(g,name,p,vert,k,b,c,m)
    for i in range(4):
        f=plane(0,90*i+45)
        mount(g,'strap',p,vert@f,k,b,GOLD)
        f=plane(0,90*i)
        loc=A(p)+A([0,8,31])@f*k
        mount(g,'bud',loc,f,1.12*k,b,GOLD)
        if g.hd:
            for s in (-1,1):
                mount(g,'scroll',loc+A([s*2,0,0])@f*k,A([[s,0,0],[0,-1,0],[0,0,1]])@f,.64*k,b,SILVER)
    for i in range(3):
        a=tau*i/3+.2
        g.orb(A(p)+A([19*sin(a),1-i*6,19*cos(a)])*k,(2.2-i*.32)*k,'e4fffe',b,'light',7,4)
