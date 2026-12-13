# きせつカード
四択は「ぜんぶ」10問、カテゴリ別は最大8問。長く使うと同じカテゴリの出題対象をひと通り見られる。「ぜんぶ」は季節・カテゴリを均等に近づける。カテゴリ別は季節の広がりを保ちつつ、前の回と同じカードが続かないようにする。月の重複は同程度の候補から選ぶときだけ避ける。最後まで同程度なら、シャッフルした順で決める。数を揃えるために題材を追加しない。正解でも誤答でも、大きな文字で答えと説明を5秒表示してから次の問題に進む。「つぎへ」を押すとすぐに進め、連打で加点されない。

英語の補助名は `js/season-english.js` にカードIDで対応づける。お題・選択肢・正誤表示では日本語を先に置き、説明文は日本語のままにする。カードを追加するときは対応する英語名も追加する。

## 検証
Node.js 20以上、Python、PlaywrightのChromiumが必要。リポジトリのルートから以下を実行:
- `python -m unittest discover -s tests -v`（季節のPythonテストが下記Nodeテストも呼ぶ）
- `node --test tests/test_season_scheduler.cjs`（出題の偏り、行き詰まりやすい配分、空・少数・重複のデータを単独で検証）
- `python tools/subset_fonts.py --check`（日本語フォントの収録文字）

`tests/season-answer-key.json` は確認済みの四択用正解。題材や正解を変更するときは出典と実際の画像を確認する。新しい画像は透過素材の中心を測り、Pillowが入った環境で `python tools/season_art_layout.py` を実行する。

## 花・草木の追加題材

