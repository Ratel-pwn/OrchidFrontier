"""Asymmetric transverse sections in the standing pose. +Z is anterior.
Rows use height, distance from midline, depth centre, half breadth, half depth (mm).
The same evaluated surfaces drive gloves, piping, stocking bands and skin.
"""
from form import A, Pchip, np, sin, cos, pi, tau, xyz, bell, clip, mix, grid, SPEC

def section_fit(table):
    t=A(table,float)
    profile=Pchip(t[:,0],t[:,1:])
    return lambda y: np.moveaxis(profile(y),-1,0)

arm=section_fit([
    [965,304,-24,15.6,18],[995,293,-25,16.4,18.7],[1014,284,-26,17.3,19.6],
    [1047,265,-28,18.8,20.5],[1092,240,-30,23.1,23.3],[1123,223,-30,26.4,26.3],
    [1156,205,-30,29.1,27.0],[1184,189,-30,28.4,25.7],[1198,181,-30,26,23],
    [1217,171.5,-30,23.3,22.1],[1231,164,-29,23.0,22.9],[1257,153.5,-28,24.7,24.8],
    [1284,145.5,-27,26.2,26.6],[1326,137,-24,29.5,30.8],[1382,131,-20,27,28]
])

def smooth(x):
    q=clip(x,0.,1.)
    return q*q*(3.-2.*q)

def arm_point(s,a,y,d=0):
    cx,cz,r,b=arm(y)
    u,v=sin(a),cos(a)
    front,back=clip(v,0,1)**2,clip(-v,0,1)**2
    # Lateral forearm belly, medial epicondyle and the diagonal cubital fold.
    flex=y-SPEC['joints']['elbow']+6*u
    r=r+1.52*bell(u-.83,.45)*bell(y-1192,24)+1.36*bell(u+.96,.35)*bell(y-1219,9)
    r=r-1.04*bell(u+.96,.42)*bell(y-1204,11)
    b=b+back*(2.36*bell(y-1218,13)-.68*bell(y-1201,12)+1.05*bell(y-1251,24))
    b=b+front*(1.8*bell(y-1264,26)-1.33*bell(flex,6.8)+1.22*bell(flex+17,14)*bell(u-.55,.55))
    return xyz(s*(cx+(r+d)*u),y,cz+(b+d)*v)

def make_arm(g,s):
    a=np.arange(64)[None,:]*tau/64
    y=np.linspace(1140,1382,122)[:,None]
    u,v=sin(a),cos(a)
    front,back=clip(v,0,1),clip(-v,0,1)
    f=y-SPEC['joints']['elbow']+6*u
    shade=.10+.16*(1-v**2)**2+.09*clip(-u,0,1)
    shade=shade+.103*bell(f,17)+.105*back*bell(f,11)
    shade=shade+.172*front**3*bell(f,5.1)*bell(u+.21,.46)+.08*bell(f+6,14)*bell(u-.68,.18)
    shade=shade+.46*smooth((y-1261+3*u)/31)+.29*smooth((y-1258+3*u-12*(u**6+v**6))/5.6)+.27*bell(y-1162-12*u,6.1)
    shade=shade+.33*bell(f+4,19)*bell(abs(v)+.002*f-.713,.126)*clip(u,0,1)
    c=mix('ffeadc','c57071',clip(shade,0,.86))
    c=mix(c,'fff3e7',.24*bell(y-1190,14)*bell(u-.4,.3)*front)
    g.add(arm_point(s,a,y),c,'Head','skin',flip=s<0,cap=True)

def glove_point(s,a,t,d=0):
    u,v=sin(a),cos(a)
    # Cut bias normal to the sloping forearm. t=1 is the top edge of the cuff.
    y=987+175*t+(7.1+6*t)*u+1.4*cos(a*4)*t**9
    folds=bell(t-.16,.16)*(.86*sin(53*t+2*u)+.46*sin(81*t-2*v))
    return arm_point(s,a,y,d+.92+folds+.62*bell(t-.75,.17)*sin(5*a+2*t))

def make_gauntlet(g,s):
    from tailoring import rail,pearl,line
    a=np.arange(96)[None,:]*tau/96
    t=np.linspace(0,1,100)[:,None]
    c=mix('211631','634675',clip(.27+.15*cos(3*a-.4)+.1*sin(a*5+3*t)+.13*t,0,1))
    c=mix(c,'140f2c',.6*bell(t-.784,.033)+.44*bell(t-.14,.036))
    g.add(glove_point(s,a,t),c,'Head','satin',flip=s<0,cap=True)
    u,t=grid(121,29)
    a=u*tau
    def at(a,t,d=0):
        return glove_point(s,a,.801+.199*t,1.92+1.18*sin(pi*t)+d)
    c=mix('291837','865892',clip(.38+.14*cos(6*a)+.22*t-.26*bell(t-.18,.11),0,1))
    g.add(at(a,t),c,'Head','satin',wrap=False,flip=s<0)
    for edge,r,tint in [(0,1.68,pearl),(.115,.63,line),(.88,.64,line),(1,1.62,pearl)]:
        rail(g,at(a[0],edge,.58),r,tint,(0,1,0))
    # Raised interlacing and garnets sit on the evaluated sleeve, even in profile.
    for i in range(8):
        base=i*tau/8
        v=np.linspace(0,1,35)
        for k in (-1,1):
            ang=base+k*(.03+.35*v)
            rail(g,at(ang,.52+.255*sin(tau*v),.65),.65,'d6aac4',(0,1,0))
            p=at(base+k*.21*sin(v*pi),.25+.51*v,1.2)
            g.ribbon(p,.09+1.08*sin(v*pi),pearl,'metal',ref=(0,1,0),n=6)
        g.orb(at(base,.5,1.38),[2.65,3.6,2.65],'ffaeb5','Head','metal',8,6)
        g.orb(at(base,.5,3.24),[1.75,2.5,1.75],'7c527f','Head','gem',8,6)

