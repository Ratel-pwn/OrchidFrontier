"""Face sculpt, layered eyelids and directional hair locks."""
from jeweler import earring, hairpin, setting
from loom import A, color, mix, cat, np, pi, tau, sin, cos

def head_form(g):
    # The lower face projects from the neck. Split front and back radii give
    # a continuous rounded occiput and a more planar cheek / temple profile.
    profile=cat([
        [1454,3,76,69],[1457,15,82,53],[1464,28,86,22],
        [1475,45,88,-11],[1489,60,92,-44],[1500,70,94,-67],[1512,78,96,-82],
        [1528,87,96,-95],[1541,91,95,-102],[1558,94,96,-108],[1580,96,100,-111],
        [1605,96,100,-111],[1632,92,92,-104],[1664,78,78,-91],
        [1688,51,52,-65],[1702,6,1,-13]],5 if g.hd else 3)
    if g.male: profile[:,1]+=10*np.exp(-((profile[:,0]-1481)/25)**2)
    if g.name=='moling':
        # Gently taper the jaw below the cheekbone and round the chin in profile.
        profile[:,1]*=1-.105*np.exp(-((profile[:,0]-1491)/33)**2)
        profile[:,1]*=1+.056*np.exp(-((profile[:,0]-1520)/24)**2)
        profile[:,2]+=2.8*np.exp(-((profile[:,0]-1459)/11)**2)
        profile[:,2]+=3.1*np.exp(-((profile[:,0]-1489)/12)**2)
    def face(x,y):
        r,front,back=[np.interp(y,profile[:,0],v) for v in profile.T[1:]]
        q=np.clip(abs(x)/r,0,1)
        base=(front+back)/2+(front-back)/2*np.sqrt(np.maximum(0,1-q**2.29))
        nose=(9.5*np.exp(-((y-1512)/6.8)**2-(x/8.3)**2)+5*np.exp(-((y-1524)/20)**2-(x/7.1)**2))
        socket=-4.35*np.exp(-((abs(x)-36)/24)**2-((y-1546)/16)**2)
        bridge=4.2*np.exp(-(x/12)**2-((y-1545)/37)**2)
        if g.name=='moling':
            nose*=.81
            bridge*=.48
            socket*=.69
            base+=1.9*np.exp(-((abs(x)-48)/22)**2-((y-1525)/14)**2)
        return base+nose+socket+bridge
    y,r,f,b=profile.T[:,:,None]
    h=(132 if g.hd else 80) if g.name=='moling' else (96 if g.hd else 64)
    a=tau*np.arange(h)/h
    if g.name=='moling': a-=.39*np.sin(a)
    x=r*np.sin(a)
    z=np.where(np.cos(a)>0,face(x,y),(f+b)/2+(f-b)/2*np.cos(a))
    head=np.stack(np.broadcast_arrays(x,y,z),axis=-1)
    return head,face

