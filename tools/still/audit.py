"""Measure the outline from the rendered alpha mask at registered portrait coordinates."""
import json,numpy as np,hashlib
from pathlib import Path
from PIL import Image
root=Path(__file__).resolve().parents[2]
art=root/'art/moling'
out=root/'output/still'
def audit():
    cfg=json.loads((art/'still/study.json').read_text(encoding='utf8'))
    face=cfg['ref']['face']
    source=root/face['file']
    img=np.asarray(Image.open(source).convert('RGB'))
    x=face['centres'][0]
    rows=json.loads((out/'jaw.json').read_text())
    y0=face['chin']
    def trace(y,s):
        # The inner border is unoccluded at the mouth and below it. Ignore earring and hair.
        start=int(min(45,(y0-y)*.78))
        for i in range(start,102):
            if img[y,x+s*i,1]<128:return i
        raise ValueError('Cannot trace reference, check registration')
    widths=[]
    for y,r,_ in rows:
        if face['mouth']<=y<=y0-3:
            left,right=trace(y,-1),trace(y,1)
            widths.append(dict(row=y,left=left,right=right,half_width=r,delta_px=round(r-(left+right)*.5,2)))
    edge=next(i for i,(y,w,_) in enumerate(rows) if not w)
    chin=[rows[edge-1][0],rows[edge][0]]
    stats=json.loads((out/'study.json').read_text())
    master=json.loads((out/'master.json').read_text())
    assert master['meshes']==len(stats)
    assert master['vertices']==sum(v['vertices'] for v in stats.values())
    original=art/'still/adjust.npz'
    least=0.
    with np.load(out/'retouch.npz',allow_pickle=False) as echoed:
        ref=dict(np.load(original,allow_pickle=False)) if original.exists() else {}
        assert set(echoed.files)==set(ref)
        for name,v in ref.items():
            if name.endswith('_topology'):
                assert str(echoed[name])==str(v)
            else:
                err=np.max(abs(echoed[name]-v))
                least=max(float(err),least)
                assert err<.00025,(name,err)
    from landmarks import compare,body_checks,face_checks
    extra=compare(out)
    if not all(h['hook_through_lobe'] for h in extra['hooks']):
        raise ValueError('The hook must pass through its earlobe')
    flags=body_checks(extra['body']['current'])+extra['fit_issues']
    flags.extend(face_checks(extra['face_profile']))
    for side in ('eye','eye_mirrored'):
        angle=extra[side]['slope_in_degrees']
        if not 19<=angle[1]-angle[0]<=52 or abs(angle[0])>9:flags.append('outer eyelid '+side)
        if not 3<extra[side]['turn_span_mm']<8.5 or extra[side]['peak_step_degrees']>5:flags.append('lower lid blend '+side)
    if not 311<=extra['hair_span_px']['current'][1595]<=350:flags.append('head width')
    if any(r['hair_diagonal']>1.12 for r in extra['vault']['current']):flags.append('hair corner')
    if any(abs(r['span_mm']-202)>4 or r['inner_edge_mm']<.25 for r in extra['boots']['current']):flags.append('shoe fit')
    if chin[1]<y0-2 or chin[0]>y0+2:flags.append('chin')
    if any(v['delta_px'] < -2 or v['delta_px']>4 for v in widths):flags.append('jaw contour')
    report=dict(**extra,model_sha256=hashlib.sha256((out/'study.glb').read_bytes()).hexdigest(),reference_sha256=hashlib.sha256(source.read_bytes()).hexdigest(),
        vertices=master['vertices'],meshes=len(stats),triangles=sum(v['tris'] for v in stats.values()),
        retouch_roundtrip_max_mm=least,reference_chin=y0,model_chin_interval=chin,front_half_widths=widths,review=flags)
    print(json.dumps(report,indent=2))
    (out/'comparison.json').write_text(json.dumps(report,indent=2),encoding='utf8',newline='\n')
    if flags:print('Review before publishing: '+', '.join(flags))
if __name__=='__main__':audit()
