"""Radial cut patterns of the train. Coordinates shared by the cloth and its embroidery."""
from tailoring import *
from jeweler import flask,setting
cut=Pchip([0,120,330,478,640,805,950,1050,1160],
          [[1.17,-1.12],[.88,-.89],[.29,-.507],[.003,-.437],[-.073,-.49],[-.245,-.535],
           [cloth['slit']/151,cloth['slit']/151-.01],[-.45,-.399],[-.36,-.3]])
fit=Pchip([0,116,397,705,931,1020,1085,1164],
          [[cloth['flare'],70,-164],[cloth['flare'],88,-139],[282,158,-72],[201,147,-22],
           [143,124,-12],[122,103,-10],[102,85,-7],[85,74,-5]])
def body(a,y,d=0):
    r,z,c=np.moveaxis(fit(y),-1,0)
    t=clip((1150-y)/1000,0,1)
    angle=a*14+1.6*t+.7*sin(3*a-t*4)
    folds=(2.4+16*t**1.3)*(.97*sin(angle)+.12*sin(2*angle-.8)+.14*sin(19*a-.005*y))
    return xyz((r+folds+d)*sin(a),y,c+(z+folds+d)*cos(a))
def skirt(g):
    with g.group('22_Petticoat'):
        u,t=grid(225,102)
        # The lining peaks at centre back and sinks into points behind the calves.
        # Keep the scalloped points on vertical grain lines. Moving the radial
        # seam with the scallop made the previous hem double back on itself.
        h=Pchip([0,.14,.24,.39,.5,.69,.91,1],[351,310,246,166,64,182,276,348])(abs(u-.5)*2)
        h+=cloth['hem']-98
        y0=1140-t*(1140-180)
        y=y0+(h-180)*t**5
        l,r=np.moveaxis(cut(y0),-1,0)
        a=l+(tau+r-l)*u
        p=body(a,y)
        p[:,:,0]*=1-.174*t**10
        p[:,:,2]-=26*t**6+16*sin(13*pi*u-.74)*t**6
        grad=clip(.075+.106*cos(14*a+t)+t**4*.52+.075*sin(6*a-2*t),0,1)
        c=mix('533573','d0b7ea',grad)
        c=mix(c,'f4ced9',.23*clip((t-.89)/.11,0,1))
        g.add(p,c,'Head','chiffon',wrap=False,flip=True)
        for path in [p[:,0],p[:,-1],p[-1]]:rail(g,path,1.18,'d9aed4',(0,1,.1))
        rail(g,p[-3],.76,'d4adc8',(0,1,0))
        # Split, sheer inner flounces descend behind the main embroidered panels.
        for side in [-1,1]:
            u,t=grid(46,83)
            a=side*(.52+1.57*u+.33*t**2+.084*sin(8*t+u*6))
            bottom=142+118*abs(u-.43)**.58*2.5+45*sin(3*pi*u-.3)
            y=904-t*(904-bottom)
            q=body(a,y,-29+13*sin(13*u+3*t))
            q[:,:,0]*=1-.30*t**7
            q[:,:,2]-=21*t**5
            g.add(q,mix('40205d','d9bce9',.11+.51*t**2+.096*sin(14*u+4*t)),'Head','chiffon',wrap=False,flip=side>0)
            for path in [q[:,0],q[-1],q[:,-1]]:rail(g,path,.93,'cca2ca')
    with g.group('23_Mantle'):
        edge=Pchip([0,245,391,516,641,787,954,1120,1170],[[1.59,-1.57],[1.51,-1.47],[1.17,-1.12],
                     [.40,-.87],[.008,-.72],[-.211,-.62],[-.507,-.48],[-.496,-.39],[-.45,-.34]])
        def at(u,t,depth=0):
            h=Pchip([0,.26,.52,.79,1],[599,556,469,368,337])(abs(2*u-1))
            y=1148-(1148-h)*t
            l,r=np.moveaxis(edge(1148-(1148-344)*t),-1,0)
            a=l+(tau+r-l)*u
            return body(a,y,10+depth)
        u,t=grid(233,107)
        p=at(u,t)
        wave=clip(.3+.22*cos(14*np.arctan2(p[:,:,0],p[:,:,2])+.5*t)+.19*t+.14*cos(46*u+3*t),0,1)
        c=mix('251d49','59427f',wave)
        c=mix(c,'9766a4',.23*t**6)
        g.add(p,c,'Head','brocade',wrap=False,flip=True,uv=xyz(.5-.49*cos(u*4*pi),t))
        for path in [p[-1],p[:,0],p[:,-1]]:rail(g,path,2.12,pearl,(0,1,.07))
        rail(g,at(u[0],.985,2),.78,line,(0,1,0))
        for s in (1,-1):
            for o in [.008,.018]:
                v=np.linspace(.02,1,141)
                rail(g,at(o if s>0 else 1-o,v,1.5),.88,line)
    with g.group('24_Arabesque'):
        # Each scroll is traced in pattern space and projected onto the fluted skirt.
        for back in (0,1):
            for sign in (-1,1):
                def stem(u,v,d=4):
                    if back:k=.5+sign*(.134+u)
                    else:k=u if sign>0 else 1-u
                    return at(k,v,d)
                ini=.61 if back else (.286 if sign>0 else .686)
                v=np.linspace(ini,.985,152)
                def track(v):return .046+.009*sin((v-ini)*25)+.073*((v-ini)/(.99-ini))**4
                rail(g,stem(track(v),v),2.27)
                for i,h in enumerate(np.arange(ini+.041,.97,.112)):
                    sense=(-1)**i
                    j=np.linspace(0,1,63)
                    a=j*2.65*pi
                    b=track(h)
                    w=.018+.004*sin(5*i)
                    u=b+sense*w*(1-cos(a)*(1-j)**.9)
                    t=h+.039*sin(a)*(1-j)**.86
                    g.ribbon(stem(u,t,5),.25+3.97*sin(j*pi)**.75,'f2d3e0','metal',n=6)
                    p=stem(u[-1],t[-1],6)
                    g.orb(p,3.45,'e9b9d0','Head','metal',8,5)
                    for k in range(3):
                        z=np.linspace(0,1,17)
                        x=track(h)+sense*(-.013-.009*k)*z+.009*sense*sin(z*pi)
                        y=h+.018+.054*z-.021*k
                        g.ribbon(stem(x,y,6),.045+(4.8+k*.59)*sin(z*pi)**.81,pearl,'metal',n=6)
                for i in range(6):
                    h=ini+i*.02
                    j=np.linspace(0,1,23)
                    g.ribbon(stem(track(h)+.011*j,h-.039*j,5),.03+2.7*sin(pi*j),line,'metal',n=6)
    with g.group('25_Overfold'):
        # A lighter silk cascades along the hip, standing off the darker layer at the fold.
        for side in (-1,1):
            u,t=grid(49,92)
            y=1138-(516+103*u+71*sin(pi*u))*t
            a=side*(1.48+.51*u-.85*sin(t*pi*.92)+.48*t+.067*sin(11*t))
            d=18+8*t+17*sin(9*u+8*t)*t**2+24*t**3
            p=body(a,y,d)
            c=mix('522e69','ac77bb',.31+.16*sin(9*u+8*t)+t**3*.58)
            g.add(p,c,'Head','brocade',wrap=False,flip=side>0,uv=xyz(u,t))
            for path in [p[:,0],p[-1],p[:,-1]]:rail(g,path,1.28,'d8afce')
