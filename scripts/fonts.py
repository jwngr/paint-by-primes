"""Regenerate the checked-in web fonts after npm ci, using fonttools[woff]."""

from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[1]
latin = "".join(chr(i) for i in range(32, 127)) + "·öé‘’“”–—…×∞←↑→↓↗−"


def build(style, weight, text, name=None):
    files = root / "node_modules" / "@fontsource-variable" / "fraunces" / "files"
    font = TTFont(files / f"fraunces-latin-wght-{style}.woff2", recalcTimestamp=False)
    options = subset.Options()
    options.hinting = False
    sub = subset.Subsetter(options)
    sub.populate(text=text)
    sub.subset(font)
    instantiateVariableFont(font, {"wght": weight}, inplace=True)
    font.recalcTimestamp = False
    font.save(root / "src" / "fonts" / f"fraunces-{name or style}.woff2")


build("normal", 560, latin)
build("italic", 500, "prime number")
build("normal", 680, "Paint by Primes", "brand")
