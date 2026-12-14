"""Studio costume in the neutral stance. Raised piping follows each fabric patch."""
from form import *
from hands import glove
cloth=SPEC['dress']
pearl='f3d9de'
line='e3b6cc'
ink='271c42'
def rail(g,p,w=1.45,c=pearl,ref=(0,0,1),mat='metal'):
    g.wire(p,w,c,'Head',mat,n=5,d=1,ref=ref)
def mould(g,p,q,b=1):
    rail(g,curve(p,31),b,q)
def leaf(g,a,b,c,w,tint=pearl):
    p=curve([a,b,c],18)
    g.ribbon(p,.034+w*sin(np.linspace(0,pi,18))**.87,tint,'metal',depth=.32,n=6)
def blossom(g,p,r):
    for i in range(5):
        a=tau*i/5
        d=A([sin(a),cos(a),.03])
        side=A([cos(a),-sin(a),0])
        leaf(g,p,p+r*(d*.64+side*.12+[0,0,.1]),p+r*(d+side*.35+[0,0,.2]),r*.145)
    g.orb(p+[0,0,2],[r*.15,r*.15,1.9],'ba526a','Head','ruby',7,4)
def stone(g,p,rx,ry,angle=0):
    a=np.linspace(0,tau,37)
    u=xyz(cos(angle),0,-sin(angle));v=xyz(0,1,0);n=xyz(sin(angle),0,cos(angle))
    for r,d,w,c in [(1.27,0,1.55,'bea08e'),(1.13,.9,.92,pearl),(.98,1.6,.74,'644664')]:
        rail(g,p+u*np.outer(rx*r*cos(a),np.ones(3))+v*np.outer(ry*r*sin(a),np.ones(3))+d*n,w,c,n)
    b=np.linspace(-pi/2+.001,pi/2-.001,15)[:,None];a=np.arange(18)*tau/18
    pos=p+xyz(rx*sin(a)*cos(b),ry*sin(b),5.4*cos(a)*cos(b)+1)@A([u,v,n])
    c=mix('0a4a58','50d3c2',clip(.46-.67*sin(b)+.13*sin(a*4),0,1))
    g.add(pos,c,'Head','gem',cap=True)
    g.orb(p+5.92*n+ry*.27*v-rx*.27*u,[rx*.15,ry*.19,.8],'fffce6','Head','light',10,6)
    for side in (-1,1):g.orb(p+(ry*1.28+2)*v*side,2.6,pearl,'Head','metal')
def botanic(g,place,centre,r,n=5,tint=pearl):
    # Each petal turns back around a raised vein like the metal work in the drawing.
    x,y=centre
    for i in range(n):
        a=i*tau/n+.14
        d=A([sin(a),cos(a)])
        h=A([d[1],-d[0]])
        t=np.linspace(0,1,21)
        leng=r*(1+.26*sin(a*2+1))
        for side in (-1,1):
            q=centre+np.outer(t*leng,d)+np.outer((.18*side*sin(t*pi)+.17*t*t)*leng,h)
            g.ribbon(place(*q.T,4),.044+.075*r*sin(pi*t)**.5,tint,'metal',n=6)
        q=centre+np.outer(t*leng*.83,d)+np.outer(t*t*leng*.1,h)
        g.ribbon(place(*q.T,3),.044+.096*r*sin(pi*t)**1.3,'b089b0','metal',n=6)
    g.orb(place(x,y,5),r*.153,'fff4db','Head','metal',10,5)
