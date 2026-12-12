# Self-hosted Japanese fonts

- BIZ UDPGothic, Morisawa / BIZ UDGothic Project Authors. [Design](https://fonts.googleblog.com/2022/04/morisawa-biz-universal-design-ud.html); [files](https://github.com/google/fonts/tree/main/ofl/bizudpgothic).

The accompanying Open Font License files apply. WOFF2 files keep ASCII, kana and the glyphs used across this app. All load on the same origin without a third-party request. There is a Japanese system-font fallback. To regenerate after adding new kanji, download the upstream TTF and OFL files to a folder, prepend their upstream directory names as the names in `tools/subset_fonts.py`, and run that script with the folder path (Python fonttools + brotli).
