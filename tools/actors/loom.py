"""Small parametric surface library and GLB 2.0 writer. Units are millimetres until export."""
from collections import defaultdict
from functools import lru_cache
import numpy as np
from math import pi, sin, cos
import json, struct

A = np.asarray
tau = pi*2

@lru_cache(None)
def rgb(code):
    c=np.frombuffer(bytes.fromhex(code.lstrip('#')),dtype=np.uint8)/255
    return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)

def color(c):
    return rgb(c) if isinstance(c,str) else A(c,float)

def mix(a,b,t):
    return color(a)+(color(b)-color(a))*A(t)[...,None]

def unit(v):
    return v / np.maximum(1e-12,np.linalg.norm(v,axis=-1,keepdims=True))

def cat(rows,subdiv=3):
    """Interpolating Catmull-Rom spline with one-sided boundary tangents."""
    a = A(rows,float)
    if subdiv<=1: return a
    p=np.vstack((2*a[0]-a[1],a,2*a[-1]-a[-2]))
    x=np.arange((len(a)-1)*subdiv+1)/subdiv
    i=np.minimum(x.astype(int),len(a)-2)
    t=(x-i)[:,None]
    return p[i+1]+.5*t*(p[i+2]-p[i]+t*(2*p[i]-5*p[i+1]+4*p[i+2]-p[i+3]+t*(3*(p[i+1]-p[i+2])+p[i+3]-p[i])))

def frame(n,u):
    u=unit(u-(u*n).sum(axis=-1,keepdims=True)*n)
    return u,np.cross(u,n)

