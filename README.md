# あそびカード

ブラウザでひらくだけで あそべる、4つの カードゲームです。
インストールも とうろくも いりません。うえの メニューで ゲームを きりかえます。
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
| Story | `images/story/<id>.png` or the gesture PNG specified in `art` | 144 dedicated + 56 reused | `js/story-cards.js` |
| Left/right, mirror | `images/people/portraits/<id>.webp` (front), `<id>_back.webp` (back) | 24 × 2 = 48 | `js/people.js` |

To add a dedicated illustration for a story card that reuses gesture art,
remove its `art` entry from `js/story-cards.js` when you add the PNG.

The quiz games place paired front/back portraits on a shared pose rig.
`js/people.js` defines the characters and keeps the raised side consistent
between the two views. It flips the same drawing for the opposite-side pose.
A simple drawn figure is shown if a portrait cannot be loaded.

## Tests

The tests drive the page in Chromium and are only needed for development. They
need Python and a Japanese font.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/test_games.py -v
```
