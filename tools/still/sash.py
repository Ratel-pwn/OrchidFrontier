"""The sash, brooch, guard chains and scent bottles share a fitted waist."""
from form import *
from tailoring import rail,leaf,pearl,line,stone
from jeweler import mount,plane,setting
from anatomy import smooth

waist=Pchip([995,1050,1095,1145,1174,1205],
            [[150,131,-6],[134,116,-1],[119,105,2],[105,93,8],[94,89,11],[85,86,13]])

def silk(a,y,depth=0):
    x,z,c=np.moveaxis(waist(y),-1,0)
    wind=(y-1142)*.159+2.7*sin(2*a-.34)+1.1*cos(4*a+.9)
    pinch=1-.61*bell(sin((a-.64)*.5),.18)-.5*bell(sin((a-pi)*.5),.15)
    d=depth+pinch*(1.42*sin(wind)+.87*cos(1.74*wind+2*a))
    return xyz((x+d)*sin(a),y,c+(z+d)*cos(a))

def belt(g):
    y0=SPEC['dress']['belt']
    u,t=grid(239,63)
    a=(u-.5)*tau
    bow=sin(a-.65)+.44*sin(2*a-.34)
    top=y0+42+5*sin(2*a+.36)+1.3*cos(7*a)
    edge=y0-37+14*bow-3*cos(3*a)
    y=edge+(top-edge)*t
    f=2.2*t+.61*bow+.074*cos(8*a+.21)
    pleat=sin(tau*f+.15)+.43*sin(12*f+.61)
    def tone(p):
        return clip(.42+.22*p+.16*cos(3*a+6*t)+.09*cos(8*a-8*t),0,1)
    p=silk(a,y,1.02*pleat)
    c=mix('321936','854788',tone(pleat))
    c=mix(c,'bc7694',.22*bell(t-.91,.043)*(.6+.4*cos(5*a)))
    c=mix(c,'29132c',.52*bell(t-.31-.21*bow,.092)+.35*bell(t-.03,.14))
    g.add(p,c,'Head','satin',wrap=False)
    for h in [0,-1]:
        rail(g,p[h],1.13,'b97491',(0,1,0))
        q=p[h].copy()
        q[:,0]*=.8;q[:,2]=q[:,2]*.76+2;q[:,1]+=4 if h==0 else -4
        g.add(np.stack([p[h],q]),'3a1e3b','Head','satin',wrap=False,flip=h==0)
    # The binding passes under the knot at the outer hip. Shadows are
    # distributed along the two bias creases, independent of the camera.
    flow=sin(a-.1)+.24*sin(3*a+.04)
    w=16+2.9*cos(3*a)+3*bell(sin(a-.63),.19)
    h=y0+5.5+9.5*flow+3*sin(5*a)+w*(t-.5)
    band=silk(a,h,5.3+1.61*sin(t*pi)+.92*sin(t*7.1+3*a))
    c=mix('772842','d57693',clip(.23+.34*t+.18*sin(7.1*t+3*a)+.11*cos(8*a+.031*h),0,1))
    c=mix(c,'ffb59d',.21*bell(t-.93,.047)*(.58+.41*cos(8*a)))
    g.add(band,c,'Head','satin',wrap=False)
    for i in [0,-1]:rail(g,band[i],.75,'bd6d83' if i else '62304f',(0,1,0),'satin')
    # Purple bias-cut lower flap, hem raised towards the front clasp.
    reach=.5+.5*cos(2*a+1.34)
    base=y0+4+9.5*flow+3*sin(5*a)
    end=y0-29-44*reach-5*cos(3*a-.5)
    angle=a+.075*t*sin(2*a)
    y=end+(base-end)*t
    f=sin(7.4*angle-3.1*t)+.33*cos(16*angle+2*t)
    flap=silk(angle,y,6.2+1.15*f-2.46*t**7+2.5*(1-t)**4)
    c=mix('261a46','704b8b',tone(f))
    c=mix(c,'211630',.49*bell(t-.99,.15)+.36*bell(t,.11))
    g.add(flap,c,'Head','satin',wrap=False)
    rail(g,flap[0],1.52,pearl,(0,1,.23))
    rail(g,flap[3],.63,'bb89ac',(0,1,.23))

