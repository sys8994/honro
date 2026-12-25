"""python -B -m unittest discover -s topview/tests -p genesis_bench_test.py"""
import json
import tempfile
import unittest
from pathlib import Path

from genesis_bench import require_device, summary
from genesis_compare import compare


class Checks(unittest.TestCase):
    def test_main_and_game_device_gate(self):
        for name in (None, 'WebKit WebGL', 'ANGLE (Google SwiftShader)', 'WARP', 'Mesa llvmpipe',
                     'Microsoft Basic Render Driver', 'software rasterizer', 'virgl'):
            with self.assertRaises(RuntimeError):
                require_device(name)
        require_device('ANGLE (AMD, AMD Radeon RX 7800 XT, D3D11)')

    def test_stall_duration_and_tail(self):
        values = summary(range(1, 102))
        self.assertEqual((96, 100, 101), (values['p95'], values['p99'], values['maximum']))
        self.assertEqual((2, 201), (values['stalls100'], values['stall_ms']))
        self.assertEqual(summary([]), {'frames': 0})
        with self.assertRaises(ValueError):
            summary([1, 0])

    def test_split_route_samples_and_reject_different_outcomes(self):
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            for route in ('journey', 'direct'):
                for msaa in (0, 4):
                    for i in range(1, 4):
                        for j in (1, 2):
                            path = out / f'{route}-msaa{msaa}-{i}-{j}.json'
                            row = dict(browser='test', quality={'msaa': msaa}, outcome={'round': 2},
                                       phases={'fire': {'ms': i*j}})
                            path.write_text(json.dumps(row), encoding='utf-8')
            compare(out)
            result = json.loads((out / 'comparison.json').read_text(encoding='utf-8'))
            self.assertEqual(len(result), 4)
            self.assertEqual(result['journey-msaa4']['fire']['ms']['medians'], [2, 4])
            row['outcome']['round'] = 1
            path.write_text(json.dumps(row), encoding='utf-8')
            with self.assertRaises(RuntimeError):
                compare(out)
