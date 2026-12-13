"""Tiered mantles, wrist-length gloves, silk and embroidery."""
from glove import garment
from jeweler import setting, flask, orchid
from loom import A, mix, cat, np, pi, tau, sin, cos

def regalia(g):
    # Basque and graduated sash
    g.loft([[912,155,116,-7,0],[940,155,117,-7,0],[996,141,111,-4,0],[1050,122,97,0,0],[1075,117,92,0,0]],
        g.velvet,'Waist',n=34)
    def tilt(p,a,y):
        p[...,1]+=13*np.sin(a+.43)
        return p
    g.loft([[964,173,133,-6,0],[1002,154,124,-3,0],[1042,134,106,0,0],[1058,126,100,0,0]],
        lambda p,a,y:mix(g.accent,g.velvet,.44+.28*np.sin(4*a+y*.16)),'Waist',n=32,shape=tilt)
    for base,rx,rz in [(966,175,135),(1040,137,110),(1057,128,103)]:
        g.loft([[base-3,rx,rz,-3,0],[base+2,rx,rz,-3,0]],g.silver,'Waist','metal',n=32,d=1,shape=tilt)
    flower(g,[0,1017,122],42,'Waist',1,True)
    if g.name=='moling': butterfly(g)
    else: flower(g,[0,1012,-147],74,'Waist',-1,True)
    for s in [-1,1]:
        # Silver side chains on the hip.
        a=np.linspace(.025,pi-.025,41)
        xyz=np.stack([s*199*np.sin(a),998-96*np.sin(a),-14+144*np.cos(a)],axis=-1)
        g.wire(xyz,1.94,g.silver,'Waist',n=6,d=1,ref=(0,1,0))
        for j,p in enumerate(xyz):
            if j%2==0:g.orb(p,3.7,g.silver,'Waist','metal',6,3)
            if j%8==0 and 0<j<40:
                g.orb(p+[0,-14,0],[8,16,7],g.silver,'Waist','metal',7,4)
                g.orb(p+[s*3,-14,3],[6,11,6],g.jade,'Waist','gem',7,4)
        g.wire([(s*12,1006,-166),(s*29,969,-177),(s*39,946+15*s,-184)],2.2,g.silver,'Waist')
        vial(g,[s*39,914+15*s,-184],.72,'Waist',s==1)

def vial(g,p,size,b,red=False):
    return flask(g,p,size*1.09,b,red)

