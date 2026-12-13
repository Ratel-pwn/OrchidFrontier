"""Studio costume in the neutral stance. Raised piping follows each fabric patch."""
from form import *
from jeweler import setting,flask
from glove import sculpt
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
            g.ribbon(place(*q.T,4),.044+.064*r*sin(pi*t)**.5,tint,'metal',n=6)
        q=centre+np.outer(t*leng*.83,d)+np.outer(t*t*leng*.1,h)
        g.ribbon(place(*q.T,3),.044+.082*r*sin(pi*t)**1.3,'b089b0','metal',n=6)
    g.orb(place(x,y,5),r*.153,'fff4db','Head','metal',10,5)
def jacquard(g,at,start=0):
    def place(x,y,d=0):
        return at(start+np.arcsin(clip(x/width(y),-.94,.94)),y,d)
    width=Pchip([1170,1215,1268,1306,1345,1370,1406],[90,81,94,107,119,126,143])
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
            g.ribbon(place(*p.T,3.2),.08+1.1*sin(pi*t)**.64,'edd8d7' if sign>0 else 'bb99c2','metal',n=5)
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
        for o,w,c in [(0,2.7,'251c38'),(.011,1.39,pearl),(.088,.59,line)]:
            rail(g,at(start+(a+o)*s,1182+225*t,2.3+o*52),w,c)
        for k in range(14):
            x=s*(4+3.87*k)
            g.orb(place(x,1396-12*sin(k*.26),4),1.8 if k%3==0 else 1.14,pearl,'Head','metal',7,4)

def torso(g):
    with g.group('12_Neck'):
        g.loft([[1427,46,52,0,0],[1463,34,36,0,0],[1510,32.5,36,-3,0],[1541,39,42,2,0],[1571,46,49,-2,0]],
               lambda p,a,y:mix('ffddce','ae5e62',.57*clip((y-1475)/32,0,1)*clip(cos(a)*1.6,0,1)),'Head','skin',48)
    shape=A([[1085,104,84,-7],[1130,93,77,-5],[1187,86,70,-5],
          [1224,82,73,-3],[1268,94,82,3],[1306,107,94,11],[1345,119,104,19],
          [1370,126,100,18],[1406,141,87,6],[1436,146,68,-5],[1450,115,57,-4],[1472,43,41,-4]])
    fit=Pchip(shape[:,0],shape[:,1:])
    def at(a,y,d=0):
        r,h,z=np.moveaxis(fit(clip(y,1085,1472)),-1,0)
        dart=3.2*bell(y-1210,75)*sin(8*a+.03*y)
        x=(r+d+dart)*sin(a)
        return xyz(x,y,z+(h+d+dart)*cos(a)-6.7*bell(x,21)*bell(y-1358,32)*clip(cos(a),0,1))
    with g.group('13_Jacket'):
        u,t=grid(141,82);a=tau*u;y=1085+387*t
        p=at(a,y)
        p[:,:,1]-=17*clip((y-1435)/37,0,1)**1.7*bell(p[:,:,0],63)
        c=mix('2b2046','644589',.35+.34*bell(sin(a),.51)+.13*sin(14*a+.006*y)+.05*cos(29*a+.03*y))
        c=mix(c,'190f29',.48*bell(abs(sin(a))-.63,.115))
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
            z=43+13*f*f+clip(cos(a),0,1)**4*(22*f+28*f**3)
            return xyz((36+21*f*f+.65*cos(6*a))*sin(a),y,z*cos(a)-2)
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
        drop=Pchip([0,.092,.34,.49,.65,.81,.92,1],[1439,1426,1405,1391,1379,1376,1383,1358])
        def cape(a,t,d=0):
            o=abs(sin(a))
            front=clip(cos(a)*5,0,1)
            hem=drop(clip(o,0,1))
            h=1460-8*bell(o,.45)*front
            y=h*(1-t)+hem*t+10*sin(t*pi)*o
            r=40+(154+4*cos(6*a))*t+27*sin(pi*t)
            z=48+50*t+12*sin(pi*t)+20*o**2*t+front*(19+2*t)
            return xyz((r+d)*sin(a),y+d*.42,(z+d)*cos(a)-4)
        p=cape(a,t)
        c=mix('2e204c','604980',.26+.12*cos(8*a)+.21*t+.16*cos(t*6+11*a))
        g.add(p,c,'Head','satin',wrap=False,flip=True)
        for f,w,col in [(1,2.1,pearl),(.96,.93,line)]:
            rail(g,cape(a[0],f,1.2),w,col,(0,1,0))
        for s in (-1,1):
            for k in range(4):
                v=np.linspace(0,1,32)
                arc=.63+.119*k+.118*v
                rail(g,cape(s*arc,.99-.095*sin(pi*v),2.3),.87,'d8b5cc')
                mid=cape(s*(.69+.119*k),.89,2.4)
                g.orb(mid,1.74,pearl,'Head','metal',7,4)
                leaf(g,mid,mid+[6*s,5,1],mid+[5*s,11,-1],1.83)
            for k in [.369,1.113]:
                q=cape(s*k,1,4)
                stone(g,q,5.7,6.51,k*s)
                for j in [-1,1]:
                    tip=A([j*cos(k),.67,-j*s*sin(k)])
                    leaf(g,q,q+14*tip+[0,4,0],q+21*tip,3.32,line)
                    rail(g,curve([q,q+11*tip-[0,6,0],q+19*tip]),.82,pearl)
        pin=A([0.,1437.,117.])
        stone(g,pin,10.2,13)
        for s in (-1,1):
            def path(x,y,d=0):return xyz(x*s,y,117-abs(x)*.21+d)
            rail(g,curve([[0,1450,79],[4*s,1448,99],[9*s,1447,117],[24*s,1438,116],[16*s,1431,117],[11*s,1435,117]]),1.31,line)
            botanic(g,path,A([14,1439]),6.1)
        for s in (-1,1):
            rail(g,curve([(s*1.8,1459,59),(s*2,1452,76),(s*2,1448,95),(s*2,1444,103),(s*3,1443,113),(s*9,1444,118)]),1.32,'d4b5c9')
    for s in (-1,1):
        with g.group('17_Sleeves'+str(s)):
            u,t=grid(92,34)
            a=u*tau
            width=(1-.27*t-.54*t**8)*(1+.13*cos(8*a)*(1-t)**1.54)
            x=s*(151-19*t+61*sin(a)*width)
            z=71*width*cos(a)
            y=1296+129*t+(4*cos(8*a)-4*sin(a)+10*bell(sin(a),.23))*(1-t)**3
            p=xyz(x,y,z)
            c=mix('332057','77538f',.39+.19*cos(7*a+.8)+.14*t)
            g.add(p,c,'Head','brocade',wrap=False,flip=s<0,uv=xyz(.5+.48*sin(a),1-t))
            rail(g,p[0],1.92,pearl,(0,1,0))
            rail(g,p[2],.77,line,(0,1,0))
            for k in range(7):
                v=p[0,round(k*91/7)]
                g.orb(v-[0,1,0],[2.6,4.1,2.6],pearl,'Head','metal',7,4)
            q=p[1,1]+[0,2,3]
            stone(g,q,6,8)
            for side in (-1,1):
                tip=q+[side*27,6,-5]
                rail(g,curve([q+[side*5,1,1],q+[side*15,11,0],tip,tip+[side*4,-2,-.7]]),1.34,line)
                leaf(g,q+[side*6,0,1],q+[side*9,16,0],q+[side*20,17,0],3,pearl)
                leaf(g,q+[side*5,2,2],q+[side*5,11,1],q+[side*8,23,1],2.1,line)
                g.orb(tip,2.92,'9ba7e3','Head','gem')

