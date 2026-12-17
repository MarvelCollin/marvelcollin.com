import math

from kit import bolt, bolt_circle, box, drum, fuse, hose, hull, joint, lathe, ring, rounded, slab

SHOULDER = (0.09, 0, 0.64)
UPPER = 0.98
FORE = 0.94
TOOL = 0.43


def finned_motor(name, axis, at, radius, length):
    x, y, z = at
    parts = [drum(f"{name}_core", radius * 0.86, 0, length * 0.98, "graphite", axis, at, 48)]
    fins = 9
    for i in range(fins):
        low = length * (0.16 + 0.066 * i)
        parts.append(ring(f"{name}_fin{i}", radius, radius * 0.8, low, low + length * 0.03, "graphite", axis, at, 48, 0.0012))
    parts.append(drum(f"{name}_flange", radius * 1.08, 0, length * 0.1, "shell", axis, at, 48, 0.004))
    parts.append(lathe(f"{name}_cap", [(0, length * 0.8), (radius * 1.02, length * 0.8), (radius * 1.02, length * 0.94), (radius * 0.84, length), (0, length)], "graphite", axis, at, 48, 0.004))
    parts.append(ring(f"{name}_band", radius * 1.035, radius * 0.9, length * 0.84, length * 0.885, "accent", axis, at, 48, 0.001))
    parts += bolt_circle(f"{name}_bolt", radius * 0.62, 4, 0.008, axis, tuple(a + b for a, b in zip(at, {"Y": (0, length, 0), "-Y": (0, -length, 0), "Z": (0, 0, length), "X": (length, 0, 0), "-X": (-length, 0, 0)}[axis])), math.pi / 4)
    return parts


def base(parent):
    plate = slab("plate", rounded(0.7, 0.7, 0.09), 0, 0.028, "graphite", 0.004)
    plate.data.transform(__import__("mathutils").Matrix.Rotation(math.radians(90), 4, "X"))
    plate.data.transform(__import__("mathutils").Matrix.Translation((0, 0, 0.028)))
    parts = [plate]
    for x in (-0.285, 0.285):
        for y in (-0.285, 0.285):
            parts.append(drum("washer", 0.034, 0.028, 0.034, "steel", "Z", (x, y, 0), 32, 0.0015))
            parts.append(drum("nut", 0.022, 0.034, 0.056, "steel", "Z", (x, y, 0), 6, 0.002))
            parts.append(drum("stud", 0.011, 0.05, 0.078, "steel", "Z", (x, y, 0), 20, 0.002))
    parts.append(lathe("pedestal", [(0, 0.028), (0.285, 0.028), (0.285, 0.058), (0.262, 0.074), (0.232, 0.13), (0.222, 0.2), (0.222, 0.225), (0.258, 0.246), (0.258, 0.28), (0, 0.28)], "shell", bevel=0.005, segments=112))
    parts.append(ring("seam", 0.25, 0.2, 0.28, 0.292, "rubber", segments=112))
    parts.append(ring("turn_ring", 0.262, 0.2, 0.292, 0.306, "accent", segments=112))
    parts += bolt_circle("foot", 0.272, 12, 0.0105, "Z", (0, 0, 0.058), math.pi / 12)
    parts.append(box("junction", (0.13, 0.25, 0.13), (-0.275, 0, 0.145), "graphite", 0.012))
    parts.append(box("junction_lid", (0.012, 0.21, 0.092), (-0.345, 0, 0.145), "shell", 0.004))
    for y in (-0.062, 0.0, 0.062):
        parts.append(drum("socket", 0.024, 0, 0.034, "steel", "-X", (-0.348, y, 0.145), 32, 0.003))
        parts.append(hose("lead", [(-0.375, y, 0.145), (-0.46, y, 0.135), (-0.54, y * 1.4, 0.03), (-0.9, y * 1.6 + 0.08, 0.016), (-1.7, y * 1.4 + 0.5, 0.016), (-2.6, y + 0.9, 0.016)], 0.0145, "rubber"))
    return fuse("base_mesh", parts, parent)


