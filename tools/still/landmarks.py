"""Measure the exported study in model space, including the buried earring hook."""
import json,struct,numpy as np
def parts(path):
    b=path.read_bytes()
    size=struct.unpack_from('<I',b,12)[0]
    doc=json.loads(b[20:20+size])
    def read(k):
        a=doc['accessors'][k]
        v=doc['bufferViews'][a['bufferView']]
        n=3 if a['type']=='VEC3' else 1
        return np.frombuffer(b,dtype={5126:'f',5123:'H',5125:'I'}[a['componentType']],offset=28+size+v['byteOffset'],count=a['count']*n).reshape(-1,3)
    return {o['name']:(read(o['primitives'][0]['attributes']['POSITION']).astype(float)*1000,read(o['primitives'][0]['indices'])) for o in doc['meshes']}
def intersects(segments,tri):
    # Segment / triangle intersection in the exported file, independent of the authoring anchors.
    a,b,c=tri.transpose(1,0,2)
    ab,ac=b-a,c-a
    def dot(x,y):return np.einsum('...i,...i->...',x,y)
    hits=[]
    for p,q in segments:
        d=q-p
        r=np.cross(d,ac)
        det=dot(ab,r)
        ok=abs(det)>1.e-9
        denom=np.where(ok,det,1.)
        v=p-a
        u=dot(v,r)/denom
        h=np.cross(v,ab)
        w=dot(d,h)/denom
        t=dot(ac,h)/denom
        hit=ok&(u>=0)&(w>=0)&(u+w<=1)&(t>=0)&(t<=1)
        if np.any(hit):hits.append(p+t[hit][0]*d)
    return hits
def earring(d,s):
    ear,tri=d[f'03_Ear{s}__skin']
    hoop,idx=d[f'05_Garnet{s}__metal']
    # The first piece of the metal assembly is the continuous hook, 12 points per ring.
    hook=hoop[:44*12].reshape(44,12,3).mean(axis=1)
    # The upper ear is not an acceptable contact for a drop earring.
    lobes=ear[tri]
    limit=ear[:,1].min()+np.ptp(ear[:,1])*.26
    lobes=lobes[lobes[:,:,1].max(axis=1)<=limit]
    hits=intersects(np.stack([hook[:-1],hook[1:]],axis=1),lobes)
    return {'side':s,'hook_through_lobe':bool(hits),'crossings_mm':np.round(hits,3).tolist()}
def widths(d):
    head=np.vstack([p for name,(p,idx) in d.items() if name[:2] in ('01','03','06','07','08','10','11')])
    s=55/(38.3*.751)
    return {y:round(float(np.ptp(head[abs(head[:,1]-y)<1.15,0])*s),1) for y in [1656,1620,1595]}
def eyelid(d,s=1):
    # First row of the white patch follows the lower lid from the tear duct to the outer corner.
    p=d[f'02_Eye{s}__ink'][0][:77,:2]*[s,1]
    angles=np.degrees(np.arctan2(*np.diff(p,axis=0).T[::-1]))
    x=(p[1:,0]+p[:-1,0])*.5
    window=(x>29)&(x<43)
    theta=angles[window];x=x[window]
    before,after=np.median(theta[:5]),np.median(theta[-5:])
    arc=(theta>before+.1*(after-before))&(theta<before+.9*(after-before))
    i=np.argmin(abs(theta-(before+after)*.5))
    return {'x_mm':round(float(x[i]),2),'slope_in_degrees':np.round([before,after],2).tolist(),
        'turn_span_mm':round(float(np.ptp(x[arc])) if np.any(arc) else 0,3),
        'peak_step_degrees':round(float(np.max(abs(np.diff(theta)))),2)}

def sole(d,s):
    p=np.vstack([q for n,(q,_) in d.items() if n.startswith(f'21_Boot{s}__')])
    p=p[p[:,1]<155]*[s,1,1]
    heel,fore=p[p[:,2]<0],p[p[:,2]>64]
    return dict(side=s,span_mm=round(float(np.ptp(p[:,2])),2),
        front_y_mm=round(float(fore[:,1].min()),3),heel_y_mm=round(float(heel[:,1].min()),3),
        inner_edge_mm=round(float(p[:,0].min()),2),outside_mm=round(float(p[:,0].max()),2))

def vault(d):
    head=d['01_Cranium__skin'][0]
    hair=np.vstack([q for n,(q,_) in d.items() if n[:2] in ('06','07','08','10','11')])
    cuts=[]
    for y in (1620,1640,1660):
        def band(p):return p[abs(p[:,1]-y)<2.2][:,[0,2]]
        def oval(p):
            x,z=band(p).T
            return np.abs(x)/np.max(abs(x)),2*(z-z.min())/np.ptp(z)-1
        x,z=oval(head)
        u,v=oval(hair)
        cuts.append(dict(y=y,hair_diagonal=round(float(np.max(np.hypot(u,v))),3),
            front_fraction=round(float(np.max(x[z>.76])),3),
            back_fraction=round(float(np.max(x[z<-.76])),3)))
    return cuts
