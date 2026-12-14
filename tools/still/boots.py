"""A fitted boot: swept upper, asymmetric curved outsole, heel seat, welt and braid."""
from form import *
from tailoring import rail,pearl,line,ink
cfg=SPEC['dress']
# Dimensioned from the side and front drawings in a neutral stance.
# section, centre X, half breadth, back, front, back height, front height
last=A([[0,36.6,34.8,-37,163,92,13],
        [.05,36.6,35,-37,162.7,94,21.8],
        [.12,36.3,34,-36,154,99,30.2],
        [.22,35.4,32,-34,131,106,35.4],
        [.32,34.2,30,-31,112,114,44],
        [.44,32.6,28.1,-27,94,123,60],
        [.58,31,26.8,-22,78,133,84],
        [.74,29.6,26.3,-17,66,143,113],
        [.87,29,26.5,-14,60,155,141],
        [1,29.5,26.2,-14,54,171,171],
        [1.12,30.3,25.6,-14,49,201,201],
        [1.29,32.7,27.6,-18,48,229,229],
        [1.50,36,31.2,-25,49,270,270],
        [1.85,40.8,36.7,-32,53,330,330],
        [2.24,43.8,40.7,-39,50,396,396],
        [2.56,46.8,43.7,-38,55,458,458],
        [2.70,47.6,44.6,-36,57,cfg['boot'],cfg['boot']]])
shape=Pchip(last[:,0],last[:,1:])
height=Pchip([-40,-33,-8,7,22,41,55,73,100,129,149,167],[81.5,80.5,72,62,49,23,6,0,0,.8,2.1,4.9])
scale=cfg['lastLength']/205.66
def eased(t):
    v=clip(t,0,1)
    return v*v*(3-2*v)
def plane(a,t):
    x,r,b,f,lo,hi=np.moveaxis(shape(t),-1,0)
    sa,ca=sin(a),cos(a)
    q=.5+.5*ca
    # An instep narrower than the ball and a softly squared almond toe.
    m=1-eased(t/.77)
    z=b+(f-b)*q
    k=sa*(1+m*(.16*bell(z-105,33)-.17*bell(z-40,38)+.26*bell(z+22,33)))
    k*=1+m*.46*abs(ca)**6
    x=x+(1-.103*m)*r*k+m*(1.09-.76*bell(z-129,23))
    y=lo+(hi-lo)*q
    y+=(height(63+100*ca)+9.99-(92-79*q))*(1-eased(t/.92))
    y+=eased((t-2.2)/.50)*(11.5*ca-17.6*abs(sa))
    # Compression of the leather around a flexed ankle.
    dr=(1.64*sin(38*t+1.8*sa)+.93*sin(61*t-2.7*sa))*bell(t-.98,.157)
    return x+sa*dr+1.67*eased((t-1.85)/.58),y,z+ca*dr

def upper(s,a,t,d=0):
    x,y,z=plane(a,t)
    # Outward normals on the toe rotate from vertical to horizontal.
    k=bell(t-.27,.21)*clip(cos(a),0,1)
    return xyz(s*(x+d*sin(a)),y+.93*d*k,(z+d*cos(a)*(1-.70*k))*scale)
def sew(g,p,w=1,c=pearl):
    g.ribbon(p,w,c,'metal',ref=(0,.5,1),n=6,depth=.81)
