import math

import bmesh
import bpy
from mathutils import Vector

from kit import adopt, apply_modifiers, bolt_circle, box, drum, from_bmesh, fuse, joint, label, lathe, place, ring, soften

STAGE = (1.42, 0, 0)
STAGE_TOP = 0.3
WALL = 1.75
SPRING = {"wire": 0.021, "coil": 0.118, "turns": 7.2, "free": 0.43, "pressed": 0.25}


def stage(parent):
    parts = [
        lathe("foot", [(0, 0), (0.52, 0), (0.52, 0.03), (0.49, 0.05), (0.49, 0.19), (0.5, 0.2), (0, 0.2)], "graphite", segments=128, bevel=0.004),
        ring("gap", 0.485, 0.4, 0.2, 0.216, "accent", segments=128),
    ]
    parts += bolt_circle("foot_bolt", 0.505, 24, 0.0075, "Z", (0, 0, 0.03), math.pi / 24)
    fuse("stage_base", parts, parent)
    table = joint("turntable", parent)
    top = [
        lathe("plate", [(0, 0.216), (0.52, 0.216), (0.52, STAGE_TOP - 0.006), (0.514, STAGE_TOP), (0.43, STAGE_TOP), (0.426, STAGE_TOP - 0.006), (0.412, STAGE_TOP - 0.006), (0.408, STAGE_TOP), (0.27, STAGE_TOP), (0.267, STAGE_TOP - 0.004), (0.259, STAGE_TOP - 0.004), (0.256, STAGE_TOP), (0, STAGE_TOP)], "steel", segments=160, bevel=0.0015),
    ]
    top += bolt_circle("plate_bolt", 0.47, 8, 0.011, "Z", (0, 0, STAGE_TOP - 0.004))
    fuse("stage_top", top, table)
    return table


def coil(length):
    wire, radius, turns = SPRING["wire"], SPRING["coil"], SPRING["turns"]
    rings, sides = 420, 20
    low, high = wire, length - wire
    dead = 1.0
    points = []
    for i in range(rings + 1):
        turn = turns * i / rings
        solid = wire * 2.02
        if turn < dead:
            z = low + solid * turn * 0.9
        elif turn > turns - dead:
            z = high - solid * (turns - turn) * 0.9
        else:
            start, end = low + solid * 0.9, high - solid * 0.9
            t = (turn - dead) / (turns - 2 * dead)
            z = start + (end - start) * t
        angle = 2 * math.pi * turn
        points.append(Vector((radius * math.cos(angle), radius * math.sin(angle), z)))
    verts = []
    for i, centre in enumerate(points):
        tangent = (points[min(i + 1, rings)] - points[max(i - 1, 0)]).normalized()
        outward = Vector((centre.x, centre.y, 0)).normalized()
        upward = tangent.cross(outward).normalized()
        for s in range(sides):
            a = 2 * math.pi * s / sides
            verts.append(centre + outward * wire * math.cos(a) + upward * wire * math.sin(a))
    faces = []
    for i in range(rings):
        for s in range(sides):
            n = (s + 1) % sides
            faces.append((i * sides + s, (i + 1) * sides + s, (i + 1) * sides + n, i * sides + n))
    faces += [tuple(range(sides)), tuple(range(rings * sides, (rings + 1) * sides))[::-1]]
    return verts, faces


def spring(parent):
    root = joint("part", parent)
    seat = lathe("seat_low", [(0, 0), (0.172, 0), (0.172, 0.03), (0.16, 0.042), (0.088, 0.042), (0.088, 0.075), (0.078, 0.085), (0, 0.085)], "seat", segments=96, bevel=0.003)
    fuse("seat_bottom", [seat] + bolt_circle("seat_low_bolt", 0.158, 6, 0.007, "Z", (0, 0, 0.034)), root)
    verts, faces = coil(SPRING["free"])
    mesh = bpy.data.meshes.new("coil")
    mesh.from_pydata([v + Vector((0, 0, 0.042)) for v in verts], [], faces)
    mesh.materials.append(bpy.data.materials["spring"])
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    body = bpy.data.objects.new("coil", mesh)
    bpy.context.collection.objects.link(body)
    adopt(body, root)
    body.shape_key_add(name="free")
    pressed = body.shape_key_add(name="pressed")
    for vertex, target in zip(pressed.data, coil(SPRING["pressed"])[0]):
        vertex.co = target + Vector((0, 0, 0.042))
    pressed.value = 0
    body.active_shape_key_index = 0
    head = joint("head", root, (0, 0, 0.042 + SPRING["free"]))
    cap = [
        lathe("seat_high", [(0, -0.043), (0.078, -0.043), (0.088, -0.033), (0.088, 0), (0.172, 0), (0.172, 0.036), (0.16, 0.048), (0.06, 0.048), (0.052, 0.056), (0, 0.056)], "seat", segments=96, bevel=0.003),
        lathe("grip_stem", [(0, 0.05), (0.03, 0.05), (0.03, 0.09), (0.0235, 0.096), (0.0235, 0.14), (0.03, 0.146), (0.03, 0.168), (0.026, 0.174), (0, 0.174)], "steel", segments=56, bevel=0.0015),
    ]
    cap += bolt_circle("seat_high_bolt", 0.118, 6, 0.011, "Z", (0, 0, 0.047))
    fuse("seat_top", cap, head)
    return root


