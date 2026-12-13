# きせつカード

イベント・はな・ことば、または「ぜんぶ」を選んで「はじめる」。1枚ずつ、よく見かける季節を春・夏・秋・冬の大きめのボタンから選ぶ。回答は2列×2段。選ぶまでは正解や説明を出さない。正解かどうかを文字でも伝え、短い説明を表示する。「ぜんぶ」は季節が偏らない10問、個別カテゴリは全8問（各季節2問ずつ）。同じ回にカードは重複しない。途中のリセットはイントロに戻る。「もういちど」は同じカテゴリですぐ次の回を始める。

## 出題の考え方

日本で一般的な季節の目安。植物の品種・地域・栽培環境によって見頃が違うため、これらの季節以外に絶対に見られないとは扱わない。たなばたは7月、地域によっては8月の行事としてどちらも夏。ポインセチアは開花予測ではなく、クリスマスに飾る花の例。「ゆきの なかの つばき」は絵の場面が冬であることが手掛かりで、ツバキの開花を冬に限定しない。「おぼんの ぼんおどり」は各地の盆踊り一般ではなく、7月や8月のお盆に行うものを扱う。

- [政府広報：正月のしつらい、雛祭りと端午の節句](https://www.gov-online.go.jp/hlj/ja/january_2025/january_2025-04.html)
- [政府広報：七夕（七月七日）](https://www.gov-online.go.jp/hlj/ja/april_2025/april_2025-01.html)
- [政府広報：秋の十五夜](https://www.gov-online.go.jp/eng/publicity/book/hlj/html/202209/202209_01_jp.html)
- [日本政府観光局：季節の花](https://www.japan.travel/en/see-and-do/flowers/)
- [日本政府観光局：お盆の盆踊り](https://www.japan.travel/en/sg/story/japanfestival-guidebook/)
- [日本政府観光局：秋の花（コスモス・ヒガンバナ）](https://www.japan.travel/en/guide/autumn-guide/)
- [農林水産省：春の山菜（つくし・たけのこ）](https://www.maff.go.jp/j/shokusan/gaisyoku/pamphlet/pdf/8-13_japanese.pdf#page=2)
- [国立公園：日本の季節と気候（地域差）](https://www.japan.travel/national-parks/plan-your-visit/seasons-and-climate/)

既存のさくら・ひまわり・季節の自然物の絵を使用し、新規の18画像（カード17枚、タイル兼表紙1枚）は同じ線と色の新作。透過RGBAで四隅は透明。

## 検証

従来ゲームとは独立したテスト: `python tests/test_season.py -v`。混合・各カテゴリ、重複なし、正誤・多重タップ・採点・途中リセット・次の回、画像404、320×568と390×844、タイルと直接リンクを検証。


絵の透明な余白ではなく、描かれている部分の中心を共通の表示枠に合わせる。
絵を差し替えたら Pillow を入れて `python tools/season_art_layout.py` で位置情報を再生成し、
スマホサイズで題材ごとの余白・回答前後の位置を並べて確認する。