def turret(parent):
    sx, _, sz = SHOULDER
    parts = [lathe("table", [(0, 0.306), (0.25, 0.306), (0.25, 0.365), (0.22, 0.388), (0, 0.388)], "shell", bevel=0.006, segments=112)]
    cheek = hull([((-0.15, 0.395), 0.035), ((0.19, 0.395), 0.035), ((sx, sz), 0.168)], 72)
    for side in (-1, 1):
        low, high = sorted((side * 0.112, side * 0.182))
        parts.append(slab("cheek", cheek, low, high, "shell", 0.011, 4))
    parts.append(box("saddle", (0.3, 0.24, 0.12), (0.01, 0, 0.41), "shell", 0.014))
    parts.append(box("spine", (0.07, 0.23, 0.24), (-0.1, 0, 0.5), "shell", 0.016))
    parts += finned_motor("yaw_motor", "Z", (-0.205, 0, 0.37), 0.062, 0.25)
    parts += finned_motor("lift_motor", "Y", (sx, 0.18, sz), 0.108, 0.25)
    parts.append(drum("hub", 0.132, 0.18, 0.198, "graphite", "-Y", (sx, 0, sz), 80, 0.004))
    parts.append(ring("hub_ring", 0.14, 0.116, 0.182, 0.203, "accent", "-Y", (sx, 0, sz)))
    parts.append(drum("hub_cap", 0.06, 0.196, 0.212, "steel", "-Y", (sx, 0, sz), 64, 0.004))
    parts += bolt_circle("hub_bolt", 0.09, 8, 0.0095, "-Y", (sx, -0.198, sz), math.pi / 8)
    parts += bolt_circle("table_bolt", 0.235, 16, 0.0075, "Z", (0, 0, 0.376), math.pi / 16)
    parts.append(hose("whip", [(sx - 0.02, 0.36, sz + 0.1), (sx - 0.1, 0.33, sz + 0.16), (-0.12, 0.22, sz - 0.02), (-0.2, 0.15, 0.45), (-0.2, 0.1, 0.38)], 0.0115, "rubber"))
    return fuse("turret_mesh", parts, parent)


def upper_arm(parent):
    outline = hull([((0, 0), 0.15), ((0, UPPER), 0.118)], 96)
    cutters = []
    for side in (-1, 1):
        low, high = sorted((side * 0.066, side * 0.14))
        cutters.append(slab("pocket", hull([((0, 0.262), 0.083), ((0, UPPER - 0.23), 0.064)], 48), low, high, "shell", 0))
    parts = [slab("beam", outline, -0.1, 0.1, "shell", 0.012, 4, cutters)]
    for side, axis in ((-1, "-Y"), (1, "Y")):
        low, high = sorted((side * 0.05, side * 0.0665))
        parts.append(slab("web", hull([((0, 0.262), 0.079), ((0, UPPER - 0.23), 0.06)], 48), low, high, "graphite", 0.001, 1))
        parts += [bolt(f"web_bolt{z}", 0.0075, axis, (x, side * 0.0665, z)) for x, z in ((0, 0.205), (0, UPPER - 0.19))]
    for z in (0.33, 0.66):
        parts.append(box("clip", (0.036, 0.076, 0.03), (-0.146 + z * 0.03, 0, z), "graphite", 0.005))
    for y in (-0.02, 0.02):
        parts.append(hose("run", [(-0.06, y, -0.13), (-0.165, y, 0.02), (-0.153, y, 0.33), (-0.143, y, 0.66), (-0.15, y, UPPER - 0.06)], 0.0125, "rubber"))
    return fuse("upper_mesh", parts, parent)


def elbow(parent):
    parts = []
    fork = hull([((0, 0), 0.124), ((0.2, 0.012), 0.112)], 72)
    for side in (-1, 1):
        low, high = sorted((side * 0.104, side * 0.158))
        parts.append(slab("fork", fork, low, high, "shell", 0.01, 4))
    parts.append(slab("neck", hull([((0.215, -0.04), 0.07), ((0.215, 0.06), 0.07), ((0.3, -0.03), 0.07), ((0.3, 0.04), 0.07)], 40), -0.15, 0.15, "shell", 0.018, 4))
    parts.append(lathe("collar", [(0, 0.35), (0.126, 0.35), (0.126, 0.4), (0.112, 0.418), (0, 0.418)], "shell", "X", bevel=0.005))
    parts.append(ring("roll_ring", 0.116, 0.07, 0.418, 0.43, "accent", "X"))
    parts += finned_motor("elbow_motor", "Y", (0, 0.156, 0), 0.084, 0.2)
    parts.append(drum("elbow_hub", 0.098, 0.156, 0.172, "graphite", "-Y", (0, 0, 0), 72, 0.004))
    parts.append(ring("elbow_ring", 0.105, 0.085, 0.158, 0.177, "accent", "-Y"))
    parts.append(drum("elbow_cap", 0.043, 0.17, 0.184, "steel", "-Y", (0, 0, 0), 56, 0.003))
    parts += bolt_circle("elbow_bolt", 0.066, 6, 0.0085, "-Y", (0, -0.172, 0), 0)
    parts += finned_motor("roll_motor", "-X", (0.235, 0, 0.152), 0.05, 0.2)
    parts.append(box("roll_mount", (0.07, 0.11, 0.1), (0.262, 0, 0.14), "shell", 0.012))
    return fuse("elbow_mesh", parts, parent)


