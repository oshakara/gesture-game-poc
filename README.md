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
こども・おとな・おとしより、男女、4つの ルーツの 24人が でてきます。

### 🪞 かがみゲーム
ポーズを とっている 人が、かがみに どう うつるかを 3つの中から えらびます。
かた手、りょう手、かた足、手と足など 11の ポーズが あります。

## あそびかた

てもとで うごかす ばあいは、この フォルダを ひらいて `index.html` を
ダブルクリックしてください。

## Images

The gesture cards have art. The three new games run on placeholders until art is
added: an emoji for each story word, and a simple drawn figure for each person.
Drop a PNG at the path below and it replaces the placeholder automatically, with
no code change.

| Game | Path | Count | Source of ids |
| --- | --- | --- | --- |
| Story | `images/story/<id>.png` | 200 | `js/story-cards.js` |
| Left/right, mirror | `images/people/<character>_<base>.png` | 24 × 6 = 144 | `js/people.js` |

People pictures, e.g. `images/people/kid_f_ea_flag.png`:

- `<character>` is `<age>_<gender>_<group>`: age `kid` / `adult` / `elder`,
  gender `m` / `f`, group `ea` / `sa` / `af` / `eu`.
- `<base>` is one of `flag`, `hand`, `hands`, `leg`, `same`, `cross`.
- Draw the whole body from the front, on a transparent or white background,
  portrait (about 10:13), always raising the character's **own right** side,
  which is on the **viewer's left**:

| Base | Pose to draw |
| --- | --- |
| `flag` | Right hand up, holding a flag |
| `hand` | Right hand up |
| `hands` | Both hands up |
| `leg` | Right leg up |
| `same` | Right hand and right leg up |
| `cross` | Right hand and left leg up |

The left-side poses and the mirror reflections are the same picture flipped in
the browser, so do not draw them. For the same reason, avoid text or anything
else that reads wrongly when flipped.
