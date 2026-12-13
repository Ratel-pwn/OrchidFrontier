"""In-place movement. Rotations are authored in local anatomical space."""
from loom import A,np,pi,sin,cos,tau

def rig(g):
    g.bone('Hips',[0,920,0])
    g.bone('Waist',[0,982,0],'Hips')
    g.bone('Chest',[0,1177,0],'Waist')
    g.bone('Head',[0,1454,4],'Chest')
    g.bone('Tresses',[0,1457,-108],'Head')
    g.bone('Ends',[0,1276,-174],'Tresses')
    g.bone('Apron',[0,920,-6],'Hips')
    g.bone('Train',[0,917,-128],'Hips')
    g.bone('Hem',[0,659,-242],'Train')
    for s in [-1,1]:
        q=str(s)
        g.bone('Arm'+q,[s*169,1359,-4],'Chest')
        g.bone('Elbow'+q,[s*228,1091,-3],'Arm'+q)
        g.bone('Wrist'+q,[s*264,858,24],'Elbow'+q)
        g.bone('Thigh'+q,[s*72,920,-8],'Hips')
        g.bone('Knee'+q,[s*82,507,10],'Thigh'+q)
        g.bone('Foot'+q,[s*88,123,0],'Knee'+q)
        g.bone('Sash'+q,[s*49,983,-139],'Waist')
        g.bone('Silk'+q,[s*193,784,-171],'Sash'+q)
    g.bone('Palm',[-271,785,33],'Wrist-1')
    g.bone('Vial',[-271,848,33],'Palm')

def rot(x=0,y=0,z=0):
    a,b,c=np.radians([x,y,z])*.5
    sx,sy,sz,sx0,sy0,sz0=sin(a),sin(b),sin(c),cos(a),cos(b),cos(c)
    return A([sx*sy0*sz0+sx0*sy*sz, sx0*sy*sz0-sx*sy0*sz,
              sx0*sy0*sz+sx*sy*sz0, sx0*sy0*sz0-sx*sy*sz])

def mul(p,q):
    return np.r_[p[3]*q[:3]+q[3]*p[:3]+np.cross(p[:3],q[:3]),p[3]*q[3]-p[:3]@q[:3]]