def skirt(g):
    # Split front and back flounces bend independently of the bodice.
    for layer in [0,1]:
        for front in [True,False]:
            width=1.01 if front else (1.47 if g.name=="moling" else 1.99)
            anchor=0 if front else pi
            def surf(u,t,extra=0):
                a=anchor+u*width*(1+.14*(1-t)-.095*t)+.044*np.sin(t*4)*t
                if front and g.name=='moling':a=.24+.95*u
                c=np.cos(a)
                side=np.sin(a)
                length=(345 if front else 650)
                if g.name=='yu': length*=.72
                hem=length*(1-abs(u)**(2 if front else 2.5)*.67)+40+13*np.cos(a*6)
                if g.name=='moling':
                    if front:
                        hem=269+395*np.exp(-((u-.40)/.77)**2)+59*u
                    else:hem=734*(1-.28*abs(u)**3)+34*np.sin(a*4)
                if layer:hem=hem*.72-15+32*np.cos(u*5)
                y=974-hem*t
                if front and g.name=='moling':
                    q=(974-y)/550
                    a=.19+u*(.99-.135*q)+.32*q+.12*q**2
                    c=np.cos(a)
                    side=np.sin(a)
                drop=(995-y)/500
                frill=np.cos(a*13+.47*np.sin(t*5))*17*drop**1.2+np.cos(a*7-1.1*t)*11*drop
                r0=np.interp(y,[280,548,750,890,942,995],[352,269,203,172,164,143])
                d0=np.interp(y,[280,548,750,890,942,995],[342,224,163,129,121,113])
                r=r0+frill+layer*(6+t*13)+extra
                d=d0+frill+layer*(6+t*13)+extra
                if g.name=='moling' and front: d+=20*np.clip(drop,0,1)
                x=r*side+14*t**3*np.sin(7*a)
                z=-7+d*c-drop**2*(2 if front else 54)
                return np.stack((x,y,z),axis=-1)
            def joints(p):
                w=np.clip((940-p[...,1])/216,0,1)
                if front:
                    return {'Waist':1-w,'Apron':w}
                t=np.clip((691-p[...,1])/286,0,1)
                return {'Waist':1-w,'Train':w-t,'Hem':t}
            count=30 if front else 52
            u=np.linspace(-1,1,count*(2 if g.hd else 1)+1)[None,:]
            t=np.linspace(0,1,31 if g.hd else 17)[:,None]+u*0
            p=surf(u,t)
            dye=mix(g.cloth if layer else g.velvet,g.accent if layer else g.cloth,
                .15+.56*t**2+.1*np.sin(u*width*13+t*5))
            dye*=.81+.19*np.cos(u*width*13+.47*np.sin(t*5))[...,None]
            uv=np.stack(np.broadcast_arrays(.5+.5*u,t),axis=-1)
            g.add(p,dye*1.18,joints(p),'brocade',wrap=False,flip=True,uv=uv)
            if layer and g.name=='moling': embroider(g,surf,joints,front)
            for v,line,c in [(1,3.6,g.silver),(.96,1.72,g.accent)]:
                path=surf(u[0],np.full_like(u[0],v),3)
                g.wire(path,line,c,joints,d=1)
            for s in [-1,1]:
                edge=surf(np.full_like(t[:,0],s),t[:,0],3)
                g.wire(edge,2.55,g.silver,joints,d=1)
                if not layer:
                    for j in range(3 if front else 5):
                        m=(j+.48)/(3 if front else 5)
                        span=.42/(3 if front else 5)
                        a=np.linspace(-pi/2,pi*1.63,27)
                        r=np.linspace(1,.05,len(a))
                        ar=s*(m+span*np.cos(a)*r)
                        h=.862-.067*r*np.sin(a)
                        g.wire(surf(ar,h,7),2.1,g.silver,joints,d=1)
                        leaf=surf(s*np.linspace(m-span*.83,m+span*.43,6),np.linspace(.938,.853,6),6)
                        g.tube([(*pt,w,1.7) for pt,w in zip(leaf,[.2,4,6.5,4.8,2,.1])],g.silver,joints,'metal',6,d=1,ref=(0,1,0))
                else:
                    for j in range(4):
                        m=(j+.5)*.207
                        tip=surf(A(s*m),A(.95),4)
                        g.orb(tip,[5,9,6],g.silver,joints,'metal',6,4)
    for s in [-1,1]:
        # Trailing embroidered ribbons are driven by a separate two-link chain.
        def ribbon(p):
            w=np.clip((1001-p[...,1])/125,0,1)
            t=np.clip((829-p[...,1])/191,0,1)
            return {'Waist':1-w,'Sash'+str(s):w-t,'Silk'+str(s):t}
        for j in range(2):
            paths=[(s*18,1008,-141-j*14,13,5),(s*(89+j*24),961-j*7,-151-j*13,26,6),
                   (s*(166+j*28),852,-157-j*18,23,5),(s*(213+j*44),744,-182-j*18,28,5),
                   (s*(200+j*61),613+j*14,-243-j*12,26,4),(s*(257+j*61),479+j*39,-287-j*15,21,3),
                   (s*(239+j*33),421+j*47,-341,1,1)]
            c=g.accent if not j else g.trim
            if g.name=='moling':
                samples=cat(paths,9 if g.hd else 6)
                u=np.linspace(-1,1,11)[None,:]
                t=np.linspace(0,1,len(samples))[:,None]
                x,y,z,w,_=samples.T[:,:,None]
                angle=(.3+.74*np.sin(8*t+s*1.9+j*2.1)+.24*np.sin(16*t))
                x=x+u*w*np.cos(angle)+s*t*(20+26*j)*np.sin(8*t+j+.5*s)
                y=y-u*w*.41*s+13*np.sin(t*11+s)*t
                z=z+u*w*np.sin(angle)-94*t-56*j*t-28*np.sin(pi*t)+15*np.sin(10*t+s)
                grid=np.stack((x,y,z),axis=-1)
                uv=np.stack(np.broadcast_arrays(.5+.49*u,2.8*t),axis=-1)
                dye=mix(c,g.velvet,.09+.38*u**2+.12*np.sin(t*15))
                g.add(grid,dye*1.36,ribbon,'brocade',wrap=False,uv=uv)
                for i in [0,-1]:g.wire(grid[:,i],1.45,g.silver,ribbon,d=1)
            else:
                p=g.tube(paths,c,ribbon,n=8,d=4,line=.3,shine=.4)
                g.wire(p[:,2],1.6,g.silver,ribbon,d=1)
                g.wire(p[:,6],1.6,g.silver,ribbon,d=1)


