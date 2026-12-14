"""Head study: flesh, the eye opening, inner canthus, eyelashes and lip relief."""
from form import *
from portrait import head_form
from atelier import sculpt_head
from jeweler import setting
cfg=SPEC['head']
sx,sy,sz=cfg['scale']
levels=Pchip([1420,1452.7,1477,1489,1507,1546,1570,1600,1660,1720],
             [1484,cfg['chin'],1532.5,1545,1563.2,1595,1611.3,1632,1674,1710])
def jaw(y):
    return (1+.047*bell(y-1493,31)-.087*bell(y-1528,31)+.017*bell(y-1472,17)
            -.061*bell(y-1491,21)-.182*bell(y-1461,16)-.067*bell(y-1572,70))

# Signed sagittal corrections in model mm. The bridge and the philtrum have
# different transverse widths. Keep these additive so a cage edit still moves
# the surface, and carry the attached paint, nostrils and vermilion with it.
bridge=CubicSpline(
    [1550,1557,1561,1563,1565,1567,1568.5,1570,1572,1574,1576,1578,1580,1583,1586,1589,1593,1597,1603,1611],
    [0,0,.75,1.42,1.03,.18,-.67,-1.56,-1.65,-1.40,-1.43,-1.81,-2.28,-2.72,-2.45,-1.77,-1.10,-.64,-.36,0],
    bc_type='clamped')
philtrum=CubicSpline(
    [1514,1519,1524,1530,1534,1537,1539,1541,1543,1544,1545,1547,1549.5,1551.5,1554,1557,1560,1563,1566],
    [0,-.23,-1.08,-.69,-.40,-.40,-.16,-1.31,-2.63,-2.87,-2.06,.15,1.63,2.68,3.10,2.48,1.99,.59,0],
    bc_type='clamped')

def side_plane(x,y):
    nose=bridge(clip(y,1550,1611))*bell(x,6.9)
    width=11.3-4.2*clip((y-1548)/13,0,1)
    lip=philtrum(clip(y,1514,1566))*bell(x,width)
    # Turn the corners into the cheeks instead of wrapping the mouth onto
    # a flat front plane. This gives the seam length in a true side view.
    corner=bell(abs(x)-13.4,7.3)*bell(y-1545,8)
    return nose+lip-4.12*corner

def scale_head(p,cap_shift=0.):
    p[:,0]*=sx
    p[:,1]=levels(p[:,1])
    p[:,2]=sz*p[:,2]+3
    # Continue the temple taper into the hair-covered portion of the vault.
    x,y,z=p.T.copy()
    p[:,2]+=side_plane(x,y)*clip((z-40)/23,0,1)
    # Roll the small flat closing ring under the tip of the chin.
    bottom=np.maximum(y-cfg['chin']-cap_shift,0)
    p[:,2]+=5.9*np.exp(-bottom/2.15)-.82*(z-63.8)*np.exp(-bottom/.51)
    # Ease the forehead into the parietal fullness, offset towards the occiput.
    weight=clip((y-1601)/43,0,1)
    weight=weight*weight*(3-2*weight)
    # Keep all vertices on a ring at one height. Interpolating elevation from
    # individual projected radii left a hard ridge above the temple.
    a=np.arctan2(x/68,(z+4)/85)
    v=clip((y-1616.)/79.9,0,1)
    r=sqrt(1-v*v)
    x1=67.25*r*sin(a)*(1-.076*cos(a)*r)
    z1=-4.2+84.6*r*cos(a)-1.82*r*r*sin(a)**2
    p[:,0]+=weight*(x1-x)
    p[:,2]+=weight*(z1-z)
    p[:,1]-=2.11*weight*v
    return p

def scale_eye(p,front):
    # Keep the iris centres while moving both canthi toward them.
    orig=p[:,0].copy()
    p[:,0]=np.sign(p[:,0])*(cfg['pupil']+(abs(p[:,0])-cfg['pupil'])*.938)
    p[:,2]+=front(p[:,0],p[:,1])-front(orig,p[:,1])
    return scale_head(p)

