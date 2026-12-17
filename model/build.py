import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy
import numpy
from mathutils import Vector

import kit
import layout
import materials
import robot
import scene

OUT = os.path.join(HERE, "..", ".tmp", "model", "out")
ONLY = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
os.makedirs(OUT, exist_ok=True)
kit.reset()
materials.build(layout.SCHEME)
fonts = {key: bpy.data.fonts.load(os.path.join(HERE, "..", ".tmp", "model", f"{key}.ttf")) for key in ("bold", "black")}

stand = kit.joint("stand")
table = scene.stage(stand)
part = scene.spring(stand)
joints = robot.build()
words = {}
for line in ("Marvel", "Collin"):
    words[line] = scene.letters(line, fonts["black"], 1.48, (0, 0, 0))
    words[line].name = f"word_{line.lower()}"
for name, parent, at in (("hose_start", joints["lift"], (-0.15, 0, robot.UPPER - 0.1)), ("hose_end", joints["bend"], (0.06, 0, 0.16))):
    kit.joint(name, parent, at)

settings = bpy.context.scene
settings.render.engine = "CYCLES"
preferences = bpy.context.preferences.addons["cycles"].preferences
preferences.compute_device_type = "OPTIX"
preferences.get_devices()
for device in preferences.devices:
    device.use = device.type == "OPTIX"
settings.cycles.device = "GPU"
settings.view_settings.view_transform = "Standard"


def wants(step):
    return not ONLY or step in ONLY


def target(names, image):
    for name in names:
        tree = bpy.data.materials[name].node_tree
        for node in [n for n in tree.nodes if n.type == "TEX_IMAGE"]:
            tree.nodes.remove(node)
        node = tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        tree.nodes.active = node


def pixels(image):
    data = numpy.empty(image.size[0] * image.size[1] * 4, dtype=numpy.float32)
    image.pixels.foreach_get(data)
    return data.reshape(image.size[1], image.size[0], 4)[::-1, :, :3]


def choose(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


solids = [o for o in bpy.data.objects if o.type == "MESH" and not o.name.startswith("word_") and o.name != "coil"]
for obj in solids:
    for layer in list(obj.data.uv_layers):
        obj.data.uv_layers.remove(layer)
    obj.data.uv_layers.new(name="UVMap")
choose(solids)
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=0.0012, area_weight=0.4, scale_to_bounds=False)
bpy.ops.object.mode_set(mode="OBJECT")

if wants("ao"):
    joints["lift"].rotation_euler.y = math.radians(-6)
    joints["pitch"].rotation_euler.y = math.radians(70)
    joints["root"].location = (3, 0, 0)
    part.location.z = scene.STAGE_TOP
    for word in words.values():
        word.hide_render = True
    floor = kit.box("floor", (20, 20, 0.02), (0, 0, -0.011), "room", 0)
    occlusion = bpy.data.images.new("occlusion", 2048, 2048, float_buffer=True)
    occlusion.colorspace_settings.name = "Non-Color"
    target([m.name for m in bpy.data.materials], occlusion)
    world = bpy.data.worlds.new("ao")
    world.light_settings.distance = 0.6
    settings.world = world
    settings.cycles.samples = 256
    settings.render.bake.margin = 6
    choose(solids)
    bpy.ops.object.bake(type="AO")
    numpy.save(os.path.join(OUT, "ao.npy"), pixels(occlusion))
    bpy.data.objects.remove(floor, do_unlink=True)
    for word in words.values():
        word.hide_render = False
    joints["lift"].rotation_euler.y = joints["pitch"].rotation_euler.y = 0
    joints["root"].location = (0, 0, 0)
    part.location.z = 0

if wants("glb"):
    everything = [o for o in bpy.data.objects]
    choose(everything)
    for material in bpy.data.materials:
        for node in [n for n in material.node_tree.nodes if n.type == "TEX_IMAGE"]:
            material.node_tree.nodes.remove(node)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "lab-raw.glb"), export_format="GLB", use_selection=True, export_apply=False, export_morph=True, export_morph_normal=True, export_animations=False, export_yup=True, export_texcoords=True, export_normals=True)

stand.location = layout.STAGE
joints["root"].location = layout.ROBOT
joints["root"].rotation_euler.z = math.pi
part.location.z = scene.STAGE_TOP
cove = scene.room()
scene.sun(layout.SUN, layout.SUN_STRENGTH)
scene.window(layout.SUN, (0, scene.WALL, 1.7), 4, 3, (1.0, 0.86), 0.1)
sky = bpy.data.worlds.new("sky")
settings.world = sky
sky.use_nodes = True
sky.node_tree.nodes["Background"].inputs[0].default_value = layout.SKY
sky.node_tree.nodes["Background"].inputs[1].default_value = layout.SKY_STRENGTH
for word in words.values():
    word.hide_render = True
arm = [o for o in solids if o.name.split("_")[0] in ("turret", "upper", "elbow", "forearm", "wrist", "gripper", "left", "right")]

if wants("light"):
    for obj in arm:
        obj.hide_render = True
    part.children_recursive[1].hide_render = False
    for obj in part.children_recursive:
        obj.hide_render = True
    bake = settings.render.bake
    bake.use_pass_direct = bake.use_pass_indirect = True
    bake.use_pass_color = False
    bake.margin = 4
    results = {}
    for name, sky_on, indirect, samples in (("all", True, True, 3000), ("sun", False, False, 1024)):
        image = bpy.data.images.new(name, 1536, 1536, float_buffer=True)
        image.colorspace_settings.name = "Non-Color"
        target(["room"], image)
        sky.node_tree.nodes["Background"].inputs[1].default_value = layout.SKY_STRENGTH if sky_on else 0
        bake.use_pass_indirect = indirect
        settings.cycles.samples = samples
        choose([cove])
        bpy.ops.object.bake(type="DIFFUSE")
        results[name] = pixels(image)
    sky.node_tree.nodes["Background"].inputs[1].default_value = layout.SKY_STRENGTH
    numpy.save(os.path.join(OUT, "light.npy"), numpy.clip(results["all"] - results["sun"], 0, None))

if wants("env"):
    bpy.data.materials["room"].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = materials.linear("#efd394")
    for obj in solids + [o for o in bpy.data.objects if o.name == "coil"]:
        obj.hide_render = True
    for word, (x, z) in (("Marvel", (-0.98, 2.1)), ("Collin", (-1.2, 1.03))):
        words[word].hide_render = False
        words[word].location = (x, scene.WALL - 0.03, z)
    bpy.data.objects["window_mesh"].hide_render = False
    scene.overhead()
    probe = scene.camera((1.3, -0.5, 1.15), (1.3, 5, 1.15), 40)
    probe.data.type = "PANO"
    probe.data.panorama_type = "EQUIRECTANGULAR"
    settings.render.resolution_x, settings.render.resolution_y = 768, 384
    settings.cycles.samples = 512
    settings.cycles.use_denoising = True
    settings.render.image_settings.file_format = "OPEN_EXR"
    settings.render.image_settings.color_depth = "16"
    settings.render.image_settings.exr_codec = "DWAA"
    settings.render.filepath = os.path.join(OUT, "room.exr")
    bpy.ops.render.render(write_still=True)

json.dump({"triangles": sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)}, open(os.path.join(OUT, "stats.json"), "w"))
