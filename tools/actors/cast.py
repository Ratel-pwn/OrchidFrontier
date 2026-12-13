"""Individual hairstyles, formal uniforms, and Yu's suspended golden mandorla."""
from loom import A, np, pi, sin, cos, tau, mix, color
from jeweler import setting, mount, plane
from couture import hinge, flower, vial

def short_hair(g):
    g.prime='Head'
    teacher=g.name=='tutor'
    root,mid,light,tip=g.hair
    def shade(t,a,p):
        return mix(mix(root,mid,.17+.73*np.sin(pi*t)),tip,np.clip((t-.55)/.45,0,1)**1.44)
    def strand(path,ref=(1,0,0)):
        g.tube(path,shade,'Head','hair',9,3,ref,line=.54,shine=.44)
    g.orb([0,1596,-33],[107,115,116],root,'Head','hair',26,16)
    for i in range(-7,8):
        u=i/7
        q=abs(u)
        x=29*sin(i*4.1)
        y=(1495 if teacher else 1455)+44*q+16*sin(i*2.46)
        strand([(u*8,1704,-19,12,6),(u*63,1675,-97+q*26,24,11),
                (u*104,1594,-146+q**2*68,24,14),(u*99+x*.43,1531,-126+q**2*68,23,14),
                (u*111+x,y,-91+q**2*75,.2,.2)])
        strand([(u*13,1706,-32,12,7),(u*57,1671,-115+q*27,18,11),
                (u*94,1610,-159+q**2*62,18,13),(u*117,y+61,-157+q**2*52,.2,.2)])
    for s in (-1,1):
        for i in range(6):
            z=67-24*i
            h=1546+21*sin(i*2)
            strand([(9*s,1706,27-i*13,14,9),(s*68,1677,z*.74,21,12),
                    (s*104,1625,z-10*teacher,21,13),(s*107,1582,z-6,17,12),
                    (s*(124 if i%2 else 103),h,z-22,.2,.2)],(0,0,1))
        for i in range(3):
            z=-12-24*i
            strand([(s*80,1640,z+12,12,8),(s*100,1575,z,17,11),
                    (s*99,1525,z-9,17,10),(s*(82+5*i),1485+21*teacher+10*i,z-24,.2,.2)],(0,0,1))
        strand([(63*s,1665,66,12,7),(s*86,1616,70-9*teacher,18,11),(s*96,1560,48,15,8),
            (s*84,1511,54,.2,.2)],(.6,0,-s*.8))
    for i in range(-4,5):
        x=i*20
        e=1585+10*sin(i*2.3) if teacher else 1566+19*sin(i*2.4)+9*abs(i/4)
        z=(106 if teacher else 120)-(i/4)**2*36
        strand([(-26,1707,18,14,8),(x*.5-20,1682,78-abs(i)*4,20,10),
                (x-7,1644,z,22,12),(x+5,1612,z+3,15,9),(x+14,e,z+2,.2,.2)])
    if teacher:
        # Flat-topped academy cap and angular spectacles.
        g.loft([[1633,130,145,-17,0],[1665,140,152,-18,0],[1687,142,141,-21,0],
            [1708,139,141,-21,0],[1713,119,124,-19,0]],g.velvet,'Head',n=32)
        g.loft([[1634,132,147,-17,0],[1642,134,150,-17,0]],g.silver,'Head','metal',n=30,d=1)
        g.orb([0,1627,83],[111,7,88],g.glove,'Head',n=30)
        setting(g,[0,1671,135],"Head",1.14,red=True)
        for s in [-1,1]:
            a=np.linspace(0,tau,24)
            x=(41+31*np.cos(a))*s
            y=1541+19*np.sin(a)
            z=109-(abs(x)-10)*.25
            g.wire(np.stack([x,y,z],-1),1.7,g.silver,'Head',d=1,ref=(0,0,1))
            g.wire([(70*s,1547,94),(92*s,1546,42),(96*s,1547,5)],1.65,g.silver,'Head')
        g.wire([(-12,1545,108),(0,1549,112),(12,1545,108)],1.7,g.silver,'Head')
    else:
        for j in [-1,1]:
            g.tube([(-9,1696,24,8,4),(13*j,1714,9,6,4),(47*j,1712,-25,3,2),(69*j,1691,-46,.2,.2)],light,'Head','hair',7,4)
        g.orb([100,1514,4],[4,7,5],g.jade,'Head','gem',7,4)

