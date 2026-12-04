"""Summarize production launch traces and align observed clip times to the movie."""

from argparse import ArgumentParser
import json
import math
from pathlib import Path


AXES = ('x', 'y', 'z')


def vector(point):
    if point and all(isinstance(point.get(k), (int, float)) for k in AXES):
        return tuple(point[k] for k in AXES)


def distance(left, right):
    a, b = vector(left), vector(right)
    return math.dist(a, b) if a and b else None


def angle(left, right):
    a, b = vector(left), vector(right)
    if not a or not b or not math.hypot(*a) or not math.hypot(*b):
        return None
    cosine = sum(x*y for x, y in zip(a, b))/(math.hypot(*a)*math.hypot(*b))
    return math.degrees(math.acos(max(-1, min(1, cosine))))


def stats(values):
    measured = [value for value in values if value is not None]
    return {'n': len(measured), 'max': max(measured, default=None)}


def movie_phases(path, trace):
    phases = dict()
    for timing in sorted(path.parent.glob('*.timing.json')):
        movie = json.loads(timing.read_text())
        time_start = movie['firstUnixSeconds'] - trace['timeOrigin']/1000
        movie_seconds = movie['relativeSeconds']
        seen = {}
        for name in ('Draw', 'Hold', 'Release', 'Recover', 'Cancel', 'Idle'):
            poses = [frame for frame in trace['frames'] if frame.get('clip') == name and
                     0 <= frame['t']/1000 - time_start <= movie_seconds[-1]]
            shown = [frame for frame in poses if frame.get('camera', {}).get('actor', {}).get('visible')]
            full = [frame for frame in shown if frame['camera']['actor']['full']]
            shown_height = [frame['camera']['actor']['heightPx'] for frame in shown]
            if poses:
                seen[name] = {'evaluatedFrames': len(poses), 'inFrame': len(shown), 'fullBounds': len(full),
                              'firstSeconds': poses[0]['t']/1000-time_start, 'lastSeconds': poses[-1]['t']/1000-time_start,
                              'minimumHeightPx': min(shown_height, default=None),
                              'maximumHeightPx': max(shown_height, default=None),
                              'cameraOwners': sorted({frame['camera'].get('owner') or 'unknown' for frame in poses})}
        phases[timing.name.removesuffix('.timing.json')] = {
            'displayTransportFrames': movie['receivedFrames'], 'durationSeconds': movie_seconds[-1], 'clips': seen}
    return phases


def summarize(path):
    evidence = json.loads(path.read_text())
    trace = evidence['trace']
    output = {key: evidence[key] for key in ('mode', 'camera', 'identity', 'conditions', 'pageErrors')}
    if not trace:
        return output
    measured = [frame for frame in trace['frames'] if frame.get('clip') == 'Hold' and
                frame.get('arrow') and frame.get('launchState')]
    output['held'] = {
        'tipToLaunchMetres': stats(distance(f.get('tip'), f['launchState'].get('xyz')) for f in measured),
        'nockToLaunchMetres': stats(distance(f.get('nock'), f['launchState'].get('nock')) for f in measured),
        'axisDegrees': stats(angle(f.get('axis'), f['launchState'].get('axis')) for f in measured),
    }
    output['launches'] = []
    for event in trace['launches']:
        projectile = event['launch'] or {}
        fixed = projectile.get('launchState') or {}
        prediction = event['guide'].get('state') or {}
        held = event.get('lastHeld') or {}
        output['launches'].append({
            'yaw': fixed.get('angle'), 'elevation': fixed.get('pitch'), 'charge': fixed.get('draw'),
            'predictedOrigin': prediction.get('xyz'), 'actualOrigin': fixed.get('xyz'),
            'predictionToEventMetres': distance(prediction.get('xyz'), fixed.get('xyz')),
            'stateToInitialPhysicsMetres': distance(fixed.get('xyz'), projectile.get('xyz')),
            'stateToInitialVelocityDegrees': angle(fixed.get('axis'), projectile.get('velocity')),
            'lastDisplayedTipToEventMetres': distance(held.get('tip'), fixed.get('xyz')),
            'lastDisplayedBeforeEventMs': event['t'] - held['t'] if 't' in held else None,
            'obstruction': fixed.get('obstruction'),
        })
    output['contacts'] = trace['contacts']
    output['firstFlight'] = {
        'tipToPhysicsMetres': stats(distance(f.get('tip'), f.get('physical')) for f in trace['flight']),
        'tailToPhysicsMetres': stats(distance(f.get('tailHistory'), f.get('physical')) for f in trace['flight']),
    }
    output['movies'] = movie_phases(path, trace)
    return output


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('receipts', type=Path, nargs='+')
    args = cli.parse_args()
    print(json.dumps([summarize(receipt) for receipt in args.receipts], ensure_ascii=False, indent=2))
