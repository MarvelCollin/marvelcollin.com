import bpy


def linear(hex_colour):
    channels = [int(hex_colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1]


def paint(name, colour, roughness, metallic=0.0, coat=0.0):
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = linear(colour)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    shader.inputs["Coat Weight"].default_value = coat
    shader.inputs["Coat Roughness"].default_value = 0.12
    return material


def build(scheme):
    paint("shell", scheme["shell"], 0.34, 0, 0.6)
    paint("graphite", "#24282b", 0.46, 0.25)
    paint("steel", "#c3c7c8", 0.24, 1)
    paint("rubber", "#15171a", 0.78)
    paint("accent", scheme["accent"], 0.38, 0, 0.4)
    paint("glass", "#05070a", 0.04, 0, 1)
    paint("mark", scheme["mark"], 0.5)
    paint("room", scheme["room"], 0.62)
    paint("letters", scheme["letters"], 0.42, 0, 0.3)
    paint("seat", "#d8371b", 0.34, 0, 0.6)
    paint("spring", "#b9bec0", 0.16, 1)
    paint("back", "#8d8a80", 0.9)
    for name, strength in (("strip", 9.0), ("soft", 5.5)):
        glow = paint(name, "#ffffff", 0.9)
        shader = glow.node_tree.nodes["Principled BSDF"]
        shader.inputs["Emission Color"].default_value = (1, 0.98, 0.95, 1)
        shader.inputs["Emission Strength"].default_value = strength