def arms(g,s):
    def cuff(p):
        y=p[:,1]
        x0=215+(1168-y)*.477
        p[:,1]-=.421*(s*p[:,0]-x0)*bell(y-1155,59)
        return p
    with g.group('18_Arm'+str(s),cuff):
        g.loft([[1121,22,22,1,s*235],[1168,32,30,-2,s*216],[1205,34,35,-3,s*204],
           [1261,36,37,-1,s*175],[1291,35,36,0,s*158],[1320,29,30,0,s*146],[1350,23,25,-2,s*140]],g.skin,'Head','skin',30)
        form=[[986,19,22,14,s*299],[1013,21,25,11,s*288],[1032,22,26,10,s*281],
          [1081,31,31,6,s*256],[1123,35,36,2,s*235],[1141,37,37,1,s*226],[1168,36,36,0,s*215]]
        g.loft(form,g.glove,'Head','satin',28)
        for j in [1,5,6]:
            y,r,d,z,x=form[j]
            g.loft([[y-2,r+1,d+1,z,x+s],[y+1,r+3,d+2,z,x],[y+4,r+1,d+1,z,x-s]],pearl,'Head','metal',24,d=1)
        c=curve([[s*213,1163,41],[s*232,1153,36],[s*253,1139,27]])
        rail(g,c,1.08,line)
        def pos(x,y,d=0):
            return xyz(s*(x+223),y,39+d-.018*(x+(y-1154)*.38)**2)
        botanic(g,pos,A([0,1154]),12)
        for side in (-1,1):
            t=np.linspace(0,1,31)
            rail(g,pos(side*(8+19*t),1154+5*sin(t*8),2),1.05,pearl)
            leaf(g,pos(side*6,1153),pos(side*16,1151),pos(side*24,1146),2.1,line)
        # A short damask cuff follows the wrist axis. The pointed corners sit on
        # the outside of the glove rather than against the inner wrist.
        u,v=grid(94,18)
        def wrist(a,b,d=0):
            h=994+23*b+(8*bell(cos(a),.29)+2*cos(6*a))*b*b
            r=24.3+1.8*(1-b)**2+1.1*b+d
            return xyz(s*(296-.41*(h-995)+r*sin(a)),h-.35*r*sin(a),12+(r+2)*cos(a))
        a=tau*u
        g.add(wrist(a,v),mix('321f4e','805777',.39+.15*sin(a*8)+.24*v),'Head','satin',wrap=False,flip=s<0)
        for h in [0,1]:
            rail(g,wrist(a[0],h,.67),1.46,pearl,(0,1,0))
        for k in range(10):
            a=tau*k/10
            t=np.linspace(0,1,22)
            rail(g,wrist(a+tau*t/10,.31+.31*sin(pi*t),1.16),.89,line)
            g.orb(wrist(a,.28,1.75),1.83,'f2cca5','Head','metal',8,5)
        for a in [pi/2,0]:
            p=wrist(a,.62,2.1)
            g.orb(p,[4.2,6,4.2],'e9c0b4','Head','metal',9,6)
            g.orb(p+[s*2.65*sin(a),.45,2.65*cos(a)],[2.4,3.74,2.4],'825995','Head','gem',8,6)
    def hand(q):
        x,y,z=q.T.copy()
        # Neutral rotation exposes the thumb and the curved line of the knuckles.
        t=clip((850-y)/135,0,1)
        # Taper the distal phalanges around their own axes and relax the pinky.
        finger=np.argmin(abs(z[:,None]-A([3,21,42,63])),axis=1)
        reach=A([50,60,65,59])[finger]
        phase=clip((782-y)/reach,0,1)
        light=clip((767-y)/16,0,1)
        taper=light*(.063+.18*phase**2-.05*bell(phase-.74,.08))
        zc=A([8,24,41,58])[finger]+A([-7,-3,2,6])[finger]*phase
        xc=273-A([.86,.75,.64,.57])[finger]*np.interp(phase,[0,.48,.79,.967],[0,3,12,23])
        x+=(xc-x)*taper
        z+=(zc-z)*taper
        a=-.10-.19*t
        xx=(x-267)*cos(a)+(z-28)*sin(a)
        zz=-(x-267)*sin(a)+(z-28)*cos(a)
        h=Pchip([695,719,752,787,819,850,874],[377,366,348,332,309,291,286])
        tip=clip((781-y)/58,0,1)
        q[:,0]=s*(h(y)+xx*(.89-.038*t)-.19*tip*(z-34)+10.7*light*bell(z-3,10)+1.8*tip-3*light*bell(z-40,9))
        q[:,1]=1006+1.068*(y-850)+.16*xx+.95*tip*bell(z-36,13)
        q[:,2]=11+zz*(.86+.087*t)+6*tip-4.5*tip*bell(z-5,12)
        return q
    with g.group('19_Glove'+str(s),hand):
        p,f,n=sculpt(False,True)
        x,y,z=p.T
        c=mix('2b1a39','6e527c',.28+.24*clip(n[:,0],0,1)+.21*bell(y-780,12))
        for h,z0 in [(780,8),(779,24),(778,41),(782,58)]:
            c=mix(c,'ecb6bd',.62*bell(y-h,2.75)*bell(z-z0,1.65)*clip(n[:,0],0,1))
        c=mix(c,'301834',.32*bell(y-754,2.4)*clip(-n[:,0],0,1))
        c=mix(c,'261930',.32*clip((758-y)/14,0,1)+.18*bell(y-748,1.9))
        g.surfaces['satin'].append((p,n,c,None,None,f if s>0 else f[:,::-1],None))
def legs(g,s):
    cfg=cloth
    height=cfg['boot']
    with g.group('20_Leg'+str(s)):
        g.loft([[366,34,33,-2,s*42],[487,37,37,0,s*46],[562,41,43,11,s*48],[626,45,49,14,s*49],
            [684,47,50,6,s*51],[727,50,53,2,s*51],[803,54,60,0,s*55],[909,62,73,-9,s*62],
            [965,57,70,-8,s*59],[994,49,66,-8,s*52],[1025,32,62,-7,s*43]],g.skin,'Head','skin',34)
        for y in (834,868):
            g.loft([[y-3,59,68,-2,s*57],[y+3,59,68,-2,s*57]],ink,'Head','satin',24,1)
        g.wire([[s*57,828,66],[s*57,858,68],[s*57,914,67],[s*57,951,69]],1.5,pearl,'Head')
        for y in (834,868):
            setting(g,[s*57,y,67],'Head',.42,0,0,1,False,False)
    from boots import build_boot
    build_boot(g,s)
def tailor(g):
    torso(g)
    for s in (-1,1):
        arms(g,s)
        legs(g,s)
    from silks import train
    train(g)
