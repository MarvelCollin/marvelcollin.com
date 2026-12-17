import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy

import kit
import materials
import robot
import scene

arguments = sys.argv[sys.argv.index("--") + 1:]
out, name = arguments[0], arguments[1]
samples = int(arguments[2]) if len(arguments) > 2 else 96
view = arguments[3] if len(arguments) > 3 else "stack"
SCHEMES = {
    "mint": {"shell": "#eef0ec", "accent": "#e2401d", "mark": "#15201c", "room": "#a9c9b8", "letters": "#12201a"},
    "yellow": {"shell": "#f1f0ea", "accent": "#e2401d", "mark": "#1a1a16", "room": "#f2b90c", "letters": "#17160f"},
    "blue": {"shell": "#f2b90c", "accent": "#1a1d20", "mark": "#14171a", "room": "#8fb7d6", "letters": "#f4f5f2"},
    "coral": {"shell": "#f0efe9", "accent": "#17191b", "mark": "#17191b", "room": "#ec5a38", "letters": "#fbf4ec"},
}
kit.reset()
materials.build(SCHEMES[name])
fonts = {key: bpy.data.fonts.load(os.path.join(HERE, "..", ".tmp", "model", f"{key}.ttf")) for key in ("bold", "black", "blacknarrow")}

LAYOUTS = {
    "stack": {"stage": (0.75, -0.42, 0), "robot": (2.02, -0.12, 0), "turn": 13, "lines": [("Marvel", (-0.98, 2.1)), ("Collin", (-1.2, 1.03))], "size": 1.48, "camera": ((0, -9.3, 1.3), (0, 0, 1.3), 18.6)},
    "close": {"stage": (0.75, -0.42, 0), "robot": (2.02, -0.12, 0), "turn": 13, "lines": [("Marvel", (-0.98, 2.1)), ("Collin", (-1.2, 1.03))], "size": 1.48, "camera": ((0.6, -5.2, 1.5), (1.65, 0, 1.12), 20)},
    "line": {"stage": (-0.55, -0.4, 0), "robot": (0.85, -0.1, 0), "turn": 14, "lines": [("Marvel Collin", (0, 1.95))], "size": 1.0, "camera": ((0, -9.2, 1.2), (0, 0, 1.22), 18)},
}
layout = LAYOUTS[view]
stand = kit.joint("stand")
stand.location = layout["stage"]
table = scene.stage(stand)
part = scene.spring(table)
part.location.z = scene.STAGE_TOP
joints = robot.build()
joints["root"].location = layout["robot"]
joints["root"].rotation_euler.z = math.radians(180)
joints["yaw"].rotation_euler.z = math.radians(layout["turn"])
joints["lift"].rotation_euler.y = math.radians(-6)
joints["bend"].rotation_euler.y = math.radians(-4)
joints["pitch"].rotation_euler.y = math.radians(78)
scene.room()
for line, (x, z) in layout["lines"]:
    scene.letters(line, fonts["black"], layout["size"], (x, scene.WALL - 0.03, z))
direction = (-0.5, 0.78, -0.4)
scene.sun(direction, 5.0)
scene.window(direction, (0.0, scene.WALL, 1.7), 4, 3, (1.0, 0.86), 0.1)

world = bpy.data.worlds.new("world")
bpy.context.scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.86, 0.93, 1.0, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.62

scene.camera(*layout["camera"])

settings = bpy.context.scene
settings.render.engine = "CYCLES"
preferences = bpy.context.preferences.addons["cycles"].preferences
preferences.compute_device_type = "OPTIX"
preferences.get_devices()
for device in preferences.devices:
    device.use = device.type == "OPTIX"
settings.cycles.device = "GPU"
settings.cycles.samples = samples
settings.cycles.use_denoising = True
settings.view_settings.view_transform = "Khronos PBR Neutral"
settings.render.resolution_x, settings.render.resolution_y = 1440, 810
settings.render.filepath = out
bpy.ops.render.render(write_still=True)
print("TRIANGLES", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons))
