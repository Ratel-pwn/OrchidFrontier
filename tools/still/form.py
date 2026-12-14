"""Continuous garment patches and named sculpture layers, in millimetres."""
from pathlib import Path
import sys,struct,json,hashlib
from contextlib import contextmanager
ROOT=Path(__file__).resolve().parents[2]
ART=ROOT/'art/moling/still'
OUT=ROOT/'output/still'
OUT.mkdir(exist_ok=True,parents=True)
sys.path.insert(0,str(ROOT/'tools/actors'))
from loom import Loom, A, np, mix, color, tau, pi, unit, cat
from motion import rig
from pigment import texture
from scipy.interpolate import PchipInterpolator as Pchip, CubicSpline
from numpy import sin,cos,exp,clip,sqrt,abs
SPEC=json.loads((ART/'study.json').read_text(encoding='utf8'))
def bell(x,w):return exp(-(x/w)**2)
def norm(p,t):
    n=np.zeros_like(p,dtype=float)
    c=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for i in range(3):np.add.at(n,t[:,i],c)
    n=unit(n)
    n[np.linalg.norm(n,axis=1)<.9]=[0,1,0]
    return n
def grid(w,h):
    v,u=np.mgrid[0:1:h*1j,0:1:w*1j]
    return u,v
def xyz(*a):return np.stack(np.broadcast_arrays(*a),axis=-1)
def curve(points,samples=48):
    p=A(points,float)
    return CubicSpline(np.linspace(0,1,len(p)),p,bc_type='natural')(np.linspace(0,1,samples))
def tangent(v):return unit(np.gradient(v,axis=0))
class Study(Loom):
    def __init__(self):
        super().__init__('moling',True)
        self.male=False
        self.groups={}
        rig(self)
        for k,v in SPEC['palette'].items():setattr(self,k,v)
    @contextmanager
    def group(self,name,warp=None):
        prev={m:len(a) for m,a in self.surfaces.items()}
        yield
        for mat,surfs in self.surfaces.items():
            for i in range(prev.get(mat,0),len(surfs)):
                p,n,c,j,w,t,uv=surfs[i]
                if warp or name[:2] in ('06','07','08','09','10','11'):
                    p=warp(p.copy()) if warp else p.copy()
                    if name[:2] in ('06','07','08','09','10','11') and name!='06_Whorl':
                        height=p[:,1].copy()
                        width=SPEC['head']['hairWidth']
                        f=clip((height-1460)/109,0,1)
                        p[:,0]*=1-(1-width)*f
                        # Round the upper skull where the side falls meet the crown.
                        p[:,1]-=.084*np.maximum(0,p[:,1]-1635)
                        if name[:2]!='09':
                            from vault import dress_hair
                            dress_hair(p,name)
                    if name=='06_Whorl':
                        from vault import lay_fringe
                        lay_fringe(p)
                    n=norm(p,t)
                    surfs[i]=(p,n,c,j,w,t,uv)
                self.groups.setdefault(name,[]).append((mat,i))
    def ribbon(self,path,r,tint,mat='metal',ref=(0,0,1),depth=.56,n=8):
        # Sweep a tapered relief along the path. The local width is tangent to the fabric.
        p=A(path)
        v=tangent(p)
        h=unit(np.cross(v,np.broadcast_to(ref,p.shape)))
        z=np.cross(v,h)
        a=np.arange(n)*tau/n
        t=np.linspace(0,1,len(p))
        r=np.broadcast_to(r,t.shape)
        q=p[:,None,:]+(np.outer(r,cos(a))[...,None]*h[:,None,:]+np.outer(r,sin(a)*depth)[...,None]*z[:,None,:])
        # d(theta) cross tangent points outwards.
        self.add(q,tint,'Head',mat,cap=True)
        return q
    def pipe(self,rows,c,mat='metal',n=7,ref=(0,1,0),samples=34):
        p=curve(rows,samples)
        self.wire(p,1,c,'Head',mat,n=n,d=1,ref=ref)
    def pieces(self):
        for part,items in self.groups.items():
            for m in dict.fromkeys(m for m,i in items):
                arr=[self.surfaces[m][i] for k,i in items if m==k]
                p,n,c=[np.vstack([a[i] for a in arr]) for i in range(3)]
                idx=np.cumsum([0]+[len(a[0]) for a in arr])
                f=np.vstack([a[5]+o for a,o in zip(arr,idx)])
                uv=np.vstack([a[6] for a in arr]) if arr[0][6] is not None else None
                yield part+'__'+m,m,p,n,c,f,uv