def jacquard(g,at,start=0):
    def place(x,y,d=0):
        return at(start+np.arcsin(clip(x/width(y),-.94,.94)),y,d)
    width=Pchip([1170,1215,1268,1306,1345,1370,1406],[80,76,83,92,105,116,138])
    def stalk(rows,r=.99,c='ecd4db'):
        q=curve(rows,64)
        g.ribbon(place(*q.T,2),r*(.12+.92*sin(np.linspace(0,pi,64))**.47),c,'metal',n=6)
    stalk([(-47,1182),(-34,1209),(-8,1258),(12,1298),(30,1327),(22,1351),(5,1365),(11,1379)],1.3)
    stalk([(11,1298),(34,1321),(53,1332),(58,1347),(49,1354),(43,1347),(48,1344)],1.2)
    stalk([(28,1322),(20,1347),(9,1351),(2,1347),(5,1341),(12,1346)],1.07)
    stalk([(-7,1256),(-16,1235),(-41,1223),(-55,1231),(-47,1245),(-39,1237),(-45,1233)],1.21)
    stalk([(-49,1189),(-30,1199),(-8,1208),(14,1211),(28,1201),(21,1196),(16,1200)],1.08)
    stalk([(13,1210),(31,1232),(45,1249),(41,1256),(34,1251),(41,1248)],1.13)
    for side in [-1,1]:
        stalk([(0,1384),(18*side,1373),(41*side,1371),(49*side,1383),(41*side,1391),(35*side,1383)],1.61)
        stalk([(0,1381),(12*side,1397),(27*side,1394),(31*side,1387)],1.17)
    for a,b in [((-20,1230),(-47,1267)),((-12,1248),(-31,1269)),((16,1304),(8,1328)),((32,1321),(53,1313)),((32,1329),(51,1341)),((16,1210),(47,1216)),((0,1208),(-11,1225)),((-34,1204),(-29,1221)),((32,1236),(28,1250)),((-20,1374),(-41,1367)),((3,1363),(-10,1354))]:
        d=A(b)-a
        t=np.linspace(0,1,22)
        for sign in (1,-1):
            p=a+np.outer(t,d)+np.outer(.15*sign*sin(pi*t),[-d[1],d[0]])
            g.ribbon(place(*p.T,3.2),.08+1.3*sin(pi*t)**.64,'edd8d7' if sign>0 else 'bb99c2','metal',n=5)
    for side in (-1,1):
        for k in range(3):
            j=side*(14+k*12)
            botanic(g,place,A([j,1389-3*k+2*side]),7-.76*k,4)
    botanic(g,place,A([3,1292]),29,5)
    botanic(g,place,A([-15,1384]),14,5)
    botanic(g,place,A([29,1210]),11,5)
    for s in (-1,1):
        t=np.linspace(0,1,81)
        a=Pchip([0,.27,.66,1],[.56,.61,.667,.48])(t)
        for o,w,c in [(0,2.7,'251c38'),(.011,1.32,pearl),(.066,.58,line)]:
            rail(g,at(start+(a+o)*s,1197+210*t,2.3+o*52),w,c)
        for k in range(14):
            x=s*(4+3.87*k)
            g.orb(place(x,1396-12*sin(k*.26),4),1.8 if k%3==0 else 1.14,pearl,'Head','metal',7,4)

