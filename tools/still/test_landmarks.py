"""Run after generating study.glb. Only the in-memory copies are moved."""
from pathlib import Path
import unittest
from landmarks import parts,earring,eyelid,sole,vault

class LandmarkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.scene=parts(Path(__file__).resolve().parents[2]/'output/still/study.glb')

    def test_contact(self):
        for side in (-1,1):
            self.assertTrue(earring(self.scene,side)['hook_through_lobe'])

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
