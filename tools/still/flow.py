"""Broad back locks share the same moving cross-section around the nape."""
from form import *
from anatomy import smooth

# Height, radius, back depth, and centre of the curl in sagittal section.
profile=Pchip([1120,1180,1220,1260,1310,1360,1400,1460,1510,1560,1605],
              [[74,-177,-162],[84,-217,-168],[116,-246,-164],[146,-286,-166],
               [177,-309,-171],[188,-302,-162],[168,-266,-142],[136,-194,-113],
               [105,-146,-71],[92,-119,-27],[84,-104,-12]])

def curtain(g,side):
    from coils import paint
    # Ring space keeps the three adjoining waves from punching through
    # each other when the centre traces an S in the rear elevation.
    for j in range(3):
        k=j*.5
        seed=1.23+side*.84+j*2.258
        bottom=1166+38*k+8*sin(seed)
        u,t=grid(31,124)
        a=u[:,:-1]*tau
        t=t[:,:-1]
        cross=cos(a)
        y=1600-(1600-bottom)*t
        xrad,deep,cz=np.moveaxis(profile(y),-1,0)
        rise=smooth((1600-y)/56)
        release=smooth((1263-y)/(1263-bottom))
        phase=.009+.332*j+.086*k
        wander=.262*bell(y-1412+side*8,72)-.179*bell(y-1284,65)+.258*bell(y-1194,32)
        angle=phase+rise*(wander+.064*sin(t*8+side*2+2.1*k))+side*.096*bell(y-1300,55)
        angle+=.117*side*bell(y-1439,75)*rise+.072*sin(seed)*release
        width=.239*(1-.997*release**1.22)*(.95+.155*bell(y-1357,79))
        width*=.94+.11*bell(t-.38,.29)+.21*release
        arc=angle+width*cross
        # Slightly overlapping bevels, with a fine fluted ridge down the silk.
        bow=(1-cross**2)*(.76+.15*cos(cross*5+3*t+seed))+.142*sin(a)
        ridge=(3.2+6*rise)*bow*(1-release)+.62*sin(seed+4*t)
        depth=cz-deep
        q=xyz((xrad+ridge)*sin(arc)*side,y,cz-(depth+ridge)*cos(arc))
        c=paint(g,q,cross,t,1.034+.067*cos(seed),seed)
        c=mix(c,'4d365a',.36*bell(y-1587,18)+.43*abs(cross)**7)
        c=mix(c,'f9d5e6',.25*bell(cross-.26-.09*cos(8*t+seed),.154)*(.61+.39*cos(14*t+seed)))
        g.add(q,c,'Head','locks',flip=side>0,cap=True,uv=xyz(.5+.49*cross,t))
        for index,tint in [(5,'ffe5ea'),(10,'6e4577')]:
            path=q[12:-7,index]
            v=np.linspace(0,1,len(path))
            g.ribbon(path,.026+.36*sin(v*pi)**.73*(.61+.39*cos(v*10+seed)),tint,'hair',n=5)
