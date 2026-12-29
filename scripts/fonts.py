"""Regenerate the checked-in web fonts after npm ci, using fonttools[woff]."""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
latin = "".join(chr(i) for i in range(32, 127)) + "·öé‘’“”–—…×∞←↑→↓↗−"


def build(source, name, text, weight=None):
    font = TTFont(root / "node_modules" / source, recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    sub = subset.Subsetter(options)
    sub.populate(text=text)
    sub.subset(font)
    if weight is not None:
        instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.recalcTimestamp = False
    font.save(root / "src" / "fonts" / f"{name}.woff2")


fraunces = "@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2"
build(fraunces, "fraunces-normal", latin, 560)
build(fraunces, "fraunces-brand", "Paint by Primes", 680)
build("@fontsource/anton/files/anton-latin-400-normal.woff2", "anton", "ABCDEFGHIJKLMNOPQRSTUVWXYZ .")
