"""Real production compiler, deliberately invalid authoring edits and connector reversibility."""
import copy
import json
import shutil
import subprocess
import os
import tempfile
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'authoring'))
from shapely.geometry import Point, Polygon
from terrain import load_map, SOURCE

def at(groups,x,y):
    return any(Polygon(row[0],row[1:]).covers(Point(x,y)) for row in groups)

class TerrainAuthoring(unittest.TestCase):
    def setUp(self):
        self.m=json.loads((SOURCE/'terrain-lab.tmj').read_bytes())
        self.registry=json.loads((SOURCE/'doodads.json').read_bytes())
        self.layers={l['name']:l['objects'] for l in self.m['layers'] if 'objects' in l}
    def compile(self):return load_map(self.m,self.registry)
    def obj(self,layer,name):return next(o for o in self.layers[layer] if o['name']==name)
    def set(self,obj,key,v):next(p for p in obj['properties'] if p['name']==key)['value']=v
    def test_tiled_numeric_and_property_roundtrip(self):
        from compile import canonical_geometry, content_digest
        first = {'surface': 2.0, 'foot': [16.750500000000002, 9.2]}
        saved = {'foot': [16.7505, 9.200000000000001], 'surface': 2}
        def signature(v): return content_digest(canonical_geometry(v))
        self.assertEqual(signature(first), signature(saved))
        saved['foot'][0] += .01
        self.assertNotEqual(signature(first), signature(saved))
    def test_render_bake_compares_reordered_triangles_with_their_vertex_fields(self):
        from bake_contract import same_world_geometry
        from compile import encode

        points = [0,0,0, 2,0,0, 0,0,2]
        collision = {'version':1, 'surfaces':[{'id':'ground', 'points':points}], 'nonColliding':[]}
        packet = {'surfaces':{'water':points}, 'surfaceEffects':{'water':[5,6,7]},
                  'collision':collision, 'elevationRevision':'fixed'}
        other = copy.deepcopy(packet)
        other['surfaces']['water'] = points[3:] + points[:3]
        other['surfaceEffects']['water'] = [6,7,5]
        other['collision']['surfaces'][0]['points'] = points[3:] + points[:3]
        self.assertTrue(same_world_geometry(encode(packet),encode(other)))

        other['surfaceEffects']['water'][0] += 1
        self.assertFalse(same_world_geometry(encode(packet),encode(other)))
        other['surfaceEffects']['water'][0] -= 1
        other['collision']['surfaces'][0]['points'][0] += .001
        self.assertFalse(same_world_geometry(encode(packet),encode(other)))

    def test_collision_bake_keeps_exact_winding_and_plane_across_diagonals(self):
        from bake_contract import same_collision

        a, b, c, d = [0,0,0], [2,0,0], [2,1,2], [0,1,2]
        old = a+b+c + a+c+d
        new = a+b+d + b+c+d
        self.assertTrue(same_collision(old, new))
        self.assertFalse(same_collision(old, a+d+b + b+c+d))
        self.assertFalse(same_collision(old, a+b+d + b+[2,1.01,2]+d))

    def test_map_data_keeps_water_footprint_across_ring_order(self):
        from bake_contract import same_map_data
        from compile import encode, navigation_revision

        a, b, c, d = [0,0], [2,0], [2,2], [0,2]
        empty = {name: {} for name in ('anchors','placements','convoy','actorSites','spawnSites')}
        packet = {**empty, 'blockedWater':[[[a,b,c,d]]], 'blockedShots':[], 'objects':[], 'meta':{}}
        packet['meta']['revision'] = navigation_revision(packet)
        other = copy.deepcopy(packet)
        other['blockedWater'][0][0] = [c,d,a,b]
        self.assertFalse(same_map_data(encode(packet), encode(other)))
        other['meta']['revision'] = navigation_revision(other)
        self.assertTrue(same_map_data(encode(packet), encode(other)))

        other['blockedWater'][0][0][0][0] += .001
        other['meta']['revision'] = navigation_revision(other)
        self.assertFalse(same_map_data(encode(packet), encode(other)))

    @unittest.skipUnless(os.environ.get('TILED') or shutil.which('tiled'), 'Tiled executable unavailable')
    def test_editor_export_matches_every_map(self):
        from compile import compile_source
        with tempfile.TemporaryDirectory() as temp:
            for source in sorted(SOURCE.glob('*.tmj')):
                with self.subTest(map=source.stem):
                    dest=Path(temp)/(source.stem+'.json')
                    subprocess.run([os.environ.get('TILED','tiled'),'--export-map','json',source,dest],
                                   env={**os.environ,'QT_QPA_PLATFORM':'offscreen'},check=True,capture_output=True)
                    saved,original=compile_source(dest),compile_source(source)
                    for data in (saved,original):del data['meta']['authorHash']
                    self.assertEqual(saved,original)
    def test_block_unsupported_doodads(self):
        prop=self.obj('Doodad','shrub3')
        for x,y in [(818,538),(370,365),(170,784),(477,433),(690,180)]:
            with self.subTest((x,y)),self.assertRaises(ValueError):prop.update(x=x,y=y);self.compile()
    def test_foundation_not_crown(self):
        o=self.obj('Doodad','lookout1');o.update(x=425,y=305)
        self.compile()
        o['y']=338
        with self.assertRaisesRegex(ValueError,'footprint'):self.compile()
    def test_graphic_only_edit_invalidates_bake_without_resetting_navigation(self):
        import tempfile
        from compile import compile_source
        with tempfile.TemporaryDirectory() as directory:
            source=Path(directory)/'terrain-lab.tmj'
            source.write_text(json.dumps(self.m))
            before=compile_source(source)['meta']
            trail=self.layers['Trail'][0]
            self.set(trail,'width',43)
            source.write_text(json.dumps(self.m))
            after=compile_source(source)['meta']
            self.assertEqual(before['revision'],after['revision'])
            self.assertNotEqual(before['visualHash'],after['visualHash'])
    def test_bridge_side_cannot_slice_an_unrelated_terrace(self):
        edge=copy.deepcopy(self.obj('Elevation','upper terrace'))
        edge.update(name='test fin',x=0,y=0,polygon=[dict(x=x,y=y) for x,y in [(703,476),(714,480),(710,482)]])
        self.layers['Elevation'].append(edge)
        with self.assertRaisesRegex(ValueError,'bridge side'):self.compile()
    def test_bad_landing(self):
        o=self.obj('Connector','crossing');o['polyline'][1]['y']-=77
        with self.assertRaisesRegex(ValueError,'landing'):self.compile()
    def test_ramp_same_height(self):
        o=self.obj('Connector','upper ramp');o['x']+=150
        with self.assertRaises(ValueError):self.compile()
    def test_wrong_waterfall(self):
        for layer,name,dx,dy in [('Waterfall','three ledges',0,29),('Material','headrace',-370,0),('Material','mill stream',0,210)]:
            with self.subTest(name):
                o=self.obj(layer,name);o['x']+=dx;o['y']+=dy
                with self.assertRaises(ValueError):self.compile()
                o['x']-=dx;o['y']-=dy
        # A dry notch between normal direction probes is still a broken lip.
        lip=self.obj('Material','headrace')['polygon']
        lip[4:4]=[dict(x=42,y=331),dict(x=42,y=323),dict(x=36,y=328)]
        with self.assertRaisesRegex(ValueError,'dry gap'):self.compile()
    def test_slit_recloses(self):
        baseline=self.compile();x,y=370,340
        self.assertFalse(at(baseline['blockedWater'],x,y))
        self.layers['Connector'].remove(self.obj('Connector','watch stair'))
        walls=self.compile()
        self.assertTrue(at(walls['blockedWater'],x,y))
        self.assertTrue(any(at(f['face'],x,y+14) for f in walls['relief']['faces']))
    def test_full_drop_and_direction(self):
        relief=self.compile()['relief'];self.assertEqual(relief['falls'][0]['height'],4*52)
        self.assertIn('-1',relief['levels']);self.assertEqual({j['kind'] for j in relief['connectors']},{'stairs','ramp'})
    def test_bridge_outputs_restore(self):
        baseline=self.compile();self.assertFalse(at(baseline['blockedWater'],730,526))
        self.layers['Connector'].remove(self.obj('Connector','crossing'))
        # Both banks may now be disconnected: preserve this as a build error.
        with self.assertRaisesRegex(ValueError,'unreachable'):self.compile()
    def test_cliff_registration(self):
        self.obj('Doodad','rim-schist0').update(x=1570,y=73)
        with self.assertRaisesRegex(ValueError,'socket'):self.compile()
    def test_spawn_pad(self):
        o=self.layers['Spawn'][0];o.update(x=810,y=547)
        self.set(o,'zone','upland')
        with self.assertRaisesRegex(ValueError,'staging footprint'):self.compile()
    def test_missing_compulsory_actor(self):
        import tempfile
        from compile import compile_source
        self.layers['Actor'].pop()
        with tempfile.TemporaryDirectory() as root:
            file=Path(root)/'terrain-lab.tmj'
            file.write_text(json.dumps(self.m))
            with self.assertRaisesRegex(ValueError,'missing native actors'):compile_source(file)
    def test_narrative(self):
        self.set(self.obj('Anchor','start'),'zone','corridor')
        with self.assertRaisesRegex(ValueError,'zone'):self.compile()
    def test_changing_source_regenerates_plunge_and_face(self):
        tall=self.compile()
        self.set(self.obj('Elevation','falls plateau'),'level',3)
        self.set(self.obj('Material','headrace'),'level',3)
        lower=self.compile()
        self.assertEqual(tall['relief']['falls'][0]['height']-lower['relief']['falls'][0]['height'],52)
        self.assertNotEqual(tall['blockedWater'],lower['blockedWater'])
    def test_unpaired_water_level(self):
        self.set(self.obj('Material','headrace'),'level',2)
        with self.assertRaisesRegex(ValueError,'elevation'):self.compile()
    def test_unregistered_spill(self):
        self.layers['Waterfall'].clear()
        with self.assertRaisesRegex(ValueError,'unregistered spill'):self.compile()
    def test_shot_and_flight_policy(self):
        self.set(self.m,'cliffProjectiles','block'); m=self.compile()
        self.assertTrue(at(m['blockedShots'],450,350))
        self.assertFalse(at(m['blockedShots'],370,345))
    def test_escort(self):
        line=self.obj('Escort','상여 호위로');line['polyline'][1]['y']-=205
        with self.assertRaisesRegex(ValueError,'escort'):self.compile()
if __name__=='__main__':unittest.main(verbosity=2)
