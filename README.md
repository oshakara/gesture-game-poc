# あそびカード

ブラウザでひらくだけで あそべる、8つの ゲームです。
インストールも とうろくも いりません。さいしょの 画面で、えの ついた タイルから ゲームを えらびます。「ゲームをえらぶ」で もどれます。
ゲームを えらびなおしても ブラウザの りれきは ふえません。ゲームに よっては、つづきから あそべます。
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
こども・おとな・おとしよりの 6人が でてきます。

### 🪞 かがみゲーム
かがみの まえに 立っている 人は、まえむきの ときと うしろむきの ときが あります。
その 人が かがみに どう うつるかを、4つの 中から えらびます。
かた手、りょう手、かた足、手と足など 11の ポーズが あります。

あそんでいる ときに「リセット」を おすと、「はじめる」の 画面に もどります。
みぎ？ ひだり？ と かがみゲームは 10もんで けっかが でます。
けっかの 画面で「もういちど」を おすと、すぐに つぎの 10もんが はじまります。

### きせつカード
イベント、はな・くさき、くらし、やさい、くだものの カードで、はる・なつ・あき・ふゆを あてます。
「ぜんぶ」は10問、カテゴリを選ぶと最大8問。同じカードは1回に2度出ず、季節とカテゴリは可能な範囲で分散します。
回答後は短い説明を表示し、次の問題へ進みます。

[カードの出典と編集基準](docs/season-card-sources.md) ・ [検証方法](docs/season-cards.md)

### はっぴょうゲーム
カテゴリーを えらぶと、はなす おだいが 出ます。もっと はなしたい ときは、
おだいに あった しつもんを 見られます。ろくおんや さいてんは しません。
同じ タブでは、ひとまわりの あいだ、一度 見た おだいは もどったり ページを よみなおしたり しても 出ません。おだいが おわったら、「もういちど はじめる」で えらんだ しゅるいだけを さいしょから あそべます。「ぜんぶ」なら すべての しゅるいを やりなおせます。

### おはなしならべ
にほんと せかいの むかしばなしから えらび、えを おはなしの
じゅんばんに ならべます。はじめは「4まい」が えらばれます。
「おうちの ひとの せってい」で えの まいすうや おはなしの なまえを えらべます。
なまえを えらばないと、「はじめる」を おした ときに おまかせで きまります。
ならべて あそべる おはなしは 45わ あります。どの おはなしも「3まい」「4まい」「5まい」から えらべます。「ぜんぶ」でも えらんだ まいすうだけで あそびます。
おすと おいた えを もどせます。せいかいの あとは、おはなしの なまえと
えに そった おはなしを よめます。
おまかせでは、この タブで みた おはなしは、しゅるいや えの まいすうを かえても くりかえしません。
すべて みたら おしまいです。「もういちど さいしょから」を おすと、いまの しゅるいだけ はじめから あそべます。なまえを えらんで ひとつの おはなしを もういちど あそぶことも できます。
おはなしならべは、はじめる まえの せっていで「日本語」「English」を えらべます。

### おはなしを よむ
えの ついた いちらんから、おはなしを えらびます。おうちの ひとに よんでもらいながら、じぶんで ページを めくれます。
ぜんぶで 64わ、「にほんご」と「English」で よめます。「おはなしならべ」には でない おはなしも あります。おとや よみあげは ありません。

## あそびかた

てもとで うごかす ばあいは、この フォルダを ひらいて `index.html` を
ダブルクリックしてください。

「はじめる」のあるゲームは、ボタンを押すまで出題・抽選・採点をしません。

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
| Seasonal quiz | `images/season/<id>.png` or a shared story illustration | 165 cards plus cover | `js/season-cards.js` |
| Story ordering and reading | `images/story-order/<story>-<scene>.webp` | 320 scenes across 64 reading stories, of which 45 are available for ordering | `js/story-order-data.js` (Japanese and scene IDs), `js/story-order-en.js` (English) |

The reader defaults to each story's five-card sequence and its captions.
To expand a story, add canonical scene IDs and localized text to the shared data, and reference the new sequence in the story's optional `reading` list. Do not change the ordering game's `cuts` simply to add a reading page.

To add a dedicated illustration for a story card that reuses gesture art,
remove its `art` entry from `js/story-cards.js` when you add the PNG.

The quiz games use full-body illustrations for six canonical poses from the
front and from behind. The pictured right hand is on the viewer’s left in
front and on the viewer’s right in back. The browser mirrors the same PNG
for the opposite-side pose. The roster lists only complete sets. If an
image fails to load, the accessible pose description remains available.

Both quiz games share torso and foot measurements in `js/figure-anchors.js`.
Drawings are aligned by torso and feet, not by the outer edge of a prop or limb.
Each type of card fits the largest pose at a shared scale, while children stay
shorter than adults. Mirror options group similar stances, with small face-size
corrections for a few source drawings. Update the measurements and rerun the
fit tests when art changes.

Mirror choices always include two views of the same two screen-side gestures.
A correct reflection faces the other way but keeps the raised hand or foot
on the same side of the screen. The round presents five prompts in each
facing and balances the four answer positions over ten questions.

Cards use a neutral surface, a color for each game, and a shared blue primary
button. Red and green are reserved for answer feedback, with matching text.
See [the self-hosted font notes](fonts/README.md) to check glyph coverage.

### Updating an existing illustration

Keep one stable filename for each illustration's role. For a correction to the
same scene or cover, edit the current file in place; do not add `-v2`, `-v3`
or other revision suffixes. Git records the older bytes. Use a separate
semantic name or folder only for artwork that is intentionally different
(e.g. a title cover or a reading-only scene). Never overwrite art belonging
to a different role.

For shared scenes the stable default is `images/story-order/<story>-<scene>.webp`.
Some legacy scenes still use a shared override or `story.art` alias; migrate
these one scene at a time and remove redundant mappings when the default
is sufficient. Reader-only art has its own override and separate cover
lookup: verify both Japanese and English, both game modes where the story
is playable, and the shelf/cover fallback before changing a reference.

When migrating a published path, leave compatibility assets for the older
open tabs in the migration PR. Audit open branches and runtime references
before cleaning unused paths in a separate PR. Check the newly deployed image
after reload/revalidation; ordinary HTTP cache expiry does not require a
permanent new filename.

## Tests

The tests drive the page in Chromium and are only needed for development. They
need Python and a Japanese font.

```sh
python -m pip install playwright
python -m playwright install chromium
python -m unittest discover -s tests -v
```