def animation(name):
    run,aim,inspect=[name==x for x in ('run','aim','inspect')]
    dur={'idle':4.8,'run':.72,'aim':2.6,'inspect':4.2}[name]
    times=np.linspace(0,1,29 if run else 33)
    frames=[]
    for time in times:
        t=time*tau
        beat=sin(t)
        wave=cos(t)
        lift=sin(t*2)
        sway=cos(t*2)
        data={}
        def pose(bone,*args):data[bone,'rotation']=rot(*args)
        def pos(bone,*args):data[bone,'translation']=A(args)/1000
        if run:
            # The support foot remains planted through toe-off, followed by a
            # short aerial phase. Compensation follows the sole's changing pivot.
            correction=(-14,1,1,-9,-15,-21,-26,-12,4,19,28,4,2,-7)
            pos('Hips',9*wave,886+31*sin(2*t-.88)+correction[round(28*time)%14],0)
            pose('Hips',0,-7*wave,2*beat)
            pose('Waist',8,10*wave,1.6*wave)
            pose('Chest',8+2*lift,9*wave,3*beat)
            pose('Head',-13-1.4*lift,-10*wave,-3*beat)
            pose('Train',21+3*lift,-7*beat,4*beat)
            pose('Hem',12+3*sway,7*beat,4*wave)
            pose('Tresses',15+4*lift,-9*wave,5*beat)
            pose('Ends',5+5*sway,8*beat,-5*wave)
        else:
            pos('Hips',-6+3*beat,917+1.7*lift,1.8*wave)
            pose('Hips',0,7+beat,1.2+.4*beat)
            pose('Waist',.7*lift,-3,1.25*beat-1.6)
            pose('Chest',-2-.8*lift,13 if aim else 5 if inspect else -7+beat,-1.5*wave)
            pose('Head',20+3*beat if inspect else 2+1.55*wave,
                 -28+4*beat if inspect else -17+beat if aim else 3+4*beat,5+wave if inspect else 1+1.8*wave)
            pose('Train',1.8+1.1*lift,1.7*beat,1.21*wave)
            pose('Hem',2.4*sway,2.6*wave,2*beat)
            pose('Tresses',6+1.7*lift-(15 if inspect else 0),4*beat+(12 if inspect else 0),4*wave)
            pose('Ends',4+2*sway,3*cos(t-.7),5*sin(t-.8))
        front=-6
        for s in [-1,1]:
            q=str(s)
            phase=(time+(.5 if s<0 else 0))%1
            if run:
                # Heel strike, compression, push-off, recovery and leg extension.
                key=[0,.1,.22,.36,.51,.66,.78,.9,1]
                thigh=np.interp(phase,key,[-29,-16,2,26,25,-7,-42,-45,-29])
                shin=np.interp(phase,key,[14,28,23,32,83,101,79,43,14])
                sole=np.interp(phase,key,[0,1,4,41,81,87,51,13,0])
                front=min(front,thigh-3)
                pose('Thigh'+q,thigh,2*s,-2*s)
                pose('Knee'+q,shin)
                pose('Foot'+q,sole-thigh-shin)
                pose('Arm'+q,1+35*cos(phase*tau),-s*4,6*s)
                pose('Elbow'+q,-64+12*sin(phase*tau),0,-5*s)
                pose('Wrist'+q,-6,-73 if s<0 else 11,3*s)
            else:
                pose('Thigh'+q,5*s-3.2,6*s-3,-1.1*s)
                pose('Knee'+q,5.7)
                pose('Foot'+q,-5*s-2.5)
                if s<0:
                    pose('Arm'+q,(-69 if aim else -39 if inspect else -17)+1.5*wave,
                         5 if aim else 8 if inspect else -1, -8 if not aim else 0)
                    pose('Elbow'+q,(-26 if aim else -102 if inspect else -64)+1.5*beat,
                         1 if aim else 4 if inspect else 0, 4+1*wave)
                    pose('Wrist'+q,(2 if aim else 40 if inspect else -11)+1.5*lift,-84,-2.1*wave)
                else:
                    pose('Arm'+q,12 if aim else 3+2*wave,0,14 if aim else 1.5+beat)
                    pose('Elbow'+q,-14+beat,-1,-4)
                    pose('Wrist'+q,-3+2*beat,6,3+1.8*wave)
            pose('Sash'+q,13+12*lift if run else 4+3*sin(t+s),6*wave,3*s+4*sin(t+s*.2))
            pose('Silk'+q,16+12*sway if run else 4+4*sin(t+s-1),9*beat,8*cos(t-s))
            pose('Drop'+q,8*lift if run else 2*beat,2*wave,7*beat if run else 3*sin(t+.3*s))
        pose('Apron',front,0,.5*beat)
        orientation=rot()
        for bone in ['Hips','Waist','Chest','Arm-1','Elbow-1','Wrist-1']:
            orientation=mul(orientation,data[bone,'rotation'])
        data['Palm','rotation']=orientation*A([-1,-1,-1,1])
        pos('Vial',0,58+4*lift+(29 if aim else 0),0)
        pose('Vial',6*wave,14*beat,3*sway)
        frames.append(data)
    tracks={k:(times,A([f[k] for f in frames])) for k in frames[0]}
    blinks={'run':[],'idle':[.314,.842],'aim':[.79],'inspect':[.175,.647]}[name]
    for q in ['-1','1']:
        keys=[(0,1)]
        for t in blinks:
            keys.extend([(t-.054/dur,1),(t-.014/dur,.30),(t,.012),(t+.032/dur,.012),(t+.049/dur,.30),(t+.099/dur,1)])
        keys.append((1,1))
        tracks['Blink'+q,'scale']=A([r[0] for r in keys]),A([[1,r[1],1] for r in keys])
        # Close the dark lash over the eye, then recess the iris into its socket.
        tracks['Blink'+q,'translation']=A([r[0] for r in keys]),A([
            [int(q)*39,88-3*(1-k),83-6*(1-k)**7] for _,k in keys])/1000
        tracks['Lid'+q,'scale']=A([r[0] for r in keys]),A([[.001+.999*(1-r[1])**3]*3 for r in keys])
    return name,dur,tracks

def clips():return [animation(name) for name in ['idle','run','aim','inspect']]
