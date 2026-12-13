# Self-hosted Japanese fonts

- BIZ UDPGothic, Morisawa / BIZ UDGothic Project Authors. [Design](https://fonts.googleblog.com/2022/04/morisawa-biz-universal-design-ud.html); [files](https://github.com/google/fonts/tree/main/ofl/bizudpgothic).

The accompanying Open Font License files apply. WOFF2 files keep ASCII, kana and the glyphs used across this app. All load on the same origin without a third-party request. There is a Japanese system-font fallback.

The browser tests fail when the app uses a character that either weight lacks.
To list the missing characters from the repository root (requires `fonttools`
and `brotli`):

```sh
python -m pip install fonttools brotli
python tools/subset_fonts.py --check
```

If a glyph is missing, download the upstream files into a folder using these names:

| Upstream file | Name in the download folder |
| --- | --- |
| `BIZUDPGothic-Regular.ttf` | `bizudpgothic-BIZUDPGothic-Regular.ttf` |
| `BIZUDPGothic-Bold.ttf` | `bizudpgothic-BIZUDPGothic-Bold.ttf` |
| `OFL.txt` | `bizudpgothic-OFL.txt` |

Run `python tools/subset_fonts.py /path/to/download-folder` to regenerate and verify both subsets.