def uniform(g):
    tutor=g.name=='tutor'
    def torso(p):return hinge(p,'Waist','Chest',1160,172)
    g.loft([[1364,74,62,-6,0],[1418,54,55,-3,0],[1455,52,49,3,0],[1491,58,53,3,0]],g.skin,lambda p:hinge(p,'Chest','Head',1447,65),'skin',20)
    g.loft([[919,159,111,-7,0],[995,147,108,-2,0],[1084,142,105,2,0],[1147,150,105,0,0],[1249,183,116,0,0],
            [1322,203,114,-5,0],[1363,207,98,-5,0],[1385,183,80,-5,0],[1409,83,61,-3,0]],
            lambda p,a,y:mix(g.cloth,g.velvet,.13+.39*np.sin(a)**4+.085*np.cos(a*9)),torso,"brocade",n=32)
    g.loft([[1382,104,69,-4,0],[1410,70,64,-3,0],[1436,65,61,-2,0]],g.velvet,'Chest',n=24)
    g.loft([[1430,68,64,-2,0],[1436,67,63,-2,0]],g.silver,'Chest','metal',n=24)
    g.loft([[984,155,116,-2,0],[1008,154,116,-3,0],[1045,150,111,0,0]],g.glove,'Waist',n=30)
    for y in [986,1044]:
        g.loft([[y-2,157,117,-1,0],[y+2,157,117,-1,0]],g.silver,'Waist','metal',n=30,d=1)
    setting(g,[0,1018,117],"Waist",1.26,90,red=tutor)
    for s in [-1,1]:
        q=str(s)
        # Mandarin formal tunic lapels, silk with narrow braid on each edge.
        points=[(s*58,1423,34,19,9),(s*105,1375,69,33,12),(s*108,1345,88,42,12),
                (s*81,1287,108,28,10),(s*46,1221,116,21,10),(s*6,1151,110,2,3)]
        panels=g.tube(points,g.velvet,torso,n=10,d=3)
        for j in [2,8]:
            g.wire(panels[:,j],2,g.silver,torso,d=1)
        for j in range(4):
            g.orb([s*25,1085+41*j,109+2*j],[6,6,5],g.silver,torso,'metal',8,4)
        g.wire([(s*112,1366,-81),(s*88,1268,-106),(s*67,1163,-98),(s*62,1043,-99)],2.3,g.accent,torso)
        g.wire([(s*165,1355,-59),(s*127,1305,-96),(s*82,1281,-110),(0,1272,-125)],2.5,g.silver,torso)
        # Long sleeves and epaulettes. Hand meshes reuse the shared skeleton.
        upper,lower='Arm'+q,'Elbow'+q
        def arm(p):return hinge(p,lower,upper,1094,90)
        g.loft([[1034,47,48,5,238*s],[1070,53,54,2,232*s],[1108,57,58,0,s*227],
                [1192,59,63,0,s*212],[1293,68,71,-3,194*s],[1359,69,66,-6,183*s],[1384,51,55,-9,172*s],[1396,26,28,-7,166*s]],
                g.cloth,arm,n=16)
        g.loft([[1032,52,52,5,s*238],[1049,58,56,4,s*236],[1071,58,56,2,s*233]],g.velvet,arm,n=18)
        for y in [1036,1067]:
            g.loft([[y-3,58,58,5,s*236],[y+3,58,58,5,s*236]],g.silver,arm,'metal',16,1)
        if tutor:
            g.orb([s*178,1381,-3],[85,25,71],g.velvet,upper,n=16)
            g.orb([s*178,1394,-3],[85,12,71],g.silver,upper,'metal',16)
            for j in range(6):
                a=pi*j/5
                g.tube([(s*(178+78*sin(a)),1381,65*cos(a),5,5),
                        (s*(184+82*sin(a)),1325,71*cos(a),8,8)],g.silver,upper,'metal',6)
        else:
            g.loft([[1232,69,73,0,205*s],[1295,72,74,-3,194*s]],g.velvet,upper,n=16,d=1)
            setting(g,[s*246,1264,59],"Arm"+q,1,-8,32,s)
        g.loft([[425,39,42,2,s*84],[453,48,51,4,s*83],[529,56,57,8,s*81],[604,62,68,7,s*81],
                [720,74,78,2,s*79],[831,81,92,-6,s*75],[912,82,96,-9,s*72],[973,69,88,-7,s*69]],
                g.glove,lambda p:hinge(p,'Knee'+q,'Thigh'+q,505,100),n=18)
        # Two outer fabric panels with shorter front corners.
        a=np.linspace(.12,pi-.04,35)[None,:]
        v=np.linspace(0,1,18)[:,None]
        drop=(260 if tutor else 460)*(.52+.48*(1-np.cos(a))/2)
        y=997-drop*v
        fold=9*np.sin(a*10+v*1.4)*v
        x=s*(156+63*v+fold+8*np.sin(v*pi))*np.sin(a)
        z=(118+68*v+fold+4*np.sin(v*pi))*np.cos(a)-13*v**2
        panel=np.stack([x,y,z],-1)
        def panelweights(p):
            amount=np.clip((981-p[...,1])/132,0,1)
            back=np.clip(-p[...,2]/93+.26,0,1)*np.clip((878-p[...,1])/127,0,1)
            return {'Waist':1-amount,'Train':amount*back,'Thigh'+q:amount*(1-back)}
        g.add(panel,mix(g.cloth,g.velvet,.06+.42*v**3+.065*np.sin(a*10)),panelweights(panel),'brocade',wrap=False,flip=s>0,
              uv=np.stack(np.broadcast_arrays(a/pi,v),axis=-1))
        for path in [panel[:,-1],panel[:,0],panel[-1],panel[-3]]:
            g.wire(path,2.8,g.silver,panelweights,d=1)
        # Utility case and brass fastener
        g.loft([[857,34,23,67,s*156],[869,43,34,67,s*156],[958,44,32,67,s*156],[976,34,28,67,s*156]],
               g.glove,'Waist',n=12)
        g.orb([s*156,949,88],[44,27,16],g.velvet,'Waist',n=12)
        g.orb([s*156,940,106],[7,10,4],g.silver,'Waist','metal')
    flower(g,[0,1314,124],42,'Chest',1,True)
    if tutor:
        # Cross-body officer's strap, medals and service stripes
        p=[(-151,1386,51,21,11),(-95,1314,112,22,10),(-23,1211,131,22,9),(67,1100,110,21,9),(126,1045,68,21,9)]
        g.tube(p,g.glove,torso,n=10)
        for j in range(3):
            x=97+21*j
            g.tube([(x,1329,101-11*j,9,4),(x,1290,103-11*j,9,4)],g.trim,'Chest',n=6)
            g.orb([x,1284,106-11*j],[10,13,6],g.silver,'Chest','metal')
    else:
        # Healer's folded teal scarf
        g.loft([[1381,106,86,-3,0],[1400,96,87,0,0],[1425,85,74,2,0],[1440,83,71,3,0]],g.accent,'Chest',n=24)
        for s in [-1,1]:
            g.tube([(s*63,1401,-67,35,9),(s*88,1284,-116,40,10),(s*94,1163,-128,38,8),
                    (s*124,1043,-118,33,8),(s*93,919,-149,28,6),(s*131,815,-196,2,2)],g.accent,torso,n=9,d=3)
        flower(g,[0,1281,-134],64,'Chest',-1,True)
        vial(g,[-122,944,119],.71,'Waist',True)

