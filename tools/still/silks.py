"""Radial cut patterns of the train. Coordinates shared by the cloth and its embroidery."""
from tailoring import *
from jeweler import setting
from anatomy import smooth
cut=Pchip([0,120,330,478,640,805,950,1050,1160],
          [[1.17,-1.12],[.88,-.89],[.18,-.62],[.033,-.54],[-.065,-.535],[-.139,-.648],
           [cloth['slit']/151,cloth['slit']/151-.01],[-.45,-.399],[-.36,-.3]])
fit=Pchip([0,116,397,705,931,1020,1085,1164],
          [[cloth['flare'],88,-175],[cloth['flare'],105,-150],[292,147,-88],[204,146,-28],
           [142,121,-6],[124,105,-5],[103,85,2],[81,73,11]])
def flutes(a,y):
    t=clip((1150-y)/1000,0,1)
    # Grain fans out from the waist. The crest is broad and the hollow
    # narrow, especially where the bias edge releases over the thigh.
    phase=14*a+1.37*t+.94*sin(3*a-5.1*t)+.48*sin(7*a+3*t)+.32*cos(4*a-11*t)
    fall=sin(phase)+.24*cos(2*phase-.35)+.26*sin(19*a-4*t)+.13*cos(25*a+8*t)
    pinch=bell(y-1001-49*sin(a),119)*sin(23*a+.022*y+1.44*sin(5*a))
    return t,phase,fall,pinch

def body(a,y,d=0):
    r,z,c=np.moveaxis(fit(y),-1,0)
    t,phase,fall,pinch=flutes(a,y)
    folds=(1.22+18.1*t**.97)*fall+2.3*pinch
    return xyz((r+folds+d)*sin(a),y,c+(z+folds+d)*cos(a))