def hinge(p,low,high,y,span=80):
    a=np.clip((p[...,1]-y)/span+.5,0,1)
    return {low:1-a,high:a}

def basque(g):
    def chest(p):return hinge(p,'Waist','Chest',1160,172)
    g.chest=chest
    g.loft([[1345,68,62,-4,0],[1398,51,53,-4,0],[1434,44,46,2,0],[1482,46,48,7,0],[1504,52,50,4,0]],
           g.skin,lambda p:hinge(p,'Chest','Head',1447,65),'skin',24)
    torso=[[899,133,105,-11,0],[959,143,108,-8,0],[1014,128,99,-3,0],
        [1080,110,85,0,0],[1122,109,84,3,0],[1175,120,91,8,0],[1224,138,104,15,0],
        [1262,150,119,24,0],[1291,156,121,19,0],[1326,164,102,6,0],[1362,174,83,-4,0],
        [1383,170,74,-7,0],[1399,123,63,-6,0],[1417,57,54,1,0]]
    def darts(p,a,y):
        x=p[...,0]
        p[...,2]-=np.exp(-(x/19)**2-((y-1279)/46)**2)*np.maximum(0,np.cos(a))*16
        return p
    def dyes(p,a,y):
        r=np.clip((np.abs(np.sin(a))-.35)/.3,0,1)
        c=mix(g.cloth,g.velvet,r)
        h=(.82+.18*np.cos(a*6)-.12*np.cos(a*12))*(.91+.08*np.cos(y*.055))
        return c*h[...,None]
    g.loft(torso,dyes,chest,'brocade',n=40,shape=darts)
    t=cat(torso,5)
    def on(a,y,offset=3):
        r,d,z=[np.interp(y,t[:,0],v) for v in t.T[1:4]]
        x=(r+offset)*sin(a)
        return [x,y,z+(d+offset)*cos(a)-np.exp(-(x/19)**2-((y-1279)/46)**2)*max(0,cos(a))*16]
    g.on=on
    def shape_collar(p,a,h):
        if g.name=='moling':
            p[...,1]-=24*np.exp(-(np.sin(a)/.18)**2)*np.maximum(np.cos(a),0)*np.clip((h-1400)/39,0,1)
        return p
    g.loft([[1374,95,64,-4,0],[1406,58,59,0,0],[1432,54,56,3,0],[1441,56,56,4,0]],g.velvet,'Chest',n=48,shape=shape_collar)
    if g.name=='moling':
        for s in [-1,1]:
            g.wire([(s*1.5,1396,74),(s*2,1412,65),(s*7,1429,63),(s*18,1438,61),(s*35,1441,50)],1.62,g.silver,'Chest')
            g.wire([(s*12,1400,70),(s*17,1413,64),(s*25,1424,58),(s*35,1425,51),(s*29,1418,56),(s*22,1419,60)],1.15,g.silver,'Chest')
    for s in [-1,1]:
        g.wire([(s*4,1390,72),(s*41,1393,64),(s*62,1400,41),(s*60,1411,5)],2.1,g.silver,'Chest')
        g.wire([(s*6,1380,77),(s*55,1388,68),(s*80,1397,40)],1.26,g.accent,'Chest')
    if g.name=='moling': setting(g,[0,1392,73],'Chest',.61)
    else: g.orb([0,1385,77],[6,11,4],g.jade,'Chest','gem')
    g.loft([[1436,57,58,4,0],[1441,58,59,4,0],[1444,56,57,4,0]],g.silver,'Chest','metal',n=48,d=1,shape=shape_collar)
    for s in (-1,1):
        for a in [0,pi]:
            g.wire([on(a+s*x,y,5) for x,y in [(.88,1061),(.76,1126),(.77,1188),(.89,1243),(.92,1290),(1.16,1340)]],2.1,g.silver,chest)
            g.wire([on(a+s*x,y,4) for x,y in [(.8,1061),(.65,1126),(.65,1188),(.78,1243),(.81,1290),(.98,1340)]],1.3,g.accent,chest,'satin')
        g.tube([(*on(s*x,y,5),r,3) for x,y,r in [(1,1396,14),(.71,1363,21),(.37,1328,18),(.22,1299,14),(.03,1268,4)]],
               g.velvet,chest,n=10)
        g.wire([on(s*x,y,10) for x,y in [(1,1396),(.71,1363),(.37,1328),(.22,1299),(.03,1268)]],2.7,g.silver,chest)
    for side in [0,pi]:
        sign=1 if side==0 else -1
        length=272 if side==pi else 183
        def motif(t,j=0):
            h=t*length+1080
            a=side+.24*np.sin(t*6-.5)+j
            return on(a,h,6)
        g.wire([motif(t) for t in np.linspace(0,1,21)],1.9,g.silver,chest)
        for i,j in enumerate([.2,.48,.72,.89]):
            e=(-1)**i
            g.tube([(*motif(t,j0*e),r,1.4) for t,j0,r in [(j-.09,0,.4),(j-.035,.1,5),(j+.02,.16,5),(j+.04,.25,.1)]],g.silver,chest,'metal',ref=(1,0,0))
        for t0,size in [(.34,19),(.75,24)]:
            p=motif(t0)
            flower(g,p,size,chest,sign)
    flower(g,on(0,1334,19),41,'Chest',1,True)
    if g.name=='moling':
        setting(g,[0,1277,143],'Chest',.64,red=True)
        return
    g.orb([0,1278,138],[9,19,7],g.silver,'Chest','metal')
    g.orb([0,1278,145],[6,15,4],g.jade,'Chest','gem')