def brooch(g,back):
    s=-1 if back else 1
    k=1. if back else .79
    a=pi if back else .658
    # Bend both wings around the hip. Each inlaid line is sampled on the
    # same raised surface as the enamel, including the lower rolled edge.
    def at(x,y,d):
        return silk(a+x*k*s/111,1155+y*k,9+d*k)
    for side in (-1,1):
        for up in (-1,1):
            u,t=grid(48,22)
            def wing(u,t,d=0):
                x=side*(9+(57 if up>0 else 43)*u)
                w=sin(pi*u)**.76*(15+5*u)
                y=up*((27 if up>0 else 36)*u+9*u*u+4+w*(2*t-1))
                z=5.2+6*sin(pi*t)*sin(u*pi)**.66+1.5*cos(2*pi*u)
                return at(x,y,z+d)
            q=wing(u,t)
            c=mix('2b1839','825888',.22+.47*sin(pi*t)**2+.16*u+.13*cos(11*t+3*u))
            g.add(q,c,'Head','satin',wrap=False,flip=side*up<0)
            for edge in [q[0],q[-1]]:rail(g,edge,1.74,'dfbbaa')
            v=np.linspace(0,1,55)
            j=.04+.79*v
            rail(g,wing(j,.37+.39*sin(v*pi),1),1.02,pearl)
            rail(g,wing(j,.37-.19*sin(v*pi),1),.88,'b48b85')
            g.ribbon(wing(.06+.52*v,.41+.08*sin(pi*v),1.16),.05+2.16*sin(v*pi)**.84,'ad8592','metal',n=6)
            g.orb(wing(.27,.5,1.7),1.68,'ffefcd','Head','metal',9,5)
    stone(g,at(0,0,9),k*11,k*16.45,a)
    for side in (-1,1):
        j=np.linspace(0,tau,33)
        rail(g,at(side*5.6+4.7*sin(j),21+6*cos(j),8),1.19,'e9c5af')
        rail(g,at(side*5.1+3.2*sin(j),-21+3.7*cos(j),8),1.04,'b88b84')
    g.orb(at(0,-25,8),[3,4.5,3],'ffdab2','Head','metal',10,6)

def bottle(g,centre,k,red):
    # Retain the turned Forma glass, liquid level, cap and base at their
    # original scale. The cage and floral setting are fitted to this profile.
    frame=A([[1,0,0],[0,0,-1],[0,1,0]])
    accent='cb6085' if red else '46aeae'
    for part,tint,mat in [('glass','e3d7f3','glass'),('tincture',accent,'ruby' if red else 'gem'),
                        ('foot','a77c6d','metal'),('neck','bd9682','metal'),('circlet','c39d91','metal')]:
        mount(g,part,centre,frame,k,'Head',tint,mat)
        p,n,c,*_=g.surfaces[mat][-1]
        x,y,z=((p-centre)/k).T
        if part=='tincture':
            shade,low,hi=('651c4e','f399a3','df4877') if red else ('162b4b','5ad6c6','25848c')
            c[:]=mix(shade,hi,.36+.27*cos(x*.14)+.28*bell(y+6,9))
            c[:]=mix(c,low,.77*bell(y+20,9)+.41*bell(y-7,2.2))
        elif part=='glass':c[:]=mix('3a2b56','d9d6e5',.17+.73*bell(y-9,8))
    def at(a,y,r):
        return centre+k*xyz(sin(a)*r,y,cos(a)*r)
    def ring(y,r,w,c):
        rail(g,at(np.linspace(0,tau,52),y,r),w,c,(0,1,0))
    for y,r,w,c in [(-27,19,1.25,'dbb696'),(25,18,1.38,'c59886'),(42,17,1.27,'ecd5b4'),(38,16,.82,'724e51')]:
        ring(y,r,w,c)
    for j in range(6):
        a=j*tau/6
        v=np.linspace(0,1,25)
        # Claw feet, chased floral rim and the lobed crown of the stopper.
        for side in (-1,1):
            b=a+.49*v*side
            h=-24+11*sin(v*pi)**1.5+1.6*v
            rail(g,at(b,h,sqrt(32**2-(h*.93)**2)+.9),.78,'d6b092')
            g.ribbon(at(a+.25*v*side,-23+11*v,23+7*v),.06+1.68*sin(v*pi)**.75,'e9bc9e','metal',n=6)
            rail(g,at(b,25-4.6*sin(pi*v),18+6*sin(pi*v)),.72,'b38a7b')
        rail(g,at(a,42+15*v,9+5.6*sin(pi*v)-6*v),1.12,'e8c39d')
        g.orb(at(a,-14,29.4),[1.63,2.51,1.63],accent,'Head','gem',9,6)
    g.orb(at(0,49,0),k*A([10,8,10]),'a37967','Head','metal',17,10)
    g.orb(at(0,57,0),k*3.4,'f3d6ae','Head','metal',13,7)
    for a in [-.49,2.61]:
        j=np.linspace(0,1,28)
        y=3+15*j
        g.ribbon(at(a+.032*sin(j*pi),y,sqrt(32**2-(y*.94)**2)+.7),
                 .02+1.74*sin(j*pi)**.7,'fff7ec','light',n=6)
        g.orb(at(a,-1,32.2),.93,'fff5e5','Head','light',9,5)