def sole(g,s):
    u,v=grid(161,13)
    a=tau*u
    x,_,z=plane(a,0)
    h=height(z)
    d=.08+1.09*sin(pi*v)+.35*v
    q=xyz(s*(x+d*sin(a)),h+10.34*v,(z+d*cos(a))*scale)
    g.add(q,mix('25152f','75445f',.28+.44*v+.20*cos(11*v)),'Head','satin',wrap=False,flip=s<0)
    # Fill both faces by following the arch, including its concave waist.
    u,v=grid(81,14)
    a=pi*u
    l,_,zz=plane(-a,0);r,_,_=plane(a,0)
    for k in (0,1):
        q=xyz(s*(l+(r-l)*v),height(zz)+k*10.34,zz*scale)
        g.add(q,ink,'Head','satin',wrap=False,flip=(s>0)==bool(k))
    for lift,rw,cc in [(1.66,.67,'4b3448'),(6.7,1.94,'ce9791'),(9.93,1.36,'ffe3cb')]:
        ph=np.linspace(0,tau,172)
        x,_,z=plane(ph,0)
        rail(g,xyz(s*(x+1.09*sin(ph)),height(z)+lift,(z+1.09*cos(ph))*scale),rw,cc,(0,1,0))
    # Heel cap, slightly concave shank and a broad seat follow the sole's rake.
    u,v=grid(69,36);a=tau*u
    def heel(a,v,d=0):
        width=16.6+2.1*v+3.7*v**5-1.41*sin(pi*v)
        depth=17.4+3*v+5*v**5
        z=-15.6+5.2*v**3+(depth+d)*cos(a)
        y=(height(z)+5)*v
        return xyz(s*(35.1+(width+d)*sin(a)),y,z*scale)
    p=heel(a,v)
    c=mix('241934','6a5282',.29+.19*cos(4*a-.7)+.16*sin(7*a)+.14*v)
    g.add(p,c,'Head','satin',wrap=False,flip=s<0,cap=True)
    for i in [0,2,4]:
        rail(g,heel(a[0],.033+.019*i,.45),1.18,'3a223d' if i!=2 else 'bd8e90',(0,1,0))
    for k in [-1,1]:
        rail(g,heel(pi+k*.58,v[:,0],.59),.68,'986786')