def retouch(g,path):
    patches=dict(np.load(path,allow_pickle=False))
    for name,m,p,n,c,f,uv in g.pieces():
        if name not in patches:continue
        edit=patches.pop(name)
        sig=hashlib.sha256(np.asarray(f,'<u4').tobytes()).hexdigest()
        if str(patches.pop(name+'_topology'))!=sig or p.shape!=edit.shape:
            raise ValueError(name+' topology mismatch')
        offset=0
        for mat,i in g.groups[name.split('__')[0]]:
            if mat!=m:continue
            item=g.surfaces[m][i]
            end=offset+len(item[0])
            points=item[0]+edit[offset:end]
            g.surfaces[m][i]=(points,norm(points,item[5]),*item[2:])
            offset=end
    if patches:raise RuntimeError('unmatched edit layers '+str(list(patches)))

def export(g,path):
    data=bytearray()
    doc={k:[] for k in ('nodes','meshes','materials','accessors','bufferViews','images','textures')}
    doc.update(asset=dict(version='2.0',generator='Orchid Frontier / Static Study'),scene=0,scenes=[dict(nodes=[])])
    def raw(buf,target=None):
        idx=len(doc['bufferViews'])
        d=dict(buffer=0,byteOffset=len(data),byteLength=len(buf))
        if target:d['target']=target
        doc['bufferViews'].append(d);data.extend(buf);data.extend(bytes(-len(data)%4))
        return idx
    def acc(x,dtype='f',pos=False):
        a=np.ascontiguousarray(x,dtype=dtype)
        assert np.isfinite(a).all()
        f=dict(bufferView=raw(a.tobytes(),34963 if a.ndim==1 else 34962),
           componentType={'f':5126,'H':5123,'I':5125,'B':5121}[dtype],
           type='VEC'+str(a.shape[-1]) if a.ndim>1 else 'SCALAR',count=len(a))
        if pos:f.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
        if dtype=='B':f['normalized']=True
        doc['accessors'].append(f);return len(doc['accessors'])-1
    mats={}
    report={}
    for name,m,p,n,c,f,uv in g.pieces():
        if m not in mats:
            metallic,rough={'metal':(.53,.31),'gem':(.16,.21),'ruby':(.18,.24),'glass':(.05,.18),'skin':(0,.94),'ink':(0,.96)}.get(m,(.035,.61))
            pbr=dict(metallicFactor=metallic,roughnessFactor=rough)
            mat=dict(name=m,doubleSided=True,pbrMetallicRoughness=pbr)
            if m in ('brocade','locks'):
                j=len(doc['images'])
                doc['images'].append(dict(name=m,bufferView=raw(texture(m,True)),mimeType='image/png'))
                doc['textures'].append(dict(source=j))
                pbr['baseColorTexture']=dict(index=j)
            if m=='chiffon':
                mat.update(alphaMode='BLEND')
                pbr['baseColorFactor']=[1.,1.,1.,.60]
            if m=='glass':
                mat.update(doubleSided=False,alphaMode='BLEND')
                pbr['baseColorFactor']=[1.,1.,1.,.25]
            mats[m]=len(doc['materials'])
            doc['materials'].append(mat)
        sig=hashlib.sha256(np.asarray(f,'<u4').tobytes()).hexdigest()
        lengths=np.linalg.norm(n,axis=-1)
        n=unit(n);n[lengths<.01]=[0,1,0]
        attrs=dict(POSITION=acc(p/1000,pos=True),NORMAL=acc(n),COLOR_0=acc(np.round(np.c_[clip(c,0,1),np.ones(len(p))]*255),'B'))
        if uv is not None:attrs['TEXCOORD_0']=acc(uv)
        prim=dict(attributes=attrs,indices=acc(f.ravel(),'H' if len(p)<65535 else 'I'),material=mats[m])
        idx=len(doc['nodes'])
        doc['scenes'][0]['nodes'].append(idx)
        doc['nodes'].append(dict(name=name,mesh=idx,extras={'topology':sig}))
        doc['meshes'].append(dict(name=name,primitives=[prim]))
        report[name]=dict(tris=len(f),vertices=len(p),bounds=np.round([p.min(0),p.max(0)],3).tolist(),topology=sig)
    if not doc['images']:
        del doc['images'],doc['textures']
    doc['buffers']=[dict(byteLength=len(data))]
    meta=json.dumps(doc,separators=(',',':')).encode()
    meta+=b' '*(-len(meta)%4)
    with path.open('wb') as out:
        out.write(struct.pack('<4sIIII',b'glTF',2,28+len(meta)+len(data),len(meta),0x4e4f534a))
        out.write(meta);out.write(struct.pack('<II',len(data),0x004E4942));out.write(data)
    print(path.name,len(report),'parts',sum(a['tris'] for a in report.values()),'triangles',len(data)//1024,'KiB')
    path.with_suffix('.json').write_text(json.dumps(report,indent=2))