def updo(g):
    g.prime='Head'
    root,mid,light,tip=g.hair
    def locks(p,ref=(1,0,0)):
        g.tube(p,lambda t,a,x:mix(root,mid,.28+.64*np.sin(t*pi)),mat='hair',n=10,d=4,ref=ref,line=.49,shine=.48)
    g.orb([0,1589,-23],[106,117,112],root,'Head','hair',28,17)
    g.orb([0,1611,-133],[91,83,86],mid,'Head','hair',24,15)
    for i in range(12):
        a=i*tau/12
        p=[]
        for v in np.linspace(0,pi,7):
            q=a+v*.63
            p.append((88*sin(q)*sin(v),1608+84*cos(q)*sin(v),-139-82*cos(v),22*sin(v)+1,17*sin(v)+1))
        locks(p)
    for s in [-1,1]:
        for i in range(6):
            locks([(s*4,1698,40-i*18,14,11),(s*58,1672,80-i*24,23,12),
                (s*98,1618,54-i*21,22,12),(s*108,1575,-3-i*19,17,11),(s*84,1572,-102-i*7,14,8),
                (s*38,1599,-156,6,4)],(0,0,1))
        for i in range(3):
            locks([(s*3,1704,18,13,10),(s*(19+i*10),1675,94-i*5,20,13),
                (s*(49+i*12),1613,103-i*11,22,13),(s*(79+i*11),1582,76-i*19,13,11),
                (s*(103+i*3),1556,23-i*28,2,2)])
        locks([(s*83,1615,68,10,8),(s*89,1553,54,9,7),(s*85,1491,57,7,5),(s*65,1454,67,.2,.2)])
        for j in range(4):
            x=s*(95+j*8)
            g.tube([(x,1573,-3-j*11,3,3),(x+s*8,1614+j*3,-28-j*11,9,8),
                    (x+s*10,1643+j*6,-45-j*10,.15,.15)],g.silver,'Head','metal',8)
        flower(g,[s*113,1570,18],30,'Head',1,True)
        g.wire([(s*108,1563,5),(s*115,1522,4),(s*110,1468,4)],2.5,g.silver,'Head')
        for j in range(5):g.orb([s*113,1548-j*17,4],4.3,g.silver,'Head','metal',7,4)
    for y in [1612,1624]:
        angles=np.linspace(-1.72,1.72,30)
        g.wire([(126*sin(a),y+12*abs(a),134*cos(a)-1) for a in angles],3,g.silver,'Head',d=1)
    for i in range(-3,4):
        x=i*21
        h=1707-abs(i)*13
        z=132-abs(i)**2*1.85
        g.tube([(x,1617,z,3,3),(x,1642,z,10,6),(x,h,96,.4,.4)],g.silver,'Head','metal',8)
        g.orb([x,1644,z+4],[5,10,5],g.trim,'Head','ruby',7,4)
    setting(g,[0,1603,134],'Head',.97,red=True)

