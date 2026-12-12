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
| Left/right, mirror | `images/people/<character>_<base>.png` (front), `..._<base>_back.png` (back) | 24 × 6 × 2 = 288 | `js/people.js` |

To add a dedicated illustration for a story card that reuses gesture art,
remove its `art` entry from `js/story-cards.js` when you add the PNG.

People pictures, e.g. `images/people/kid_f_ea_flag.png` and `kid_f_ea_flag_back.png`:

- `<character>` is `<age>_<gender>_<group>`: age `kid` / `adult` / `elder`,
  gender `m` / `f`, group `ea` / `sa` / `af` / `eu`.
- `<base>` is one of `flag`, `hand`, `hands`, `leg`, `same`, `cross`.
- Draw the whole body on a transparent or white background, portrait (about
  10:13), once from the front and once from behind, always raising the
  character's **own right** side. That is on the **viewer's left** in the front
  view and on the **viewer's right** in the back view:

| Base | Pose to draw |
| --- | --- |
| `flag` | Right hand up, holding a flag |
| `hand` | Right hand up |
| `hands` | Both hands up |
| `leg` | Right leg up |
| `same` | Right hand and right leg up |
| `cross` | Right hand and left leg up |

The left-side poses are the same pictures flipped in the browser, so do not draw
them. The mirror game shows the back view in front of the mirror and the front
view as the reflection. For the same reason, avoid text or anything
else that reads wrongly when flipped.

## Tests

The tests drive the page in Chromium and are only needed for development. They
need Python and a Japanese font.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/test_games.py -v
```
