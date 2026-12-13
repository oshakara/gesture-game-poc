"""Build or check the app's self-hosted Japanese WOFF2 fonts."""
import argparse
from pathlib import Path
import re
import shutil
import subprocess
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
FONTS = ROOT / "fonts"
FILES = (
    ("bizudpgothic-BIZUDPGothic-Regular.ttf", "biz-udp-400.woff2"),
    ("bizudpgothic-BIZUDPGothic-Bold.ttf", "biz-udp-700.woff2"),
)


def app_characters():
    sources = [ROOT / "index.html", *sorted((ROOT / "js").glob("*.js"))]
    text = "\n".join(p.read_text(encoding="utf-8") for p in sources)
    text = re.sub(r"(?m)^\s*//[^\n]*", "", text)
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    # The deck contains deliberate JS escape sequences, e.g. line-break hints.
    text = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m[1], 16)), text)
    # Formatting controls such as the zero-width wrap hint need no glyph.
    return {ord(c) for c in text
            if 0x20 <= ord(c) <= 0xFFEF and unicodedata.category(c) != "Cf"}


def check(characters):
    from fontTools.ttLib import TTFont

    success = True
    for _, target in FILES:
        with TTFont(FONTS / target) as font:
            missing = sorted(characters - set(font.getBestCmap()))
        if missing:
            success = False
            glyphs = ", ".join(f"U+{code:04X} ({chr(code)})" for code in missing)
            print(f"{target}: missing {glyphs}", file=sys.stderr)
        else:
            print(f"{target}: all {len(characters)} app characters are covered")
    return 0 if success else 1


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, help="directory of upstream font files")
    parser.add_argument("--check", action="store_true", help="verify app glyph coverage without modifying fonts")
    args = parser.parse_args()
    characters = app_characters()
    if args.check:
        if args.source is not None:
            parser.error("--check doesn't take an upstream source directory")
        return check(characters)
    if args.source is None:
        parser.error("provide the upstream source directory or --check")
    # Retain kana for future labels in addition to characters found in the app.
    characters.update(range(0x3000, 0x3100))
    unicode_list = ",".join(f"U+{code:04X}" for code in sorted(characters))
    FONTS.mkdir(exist_ok=True)
    for upstream, target in FILES:
        subprocess.run([
            sys.executable, "-m", "fontTools.subset", str(args.source / upstream),
            "--flavor=woff2", f"--unicodes={unicode_list}", f"--output-file={FONTS / target}",
        ], check=True)
    license_name = "bizudpgothic-OFL.txt"
    shutil.copyfile(args.source / license_name, FONTS / license_name)
    return check(app_characters())


if __name__ == "__main__":
    sys.exit(main())
