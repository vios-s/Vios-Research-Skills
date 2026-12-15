"""Build the Chinese heading font: Noto Serif SC, weight 500, subset to the
characters the page actually uses.

Output: assets/fonts/NotoSerifSC-500-subset.woff2  (used by css/tokens.css)

Rerun whenever Chinese copy changes (js/strings/zh.js, Chinese text in
index.html, or Chinese strings in js/viz/*.js):

    python tools/build-cjk-subset.py [--source PATH] [--weight 500]

Needs fonttools and brotli:  pip install fonttools brotli

Source font (SIL OFL 1.1), from the official Google Fonts repository. It is
downloaded by tools/fetch-deps.py to tools/.cache/NotoSerifSC-VF.ttf (the
default --source); the variable font is about 25 MB, the subset is usually
50 to 150 KB.
"""

import argparse
import pathlib
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT / "tools" / ".cache" / "NotoSerifSC-VF.ttf"
OUT = ROOT / "assets" / "fonts" / "NotoSerifSC-500-subset.woff2"

# Files whose Chinese characters must be covered
SOURCES = [ROOT / "js" / "strings" / "zh.js", ROOT / "index.html", ROOT / "404.html",
           *sorted((ROOT / "js" / "viz").glob("*.js"))]

# General punctuation, CJK symbols and punctuation, CJK extension A,
# CJK unified ideographs, half and full width forms
WANTED = re.compile("[ -⁯　-〿㐀-䶿一-鿿＀-￯]")
# Always include common full width punctuation even if not used yet
EXTRA = "，。、；：？！“”‘’（）《》〈〉【】·…—　｜"


def collect_text():
    chars = set(EXTRA)
    for path in SOURCES:
        if path.exists():
            chars.update(WANTED.findall(path.read_text(encoding="utf-8")))
    return "".join(sorted(chars))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", type=pathlib.Path, default=DEFAULT_SOURCE)
    ap.add_argument("--weight", type=float, default=500)
    args = ap.parse_args()
    if not args.source.exists():
        sys.exit(f"Source font not found: {args.source}\nRun python tools/fetch-deps.py first.")

    text = collect_text()
    font = TTFont(args.source)
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": args.weight}, inplace=False)

    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.name_legacy = True
    opts.name_languages = ["*"]
    opts.notdef_outline = True
    opts.hinting = False
    sub = subset.Subsetter(options=opts)
    sub.populate(text=text)
    sub.subset(font)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{len(text)} characters -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
