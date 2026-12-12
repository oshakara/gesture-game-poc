# あそびカード

ブラウザでひらくだけで あそべる、4つの カードゲームです。
インストールも とうろくも いりません。さいしょの 画面で、えの ついた タイルから ゲームを えらびます。「ゲームをえらぶ」で もどれます。
スマートフォンに あわせて つくって あり、タブレットや パソコンでも あそべます。

かんじには ふりがなが ついていて、カードには えいごも のっています。

## ゲーム

### 🎭 ジェスチャーゲーム
カードを ひいて、かかれている ものを ジェスチャーで あらわそう。
まわりの ひとが、なにを しているのか あてます。
200まいの カードが 5つの テーマに わかれていて、こまったときは ヒントも 見られます。

### 📖 おはなしづくり
3まい・4まい・5まいから えらんで カードを ひき、でてきた えを ぜんぶ つかって
おはなしを つくります。しんぱんは きいている みんなです。
5さいの 子が しっている ことば 200こが 7つの テーマに わかれています。

### 🚩 みぎ？ ひだり？
はたを あげている 人を 見て、右手か 左手かを こたえます。
人は まえむきの ときと、うしろむきの ときが あります。
こども・おとな・おとしより、男女、4つの ルーツの 24人が でてきます。

### 🪞 かがみゲーム
かがみの まえに 立っている 人の うしろすがたを 見て、
かがみに どう うつるかを 3つの中から えらびます。
かた手、りょう手、かた足、手と足など 11の ポーズが あります。

みぎ？ ひだり？ と かがみゲームは 10もんで けっかが でます。「もういちど」で、また 10もん あそべます。

## あそびかた

てもとで うごかす ばあいは、この フォルダを ひらいて `index.html` を
ダブルクリックしてください。

### ホーム画面に 追加する（おこのみで）

公開ページ（HTTPS）を スマートフォンの ブラウザで ひらきます。

- iPhone / iPad：Safari の 共有メニュー →「ホーム画面に追加」。表示されたら「Webアプリとして開く」をオンにします。
- Android：Chrome の メニュー →「ホーム画面に追加」→「インストール」（表示は バージョンによって 異なります）。

ホーム画面の ハムスターの アイコンから ひらけます。あそぶには インターネット接続が 必要です。

## Images

The source and loading rules for each game are listed below.

| Game | Path | Count | Source of ids |
| --- | --- | --- | --- |
| Story | `images/story/<id>.png` or the gesture PNG specified in `art` | 159 dedicated + 41 reused | `js/story-cards.js` |
| Left/right, mirror | `images/people/full/<id>_<pose>.png` (front), `<id>_<pose>_back.png` (back) | 12 illustrations per character | `js/people.js` |

To add a dedicated illustration for a story card that reuses gesture art,
remove its `art` entry from `js/story-cards.js` when you add the PNG.

The quiz games use full-body illustrations for six canonical poses from the
front and from behind. The pictured right hand is on the viewer’s left in
front and on the viewer’s right in back. The browser mirrors the same PNG
for the opposite-side pose. The roster lists only complete sets. If an
image fails to load, the accessible pose description remains available.

## Tests

The tests drive the page in Chromium and are only needed for development. They
need Python and a Japanese font.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/test_games.py -v
```


### UI references

- [すくすくプラス](https://www.piyolog.com/sukusuku_plus/): short kana labels and one visible task at a time.
- [ScratchJr Interface Guide](https://www.scratchjr.org/learn/interface): solid color groups and recognizable controls with separate roles.
- [PBS KIDS Games](https://pbskids.org/games): let illustrations lead rather than adding decoration to the controls.
- [デジタル庁デザインシステム：ボタン](https://design.digital.go.jp/dads/components/button/accessibility/): at least 44 CSS px for touch targets and visibly distinct primary and secondary buttons.

The four games use coral, yellow, teal, and purple accents on warm card surfaces. Scoring, the round length, image assets, and game interactions are unchanged by the styling. All Japanese text, including controls and furigana, uses BIZ UDPGothic. A small hand-drawn SVG is used for the mirror glass in both states. See [the self-hosted font notes](fonts/README.md) for licenses and regeneration.


### Before play and role-based colors

All games wait for `はじめる`. Gesture uses a static jump example and story shows fixed examples (tiger, apple, rocket, ice cream, pencil; the first 3–5 according to the selected count). Not one of the examples is consumed from the decks. Left/right and mirror have a static explanation; no question, answer targets or score appears until Start. The game first uses randomness at the first action.

Normal screens use three color roles, not a fixed count of hexadecimal swatches: a warm/neutral card surface, the current game's identity color, and a shared deep-blue primary action. Secondary buttons are outlined, and equal quiz answer choices all have the same outline before a choice. Red/green appear only as feedback and are paired with text. [Material 3 color roles](https://m3.material.io/styles/color/the-color-system/) describes surface vs. emphasis, and [WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) sets contrast criteria rather than a number of colors. The start action uses white text on `#234b9b`. The browser suite measures it against the text and each mode's background.


Mirror sprites retain their original drawings. For the main glass/figure (not the answer tiles), `js/mirror-anchors.js` records the torso x-axis and opaque y extents of each authored view. The question character's feet are visually on the floor in front of the glass; the answer uses one ink height and ground baseline for both views, constrained by the card width. Left/right feedback reserves a gap beneath the drawing at all times.
