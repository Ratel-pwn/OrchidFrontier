"""Reproduce the first manual-art-direction pass on an unretouched Blender master."""
import numpy as np
def soften(objects,coords):
    def falloff(x,w):return np.exp(-(x/w)**2)
    for name,o in objects.items():
        if o.type!="MESH":continue
        k=o.data.shape_keys.key_blocks['Retouch']
        pos=coords(k.data)
        x,z,y=pos.T.copy()*1000
        z=-z
        r=np.abs(x)
        if name=='01_Cranium__skin':
            # Broaden the arc between cheek and jaw without moving the lips, eyes or chin tip.
            d=1.86*falloff(y-1553,14)*falloff(r-44,16)*falloff(z-32,39)
            d+=.63*falloff(y-1539,12)*falloff(r-35,13)*falloff(z-48,27)
            d*=np.clip((r-14)/10,0,1)*np.clip((1579-y)/11,0,1)
            pos[:,0]+=.001*np.sign(x)*d
            pos[:,1]-=.001*(.69*falloff(y-1557,12)*falloff(r-34,13)*falloff(z-59,16))
        elif name.startswith('02_Eye'):
            # Follow the gentle downward turn of the sketch near the nasal corner.
            pos[:,2]-=.001*.72*falloff(y-1596,6)*falloff(r-16,7)
        elif name.startswith('07_Curtains'):
            # Pull the temple wisps clear of the outside of the lids.
            pos[:,2]+=.001*2.28*falloff(y-1599,13)*falloff(r-48,13)*falloff(z-80,13)
        else:continue
        k.data.foreach_set('co',pos.ravel())
        o.data.update()