def flower(g,p,size,b,sign=1,large=False):
    if large: return orchid(g,p,b,size/41,sign)
    x,y,z=p
    for i in range(5):
        a=i*tau/5
        h=size*(1.12 if i==0 else .87)
        axis=(sin(a),cos(a),.04*sign)
        q=[x+sin(a)*h*.55,y+cos(a)*h*.55,z]
        g.orb(q,[h*.208,h*.55,h*.105],g.silver,b,'metal',7,4,axis)
        if large:
            g.orb(A(q)+[0,0,sign*h*.068],[h*.149,h*.42,h*.08],g.accent,b,'satin',7,4,axis)
    g.orb([x,y,z+sign*size*.16],size*.265,g.silver,b,'metal',8,5)
    g.orb([x,y,z+sign*size*.265],size*.209,g.jade if large else 'c95470',b,'gem' if large else 'ruby',8,4)

def mantle(g,s):
    arm='Arm'+str(s)
    def weigh(p):
        u=np.clip((p[...,0]*s-94)/62,0,1)*np.clip((1428-p[...,1])/65,0,1)
        return {'Chest':1-u,arm:u}
    for k in [0,1]:
        a=np.arange(48 if g.hd else 32)*tau/(48 if g.hd else 32)
        u=np.linspace(0,1,16 if g.hd else 9)[:,None]
        radius=(.016+.984*(1-u**1.8)**.38)*(1+.065*np.cos(a*7)*(1-u)**2)
        x=s*(197-49*u+np.sin(a)*(97 if k==0 else 88)*radius)
        y=1244+61*k+(165-54*k)*(1-(1-u)**1.27)+(1-u)**3*(9*np.cos(4*a)-14*np.sin(a))
        z=-6+np.cos(a)*(103 if k==0 else 98)*radius
        grid=np.stack((x,y,z),axis=-1)
        c=mix(g.cloth if not k else g.velvet,g.velvet if not k else g.accent,.19+.15*np.cos(7*a)+u*.17)
        if g.name=='moling':
            # Double bell sleeve, scalloped hems and radial pleating.
            r=1-.085*(1-u)+.07*np.cos(9*a+.52*k)*(1-u)**2
            # The inner sleeve recedes under the outer tier. Its highest
            # ring is sewn beneath the placket, away from the visible rim.
            cut=(1-0.38*u**1.35) if not k else 1
            grid[...,0]=s*(190-42*u+np.sin(a)*(98+2*k)*radius*r*cut)
            grid[...,1]+=(1-u)**2*(10*np.cos(5*a+.42*k)+8*np.sin(3*a))+u*(4 if k else -24)
            grid[...,2]=-6+np.cos(a)*(101+9*k)*radius*r*cut
            uv=np.stack(np.broadcast_arrays(.5+.49*np.sin(a),1-u),axis=-1)
            g.add(grid,c*1.28,weigh(grid),'brocade',flip=s<0,uv=uv)
        else:g.add(grid,c,weigh(grid),flip=s<0,cap=False)
        for j,r,cc in [(0,2.7,g.silver),(1,1.12,g.accent)]:
            rim=grid[j]
            g.wire(np.vstack((rim,rim[:2])),r,cc,weigh,'metal',n=5,ref=(0,1,0),d=1)
        for i in (6,):
            j=round(i*len(a)/32)
            x,y,z=grid[0,j]
            p=A([x+s*5,y+3,z+4])
            if g.name=='moling':
                setting(g,p,arm,.89 if k else .72,-15,61,s)
                continue
            axis=(s*.3,.92,.18)
            g.orb(p,[18,25,13],g.silver,arm,'metal',8,4,axis)
            g.orb(p+[s*6,0,7],[13,19,10],g.jade,arm,'gem',7,4,axis)
    if g.name=='moling':
        return
    for front in [-1,1]:
        g.wire([(s*132,1368,front*66-6),(s*164,1340,front*94-6),(s*206,1322,front*97-6),(s*251,1334,front*67-6)],1.9,g.silver,weigh)
        g.orb([s*199,1328,front*97-6],[5,8,4],g.silver,weigh,'metal',6,4)
        for k in (-1,1):
            g.tube([(s*199,1324,front*98-6,.3,.2),
                   (s*(199+10*k),1335,front*99-6,3.33,1.8),
                   (s*(199+16*k),1348,front*93-6,.2,.14)],g.silver,weigh,'metal',6)

