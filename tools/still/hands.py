"""Relaxed, gloved hand in the standing pose, dimensions in mm.
Digit rows run from metacarpal to fingertip, lateral, height, depth, radius.
"""
from functools import lru_cache
from skimage.measure import marching_cubes
from form import A, np, norm, mix, bell, clip, Pchip
from anatomy import smooth, arm

# The opposition plane of the thumb crosses the proximal index metacarpal.
# MCP, PIP and DIP landmarks are offset both in height and in flexion.
DIGITS = (
    [(306,961,-4,11.2),(324,929,4,8.6),(344,902,9.2,7.15),(352,883,14,5.58),(361.5,873,16.5,3.32)],
    [(313,965,-15,10),(333.5,926.5,-11,9),(346,894,-9,7.41),(348.8,873,-8,5.67),(347.6,859,-7,3.61)],
    [(316,964,-27,10),(337.8,928,-27,8.38),(346,898,-26,6.86),(344,881,-26,5.42),(342,868,-25,3.48)],
    [(315,962,-40,9.5),(338,935,-41.8,7.66),(342,912,-44,6.1),(343,895,-44,4.82),(343,887,-43.5,3.48)],
    [(296,978,-10,13),(299,958,5.5,11.9),(300,942,14.5,9.88),(304.7,921,21,7.25),(310.6,905,23.6,4.48)]
)

@lru_cache(maxsize=1)
def surface():
    # Evaluate a continuous palm under the four finger webs. Blend only at
    # the root of each finger so that the distal joints stay independent.
    step=1.07
    origin=A([257.,839.,-70.])
    x,y,z=[v.astype('f') for v in np.ogrid[257:378:step,839:1035:step,-70:34:step]]
    rows=A([[918,332,-19,1,10],[926,330,-19,10.4,26],[938,326,-20,14.6,31],
            [956,314,-21,16.7,30.8],[976,301,-23,17.1,25],[995,293,-25,17.8,19.6],
            [1010,286,-26,16,18],[1024,280,-26,4,5]])
    h=clip(y,918,1024)
    cx,cz,rx,rz=np.moveaxis(Pchip(rows[:,0],rows[:,1:])(h),-1,0).astype('f')
    slant=.293*smooth((988-y)/50)
    dx=x-cx+slant*(z-cz)
    # Thenar pad and shallow arch just proximal to the knuckles.
    dx+=3.5*bell(z+4,14)*bell(y-960,22)-2.6*bell(z+24,10)*bell(y-951,19)
    field=(np.sqrt((dx/rx)**2+((z-cz)/rz)**2)-1)*rx
    field=np.maximum(field,np.maximum(918-y,y-1024))
    def union(a,b,k):
        r=np.maximum(k-np.abs(a-b),0)
        return np.minimum(a,b)-.25*r*r/k
    for i,rows in enumerate(DIGITS):
        shape=np.full_like(field,200.)
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            v=A(b[:3])-a[:3]
            X,Y,Z=x-a[0],y-a[1],z-a[2]
            t=clip((v[0]*X+v[1]*Y+v[2]*Z)/v.dot(v),0,1).astype('f')
            r=a[3]+t*(b[3]-a[3])
            if j==3:r+=.44*np.sin(t*np.pi)
            if j>0:
                r=r-(.51 if j==1 else .16)*np.sin(t*np.pi)**2
            d=np.sqrt(((X-t*v[0])*.98)**2+(Y-t*v[1])**2+((Z-t*v[2])*1.035)**2)-r
            shape=union(shape,d,1.65)
        field=union(field,shape,1.25+(8.6 if i<4 else 11.)*smooth((y-913)/16))
    p,f,_,_=marching_cubes(-field,0,spacing=(step,)*3,allow_degenerate=False)
    p=p.astype(float)+origin
    f=f.astype(int).copy()
    ids=f.ravel()
    neighbors=np.roll(f,-1,axis=1).ravel()
    count=np.bincount(ids)
    for w in (.51,-.39,.5,-.42,.38,-.34):
        mean=np.column_stack([np.bincount(ids,weights=c[neighbors])/count for c in p.T])
        p+=w*(mean-p)
    # The cuff covers the wrist. Its perpendicular section is oblique to Y.
    x,y,z=p.T.copy()
    cx,cz,r,b=arm(clip(y,965,1040))
    dx,dz=x-cx,z-cz
    length=np.hypot(dx/(r+1.65),dz/(b+1.65))
    fit=1-smooth((y-.42*dx-967)/21)*(1-1/np.maximum(length,1))
    p[:,0]=cx+dx*fit
    p[:,2]=cz+dz*fit
    a,b,c=(p[f[:,i]] for i in range(3))
    if np.sum(np.cross(b-a,c-a)*(a-p.mean(axis=0)))<0:f=f[:,::-1].copy()
    n=norm(p,f)
    x,y,z=p.T
    outside=clip(n[:,0]-.12*n[:,1],0,1)
    c=mix('291832','684979',.28+.28*outside+.12*bell(y-950,37))
    c=mix(c,'29152f',.52*smooth((931-y)/46)+.21*bell(y-990-.38*(x-291),4))
    for i,rows in enumerate(DIGITS):
        q=A(rows)
        # Taut satin catches the dorsal tendons, then small knuckle planes.
        _,h,d,r=q[1]
        dist=z-d-(y-h)*(q[0,2]-d)/(q[0,1]-h)
        c=mix(c,'b491b0',.17*bell(dist,2.45)*bell(y-h-7,18)*outside)
        c=mix(c,'ffdfd3',.48*bell(dist,1.46)*bell(y-h,2.85)*outside)
        for j in (2,3):
            X,Y,Z,R=q[j]
            a=(y-Y)-.3*(z-Z)-.13*(x-X)
            local=bell(z-Z,R*.89)*bell(x-X,1.42*R)
            crease=bell(a-1,1.46)+.49*bell(a+2.2,1.2)
            c=mix(c,'190e27',(.3+.38*clip(-n[:,0],0,1))*local*crease)
            c=mix(c,'b789a8',.18*local*bell(a-3.4,1.29)*outside)
            p-=n*(.23*crease*local)[:,None]
    return p,norm(p,f),c,f

def glove(g,side):
    p,n,c,f=surface()
    mirror=A([side,1,1])
    g.surfaces['satin'].append((p*mirror,n*mirror,c.copy(),None,None,
                                f if side>0 else f[:,::-1].copy(),None))
