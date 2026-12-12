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

## Images

The gesture cards have art. The story game shows dedicated story art first, then
reuses the existing gesture PNG for a small set of visually reviewed cards, and
otherwise keeps the emoji. The two quiz games use drawn figures until their art
is added. Included front and back portraits use a shared pose rig for consistent
left and right. Each round ends after 10 answers; select もういちど to play again.

| Game | Path | Count | Source of ids |
| --- | --- | --- | --- |
| Story | `images/story/<id>.png` | 200 | `js/story-cards.js` |
| Left/right, mirror | `images/people/portraits/<character>.webp` (front), `<character>_back.webp` (back) | 24 × 2 = 48 | `js/people.js` |

Optional whole-pose PNGs at `images/people/<character>_<base>.png` (front) and
`images/people/<character>_<base>_back.png` (back) override the portrait rig.
A simple drawn figure is used if no art loads.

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