def portrait(g):
    g.prime='Head'
    head,face=head_form(g)
    if g.name=='moling':
        from atelier import sculpt_head
        head,face=sculpt_head(g,head,face)
    g.face=face
    x,y,z=np.moveaxis(head,-1,0)
    blush=np.exp(-((abs(x)-51)/22)**2-((y-1521)/13)**2)*(z>0)
    cheek=mix(g.skin,'ee8c97',blush*(.13 if g.male else .42))
    cheek=mix(cheek,'ce7c8c',.55*np.exp(-((y-1549)/21)**2-((abs(x)-37)/28)**2))
    cheek=mix(cheek,'ea9b97',.32*np.exp(-((y-1512)/7)**2-(x/10)**2))
    # Cool reflected shadow beneath the fringe and warm eyelid crease.
    shadow=np.clip((y-1558+5*np.cos(x*.12))/39,0,1)*np.clip(z/68,0,1)
    cheek=mix(cheek,'a86583',.36*shadow)
    cheek=mix(cheek,'e67b83',.20*np.exp(-((y-1555)/7)**2-((abs(x)-47)/22)**2))
    shade=np.clip(1-.33*np.maximum(0,-z/110)-.18*(abs(x)/99)**3-.25*np.clip((y-1560)/80,0,1),0,1)
    if g.name=='moling':
        cheek=mix(cheek,'f38488',.26*np.exp(-((abs(x)-54)/14)**2-((y-1528)/6)**2))
        cheek=mix(cheek,'984060',.44*np.exp(-((abs(x)-42)/25)**2-((y-1554)/8)**2))
        cheek=mix(cheek,'ffe6de',.5*np.exp(-((abs(x)-22)/12)**2-((y-1522)/8)**2))
        cheek=mix(cheek,'bb6d74',.37*np.exp(-(x/12)**2-((y-1482)/3)**2))
    g.add(head,cheek*shade[...,None],mat='skin',cap=True)
    def stroke(rows,c,b='Head',s=1,layer=2,mat='ink'):
        p=cat(rows,5 if g.hd else 3)
        x,y,r=p.T
        path=np.stack((s*x,y,face(x,y)+layer,r,.24+.2*r),axis=-1)
        g.tube(path,c,b,mat,ref=(0,1,0),n=6,d=1)
    ink='301b35'
    for s in (-1,1):
        # The lash line and sclera compress as a unit about the closed lid.
        eye='Blink'+str(s)
        g.bone(eye,[s*39,1542,87],'Head')
        closed='Lid'+str(s)
        g.bone(closed,[s*39,1542,72],'Head')
        stroke([[13,1541,.15],[24,1539,1.34],[38,1538.6,2.1],[52,1540,2.55],[64,1544,2.25],[72,1548,.1]],ink,closed,s,4.7)
        # cubics through hand-drawn inner canthus, iris and outer corner
        arcs=cat([[14,1541,1541],[21,1548,1537.5],[33,1553,1535.5],
            [45,1554.5,1536.3],[55,1553.7,1539.5],[62,1551.7,1544],[65,1550,1550]],12)
        if g.name=='moling':
            arcs=cat([[15,1541,1541],[21,1549,1537.8],[33,1555.2,1534.2],
                [44,1556.1,1535.1],[55,1554.9,1538.5],[61,1552.6,1543],[65,1550.4,1550.4]],14)
        def edges(x):return [np.interp(x,arcs[:,0],v) for v in arcs.T[1:]]
        def project(x,y): return face(x,y)+.45+.62*np.exp(-((x-38)/22)**2-((y-1544)/14)**2)
        def patch(x,y,c,dz):
            z=project(x,y)+dz
            pts=np.stack(np.broadcast_arrays(x*s,y,z),axis=-1)
            g.add(pts,c,eye,'ink',wrap=False,flip=s<0)
        x=np.linspace(15 if g.name=="moling" else 14,65,32)[None,:]
        hi,lo=edges(x)
        v=np.linspace(0,1,7)[:,None]
        y=lo+(hi-lo)*v
        whites=mix('fff7ef','b5a5c4',v**3*.86+.1)
        patch(x,y,whites,0)
        # iris, including limbal ring, dark upper rim, pupil and reflected light
        x=np.linspace(25.8,49.4,35 if g.hd else 23)[None,:]
        r=(x-37.6)/11.8
        h=np.sqrt(np.maximum(0,1-r*r))*13.4
        hi,lo=edges(x)
        y0=np.maximum(lo,1546.4-h)
        y1=np.minimum(hi,1546.4+h)
        y=y0+(y1-y0)*np.linspace(0,1,29 if g.hd else 17)[:,None]
        u=(y-1546.4)/13.4
        rad=np.sqrt(r*r+u*u)
        col=mix(g.iris,g.irisLight,np.clip(.34-u*.92,0,1)**1.55)
        col*=1+.14*(np.sin(np.arctan2(u,r)*31)*np.maximum(-u,0))[...,None]
        col=mix(col,'201637',np.clip((rad-.8)*7,0,1))
        col=mix(col,'20112b',np.clip((.56-np.sqrt((r*1.16)**2+u**2))*11,0,1))
        col=mix(col,'37203e',np.clip((u-.18)*2,0,.8))
        if g.name=='moling':
            theta=np.arctan2(u,r)
            col=mix('281637','8a53ab',np.clip(.44-u,0,1))
            col=mix(col,'f4a4ee',np.exp(-((rad-.71)/.17)**2)*np.clip(.23-u,0,.95))
            col*=1+.24*(np.sin(theta*33+rad*5)*np.maximum(-u,0))[...,None]
            col=mix(col,'231537',np.clip((rad-.84)*7.2,0,1))
            col=mix(col,'160e27',np.clip((.49-np.hypot(1.19*r,u-.03))*13,0,1))
            col=mix(col,'4a275b',.75*np.exp(-((u-.33)/.12)**2))
            col=mix(col,'9472d9',.52*np.exp(-((u-.28)/.13)**2-((r*s-.4)/.37)**2))
        patch(x,y,col,.31)
        for xx,yy,rr,cc in [(37.6-5*s,1549.25,2.48,'fffcff'),(37.6+6.8*s,1541,1.06,'fff1ec'),(36,1538.5,.74,'f9e3ff')]:
            g.orb([xx*s,yy,project(xx,yy)+.78],[rr,rr,.62],cc,eye,'light',n=8,m=4)
        if g.name=='moling':
            for xx,yy,rr in [(34,1537.5,.57),(38,1537.1,.74),(41,1538.2,.57),(37.6+5*s,1547,.92)]:
                g.orb([xx*s,yy,project(xx,yy)+.74],[rr,rr,.43],'fffed9',eye,'light',8,4)
            stroke([[13,1540,.05],[21,1549.7,1.19],[33,1556,2.1],[44,1557.2,2.45],[58,1555.9,3.38],[66,1555,2.4],[72,1559,.06]],ink,eye,s,2.08)
            for j in range(4):
                x0=47+5*j
                y0=1557-.15*(x0-50)
                stroke([[x0,y0-1,.72],[x0+4,y0+1.7,.91],[x0+8,y0+5.2+j*.5,.025]],ink,eye,s,2.25)
            for j in range(4):
                x0=49+3*j
                y0=1536+.58*(x0-49)
                stroke([[x0,y0+1,.5],[x0+2,y0,.46],[x0+3.2,y0-1.7,.02]],'683047',eye,s,1.9)
        else: stroke([[12,1540,.1],[22,1549.4,1.45],[35,1554.5,2.45],[47,1555.8,2.64],[60,1554.3,2.95],[66,1553.4,2.5],[74,1557.1,.08]],ink,eye,s,2.03)
        if not g.male: stroke([[44,1555.8,.2],[60,1554.7,1.6],[68,1556.1,1.45],[73,1560,.08]],ink,eye,s,2.03)
        if not g.male: stroke([[59,1551,1.1],[66,1551.6,1.25],[71,1551.9,.04]],ink,eye,s,1.9)
        stroke([[24,1537,.05],[36,1535.6,.54],[48,1536.9,.78],[58,1540.5,.9],[64.7,1548.9,1.62],[67,1553.4,1.1]],'55253b',eye,s,1.51)
        stroke([[17,1555,.04],[33,1560.5,.55],[48,1561.2,.68],[62,1559,.1]],'bc747c','Head',s,1.6)
        if g.male: stroke([[15,1566,.8],[25,1569.6,2.8],[43,1575.3,3.55],[55,1576,2.7],[69,1574,.06]],g.brow,'Head',s,2)
        else: stroke([[15,1569,.4],[25,1572.6,1.8],[43,1576.3,2.15],[55,1576,1.7],[69,1570,.06]],g.brow,'Head',s,2)
        stroke([[3.7,1506,.08],[6.6,1506,.48],[9,1507,.1]],'bc6f70','Head',s,.65)
        if not g.male:
            # A few reflected points along the lower lid.
            stroke([[43,1533.2,.05],[47,1533.9,.44],[49,1534.6,.04]],'ffe3dc','Head',s,.74)
            stroke([[27,1534.2,.06],[30,1533.2,.33],[32,1533.2,.04]],'ffded9','Head',s,.66)
        # ear, inset concha and ruby pendant
        g.orb([93*s,1531,2],[14,24,11],g.skin,n=12,mat='skin',axis=(s*.42,1,-.22))
        g.orb([96*s,1531,9],[8,15,6],'db8882',mat='skin',axis=(s*.44,1,-.22))
        g.tube([(s*87,1522,15,1),(s*92,1532,14,3),(s*98,1538,13,2),(s*102,1533,10,.3)],g.skin,mat='skin')
        g.bone('Drop'+str(s),[s*99,1515,10],'Head')
        b='Drop'+str(s)
        if g.male: continue
        earring(g,s,b)
    if g.male:
        stroke([[-22,1489.7,.04],[-9,1489.8,.82],[0,1489.15,1.1],[10,1489.5,.77],[22,1489.9,.06]],'863c48',layer=2.46)
        return
    if g.name=='moling':
        stroke([[-2,1514,.06],[0,1514.5,1.05],[2,1514,.05]],'fff5e4',layer=.95)
        for s in [-1,1]:
            for j in range(4):
                x=48+j*3
                stroke([[x,1524+.47*j,.04],[x+1.4,1526+.42*j,.31],[x+2.7,1528+.37*j,.03]],'ee9897',s=s,layer=.84)
    stroke([[-19,1489,.05],[-10,1490.4,1.25],[-4,1491.6,1.76],[0,1491,1.7],[5,1491.6,1.75],[12,1490,1.2],[19,1489,.08]],'d45b71',layer=1.55)
    stroke([[-17,1489,.06],[-8,1487.3,2.15],[0,1486.6,2.56],[8,1487.2,2.1],[17,1489,.08]],'fc9a9c',layer=1.6)
    stroke([[-19,1489.7,.04],[-9,1489.8,.82],[0,1489.15,1.04],[10,1489.5,.77],[19,1489.9,.06]],'792e47',layer=2.46)
    stroke([[-6,1486,.06],[-1,1485.72,.56],[3,1486,.07]],'fff0dc',layer=2.45)

