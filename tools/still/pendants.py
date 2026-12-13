"""Hook, split link, five-leaf mount and pear-cut garnet in the earlobe frame."""
from form import *
def garnet(g,anchor,s):
    # Piercing axis points towards the camera and slightly outwards.
    theta=.54
    def pt(x,y,z=0):
        return anchor+xyz(s*(cos(theta)*x+sin(theta)*z),y,-sin(theta)*x+cos(theta)*z)
    def wire(p,r,c='d6b2a2'):
        g.wire(p,r,c,'Head','metal',n=8,d=1,ref=(1,.08,.12))
    # A continuous shepherd hook passes from back to front through the sampled lobe.
    wire(pt(*curve([(0,-7,-6.7),(0,-4,-5.1),(0,-.7,-4.4),(0,0,0),(0,.08,2.25),
        (0,-1.8,4.1),(0,-4.4,4.38),(0,-5.45,4.1)],44).T),.56,'eed6c0')
    a=np.linspace(0,tau,37)
    wire(pt(1.36*sin(a),-5.49+1.51*cos(a),4.1),.49)
    wire(pt(.62*cos(a),-8.25+2.03*sin(a),4.32+1.38*cos(a)),.53,'f6dcc3')
    g.orb(pt(0,-4.1,4.2),1.01,'f1d9ba','Head','metal',10,7)
    for angle in [0,.94,1.92,-1.92,-.94]:
        u=np.linspace(0,tau,25)
        x=sin(u)*.89
        y=1.6*(1+cos(u))
        wire(pt(x*cos(angle)+y*sin(angle),-12+y*cos(angle)-x*sin(angle),4.21+.5*sin(u)),.46,'f4d5bd')
    g.orb(pt(0,-12,4.8),1.24,'fff4d9','Head','metal',12,7)
    # The bezel and gem share the same lobed outline, with distinct inner and outer lips.
    def contour(a):
        return 5.82*sin(a)*(1-.50*cos(a)),10.61*cos(a)
    for scale,w,c,z in [(1.08,.66,'d5b19d',4),(1,.42,'805769',4.68),(.94,.29,'fce4c7',4.89)]:
        x,y=contour(np.linspace(0,tau,71))
        wire(pt(x*scale,-24.3+y*scale,z),w,c)
    # A stepped pavilion, girdle and crown with independent plane normals.
    rings=[]
    n=12
    for i,(r,z) in enumerate([(.03,1.06),(.60,1.7),(.97,3.66),(.96,4.75),(.72,6.17),(.40,6.96),(.001,7.04)]):
        a=tau*(np.arange(n)+(.5 if i in (1,4) else 0))/n
        x,y=contour(a)
        rings.append(pt(x*r,-24.3+y*r-1.51*(1-r),z))
    from form import norm
    pts=np.array(rings).reshape(-1,3)
    fs=[];tints=[]
    for i in range(len(rings)-1):
        for j in range(n):
            b=i*n+j;c=i*n+(j+1)%n
            for k,face in enumerate([(b,c,b+n),(c,c+n,b+n)]):
                # Each facet keeps a single normal, allowing sharp changes of value.
                fs.extend(face if s>0 else face[::-1])
                row=['490d27','981036','590d2b','b11643','6b0c29','901033']
                if i>=3:
                    row=['650425','8e082f','b90736','e5134f','ff4a75','d9104d'] if 3<=j<=8 else ['480821','650728','8e0a32','42031f','7a062d','bc1940']
                col=row[(j*3+i+2*k)%len(row)]
                if i==4 and j==10:col='fff0ef' if k else 'ff98ae'
                if i==4 and j==4:col='ff86a4'
                tints.extend([color(col)]*3)
    p=pts[fs];faces=np.arange(len(fs)).reshape(-1,3)
    g.surfaces['ruby'].append((p,norm(p,faces),A(tints),None,None,faces,None))
    for z in [-1,1]:
        g.orb(pt(6.61*z,-27.77,4.71),.72,'ffdfc6','Head','metal',10,5)
    wire(pt(1.38*sin(np.linspace(0,tau,24)),-36.99+1.67*cos(np.linspace(0,tau,24)),4.29),.41)
    g.orb(pt(0,-37.12,4.51),[1.06,1.35,1.01],'c41138','Head','ruby',9,6)