受験教材で取り上げられる題材を選ぶ際は、[小学校受験協会の月ごとの四季分類](https://oyako.co.jp/shogakko-juken-kisetsu-tsuki/)を参照した。花期は地域・品種・育て方で異なるため、カードは特定の場面を表す。

| 題材 | 四択の正解 | 絵と説明の範囲 |
| --- | --- | --- |
| さざんか | 冬（12月） | 冬に咲く花を描く。開花は秋から冬にまたがる。[海の中道海浜公園の花期](https://uminaka-park.jp/enjoy_flower/four-seasons/post_12.html)、[横浜市のツバキとの見分け方](https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/nochi/center/migoro/shokai/sazanka.html)。 |
| ははの ひの カーネーション | 春（5月） | [農林水産省の母の日と花の解説](https://www.maff.go.jp/j/pr/aff/1702/spe1_02.html)に基づく贈り物の場面。花の姿を見分ける題材で、既存の行事カードとは別の絵にする。花が春にしか咲かないという意味ではない。 |
| ヒヤシンス | 春（4月） | 屋外の花壇で咲く例。[深谷市の花壇の見頃](https://www.city.fukaya.saitama.jp/greenkingdom/okokunoshizen/okokushokubutsudayori/1392170612468.html)は3月中旬から4月。室内での栽培時期には当てはめない。 |
| スイレン | 夏（6月） | 池の水面に白い花と切れ込みのある平らな葉を描く。水面より高く立ち上がるハスとは別。6月は代表例で開花は1か月に限らない。[松戸市の6〜7月の見頃と葉の違い](https://www.city.matsudo.chiba.jp/shisetsu-guide/kouen_ryokuka/top/parkcenter/dayori2023/456/1961.html)。 |
| クチナシ | 夏（6月） | 梅雨ごろに咲く香りのよい白い花。[大阪市立長居植物園の6〜7月の花期](https://zukan.nagai-park.jp/official/20230119162900/)。花の香りを説明に添え、花期は6月だけに限らない。 |
| ロウバイ | 冬（1月） | 冬の葉のない枝につく黄色い花を描く。白や桃色のウメとは別。[ふなばしアンデルセン公園の1〜2月の花期](https://www.park-funabashi.or.jp/and/tree/T-179.html)、[東京都建設局の葉が出る前に咲く例](https://www.kensetsu.metro.tokyo.lg.jp/park/hanamigoro/12roubai)。 |
| ハナミズキ | 春（4月） | 白い総苞片4枚が中央の小花を囲む姿を描く。サクラとは形・葉を描き分ける。[環境省・皇居外苑の4〜5月の花期](https://www.env.go.jp/garden/kokyogaien/news/2021/04/post_421.html)、[白い部分と中央の小花の説明](https://www.env.go.jp/garden/kokyogaien/news/2022/06/post_486_00201.html)。 |

梅の花は[小学校受験協会](https://oyako.co.jp/shogakko-juken-kisetsu-tsuki/)と[アトリエべる](https://www.atelierbeurre.net/curriculum/examination_for_elementary_school/painting30-2024/)の冬の題材として出題する。早咲きのウメが2月ごろに咲く例は[宮内庁](https://www.kunaicho.go.jp/visit/higashigyoen/list-plants/ume-yaeyabai.html)も紹介している。カードは雪や季節を示す記号のない梅の花の絵にする。別の受験教材では[春に分類](https://jukenz.com/ume-8480)されることもあり、すべてのウメが冬に咲くわけではない。梅の実とは別の題材。アヤメやバラは、種や場面を特定できるかを別途確認する。

ヒヤシンスとハナミズキは上記の小学校受験協会の一覧にも掲載。スイレン・クチナシ・ロウバイは同一覧にはなく、この欄で示した公園・植物園の資料で花期を確認した補足題材。受験の頻出題材とはみなさない。スイレンとハスはともに夏で、四択では両者の名前を選び分けることは求めない。区別がつきにくいという5歳児向けレビューの指摘は残るため、新しい補足題材の追加根拠とはしない。

## 野菜・くだものの追加題材

[小学校受験協会の頻出一覧](https://oyako.co.jp/shogakko-juken-kisetsu-tsuki/)・[アトリエべるの受験カリキュラム](https://www.atelierbeurre.net/curriculum/examination_for_elementary_school/painting30-2024/)・[受験教室が解説する分類の例](https://shogakko-juken.jp/yasai-kudamono/)を、[農林水産省の食育資料](https://www.maff.go.jp/j/syokuiku/pdf/12t-m10.pdf)・個別の産地資料と照らし合わせた。流通時期・一般的な収穫時期・行事での食べ方は同じではない。四択では描いた場面を問う。

| 題材 | 正解の根拠・範囲 |
| --- | --- |
| はたけの なす | 夏。露地栽培の実が採れ始める時期の例。秋にも収穫でき、ハウス栽培では通年。[農林水産省](https://www.maff.go.jp/chushi/kids/nounosugata/nasu.html) |
| はたけの かぼちゃ | 夏。つるに実がついた収穫期の例。秋に収穫される産地もあり、冬至に食べるのは貯蔵できるため。ハロウィンかぼちゃや冬至の料理を描かない。[農林水産省の食育教材](https://www.maff.go.jp/j/kids/kodomo_kasumi/2026/juku/content/toukei.html) |
| おきなわの マンゴー | 夏。沖縄で夏に収穫する例。国産でも産地や栽培方法で流通時期が違う。[JAおきなわ](https://www.ja-okinawa.or.jp/agriculture/detail.php?id=21)・[農林水産省](https://www.maff.go.jp/j/pr/aff/2007/spe1_03.html) |
| もりの きのこ | 秋。林で秋によく見つかる例。年中出荷される栽培きのことは区別し、採取して食べるよう勧めない。既存の野菜フィルターは料理上の分類として使う。[林野庁](https://www.rinya.maff.go.jp/j/tokuyou/kinoko/) |
| なべに いれる ながねぎ | 冬。長い白ねぎ自体は年中流通するため、冬の鍋に使う例に限定。[東京都中央卸売市場](https://www.shijou.metro.tokyo.lg.jp/about/shoku/seika/negi) |
| ななくさがゆの かぶ | 冬、1月。春・秋にも採れるかぶ全般ではなく、正月の七草がゆの「すずな」として出題する。[農畜産業振興機構](https://alic.go.jp/koho/kikaku03_001603.html) |
| おせちの れんこん | 冬。秋から出荷されるれんこんのうち、年末に用意するおせちの食材として扱う。[農畜産業振興機構](https://alic.go.jp/koho/kikaku03_001703.html) |
| きいろい ゆず | 冬の熟した黄色い実の例。秋から色づき始め、青い実とは採る時期が異なる。ゆず湯（行事）と絵を分け、ゴツゴツした黄色い皮と切り口でみかんと見分ける。[農林水産省](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/41_28_okayama.html) |

今回は春キャベツ（絵だけでは区別しにくく、名前に季節が入る）、じゃがいも・にんじん（代表的な収穫期が複数ある）、キウイ・梅の実・ブルーベリー（収穫・流通または教材間の季節にずれがある）は追加しない。西洋なしは秋から冬にまたがり、既存のなしと分けるために品種指定を求める問題にはしない。既存のカードで扱ういちご・みかんはそのまま残し、春・冬の数合わせのために柑橘のよく似た品種を追加しない。

## 行事・くらしの追加題材

行事と暮らしでは、季節の風習や、その時期が伝わる場面を選んだ。活動や生き物が一年のうち一度しか見られないという意味ではない。受験教材と一次資料の照合、似た題材や保留理由は[ぎょうじ・くらしの題材監査](season-event-life-audit.md)に記載。既存の七五三では、答えの後の短い説明に「ちとせあめ」を足している。

1回に出る問題数・四択・カテゴリ構成は変えていない。追加題材の説明は短くし、スマートフォン画面で問題文と説明が途中で切れないことを確認する。

## 今回の出題範囲

| カテゴリ | 春 | 夏 | 秋 | 冬 | 計 |
| --- | ---: | ---: | ---: | ---: | ---: |
| ぎょうじ | 10 | 7 | 5 | 11 | 33 |
| 花・草木 | 17 | 11 | 8 | 9 | 45 |
| くらし | 7 | 11 | 7 | 11 | 36 |
| 野菜 | 6 | 8 | 4 | 6 | 24 |
| くだもの | 1 | 7 | 7 | 2 | 17 |
| 計 | 41 | 44 | 31 | 39 | 155 |

くだものは春・冬を数合わせで増やさず、17題とした。[小学校受験協会の分類例](https://oyako.co.jp/shogakko-juken-kisetsu-tsuki/)と[アトリエべるの受験カリキュラム](https://www.atelierbeurre.net/curriculum/examination_for_elementary_school/painting30-2024/)では、さくらんぼ・びわ・りんごの扱いも異なる。[藤田塾の教材見本](https://oyako.co.jp/adm/wp-content/uploads/2024/06/mlessone05.pdf)でも、いちご・みかんのような身近な代表例が使われている。品種や流通だけで答えが変わる題材は増やさず、絵とお題で季節の場面を示せるものを採用した。
