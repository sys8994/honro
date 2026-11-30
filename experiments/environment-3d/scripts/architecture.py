"""Editable shrine and timber crossing, in Blender metres (+Z up).

Adapts the metric structure recipes in topview/tools/render-structures.py.
The base colour atlas is original and generated locally for both Blender and glTF.
"""

from math import ceil, cos, pi, sin
from pathlib import Path
from random import Random

import bpy
import numpy as np
from mathutils import Vector


ATLAS_NAME = "HONRO structure colours"
MATERIAL_NAME = "HONRO · weathered structures"
PATCH = 192
ATLAS_COLUMNS = 3
PALETTE = {
    "wood": (91, 75, 58),
    "dark wood": (68, 50, 40),
    "clay": (64, 69, 68),
    "stone": (99, 104, 99),
    "plaster": (109, 101, 82),
    "hemp": (125, 104, 69),
    "iron": (53, 58, 54),
    "moss": (74, 83, 60),
    "red": (111, 50, 39),
    "weathered wood": (99, 86, 69),
}
ATLAS_ROWS = ceil(len(PALETTE) / ATLAS_COLUMNS)


def _noise(rng, nx, ny):
    """Periodic interpolation of a small random grid."""
    grid = rng.uniform(-1.0, 1.0, (ny, nx))
    x = np.arange(PATCH) * nx / PATCH
    y = np.arange(PATCH) * ny / PATCH
    ix, iy = x.astype(int), y.astype(int)
    ax, ay = x - ix, y - iy
    ax, ay = ax * ax * (3 - 2 * ax), ay * ay * (3 - 2 * ay)
    upper = grid[np.ix_(iy, ix)] * (1 - ax) + grid[np.ix_(iy, (ix + 1) % nx)] * ax
    lower = grid[np.ix_((iy + 1) % ny, ix)] * (1 - ax) + grid[np.ix_((iy + 1) % ny, (ix + 1) % nx)] * ax
    return upper * (1 - ay[:, None]) + lower * ay[:, None]


