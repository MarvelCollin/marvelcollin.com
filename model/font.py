from pathlib import Path
from array import array

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates
from fontTools.varLib.hvar import add_HVAR

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "node_modules/@fontsource-variable/hubot-sans"
TARGET = ROOT / "src/site/assets"
NAME = "Marvel Sans"


def open_zero(font, name):
    variations = font["gvar"].variations[name]
    glyph = font["glyf"][name]
    ends = glyph.endPtsOfContours
    keep = ends[-2] + 1
    cut = ends[-1] + 1
    glyph.coordinates = GlyphCoordinates(glyph.coordinates[:keep])
    glyph.flags = array("B", glyph.flags[:keep])
    glyph.endPtsOfContours = ends[:-1]
    glyph.numberOfContours -= 1
    for variation in variations:
        variation.coordinates = variation.coordinates[:keep] + variation.coordinates[cut:]
    glyph.recalcBounds(font["glyf"])


def plain_capital_i(font):
    glyphs = font["glyf"]
    metrics = font["hmtx"].metrics
    variations = font["gvar"].variations
    capital = glyphs["I"]
    old_middle = (capital.coordinates[0][0] + capital.coordinates[2][0]) / 2
    (left, low), (_, high), (right, _) = glyphs["H"].coordinates[:3]
    stems = {str(v.axes): (v.coordinates[1][0], v.coordinates[3][0]) for v in variations["H"]}
    moved = {}
    for variation in variations["I"]:
        near, far = stems[str(variation.axes)]
        was = (variation.coordinates[1][0] + variation.coordinates[3][0]) / 2
        moved[str(variation.axes)] = ((near + far) / 2 - was, near + far)
        variation.coordinates = [(near, 0), (near, 0), (far, 0), (far, 0), (0, 0), (near + far, 0), (0, 0), (0, 0)]
    capital.coordinates = GlyphCoordinates([(left, low), (left, high), (right, high), (right, low)])
    capital.flags = array("B", capital.flags[:4])
    capital.endPtsOfContours = [3]
    capital.numberOfContours = 1
    capital.recalcBounds(glyphs)
    metrics["I"] = (left + right, left)
    shift = round((left + right) / 2 - old_middle)
    for name in ("Iacute", "Igrave", "Icircumflex", "Idieresis"):
        accented = glyphs[name]
        accented.components[1].x += shift
        for variation in variations[name]:
            slide, advance = moved[str(variation.axes)]
            x, y = variation.coordinates[1]
            variation.coordinates = [(0, 0), (round(x + slide), y), (0, 0), (advance, 0), (0, 0), (0, 0)]
        accented.recalcBounds(glyphs)
        metrics[name] = (left + right, accented.xMin)
    del font["HVAR"]
    add_HVAR(font)


font = TTFont(SOURCE / "files/hubot-sans-latin-standard-normal.woff2")
for name in ("zero", "zero.tf"):
    open_zero(font, name)
plain_capital_i(font)
for record in font["name"].names:
    record.string = record.toUnicode().replace("Hubot Sans", NAME).replace("HubotSans", NAME.replace(" ", ""))
font.save(TARGET / "marvel-sans.woff2")
(TARGET / "marvel-sans-license.txt").write_text((SOURCE / "LICENSE").read_text(encoding="utf8"), encoding="utf8")