def forearm(parent):
    parts = [lathe("sleeve", [(0, 0.43), (0.108, 0.43), (0.108, 0.455), (0.094, 0.478), (0.08, 0.7), (0.08, 0.735), (0.092, 0.75), (0.092, 0.782), (0, 0.782)], "shell", "X", bevel=0.005)]
    parts.append(ring("sleeve_band", 0.0865, 0.06, 0.565, 0.6, "graphite", "X"))
    tine = hull([((0.765, 0), 0.066), ((FORE, 0), 0.066)], 56)
    for side in (-1, 1):
        low, high = sorted((side * 0.056, side * 0.09))
        parts.append(slab("tine", tine, low, high, "shell", 0.008, 4))
        axis = "Y" if side > 0 else "-Y"
        parts.append(drum("tine_hub", 0.049, 0.088, 0.099, "graphite", axis, (FORE, 0, 0), 56, 0.003))
        parts.append(ring("tine_ring", 0.054, 0.043, 0.089, 0.1025, "accent", axis, (FORE, 0, 0), 56, 0.001))
        parts += bolt_circle("tine_bolt", 0.027, 4, 0.0065, axis, (FORE, side * 0.099, 0), math.pi / 4)
    parts += bolt_circle("sleeve_bolt", 0.1, 8, 0.0065, "X", (0.455, 0, 0), math.pi / 8)
    parts.append(hose("sleeve_run", [(0.47, 0, 0.112), (0.56, 0, 0.108), (0.7, 0, 0.102), (0.79, 0, 0.104), (0.86, 0, 0.1)], 0.011, "rubber"))
    for x in (0.53, 0.73):
        parts.append(box("sleeve_clip", (0.026, 0.044, 0.036), (x, 0, 0.1), "graphite", 0.004))
    return fuse("forearm_mesh", parts, parent)


def wrist(parent):
    parts = [drum("knuckle", 0.062, -0.052, 0.052, "shell", "Y", (0, 0, 0), 64, 0.008)]
    parts.append(lathe("nose", [(0, 0), (0.05, 0), (0.05, 0.07), (0.056, 0.082), (0.056, 0.102), (0, 0.102)], "shell", "X", bevel=0.004))
    parts.append(ring("nose_ring", 0.053, 0.03, 0.102, 0.11, "accent", "X", bevel=0.001))
    return fuse("wrist_mesh", parts, parent)


def gripper(parent):
    parts = [drum("flange", 0.054, 0.11, 0.13, "steel", "X", bevel=0.003)]
    parts += bolt_circle("flange_bolt", 0.041, 6, 0.006, "X", (0.13, 0, 0))
    parts.append(lathe("adapter", [(0, 0.13), (0.034, 0.13), (0.034, 0.15), (0.05, 0.16), (0.05, 0.178), (0, 0.178)], "graphite", "X", bevel=0.003))
    parts.append(box("palm", (0.092, 0.216, 0.094), (0.222, 0, 0), "shell", 0.013, 4))
    parts.append(box("palm_face", (0.016, 0.2, 0.07), (0.27, 0, 0), "graphite", 0.004))
    parts.append(box("rail", (0.012, 0.19, 0.016), (0.281, 0, 0), "steel", 0.002))
    for side in (-1, 1):
        parts.append(box("palm_side", (0.06, 0.006, 0.056), (0.222, side * 0.109, 0), "graphite", 0.002))
    parts.append(box("eye_mount", (0.03, 0.05, 0.05), (0.2, 0, 0.066), "graphite", 0.006))
    parts.append(drum("eye_body", 0.033, 0.168, 0.262, "graphite", "X", (0, 0, 0.1), 56, 0.005))
    parts.append(ring("eye_ring", 0.0335, 0.0235, 0.258, 0.27, "accent", "X", (0, 0, 0.1), 56, 0.0015))
    parts.append(lathe("eye_lens", [(0, 0.2695), (0.008, 0.269), (0.016, 0.2665), (0.0235, 0.262), (0.0235, 0.255), (0, 0.255)], "glass", "X", (0, 0, 0.1), 48, 0))
    return fuse("gripper_mesh", parts, parent)


def finger(name, parent, side):
    pad = side * 0.0
    parts = [box("carriage", (0.03, 0.05, 0.062), (0.295, pad + side * 0.02, 0), "graphite", 0.004)]
    parts.append(box("blade", (0.125, 0.018, 0.05), (0.366, side * 0.022, 0), "steel", 0.004))
    parts.append(box("gusset", (0.04, 0.026, 0.03), (0.325, side * 0.034, 0), "steel", 0.005))
    parts.append(box("pad", (0.066, 0.011, 0.044), (0.394, side * 0.0085, 0), "rubber", 0.003))
    for x in (0.372, 0.416):
        parts.append(bolt("pad_bolt", 0.005, "Y" if side > 0 else "-Y", (x, side * 0.031, 0)))
    return fuse(f"{name}_mesh", parts, parent)


def build():
    root = joint("robot")
    base(root)
    yaw = joint("yaw", root)
    turret(yaw)
    lift = joint("lift", yaw, SHOULDER)
    upper_arm(lift)
    bend = joint("bend", lift, (0, 0, UPPER))
    elbow(bend)
    roll = joint("roll", bend)
    forearm(roll)
    pitch = joint("pitch", roll, (FORE, 0, 0))
    wrist(pitch)
    twist = joint("twist", pitch)
    gripper(twist)
    for name, side in (("left", 1), ("right", -1)):
        grip = joint(name, twist, (0, side * 0.04, 0))
        finger(name, grip, side)
    return {"root": root, "yaw": yaw, "lift": lift, "bend": bend, "roll": roll, "pitch": pitch, "twist": twist}