def hair(g):
    g.prime='Head'
    root,mid,light,tip=g.hair
    def lock(rows,b='Head',shine=.29,ref=(1,0,0),detail=False):
        def tint(t,a,grid):
            c=mix(root,mid,np.minimum(1,.34+t*1.78))
            c=mix(c,tip,np.maximum(0,t-.6)*2.2)
            band=np.exp(-((grid[...,1]-1648-5*np.sin(grid[...,0]*.16))/13)**2)
            crest=.18*np.exp(-((np.sin(a)-.31)/.19)**2)
            c=mix(c,light,.07+.50*band+crest)
            return c*(.83+.17*np.cos(a*2)**2)[...,None]
        grid=g.tube(rows,tint,b,'hair',12 if detail else 9,d=5 if g.hd else 3,ref=ref,line=.45,shine=shine)
        if detail:
            # A contrasting fine ridge on the outward side of the lock.
            j=grid.shape[1]//2
            for offset in ([-1] if g.hd else []):
                path=grid[1:-1,j+offset,:]
                if len(path)>2:
                    ridge=mix(mid,light,.52) if offset>=0 else mix(root,mid,.43)
                    g.wire(path,.41 if offset else .48,ridge,b,'hair',d=1,n=4)
    # dome with receding hairline
    a=np.arange(64 if g.hd else 40)*tau/(64 if g.hd else 40)
    v=np.linspace(0,1,27 if g.hd else 17)[:,None]
    polar=.01+(1-v)*(2.08-(.98+.19*np.exp(-(np.sin(a)/.25)**2))*np.clip((np.cos(a)+.08)*1.45,0,1))
    radius=np.sin(polar)*(1+.009*np.sin(a*21))
    grid=np.stack((110*np.sin(a)*radius,1578+135*np.cos(polar),-9+123*np.cos(a)*radius),-1)
    g.add(grid,mix(root,mid,.52+.34*v+.095*np.cos(a*17)),'Head','hair')
    def flow(p):
        w=np.clip((1510-p[...,1])/252,0,1)
        t=np.clip((1260-p[...,1])/223,0,1)
        return {'Head':1-w,'Tresses':w-t,'Ends':t}
    # Tuck the temple into the hairline. The tip follows the top edge of the ear.
    for s in [-1,1]:
        for i in range(4):
            lock([(s*(18+i*7),1696,21-i*12,12,7),(s*(54+i*5),1667,81-i*13,20,9),
              (s*(87+i*3),1624,70-i*10,18,10),(s*(103+i*2),1574,30-i*12,16,10),
              (s*(104-i*2),1546,-13-11*i,11,8),(s*93,1529,-45-10*i,.1,.1)],ref=(0,0,1))
    for i in range(-5,6):
        f=i/5
        q=abs(f)
        shift=78*sin(i*2.6-.55)+59
        bottom=1098+83*q+88*sin(i*1.34)+41*cos(i*5.2)
        end=bottom
        z=-133+79*q**2
        y=(1480+end)/2
        lock([(f*9,1709,-23,12,7),(f*43,1686,-81+q*16,28,13),(f*75,1643,-117+q*36,29,13),
            (f*95,1577,z,30,17),(f*103,1494,z-2,28,21),
            (f*121+shift*.24,y,z-43-40*q,32-q*6,16),(f*149+shift*.69,(y+end)/2,z-78-28*q+17*sin(i),21,11),
            (f*144+shift,end+34,z-94+40*cos(i*.8),10,5),
            (f*119+shift*.9,end,z-102+54*cos(i*.8),.2,.15)],flow,.47,detail=(i%2==0))
    for s in (-1,1):
        def mirrored(rows):return [(s*x,*p) for x,*p in rows]
        for i in range(5):
            z=45-26*i
            lock(mirrored([(0,1707,34-i*12,12,7),(52,1690,41-i*14,21,12),(94,1645-i*3,z+6,21,12),
                (107-i*.9,1596,z-4,19,12),(96,1558-i*8,z-46,16,10),(70,1538-i*10,z-78,.7,.5)]),
                ref=(0,0,1),detail=i<2)
        # Overlapping scallops with a narrow dark seam between braid strands.
        for i in range(10):
            def braid(t,k):
                a=.61+t*.211
                x=125*sin(a)+1
                z=150*cos(a)-8
                y=1634-94*t/10-12*sin(t*.36)
                return s*x,y+k,z
            for j in (-1,1):
                lock([(*braid(i-.5,9*j),1,1),(*braid(i+.16,7*j),7.2,7.6),(*braid(i+.58,0),7.2,8),(*braid(i+1,-5*j),.8,.8)],ref=(0,1,0))
        # two tapered face-framing pieces, one wisp tucked behind ear
        lock(mirrored([(68,1634,77,14,10),(88,1586,59,15,10),(89,1538,44,13,9),(86,1494,35,11,7),
            (78,1463,34,7,5),(70,1432,24,.25,.2)]),ref=(.68,0,-.74),detail=True)
        lock(mirrored([(86,1572,55,5,4),(84,1522,58,5,4),(79,1502,61,2,2),(67,1498,63,.25,.2)]),ref=(.72,0,-.69))
        lock(mirrored([(3,1711,21,9,7),(44,1676,77,22,12),(69,1623,77,22,11),
                       (83,1584,64,17,10),(105,1552,37,10,7),(119,1545,0,1,.8)]),ref=(.68,0,-.74),detail=True)
        for j in range(2):
            y=1410-62*j
            lock(mirrored([(102,1568,44,3,3),(113,1531,6,5,4),(131+18*j,1494,-65,6,4),
                (159+30*j,1457,-110,5,4),(166+20*j,y,-174,.2,.2)]),flow,ref=(0,1,0))
    # The front hairline is authored as subdivided control cages in Blender.
    for s in (-1,1): hairpin(g,s)
    for s in [-1,1]:
        for i in range(3):
            lock([(s*(86+i*3),1592,63-i*12,3,2),(s*(94+i*2),1550,54-i*6,4,2.8),
                  (s*(84+i*5),1508,53-i*7,3.4,2.1),(s*(73+i*6),1488-i*19,49,1.6,1.2),
                  (s*(60+i*8),1483-i*25,42-i*6,.1,.08)],ref=(.72,0,-.68*s))
    # Loose flyaways curl up a little above the parting.
    for k in [-1,1]:
        lock([(-11,1696,60,1,1),(12*k,1715,23,1.9,1.4),(64*k,1709,25,1,.72),
              (108*k,1644,54,.6,.4),(112*k,1592,51,.08,.06)])
    # The lower tier travels over the long straight undercoat. Each ribbon
    # has its own crest, split tips, cool occlusion and fine directional sheen.
    def cascade(path,index,slim=False):
        def dye(t,a,p):
            phase=np.sin(a)
            band=np.exp(-((t-.43)/.16)**2)+.73*np.exp(-((t-.78)/.09)**2)
            base=mix(root,mid,.27+.59*np.sin(pi*t))
            base=mix(base,tip,.14+.41*t**2+.12*band)
            streak=(.11+.19*band)*np.exp(-((phase-.28)/.18)**2)
            c=mix(base,light,streak)
            return c*(1-.42*phase**2)[...,None]
        n=10 if slim else 14
        strand=g.tube(path,dye,flow,'hair',n=n,d=6 if g.hd else 4)
        m=strand.shape[1]
        for j in ([1] if g.hd else []):
            line=strand[2:-2,j% m]
            tone=mix(mid,light,.57) if j>=0 else mix(root,mid,.32)
            g.wire(line,.64 if j>=0 else .52,tone,flow,'hair',d=1,n=4)
    for s in [-1,1]:
        for i in range(3):
            x=17+i*31
            y=1094+35*i+21*s+10*sin(i*5)
            dx=24*sin(2.3*i+.52*s)
            cascade([
                (-s*13,1707,-33,10,5),(s*x*.36,1677,-101+3*i,18,10),
                (s*x*.67,1620,-142+i*7,19,10),(s*x,1552,-161+11*i,18,9),
                (s*(x-10)+7,1483-13*i,-168+9*i,22,9),
                (s*(x+7)+13,1416+28*s-11*i,-185+i*3,23,11),
                (s*(x+30)+27,1321+14*s-6*i,-201-i*6,19,10),
                (s*(x+15)+41+dx,1241+12*i,-251-i*4,18,8),
                (s*(x-8)+45+dx,y+54,-264-15*sin(i*2),14,7),
                (s*(x+8)+41+dx,y+19,-275-24*cos(i*2),7,4),
                (s*(x+30)+44+dx,y,-262-22*cos(i*2),.14,.12)
            ],i)
        # Splayed loose strands catch rim light behind the ear.
        for k in range(2):
            bias=s*(18+24*k)
            cascade([(s*93,1573,-95,5,3),(s*99,1504,-117,9,4),
                (s*118+bias,1437,-129,9,5),(s*142+bias,1384,-176-k*26,8,4),
                (s*131+bias,1301-k*18,-206-k*26,7,3),(s*104+bias,1248-k*32,-225,4,3),
                (s*90+bias,1206-k*27,-213,.2,.1)],k,True)
        # A second arc joins the woven crown to the central hair clasp.
        for k in range(5):
            def tie(t,dy):
                return s*(71-13.6*t),1547-17*np.sin(t*.32)+dy,-158-22*sin(t*.32)
            for d in [-1,1]:
                p=[(*tie(k-.35,d*6),.3,.35),(*tie(k+.2,d*4),4.8,5.4),(*tie(k+.75,-d*1),5,5),
                   (*tie(k+1.2,-d*5),.2,.2)]
                g.tube(p,mix(root,mid,.9),'Head','hair',7,3,ref=(0,1,0),line=.45,shine=.43)
        # Fill the shaded transition at the nape.
        for i in range(2):
            lock([(s*86,1578,6-29*i,14,10),(s*91,1523,-12-23*i,13,9),
                  (s*92,1466,-32-24*i,15,8),(s*105,1421,-51-19*i,13,8),
                  (s*(111+9*i),1378,-101-15*i,9,6),(s*101,1330,-123-22*i,.12,.1)],flow,ref=(0,0,1))
    # Outer locks arc across the back and dissolve into individual flyaways.
    for s in (-1,1):
        for k in range(5):
            q=k/4
            base=1150+94*q+31*s
            p=[(s*87,1597,-109,5,2.8),(s*(84+q*12),1527,-144,10-q*4,5),
               (s*(95+q*16),1449,-191+q*20,13-q*7,6),
               (s*(134+q*41),1381,-230+35*q,11-q*6,5),
               (s*(167+q*41)+7,1313+13*s,-243+q*18,9-q*5,4),
               (s*142+32+q*45*s,base+37,-285+34*q,5-q*3,2.6),
               (s*112+65+q*53*s,base,-267+35*q,.08,.06)]
            lock(p,flow,ref=(.78,0,-.62*s))
        for k in (0,3):
            q=k/3
            lock([(s*55,1524,-183,6,3),(s*62,1440,-201,14-q*8,7),
                (s*55+18,1363,-233-17*q,16-q*9,7),
                (s*23+38+s*25*q,1288,-269-17*q,14-q*9,6),
                (s*22+31+s*32*q,1206,-292-18*q,9-q*6,4),
                (s*45+53+s*30*q,1133+27*q,-313-6*q,5,2),
                (s*27+68+s*45*q,1091+44*q,-320+18*q,.1,.08)],flow)
    setting(g,[0,1528,-191],"Head",.92,0,180)
    for j in range(5):
        a=tau*j/5
        g.orb([12*sin(a),1529+12*cos(a),-178],[5,11,5],g.silver,'Head','metal',8,4,(sin(a),cos(a),0))