def section(mesh,height):
    """Intersect triangles with a horizontal plane, independent of ring spacing."""
    points,indices=mesh
    tri=points[indices]
    y=tri[:,:,1]
    tri=tri[(y.min(axis=1)<=height)&(y.max(axis=1)>height)]
    a,b=tri.reshape(-1,3),np.roll(tri,-1,axis=1).reshape(-1,3)
    crossed=(a[:,1]<=height)&(b[:,1]>height)
    a,b=a[crossed],b[crossed]
    if not len(a):raise ValueError(f'Empty section at {height} mm')
    return a+(b-a)*((height-a[:,1])/(b[:,1]-a[:,1]))[:,None]

def face_profile(scene):
    """Side silhouette of the exported surfaces, not the guide curves."""
    def depths(key,levels):
        return np.array([section(scene[key],y)[:,2].max() for y in levels])
    bridge=depths('01_Cranium__skin',range(1594,1569,-2))
    # Include the actual depth of the lip relief. Separate it from the
    # painted line at the seam and from the highlights on the nose.
    upper,lower=depths('04_Lips__ink',[1548,1542])
    base=depths('01_Cranium__skin',[1553])[0]
    fall=depths('07_Curtains__locks',range(1680,1599,-5))
    return dict(bridge_min_slope_change=round(float(np.min(np.diff(bridge,n=2))/2),3),
                upper_to_lower_mm=round(float(upper-lower),2),
                upper_to_philtrum_mm=round(float(upper-base),2),
                fringe_peak_height_mm=int(1680-5*np.argmax(fall)),
                fringe_max_slope=round(float(np.max(np.diff(fall))/5),3))

def face_checks(d):
    flags=[]
    if d['bridge_min_slope_change']<-.045:flags.append('nasal bridge')
    if not (2<d['upper_to_lower_mm']<5.5 and 0<d['upper_to_philtrum_mm']<2.8):
        flags.append('lip relief')
    if d['fringe_max_slope']>1.35 or not 1600<=d['fringe_peak_height_mm']<=1620:
        flags.append('fringe arc')
    return flags

def articulation(scene,side):
    arm=scene[f'18_Arm{side}__skin']
    leg=scene[f'20_Leg{side}__skin']
    def measure(mesh,y):
        p=section(mesh,y)
        return [round(float(k),2) for k in (np.ptp(p[:,0]),np.ptp(p[:,2]),p[:,2].max())]
    return dict(side=side,upper=measure(arm,1280),elbow=measure(arm,1221),
                forearm=measure(arm,1184),thigh=measure(leg,788),
                knee=measure(leg,619),calf=measure(leg,507))

def profile(scene):
    jacket=scene['13_Jacket__satin']
    return {str(y):round(float(section(jacket,y)[:,2].max()),2) for y in (1436,1344,1273,1210)}

def body_checks(d):
    flags=[]
    for row in d['limbs']:
        upper,elbow,forearm,thigh,knee,calf=[row[k] for k in ('upper','elbow','forearm','thigh','knee','calf')]
        if not (42<elbow[0]<51 and elbow[0]+4<min(upper[0],forearm[0]) and
                elbow[1]+2<min(upper[1],forearm[1])):
            flags.append('elbow '+str(row['side']))
        if not (59<knee[0]<70 and knee[0]+11<min(thigh[0],calf[0]) and knee[2]>calf[2]+10):
            flags.append('knee '+str(row['side']))
    p=d['jacket_front_mm']
    if not (39<p['1436']<57 and 116<p['1344']<131 and 95<p['1273']<110 and 90<p['1210']<103):
        flags.append('jacket profile')
    return flags

def body_measurements(scene):
    return dict(limbs=[articulation(scene,s) for s in (-1,1)],jacket_front_mm=profile(scene))

def compare(out):
    old,new=parts(out/'before.glb'),parts(out/'study.glb')
    from fitcheck import evaluate
    report,issues=evaluate(new)
    return dict(fit=report,fit_issues=issues,face_profile=face_profile(new),
                body={'current':body_measurements(new),'previous':body_measurements(old)},
                hooks=[earring(new,s) for s in (-1,1)],eye=eyelid(new),eye_mirrored=eyelid(new,-1),previous_eye=eyelid(old),
                hair_span_px={'previous':widths(old),'current':widths(new)},
                vault={'previous':vault(old),'current':vault(new)},
                boots={'previous':[sole(old,s) for s in (-1,1)],'current':[sole(new,s) for s in (-1,1)]})
if __name__=='__main__':
    from pathlib import Path
    print(json.dumps(compare(Path('output/still'))))