def arms(g,s):
    side=str(s)
    arm,elbow,hand=['Arm'+side,'Elbow'+side,'Wrist'+side]
    def fore(p):return hinge(p,elbow,arm,1094,89)
    if not g.male: g.loft([[1023,24,27,4,s*238],[1047,34,36,2,s*234],[1091,35,37,-3,s*228],
        [1130,39,41,0,s*219],[1203,46,49,0,s*204],[1280,49,50,-2,s*189],[1340,47,48,-4,s*173],
        [1374,44,45,-5,s*168],[1392,24,24,-5,s*158]],g.skin,fore,'skin',16)
    if not g.male: mantle(g,s)
    def wrist(p):return hinge(p,hand,elbow,863,63)
    gauntlet=[[768,18,30,34,s*272],[788,23,39,31,s*271],[827,24,37,28,s*267],
        [851,23,30,25,s*264],[875,24,27,20,s*261],[914,31,32,16,s*254],[975,40,42,8,s*244],
        [1036,42,45,3,s*236],[1057,44,46,2,s*233],[1066,45,45,1,s*231]]
    g.loft([[833,23,29,27,s*267]]+gauntlet[3:],g.glove,wrist,'satin',n=22)
    for y,r,d,z,x in [gauntlet[-1],gauntlet[-3],gauntlet[4]]:
        g.loft([[y-4,r+1,d+1,z,x],[y-1,r+3,d+3,z,x],[y+3,r+2,d+2,z,x]],g.silver,wrist,'metal',16,d=1)
    for f in [-1,1]:
        for t in [-1,1]:
            g.wire([(s*260,883,21+f*28),(s*248+t*15,958,10+f*39),(s*237+t*28,1003,7+f*35),(s*235,1045,3+f*47)],1.55,g.silver,elbow)
        if g.name=='moling': setting(g,[s*236,1029,3+f*47],elbow,.67,0,90-90*f,s)
        else:g.orb([s*236,1029,3+f*47],[8,13,5],g.jade,elbow,'gem',7,4)
    garment(g,s,hand)
    setting(g,[s*288,814,34],hand,.57,0,90,s,False,False)

