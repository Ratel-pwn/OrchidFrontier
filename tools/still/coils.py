"""Hair flow: curved shell cross sections and a plait on the skull surface."""
from form import *
from jeweler import plane,mount

def paint(g,q,u,t,tone,seed):
    x,y,z=q.transpose(2,0,1)
    wave=.5+.5*cos(u*4+t*3+seed)
    fade=clip(.18+.37*wave+.124*sin(t*12+seed+u*3)+.22*bell(y-1657,33),0,1)
    base=mix('51335f','c1a8da',fade)
    base=mix(base,'ecd0f1',.17*bell(u-.31,.18)+.28*bell(t-.87,.18))
    base=mix(base,'4c355e',.64*abs(u)**12+.125*bell(u+.38,.115))
    # One continuous sheen across neighbouring sections. The light breaks into points at each edge.
    phase=y+.034*x+4.6*sin(u*3+t*5.7+seed)+1.76*sin(14*u+seed)
    brightness=clip(.31+.52*cos(6*u+t*3+seed)+.31*cos(17*u+seed),0,1)
    band=.76*bell(phase-1659,2.6+4.4*brightness)+.124*bell(phase-1659,14)+.21*bell(phase-1693,4)+.21*bell(phase-1384+43*sin(x/85),17)+.13*bell(phase-1201-48*cos(x/73),22)
    # A cooler shadow at the crown, a pale band and fine long strokes along the part.
    base=mix(base,'60406c',.36*bell(y-1680,11))
    base=mix(base,'533759',.31*bell(y-1664,22)*bell(x,10)*clip(z/63,0,1))
    base=mix(base,'f9daed',(.21*bell(u-.64,.059)+.16*bell(u+.32,.046))*bell(y-1633,104))
    c=mix(base,'ffeffd',clip(1.21*band*(.27+.85*brightness)+.07*bell(u-.55,.09),0,1))
    # A second, broader highlight describes the turn of each long plane.
    # Vary the line width along the guide, keeping the broken reflections
    # anchored to the actual surface when the viewer turns around.
    if y.min()<1515:
        m=clip((1575-y)/104,0,1)
        ridge=u+.24*sin(t*5.7+seed)+.13*cos(8*t-seed)
        broad=bell(ridge-.19,.39)
        slip=bell(ridge-.15,.10)+.53*bell(ridge-.36,.056)
        strand=bell(ridge+.44,.063)+.54*bell(ridge+.61,.075)
        f=.5+.5*cos(12.4*t+seed+.88*u)
        sheen=bell(phase-1456+26*sin(x/53+seed*.31),23)+.81*bell(phase-1306-32*sin(x/56+seed*.25),34)
        ink=.51*abs(u)**6+.26*strand+.26*bell(ridge+.26,.25)
        c=mix(c,'462a54',clip(m*ink,0,.78))
        c=mix(c,'e7bee1',m*(.21*f*broad+.34*slip*f+.14*bell(ridge-.73,.05)))
        c=mix(c,'fff1f5',m*sheen*(.11+.39*broad+.24*slip)*(.48+.52*brightness))
    return c*tone
def lock(g,rows,s=1,tone=1.,n=18,segments=52,streak=0,seed=0):
    # Independent guide rails with a rolling cambered section, not facing the camera.
    x,y,z,w,d,roll=curve(rows,segments).T
    p=xyz(x,y,z)
    v=tangent(p)
    a=roll*pi/180.
    h=xyz(cos(a),0.,-sin(a))
    h=unit(h-(h*v).sum(axis=1)[:,None]*v)
    b=unit(np.cross(v,h))
    t=np.linspace(0,1,len(p))[:,None]
    a=np.arange(n)*tau/n
    u=cos(a)[None,:]
    # Thin double-sided leaf with a bowed face and a tapered blade edge.
    # Keep the vertex order of the existing editable front locks.
    cross=u+.09*(1-u*u)*sin(4*t+seed)
    width=np.maximum(.04,w)[:,None]*cross*(1.07+.09*bell(t-.44,.23))
    arch=.61*(1-cross**2)+.085*cross+.059*sin(8*cross+2*t)*(1-u**2)
    if y.min()<1350:
        arch=.48*(1-cross**2)+.21*cross+.123*sin(6*cross+2*t+seed*.37)*(1-u**2)
    thickness=.17*sin(a)[None,:]*(1-.5*u**2)
    depth=np.maximum(.06,d)[:,None]*(arch+thickness+.16*(1-u**2))
    q=p[:,None,:]+h[:,None,:]*width[...,None]+b[:,None,:]*depth[...,None]
    q[:,:,0]*=s
    uv=xyz(.5+.484*u,t)
    c=paint(g,q,u,t,tone,seed)
    g.add(q,c,'Head','locks',flip=s<0,cap=True,uv=uv)
    if streak:
        for j in [4,7][:streak]:
            path=q[3:-3,j]+.15*b[3:-3]*[s,1,1]
            g.ribbon(path,.035+.32*sin(np.linspace(0,pi,len(path)))**.56,'efcbea' if j==4 else '64416d','hair',ref=(1,.2,0),n=4)