def medallion(g,p,k=1,back=False):
    s=-1 if back else 1
    def off(x,y,z):return p+k*xyz(x,y,s*z)
    for side in (-1,1):
        for high in (-1,1):
            u,t=grid(43,13)
            length=61 if high>0 else 43
            def wing(u,t):
                x=side*(9+length*u)
                w=sin(u*pi)**.65*(16+5*u)
                y=high*(2+(25 if high>0 else 33)*u+12*u*u + w*(2*t-1))
                z=5.5+6*sin(t*pi)-10*u*u
                return off(x,y,z)
            p0=wing(u,t)
            g.add(p0,mix('43214e','a26ca1',.35+.28*cos(t*pi*3.5)+.23*u),'Head','satin',wrap=False,flip=side*high*s<0)
            rail(g,np.vstack([p0[0],p0[-1,::-1]]),2.17,pearl)
            j=np.linspace(.04,.79,37)
            rail(g,wing(j,.46+.28*sin(pi*j/.79))+[0,0,1.8*s],1.26,'f4c8b0')
    stone(g,p+[0,0,12*s],k*11.3,k*17.4,pi if back else 0)
    for j in (-1,1):
        a=np.linspace(0,tau,23)
        rail(g,off(j*5.7+4.5*sin(a),22+6*cos(a),8),1.47,pearl)