def embroidery(g,s):
    # Curves in the coordinates of the upper remain attached when the last changes.
    def stroke(points,w=1,c=pearl,taper=False):
        a,t=curve(points,47).T
        t=clip(t,0,2.7)
        # Tangent-aligned relief for both the side panel and the curved toe.
        dr=upper(s,a+.001,t)-upper(s,a-.001,t)
        dt=upper(s,a,t+.001)-upper(s,a,t-.001)
        norm=unit(s*np.cross(dr,dt))
        p=upper(s,a,t)+norm*1.07
        weight=.045+w*sin(np.linspace(0,pi,len(p)))**.79 if taper else w
        g.ribbon(p,weight,c,'metal',ref=norm,depth=.54 if taper else .91,n=7)
    def petal(a,t,da,dt,w=2.7,c='d7b4c0'):
        stroke([(a,t),(a+da*.36-.045,t+dt*.54),(a+da,t+dt)],w*.79,c,True)
    for a in [0,pi]:
        t=np.linspace(.105 if a==0 else .0,2.70,173)
        rail(g,upper(s,a,t,1.54),.98,'d6b4aa',(1,.2,.1))
    for k in [-1,1]:
        stroke([(0,.115),(.28*k,.058),(.39*k,.003)],1.44)
        stroke([(.75*k,.003),(.69*k,.085),(.44*k,.18),(0,.24)],.93,'57425f')
        stroke([(1.82*k,.002),(1.94*k,.21),(2.17*k,.46),(2.45*k,.78),(2.81*k,.92)],1.28,'cba18e')
        stroke([(.06*k,1.11),(.34*k,1.04),(.75*k,.89),(1.11*k,.65),(.97*k,.42),(.57*k,.33)],1.12,'e6c0bd')
        stroke([(1.03*k,.78),(1.14*k,.65),(.96*k,.55),(.82*k,.52),(.79*k,.58),(.85*k,.61)],.99)
        petal(.82*k,.42,.49*k,.19,2.1)
        petal(1.04*k,.75,.54*k,.05,1.6,'bf91af')
        if k>0:
            # Turning leaves echo the reference's side gusset.
            stroke([(.70,.31),(.89,.34),(1.39,.42),(1.48,.56),(1.36,.54),(1.29,.47)],1.12,'d1a7b4')
            petal(.75,.39,.38,.18,2.98)
            petal(1.15,.44,.47,.028,3.3,'e6c5bc')
            petal(1.08,.50,.45,.23,2.47)
            petal(1.22,.66,.57,.08,2.65)
            petal(.98,.72,.29,.145,2.4)
            petal(1.36,1.63,.62,.04,2.57)
            stroke([(1.38,1.58),(1.59,1.71),(1.91,1.79),(1.78,1.80),(1.65,1.75)],.92)
            stroke([(1.29,1.52),(1.06,1.32),(1.49,1.27),(1.63,1.35),(1.46,1.40),(1.35,1.36)],1.15,'d7afaf')
            for f in range(4):
                petal(.89+f*.111,1.26+f*.082,.57,.128,2.65)
                petal(1.11+f*.111,1.31+f*.082,.50,-.009,2.01,'ab83a9')
        # Slender stems from the ankle into the calf.
        stroke([(.03*k,.96),(.42*k,1.14),(.77*k,1.22),(1.11*k,1.43),(1.06*k,1.62)],.89)
        stroke([(.33*k,1.13),(.69*k,1.08),(1.17*k,1.23),(1.05*k,1.33),(.927*k,1.30),(1.01*k,1.245)],1.06,'ccadc2')
        stroke([(.71*k,1.25),(.93*k,1.48),(1.34*k,1.55),(1.54*k,1.64),(1.37*k,1.7),(1.26*k,1.61)],.96,'dbb3bc')
        stroke([(1.25*k,.97),(1.45*k,1.054),(1.21*k,1.19),(.97*k,1.21)],.82)
        petal(1.31*k,1.58,.72*k,.102,1.85)
        petal(1.04*k,1.43,.37*k,.22,1.84)
        petal(.96*k,.58,.5*k,.17,2.2)
        stroke([(.95*k,.54),(1.17*k,.47),(1.33*k,.49),(1.16*k,.57)],.98,'dfb8b4')
        for i in range(3):
            petal(k*(.18+i*.295),1.057+i*.089,k*(.33+i*.083),.17,2.33)
            petal(k*(.24+i*.21),1.03+i*.092,k*.55,.064,1.65,'d0a2b3')
        stroke([(.090*k,2.697),(.19*k,2.54),(.48*k,2.415),(.25*k,2.26),(.015*k,2.094)],1.36)
        for m in [0,.87,1.8]:
            stroke([(k*(m+.02),2.62),(k*(m+.30),2.47),(k*(m+.64),2.54),
                    (k*(m+.47),2.63),(k*(m+.32),2.562),(k*(m+.44),2.51)],1.22)
            stroke([(k*(m+.03),2.39),(k*(m+.29),2.33),(k*(m+.53),2.41),
                    (k*(m+.78),2.39),(k*(m+.83),2.31),(k*(m+.70),2.34)],1.02)
            for i in [0,1,2]:
                petal(k*(m+.21+i*.14),2.43+.042*i,k*.22,.105,2.01 if i!=1 else 2.51)
                petal(k*(m+.12+i*.18),2.36+.010*i,k*.28,-.077,1.78,'d2a5a6')
        for j in range(4):
            petal(k*.035,2.11+.055*j,k*(.17+.062*j),.068,1.72)
        petal(k*.03,1.059,k*.10,.26)
    for t0,rv in [(2.44,4.7),(2.135,3.4),(.922,2.9),(.128,2.1)]:
        p=upper(s,0,t0,2.6)
        g.orb(p,[rv,rv*1.4,1.25],'f9debc','Head','metal',9,7)
    for t,r,c in [(2.70,1.86,'f0d0be'),(2.656,.96,'d8a8b3'),(.964,.81,'98668a')]:
        a=np.linspace(0,tau,158)
        rail(g,upper(s,a,t,1.),r,c,(0,1,0))

def build_boot(g,s):
    with g.group('21_Boot'+str(s)):
        u,v=grid(145,171)
        a=tau*u;t=2.7*v
        p=upper(s,a,t)
        c=mix('271a3c','66477a',clip(.36+.21*cos(3*a-.28)+.14*cos(6*a+.27*t)+.16*bell(t-.95,.17),0,1))
        c=mix(c,'84609b',.20*bell(a-.50,.18)+.11*bell(a-1.76,.28))
        c=mix(c,'26152d',.37*bell(t-.783,.068)+.37*bell(t-1.1,.123))
        g.add(p,c,'Head','satin',wrap=False,flip=s<0)
        sole(g,s)
        embroidery(g,s)