def golden_halo(g):
    # A sculptural nimbus with six articulated votive hands.
    anchor='Chest'
    g.prime=anchor
    for r,w in [(259,5),(279,10),(295,3.5)]:
        ring=np.linspace(0,tau,72)
        g.wire([(r*sin(a),1308+r*cos(a),-258) for a in ring],w,g.silver,anchor,d=1,n=8,ref=(0,0,1))
    for i in range(20):
        a=tau*i/20
        mount(g,'bud',[279*sin(a),1308+279*cos(a),-245],plane(np.degrees(a)),3.9,anchor,g.trim,'ruby')
        if i%2==0:
            mount(g,'leafMount',[289*sin(a),1308+289*cos(a),-258],plane(np.degrees(a)),1.15,anchor,g.silver)
    for s in [-1,1]:
        for j in range(3):
            a=.8+j*.69
            y0=1308+270*cos(a)
            x0=270*sin(a)
            h=1577-220*j
            x=350+101*sin(a)
            g.tube([(s*x0,y0,-257,13,12),(s*(x0+50),y0,-256,29,27),
                    (s*(x-72),h-73,-242,24,21),(s*(x-34),h-46,-237,24,22),(s*x,h,-222,14,15)],
                    g.silver,anchor,'metal',9,3,ref=(0,0,1))
            g.orb([s*x,h,-222],[23,10,22],g.trim,anchor,'ruby',8,5)
            g.orb([s*x,h+34,-222],[26,35,13],g.silver,anchor,'metal',9,6)
            for k in range(-2,2):
                xx=x+6+k*12
                ht=h+99-abs(k)*6
                g.tube([(s*xx,h+52,-221,7),(s*(xx+2*k),h+75,-219,6),(s*(xx+k*4),ht,-207,3)],g.silver,anchor,'metal',6)
            g.tube([(s*(x-15),h+24,-215,10),(s*(x-34),h+38,-209,8),(s*(x-46),h+64,-194,3)],g.silver,anchor,'metal',7)
            g.orb([s*x,h+36,-211],[10,16,6],g.trim,anchor,'ruby',7,4)
    # gold ornamental throat collar
    for y,r in [(1391,88),(1379,105),(1364,119)]:
        g.loft([[y-4,r,r*.85,-3,0],[y+4,r+2,r*.85+2,-3,0]],g.silver,anchor,'metal',24,d=1)
