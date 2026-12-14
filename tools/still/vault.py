"""Shape the upper hairstyle around a three-dimensional crown and curved part."""
from form import *

def smooth(x):
    v=clip(x,0,1)
    return v*v*(3-2*v)

def dress_hair(p,name):
    x,y,z=p.T.copy()
    # Move far corners towards a common ovoid. The braid sits on the surface.
    clearance=6 if name.startswith('08_') else 0
    w=81.0+clearance-3.8*clip(z/80,-1,1)
    d=104.+clearance
    h=103.
    yc=1606.
    r=sqrt((x/w)**2+((z+3)/d)**2+(np.maximum(0,y-yc)/h)**2)
    soft=.023
    residual=.5*((r-1)+sqrt((r-1)**2+soft**2))
    fall=smooth((y-1521)/86)
    a=fall*residual/np.maximum(.001,r)*.91
    # The same guide carries the outer sweep and its underlocks. Releasing
    # the temple from the vault in a short band made a shelf above the braid.
    if name in ('06_Parting','07_Curtains'):
        a*=1-.70*smooth((z-26)/56)*smooth((1725-y)/85)
    p[:,0]-=a*x
    p[:,0]*=1+.057*bell(y-1592,32)
    p[:,2]-=a*(z+3)
    p[:,1]-=a*np.maximum(0,y-yc)
    if name in ('06_Parting','07_Curtains','08_Braid1','08_Braid-1'):
        lay_fringe(p)
    if name.startswith('06_Crown'):
        mask=smooth((y-1606)/31)*(1-smooth((z-33)/34))
        p[:,0]*=1-.095*mask
        p[:,1]-=6.2*smooth((y-1668)/26)
        p[:,2]*=1-.063*mask
        # Seat the cap below the plait and behind the first row of waves.
        lower=smooth((1608-y)/22)*smooth((-z+4)/35)
        p[:,2]+=12*lower
        p[:,0]*=1-.13*lower
    if name.startswith('10_') or name.startswith('11_'):
        p[:,2]+=6*smooth((-z-70)/29)*smooth((y-1570)/54)
    if name.startswith('11_Waves'):
        # The ends resting on the collar follow the raised shoulder line.
        p[:,2]-=38*bell(y-1417,53)*smooth((z-51)/53)
    if name.startswith('06_Nape'):
        p[:,1]-=4*smooth((y-1666)/37)
        p[:,0]*=1-.07*smooth((y-1607)/39)
        tuck=smooth((1613-y)/18)
        p[:,0]*=1-.16*tuck
        p[:,2]+=20*tuck

def lay_fringe(p):
    # Shift the weight of the wave down from the temple to the eye line,
    # then turn the tapered ends back towards the face.
    x,y,z=p.T.copy()
    fall=smooth((z-33)/49)*smooth((y-1563)/24)
    shoulder=bell(y-1655,39)
    tip=bell(y-1603,24)
    temple=smooth((abs(x)-26)/38)*bell(y-1614,39)*smooth((z-23)/35)
    p[:,2]+=fall*(8.7*tip-shoulder*(5.6+3.8*bell(abs(x)-48,21)))-6.3*temple
    p[:,1]+=10*temple-fall*(4.5*bell(y-1610,33)+1.5*bell(y-1664,36))
    p[:,2]-=fall*10.1*smooth((1617-y)/34)*bell(x,24)
    # Separate the planes through the final turn: the wisps fan out
    # before the long internal edge returns to the root of the nose.
    p[:,2]+=fall*bell(y-1608,21)*(z-102)*.30

def parting(g):
    # Lay panels from a slightly off-centre S-shaped part to the braid.
    # Each pair has separate roots, shoulder and tip. They are not radial spokes.
    from coils import paint,wisp,lock
    with g.group('06_Whorl'):
        for side in (-1,1):
            stops=[57,45,26,12,-2,-23,-42,-59] if side<0 else [59,41,31,7,-9,-24,-47,-56]
            for j,z0 in enumerate(stops):
                k=(56-z0)/112
                u,t=grid(23,51)
                across=2*u-1
                length=1.405+.219*k+.12*cos(5*k+side)+.09*sin(13*k-1.3*side)
                a=(.013+length*t)*(.96+.04*cos(k*pi))
                f=(.54+.70*sin(t*pi)**.53+.096*t)*(1-.98*t**7)
                b=(z0+18.9*across*f)/106-.35*t-.18*t*t*(1-k)+(.11*sin(side*2+k*9)+.036*sin(k*26))*sin(t*pi)
                z=102*sin(b)-3.5
                x0=4.1*sin(z*.057-.44)+.93+1.6*cos(z*.083)-.038*z
                x=(x0+side*.5)*(1-t)+side*(81.4-.04*z)*sin(a)*cos(b)
                arch=(1-across**2)*(.77+.22*sin(7*t+k*9))
                r=1.29*arch+.37*sin(6*across+t*3)+1.65*sin(4.9*j+side)*sin(pi*t)
                y=1606+cos(a)*cos(b)*104.2+1.6*sin(pi*t)+r-4*smooth((t-.78)/.22)-10*smooth((z0-32)/23)
                x+=side*sin(a)*(r-8*smooth((t-.80)/.20)-3.7*smooth((z0-32)/23))
                p=xyz(x,y,z)
                gather=smooth((1614-y)/21)*smooth((22-z)/39)
                p[:,:,0]*=1-.106*gather
                p[:,:,2]+=9.6*gather
                uv=xyz(.5+.49*across,t)
                c=paint(g,p,across,t,1.02+.06*sin(j+side),j*.6)
                c=mix(c,'503559',.23*bell(t,.064)+.19*abs(across)**8)
                # The outer surface is thin and open at the tapered edge.
                g.add(p,c,'Head','locks',wrap=False,flip=side<0,uv=uv)
                if j%2==0:
                    path=p[5:-4,7].copy();path[:,1]+=.2
                    g.ribbon(path,.018+.29*sin(np.linspace(0,pi,len(path))),'eed0ef','hair',n=5)
        # Flyaways lift from the front of the part and fall back into the swept fringe.
        for side in (-1,1):
            lock(g,[(1,1692,39,.34,.1,6),(8,1697,55,5.5,2.,10),
                  (18,1686,73,7,1.7,9),(27,1664,90,8.9,1.7,10),
                  (34,1642,97,7.2,1.35,14),(42,1626,94,3.9,.9,18),(57,1612,75,.04,.024,24)],
                  side,1.02,18,52,1,3.3)
            wisp(g,[(1,1690,35,.08),(12,1695-side*2,52,.27),(28,1688-side*2,65,.34),
                (47,1677,74,.27),(58,1660,71,.01)],side,'8b658e' if side<0 else 'e0badd')
        wisp(g,[(-2,1693,36,.02),(-14,1697,55,.29),(-37,1689,72,.32),
              (-49,1676,75,.23),(-58,1656,68,.015)],1,'bc8caf')
        # The narrow bed of the part is visible between the paired panels.
        u,t=grid(12,45)
        z=53-109*t
        x=4.1*sin(z*.057-.44)+.93+1.6*cos(z*.083)-.038*z+7*(u-.5)
        y=1606+104.7*sqrt(1-((z+3.5)/102)**2)
        g.add(xyz(x,y-2,z),mix('55365e','9f779d',.4+.32*cos(6*pi*u)),'Head','hair',wrap=False)