def legs(g,s):
    side=str(s)
    thigh,knee,foot='Thigh'+side,'Knee'+side,'Foot'+side
    def weigh(p):return hinge(p,knee,thigh,507,110)
    if not g.male: g.loft([[353,45,48,-7,s*85],[449,44,47,0,s*83],[508,48,51,10,s*82],[553,51,56,9,s*81],
        [658,61,67,8,s*79],[761,72,78,2,s*77],[854,78,91,-7,s*74],[927,76,96,-9,s*71],[969,60,77,-8,s*70]],
        g.skin,weigh,'skin',18)
    if not g.male: g.loft([[783,77,85,-3,s*76],[825,81,91,-6,s*74],[900,82,100,-8,s*73],[941,78,99,-9,s*70],
        [970,66,84,-8,s*69]],g.glove,thigh,n=16)
    if not g.male: g.loft([[786,78,86,-3,s*76],[793,79,87,-3,s*76]],g.accent,thigh,n=18,d=1)
    for y,r in ([] if g.male else [(747,73),(718,70)]):
        g.loft([[y-4,r+1,r+7,4,s*77],[y+4,r+1,r+7,4,s*77]],g.velvet,thigh,n=20,d=1)
        g.orb([s*131,y,55],[9,13,8],g.silver,thigh,'metal',8,4)
        g.orb([s*135,y,59],[6,9,5],g.jade,thigh,'gem',8,4)
    boot=[[47,42,59,-2,s*89],[84,42,55,1,s*89],[123,38,46,1,s*88],[168,34,40,-1,s*87],
        [222,36,42,-4,s*87],[321,48,55,-13,s*86],[389,52,56,-11,s*85],[456,47,51,1,s*84],
        [497,51,55,8,s*82],[537,54,61,9,s*81],[586,58,65,8,s*80],[613,61,68,8,s*79]]
    def calf(p):
        a=np.clip((p[...,1]-451)/109,0,1)
        b=np.clip((p[...,1]-78)/76,0,1)
        return {foot:1-b,knee:b-a,thigh:a}
    if g.male: boot=boot[:8]
    g.loft(boot,g.glove,calf,'brocade' if g.name=='moling' else 'satin',n=16)
    if g.name=='moling':
        # Inlaid scrollwork fitted to the curved shin, driven by the boot weights.
        for side in (-1,1):
            a=np.linspace(0,pi*2.3,26)
            data=A(boot)
            for start,dy,radius in [(173,65,.39),(447,-70,.36)]:
                sweep=1-a/a[-1]*.9
                ys=start+dy*(1-np.cos(a)*sweep)
                ang=side*(.12+radius*np.sin(a)*sweep)
                r,d,z,x=[np.interp(ys,data[:,0],v) for v in data.T[1:]]
                g.wire(np.stack([x+(r+3)*np.sin(ang),ys,z+(d+3)*np.cos(ang)],-1),1.52,g.silver,calf,d=1)
        g.orb([s*87,176,43],[8,15,6],g.silver,calf,'metal',8,5)
        g.orb([s*87,176,47],[5,11,5],g.jade,calf,'gem',8,4)
    if not g.male: g.loft([[564,58,65,8,s*80],[587,61,69,8,s*80],[613,65,72,8,s*79],[630,65,73,8,s*79]],g.velvet,thigh,n=18)
    for y,r,d,z,x in [boot[3],boot[7]]+([] if g.male else [boot[10],(629,65,73,8,s*79)]):
        g.loft([[y-5,r+2,d+3,z,x],[y+3,r+2,d+3,z,x]],g.silver,calf,'metal',18,d=1)
    for i in [-1,1]:
        g.wire([(x+i*r*.42,y,z+d*.92+1) for y,r,d,z,x in boot[2:]],1.75,g.silver,calf)
        if not g.male: g.wire([(s*80,493,65),(s*81+i*32,546,64),(s*79+i*43,599,63),(s*79,620,82)],2.5,g.silver,calf)
    if g.name=='moling': setting(g,[s*81,571,77],thigh,1.06)
    elif not g.male: g.orb([s*81,571,76],[14,29,6],g.silver,thigh,'metal')
    if g.name=='yu': g.orb([s*81,571,82],[10,21,5],g.jade,thigh,'gem')
    center=s*89
    bootfoot=[(center,72,-55,23,30),(center,85,-28,39,52),(center,87,6,40,54),
        (center+s*2,78,48,39,45),(center+s*4,53,101,45,41),(center+s*5,41,146,44,34),
        (center+s*6,34,194,33,24),(center+s*6,30,222,6,10)]
    g.tube(bootfoot,g.glove,foot,n=14)
    g.tube([(x,max(11,y-rz+1),z,rx+2,9) for x,y,z,rx,rz in bootfoot],g.velvet,foot,n=14)
    g.tube([(center,4,-27,18,22),(center,34,-25,23,27),(center,55,-24,33,29)],g.glove,foot,n=12)
    g.tube([(center+s*6,37,169,42,31),(center+s*6,32,200,32,24),(center+s*6,28,224,6,10)],g.silver,foot,'metal',n=12)
    g.tube([(center+s*3,62,83,45,44),(center+s*4,56,98,49,44)],g.velvet,foot,n=12)
    g.orb([center+s*4,100,92],[11,9,16],g.jade,foot,'gem')