def face(g):
    g.lobes={}
    control,original=head_form(g)
    control,f=sculpt_head(g,control,original)
    # Subdivide only in the editable ring coordinates, using a double sampling
    # around the small changes in curvature at the philtrum and root of nose.
    vv=np.linspace(0,1,control.shape[0])
    uu=np.arange(control.shape[1]+1)/control.shape[1]
    hh=CubicSpline(vv,control)(np.linspace(0,1,173))
    base=CubicSpline(uu,np.concatenate((hh,hh[:,:1]),axis=1),axis=1,bc_type='periodic')(np.arange(244)/244)
    profile=Pchip(*A(cfg['profile']).T,extrapolate=False)
    def chisel(x,y):
        r=abs(x)
        d=profile(clip(y,1452,1702))*bell(x,11.3)
        d+=1.68*bell(x,17)*bell(y-1498,11)+2.4*bell(x,21)*bell(y-1476,9)
        d+=1.12*bell(x,5.25)*bell(y-1527,15)
        d+=1.10*bell(r-5.9,3.6)*bell(y-1508,2.7)
        d+=1.72*bell(r-3.3,4)*bell(y-1493,2.1)
        d-=1.0*bell(x,2)*bell(y-1497,3.1)
        d+=2.4*bell(x,12.5)*bell(y-1484.2,3.1)
        d-=3.15*bell(r-40,23)*bell(y-1543,8.5)
        d+=1.13*bell(r-47,18)*bell(y-1534,4.8)
        d+=1.03*bell(r-39,16)*bell(y-1559,5)
        d-=1.24*bell(r-60,22)*bell(y-1492,23)
        return d
    x,y,z=np.moveaxis(base,-1,0)
    z+=chisel(x,y)*clip(z/45,0,1)
    y-=.145*np.maximum(0,y-1655);z-=.093*np.maximum(0,y-1655); x*=jaw(y)
    def front(x,y):
        xx=x/jaw(y)
        return f(xx,y)+chisel(xx,y)
    r=abs(x)
    cheek=mix('ffded7','e68d97',.46*bell(r-49,25)*bell(y-1525,17))
    cheek=mix(cheek,'bc5767',.58*bell(r-52,28)*bell(y-1545,11))
    cheek=mix(cheek,'b96b81',.65*bell(r-39,25)*bell(y-1555,8.2))
    cheek=mix(cheek,'a44b5f',.47*bell(r-52,18)*bell(y-1538,4.8))
    cheek=mix(cheek,'ed8994',.12*bell(x,10)*bell(y-1508,5.5))
    cheek=mix(cheek,'fff7e6',1.00*bell(x+3,4.8)*bell(y-1521,11.4))
    cheek=mix(cheek,'bf7586',.38*bell(x,8)*bell(y-1480.3,2.2))
    cheek=mix(cheek,'f17c89',.57*bell(x,16)*bell(y-1488,6))
    cheek=mix(cheek,'d697a0',.51*clip((y-1560)/37,0,1)+.22*clip((r-54)/40,0,1))
    # Follow the closing ring when the artist adjusts Jaw line. Use the
    # original bind height (design.py, Jaw line at 1) in cage precision.
    rest_y=float(np.float32(1454-1.3*bell(1454-1455,11)))
    cap_shift=levels(base[0,0,1])-levels(rest_y)
    with g.group('01_Cranium',lambda p:scale_head(p,cap_shift)):
        g.add(base,cheek,'Head','skin',cap=True)
    def brush(control,c,s=1,layer=2,mat='ink',count=32):
        x,y,d=curve(control,count).T
        track=xyz(s*x,y,front(x,y)+layer)
        g.ribbon(track,np.maximum(.012,d),c,mat,depth=.22,n=8)
    for s in (-1,1):
        with g.group('02_Eye'+str(s),lambda p:scale_eye(p,front)):
            # The shallow lower lid breaks into a short straight ramp at the outer canthus.
            upper=Pchip([17,23,31,40,49,56,62],[1542.1,1547.9,1551.6,1553.42,1552.93,1550.43,1547.9])
            c0=cfg['eyeTurn']
            # Integrate smoothstep across the outside of the iris. The two
            # tangents are preserved but curvature falls to zero at both ends.
            half=cfg['lidBlend']
            def lower(x):
                q=clip((x-c0+half)/(2*half),0,1)
                ramp=half*q**3*(2-q)+np.maximum(x-c0-half,0)
                arc=2.4*clip((c0-x)/(c0-17),0,1)**2.24
                return 1539.7+arc+8.2*ramp/(62-c0)
            def dome(x,y):return front(x,y)+1.22+.82*bell(x-39,18)*bell(y-1546,11)
            def patch(x,y,c,d):
                g.add(xyz(s*x,y,dome(x,y)+d),c,'Head','ink',wrap=False,flip=s<0)
            u,v=grid(77,19)
            x=17+45*u;y=lower(x)+(upper(x)-lower(x))*v
            c=mix('f7dee2','593650',.93*v**1.57+.21*bell(u-.92,.17)+.16*bell(u,.14))
            patch(x,y,c,0)
            u,v=grid(87,43)
            rx,ry=cfg['iris'];xc=cfg['pupil']
            x=xc+(u*2-1)*rx
            height=ry*sqrt(clip(1-((x-xc)/rx)**2,0,1))
            a=np.maximum(lower(x),1546.1-height); b=np.minimum(upper(x),1546.1+height)
            y=a+v*(b-a)
            r=(x-xc)/rx; h=(y-1546.1)/ry
            dist=np.hypot(r,h)
            th=np.arctan2(h,r)
            c=mix('321738','b863cc',clip(.461-h,0,1)**1.18)
            c=mix(c,'ffbba7',.78*bell(dist-.69,.089)*clip(-h*1.8,0,1))
            c*=1+.20*(sin(th*37+dist*3)*clip(-h,0,1))[...,None]
            c=mix(c,'52315f',clip((dist-.74)*4,0,1))
            c=mix(c,'231431',clip((dist-.89)*10,0,1))
            c=mix(c,'170c25',clip((.399-np.hypot(r*1.12,h-.18))*19,0,1))
            c=mix(c,'c5aeef',.56*bell(h-.28,.09)*bell(r*s-.45,.23))
            c=mix(c,'f6adce',.25*bell(h+.27,.081)*bell(abs(r)-.45,.114))
            patch(x,y,c,.25)
            for px,py,w,d,cc in [(-2.23,3.23,1.47,1.13,'fffdfb'),(4.4,-3.6,.72,.72,'ffe1f0'),
                                (2.4,-4.2,.44,.43,'ffefd9'),(-3.2,-4.75,.43,.28,'fff4ff')]:
                x=xc+s*px;y=1546+py
                g.orb([s*x,y,dome(x,y)+.59],[w,d,.34],cc,'Head','light',10,5)
            # A dark, tapering waterline, a short lighter fold and individual lashes.
            x=np.linspace(17,61.99,79)
            for edge,direction in [(upper,1),(lower,-1)]:
                y=edge(x);t=(x-17)/45
                w=(.23+2.12*sin(t*pi*.77)**1.49) if direction>0 else (.084+.41*t**1.64+.31*bell(x-55,6))
                p=xyz(s*x,y+direction*w*.52,dome(x,y)+.67)
                g.ribbon(p,w,'36162d' if direction>0 else '814353','ink',depth=.36,n=10)
            brush([[39,1554.4,.12],[53,1552.6,1.32],[61,1549.8,2.32],[66,1550,1.29],[72.6,1552.1,.01]],'32162b',s,2.11)
            brush([[14,1540.9,.015],[17,1542.2,.56],[23,1547.9,.82],[31,1551.8,.3]],'4c2035',s,1.92)
            brush([[45,1539.35,.05],[50,1540.3,.32],[56,1543.6,.68],[61,1547.4,1.11],[68,1550.5,.06]],'6b2d43',s,1.71)
            brush([[16,1549,.05],[29,1557.0,.59],[40,1558.3,.60],[55,1556,.38],[62,1553,.01]],'b57075',s,1)
            brush([[26,1536.7,.01],[34,1535.8,.36],[43,1536.2,.39],[54,1538.1,.01]],'de9199',s,.9)
            brush([[26,1537.7,.01],[32,1537.3,.42],[42,1537.6,.03]],'ffbabb',s,.4)
            for i in range(6):
                a=38+i*4.76;b=upper(min(a,62))+2.0
                brush([(a,b-1.3,.75),(a+2.7,b+.02,.65),(a+5.4+i*.57,b+2.47+.9*sin(i*2),.018)],'31192b',s,3.1,count=12)
                a=39+i*3.81;b=lower(a)
                brush([(a,b,.32),(a+.92,b-.77,.23),(a+2.64,b-1.29-.3*sin(i*7),.015)],'7f374b',s,3.31,count=10)
            brush([[13,1564,.08],[26,1566,1.52],[46,1569,1.88],[59,1568.7,1.37],[72,1565,.03]],'776282',s,2.35)
            brush([[18,1563.3,.08],[34,1565.8,.61],[52,1567.6,.46],[67,1566,.02]],'854e65',s,2.42)
        with g.group('03_Ear'+str(s)):
            # Derive the piercing from the front-facing lobe itself, in the same coordinate frame.
            u,v=grid(65,22)
            a=u*tau
            h=v*sin(a)
            w=v*cos(a)
            p=xyz(s*(58.4+11.2*w+6.6*h),1581+21.8*h,21-9*w-5*h+3*bell(v-.87,.105)-3*bell(v-.43,.27))
            g.add(p,mix('b76066','ffdfce',v**.7),'Head','skin',wrap=False,flip=s>0)
            anchor=p[17,47].copy()
            g.lobes[s]=anchor
            g.orb(anchor+[0,1.22,-2.4],[5.18,6.2,3.8],'f6bdad','Head','skin',18,10)
            g.tube([(s*56,1568,22,.09),(s*60,1578,21,1.7),(s*66,1587,15,1.59),(s*66,1592,17,.1)],'ffcabc','Head','skin',9)
            g.tube([(s*54,1574,24,.05),(s*58,1578,22,1.14),(s*60,1582,21,.09)],'b65c62','Head','skin',7)
    with g.group('04_Lips',scale_head):
        for s in (-1,1):
            brush([[2.9,1505.9,.04],[4.9,1506.7,.55],[6.4,1506.4,.48],[7.3,1505.9,.01]],'b15e67',s,.4)
        brush([[-1.1,1511,.01],[-2.7,1514.4,.94],[-2.5,1518.1,.61],[-2,1526,.01]],'fff2df',1,.62)
        u,v=grid(73,14)
        x=(2*u-1)*17.7;r=abs(x)/17.7
        seam=1489.1-.11*bell(x,3)+.48*bell(abs(x)-6.5,4)
        for upper in (True,False):
            h=(1-r**1.37)*(3.28+.83*bell(abs(x)-5,2.8)) if upper else -5.12*(1-r**2)**2
            y=seam+v*h
            swell=(.93 if upper else .86)*sin(v*pi)
            z=front(x,y)+.24+(.34*(1-v)+swell)*(1-r**1.64)
            c=mix('b6485b','ec9193',.8*v+.2*r) if upper else mix('d25573','ffa39f',v**.57)
            c=mix(c,'ffd6cf',(.24 if upper else .74)*v**3)
            if not upper:
                c=mix(c,'fff1da',.70*bell(abs(x)-6.9,1.42)*bell(v-.44,.105))
            g.add(xyz(x,y,z),c,'Head','ink',wrap=False,flip=not upper)
        brush([[-17.9,1489.3,.05],[-13,1489,.65],[-6,1489.51,.45],[0,1488.9,.62],[6,1489.5,.44],[14,1489,.6],[17.8,1489.4,.05]],'75213c',layer=1.06)
        brush([[-6,1486.1,.01],[-3.1,1485.8,.43],[.6,1485.96,.19],[4.2,1486.2,.05]],'ffe1d4',layer=1.53)

def drops(g):
    from pendants import garnet
    for side in (-1,1):
        with g.group('05_Garnet'+str(side)):
            garnet(g,g.lobes[side],side)