def _texture():
    image = bpy.data.images.get(ATLAS_NAME)
    if image is not None:
        return image
    rng = np.random.default_rng(8601)
    height, width = ATLAS_ROWS * PATCH, ATLAS_COLUMNS * PATCH
    rgba = np.ones((height, width, 4), dtype=np.float32)
    for index, (name, rgb) in enumerate(PALETTE.items()):
        if name.endswith("wood"):
            streaks = _noise(rng, 4, 33)
            growth = _noise(rng, 2, 12)
            chips = np.minimum(_noise(rng, 11, 54) + 0.34, 0)
            variation = 14 * growth + 11 * streaks + 14 * chips
        else:
            variation = 12 * _noise(rng, 7, 9) + 7 * _noise(rng, 23, 19)
        variation += rng.normal(0, 1.8, (PATCH, PATCH))
        srgb = np.clip((np.array(rgb) + variation[..., None]) / 255, 0, 1)
        x, y = (index % ATLAS_COLUMNS) * PATCH, (index // ATLAS_COLUMNS) * PATCH
        rgba[y:y+PATCH, x:x+PATCH, :3] = srgb
    image = bpy.data.images.new(ATLAS_NAME, width=width, height=height, alpha=False)
    image.colorspace_settings.name = "sRGB"
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    return image


def write_architecture_texture(filepath):
    """Also retain the exact same atlas as a loose PNG for inspection or painting."""
    image = _texture()
    image.filepath_raw = str(Path(filepath))
    image.file_format = "PNG"
    image.save()


def _material():
    material = bpy.data.materials.get(MATERIAL_NAME)
    if material is None:
        material = bpy.data.materials.new(MATERIAL_NAME)
        material.use_nodes = True
        shader = material.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = 0.87
        shader.inputs["Specular IOR Level"].default_value = 0.28
        atlas = material.node_tree.nodes.new("ShaderNodeTexImage")
        atlas.image = _texture()
        atlas.extension = "EXTEND"
        material.node_tree.links.new(atlas.outputs["Color"], shader.inputs["Base Color"])
    return material


class Parts:
    """Keep one mesh per editable structural assembly and one atlas per asset."""

    def __init__(self, name):
        self.name = name
        self.vertices = []
        self.faces = []
        self.face_uvs = []
        self.smooth = []

    def piece(self, points, faces, look, grain=None, smooth=False):
        points = [Vector(point) for point in points]
        offset = len(self.vertices)
        self.vertices.extend(points)
        index = tuple(PALETTE).index(look)
        column, row = index % ATLAS_COLUMNS, index // ATLAS_COLUMNS
        for face in faces:
            corners = [points[i] for i in face]
            normal = (corners[1] - corners[0]).cross(corners[2] - corners[0]).normalized()
            across = normal.cross(grain).normalized() if grain is not None else Vector()
            along = across.cross(normal).normalized()
            if not along.length:
                ref = Vector((1, 0, 0)) if abs(normal.x) < 0.85 else Vector((0, 1, 0))
                across = normal.cross(ref).normalized()
                along = across.cross(normal).normalized()

            def fit(axis):
                projected = [corner.dot(axis) for corner in corners]
                lo, hi = min(projected), max(projected)
                span = min(0.86, 0.21 + 0.46 * (hi - lo))
                shift = 0.5 + (0.5 - span / 2 - 0.04) * sin(sum(projected) * 13.47)
                centre = (lo + hi) / 2
                return [shift + (value - centre) * span / max(hi - lo, 1e-6) for value in projected]

            self.faces.append(tuple(offset + i for i in face))
            self.face_uvs.append([((column + u) / ATLAS_COLUMNS, (row + v) / ATLAS_ROWS)
                                  for u, v in zip(fit(along), fit(across))])
            self.smooth.append(smooth)

    def beam(self, a, b, width, depth, look, bevel=0.012):
        a, b = Vector(a), Vector(b)
        along = (b - a).normalized()
        ref = Vector((0, 0, 1)) if abs(along.z) < .96 else Vector((0, 1, 0))
        across = ref.cross(along).normalized()
        up = along.cross(across)
        w, d = width / 2, depth / 2
        r = min(bevel, w * 0.40, d * 0.40)
        section = [(-w+r, -d), (w-r, -d), (w, -d+r), (w, d-r),
                   (w-r, d), (-w+r, d), (-w, d-r), (-w, -d+r)]
        self.section((a, b), across, up, section, look, along)

    def section(self, centres, across, up, profile, look, grain=None, smooth=False):
        sides = len(profile)
        points = [centre + across * u + up * v for centre in centres for u, v in profile]
        faces = [tuple(range(sides - 1, -1, -1))]
        for base in range(0, len(points) - sides, sides):
            faces.extend((base+i, base+(i+1)%sides, base+(i+1)%sides+sides, base+i+sides) for i in range(sides))
        faces.append(tuple(range(len(points) - sides, len(points))))
        self.piece(points, faces, look, grain, smooth)

    def cylinder(self, points, radius, look, sides=8):
        centres = tuple(Vector(p) for p in points)
        grain = (centres[-1] - centres[0]).normalized()
        ref = Vector((0, 0, 1)) if abs(grain.z) < 0.96 else Vector((0, 1, 0))
        across = ref.cross(grain).normalized()
        up = grain.cross(across)
        profile = [(radius * cos(i * 2 * pi / sides), radius * sin(i * 2 * pi / sides)) for i in range(sides)]
        self.section(centres, across, up, profile, look, grain, True)

    def ashlar(self, x, y, bottom, width, depth, height, rng, look="stone"):
        """Hand-dressed blocks with a broken edge but a level bearing surface."""
        rim = [(-0.43, -0.5), (0.43, -0.5), (0.5, -0.39), (0.5, 0.39),
               (0.43, 0.5), (-0.43, 0.5), (-0.5, 0.39), (-0.5, -0.39)]
        rim = [(a * width + rng.uniform(-.018, .018),
                b * depth + rng.uniform(-.011, .011)) for a, b in rim]
        centres = (Vector((x, y, bottom)), Vector((x, y, bottom + height * .30)),
                   Vector((x, y, bottom + height)))
        points = [centre + Vector((a * scale, b * scale, 0))
                  for centre, scale in zip(centres, (.90, 1.0, .91)) for a, b in rim]
        faces = [tuple(range(7, -1, -1)), tuple(range(16, 24))]
        for start in (0, 8):
            faces.extend((start+i, start+(i+1)%8, start+(i+1)%8+8, start+i+8) for i in range(8))
        self.piece(points, faces, look)

    def build(self):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        mesh.update()
        mesh.materials.append(_material())
        uvs = mesh.uv_layers.new(name="Material atlas")
        for polygon, uv, smooth in zip(mesh.polygons, self.face_uvs, self.smooth):
            polygon.use_smooth = smooth
            for index, coords in zip(polygon.loop_indices, uv):
                uvs.uv[index].vector = coords
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def _shrine_base():
    rng = Random(401)
    stone = Parts("Shrine · dressed granite, steps and column sockets")
    for row in range(3):
        joints = [-1.00, -.51 + .08 * row, .02 - .06 * row, .53 + .04 * row, 1.0]
        for left, right in zip(joints, joints[1:]):
            stone.ashlar((left+right)/2, (row-1)*.60, 0, right-left-.012, .595, .198, rng)
    stone.ashlar(0, 1.03, 0, 1.09, .32, .115, rng)
    stone.ashlar(0, .83, .107, 1.19, .33, .097, rng)
    for x in (-.79, .79):
        for y in (-.68, .68):
            stone.ashlar(x, y, .195, .265, .268, .122, rng)
    base = stone.build()
    base["door clear height m"] = 1.95
    base["door clear width m"] = 0.90
    return base


def _shrine_body():
    wall = Parts("Shrine · earth infill")
    for x in (-.77, .77):
        wall.beam((x, -.677, 1.289), (x, .677, 1.289), .13, 1.95, "plaster", .009)
    wall.beam((-.78, -.68, 1.283), (.78, -.68, 1.283), .14, 1.97, "plaster", .008)
    for x in (-.641, .641):
        wall.beam((x, .68, .30), (x, .68, 2.15), .215, .115, "plaster", .008)
    wall.build()
    timber = Parts("Shrine · frame and column brackets")
    for x in (-.79, .79):
        for y in (-.68, .68):
            # Lintel and purlin loads meet the columns through stepped wooden caps.
            timber.beam((x, y, .31), (x, y, 2.25), .177, .178, "dark wood")
            timber.beam((x-.156, y, 2.249), (x+.156, y, 2.249), .205, .105, "dark wood")
            timber.beam((x, y-.18, 2.334), (x, y+.18, 2.334), .221, .095, "wood")
    for y in (-.68, .68):
        timber.beam((-.914, y, 2.19), (.914, y, 2.19), .190, .176, "dark wood")
        if y < 0:
            timber.beam((-.837, y, .32), (.837, y, .32), .13, .165, "dark wood")
    for x in (-.825, .825):
        timber.beam((x, -.68, 2.19), (x, .68, 2.19), .15, .179, "dark wood")
        timber.beam((x, -.68, .33), (x, .68, .33), .14, .143, "dark wood")
        for y in (-.43, -.15, .15, .43):
            timber.beam((x, y, .405), (x, y, 2.106), .052, .072, "dark wood", .005)
        for z in (.64, 1.48, 1.92):
            timber.beam((x, -.677, z), (x, .677, z), .07, .067, "wood", .006)
    front = .775
    for x in (-.50, .50):
        timber.beam((x, front, .20), (x, front, 2.15), .12, .10, "dark wood")
    timber.beam((-.55, front, 2.208), (.55, front, 2.208), .145, .115, "dark wood")
    timber.build()

    door = Parts("Shrine · paired board door and forged fittings")
    for board in range(8):
        x = -.45 + (board + .5) * .1125
        door.beam((x, .736, .20), (x, .736, 2.15), .108, .077, "wood", .005)
    for x in (-.225, .225):
        for z in (.56, 1.68):
            door.beam((x-.173, .782, z), (x+.173, .782, z), .026, .041, "iron", .004)
    for x in (-.062, .062):
        door.cylinder(((x, .783, 1.19), (x, .816, 1.145)), .025, "iron")
        door.cylinder(((x, .813, 1.15), (x+.016, .824, 1.068), (x+.006, .82, .994)), .012, "red")
    return wall, timber, door.build()


def _roof_height(x, y):
    # Korean matbae, with giwajip curve from the existing Yeonmok Blender bake.
    pitch = abs(y / 1.115)
    return 3.23 - 1.24 * pitch + 0.48 * pitch ** 2 + .14 * (abs(x)/1.29)**3 * (.34+.66*pitch)


def _shrine_roof():
    rafters = Parts("Shrine · exposed rafters, bargeboards and purlins")
    clay = Parts("Shrine · fitted concave and cover tiles")
    ridge = Parts("Shrine · segmented ridge and tile ends")
    slope = (0, .20, .40, .60, .80, 1.0, 1.115)
    half = 1.29
    count = 18
    step = 2 * half / count
    for side in (-1, 1):
        for x in np.linspace(-1.17, 1.17, 15):
            y0, y1 = side * .68, side * 1.06
            rafters.beam((x, y0, _roof_height(x, y0)-.115),
                         (x, y1, _roof_height(x, y1)-.111), .081, .088, "wood", .007)
        # Solid structure beneath the tile layer above the wall and rake.
        for y in (side*.65, side*.93):
            rafters.beam((-half+.07, y, _roof_height(0,y)-.151),
                         (half-.07, y, _roof_height(0,y)-.151), .122, .116, "dark wood")
        for x in (-half, half):
            for low, high in zip(slope, slope[1:]):
                a, b = side*low, side*high
                rafters.beam((x, a, _roof_height(x,a)-.048),
                             (x, b, _roof_height(x,b)-.048), .081, .123, "dark wood", .011)
        for col in range(count):
            left, right = -half+col*step, -half+(col+1)*step
            y = side*1.107
            ridge.cylinder(((left,y-side*.016,_roof_height(left,y)+.026),
                            (left,y+side*.054,_roof_height(left,y)+.011)), .043, "clay")
            for low, high in zip(slope, slope[1:]):
                a, b = side*low, side*high
                middle = (left + right) / 2
                verts = [(x, y, _roof_height(x, y)+z+end)
                         for y, end in ((a, -.011), (b, .009))
                         for x, z in ((left,.008), (middle,-.004), (right,.008))]
                faces = [(0,1,4,3), (1,2,5,4)]
                if side < 0:
                    faces = [tuple(reversed(face)) for face in faces]
                clay.piece(verts, faces, "clay", Vector((0,side,0)))
                clay.cylinder(((left,a,_roof_height(left,a)+.017),
                               (left,b,_roof_height(left,b)+.030)), .037, "clay", sides=6)
        # Curved eave board follows the tile run instead of floating across its centre.
        for a, b in zip(np.linspace(-half, half, 13)[:-1], np.linspace(-half, half, 13)[1:]):
            y = side * 1.086
            rafters.beam((a,y,_roof_height(a,y)-.064), (b,y,_roof_height(b,y)-.064), .088, .090, "wood", .008)
    for x in (-.80, .80):
        # Gable infill closes the space above the crossbeam.
        profile = [(x,y,z) for y,z in [(-.71,2.227), (.71,2.227),
                  (.71,_roof_height(x,.71)-.13), (0,_roof_height(x,0)-.09), (-.71,_roof_height(x,-.71)-.13)]]
        rafters.piece(profile, [(0,1,2,3,4), (4,3,2,1,0)], "dark wood")
    for col in range(18):
        a = -1.32 + 2.64 * col / 18
        b = a + 2.64 / 18 - .009
        ridge.cylinder(((a,0,_roof_height(a,0)+.032), (b,0,_roof_height(b,0)+.032)), .074, "clay", sides=10)
    for side in (-1,1):
        x = side * 1.31
        ridge.cylinder(((x,0,_roof_height(x,0)+.045),
                        (x+side*.067,0,_roof_height(x,0)+.108)), .073, "clay", sides=10)
    return (rafters.build(), clay.build(), ridge.build())


def shrine():
    """A modest timber roadside shrine on a granite plinth, with +Y entrance."""
    base = _shrine_base()
    _shrine_body()
    _shrine_roof()
    return base


def bridge(length=4.4, width=2.1):
    """Timber crossing along Y, with unobstructed deck width and level end sockets."""
    if length < 2.4 or width < 1.2:
        raise ValueError("Bridge requires at least 2.4 m long and 1.2 m clear")
    rng = Random(1701)
    half = length / 2

    def grade(y):
        return .14 * (1 - (y / half) ** 2)

    supports = Parts("Bridge · granite footings")
    # Abutments extend under the banks. A shallow pier under the middle takes
    # the timbers' load and rests below the test river surface.
    for y in (-half + .21, 0, half - .21):
        for x in (-width*.33, 0, width*.33):
            supports.ashlar(x, y, -.48, width*.36, .49, .23, rng)
            supports.ashlar(x, y, -.255, width*.40, .55, .14 + grade(y), rng)
    for sign in (-1, 1):
        for x in (-width*.365, 0, width*.365):
            supports.ashlar(x, sign*(half-.095), -.095, width*.369, .218, .114, rng)

    joists = Parts("Bridge · stringers and cross braces")
    for x in (-width*.451, width*.451):
        stations = [-half, -half/2, 0, half/2, half]
        for a,b in zip(stations, stations[1:]):
            joists.beam((x,a,grade(a)-.161),(x,b,grade(b)-.161),.177,.168,"dark wood")
    for y in (-half+.22, 0, half-.22):
        joists.beam((-width*.56,y,grade(y)-.145),(width*.56,y,grade(y)-.145),.163,.144,"dark wood")

    boards = Parts("Bridge · cross-plank deck and iron pegs")
    deck_half = half - .187
    count = ceil(2 * deck_half / .23)
    pitch = 2 * deck_half / count
    for index in range(count):
        y = -deck_half + pitch * (index + .5)
        z = grade(y) - .051 + rng.uniform(-.006,.006)
        end = width/2+.064
        fraction = (index + .5) / count
        tone = "weathered wood" if .12 < fraction < .22 or .59 < fraction < .74 else "wood"
        boards.beam((-end-rng.uniform(0,.023),y,z),(end+rng.uniform(0,.018),y,z),
                    pitch-.008,.104,tone,.011)
        for x in (-width*.40,width*.40):
            boards.cylinder(((x,y,z+.046),(x,y,z+.058)),.013,"iron",sides=6)

    rail = Parts("Bridge · oak rail and hemp lashing")
    posts = max(4, ceil(length / 1.35) + 1)
    for side in (-1,1):
        x = side * (width/2 + .073)
        span = length - .21
        stations = [-span/2 + i * span/(posts-1) for i in range(posts)]
        for y in stations:
            z = grade(y)
            top = z + .734 + rng.uniform(-.018,.018)
            rail.beam((x,y,z-.18),(x,y,top),.142,.142,"dark wood",.013)
            rail.beam((x,y,top-.014),(x,y,top+.025),.157,.154,"wood",.008)
            for band in (-.022, .019):
                r = .076
                turns = [(x+r*cos(t*2*pi/12),y+r*sin(t*2*pi/12),z+.565+band)
                         for t in range(13)]
                for a, b in zip(turns, turns[1:]):
                    rail.cylinder((a,b),.009,"hemp",sides=5)
        for a, b in zip(stations, stations[1:]):
            rail.beam((x,a,grade(a)+.602),(x,b,grade(b)+.602),.064,.064,"dark wood",.008)
            shape = [(x,t,grade(t)+.358-.061*sin(pi*j/5)) for j,t in
                     enumerate(a + (b-a)*k/5 for k in range(6))]
            for start, end in zip(shape, shape[1:]):
                rail.cylinder((start, end), .017, "hemp", sides=7)
    foundation = supports.build()
    joists.build()
    boards.build()
    rail.build()
    foundation["deck clear width m"] = width
    foundation["deck length m"] = length
    foundation["end approach datum m"] = 0.0
    return foundation