def torso(g):
    with g.group('12_Neck'):
        g.loft([[1427,46,52,0,0],[1463,34,36,0,0],[1510,32.5,36,-3,0],[1541,39,42,2,0],[1571,46,49,-2,0]],
               lambda p,a,y:mix('ffddce','ae5e62',.57*clip((y-1475)/32,0,1)*clip(cos(a)*1.6,0,1)),'Head','skin',48)
    # Waist, lower ribs, bust, sternum and trapezius. Front and back depths
    # are independent so the neck can sit behind the rib cage in profile.
    shape=A([[1085,100,-85,91],[1138,87,-73,90],[1188,79,-65,93],
             [1213,78,-66,96],[1255,84,-74,100],[1291,91,-83,103],
             [1317,95,-91,110],[1342,105,-95,117],[1363,112,-97,113],
             [1387,125,-96,89],[1408,139,-87,68],[1436,137,-71,47],
             [1452,100,-54,40],[1472,37,-40,35]])
    fit=Pchip(shape[:,0],shape[:,1:])
    def at(a,y,d=0):
        r,back,front=np.moveaxis(fit(clip(y,1085,1472)),-1,0)
        dart=1.45*bell(y-1210,65)*sin(9*a+.038*y)
        pleat=bell(y-1242,43)*bell(abs(sin(a))-.87,.26)
        bias=(y-1218)*.26+5.2*cos(a)+.7*sin(3*a)
        dart+=pleat*(1.68*sin(bias)+.66*sin(bias*2+.6))
        dart+=1.12*bell(y-1300-11*cos(5*a),7)*bell(abs(sin(a))-.74,.18)
        dart-=1.26*bell(y-1294-10*cos(5*a),5)*bell(abs(sin(a))-.74,.18)
        dart+=.59*sin(13*a+1.54*sin(y*.05))*bell(y-1364,47)
        x=(r+d+dart)*sin(a)
        v=cos(a)
        z=.5*(front+back)+(.5*(front-back)+d+dart)*v
        # Shape both princess panels and the centre seam as continuous cloth.
        z+=clip(v,0,1)*(bell(y-1345,38)*(18*bell(abs(x)-49,32)-5.25*bell(x,16))
                         -2.1*bell(y-1291+abs(x)*.14,9)*bell(abs(x)-47,36))
        z+=clip(-v,0,1)*(4*bell(x,17)-3.6*bell(abs(x)-54,29))*bell(y-1373,53)
        return xyz(x,y,z)
    with g.group('13_Jacket'):
        u,t=grid(167,132);a=tau*u;y=1085+387*t
        p=at(a,y)
        p[:,:,1]-=17*clip((y-1435)/37,0,1)**1.7*bell(p[:,:,0],63)
        p[:,:,1]-=16.2*clip((y-1400)/45,0,1)**2*bell(abs(p[:,:,0])-118,58)
        c=mix('2b2046','644589',.35+.34*bell(sin(a),.51)+.13*sin(14*a+.006*y)+.05*cos(29*a+.03*y))
        c=mix(c,'190f29',.61*bell(abs(sin(a))-.63,.104))
        c=mix(c,'20152f',.48*bell(y-1220,20)+.31*bell(y-1293,15)*clip(cos(a),0,1))
        c=mix(c,'80629c',.29*bell(y-1344,23)*bell(abs(sin(a))-.41,.23)*clip(cos(a),0,1))
        c=mix(c,'1b0e2f',.31*bell(y-1292-8*cos(5*a),4.9)*bell(abs(sin(a))-.7,.27)
              +.26*bell(y-1248-13*sin(4*a),5.9)*bell(abs(sin(a))-.87,.26)
              +.26*bell(y-1218+12*cos(3*a),6.4))
        c=mix(c,'8a6da7',.15*bell(y-1305-7*cos(5*a),6)*bell(abs(sin(a))-.74,.19))
        g.add(p,c,'Head','satin',wrap=False)
    with g.group('14_Jacket_inlay'):
        jacquard(g,at)
        jacquard(g,at,pi)
    with g.group('15_Collar'):
        u,t=grid(187,35);a=(u-.5)*tau
        def neck(a,t):
            gap=exp(-(abs(a)/.31)**.9)
            y=1439+(58-34*gap-4*cos(a))*t
            f=clip((1479-y)/40,0,1)
            z=40+12*f*f+2.8*clip(cos(a),0,1)**4*f
            return xyz((37+17*f*f+.65*cos(6*a))*sin(a),y,z*cos(a)-3)
        p=neck(a,t)
        g.add(p,mix('261739','503977',.35+.17*cos(5*a)+t*.17),'Head','satin',wrap=False)
        for k,w,c in [(-1,1.58,pearl),(-3,.78,line)]:
            rail(g,p[k],w,c,(0,1,.2))
        for s in (-1,1):
            t=np.linspace(0,1,37)
            rail(g,neck(s*(.031+.026*t),t)+[0,0,1.3],1.44,pearl)
            for start in [.49,.69]:
                v=np.linspace(0,1,30)
                rail(g,neck(s*(.17+.47*sin(pi*v*.74)),start+.23*v)+[0,0,1.8],.83,pearl)
    with g.group('16_Capelet'):
        # High fastening at the sternum, falling catenary over both shoulders.
        u,t=grid(225,52);a=(u-.5)*tau
        drop=Pchip([0,.092,.34,.49,.65,.81,.92,1],[1439,1426,1404,1392,1380,1378,1383,1350])
        def cape(a,t,d=0):
            o=abs(sin(a))
            front=clip(cos(a)*5,0,1)
            hem=drop(clip(o,0,1))
            h=1461-5*bell(o,.45)*front
            y=h+(hem-h)*t**(1+.47*o)+2.7*sin(t*pi)*o
            y+=3.36*sin(pi*t)*bell(o-.64,.187)-1.35*t**2*sin(12*a+.4)
            r=38+(151+2*cos(6*a))*t+32*sin(pi*t)
            grain=(.41*cos(9*a+3*t)+.63*cos(14*a-1.6*t))*(.7+2.9*t*t)*o
            r+=grain
            # Roll the cape around the actual shoulder volume. The fastening
            # lies on the sternum, not at the forward extent of the bodice.
            z=46+17*t+(80*o**1.12+9*bell(o-.68,.25))*t+22*sin(pi*t)*o+grain
            z+=12*t*(1-front)
            return xyz((r+d)*sin(a),y+d*.42,(z+d)*cos(a)-5-17*o*t)
        p=cape(a,t)
        c=mix('2e204c','604980',.26+.12*cos(8*a)+.21*t+.16*cos(t*6+11*a))
        c=mix(c,'846197',.35*bell(abs(sin(a))-.99,.10)*bell(t-.61,.24))
        c=mix(c,'1e152c',.49*bell(t-.964,.034)+.36*bell(t,.19)+.26*bell(cos(14*a-1.6*t)+1,.3)*t**1.6)
        c=mix(c,'a081ae',.19*bell(t-.65,.16)*bell(abs(sin(a))-.88,.18))
        g.add(p,c,'Head','satin',wrap=False,flip=True)
        # A folded facing gives the cape a rim when viewed from underneath.
        g.add(np.stack([p[-1],cape(a[0],.988,-2.8)]),'291939','Head','satin',wrap=False,flip=True)
        for f,w,col in [(1,1.89,pearl),(.957,.77,line)]:
            rail(g,cape(a[0],f,1.2),w,col,(0,1,0))
        for s in (-1,1):
            # The small branches are embroidered on the cape. Curve their tips
            # back onto the surface so the design reads at grazing angles.
            from embroidery import stitch
            for k in range(3):
                v=np.linspace(0,1,33)
                a0=.607+.155*k
                arc=a0+.151*v
                rail(g,cape(s*arc,.98-.048*sin(pi*v),1.9),.68,'c399af')
                mid=cape(s*(a0+.075),.907,2.1)
                g.orb(mid,1.59,pearl,'Head','metal',8,4)
                for side in (-1,1):
                    stitch(g,cape(s*(a0+.075+.039*v*side),.909-.12*v+.067*v*v,1.85),1.47,'edd5df')
                stitch(g,cape(s*(a0+.075+.018*sin(v*pi)),.906-.119*v,1.7),1.49,'f8dfde')
            for k in [.369,1.113,pi*.5]:
                q=cape(s*k,1,4)
                if k>1.5:q=cape(s*k,.90,5)
                stone(g,q,7.8 if k>1.5 else 5.7,10.1 if k>1.5 else 6.51,k*s)
                for j in [-1,1]:
                    tip=A([j*cos(k),.67,-j*s*sin(k)])
                    leaf(g,q,q+14*tip+[0,4,0],q+21*tip,3.32,line)
                    rail(g,curve([q,q+11*tip-[0,6,0],q+19*tip]),.82,pearl)
        pin=A([0.,1437.,65.])
        stone(g,pin,10.2,13)
        for s in (-1,1):
            def path(x,y,d=0):return xyz(x*s,y,63-abs(x)*.12+d)
            botanic(g,path,A([14,1438]),6.1)
            rail(g,curve([[0,1453,46],[4*s,1449,50],[12*s,1445,55],[22*s,1438,56],
                          [17*s,1432,58],[12*s,1434,58]]),1.17,line)
            rail(g,curve([(s*1.8,1459,42),(s*2,1452,47),(s*2,1447,54),(s*6,1441,59)]),1.32,'d4b5c9')
    for s in (-1,1):
        with g.group('17_Sleeves'+str(s)):
            u,t=grid(92,34)
            a=u*tau
            sweep=8*a+.63*sin(3*a+1.23*t)+.58*t
            fold=cos(sweep)-.23*cos(sweep*2)+.13*cos(13*a-1.4*t)
            width=(1-.4*t-.47*t**6)*(1+.097*fold*(1-t)**1.32+.014*sin(18*a+3*t)*(1-t))
            x=s*(140-18*t+58*sin(a)*width)
            z=-22+68*width*cos(a)
            y=1290+122*t+(4.08*cos(sweep)+4.7*sin(a)+7.2*bell(sin(a),.23)+2.2*cos(3*a))*(1-t)**3
            p=xyz(x,y,z)
            c=mix('291a43','8661a6',clip(.38+.26*fold+.11*sin(3*a+2*t)+.08*t,0,1))
            c=mix(c,'1d122d',.59*bell(t-.72+.075*cos(5*a),.155)+.45*bell(t-.067,.055))
            c=mix(c,'b289bf',.16*bell(t-.24,.144)*bell(cos(sweep)-.78,.32))
            g.add(p,c,'Head','brocade',wrap=False,flip=s<0,uv=xyz(.5+.48*sin(a),1-t))
            # A darker return under the open edge keeps the far rim in shade.
            turned=p[0].copy()
            turned[:,0]=turned[:,0]*.76+s*140*.24
            turned[:,2]=turned[:,2]*.76-22*.24
            turned[:,1]+=4.6
            g.add(np.stack([turned,p[0]]),'241632','Head','satin',wrap=False,flip=s<0)
            rail(g,p[0],1.57,pearl,(0,1,0))
            rail(g,p[1],.61,line,(0,1,0))
            for k in range(7):
                v=p[0,round(k*91/7)]
                g.orb(v-[0,1,0],[1.85,2.87,1.85],pearl,'Head','metal',7,4)
            # Both flowers and their return strokes follow the pleated cuff.
            from scipy.ndimage import map_coordinates
            for index,angle in [(0,0),(23,s*pi/2),(46,pi)]:
                def decoration(x,h,d=1.6):
                    ia,ih=np.broadcast_arrays(index+x,h)
                    path=np.stack([map_coordinates(v,[ih.ravel(),(ia%91).ravel()],order=1) for v in p.transpose(2,0,1)],axis=-1)
                    path=path.reshape(ia.shape+(3,))
                    return path+d*xyz(s*sin(ia*tau/91),.34,cos(ia*tau/91))
                stone(g,decoration(0,3,1.92),4.85,6.93,angle)
                v=np.linspace(0,1,36)
                for sign in (-1,1):
                    rail(g,decoration(sign*(1.2+6.1*v),2.65+1.8*sin(pi*v)),.71,'dfb2c4')
                    stitch(g,decoration(sign*(1.28+4.4*v),3+3.2*v+1.34*sin(pi*v)),2.15,'ecc9d1')
                    stitch(g,decoration(sign*(.41+1.08*sin(pi*v)),4.6+3.5*v),1.3,'f4d6cb')
                    for i in range(3):
                        g.orb(decoration(sign*(4.9+i*.92),4.9+1.1*cos(i)),1.53-.27*i,'efc9b9','Head','metal',7,5)

