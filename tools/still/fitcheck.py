"""Measure actual exported mesh sections, independent of construction guides."""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

FINGER_LEVELS=(910,895,879,865,860)

def loops(mesh,h):
    """Connected planar contours, keyed by cut mesh edges, not point spacing."""
    p,tri=mesh
    below=(p[:,1]<h)[tri]
    crossed=below!=np.roll(below,-1,axis=1)
    a=tri[crossed]
    b=np.roll(tri,-1,axis=1)[crossed]
    if not len(a):return 0
    _,edges=np.unique(np.minimum(a,b).astype('i8')*len(p)+np.maximum(a,b),return_inverse=True)
    u,v=edges.reshape(-1,2).T
    n=int(edges.max())+1
    graph=coo_matrix((np.ones(len(u)),(u,v)),shape=(n,n))
    return int(connected_components(graph,directed=False,return_labels=False))

def glove_report(scene,side):
    mesh=scene[f'19_Glove{side}__satin']
    p,tri=mesh
    a,b=tri.ravel(),np.roll(tri,-1,axis=1).ravel()
    unique,count=np.unique(np.minimum(a,b).astype('i8')*len(p)+np.maximum(a,b),return_counts=True)
    graph=coo_matrix((np.ones(len(a)),(a,b)),shape=(len(p),len(p)))
    closed=bool((count==2).all() and len(p)-len(unique)+len(tri)==2 and
                connected_components(graph,directed=False,return_labels=False)==1)
    return dict(side=side,closed=closed,levels_mm=list(FINGER_LEVELS),
                contours=[loops(mesh,h) for h in FINGER_LEVELS])

def bottle_report(scene):
    """Sample the glass envelope against nearby drapery at triangle vertices,
    edge midpoints and centroids. A negative radial gap means penetration.
    """
    drapery=[mesh for name,mesh in scene.items() if name[:2] in ('11','22','23','24','25','26','28')]
    result=[]
    for side in (1,-1):
        for i in (0,1):
            name=f'29_Phial{side}_{i}'
            points=scene[name+'__glass'][0]
            centre=(points.min(axis=0)+points.max(axis=0))/2
            level,indices=np.unique(points[:,1].round(4),return_inverse=True)
            radius=np.zeros(len(level))
            np.maximum.at(radius,indices.ravel(),np.linalg.norm((points-centre)[:,[0,2]],axis=1))
            gap=np.inf
            bound=radius.max()+35
            for p,tri in drapery:
                near=np.all(abs(p-centre)<bound,axis=1)
                if not near.any():continue
                sample=p[tri[near[tri].any(axis=1)]]
                checks=np.vstack([sample.reshape(-1,3),sample.mean(axis=1),
                    ((sample+np.roll(sample,-1,axis=1))*.5).reshape(-1,3)])
                q=checks[(checks[:,1]>level[0])&(checks[:,1]<level[-1])]
                if not len(q):continue
                r=np.linalg.norm((q-centre)[:,[0,2]],axis=1)
                gap=min(gap,float(np.min(r-np.interp(q[:,1],level,radius))))
            result.append(dict(name=name,gap_mm=round(gap,3) if np.isfinite(gap) else None))
    return result

def evaluate(scene):
    gloves=[glove_report(scene,s) for s in (-1,1)]
    bottles=bottle_report(scene)
    issues=[]
    for hand in gloves:
        if not hand['closed'] or hand['contours']!=[5,4,3,2,1]:
            issues.append('finger contours '+str(hand['side']))
    for obj in bottles:
        if obj['gap_mm'] is None or not .7<obj['gap_mm']<12:
            issues.append('glass fit '+obj['name'])
    return dict(gloves=gloves,bottles=bottles),issues
