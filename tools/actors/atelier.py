"""Join Blender's evaluated surfaces to the existing rig before AO and GLB export."""
import os
from pathlib import Path
from loom import np, mix, color, unit, pi

def directory():
    default=Path(__file__).resolve().parents[2]/'art'/'moling'
    return Path(os.environ.get('ORCHID_MESH_DIR',default))

def attach(g):
    src=directory()/('detail.npz' if g.hd else 'field.npz')
    if not src.is_file(): raise FileNotFoundError(f'{src} missing. Run npm run character -- sculpt')
    with np.load(src,allow_pickle=False) as bundle:
        for i in range(len(bundle.files)//3):
            v,tri,info=[bundle[f'{k}{i}'] for k in ('v','f','m')]
            mat,kind,brightness,name=info
            if mat=='face':continue
            p,n,uv=np.split(v.astype(float),[3,6],axis=1)
            n=unit(n)
            y=p[:,1]
            u,t=uv.T
            if kind=='train':
                # Mirror the pleat on the other side, keeping the printed border on the outside.
                a=np.clip((944-y)/224,0,1); b=np.clip((685-y)/320,0,1)
                weights={'Waist':1-a,'Train':a-b,'Hem':b}
                c=mix('422b75','9262b7',np.clip(.26*t+.62*t**3+.085*np.cos(u*11+t*2),0,1))
                c=mix(c,'ddbded',np.clip((t-.83)*2.2,0,.5))
                c*=np.clip(1-.38*np.sin(3*pi*u+.55*np.sin(t*5))**2,.5,1)[:,None]
            else:
                a=np.clip((1505-y)/242,0,1)
                b=np.clip((1260-y)/211,0,1)
                weights={'Head':1-a,'Tresses':a-b,'Ends':b} if kind=='fall' else {'Head':np.ones_like(y)}
                crest=np.exp(-((y-1656-5*np.sin(.08*p[:,0]))/15)**2)
                c=mix(g.hair[0],g.hair[1],.5+.33*np.sin(t*pi))
                c=mix(c,g.hair[2],.1+.29*crest+.22*np.exp(-((u-.39)/.145)**2))
                c=mix(c,g.hair[3],.28*t*t)
                c*=float(brightness)*(.56+.52*np.sin(u*pi)**.65)[:,None]
            joints=np.zeros((len(v),4),np.uint8)
            w=np.zeros((len(v),4))
            for j,(key,value) in enumerate(weights.items()):
                joints[:,j]=g.bones[key][0]
                w[:,j]=value
            assert np.isfinite(c).all() and np.allclose(w.sum(axis=1),1) and w.min()>=0
            g.surfaces[str(mat)].append((p,n,c,joints,w,tri,uv))
        g.control_count=len(bundle.files)//3

def sculpt_head(g,head,face):
    """Sample the same editable quad face at both resolutions, keeping fine
    drawn details attached by projecting the depth change at the same XY."""
    from scipy.ndimage import map_coordinates
    from scipy.interpolate import LinearNDInterpolator
    from portrait import head_form
    from types import SimpleNamespace
    reference,_=head_form(SimpleNamespace(name='moling',hd=True,male=False))
    src=directory()/('detail.npz' if g.hd else 'field.npz')
    with np.load(src,allow_pickle=False) as controls:
        i,=[k for k in range(len(controls.files)//3) if controls[f'm{k}'][0]=='face']
        model=controls[f'v{i}'][:,:3].astype(float).reshape(reference.shape)
    delta=model-reference
    assert np.max(np.linalg.norm(delta,axis=-1))<18,'Face order changed or large edits require new landmark bindings'
    rows,cols=head.shape[:2]
    if not g.hd:
        v,u=np.meshgrid(np.linspace(0,len(reference)-1,rows),
                        np.arange(cols)*reference.shape[1]/cols,indexing='ij')
        delta=np.stack([map_coordinates(d,[v,u],order=1,mode='nearest') for d in np.moveaxis(delta,-1,0)],axis=-1)
    target=head+delta
    # Restrict the height field to the front hemisphere. Preserve the original
    # analytic eyelid curvature rather than flattening it to a coarse triangle.
    angle=2*pi*np.arange(cols)/cols
    front=np.cos(angle-.39*np.sin(angle))>.05
    def surface(points):
        p=points[:,front].reshape(-1,3)
        return LinearNDInterpolator(p[:,:2],p[:,2])
    rest,edited=surface(head),surface(target)
    def projected(x,y):
        extra=np.nan_to_num(edited(x,y)-rest(x,y))
        return face(x,y)+extra
    g.head_change=float(np.max(np.linalg.norm(delta,axis=-1)))
    return target,projected