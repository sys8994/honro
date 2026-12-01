"""Prove a temporary Tiled river edit regenerates the surface, weights and walk mask."""
import argparse
import hashlib
import json
import tempfile
from pathlib import Path
from time import perf_counter

from compile import SOURCE, compile_source, encode, encode_world3d
from terrain import props


def digest(value):
    return hashlib.sha256(encode(value)).hexdigest()


def version(source):
    started = perf_counter()
    compiled = compile_source(source)
    world = json.loads(encode_world3d(compiled))
    return dict(
        seconds=round(perf_counter()-started,3),
        walkMask=digest(compiled['blockedWater']),
        water=digest(world['surfaces']['water']),
        bank=digest(world['surfaces']['bank']),
        wetFields=digest(world['surfaceFields']['bank']),
        flowFields=digest(world['surfaceFields']['water']),
        anchors=digest(compiled['anchors']),
        connectors=digest(compiled['relief']['connectors']),
    )


def run():
    source = SOURCE/'yeonmok-pre-map3.tmj'
    original = json.loads(source.read_text())
    water = next(obj for layer in original['layers'] if layer['name']=='Material'
                 for obj in layer['objects'] if props(obj).get('surface')=='water')
    index = 26  # West bend between both bridge spans in committed Yeonmok.
    pt = water['polygon'][index]
    before = [water['x']+pt['x'],water['y']+pt['y']]
    pt['x'] += 14
    with tempfile.TemporaryDirectory() as directory:
        changed = Path(directory)/source.name
        changed.write_text(json.dumps(original,ensure_ascii=False),encoding='utf8')
        reference,edit = version(source),version(changed)
    for key in ('walkMask','water','bank','wetFields','flowFields'):
        if reference[key]==edit[key]:
            raise AssertionError(key+' did not follow the changed Tiled shore')
    for key in ('anchors','connectors'):
        if reference[key]!=edit[key]:
            raise AssertionError(key+' changed outside the edited Tiled shore')
    return dict(edit=dict(material=water['name'],vertex=index,before=before,after=[before[0]+14,before[1]]),
                reference=reference,changed=edit)


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--out',type=Path)
    args = cli.parse_args()
    evidence = json.dumps(run(),ensure_ascii=False,indent=2)+'\n'
    if args.out:
        args.out.write_text(evidence,encoding='utf8')
    else:
        print(evidence,end='')