def skirt(g):
    with g.group('22_Petticoat'):
        u,t=grid(225,102)
        # The lining peaks at centre back and sinks into points behind the calves.
        # Keep the scalloped points on vertical grain lines. Moving the radial
        # seam with the scallop made the previous hem double back on itself.
        h=Pchip([0,.13,.24,.394,.475,.507,.58,.696,.91,1],
                [346,326,283,190,136,59,161,206,258,338])(abs(u-.5)*2)
        h+=cloth['hem']-98
        y0=1140-t*(1140-180)
        y=y0+(h-180)*t**5
        l,r=np.moveaxis(cut(y0+(y-y0)*smooth((y0-530)/190)),-1,0)
        a=l+(tau+r-l)*u
        p=body(a,y)
        p[:,:,0]*=1-.214*t**10
        p[:,:,2]-=37*t**6+36*sin(13*pi*u-.74)*t**6
        _,phase,fall,_=flutes(a,y)
        grad=clip(.105+.105*fall+t**3*.35+.076*sin(6*a-2*t),0,1)
        c=mix('341947','c595e0',grad)
        c=mix(c,'edc7e5',.31*clip((t-.84)/.16,0,1)+.18*bell(t-.962,.009))
        c=mix(c,'391e5d',.46*bell(1+sin(phase),.25))
        g.add(p,c,'Head','chiffon',wrap=False,flip=True)
        for path in [p[:,0],p[:,-1],p[-1]]:rail(g,path,1.05,'c191b2',(0,1,.1),'chiffon')
        rail(g,p[-3],.72,'deb6c9',(0,1,0),'chiffon')
        # Split, sheer inner flounces descend behind the main embroidered panels.
        for side in [-1,1]:
            u,t=grid(46,83)
            a=side*(.52+1.57*u+.33*t**2+.084*sin(8*t+u*6))
            bottom=142+118*abs(u-.43)**.58*2.5+45*sin(3*pi*u-.3)
            y=904-t*(904-bottom)
            q=body(a,y,-31+7*sin(13*u+3*t))
            # Keep the visible flounce outside the thigh until below the knee.
            q[:,:,2]+=19*bell(u,.16)*smooth((y-501)/146)
            q[:,:,0]*=1-.34*t**7
            q[:,:,2]-=9*t**5+7*bell(y-563,122)*bell(u,.15)
            g.add(q,mix('40205d','d9bce9',.11+.51*t**2+.096*sin(14*u+4*t)),'Head','chiffon',wrap=False,flip=side>0)
            for path in [q[:,0],q[-1],q[:,-1]]:rail(g,path,.93,'cca2ca')
    # The inner facing stops at a diagonal. The organza remains free
    # below the facing, so the train has a dark core and a sheer edge.
    with g.group('22_Facing'):
        u,t=grid(231,100)
        h=365-124*bell(abs(u-.5)-.22,.096)+115*bell(u,.089)+111*bell(u-1,.081)+14*sin(18*u+.83)
        y=1076+(h-1076)*t
        l,r=np.moveaxis(cut(y),-1,0)
        a=l+.016+(tau+r-.029-l)*u
        p=body(a,y,-6-1.5*cos(11*a+3*t))
        p[:,:,0]*=1-.121*t**6
        p[:,:,2]-=5*t**4-5*sin(17*u+9*t)*t**5
        p[:,:,2]+=13*bell(u,.087)*bell(y-537,100)
        _,phase,fold,_=flutes(a,y)
        c=mix('261937','724b96',clip(.26+.21*fold+.31*t**2+.112*cos(7*a-6*t),0.,1.))
        c=mix(c,'d3a1cd',.35*bell(t-.974,.009)+.15*t**7)
        g.add(p,c,'Head','satin',wrap=False,flip=True)
        for path in [p[:,0],p[:,-1],p[-1]]:rail(g,path,.92,'daa5c8',(0,1,.1))
    with g.group('23_Mantle'):
        edge=Pchip([0,241,380,505,614,738,859,962,1110,1160],[[1.65,-1.67],[1.55,-1.49],
                    [1.17,-1.29],[.72,-.98],[.314,-.85],[.025,-.72],[-.199,-.62],[-.507,-.493],
                    [-.485,-.416],[-.401,-.35]])
        drop=Pchip([0,.23,.52,.79,1],[618,569,492,409,356])
        def layout(u,t):
            h=drop(abs(2*u-1))+6.9*sin(29*u)+3*cos(66*u)
            y=1148-(1148-h)*t
            l,r=np.moveaxis(edge(y),-1,0)
            a=l+(tau+r-l)*u
            # Lift the outside edge of the skirt without crossing the lining.
            stand=10+6.2*t**2+6.7*t**3*cos(26*u+2*t)+1.2*sin(42*u+7*t)
            return a,y,stand
        def at(u,t,depth=0):
            a,y,stand=layout(u,t)
            return body(a,y,stand+depth)
        u,t=grid(365,155)
        p=at(u,t)
        a,y,_=layout(u,t)
        _,phase,fall,pinch=flutes(a,y)
        wave=clip(.39+.234*fall+.11*t+.061*cos(46*u+3*t)+.084*pinch,0,1)
        c=mix('21173c','684f90',wave)
        c=mix(c,'18102c',.57*bell(1+sin(phase),.21)+.48*bell(y-1082-22*sin(a),29))
        c=mix(c,'a57bc0',.15*bell(sin(phase)-.55,.25)*bell(cos(phase)-.75,.4)+.21*t**6)
        c=mix(c,'271336',.32*bell(t-.978,.022)+.28*bell(abs(2*u-1)-.973,.019))
        g.add(p,c,'Head','brocade',wrap=False,flip=True,uv=xyz(.5-.49*cos(u*4*pi),t))
        for path in [p[-1],p[:,0],p[:,-1]]:rail(g,path,1.66,'ddbdd1',(0,1,.07))
        rail(g,at(u[0],.981,1.19),.79,line,(0,1,0))
        for s in (1,-1):
            for o in [.007,.012]:
                v=np.linspace(.025,1,161)
                rail(g,at(o if s>0 else 1-o,v,1.2),.76,line)
    with g.group('24_Arabesque'):
        from embroidery import scrolling
        for back in (0,1):
            for sign in (-1,1):scrolling(g,at,sign,back)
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
def ribbons(g):
    from sash import belt,brooch,silk,bottle
    with g.group('26_Belt'):
        belt(g)
    with g.group('27_Butterflies'):
        for back in (False,True):brooch(g,back)
    with g.group('28_Ribbons'):
        from embroidery import sprig
        from sash import silk
        # The waist ends are gathered under the clasp, then separate into
        # different paths. Pattern positions are evaluated on the twisted cloth.
        falls=[(.658,2.39,554,27),(.658,2.13,805,40),(pi,3.55,666,40),
               (pi,3.02,817,34),(pi,3.48,323,21)]
        for j,(a0,a1,l,w) in enumerate(falls):
            ruby=j not in (1,2)
            def ribbon(u,t,d=0):
                v=2*u-1
                y=1151-(l+44*v+11*sin(pi*u))*t
                sway=[.158,.198,.096,-.12,.06][j]
                a=a0+(a1-a0)*t**.78+sway*sin(9*t+[.6,-.5,.1,-.1,0][j])*t**.82
                if j>=2:a+=([.38,-.083,.16][j-2])*sin(.99*pi*t)
                else:a+=(.43 if j==0 else .275)*sin(t*pi)
                spin=[.71,-.91,.63,-.81,.4][j]*sin(7.1*t+.78*j)
                width=w*(.23+.74*smooth(t/.226)+.055*t-.28*t**7)
                a+=v*width*cos(spin)/fit(y)[...,0]
                if j==3:a+=.31*bell(t-.136,.092)*smooth(t/.104)
                gather=3.2*cos(9*u+2*t)*bell(t,.16)+1.5*sin(6*u+6*t)
                root=silk(a,y,5+d+1.1*cos(6*u))
                height=([44,31,32,34,41][j]+14*t+[93,71,34,21,16][j]*t**3)
                stand=height+v*width*sin(spin)*smooth(t/.22)+gather+2.6*sin(pi*u)+d
                # Release the fabric below the fastener in order of overlap.
                pos=body(a,y,stand)
                k=smooth((t-.012)/.154)[...,None]
                return root*(1-k)+pos*k
            u,t=grid(39,131)
            p=ribbon(u,t)
            low,hi=('472253','ae72b2') if not ruby else ('73214a','dc779e')
            wave=sin(7*u+8*t+.56*j)
            c=mix(low,hi,clip(.26+.27*t+.19*wave+.11*sin(15*u-8*t)+.09*cos(16*t+.4*j),0,1))
            c=mix(c,'512145',.34*bell(t-.035,.082)+.21*bell(u-.08,.05))
            c=mix(c,'f5b6d4',.24*bell(u-.89,.049)+.11*bell(t-.61,.08)*wave**2)
            g.add(p,c,'Head','brocade',wrap=False,flip=True,uv=xyz(u,t))
            for path in [p[:,0],p[:,-1],p[-1]]:rail(g,path,.88,'cc8aaa')
            for k in ([.61] if l<400 else [.44,.68,.878]):
                sprig(g,lambda x,y:ribbon(.51+x*.51,k+y*54/l,1.3),.74,
                      'ef9fb7' if ruby else 'd39cd8','d694bc' if ruby else 'aa79c4')
    hangings=[]
    with g.group('29_Chain'):
        for back in (False,True):
            s=-1 if back else 1
            start=pi if back else .658
            v=np.linspace(0,1,137)
            a=start-(1.75 if back else 1.99)*v
            y=1140-44*v-82*sin(v*pi)
            p=silk(a,y,13+5*sin(v*pi)-11*v**9)
            g.orb(p[-3],3.84,'c7a692','Head','metal',10,6)
            rail(g,p,1.12,'cba898',(0,1,0))
            for i,q in enumerate(p[::3]):
                g.orb(q,3.24 if i%4==0 else 1.89,'f6d6b0' if i%9 else '76c7bc','Head','metal',8,5)
            if not back:
                for k in [58,88]:
                    setting(g,p[k]+[0,-14,0],'Head',.61,0,18,-1,False,False)
            root=silk(start,1144,19)
            for i in (0,1):
                # The rear pair sits further round the hip, beneath the bow.
                x=(59 if back else 69)+40*i
                y=1045-32*i+(11 if back else 0)
                z=s*((130-7*i) if back else (123-22*i))
                centre=A([x,y,z])
                k=.675+.037*i
                top=centre+[0,57*k,0]
                hang=curve([root,root+[.29*(x-root[0]),-14,10*s],
                            top+[-.17*(x-root[0]),20,s*3],top],51)
                rail(g,hang,1.05,'b79283')
                for ix,q in enumerate(hang[::4]):
                    g.orb(q,1.73 if ix%3 else 2.22,'f6cfab','Head','metal',8,5)
                hangings.append((f'29_Phial{s}_{i}',centre,k,i==0))
    for name,centre,k,red in hangings:
        with g.group(name):bottle(g,centre,k,red)

def train(g):
    skirt(g)
    ribbons(g)