class Loom:
    def __init__(self,hero,hd=False):
        self.name,self.hd=hero,hd
        self.bones={}
        self.surfaces=defaultdict(list)
        self.parts=defaultdict(int)
        self.bone('Origin',[0,0,0],None)
        self.prime='Head'
        self.d=4 if hd else 2

    def bone(self,name,p,parent='Origin'):
        self.bones[name]=(len(self.bones),A(p,float),parent)
        return name

    def add(self,grid,c,b=None,mat='satin',wrap=True,flip=False,cap=False,normals=None,uv=None):
        # Grid winding follows the ring, then the centreline.
        m,n=grid.shape[:2]
        idx=np.arange(m*n).reshape(m,n)[:m-1]
        nex=np.roll(idx,-1,axis=1)
        if not wrap: idx,nex=idx[:,:-1],nex[:,:-1]
        a,d=idx.ravel(),nex.ravel()
        tri=np.vstack((np.stack((a,d,a+n),axis=1),np.stack((a+n,d,d+n),axis=1)))
        if cap:
            ends=np.arange(1,n-1)
            fan=np.stack((ends*0,ends,ends+1),axis=1)
            tri=np.vstack((tri,fan[:,::-1],fan+(m-1)*n))
        if flip: tri=tri[:,::-1]
        p=grid.reshape(-1,3)
        if normals is None:
            norm=np.zeros_like(p)
            cr=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
            for i in range(3): np.add.at(norm,tri[:,i],cr)
            normals=unit(norm)
        col=np.broadcast_to(color(c),grid.shape).reshape(-1,3)
        if b is None: b=self.prime
        if callable(b): b=b(grid)
        if isinstance(b,str): b={b:1}
        joints=np.zeros((m*n,4),np.uint8)
        weights=np.zeros((m*n,4))
        influences=np.stack([np.broadcast_to(w,(m,n)).ravel() for w in b.values()],axis=-1).clip(0,1)
        keys=A([self.bones[k][0] for k in b])
        width=min(4,len(b))
        rank=np.argsort(-influences,axis=1)[:,:width]
        joints[:,:width]=keys[rank]
        weights[:,:width]=np.take_along_axis(influences,rank,axis=1)
        weights/=weights.sum(axis=1,keepdims=True)
        assert np.isfinite(weights).all()
        self.surfaces[mat].append((p,normals.reshape(-1,3),col,joints,weights,tri,None if uv is None else uv.reshape(-1,2)))

    def orb(self,p,r,c,b=None,mat='satin',n=10,m=6,axis=None):
        if self.hd: n,m=n+n//2,m+m//2
        lat=np.linspace(-pi/2+.008,pi/2-.008,m+1)[:,None]
        theta=np.arange(n)*tau/n
        local=np.stack(np.broadcast_arrays(np.cos(lat)*np.sin(theta),np.sin(lat),np.cos(lat)*np.cos(theta)),axis=-1)
        grid=local*A(r,float)
        normals=unit(local/A(r,float))
        if axis is not None:
            v=unit(A(axis,float))
            u,z=frame(v,A([1,0,0]) if abs(v[0])<.94 else A([0,0,1]))
            grid=grid@A([u,v,z])
            normals=normals@A([u,v,z])
        self.add(grid+A(p),c,b,mat,normals=normals,cap=True)

    def tube(self,path,c,b=None,mat='satin',n=7,d=None,ref=(1,0,0),line=0,shine=0):
        """Rows consist of x/y/z, width radius and optional depth radius."""
        if self.hd: n+=n//2
        pts=cat(path,self.d if d is None else d)
        p=pts[:,:3]
        v=unit(np.gradient(p,axis=0))
        if ref is None:
            ref=np.eye(3)[np.argmin(abs(v).max(axis=0))]
        u,z=frame(v,A(ref))
        theta=np.arange(n)*tau/n
        rx=np.maximum(.025,pts[:,3])
        rz=np.maximum(.025,pts[:,-1])
        grid=p[:,None,:]+(np.outer(rx,np.sin(theta))[...,None]*u[:,None,:]+np.outer(rz,np.cos(theta))[...,None]*z[:,None,:])
        t=np.linspace(0,1,len(p))[:,None]
        if callable(c): c=c(t,theta,grid)
        if callable(b): b=b(grid)
        if line or shine:
            q=np.sin(theta)
            c=color(c)*((1-line*q*q)+shine*np.exp(-((q-.38)/.19)**2))[None,:,None]
        uv=None
        if mat=='hair' and rx.max()>3:
            u=.5+.485*np.sin(theta+.04*np.sin(t*8))
            uv=np.stack(np.broadcast_arrays(u,t),axis=-1)
            mat='locks'
        self.add(grid,c,b,mat,cap=True,uv=uv)
        return grid

    def wire(self,path,r,c,b=None,mat='metal',**kw):
        return self.tube([(*p,r) for p in path],c,b,mat,n=kw.pop('n',5),ref=kw.pop('ref',None),**kw)

    def loft(self,rows,c,b=None,mat='satin',n=20,d=None,shape=None,phase=0):
        # ascending y, half-width, half-depth, mid-z, mid-x
        if self.hd: n+=n//2
        pts=cat(rows,self.d if d is None else d)
        y,rx,rz,z,x=pts.T[:, :,None]
        a=np.arange(n)*tau/n+phase
        grid=np.stack(np.broadcast_arrays(x+np.maximum(.01,rx)*np.sin(a),y,z+np.maximum(.01,rz)*np.cos(a)),axis=-1)
        if shape is not None: grid=shape(grid,a,y)
        if callable(c): c=c(grid,a,y)
        if callable(b): b=b(grid)
        uv=None
        if mat=='brocade':
            uv=np.stack(np.broadcast_arrays(.5+.47*np.sin(a),(y.max()-y)/np.ptp(y)),axis=-1)
        self.add(grid,c,b,mat,cap=True,uv=uv)
        return grid

    def save(self,dest,animations):
        doc={'asset':{'version':'2.0','generator':'Orchid Frontier | Atelier'},'nodes':[],'meshes':[],'accessors':[],'materials':[],'bufferViews':[],'animations':[],'scene':0}
        data=bytearray()
        if self.parts:
            doc['asset']['extras']={'forma':'0.4.6','instances':dict(self.parts)}
        if hasattr(self,'control_count'):
            doc['asset']['extras']['blenderSurfaces']=self.control_count
            doc['asset']['extras']['maxHeadEditMm']=round(self.head_change,4)
        from pigment import bake
        if self.name == 'moling':
            from visage import export_face
            doc['asset']['extras'].update(self.provenance)
        else:
            bake(self)
        def acc(a,dtype,kind,normalized=False,limits=False):
            a=A(a,dtype=dtype)
            if not np.isfinite(a).all(): raise ValueError('Invalid accessor')
            typ={'f':5126,'B':5121,'H':5123,'I':5125}[dtype]
            idx=len(doc['bufferViews'])
            doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes))
            data.extend(a.tobytes())
            data.extend(b'\0'*(-len(data)%4))
            v=dict(bufferView=idx,componentType=typ,count=len(a),type=kind)
            if normalized: v.update(normalized=True)
            if limits: v.update(min=a.reshape(len(a),-1).min(0).tolist(),max=a.reshape(len(a),-1).max(0).tolist())
            doc['accessors'].append(v)
            return len(doc["accessors"])-1
        nodes=doc['nodes']
        ibm=[]
        for name,(idx,p,parent) in self.bones.items():
            rest=p/1000
            if parent:
                j,loc,_=self.bones[parent]
                nodes[j].setdefault('children',[]).append(idx)
                rest=rest-loc/1000
            nodes.append(dict(name=name,translation=rest.tolist()))
            inv=np.eye(4)
            inv[3,:3]=-p/1000
            ibm.append(inv.flatten())
        doc['skins']=[dict(joints=list(range(len(nodes))),skeleton=0,inverseBindMatrices=acc(ibm,'f','MAT4'))]
        doc['scenes']=[{'nodes':[0,len(nodes)]}]
        nodes.append(dict(mesh=0,skin=0,name=self.name))
        prims=[]
        total=0
        for mat,surfs in self.surfaces.items():
            # PBR factors are shared by the field and turntable assets.
            metal,rough,glow={'satin':(.03,.65,None),'metal':(.46,.32,None),'skin':(0,.94,None),
                'brocade':(.04,.57,None),'locks':(.03,.58,None),'glass':(.03,.12,None),
                'chiffon':(.01,.74,None),'hair':(.02,.64,None),'ink':(0,.98,None),'gem':(.08,.2,[.002,.037,.056]),
                'ruby':(.12,.25,[.053,.001,.01]),'light':(0,.26,[.44,.76,1.0])}[mat]
            m=dict(name=mat,pbrMetallicRoughness={'metallicFactor':metal,'roughnessFactor':rough},doubleSided=True)
            if glow: m['emissiveFactor']=glow
            if mat=='chiffon':
                m.update(alphaMode='BLEND')
                m['pbrMetallicRoughness']['baseColorFactor']=[1.,1.,1.,.62]
            if mat=='glass':
                m.update(alphaMode='BLEND',doubleSided=False)
                m['pbrMetallicRoughness']['baseColorFactor']=[1.,1.,1.,.31]
            if mat in ('locks','brocade'):
                from pigment import texture
                raw=texture(mat,self.hd)
                idx=len(doc.setdefault('textures',[]))
                doc.setdefault('images',[]).append(dict(name=mat,bufferView=len(doc['bufferViews']),mimeType='image/png'))
                doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(raw)))
                data.extend(raw)
                data.extend(bytes(-len(data)%4))
                doc['textures'].append(dict(source=idx))
                m['pbrMetallicRoughness']['baseColorTexture']=dict(index=idx)
                if mat=='brocade':
                    glow=texture('thread',self.hd)
                    doc['images'].append(dict(name='thread',bufferView=len(doc['bufferViews']),mimeType='image/png'))
                    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=len(glow)))
                    data.extend(glow)
                    data.extend(bytes(-len(data)%4))
                    doc['textures'].append(dict(source=idx+1))
                    m.update(emissiveTexture=dict(index=idx+1),emissiveFactor=[.43,.28,.31])
            doc['materials'].append(m)
            p,n,c,j,w=[np.vstack(v) for v in list(zip(*surfs))[:5]]
            offsets=np.cumsum([0]+[len(s[0]) for s in surfs])
            ind=np.vstack([s[5]+o for s,o in zip(surfs,offsets)])
            total+=len(ind)
            normal_lengths=np.linalg.norm(n,axis=1)
            n[normal_lengths<.98]=[0,1,0]
            col=np.hstack((c,np.ones((len(p),1))))
            weights=np.round(w*255).astype(int)
            weights[:,0]+=255-weights.sum(axis=1)
            j[weights==0]=0
            attr=dict(POSITION=acc(p/1000,'f','VEC3',limits=True),NORMAL=acc(n,'f','VEC3'),
                COLOR_0=acc(np.rint(col.clip(0,1)*65535),'H','VEC4',True),
                JOINTS_0=acc(j,'B','VEC4'),WEIGHTS_0=acc(weights,'B','VEC4',True))
            if 'baseColorTexture' in m['pbrMetallicRoughness']:
                uv=np.vstack([s[-1] for s in surfs])
                assert len(uv)==len(p)
                attr['TEXCOORD_0']=acc(uv,'f','VEC2')
            prims.append(dict(attributes=attr,indices=acc(ind.ravel(),'H' if len(p)<65535 else 'I','SCALAR'),material=len(prims)))
        for primitive in prims:
            for idx in primitive['attributes'].values():
                doc['bufferViews'][doc['accessors'][idx]['bufferView']]['target']=34962
            doc['bufferViews'][doc['accessors'][primitive['indices']]['bufferView']]['target']=34963
        doc['meshes']=[dict(name=self.name,primitives=prims)]
        if self.name == 'moling': export_face(self, doc, data)
        for name,dur,tracks in animations:
            samplers,channels=[],[]
            times={}
            for (bone,path),(ts,values) in tracks.items():
                key=tuple(ts)
                if key not in times: times[key]=acc(ts*dur,'f','SCALAR',limits=True)
                target=len(nodes)-1 if path=='weights' else self.bones[bone][0]
                kind={'rotation':'VEC4','weights':'SCALAR'}.get(path,'VEC3')
                channels.append(dict(sampler=len(samplers),target={'node':target,'path':path}))
                samplers.append(dict(input=times[key],output=acc(values,'f',kind)))
            doc['animations'].append(dict(name=name,samplers=samplers,channels=channels))
        doc['buffers']=[dict(byteLength=len(data))]
        raw=json.dumps(doc,separators=(',',':')).encode()
        raw+=b' '*(-len(raw)%4)
        with open(dest,'wb') as f:
            f.write(struct.pack('<4sIIII',b'glTF',2,28+len(raw)+len(data),len(raw),0x4e4f534a))
            f.write(raw)
            f.write(struct.pack('<I4s',len(data),b'BIN\0'))
            f.write(data)
        print(dest.name,total,'triangles',len(data)//1024,'KiB',flush=True)