leg=section_fit([
    [368,45,0,35,37],[452,49,8,39.6,39.8],[480,49.5,12,41.4,42.7],
    [513,49.4,16.3,39.6,44.7],[542,49.1,21.7,36.3,42.3],
    [569,49.5,29,32.7,37.8],[588,50.8,34.5,30.5,34.5],
    [606,51,36.8,31.1,33.7],[623,51.9,36,31.7,35.6],[643,53,33,31.6,37.8],
    [668,54.5,29,33.7,41.6],[708,58.5,24,37.8,45.6],[755,64.4,18,42.1,50.4],
    [790,67.2,14,45.2,54.2],[841,70.4,5,49.4,59.4],[910,66.2,-3,57.5,67.2],
    [954,60,-8,58,71],[993,53,-9,51,65],[1026,44,-7,38,60]
])

def leg_point(s,a,y,d=0):
    cx,cz,r,b=leg(y)
    u,v=sin(a),cos(a)
    front=clip(v,0,1)
    back=clip(-v,0,1)
    k=y-SPEC['joints']['knee']
    # Vastus medialis sits lower than its lateral counterpart. The two condyles
    # widen the femoral end, above the narrower attachment to the shin.
    r=r+2.3*bell(k-40-9*u,24)*bell(u+.78,.4)+1.9*bell(k-79,44)*bell(u-.92,.45)
    r=r+1.2*bell(k-4+4*u,12)*u**4-.72*bell(k+13,12)*u**4
    r=r+1.78*bell(y-524-14*u,35)*u**4
    # A shallow triangular kneecap, soft hollows either side and patellar tendon.
    ridge=u+.09
    w=.49+.113*np.tanh(k/12)
    cap=bell(ridge,w)*np.exp(-(abs(k-1)/21.3)**2.7)
    b=b+front*(5.35*cap-1.54*bell(abs(ridge)-w,.18)*bell(k+1,19))
    b=b+front*(1.86*bell(k+24,19)*bell(ridge,.23)+1.36*bell(k+61,45)*bell(u-.08,.22))
    b=b+front*1.9*bell(u+.56,.29)*bell(k-36,23)
    b=b+back*(-3.7*bell(k-4*u,17)*bell(u,.51)+1.9*bell(abs(u)-.57,.23)*bell(k,29))
    b=b+back*bell(y-520-11*u,42)*(1.5+1.17*bell(u+.41,.36))
    return xyz(s*(cx+(r+d)*u),y,cz+(b+d)*v)

def make_leg(g,s):
    from tailoring import rail,pearl,ink
    from jeweler import setting
    a=np.arange(88)[None,:]*tau/88
    y=np.linspace(368,1026,251)[:,None]
    u,v=sin(a),cos(a)
    front,back=clip(v,0,1),clip(-v,0,1)
    k=y-SPEC['joints']['knee']
    side=abs(u)
    # Pigment stays with the surface under a change of lighting or camera.
    shadow=.085+.19*side**3+.083*clip(-u,0,1)
    shadow=shadow+.185*bell(k-3,35)+.16*bell(k+14,21)*bell(side-.66,.28)*front
    shadow=shadow+.152*bell(k+16-13*(u+.11)**2,11)*bell(u+.1,.45)*front+.34*bell(k+14,23)*bell(abs(u)+.004*k-.76,.14)*front
    shadow=shadow+.22*back*bell(k-4*u,11)+.09*bell(k+41,29)*bell(u-.48,.17)*front
    shadow=shadow+.45*smooth((y-739)/155)+.36*bell(y-474-11.5*v+17.6*abs(u),10)
    shadow=shadow+.24*bell(y-834,6)+.22*bell(y-868,6)
    shadow=shadow+.13*bell(k-5,14)*bell(side-.86,.12)+.11*bell(k+16,22)*bell(u+.64,.16)
    c=mix('ffecde','bb5a63',clip(shadow,0,.94))
    c=mix(c,'fff6ee',front*(.59*bell(k-8,14)*bell(u+.12,.40)+.20*bell(u-.12,.21)*bell(k+60,32)))
    g.add(leg_point(s,a,y),c,'Head','skin',flip=s<0,cap=True)
    def band(a,y,d=0):
        return leg_point(s,a,y+3.5*sin(a-.2),d)
    u,t=grid(113,6)
    for h in (834,868):
        p=band(tau*u,h+6*t-3,1.17)
        g.add(p,ink,'Head','satin',flip=s<0,wrap=False)
        for row in [0,-1]:rail(g,p[row],.76,'ac838d',(0,1,0))
        setting(g,band(0,h,3.25),'Head',.54,0,0,1,False,False)
    rail(g,band(0,np.linspace(826,962,60),2),1.5,pearl)
