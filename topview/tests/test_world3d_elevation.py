"""Test the Tiled source, generated elevation and immutable legacy packet together."""
import copy
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'authoring'))
from compile import compile_source, encode_world3d, use_released_hashes
from terrain import SOURCE, TV


class ElevationBake(unittest.TestCase):
    def setUp(self):
        self.path=SOURCE/'yeonmok-pre-map3.tmj'
        self.map=compile_source(self.path)
        use_released_hashes(self.map,json.loads((TV/'data/yeonmok.json').read_bytes()))
        self.original=json.loads(self.path.read_bytes())

    def compile_edit(self,doc):
        with tempfile.TemporaryDirectory() as directory:
            tmp=Path(directory)/'yeonmok.json'
            tmp.write_text(json.dumps(doc,ensure_ascii=False))
            return compile_source(tmp)

    def test_reproducible_and_without_minor_byte_identical_to_the_old_field(self):
        data=(TV/'data/yeonmok-world3d-hybrid.json').read_bytes()
        self.assertEqual(encode_world3d(self.map),data)
        legacy=copy.deepcopy(self.map)
        del legacy['minorElevation']
        self.assertEqual(encode_world3d(legacy),(TV/'data/yeonmok-world3d.json').read_bytes())

    def test_local_edit_changes_mesh_but_not_the_tactical_map(self):
        doc=copy.deepcopy(self.original)
        layer=next(layer for layer in doc['layers'] if layer['name']=='MinorElevation')
        layer['objects'].append(dict(id=102,name='fixture',x=256,y=924,point=True,properties=[
            dict(name='mode',value='point'),dict(name='height',value=-3),dict(name='level',value=0)]))
        edited=self.compile_edit(doc)
        self.assertEqual(edited['meta']['revision'],self.map['meta']['revision'])
        self.assertEqual(edited['meta']['visualHash'],self.map['meta']['visualHash'])
        for key in ('anchors','placements','actorSites','spawnSites','blockedWater','blockedShots','relief','decks'):
            self.assertEqual(edited[key],self.map[key],key)
        active=json.loads(encode_world3d(edited))
        original=json.loads((TV/'data/yeonmok-world3d-hybrid.json').read_bytes())
        self.assertNotEqual(edited['meta']['elevationRevision'],self.map['meta']['elevationRevision'])
        self.assertTrue(active['surfaces']['grass']!=original['surfaces']['grass'],'expected changed grass geometry')
        self.assertEqual(active['surfaces']['water'],original['surfaces']['water'])
        self.assertEqual(active['connectors'],original['connectors'])

    def test_higher_major_fixture_uses_actual_three_level_cliff(self):
        fixture=copy.deepcopy(self.map)
        relief=fixture['relief']
        relief['levels']['3']=relief['levels'].pop('1')
        for face in relief['faces']:
            face['high']=3
        for link in relief['connectors']:
            link['levels']=[3 if level==1 else level for level in link['levels']]
        packet=json.loads(encode_world3d(fixture))
        cliff=next(s for s in packet['collision']['surfaces'] if s['id']=='terrain:cliff')['points']
        crest={z for z in cliff[2::3] if z>4.24}
        self.assertGreater(max(crest),4.55)
        self.assertLess(min(crest),4.49)
        self.assertGreater(len(crest),12)

    def test_rejects_edits_that_conflict_with_fixed_connectors(self):
        doc=copy.deepcopy(self.original)
        layer=next(layer for layer in doc['layers'] if layer['name']=='MinorElevation')
        layer['objects'].append(dict(id=102,name='stairs-landing-conflict',x=384,y=308,point=True,properties=[
            dict(name='mode',value='point'),dict(name='height',value=5),dict(name='level',value=0)]))
        edited=self.compile_edit(doc)
        with self.assertRaisesRegex(ValueError,'stairs-landing-conflict: conflicts with protected'):
            encode_world3d(edited)


if __name__=='__main__':
    unittest.main(verbosity=2)
