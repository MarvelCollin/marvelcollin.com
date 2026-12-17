import math

import bmesh
import bpy
from mathutils import Matrix, Vector

AXES = {
    "Z": Matrix.Identity(4),
    "X": Matrix.Rotation(math.radians(90), 4, "Y"),
    "-X": Matrix.Rotation(math.radians(-90), 4, "Y"),
    "Y": Matrix.Rotation(math.radians(-90), 4, "X"),
    "-Y": Matrix.Rotation(math.radians(90), 4, "X"),
    "-Z": Matrix.Rotation(math.radians(180), 4, "X"),
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def joint(name, parent=None, at=(0, 0, 0)):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_size = 0.1
    bpy.context.collection.objects.link(empty)
    empty.parent = parent
    empty.location = at
    return empty


def adopt(obj, parent):
    obj.parent = parent
    return obj


def from_bmesh(name, bm, material):
    mesh = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(bpy.data.materials[material])
    return obj


def apply_modifiers(obj):
    graph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
    obj.modifiers.clear()
    obj.data = mesh
    return obj


def soften(obj, width, segments=3, angle=32):
    if width:
        bevel = obj.modifiers.new("bevel", "BEVEL")
        bevel.width = width
        bevel.segments = segments
        bevel.limit_method = "ANGLE"
        bevel.angle_limit = math.radians(angle)
        bevel.harden_normals = False
        apply_modifiers(obj)
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    obj.data.set_sharp_from_angle(angle=math.radians(42))
    weighted = obj.modifiers.new("weighted", "WEIGHTED_NORMAL")
    weighted.keep_sharp = True
    weighted.weight = 80
    return apply_modifiers(obj)


def place(obj, axis="Z", at=(0, 0, 0), spin=0.0):
    obj.data.transform(Matrix.Translation(Vector(at)) @ AXES[axis] @ Matrix.Rotation(spin, 4, "Z"))
    return obj


def lathe(name, profile, material, axis="Z", at=(0, 0, 0), segments=80, bevel=0.004):
    bm = bmesh.new()
    rings = []
    for radius, height in profile:
        if radius < 1e-6:
            rings.append([bm.verts.new((0, 0, height))])
            continue
        rings.append([
            bm.verts.new((radius * math.cos(2 * math.pi * i / segments), radius * math.sin(2 * math.pi * i / segments), height))
            for i in range(segments)
        ])
    for low, high in zip(rings, rings[1:]):
        for i in range(segments):
            j = (i + 1) % segments
            if len(low) == 1 and len(high) == 1:
                continue
            if len(low) == 1:
                bm.faces.new((low[0], high[j], high[i]))
            elif len(high) == 1:
                bm.faces.new((low[i], low[j], high[0]))
            else:
                bm.faces.new((low[i], low[j], high[j], high[i]))
    return place(soften(from_bmesh(name, bm, material), bevel), axis, at)


def drum(name, radius, low, high, material, axis="Z", at=(0, 0, 0), segments=72, bevel=0.005):
    return lathe(name, [(0, low), (radius, low), (radius, high), (0, high)], material, axis, at, segments, bevel)


def ring(name, outer, inner, low, high, material, axis="Z", at=(0, 0, 0), segments=80, bevel=0.002):
    profile = [(inner, low), (outer, low), (outer, high), (inner, high), (inner, low)]
    return lathe(name, profile, material, axis, at, segments, bevel)


def slab(name, outline, low, high, material, bevel=0.008, segments=3, cutters=()):
    bm = bmesh.new()
    bottom = [bm.verts.new((x, low, z)) for x, z in outline]
    top = [bm.verts.new((x, high, z)) for x, z in outline]
    bm.faces.new(bottom)
    bm.faces.new(top[::-1])
    count = len(outline)
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((bottom[i], top[i], top[j], bottom[j]))
    obj = from_bmesh(name, bm, material)
    for cutter in cutters:
        carve(obj, cutter)
    return soften(obj, bevel, segments)


def carve(obj, cutter):
    cut = obj.modifiers.new("cut", "BOOLEAN")
    cut.operation = "DIFFERENCE"
    cut.solver = "EXACT"
    cut.object = cutter
    bpy.context.view_layer.update()
    apply_modifiers(obj)
    bpy.data.objects.remove(cutter, do_unlink=True)
    return obj


def arc(centre, radius, start, end, steps):
    return [
        (centre[0] + radius * math.cos(start + (end - start) * i / steps), centre[1] + radius * math.sin(start + (end - start) * i / steps))
        for i in range(steps + 1)
    ]


def hull(circles, steps=64):
    points = []
    for (x, z), radius in circles:
        points += arc((x, z), radius, 0, 2 * math.pi, steps)
    points = sorted(set((round(x, 6), round(z, 6)) for x, z in points))

    def half(sequence):
        chain = []
        for p in sequence:
            while len(chain) > 1 and (chain[-1][0] - chain[-2][0]) * (p[1] - chain[-2][1]) - (chain[-1][1] - chain[-2][1]) * (p[0] - chain[-2][0]) <= 1e-9:
                chain.pop()
            chain.append(p)
        return chain[:-1]

    return half(points) + half(points[::-1])


def rounded(width, depth, radius, centre=(0, 0)):
    x, z = centre
    w, d = width / 2 - radius, depth / 2 - radius
    return hull([((x - w, z - d), radius), ((x + w, z - d), radius), ((x + w, z + d), radius), ((x - w, z + d), radius)], 24)


def box(name, size, at, material, bevel=0.006, segments=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=size)
    bmesh.ops.translate(bm, verts=bm.verts, vec=at)
    return soften(from_bmesh(name, bm, material), bevel, segments)


def hose(name, points, radius, material, resolution=10, sides=12):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = sides // 4
    curve.resolution_u = resolution
    curve.use_fill_caps = True
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for knot, point in zip(spline.bezier_points, points):
        knot.co = point
        knot.handle_left_type = knot.handle_right_type = "AUTO"
    source = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(source)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(source.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(source, do_unlink=True)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.clear()
    mesh.materials.append(bpy.data.materials[material])
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return obj


def bolt(name, size, axis, at, material="steel"):
    head = [(size * 0.42, size * 0.62), (size * 0.42, size * 0.95), (size * 0.5, size), (size * 0.9, size), (size, size * 0.88), (size, 0)]
    profile = [(0, size * 0.45), (size * 0.5, size * 0.45)] + head[2:]
    return lathe(name, profile, material, axis, at, 18, 0)


def bolt_circle(name, radius, count, size, axis, at, turn=0.0, material="steel"):
    frame = Matrix.Translation(Vector(at)) @ AXES[axis]
    bolts = []
    for i in range(count):
        angle = turn + 2 * math.pi * i / count
        spot = frame @ Vector((radius * math.cos(angle), radius * math.sin(angle), 0))
        bolts.append(bolt(f"{name}{i}", size, axis, spot, material))
    return bolts


def label(name, text, size, font, material, depth, at, axis="-Y", align="CENTER", spin=0.0):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.size = size
    curve.font = font
    curve.align_x = align
    curve.align_y = "CENTER"
    curve.extrude = depth
    curve.resolution_u = 6
    source = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(source)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(source.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(source, do_unlink=True)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.clear()
    mesh.materials.append(bpy.data.materials[material])
    return place(obj, axis, at, spin)


def fuse(name, parts, parent):
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    merged = bpy.context.view_layer.objects.active
    merged.name = name
    merged.data.name = name
    return adopt(merged, parent)