def wisp(g,rows,s,c='c2a4d5'):
    a=curve(rows,49)
    a[:,0]*=s
    g.ribbon(a[:,:3],np.maximum(.027,a[:,3]),c,'hair',ref=(0,0,1),depth=.77,n=6)
def expose_temples(p):
    x,y,z=p.T.copy()
    r=abs(x)
    d=bell(y-1576,24)*bell(z-9,33)*bell(r-75,32)
    p[:,2]-=17*d
    p[:,0]*=1-.24*clip((1573-y)/39,0,1)
    p[:,1]+=13*d
    return p
def sweep(p):
    x,y,z=p.T.copy()
    r=abs(x)
    # Leave room for the ear. Rearward bend of the short temple locks.
    p[:,2]-=4*bell(y-1576,24)*bell(z-55,27)*bell(r-51,24)
    p[:,2]-=5*bell(y-1600,21)*bell(z-84,18)*bell(r-23,24)
    return p
def fringe(g):
    with g.group('06_Crown',expose_temples):
        a=np.arange(120)*tau/120
        u=np.linspace(.004,1,39)[:,None]
        b=(2.14-1.075*clip((cos(a)-.03)*1.48,0,1)-.04*bell(sin(a),.12)*clip(cos(a),0,1))*u
        r=sin(b)*(1+.005*cos(37*a))
        q=xyz(83*sin(a)*r,1607+111*cos(b),-6+(105-9*clip(-cos(a)*2,0,1))*cos(a)*r)
        c=mix(g.hair[0],g.hair[1],.4+.27*cos(a*15)*sin(b)+.22*u)
        g.add(q,c,'Head','hair',flip=True,cap=False)
        for s in (-1,1):
            for k in range(6):
                f=k/5
                lock(g,[(1,1699,21-24*f,3,3,8),(26,1702,29-48*f,15,7,23),
                  (55,1681,47-99*f,19,8,48),(76+4*sin(pi*f),1641,28-95*f,20,8,78),
                  (75,1597,3-86*f,20,7,75),(70,1553,-58-43*f,13,6,61),(47,1517,-63-28*f,.1,.15,60)],s,.92+.07*f,16,42,0,k)
    with g.group('06_Nape'):
        # Swept crown planes follow the braid, then taper into the main waves.
        for j in range(-6,7):
            t=j/6
            k=t*t
            q=sin(2.11*j)
            r=cos(1.93*j)
            lock(g,[(t*3,1711,-12,.12,.3,180),
                   (t*26,1706,-48+k*24,10,5,180+14*t),
                   (t*54+q*4,1681,-85+k*34,15,6,180+22*t),
                   (t*74+q*3,1645,-101+k*45,17,5,180+34*t),
                   (t*78,1603,-104+53*k,15,4,180+45*t),
                   (t*79+4*r,1577,-104+52*k,14,7,180+44*t),
                   (t*75+3*q,1555+7*r,-105+50*k,13,6,180-40*t),
                   (t*66+5*r,1520+11*q,-98+46*k,9,4,180-31*t),
                   (t*57+7*q,1482+12*r,-85+31*k,.06,.1,180-24*t)],
                   1,.89+.081*q,21,81,1,j*1.763)
    with g.group('06_Parting'):
        # Scalp at the part forms one continuous scallop with fine roots fanning away.
        u,v=grid(53,33)
        t=2*u-1
        y=1657.5+28*v+2.1*t*t-.78*cos(3*t)
        x=(10+6*v)*t
        z=87.7+6*v-14*v*v-1.45*t*t
        g.add(xyz(x,y,z),mix('59375f','bd95ca',.21+.17*cos(t*29-3*t*v)+.25*v),'Head','hair',wrap=False)
        for s in (-1,1):
            for j in range(5):
                wisp(g,[(.28+j*1.46,1657.7+.28*j,87.6,.018),(1.2+j*1.69,1665,88.4,.34),
                     (3.2+2.3*j,1674,88.1,.45),(10+j*2.76,1680,85,.02)],s,'bd9cc6' if j%2 else '7c528a')
            # A narrow, darker underlock turns inward to the brow. Its lower
            # edge is independent of the long light-bearing planes above it.
            lock(g,[(4,1688,65,.3,.3,8),(11,1674,82,6,2,6),(18,1657,92,10,4,9),
                (19,1633,93,9,3,12),(15,1610,94,8,3,23),(11,1599+2*s,94,4,2,36),
                (-2,1593+2*s,91,.05,.04,50)],s,.88,18,56,0,1.2)
            lock(g,[(9,1689,51,.1,.1,7),(24,1674,74,9,4,17),(42,1651,76,19,4,36),
                (48,1632,75,17,4,36),(56,1616,69,12,3,39),(66,1605,57,5,1.6,38),
                (78,1596,44,.05,.04,49)],s,.87,16,48,0,1.7)
            # Flat, swept planes over the temple and two unpaired fine ends.
            lock(g,[(1,1702,58,.05,.1,9),(8,1699,78,4.5,2.4,9),(16,1681,94,6,1.9,12),
                (19,1654,102,6.8,2.1,14),(18+3*s,1630,103,4.8,1.7,14),
            (18+5*s,1609,100,2.4,1.1,11),(10+1*s,1594,92,.05,.02,9)],s,1.13,20,57,1,4)
            lock(g,[(2,1706,34,.12,.12,5),(26,1706,62,6,3,22),(42,1682,84,8.5,3.1,23),
                (54,1651,91,10.4,3.4,27),(69,1624,82,6,2.4,35),(88,1609+6*s,63,2.1,1,50),
                (97,1604+8*s,45,.01,.04,68)],s,1.12,20,54,1,3)
            wisp(g,[(3,1705,56,.02),(16,1704,74,.62),(39,1681,92,.64),(53,1648,96,.52),
                (61,1627,94,.25),(75,1614,75,.02)],s,'f1cde3' if s<0 else '8a688c')
            wisp(g,[(8,1698,60,.02),(27,1686,90,.33),(36,1661,103,.61),(53,1638,101,.38),
                (79,1621+4*s,87,.72),(98,1614+3*s,62,.35),(102,1619,32,.01)],s,'efd5ef')
            wisp(g,[(23,1654,102,.02),(32,1629,104,.39),(37,1614,96,.27),(47,1607,83,.01)],s,'764c78')
        # A lifted ridge sweeps out from the part in front of the root,
        # leaving a tapered gap instead of a straight horizontal hairline.
        lock(g,[(-1,1702,52,.4,.3,5),(6,1694,76,6,3,7),
            (11,1670,96,6.6,3.9,9),(13.2,1648,105,4.2,2.7,10),
            (14.7,1627,104,3.7,2.8,15),(11,1606,101,2.64,1.4,11),
            (1,1592,93,.03,.04,6)],1,1.13,32,78,1,4.3)
        lock(g,[(-1,1699,62,.4,.3,8),(-8,1696,79,6,3,-6),
            (-15,1673,99,7.5,4,-10),(-14.2,1648,106,6.7,3,-8),
            (-11,1621,105,5,2.6,-9),(-5,1605,100,3,1.9,-7),
            (5,1593,96,.05,.03,-5)],1,1.16,28,76,1,2.17)
        wisp(g,[(-23,1690,90,.035),(-17,1662,107,.44),(-15,1632,108,.48),(-5,1606,102,.37),
             (8,1592,96,.14),(17,1588,84,.01)],1,'eac5e5')
        wisp(g,[(-4,1690,73,.02),(-14,1666,99,.20),(-19,1637,111,.25),(-18,1615,110,.21),
             (-12,1599,106,.11),(-4,1588,100,.01)],1,'94698d')
        wisp(g,[(3,1693,65,.02),(10,1667,96,.21),(16,1641,107,.25),(18,1618,109,.22),
             (13,1600,103,.11),(3,1593,94,.01)],1,'eecede')
    with g.group('07_Curtains',sweep):
        for s in (-1,1):
            for i in range(4):
                lock(g,[(.32+i*1.3,1660+.81*i,75,.25,.36,0),(1.5+i*1.6,1675,83-i,3,1.5,4),
                     (11+i*3,1690,74-i,5,2,6),(21+i*3,1668,80,2,1,5)],s,.83+.06*i,12,26)
        # The brow gap is deliberate. The broad bang travels over the root and curves inward.
        lock(g,[(-1,1704,26,2,2,-8),(-12,1703,56,14,8,-6),(-22,1679,83,18,9,-15),
            (-18,1655,94,15,9,-13),(-15,1632,98,12,6,-16),(-9,1608,94,9,5,-13),
            (-2,1597,92,4,2.4,-8),(11,1589.7,85,.02,.08,2)],1,1.15,24,64,2)
        lock(g,[(1,1704,27,2,2,5),(11,1707,50,15,8,5),(22,1684,81,16,10,9),
            (28,1660,91,15,7,13),(37,1639,91,13,7,17),(52,1619,79,7,4,28),
            (71,1601,58,4,3,38),(88,1590,41,.08,.08,48)],1,1.07,20,60,1)
        lock(g,[(2,1698,45,3,3,1),(14,1679,86,8,4,7),(15,1652,96,6.7,3,9),
            (16,1626,95,6.4,2,12),(12,1605,93,4.2,1,4),(0,1592,91,.06,.05,4)],1,1.16,16,46)
        for s in (-1,1):
            lock(g,[(1,1691,48,4,1,1),(10,1695,63,6,3,1),(19,1680,77,6,4,4),
               (25,1650,97,6,3,10),(29,1632,98,4,1.5,11),(46,1609,87,.05,.06,17)],s,1.16)
            lock(g,[(1,1706,28,5,3,0),(14,1711,44,13,9,14),(35,1692,71,16,11,21),
               (43,1659,85,18,9,27),(54,1638,81,14,8,32),(67,1619,76,10,6,35),
               (81,1599+4*s,54,6,3,57),(98,1595+5*s,29,.05,.05,72)],s,1.09,24,62,2)
            lock(g,[(4,1705,16,3,2,1),(30,1706,43,15,8,16),(52,1682,58,16,10,24),
                 (68,1656,63,15,9,37),(75,1629,60,12,7,44),(84,1606,43,8,4,59),
                 (91,1581,22,4,3,69),(89,1558,8,.1,.05,72)],s,.97,20,51,1)
            lock(g,[(22,1691,63,1,1,23),(47,1651,86,5,3,19),(61,1628,84,5,3,22),
                (78,1610,70,4,2,36),(98,1603+7*s,39,.04,.04,62)],s,1.12)
            lock(g,[(5,1705,44,2,1,3),(27,1680,87,9,6,12),(32,1652,97,10,5.5,17),
                (40,1629,96,8,4,21),(53,1613,83,4,2,27),(74,1600,61,.06,.06,40)],s,1.06,18,43,1)
            # Curved cheek pieces with a soft negative space above the ear.
            lock(g,[(68,1630,48,7,5,53),(69,1606,42,8,4,52),(65,1586,44,6,4,58),
                 (59,1575,51,4,2.4,46),(50,1567,62,2.5,1.4,32),(35,1564+1.4*s,74,.04,.08,21)],s,1.08,18,40,1)
            lock(g,[(67,1607,39,5,2,47),(66,1584,42,4.5,3,49),(60,1569,51,2.6,2,37),
                (45,1560,64,.06,.01,28)],s,1.02,16,30)
            lock(g,[(69,1615,35,7,2,53),(76,1585,27,6,3,51),(75,1554,18,2.9,1.8,49),
                (77,1523,0,1.6,1,37),(69,1511,8,.79,.5,31),(66,1506,12,.05,.06,20)],s,1.06,16,49)
            wisp(g,[(53,1649,95,.02),(65,1617,85,.65),(86,1596,66,.49),(92,1598+4*s,41,.35),(102,1606+6*s,19,.025)],s,'eed0e7')
            wisp(g,[(47,1666,80,.015),(76,1610,54,.46),(83,1604,31,.26),(85,1606,15,.12),(86,1610,-2,.015)],s,'765480')
            wisp(g,[(69,1610,44,.1),(64,1584,50,.38),(52,1569,62,.30),(37,1562,73,.01)],s,'74537b')
            wisp(g,[(3,1693,39,.02),(20,1698-2*s,51,.32),(43,1689-2*s,66,.41),(67,1680,64,.17),(74,1660,44,.01)],s,'946f99')
        wisp(g,[(-6,1690,83,.02),(-5,1652,99,.48),(1,1622,102,.40),(9,1604,97,.20),(16,1597,88,.01)],1,'b88eae')
        wisp(g,[(18,1671,84,.01),(15,1631,95,.65),(11,1613,99,.45),(-2,1599,91,.01)],1,'9473a2')

