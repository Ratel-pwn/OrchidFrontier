"""Satin stitch reliefs. Patterns are sampled in the same domain as each panel."""
from form import *

def stitch(g,q,width,c='dbbcd5',mat='satin',sharp=.69):
    # The width of the stitch follows the cloth, even on the reverse and side.
    t=np.linspace(0,1,len(q))
    tangent=unit(np.gradient(q,axis=0))
    outward=unit(q*[1,0,1])
    h=unit(np.cross(tangent,outward))
    n=unit(np.cross(tangent,h))
    a=np.arange(6)*tau/6
    r=.048+width*sin(t*pi)**sharp
    shape=q[:,None,:]+h[:,None,:]*np.outer(r,cos(a))[...,None]+n[:,None,:]*np.outer(.15+.21*r,sin(a))[...,None]
    c=mix('754577',c,clip(.58+.24*sin(t[:,None]*pi)+.14*cos(a+.8)+.18*sin(5*t[:,None]+a),.24,1.))
    g.add(shape,c,'Head',mat,cap=True)

def sprig(g,at,scale=1.,shade='e4bddb',vein='a679b3'):
    """Pointed lily, central eye, lateral petals and two curled tendrils."""
    def draw(rows,r,c=shade):
        p=curve(rows,29)
        stitch(g,at(*p.T),r*scale,c)
    for s in (-1,1):
        draw([(0,.66),(.18*s,.23),(.09*s,.03),(0,-.21)],1.46)
        draw([(0,.36),(.27*s,.18),(.55*s,.09),(.78*s,-.07)],1.25)
        draw([(.78*s,-.07),(.7*s,.22),(.37*s,.22),(0,.36)],1.52)
        draw([(.02*s,.46),(.58*s,.42),(.63*s,.65),(.43*s,.69),(.42*s,.57),(.52*s,.57)],1.42)
        draw([(.06*s,.41),(.27*s,.55),(.29*s,.76),(.05*s,1)],.87,vein)
        draw([(.27*s,.2),(.52*s,.16),(.67*s,.05)],1.63,vein)
        draw([(.05*s,-.1),(.38*s,-.34),(.5*s,-.66),(.25*s,-.93)],.92)
    draw([(0,.48),(0,.13),(0,-.73)],1.34)
    draw([(0,.51),(0,.62),(0,.76)],2.88)

def scrolling(g,at,sign,back):
    def pos(x,y,d=2.25):
        if back:k=.5+sign*(.109+x)
        else:k=x if sign>0 else 1-x
        return at(k,y,d)
    start=.67 if back else (.293 if sign>0 else .686)
    # Arc length in the pattern is concentrated around the turn of the train.
    def centre(t):return .038+.006*sin((t-start)*27)+.064*((t-start)/(.99-start))**4
    t=np.linspace(start,.989,160)
    stitch(g,pos(centre(t),t),2.1,'f0d8df')
    stitch(g,pos(centre(t)-.004,t),.68,'ebd4c7','metal')
    for i,h in enumerate(np.arange(start+.058,.963,.128)):
        direction=1 if i%3!=2 else -1
        width=(.034 if direction>0 else .016)*(.94+.14*cos(i*4))
        j=np.linspace(0,1,68)
        a=pi*2.78*j
        x=centre(h)+direction*width*(1-cos(a)*(1-j)**.87)
        y=h+.049*sin(a)*(1-j)**.85+.016*j
        stitch(g,pos(x,y),5.04,'f1cfdb')
        stitch(g,pos(x+.0037*cos(a)*(1-j),y-.006*sin(a)*(1-j),2.6),1.15,'f3dfce','metal')
        g.orb(pos(x[-1],y[-1],2.47),2.54,'e3b5c4','Head','metal',7,5)
        for k in range(3):
            z=np.linspace(0,1,31)
            sense=-1 if direction>0 and k==0 else 1
            x=centre(h)+sense*((.021+.013*k)*z-.014*sin(z*pi)+.003)
            y=h+.013+.078*z-.013*k
            stitch(g,pos(x,y),2.4+1.13*k,'e8cfdf')
            stitch(g,pos(x+.0031*sin(z*pi),y,2.76),.83,'fff0df','metal')
        # A paired leaf sits at the outside of each spiral.
        a0=centre(h)+width*direction
        for s in (-1,1):
            t=np.linspace(0,1,24)
            x=a0+s*.0056*sin(t*pi)+.0096*t*direction
            y=h-.028-.047*t
            stitch(g,pos(x,y),2.,'f3d6de')
        for k in range(3):
            g.orb(pos(a0+.015*direction+.005*k,h-.041-.007*k),1.97-k*.43,'f3d3c5','Head','metal',8,5)
    if not back and sign>0:
        sprig(g,lambda u,v:pos(.041+.026*u,start+.044*v,2.27),.92)
