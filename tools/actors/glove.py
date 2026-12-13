"""Sculpt one watertight glove per hand, with joined thumb and finger webs."""
from functools import lru_cache
from skimage.measure import marching_cubes
from loom import np,A,mix,unit

@lru_cache(None)
def sculpt(holding,hd):
    delta=1.6 if hd else 3.35
    origin=A([208.,689.,-21.])
    x,y,z=[q.astype('f') for q in np.ogrid[208:310:delta,689:883:delta,-21:110:delta]]
    field=np.full((len(x),y.shape[1],z.shape[2]),200.,np.float32)
    def unite(distance,blend):
        nonlocal field
        t=np.maximum(blend-np.abs(field-distance),0)/blend
        field=np.minimum(field,distance)-blend*.25*t*t
    def palm(px,py,pz,a,b,c):
        dist=np.sqrt(((x-px-.077*(py-y))/a)**2+((y-py)/b)**2+((z-pz-.14*(py-y))/c)**2)
        unite((dist-1)*min(a,b,c),6.)
    def span(start,end,r1,r2,blend):
        v=A(end)-A(start)
        dx,dy,dz=x-start[0],y-start[1],z-start[2]
        t=np.clip((dx*v[0]+dy*v[1]+dz*v[2])/np.dot(v,v),0,1)
        radius=r1+(r2-r1)*t
        dist=np.sqrt((dx-t*v[0])**2+(dy-t*v[1])**2+(dz-t*v[2])**2)
        unite(dist-radius,blend)
    palm(268,814,29,20,45,35)
    palm(271,792,33,16,28,37)
    palm(265,837,26,20,25,27)
    palm(257,815,49,15,28,16)
    # The four fingertip arcs are different lengths and meet the palm at
    # staggered knuckles. The thumb opposes the first two fingers.
    for i,(length,depth,r,spread) in enumerate([(50,-25,7.65,-7),(60,-9,8.4,-3),(65,8,8.8,2),(59,25,8.25,6)]):
        arc=[.82,1.,1.04,1.15][i] if holding else [.86,.75,.64,.57][i]
        h=782+abs(i-1.7)*1.5
        d=33+depth
        pts=[(272,h+14,d),(273,h-5,d+spread*.15),
             (273-arc*3,h-length*.48,d+spread*.48),
             (273-arc*12,h-length*.79,d+spread*.87),
             (273-arc*23,h-length*.967,d+spread)]
        widths=A([1.17,1.045,.956,.854,.74])*r
        for j in range(4):span(pts[j],pts[j+1],widths[j],widths[j+1],5.2 if j==0 else 2.2)
    thumb=[(262,824,48,13),(253,806,63,11.5),(245,791,72,9.4),
           (235 if holding else 242,773,75,8.1),(225 if holding else 239,762,71,6.65)]
    for a,b in zip(thumb,thumb[1:]):span(a[:3],b[:3],a[3],b[3],4.4)
    p,tri,n,_=marching_cubes(-field,0,spacing=(delta,)*3,allow_degenerate=False)
    p=p.astype(float)+origin
    tri=tri.copy().astype(int)
    # Normalize winding and remove grid noise while retaining the volume.
    for weight in (.29,-.26,.29,-.26):
        idx=tri.ravel()
        adj=np.roll(tri,-1,axis=1).ravel()
        mean=np.column_stack([np.bincount(idx,weights=c[adj])/np.bincount(idx) for c in p.T])
        p+=weight*(mean-p)
    cross=np.cross(p[tri[:,1]]-p[tri[:,0]],p[tri[:,2]]-p[tri[:,0]])
    if np.sum(cross*p[tri[:,0]])<0:
        tri=tri[:,::-1]
        cross=-cross
    normals=np.zeros_like(p)
    for j in range(3):np.add.at(normals,tri[:,j],cross)
    return p,tri,unit(normals)

def garment(g,s,hand):
    p,tri,normals=sculpt(s==-1,g.hd)
    col=mix(g.glove,'655078',.24*np.maximum(0,normals[:,0])**3)
    joints=np.zeros((len(p),4),np.uint8)
    joints[:,0]=g.bones[hand][0]
    weights=np.zeros((len(p),4))
    weights[:,0]=1
    mirror=A([s,1,1])
    g.surfaces['satin'].append((p*mirror,normals*mirror,col,joints,weights,tri if s>0 else tri[:,::-1],None))
    g.loft([[765,9.35,9.3,22,272*s],[766,9.9,9.6,22,272*s],[770,9.8,9.6,22,272*s],
        [771,9.1,9.3,22,272*s]],g.silver,hand,'metal',12,1)
    for i in [-1,1]:
        g.wire([(s*285,790,33+i*12),(s*287,804,30+i*9),(s*286,826,27+i*4),
            (s*284,840,25)],.72,g.silver,hand,'metal')
