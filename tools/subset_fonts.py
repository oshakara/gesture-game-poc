"""Make small self-hosted Japanese WOFF2 files from the upstream OFL fonts.

Usage: python tools/subset_fonts.py /path/to/downloaded-upstream-fonts
Requires fonttools and brotli. See fonts/README.md for upstream links/files.
"""
from pathlib import Path
import re
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
text = ''.join(p.read_text() for p in [root/'index.html', *sorted((root/'js').glob('*.js'))])
# The deck contains deliberate JS escape sequences, e.g. line-break hints.
text = re.sub(r"\\u([0-9a-fA-F]{4})", lambda m: chr(int(m[1], 16)), text)
characters = {ord(c) for c in text if 0x20 <= ord(c) <= 0xFFEF}
# Keep the full kana blocks for future hiragana/katakana labels and prompts.
characters.update(range(0x3000, 0x3100))
unicode_list = ','.join(f'U+{code:04X}' for code in sorted(characters))
fonts = root/'fonts'
fonts.mkdir(exist_ok=True)
for upstream, target in [
    ('bizudpgothic-BIZUDPGothic-Regular.ttf', 'biz-udp-400.woff2'),
    ('bizudpgothic-BIZUDPGothic-Bold.ttf', 'biz-udp-700.woff2'),
]:
    subprocess.run([sys.executable, '-m', 'fontTools.subset', str(source/upstream),
                    '--flavor=woff2', f'--unicodes={unicode_list}', f'--output-file={fonts/target}'],
                   check=True)
for upstream in ('bizudpgothic',):
    shutil.copyfile(source/f'{upstream}-OFL.txt', fonts/f'{upstream}-OFL.txt')
