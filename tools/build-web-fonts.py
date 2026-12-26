"""Build the local BioLens web fonts using official source TTFs.

Usage: python tools/build-web-fonts.py INPUT_DIR
Requires fonttools and brotli. See dist/assets/fonts/README.md for the inputs.
"""

import argparse
from pathlib import Path
from shutil import copyfile

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont


DIST = Path(__file__).resolve().parents[1] / "dist"
DEST = DIST / "assets" / "fonts"
LATIN_AND_SCIENCE = (
    "U+0020-024F,U+02B0-03FF,U+1D00-1EFF,U+2000-22FF,U+2460-24FF,U+FB00-FB06"
)


def chinese_text():
    sources = [
        file for file in DIST.iterdir() if file.suffix in {".html", ".js", ".css"}
    ]
    sources.extend((DIST / "assets").rglob("*.svg"))
    text = "".join(file.read_text(encoding="utf-8") for file in sources)
    return {
        char for char in text
        if 0x2E80 <= ord(char) <= 0x9FFF
        or 0xF900 <= ord(char) <= 0xFAFF
        or 0xFF00 <= ord(char) <= 0xFFEF
        or 0x20000 <= ord(char) <= 0x323AF
    }


def build(source, output, *, chars=None, rename=False):
    font = TTFont(source, recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = ["*"]
    selected = subset.Subsetter(options=options)
    if chars is None:
        selected.populate(unicodes=subset.parse_unicodes(LATIN_AND_SCIENCE))
    else:
        selected.populate(text="".join(sorted(chars)))
    selected.subset(font)
    instantiateVariableFont(font, {"wght": (400, 800)}, inplace=True, updateFontNames=rename)
    if rename:
        for record in font["name"].names:
            if record.nameID not in {1, 3, 4, 6, 16, 18, 21, 25} and record.nameID < 256:
                continue
            name = record.toUnicode()
            record.string = name.replace("Noto Sans SC", "BioLens Sans SC").replace(
                "NotoSansSC", "BioLensSansSC"
            )
    font.flavor = "woff2"
    font.save(output)
    print(f"{output.name}: {len(font.getBestCmap()):,} code points, {output.stat().st_size:,} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    source = parser.parse_args().source
    DEST.mkdir(parents=True, exist_ok=True)
    build(source / "NotoSansSC.ttf", DEST / "biolens-sans-sc.woff2", chars=chinese_text(), rename=True)
    build(source / "SourceSerif4.ttf", DEST / "source-serif-4.woff2")
    build(source / "SourceSerif4-Italic.ttf", DEST / "source-serif-4-italic.woff2")
    for name in ("NotoSansSC-OFL.txt", "SourceSerif4-OFL.txt"):
        copyfile(source / name, DEST / name)


if __name__ == "__main__":
    main()
