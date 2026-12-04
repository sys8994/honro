"""Small geometry helpers shared by the fitted patterns and curve guides."""

from math import cos, pi, sin

from mathutils import Quaternion, Vector


def section_faces(rows, columns, closed):
    return [
        (row * columns + column, row * columns + (column + 1) % columns,
         (row + 1) * columns + (column + 1) % columns, (row + 1) * columns + column)
        for row in range(rows - 1)
        for column in range(columns if closed else columns - 1)
    ]


def sample_strand(guide, thickness, *, sections=5, sides=7):
    """Convert a Bezier guide's radii, tilts and thicknesses into a tapered section mesh."""
    def interpolate(start, end, phase):
        return start * (1 - phase) + end * phase

    controls = guide.splines[0].bezier_points
    stations = []
    normal_hint = Vector((0, -.84, .54))
    for index, (start, end) in enumerate(zip(controls, controls[1:])):
        for station in range(sections):
            t = station / sections
            q = 1 - t
            point = q**3 * start.co + 3*q*q*t * start.handle_right + 3*q*t*t * end.handle_left + t**3 * end.co
            tangent = (3*q*q * (start.handle_right - start.co) + 6*q*t * (end.handle_left - start.handle_right)
                       + 3*t*t * (end.co - end.handle_left)).normalized()
            transverse = tangent.cross(normal_hint).normalized()
            if transverse.length < .01:
                transverse = tangent.cross(Vector((1, 0, 0))).normalized()
            transverse.rotate(Quaternion(tangent, interpolate(start.tilt, end.tilt, t)))
            normal = transverse.cross(tangent).normalized()
            stations.append((point, transverse, normal, interpolate(start.radius, end.radius, t),
                             interpolate(thickness[index], thickness[index + 1], t)))
    _, transverse, normal, _, _ = stations[-1]
    stations.append((controls[-1].co, transverse, normal, .0005, .0004))
    points = [center + transverse * (cos(2*pi*(side/sides)) * width) + normal * (sin(2*pi*(side/sides)) * depth)
              for center, transverse, normal, width, depth in stations for side in range(sides)]
    return points, section_faces(len(stations), sides, True)
