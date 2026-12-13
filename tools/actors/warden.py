"""Assemble the segmented guardian from Forma solids. One draw per moving
assembly and surface type. The game drives the wings and halo independently."""
import struct,json
from collections import defaultdict,Counter
from jeweler import part,plane,unit,np,A,color,tau,cos,sin
from pathlib import Path

ink='29213d'
blue='414070'
gilt='f4bc69'
glint='ffe5a9'
bone='f5e4d3'
plum='802554'
lacquer='393058'
pulse='ffffff'


class Artisan:
    def __init__(self,boss):
        self.boss=boss
        self.groups=defaultdict(list)
        self.counts=Counter()

    def put(self,group,name,origin,tint,k=1,angle=0,s=1,yaw=0,mask=False,mat='shell'):
        v,n,f=part(name)
        self.counts[name]+=1
        if mask:
            # Adaptively tessellate the planar CAD mask before bending it over
            # the face. The silhouette and matching open eye rims stay intact.
            v=v[f]
            for _ in range(2):
                a,b,c=v.transpose(1,0,2)
                x,y,z=(a+b)/2,(b+c)/2,(c+a)/2
                v=np.concatenate([np.stack(t,axis=1) for t in ((a,x,z),(x,b,y),(z,y,c),(x,y,z))])
            n=np.repeat(unit(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0])),3,axis=0)
            v=v.reshape(-1,3)
            f=np.arange(len(v)).reshape(-1,3)
            v[:,2]-=.00183*v[:,0]**2+.00054*v[:,1]**2
            n[:,0]+=.00366*v[:,0]*n[:,2]
            n[:,1]+=.00108*v[:,1]*n[:,2]
        m=np.broadcast_to(k,(3,))[:,None]*plane(angle,yaw,s)
        p=v@m+A(origin)
        normal=unit(n@np.linalg.inv(m).T)
        if s<0:f=f[:,::-1]
        c=np.broadcast_to(color(tint),p.shape).copy()
        if mat!='pulse':
            t=(v[:,1]-v[:,1].min())/max(1,np.ptp(v[:,1]))
            c*=np.clip(.7+.32*t+.13*normal[:,1]+.05*normal[:,2],.49,1.1)[:,None]
            if tint in (gilt,glint):
                c*=np.clip(.83+.22*np.sin(n[:,0]*4+n[:,1]*7)+.16*t,.5,1.2)[:,None]
                mat='trim'
        self.groups[group,mat].append((p,normal,c,f))

    def assemble(self):
        add=self.put
        face=(0,305,335)
        add('Body','hull',(0,0,0),ink,1,angle=0)
        # Forma's loft is about local Z. Turn the shell upright.
        p,n,c,i=self.groups['Body','shell'][-1]
        upright=A([[1,0,0],[0,0,-1],[0,1,0]])
        self.groups['Body','shell'][-1]=(p@upright,n@upright,c,i)
        add('Body','mask',face,bone if self.boss else 'a3afcf',mask=True)
        add('Body','mask',(0,306,300),gilt,1.12,mask=True)
        add('Body','tiara',(0,494,345),gilt,.8)
        add('Body','cabochon',(0,527,354),pulse,4.1,mat='pulse')
        add('Body','bud',(0,345,369),ink,(3.8,11,10))
        add('Body','bud',(0,346,379),pulse,(2.5,7,5),mat='pulse')
        for s in (-1,1):
            # Pierced porcelain face with lacquer brows and cheek inlays.
            add('Body','brow',face,ink,s=s,mask=True)
            add('Body','eye',face,pulse,s=s,mask=True,mat='pulse')
            add('Body','cheek',face,plum,s=s,mask=True)
            add('Body','cheek',(0,290,348),gilt,.84,s=s,mask=True)
            add('Body','feather',(s*112,392,93),ink,(1.05,1.4,.92),23,s)
            add('Body','quill',(s*112,392,123),gilt,(1.09,1.4,.92),23,s)
            add('Body','flame',(s*112,392,131),plum,1.3,23,s)
            add('Body','rake',(s*112,392,146),glint,1.32,23,s)
            if self.boss:
                add('Body','tiara',(s*110,535,145),glint,.93,19,s,9)
                add('Body','bud',(s*144,635,146),pulse,9,19,s,9,mat='pulse')
            for j in range(3):
                loc=(s*(186+23*j),222-j*74,124-17*j)
                add('Body','feather',loc,blue if j%2 else lacquer,.74,58+j*18,s,-9)
                add('Body','rake',(loc[0],loc[1],loc[2]+19),gilt,.74,58+j*18,s,-9)
            for j in range(3):
                y=67-145*j
                x=169-25*j
                add('Body','pauldron',(s*x,y,156-j*4),gilt,(1.17,1.22,.94),154,s,24)
                add('Body','pauldron',(s*x,y+14,174-j*4),blue if j!=1 else plum,(1.10,1.14,.98),154,s,24)
                add('Body','bud',(s*(x+47),y-81,211-j*4),glint,8,154,s,24)
            # Each wing moves as one rigid fan attached to a shoulder joint.
            wing='Right' if s>0 else 'Left'
            for j in range(6 if self.boss else 4):
                h=(2.25-.135*j) if self.boss else (1.54-.1*j)
                angle=(32 if self.boss else 39)+j*(16 if self.boss else 22)
                loc=(s*(12+17*j),85-43*j,-108+16*j)
                k=(1.7 if self.boss else 1.37,h,1.25)
                add(wing,'feather',loc,blue if j%2 else lacquer,k,angle,s,-8)
                add(wing,'quill',A(loc)+[0,0,31],gilt if j%2==0 else bone,k,angle,s,-8)
                add(wing,'flame',A(loc)+[0,0,35],plum if j%2==0 else ink,k,angle,s,-8)
                add(wing,'rake',A(loc)+[0,0,56],glint,k,angle,s,-8)
                if self.boss:
                    a=np.deg2rad(angle)
                    add(wing,'bud',(loc[0]+s*h*254*sin(a),loc[1]+h*254*cos(a),loc[2]+135),pulse,(8,14,6),angle,s,mat='pulse')
            for j in range(3):
                loc=(s*(31+j*63),2-j*61,130-j*19)
                add(wing,'pauldron',loc,gilt,(1.42,1.44,1.12),55+j*20,s,2)
                add(wing,'pauldron',A(loc)+[0,0,18],bone if j%2==0 else ink,(1.31,1.32,1.12),55+j*20,s,2)
            add(wing,'corolla',(s*120,-36,206),gilt,4.9,30,s)
            add(wing,'bezel',(s*120,-36,218),ink,4.9,30,s)
            add(wing,'cabochon',(s*120,-36,224),pulse,4.76,30,s,mat='pulse')
            for j in range(2):
                k=1.28-.2*j
                add('Body','feather',(s*(59+66*j),-236,-151),blue,k,170-j*21,s)
                add('Body','rake',(s*(59+66*j),-236,-109),gilt,k,170-j*21,s)
        add('Body','corolla',(0,-163,272),gilt,8.7)
        add('Body','bezel',(0,-163,283),glint,8.6)
        add('Body','cabochon',(0,-163,287),pulse,8.3,mat='pulse')
        add('Body','tiara',(0,-475,159),gilt,1,180)
        add('Body','bud',(0,-562,174),pulse,11,mat='pulse')
        add('Body','cabochon',(0,-759,91),plum,5.1)
        add('Body','bud',(0,-913,73),gilt,12)
        add('Halo','orbit',(0,0,0),gilt)
        add('Halo','orbit',(0,0,14),ink,(.966,.966,.45))
        add('Halo','orbit',(0,0,22),pulse,(.931,.931,.32),mat='pulse')
        for j in range(16):
            a=tau*j/16
            add('Halo','arc',(0,0,-1),gilt if j%2 else bone,angle=360*j/16)
            if self.boss or j%2==0:
                add('Halo','bud',(600*sin(a),600*cos(a),23),glint,12,360*j/16)
                add('Halo','bud',(600*sin(a),600*cos(a),42),pulse,6,360*j/16,mat='pulse')

    def export(self,name):
        data=bytearray()
        glb=dict(asset=dict(version='2.0',generator='Orchid Frontier | Forma 0.4.6',extras=dict(instances=self.counts)),
            meshes=[],materials=[],accessors=[],bufferViews=[],scene=0,nodes=[],scenes=[dict(nodes=[])])
        for mat,m,r in [('shell',.07,.47),('trim',.39,.28),('pulse',.1,.3)]:
            mtl=dict(name=mat,pbrMetallicRoughness=dict(metallicFactor=m,roughnessFactor=r))
            if mat=='pulse':
                mtl['emissiveFactor']=[.86,.02,.13]
                mtl['pbrMetallicRoughness']['baseColorFactor']=[.95,.09,.2,1]
            glb['materials'].append(mtl)
        def acc(a,dtype,typ,limits=False):
            a=A(a,dtype)
            assert np.isfinite(a).all()
            idx=len(glb['bufferViews'])
            glb['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes,target=34962 if dtype=="f" else 34963))
            data.extend(a.tobytes())
            data.extend(bytes(-len(data)%4))
            desc=dict(componentType=5126 if dtype=='f' else 5123,count=len(a),type=typ,bufferView=idx)
            if limits:desc.update(min=a.min(0).tolist(),max=a.max(0).tolist())
            glb['accessors'].append(desc)
            return idx
        total=0
        for group,loc in [('Body',[0,0,0]),('Left',[-.29,.09,0]),('Right',[.29,.09,0]),('Halo',[0,.32,-.3])]:
            idx=len(glb['nodes'])
            glb['scenes'][0]['nodes'].append(idx)
            glb['nodes'].append(dict(name=group,translation=loc,mesh=idx))
            prims=[]
            for i,mat in enumerate(['shell','trim','pulse']):
                pieces=self.groups[group,mat]
                if not pieces:continue
                v,n,c=[np.vstack(x) for x in list(zip(*pieces))[:3]]
                offsets=np.cumsum([0]+[len(x[0]) for x in pieces])
                faces=np.vstack([x[-1]+q for x,q in zip(pieces,offsets)])
                assert faces.max()<65535 and faces.min()>=0
                total+=len(faces)
                attr=dict(POSITION=acc(v/1000,'f','VEC3',True),NORMAL=acc(n,'f','VEC3'),COLOR_0=acc(c.clip(0,1),'f','VEC3'))
                prims.append(dict(attributes=attr,indices=acc(faces.ravel(),'H','SCALAR'),material=i))
            glb['meshes'].append(dict(name=group+'Parts',primitives=prims))
        glb['buffers']=[dict(byteLength=len(data))]
        raw=json.dumps(glb,separators=(',',':')).encode()
        raw+=b' '*(-len(raw)%4)
        dest=Path(__file__).resolve().parents[2]/'public'/'actors'/(name+'.glb')
        dest.write_bytes(struct.pack('<4sIIII',b'glTF',2,28+len(raw)+len(data),len(raw),0x4e4f534a)+raw+struct.pack('<I4s',len(data),b'BIN\0')+data)
        print(name,total,'triangles',len(data)//1024,'KiB')

if __name__=='__main__':
    for name in ['guardian','warden']:
        a=Artisan(name=='guardian')
        a.assemble()
        a.export(name)