def ribbons(g):
    with g.group('26_Belt'):
        u,t=grid(151,23);a=u*tau
        y=cloth['belt']-55+101*t+2*sin(4*a)+5*sin(a-.4)
        p=body(a,y,19+2*sin(t*12+sin(4*a))-6*t**2)
        g.add(p,mix('351b51','81467e',.41+.32*sin(t*12+sin(a*4))+.13*cos(a*7)),'Head','satin',wrap=False)
        for k in [0,-1]:rail(g,p[k],1.66,line,(0,1,0))
        for base,turn in [(-24,1),(11,-1)]:
            w=cloth['belt']+base+2*sin(5*a)+turn*(14*sin(a*2-.29)+2*cos(3*a+.49))+18*t
            q=body(a,w,22.4+1.1*sin(t*pi)-6*((w-1091)/97)**2+(1-turn)*.9)
            g.add(q,mix('853055','c86584',t),'Head','satin',wrap=False)
            rail(g,q[-1],.78,'efabc1',(0,1,0))
        u,t=grid(127,21)
        for s in (-1,1):
            a=pi*(1-s)*.5+u*pi-.97
            y=1141-(34+32*sin(1.13-a)+17*cos(a+.84))*t
            p=body(a,y,18.8)
            g.add(p,mix('38214e','754785',.32+.29*cos(a*8+.8*t)),'Head','satin',wrap=False,flip=True)
            rail(g,p[-1],2.1,pearl,(0,1,0))
    with g.group('27_Butterflies'):
        medallion(g,A([69,1156,96]),.81)
        medallion(g,A([0,1150,-130]),1,True)
    with g.group('28_Ribbons'):
        for j,(a0,a1,l,w) in enumerate([(.69,1.97,490,27),(.69,1.50,749,46),(3.14,3.89,614,43),(3.14,2.91,810,32),(3.14,3.27,329,26)]):
            u,t=grid(27,101)
            y=1147-(l+43*(u-.5)-34*sin(u*pi))*t
            a=a0+(a1-a0)*t**.87+.16*t*sin(10*t+.81*j)+(2*u-1)*w*(.67+.35*t)/fit(y)[:,:,0]
            d=[25,25,29,34,30][j]+26*t+4*sin(3*u+9*t)+[46,16,46,42,21][j]*t**3+([21,29,9,9,9][j])*(2*u-1)*sin(6*t+j)*t
            p=body(a,y,d)
            low,hi=('632776','b073b2') if j in [1,2] else ('903360','df739b')
            c=mix(low,hi,.21+.38*t+.21*sin(7*u+9*t))
            g.add(p,c,'Head','brocade',wrap=False,flip=True,uv=xyz(u,t))
            for path in [p[:,0],p[:,-1],p[-1]]:rail(g,path,1.2,'eaa8c5')
            # Woven stepping leaf pattern follows the actual twist of the ribbon surface.
            for k in range(40,93,8):
                side=(-1)**(k//8)
                mid=int(14+4*sin(k*.17))
                tip=int(14+10*side)
                def needle(i,j):
                    v=p[i,j].copy()
                    return v+unit(v*[1,0,1])*1.25
                leaf(g,needle(k,mid),needle(k+3,(mid+tip)//2),needle(k+6,tip),2.4,'f6bcd5' if j not in (1,2) else 'e3b6ea')
                rail(g,np.array([needle(i,int(14+4*sin(i*.17))) for i in range(k,k+9)]),.69,'e6b9d9')
    with g.group('29_Chain'):
        for back in (False,True):
            a=np.linspace(.68 if not back else pi, -1.27 if not back else 1.31,100)
            v=np.linspace(0,1,100)
            y=1156-85*v-70*sin(v*pi)
            p=body(a,y,30-9*v**4)
            rail(g,p,1.69,pearl,(0,1,0))
            for i,q in enumerate(p[::3]):
                g.orb(q,3.86 if i%3==0 else 2.52,'f6d8b0','Head','metal',7,4)
            if not back:
                for k in [46,72]:
                    setting(g,p[k]+[0,-14,0],'Head',.61,0,18,-1,False,False)
        for back in (0,1):
            s=1-2*back
            a=A([69,1156,101] if not back else [0,1150,-141])
            for i in (0,1):
                p=A([a[0]+4+43*i+back*37,1048-34*i,s*(125-18*i+36*back)])
                k=.715+.047*i
                rail(g,curve([a,a+[9+20*i,-31,s*16],p+[0,30,0]]),1.54,pearl)
                flask(g,p,k,'Head',not i)
def train(g):
    skirt(g)
    ribbons(g)
