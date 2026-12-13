"""Inspect VRM files directly, without loading extensions or running external code."""
from pathlib import Path
import struct,hashlib,zipfile,json,sys
import numpy as np
out=Path('output/still/references')
def inspect(path):
    with zipfile.ZipFile(path) as archive:
        file=next(f for f in archive.infolist() if f.filename.lower().endswith('.vrm'))
        assert file.file_size<80000000
        b=archive.read(file)
    assert b[:4]==b'glTF'
    length=struct.unpack_from('<I',b,12)[0]
    doc=json.loads(b[20:20+length])
    ext=doc['extensions']['VRM']
    info=ext['meta']
    res=dict(name=info['title'],author=info['author'],license=info['licenseName'],license_url=info.get("otherLicenseUrl"),sha256=hashlib.sha256(b).hexdigest())
    data=[]
    for mesh in doc['meshes']:
        for item in mesh['primitives']:
            def raw(idx):
                ac=doc['accessors'][idx]
                view=doc['bufferViews'][ac['bufferView']]
                kind={5126:'f',5123:'H',5125:'I'}[ac['componentType']]
                n={'VEC3':3,'SCALAR':1,'VEC2':2}[ac['type']]
                return np.frombuffer(b,dtype=kind,count=n*ac['count'],offset=28+length+view.get('byteOffset',0)+ac.get('byteOffset',0)).reshape(-1,n)
            faces=raw(item['indices']).ravel().reshape(-1,3)
            ids=np.unique(faces)
            verts=raw(item['attributes']['POSITION'])[ids]
            edges=np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
            _,counts=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
            mid=item['material']
            m=doc['materials'][mid]
            prop=ext['materialProperties'][mid]
            data.append(dict(mesh=mesh['name'],extent_mm=np.round(np.ptp(verts,axis=0)*1000,1).tolist(),material=m['name'],points=len(verts),triangles=len(faces),boundary=int(sum(counts==1)),uv='TEXCOORD_0' in item['attributes'],maps=sorted(prop['textureProperties']),shader=prop['shader'],alpha=m.get('alphaMode','OPAQUE')))
    res['surfaces']=data
    print(res['name'],res['license'],len(data))
    for p in data[18:21]:print(p['mesh'],p['material'],p['triangles'],p['boundary'],p['shader'],p['maps'][:4])
    (out/(path.stem+'.json')).write_text(json.dumps(res,indent=2,ensure_ascii=False),encoding='utf8')
for arg in sys.argv[1:]:inspect(out/(arg+'.zip'))