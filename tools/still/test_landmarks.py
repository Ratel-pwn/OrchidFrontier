"""Run after generating study.glb. Only the in-memory copies are moved."""
from pathlib import Path
import unittest
import numpy as np
from landmarks import section,parts,earring,eyelid,sole,vault,body_measurements,body_checks

class LandmarkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scene=parts(Path(__file__).resolve().parents[2]/'output/still/study.glb')

    def test_contact(self):
        for side in (-1,1):
            self.assertTrue(earring(self.scene,side)['hook_through_lobe'])

    def test_braid_clasp(self):
        from scipy.spatial import cKDTree
        # Test the support through the hair, independent of the gem in front.
        hair=self.scene['08_Braid_join__locks'][0]
        metal=self.scene['09_Braid_pin__metal'][0]
        tree=cKDTree(hair)
        self.assertLess(tree.query(metal)[0].min(),.65)
        self.assertGreater(tree.query(metal-[0,0,9])[0].min(),.65)

    def test_detached(self):
        for side in (-1,1):
            name=f'05_Garnet{side}__metal'
            p,f=self.scene[name]
            for offset in [[0,-15,0],[0,20,0],[22*side,0,0],[0,0,25]]:
                moved={**self.scene,name:(p+offset,f)}
                self.assertFalse(earring(moved,side)['hook_through_lobe'],offset)
                self.assertTrue(earring(moved,-side)['hook_through_lobe'])

    def test_lower_lid(self):
        for side in (-1,1):
            a,b=eyelid(self.scene,side)['slope_in_degrees']
            self.assertLess(abs(a),9)
            self.assertTrue(19<b-a<52)
            lid=eyelid(self.scene,side)
            self.assertTrue(3.<lid['turn_span_mm']<8.5)
            self.assertLess(lid['peak_step_degrees'],5.)

    def test_sections(self):
        self.assertEqual(body_checks(body_measurements(self.scene)),[])

    def test_side_silhouette(self):
        from landmarks import face_profile,face_checks
        self.assertEqual(face_checks(face_profile(self.scene)),[])
        for mesh,y,width,flag in [('01_Cranium__skin',1584,4,'nasal bridge'),
                                  ('04_Lips__ink',1542,2,'lip relief'),
                                  ('07_Curtains__locks',1665,6,'fringe arc')]:
            with self.subTest(mesh=mesh):
                p,tri=self.scene[mesh]
                raised=p.copy()
                raised[:,2]+=6*np.exp(-((p[:,1]-y)/width)**2)
                self.assertEqual(face_checks(face_profile({**self.scene,mesh:(raised,tri)})),[flag])

    def test_straight_limbs_are_detected(self):
        # Substitute a cylinder for one joint, without changing the opposite limb.
        for part,area,flag in (('18_Arm',1221,'elbow'),('20_Leg',619,'knee')):
            for side in (-1,1):
                name=f'{part}{side}__skin'
                p,f=self.scene[name]
                q=p.copy()
                y=q[:,1]
                band=abs(y-area)<37
                cx=(171+.46*(area-y) if flag=='elbow' else 52+.06*(y-area))*side
                cz=-30 if flag=='elbow' else 36
                a=np.arctan2(q[:,0]-cx,q[:,2]-cz)
                q[band,0]=cx[band]+40*np.sin(a[band])
                q[band,2]=cz+40*np.cos(a[band])
                report=body_measurements({**self.scene,name:(q,f)})
                self.assertEqual(body_checks(report),[f'{flag} {side}'])

    def test_cuff_and_boot_clearance(self):
        from scipy.spatial import ConvexHull
        for side in (-1,1):
            for inside,outside,heights in (
                ('19_Glove{}__satin','18_Arm{}__satin',(999,1001,1003,1005)),
                ('20_Leg{}__skin','21_Boot{}__satin',(403,420,438,449))):
                for h in heights:
                    with self.subTest(side=side,mesh=inside,height=h):
                        # Sample within a closed band. At the oblique ends only
                        # a partial rim exists and planar clearance is undefined.
                        edge=section(self.scene[outside.format(side)],h)[:,[0,2]]
                        inner=section(self.scene[inside.format(side)],h)[:,[0,2]]
                        hull=ConvexHull(edge).equations
                        margin=-np.max(inner@hull[:,:2].T+hull[:,2])
                        self.assertGreater(margin,.5)

    def test_hand_topology_and_clearance(self):
        from fitcheck import evaluate
        report,issues=evaluate(self.scene)
        self.assertEqual(issues,[],report)

    def test_open_and_displaced_glove(self):
        from fitcheck import glove_report
        name='19_Glove1__satin'
        p,f=self.scene[name]
        self.assertFalse(glove_report({name:(p,f[:-1])},1)['closed'])
        q=p.copy()
        q[:,1]+=39
        self.assertNotEqual(glove_report({name:(q,f)},1)['contours'],[5,4,3,2,1])

    def test_buried_bottles(self):
        from fitcheck import bottle_report
        shifted=self.scene.copy()
        for side in (-1,1):
            for i in (0,1):
                key=f'29_Phial{side}_{i}__glass'
                p,f=shifted[key]
                shifted[key]=p-[0,0,side*16],f
        for row in bottle_report(shifted):
            self.assertLess(row['gap_mm'],0,row)

    def test_profile(self):
        key='13_Jacket__satin'
        points,faces=self.scene[key]
        q=points.copy()
        q[:,2]-=33*np.exp(-((q[:,1]-1210)/30)**2)
        report=body_measurements({**self.scene,key:(q,faces)})
        self.assertIn('jacket profile',body_checks(report))

    def test_sole(self):
        for side in (-1,1):
            shoe=sole(self.scene,side)
            self.assertLess(abs(shoe['span_mm']-202),4)
            self.assertGreater(shoe['inner_edge_mm'],.25)
            self.assertLess(abs(shoe['heel_y_mm']),.15)
            self.assertLess(abs(shoe['front_y_mm']),.15)

    def test_crown(self):
        for cut in vault(self.scene):
            self.assertLess(cut['hair_diagonal'],1.12)
            self.assertGreater(cut['back_fraction'],cut['front_fraction'])

if __name__=='__main__':unittest.main()