def plaits(g):
    for s in (-1,1):
        with g.group('08_Braid'+str(s)):
            def rail(t):
                a=.38+2.761*t
                return xyz(s*(88.4*sin(a)+2*bell(t,.15)+7*bell(t-.65,.17)),1682-60*sin(t*pi*.71)-35*t,(96+6*t)*cos(a)-10-10*bell(t,.16)+5*bell(t-.78,.11))
            v=np.linspace(0,1,211)
            p=rail(v)
            tangent=unit(np.gradient(p,axis=0))
            up=unit(xyz(0,1,0)-tangent*tangent[:,1:2])
            out=np.cross(tangent,up)*s
            for k in range(3):
                ph=2*pi*(4.75*v+k/3)
                w=(5.48+.43*cos(3*v))*clip(v/.08+.12,0,1)
                q=p+up*(w*cos(ph))[:,None]+out*(w*.88*sin(2*ph))[:,None]
                b=unit(np.cross(np.gradient(q,axis=0),out))
                a=np.arange(14)*tau/14
                shell=q[:,None,:]+np.outer(w,cos(a))[...,None]*b[:,None,:]+np.outer(w*.65,sin(a))[...,None]*out[:,None,:]
                c=mix('563261','d7b9e7',.34+.285*sin(ph[:,None]*2)+.24*cos(a*2)+.12*sin(a*5)+.15*sin(a*4+ph[:,None]*3))
                g.add(shell,c,'Head','locks',flip=True,cap=True,uv=xyz(.5+.487*cos(a),v[:,None]))
        with g.group('09_Comb'+str(s)):
            origin=A([82*s,1603,-73])
            f=plane(0,40,s)
            for i,(angle,scale) in enumerate([(37,1.09),(83,.87),(132,.55)]):
                mat=plane(angle)@f
                p=origin+mat[2]*i
                for piece,cc,m in [('leafMount','fadbb3','metal'),('leaf','24a696','gem'),('midrib','e5ebc7','metal')]:
                    mount(g,piece,p,mat,scale,'Head',cc,m)
                # Continue the leaf veins across the exposed reverse of the comb.
                g.wire(p+A([[0,0,-1.55],[0,14,-2.17],[0,34,-2.14],[0,49,-1.49]])@mat*scale,.51,'c2d6b4','Head','metal',n=5,d=4)
                for sign in (-1,1):
                    for t in (10,16,22,27):
                        q=A([[0,t,5.62],[sign*3,t+3,5.1],[sign*(6.4 if t<21 else 3.9),t+6.7,3.7]])
                        g.wire(p+q@mat*scale,.31,'e5ecc8','Head',n=4,d=3)
                        q[:,2]=[-2.21,-2.14,-2.03]
                        g.wire(p+q@mat*scale,.29,'a9d7bd','Head','metal',n=4,d=3)
            for j in range(6):
                a=j*tau/6
                d=origin+A([7*sin(a),7*cos(a),4])@f
                g.orb(d,[2.66,5,2.34],'f7dbd1','Head','metal',8,5,axis=A([sin(a),cos(a),0])@f)
            g.orb(origin+f[2]*6,4.4,'fffade','Head','metal',10,6)

    with g.group('09_Braid_pin'):
        g.orb([0,1598.6,-112.5],[4.52,4.89,3.35],'a17779','Head','metal',14,9)
        for i in range(6):
            a=tau*i/6
            g.orb([5.9*sin(a),1598.6+5.2*cos(a),-113.64],[2.22,3.4,1.96],'ecd5d2',
                  'Head','metal',10,6,axis=A([sin(a),cos(a),0]))
        g.orb([0,1598.6,-114.94],[3.42,3.64,2.05],'fcdfbc','Head','metal',14,7)
        g.orb([0,1598.6,-116.94],[2.58,2.75,1.6],'b984b3','Head','gem',14,7)
    # The twin braids meet in an overlapping hair knot, over the centre part.
    with g.group('08_Braid_join'):
        for s in (-1,1):
            lock(g,[(-17,1599,-108,.38,.2,180),(-11,1602,-113,4.6,3,175),
                    (-4,1605,-115,6.6,4,176),(2,1599,-117,6.3,4.1,183),
                    (4,1593,-116,4.7,3.8,185),(11,1591,-112,2.6,1.7,176),
                    (16,1595,-108,.04,.06,176)],s,.96,18,36,0,1.73*s)

def waves(g):
    from cascade import fall
    fall(g,lock,wisp)