def butterfly(g):
    clasp='Waist'
    # A padded knot attaches the brooch to the sash.
    g.orb([0,1011,-139],[49,32,30],g.velvet,clasp,'satin',12,7)
    for s in (-1,1):
        for high in [True,False]:
            if high:
                loop=[[11,1016,-162],[37,1043,-160],[78,1052,-156],[90,1044,-154],
                      [74,1026,-165],[43,1014,-169],[13,1010,-174]]
            else:
                loop=[[12,1008,-165],[47,1008,-162],[68,997,-161],[59,979,-172],
                      [41,976,-175],[24,986,-173],[12,1006,-171]]
            center=A([s*(46 if high else 37),1030 if high else 994,-166 if high else -172])
            edge=cat([(x*s,y,z) for x,y,z in loop],4)
            t=np.linspace(0,1,5)[:,None,None]
            wing=edge[None,:,:]*t+center*(1-t)
            wing[:,:,2]-=4*np.sin(pi*t[:,:,0])
            dye=mix(g.velvet,g.accent,.28+.68*t[:,:,0])
            g.add(wing,dye,clasp,wrap=False,flip=(s>0)==high)
            g.wire(edge,2.75,g.silver,clasp,d=1,n=6,ref=(0,0,1))
            g.wire(wing[3]-[0,0,2],1.35,g.trim,clasp,d=1,n=5,ref=(0,0,1))
        g.wire([(s*4,1023,-176),(s*19,1055,-167),(s*32,1062,-168)],1.15,g.silver,clasp)
        g.orb([s*32,1062,-168],3.3,g.jade,clasp,'gem')
        # Decreasing pearl sizes across a draped pair of chain strands.
        for j in range(2):
            def c(t):
                return s*(13+154*t),993-68*t-(55+j*37)*sin(pi*t),-176+103*t**2-j*4
            path=[c(k/24) for k in range(25)]
            g.wire(path,1.37,g.silver,clasp,d=1)
            for k in range(1,24,2):
                g.orb(c(k/24),3.65-k*.058,g.silver,clasp,'metal',6,3)
            if j:
                for k in [9,15,21]:
                    x,y,z=c(k/24)
                    g.wire([(x,y,z),(x,y-18,z-3)],1.2,g.silver,clasp,d=1)
                    g.orb([x,y-24,z-4],[6,11,6],g.jade,clasp,'gem',7,4)
    orchid(g,[0,1011,-181],clasp,1.26,-1)
    setting(g,[0,964,-187],clasp,.59,0,180,1,True,False)

def embroider(g,surf,joints,front):
    # Coordinates are evaluated on the actual folded panel before skinning.
    def p(u,t,d=7):return surf(A(u),A(t),d)
    c=mix(g.silver,g.accent,.25)
    for s in (-1,1):
        def vine(t,dx=0):
            u=.09+.53*t+.095*np.sin(9*t)
            if not front: u=.08+.36*t+.061*np.sin(10*t)
            return p(s*(u+dx),.22+.64*t**.78,8)
        g.wire([vine(t) for t in np.linspace(0,1,58)],1.64,c,joints,d=1)
        for j,t in enumerate([.12,.22,.35,.54,.66,.80,.92]):
            sign=(-1)**j
            m=.095 if front else .064
            path=[(*vine(t+dt,sign*dx*m),r,1.25) for dt,dx,r in
                  [(-.05,0,.18),(-.028,.44,4.2),(.002,.71,5.3),(.028,.84,3),(.049,1,.12)]]
            g.tube(path,c,joints,'metal',6,2,ref=(0,1,0))
        for j,t in enumerate([.27,.61,.88]):
            pt=vine(t)
            flower(g,pt,15+5*j,joints,1 if front else -1)
