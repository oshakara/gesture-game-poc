# きせつカード
四択は「ぜんぶ」10問、カテゴリ別は最大8問。長く使うと同じカテゴリの出題対象をひと通り見られる。「ぜんぶ」は季節・カテゴリを均等に近づける。カテゴリ別は季節の広がりを保ちつつ、前の回と同じカードが続かないようにする。月の重複は同程度の候補から選ぶときだけ避ける。数を揃えるために題材を追加しない。よく知られた季節の例は、最近の出題状況が同程度の場合に少し出やすくする。題材の追加・除外や別モードには使わない。回答の説明を短く表示して次の問題に進み、連打で加点されない。

## 検証
Node.js 20以上、Python、PlaywrightのChromiumが必要。リポジトリのルートから以下を実行:
- `python -m unittest discover -s tests -v`（季節のPythonテストが下記Nodeテストも呼ぶ）
- `node --test tests/test_season_scheduler.cjs`（出題の偏り、行き詰まりやすい配分、空・少数・重複のデータを単独で検証）
- `python tools/subset_fonts.py --check`（日本語フォントの収録文字）

`tests/season-answer-key.json` は確認済みの四択用正解。題材や正解を変更するときは出典と実際の画像を確認する。新しい画像は透過素材の中心を測り、Pillowが入った環境で `python tools/season_art_layout.py` を実行する。