def room():
    half, front, height, curve = 8.0, -6.0, 8.0, 0.55
    profile = [(front, 0.0), (WALL - curve, 0.0)]
    steps = 18
    for i in range(1, steps + 1):
        angle = -math.pi / 2 + (math.pi / 2) * i / steps
        profile.append((WALL - curve + curve * math.cos(angle), curve + curve * math.sin(angle)))
    profile.append((WALL, height))
    bm = bmesh.new()
    rows = [[bm.verts.new((x, y, z)) for y, z in profile] for x in (-half, half)]
    for i in range(len(profile) - 1):
        bm.faces.new((rows[0][i], rows[1][i], rows[1][i + 1], rows[0][i + 1]))
    lengths = [0.0]
    for (y0, z0), (y1, z1) in zip(profile, profile[1:]):
        lengths.append(lengths[-1] + math.hypot(y1 - y0, z1 - z0))
    layer = bm.loops.layers.uv.new("UVMap")
    where = {vertex: (column, i) for column in (0, 1) for i, vertex in enumerate(rows[column])}
    for face in bm.faces:
        for loop in face.loops:
            column, i = where[loop.vert]
            loop[layer].uv = (column, lengths[i] / lengths[-1])
    obj = from_bmesh("cove", bm, "room")
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
        if polygon.normal.dot(Vector((0, -1, 1))) < 0:
            polygon.flip()
    return obj


def letters(text, font, size, at, depth=0.05):
    from mathutils import Matrix
    obj = label("letters", text, size, font, "letters", depth / 2, (0, 0, 0))
    for polygon in obj.data.polygons:
        polygon.use_smooth = False
    soften(obj, 0.006, 2)
    obj.data.transform(Matrix.Translation(at))
    return obj


def sun(direction, strength=4.2, angle=0.9, colour=(1.0, 0.94, 0.84)):
    light = bpy.data.lights.new("sun", "SUN")
    light.energy = strength
    light.angle = math.radians(angle)
    light.color = colour
    obj = bpy.data.objects.new("sun", light)
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler()
    return obj


def window(direction, centre, columns=3, rows=2, pane=(1.25, 1.35), bar=0.13, border=9.0, distance=7.0):
    toward = Vector(direction).normalized()
    frame = joint("window")
    frame.location = Vector(centre) - toward * distance
    frame.rotation_euler = toward.to_track_quat("-Z", "Y").to_euler()
    width, height = columns * pane[0] + (columns + 1) * bar, rows * pane[1] + (rows + 1) * bar
    parts = []
    for i in range(columns + 1):
        x = -width / 2 + bar / 2 + i * (pane[0] + bar)
        parts.append(box("mullion", (bar, height, 0.04), (x, 0, 0), "graphite", 0))
    for j in range(rows + 1):
        y = -height / 2 + bar / 2 + j * (pane[1] + bar)
        parts.append(box("transom", (width, bar, 0.04), (0, y, 0), "graphite", 0))
    for x, y, w, h in ((-width / 2 - border / 2, 0, border, height + 2 * border), (width / 2 + border / 2, 0, border, height + 2 * border), (0, height / 2 + border / 2, width, border), (0, -height / 2 - border / 2, width, border)):
        parts.append(box("wall", (w, h, 0.04), (x, y, 0), "graphite", 0))
    panel = fuse("window_mesh", parts, frame)
    panel.visible_camera = panel.visible_diffuse = panel.visible_glossy = panel.visible_transmission = False
    return frame


def overhead():
    dark = box("ceiling", (14, 12, 0.1), (0, -2.5, 7.2), "graphite", 0)
    strips = []
    for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
        strips.append(box(f"strip{i}", (0.5, 7.5, 0.04), (x, -2.5, 7.1), "strip", 0))
    back = box("back_wall", (14, 0.1, 8), (0, -8.5, 3.6), "back", 0)
    soft = box("softbox", (5.5, 0.05, 2.6), (-3.4, -8.3, 3.9), "soft", 0)
    slit = box("slit", (0.7, 0.05, 5.5), (4.2, -8.3, 3.4), "soft", 0)
    return [dark, back, soft, slit] + strips


def camera(at, target, lens_angle):
    data = bpy.data.cameras.new("camera")
    data.sensor_fit = "VERTICAL"
    data.angle_y = math.radians(lens_angle)
    obj = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(obj)
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = obj
    return obj