def arms(g,s):
    from anatomy import make_arm,make_gauntlet,arm_point
    with g.group('18_Arm'+str(s)):
        make_arm(g,s)
        make_gauntlet(g,s)
        # A short damask cuff follows the wrist axis. The pointed corners sit on
        # the outside of the glove rather than against the inner wrist.
        u,v=grid(94,18)
        def wrist(a,b,d=0):
            h=991+19*b+(5.5*bell(cos(a),.29)+1.42*cos(6*a))*b*b+8*sin(a)
            return arm_point(s,a,h,3.85+1.45*(1-b)**2+.47*b+d)
        a=tau*u
        g.add(wrist(a,v),mix('321f4e','805777',.39+.15*sin(a*8)+.24*v),'Head','satin',wrap=False,flip=s<0)
        for h in [0,1]:
            rail(g,wrist(a[0],h,.67),1.26,pearl,(0,1,0))
            g.add(np.stack([wrist(a[0],h),wrist(a[0],h,-5.35)]),
                  '432348','Head','satin',wrap=False,flip=(h==0)==(s>0))
        for k in range(10):
            a=tau*k/10
            t=np.linspace(0,1,22)
            rail(g,wrist(a+tau*t/10,.31+.31*sin(pi*t),1.16),.89,line)
            g.orb(wrist(a,.28,1.75),1.83,'f2cca5','Head','metal',8,5)
        for a in [pi/2,0]:
            p=wrist(a,.62,2.1)
            g.orb(p,[4.2,6,4.2],'e9c0b4','Head','metal',9,6)
            g.orb(p+[s*2.65*sin(a),.45,2.65*cos(a)],[2.4,3.74,2.4],'825995','Head','gem',8,6)
        g.orb(wrist(pi/2,-.14,1.23),[2.12,3.4,2.12],'f6d1a4','Head','metal',11,6)
    with g.group('19_Glove'+str(s)):
        glove(g,s)

def legs(g,s):
    from anatomy import make_leg
    with g.group('20_Leg'+str(s)):
        make_leg(g,s)
    from boots import build_boot
    build_boot(g,s)
def tailor(g):
    torso(g)
    for s in (-1,1):
        arms(g,s)
        legs(g,s)
    from silks import train
    train(g)
