# 情報源と利用条件のメモ

「確認状況」が **未確認** のものは、公開前または有効化前に運用者が一次情報で確認すること。

| 情報源 | 使い方 | 掲載するもの | 利用条件 | 確認状況 |
|--------|--------|-------------|---------|---------|
| WHO Disease Outbreak News API（`www.who.int/api/news/diseaseoutbreaknews`） | 自動取得（6時間ごと） | 見出し・公表日・原典リンクのみ（本文は転載しない） | WHO の出版物は CC BY-NC-SA 3.0 IGO（非営利・出典表示）。WHO ロゴは使用不可。WHO が本サイトを承認しているかのような表現は不可 | 方針は WHO 著作権ページで確認済み（2026-10）。API の実際の応答形式は **初回実行で確認** |
| WHO ニュースの一覧（`www.who.int/api/news/newsitems`） | 自動取得（12時間ごと。**有効**。2026-12-12 に追加。見出しの語で「予防と医療の備え」（最大8件）と「国際デー・啓発の日」（最大6件）に分ける。1回の組み立てで同じ一覧は1回だけ取りに行く） | 見出し・公表日・原典リンク（`www.who.int/news/item/` 以下だけ）のみ。本文は取得しない。場所は「世界全体」 | WHO のウェブサイト利用条件（上の行と同じ） | 応答の形（value・Title・ItemDefaultUrl・PublicationDateAndTime）は 2026-12-12 に公式の一覧で確認。本番の初回の取得で表示を確認する |
| CISA Known Exploited Vulnerabilities Catalog（JSON） | 自動取得（6時間ごと） | CVE番号・製品名・追加日・NVDへのリンク | CC0 1.0（CISA 公式の GitHub リポジトリ cisagov/kev-data の LICENSE で確認）。CISA のロゴは使わず、CISA が本サイトを推薦しているかのような表現はしない | 確認済み（2026-10） |
| JPCERT/CC RSS（`www.jpcert.or.jp/rss/jpcert.rdf`） | 自動取得（3時間ごと。**有効**。ITセキュリティ、注意喚起（/at/年/…）だけ。取得に失敗しても CISA の情報は残し、画面下の取得状態に「JPCERT/CC は今回は取得できませんでした」と出す（v1.2.6）。公開の処理（GitHub Actions）での実際の取得はまだ確認していない） | 注意喚起の見出し・日付・リンク | RSS の案内ページ（https://www.jpcert.or.jp/rss/）に「どなたでも自由にご使用ください」。再配布の禁止の記載なし | 確認済み（2026-10-27。RSS 1.0・UTF-8・DOCTYPE なし・リンクは www.jpcert.or.jp。週報の項目には # があるが、注意喚起だけを取り込むため対象外） |
| IPA 重要なセキュリティ情報 RSS（`www.ipa.go.jp/security/alert-rss.rdf`。IPA のトップページの「重要なセキュリティ情報」の「RSSフィード」から） | 自動取得（3時間ごと。**有効**。ITセキュリティ、最大10件。リンク先は `www.ipa.go.jp/security/security-alert/年/…html` だけ。「事前準備のお願い」など修正版の公開の予告は取り込まない） | 見出し・日付・リンクのみ | IPA の「このサイトについて」（https://www.ipa.go.jp/siteinfo.html）：リンクは基本的に自由・届出不要、他のページへの組み込み（フレーム）は不可、著作権は IPA、引用・転載の際は出所を明示。RSS の利用を制限する記載なし（2026-10-28 確認） | 形式は確認済み（2026-10-28、別のAIが取得して確認。RSS 1.0・dc:date は日付のみで時刻は 0時）。公開の処理での実際の取得は未確認 |
| USGS 地震情報（`earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_month.geojson`） | 自動取得（1時間ごと。取得できなくても公開は止めない）。加えて、地震の分野を開いているあいだは、閲覧者のブラウザが過去7日・M4.5以上の配信（`…/summary/4.5_week.geojson`）を10分に1回まで直接読み込み、新しい地震を足す（`site/js/quake-live.js`） | マグニチュード・場所の表記・発生時刻・USGSの地震ページへのリンク（過去30日のM5.5以上を新しい順に最大100件） | 米国政府の著作物。USGSの方針（www.usgs.gov/faqs/how-should-i-cite-a-usgs-website）で、出典（U.S. Geological Survey）を示せば自由に利用可。USGSが推薦しているかのような表現はしない。自動のアプリにはリアルタイム配信の利用が推奨されているため、検索APIではなく配信を使う | 確認済み（2026-10-26） |
| 世界銀行 API（`api.worldbank.org/v2/country/all/indicator/<指標>?format=json&mrnev=1&per_page=400`。指標（12。増やした2つは下の「世界銀行」の行）：SI.POV.DDAY・SI.POV.GINI・NY.GDP.PCAP.PP.CD・SL.UEM.TOTL.ZS・FP.CPI.TOTL.ZG・SH.H2O.SMDW.ZS・SH.H2O.BASW.ZS・SH.STA.SMSS.ZS・SE.PRM.CMPT.ZS・SE.TER.ENRR） | 24時間ごとに各指標1回（計12回）。取得できなくても公開は止めない（「世界をくらべる」ページに取得できなかったと表示） | 国ごとの空でない最新の値と年だけ（地図にある国・地域のみ。地域の集計は除く） | 世界銀行のデータカタログは CC BY 4.0 を既定とし、別の条件のデータセットもあると明記している（datacatalog.worldbank.org/public-licenses）。追加の6指標は、各指標のページで CC BY 4.0 の表示と元の出典（IMF・WHO/UNICEF JMP・UNESCO 統計研究所）を確認（2026-11-03、調査担当の AI）。ページに指標ごとの出典名を示す。日本語の指標名・説明は本サイトの翻訳・要約と明記。世界銀行・ILO などが推薦しているかのような表現はしない | 4指標は確認済み（2026-11-02）。6指標は2026-11-03 に確認（独立監査で、元の出典ごとの条件の記録を求められている）。JSON の実物は初回の公開時に確認 |
| 国際労働機関（ILO）ILOSTAT の SDMX API（`sdmx.ilo.org/rest/data/ILO,<データフロー>/<キー>?startPeriod=2014&lastNObservations=1&detail=dataonly&format=jsondata`。4指標：DF_EAR_EMTA_SEX_CUR_NB（従業員の平均月収、男女計・2021年購買力平価ドル）・DF_EAR_INEE_CUR_NB（月額の最低賃金、2021年購買力平価ドル）・DF_HOW_TEMP_SEX_NB（就業者1人あたりの週の実労働時間、男女計・年）・DF_SDG_0131_SEX_SOC_RT（SDG 1.3.1 社会保障の給付を少なくとも1つ受けられる人の割合、男女計）） | 「世界をくらべる」の「働く人の暮らしとAI」（2026-12-13 運営者が追加を承認）。世界銀行と同じく24時間ごと、取得できなくても公開は止めない | 国ごとの最新の値と年だけ（2014年以降、12年より古い値は出さない。地域の集計は除く）。名前の順の表と2次元の散布図だけに使い、値の順の並べ替え・順位は出さない | ILO の「Rights and permissions」：2023年5月3日以降、データベース・データセットは CC BY 4.0。出典（ILO・ILOSTAT）を示す。ILO が推薦しているかのような表現はしない | データフローの名前・次元・応答の形（data.structures[0]・dataSets[0].series）を2026-12-13 に AI が API の実物で確認（AI 1体）。公開の処理（GitHub Actions）での取得は未確認 |
| 欧州統計局（Eurostat）の Statistics API（`ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/isoc_eb_ai?…&indic_is=E_AI_TANY&size_emp=GE10&unit=PC_ENT&nace_r2=C10-S951_X_K&sinceTimePeriod=2021`。JSON-stat 2.0） | 同上（1指標：AIの技術を1つ以上使っている企業の割合、従業員10人以上） | 国ごとの最新の値と年だけ（EU・ユーロ圏の集計は除く。値があるのはEU加盟国と周辺国だけ） | Eurostat の著作権の方針：出典（Eurostat）を示し、加工したときはそれを明示すれば、無料・許諾なしで再利用できる。EU・EFTA・加盟候補国以外のデータの商用の再利用には制限があるが、本サイトは非営利で、使うのは欧州の国のデータだけ | 応答の形（id・size・dimension・value）を2026-12-13 に AI が API の実物で確認（AI 1体）。公開の処理での取得は未確認 |
| 英国 NCSC 新着（`www.ncsc.gov.uk/api/1/services/v1/news-rss-feed.xml`） | 自動取得（12時間ごと。**有効**。防犯、最大6件） | 見出し・公表日・リンクのみ | Open Government Licence v3.0（https://www.ncsc.gov.uk/terms-and-conditions で確認）。出典の表示と OGL へのリンクが必要。ロゴ・第三者の画像は使えない | 確認済み（2026-10-26） |
| 金融庁 新着（`www.fsa.go.jp/fsaNewsListAll_rss2.xml`） | 自動取得（12時間ごと。**有効**。防犯、詐欺・無登録業者などの見出しだけ、最大8件） | 見出し・公表日・リンクのみ | RSS の案内ページ（https://www.fsa.go.jp/kouhou/rss.html）に再配布の禁止は無い。サイトの利用ルール（https://www.fsa.go.jp/rules/）：特記がない限り公共データ利用規約（第1.0版、PDL1.0。CC BY 4.0 互換）に準拠。出典「金融庁ウェブサイト（URL）」の記載が必要。加工したものを国が作成したかのように公表しない。リンクは自由 | 確認済み（2026-10-26。RSS は UTF-8・DOCTYPE なし・リンクはすべて www.fsa.go.jp） |
| 消防庁 災害情報（`www.fdma.go.jp/disaster/info/index.xml`） | 自動取得（2時間ごと。**有効**。防災、最大10件。同じ災害の続報は最新の報を目立たせる） | 見出し・公表日・リンクのみ | RSS の案内ページ（https://www.fdma.go.jp/about/rss.html）に再配布の禁止は無い。利用ルール（https://www.fdma.go.jp/about/others/post3.html）：PDL1.0。出典「消防庁ホームページ」等の記載が必要。加工したものを国が作成したかのように公表しない。ロゴ・キャラクターは対象外。リンクフリー | 確認済み（2026-10-26）。RSS のリンクは一覧ページへの相対パス＋ページ内の目印（例 `/disaster/info/#070300`）で、pubDate は第1報の日付。見出しの「R8.10.26更新」を公表日として使う（scripts/fetch-feeds.mjs） |
| 米国 FTC 消費者保護の報道発表（`www.ftc.gov/feeds/press-release-consumer-protection.xml`） | 自動取得（12時間ごと。**有効**。防犯、最大6件） | 見出し・公表日・リンクのみ | FTC の Website Policy（https://www.ftc.gov/policy-notices/website-policy）：大半は米国政府の著作物でパブリックドメイン。出典の表示（例 Source: United States Federal Trade Commission, www.ftc.gov）を求める。推薦・提携を示唆しない。紋章の使用不可 | 確認済み（2026-10-26。RSS 2.0・UTF-8・DOCTYPE なし・リンクは www.ftc.gov） |
| 米国 NASA 報道発表（`www.nasa.gov/news-release/feed/`） | 自動取得（12時間ごと。**有効**。研究と対策、最大10件。リンク先は `www.nasa.gov/news-release/` 以下だけ） | 見出し・公表日・リンクのみ | NASA の Images and Media Guidelines（https://www.nasa.gov/nasa-brand-center/images-and-media/）：NASA の資料は原則として米国で著作権の対象外。情報提供・教育目的の利用（ウェブサイトを含む）は個別の許可なしで可。出典として NASA を示す。記章・ロゴ・識別子は使えない。推薦を示唆しない。フィードの一覧は https://www.nasa.gov/rss-feeds/ | 利用条件は確認済み（2026-10-27）。**フィードの中身はこちらの環境から開けず未確認**（公式一覧の掲載のみ確認。報道発表のページは www.nasa.gov/news-release/〈名前〉/ の形）。形が違えば、その見出しは除かれ、画面に「取得できなかった」と出る |
| 米国 NIH 報道発表（`www.nih.gov/news-releases/feed.xml`） | 自動取得（12時間ごと。**有効**。研究と対策、最大10件。リンク先は `www.nih.gov/news-events/news-releases/` 以下だけ） | 見出し・公表日・リンクのみ | NIH の FAQ（https://www.nih.gov/about-nih/frequently-asked-questions）：サイトの情報の多くはパブリックドメインで、無料・制限なしで利用可（第三者の資料を除く）。推薦・宣伝の印象を与えない。ロゴは推薦を示唆する使い方をしない | 確認済み（2026-10-27。RSS 2.0・UTF-8・DOCTYPE なし・リンクは www.nih.gov で ? や # なし。pubDate が「Fri, 10/23/2026 - 13:00」の独自の形のため、日付だけを読む処理を追加） |
| GDACS（Global Disaster Alert and Coordination System。国連と欧州委員会の共同の仕組み）の災害一覧（`www.gdacs.org/gdacsapi/api/events/geteventlist/EVENTS4APP`。GeoJSON） | 自動取得（2時間ごと。**有効**。防災、オレンジ・赤の警報だけ、過去30日・最大12件） | 災害の種類・国・発表日・警報の色・GDACS の報告ページ（`www.gdacs.org/report.aspx?eventid=…`）へのリンクのみ | GDACS API quick start（data.gdacs.org の Documents/2025/GDACS_API_quickstart_v1.pdf）：データは無料で API から使え、出典を「Global Disaster Alert and Coordination System, GDACS」と示すことだけを求め、免責事項を読むよう求めている。利用条件（www.gdacs.org/documents/2025/GDACS_Terms_of_use_Mar_25.pdf）：データに誤りが無いことは保証せず、GDACS や加盟機関が承認したものでもない。自動での取得や再配布を禁じる記載なし。表示では出典名をそのまま示し、説明ページに目安である旨と承認を受けたものではない旨を書く | 2026-12-05 確認（応答の形も確認。日時は時間帯の表記なし＝協定世界時として読む）。公開の処理での実際の取得は未確認 |
| 気象庁 防災情報XML（PULL型）の Atom 長期フィード（`www.data.jma.go.jp/developer/xml/feed/extra_l.xml`（随時・気象）・`…/eqvol_l.xml`（地震火山）。毎時更新・数日分。高頻度フィードは直近10分ほどしか載らず、1時間ごとの取得では取りこぼすため使わない） | 自動取得（1時間ごと。**有効**。防災、気象の特別警報・大津波警報／津波警報・噴火警報（居住地域）だけ。電文の種類・地域ごとに最新の発表で判断し、後から解除・切り替え・引下げが来ていれば載せない。「発表時の記録」と明記。過去3日・最大10件。2026-05-29 からの新しい防災気象情報の電文（気象警報・注意報（Ｒ０６））にも対応。「気象特別警報報知」は解除の知らせが来ないため使わない） | 見出し（本文の【】内の言葉）・発表日時・発表した気象台名・気象庁の決まったページ（警報・注意報／統合地図／噴火警報）へのリンクのみ。個別の電文XMLは取りに行かない | 気象庁ホームページのコンテンツは公共データ利用規約（第1.0版）に沿って利用でき、出典の記載を求めている（https://www.jma.go.jp/jma/kishou/info/coment.html）。気象業務法23条で気象庁以外は警報をしてはならないが、気象庁が発表した警報をそのまま伝えることは予報業務に当たらない（気象庁の予報業務許可のQ&A）。そのため見出しは気象庁の言葉のまま・出典つきで示し、独自の予想や言い換えはしない | 2026-12-05 確認（フィードの形は確認。特別警報・津波警報・噴火警報の実物の電文は確認日に発表が無く未確認。初めて発表されたときに表示を確認する） |
| 気象庁 防災情報XML（PULL型）の個別の電文「震源・震度に関する情報」（VXSE53。`www.data.jma.go.jp/developer/xml/data/<14桁>_<番号>_VXSE53_<6桁>.xml` の形だけ。scripts/allowed-sources.json の fetchPatterns.jmaQuakeDetail）。長期フィード `eqvol_l.xml` の項目には最大震度が無いため、項目のリンクから電文を読む | 自動取得（1時間ごと。**有効**。地震、日本で最大震度５弱以上を観測した地震だけ。前回の取得より後に出た電文だけを1回あたり10件まで（震度速報と時刻が合うものを先に）。「通常」の電文だけ使い、同じ地震は新しい電文を優先、取消が来たら載せない。過去30日・最大30件。USGS と同じ地震（発生時刻の差3分以内・場所が日本）は気象庁の方を出す） | 震央地名・マグニチュードの表記・最大震度・発生日時（気象庁の言葉のまま）と、気象庁の統合地図ページへのリンクのみ。観測点ごとの震度や本文は載せない | 上の行と同じ（政府標準利用規約・出典の記載。気象庁が発表した内容をそのまま伝え、独自の予想や言い換えはしない） | 2026-12-10 確認（長期フィードの項目の形と、電文1件の要素名（Control/Title・Status、Head/InfoType・EventID・ReportDateTime、Body/Earthquake/OriginTime・Hypocenter/Area/Name・jmx_eb:Magnitude の description、Intensity/Observation/MaxInt）を確認。最大震度５弱以上の実物の電文は確認日に無く未確認。初めて載ったときに表示を確認する） |
| 下準備（まだ使っていない）：ReliefWeb API の「災害」の一覧（`api.reliefweb.int/v2/disasters`） | 使っていない（`enabledFetchers.reliefwebDisasters` は false。公開の処理にもつないでいない） | 使い始めたら：災害の名前（英語のまま）・国・発表日・ReliefWeb のその災害のページ（`reliefweb.int/disaster/…`）へのリンクのみ | すべての呼び出しに、事前に承認された appname が要る（ReliefWeb API の説明ページ。申込フォームで申し込み、結果はメールで届く）。利用は ReliefWeb の利用条件に従い、各資料の権利は元の発行者にある。部品は `scripts/fetch-reliefweb.mjs`（試験つき）。使い始める手順は下の「ReliefWeb（下準備）」 | 2026-12-07 確認（説明ページ） |
| 見送り：NASA EONET | — | — | 内容が GDACS と重なるため、取得先を増やさない | 2026-12-06 運用者が決定 |
| 米国 国立気象局（NWS）航空気象センターの空港の観測 METAR（`aviationweather.gov/api/data/metar?format=json&ids=…`。主な都市の41空港と、そのほかの国の49空港の2回に分ける） | 自動取得（1時間ごと。**有効**。「今日の世界」のページだけ。取得できなくても公開は止めず、6時間より古い観測は出さない） | 気温・気圧・観測の時刻と、天気の種類（天気の言葉はこのサイトが付ける） | 米国政府の著作物でパブリックドメイン（https://www.weather.gov/disclaimer）。推薦と誤解される書き方をしない | 確認済み（2026-12-23） |
| 何の日（`data/curated/days.json`） | 同梱（祝日と二十四節気は画面で計算） | 国際デー・国の記念日・年中行事の名前と日付（毎年同じ日のものだけ） | 事実だけを載せる。国際デーは国連の一覧、国の日は各省庁の公表で照合 | 確認済み（2026-12-23）。年に1回、増減を見直す |
| Our World in Data（`ourworldindata.org/atom.xml`・`…/atom-data-insights.xml`） | 自動取得（12時間ごと。**有効**。「今日の世界」のニュースだけ） | 見出し・公表日・リンクのみ（原文のまま） | CC BY 4.0（https://ourworldindata.org/faqs） | 確認済み（2026-12-23） |
| SciDev.Net（`www.scidev.net/global/global_rss.xml`。`/global/news/` の記事だけ） | 同上 | 同上 | CC BY 2.0（https://www.scidev.net/global/content/media.html） | 確認済み（2026-12-23） |
| 見送り：The Conversation（まとめての転載を認めていない）、Global Voices（継続して使うときは連絡が要る）、国立国会図書館カレントアウェアネス（転載は申請が要る） | — | — | 各公式ページで確認 | 2026-12-23 |
| 見送り：UN News・JETRO・報道各社の見出し（「今日の世界」のニュース） | — | — | UN News は自動の取得を受け付けない。JETRO と報道各社は見出しの利用に許諾が要る | 2026-12-23 確認。かわりに公式サイトへのリンクを置く |
| NOAA 宇宙天気予報センター（SWPC）の宇宙天気の尺度（`services.swpc.noaa.gov/products/noaa-scales.json`） | 自動取得（12時間ごと。**有効**。宇宙へ画面に1行だけ） | いまの R（電波障害）・S（太陽放射線）・G（地磁気嵐）の値（0〜5）と時刻、尺度の説明ページ（`www.spaceweather.gov/noaa-scales-explanation`）へのリンクのみ | 米国政府の公開情報で自由に使える。出典の記載を求め、内容を変えて公式の情報として示すことと、NOAA の承認・関係を示唆することは不可（NOAA Open Data Dissemination の利用条件・SWPC の説明）。数字は変えずに出典と時刻を添える | 2026-12-06 確認（運用者が追加を決定） |
| 米国 CDC MMWR（`tools.cdc.gov/api/v2/resources/media/342778.rss`） | 自動取得（**無効**。研究と対策、最大8件） | — | CDC の Use of Agency Materials（https://www.cdc.gov/other/agencymaterials.html）：大半はパブリックドメイン。出典の表示、推薦を示唆しない旨の目立つ表示、内容を変えない、無料で入手できる旨の表示が条件 | **使わない（2026-10-26）**：フィードの各項目のリンクが www.cdc.gov のページではなく、tools.cdc.gov の取得用URL（`?m=…&c=…` 付き）。このサイトのリンクの決まり（? を含めない・リンク先のホストを固定）に合わず、リンク先も確かめられないため |
| 使わない：厚生労働省・警察庁・内閣府の RSS | — | — | RSS の案内ページに「営利・非営利を問わず、その情報に基づいたホームページ・メールマガジンの作成、情報の再配布は固くお断り」（厚生労働省は https://www.mhlw.go.jp/rss で確認。2026-10-26） | 使用不可 |
| Natural Earth（国境・国名データ） | 同梱 | 地図の形（「日本から見た国境」版 ne_10m_admin_0_countries_jpn を scripts/prepare-geo.mjs で簡略化）、国名（日本語含む）、表示位置 | パブリックドメイン | 確認済み（取得元リポジトリの LICENSE） |
| d3-geo 3.1.1 / d3-array 3.2.4 | 同梱 | 地球儀の描画 | ISC ライセンス（`site/vendor/LICENSE-*.txt`） | 確認済み |
| 厚生労働省「まもろうよ こころ」 | リンクのみ | 相談窓口の案内 | リンクのみ | URL 確認済み（2026-10） |
| 気象庁「防災情報」・政府広報オンライン（#9110・188） | リンクのみ（防犯・防災・地震の案内） | 公式の防災情報・相談先の案内 | リンクのみ | 政府広報オンラインは確認済み（2026-10-26）。気象庁のページは自動取得できず、公式ドメインと気象庁のリンク集で確認。**運用者がブラウザで一度開いて確認すること** |

## 自動取得の仕様（AI 不使用）

- WHO：見出しの「病名 – 国名」を機械的に分解。国名が対応表にない場合は地球儀に置かない。病名は `scripts/disease-names-ja.json` の対訳表にあるものだけ日本語化し、無ければ英語のまま
- CISA：追加から30日以内の項目のみ。位置は発表機関の所在国（米国）
- 取得件数が異常に少ない、形式が違う、検査に通らない場合は公開を中止

## 国・分野別の公式リンク集（data/directory/links.json）

国を選んだときに詳細の下部に表示する、公的機関などの公式サイトへのリンク集。

- ページを開いて公式サイトであることを確認したURLだけを載せる（AIによる調査と別のAIによる確認を含む。`reviewedAt` が確認日、URLごとの記録は `data/directory/evidence.json`）。運用者は evidence.json の記録をもとに順次ブラウザで確認する。検索結果の抜粋や記憶だけで追加しない
- 載せてよいのは `scripts/allowed-sources.json` の `directoryHosts` に一致する https のURLだけ（`?` や `#` つきは不可）
- 各リンクは日本語（`ja`）・ひらがな（`jaKana`、漢字なし）・英語（`en`）の名前と短い説明が必須
- 福祉のリンクは「困りごと」分類（`categories`）に必ず属させる
- 2026年10月25日時点の収録：93の国・地域と世界共通（公的機関の公式 X アカウント12件を含む）。未確認の国は「準備中」と表示する
- リンクの安全基準と週1回の自動確認は [ops/LINK-SAFETY.md](../ops/LINK-SAFETY.md)

## 原典の利用条件についての方針

- 考え方の区別：リンクを張ること、本サイトが自分の言葉で書いた事実の要約、原典の見出しを定期的に表示（再掲）することは、それぞれ別に扱う。見出しを自動で表示する情報源は、上の表で情報源ごとの利用条件を確かめてから有効にする。図版・音源・ロゴは、許可が確かめられないかぎり使わない（2026-12-19）

- WHO：見出し（英語原文）・公表日・対象国・原典リンクを掲載。病名の日本語表記と短い要約は本サイトが独自に作成したもので、WHO が作成・確認したものではない旨を説明ページに明記している（WHO の著作権方針は翻訳・翻案に同様の注意書きを求めている）。非営利・出典明記
- CISA KEV：米国 CISA が公開する機械可読のデータ（cisa.gov、同じ内容を CISA が GitHub の cisagov/kev-data でも公開）。CVE 番号・製品名・追加日などの事実情報のみを使い、説明文は転載しない。利用条件は CC0 1.0（cisagov/kev-data の LICENSE で確認済み）
- WHO のウェブサイト上の情報（ニュース・DON など）は、WHO のウェブサイトの著作権表示（https://www.who.int/about/policies/copyright-notice。旧 terms-of-use のURLは2026-12に404。リンクの張り方は https://www.who.int/about/policies/publishing/copyright/linking ：情報提供のためのリンクは許可不要、WHOの紋章は使わない）に沿って、出典（WHO・URL）を明記し、見出しと、事実を本サイトの言葉でまとめた短い要約に限って使う（本文の転載・翻訳はしない）。WHO の出版物をもとにした翻案は CC BY-NC-SA 4.0 で提供する（about ページに明記）。
- 厚生労働省の資料は、同省ホームページの利用規約に沿って出典（資料名・URL）を各項目に表示し、要約・数値の抜き出しは本サイトが編集・加工したもので同省が作成したものではない旨を about ページに明記する。WHO の方針では、IGO 版は国際機関だけが使えるライセンスで、翻訳・翻案は同様の条件の CC BY-NC-SA 3.0 または 4.0 にする（https://www.who.int/about/who-we-are/publishing-policies/copyright で確認、2026-10-25）。「WHO が作成・確認したものではない」旨の注記を必ず残す
- 手動掲載の要約：原典の文章を写さず、事実（数値・日付・主体）を短く自分の言葉で書き、必ず出典を付ける

## 利用条件の再確認（2026-10-28）

- 英国 NCSC：利用条件のページ（https://www.ncsc.gov.uk/section/about-this-website/terms-and-conditions）で、内容は特記がなければ Crown copyright、Open Government Licence v3.0 で事前の許可なく再利用でき、出典の表示と OGL へのリンクが必要、ロゴと第三者の素材は対象外、NCSC との関係・推薦をほのめかさない、を確認。サイトの表示（見出し・公表日・リンク、出典、OGL へのリンク、ロゴ不使用）と一致
- 米国 FTC：Website Policy（https://www.ftc.gov/node/27674）で、多くの資料は米国政府の著作物でパブリックドメイン、できる限り出典を表示、FTC の推薦・関係を主張しない、紋章の不正使用の禁止、第三者の著作物は対象外、を確認。サイトの表示と一致
- 個別の資料（手動掲載の原典）すべての利用条件を一件ずつ確認したわけではない。掲載は見出し・短い独自の要約・リンクにとどめ、本文・画像・ロゴを転載しない方針で運用している

## 手動掲載の原典の利用条件（2026-11-03 時点の扱い）

- 原典の文章・図表・写真・ロゴは**転載しない**。掲載するのは、原典を確かめたうえで本サイトが書いた短い要約（日英）と、原典へのリンクだけ
- 数値は原典のとおりに書き、出典名と公表日を示す
- 主な機関の条件：UNICEF（unicef.org/legal：リンクは可。再掲載・翻訳などは条件あり）、WHO（who.int/about/policies/copyright-notice・リンクの指針 who.int/about/policies/publishing/copyright/linking と出版物の著作権：非営利・出典表示などの条件）。本サイトは文章を転載せず要約とリンクだけにしているが、**全原典の利用条件を1件ずつ確かめた記録はまだ無い**（独立監査の指摘。継続して確認する）
- 「各国の福祉制度の中身」は ISSA の Country profiles へのリンクだけ（ISSA は短い引用だけを許すため、本文は転載しない）

## 利用条件の確認（2026-11-24。世界遺産・国の基本情報・経済の指標）

- ユネスコ世界遺産センター：配信のページ（https://whc.unesco.org/en/syndication/）で、データの再掲載には事前の書面許可が必要と確認。一覧・説明文・写真は写さず、各国の公式ページ（statesparties）へのリンクだけにした。締約国196の一覧は、統計のページ（https://whc.unesco.org/en/statesparties/stat）で確認（件数は2026年の登録が未反映だったので載せない）
- 文化庁：日本の世界遺産一覧（https://www.bunka.go.jp/seisaku/bunkazai/shokai/sekai_isan/ichiran/）と報道発表（令和8年7月26日）。資産名・記載年・区分の事実だけを、出典つきで載せる
- 外務省「国・地域」の基礎データ（各国の data.html）：首都・言語・通貨・政体・議会の事実だけを、国ごとの更新日つきで載せる（23か国。1か国ずつページを開いて確認）
- 世界銀行：経済成長率（NY.GDP.MKTP.KD.ZG）と中央政府の債務残高（GC.DOD.TOTL.GD.ZS）は、指標のページで CC BY 4.0 と確認。債務は日本の値が世界銀行に無い（API で確認）
- 国際通貨基金（IMF）：利用条件（https://www.imf.org/en/About/copyright-and-terms）で、非商用は出典表示で使えるが、自動での一括取得は明示の許可が必要と確認。許可を得るまで自動取得はしない
- 政府観光局（9サイト）：各サイトのページで、運営者（英国 VisitBritain、フランス Atout France、ドイツ観光局 GNTB、イタリア観光省・ENIT、米国 Brand USA、カナダ Destination Canada、韓国観光公社、Tourism Australia、インド観光省）を確認。トップページへのリンクだけ

## ReliefWeb（下準備）

2026-12-07 に、使い始める前の部品だけを用意した。運用者が appname を申し込んで承認されるまで、公開の処理からは呼ばない。

1. 運用者が、ReliefWeb API の説明ページ（apidoc.reliefweb.int）の申込フォームから appname を申し込む。アプリの説明には「非営利の公的情報のリンク集。災害の名前・国・日付と ReliefWeb のページへのリンクだけを表示。取得は数時間に1回」と書く。連絡先は運用者が自分で決める（リポジトリには書かない）。
2. 承認されたら、GitHub のリポジトリの Settings → Secrets and variables → Actions → **Variables** に `RELIEFWEB_APPNAME` を作る（秘密の値ではないので Secrets ではなく Variables）。
3. そのあとで、運用者の判断で次を1つの PR にまとめる（安全設計の変更なので2段階の段階1として）：
   - `.github/workflows/deploy.yml` の組み立ての手順に `RELIEFWEB_APPNAME: ${{ vars.RELIEFWEB_APPNAME }}` を渡す
   - `scripts/lib/fetch-plan.mjs` の間隔に `reliefwebDisasters: 6` を足す
   - `scripts/build.mjs` で `fetchReliefweb` を防災の分野につなぐ
   - `scripts/allowed-sources.json` の `enabledFetchers.reliefwebDisasters` を true にする
4. 部品は、appname が決まった形（英数字とハイフン、3〜63文字）でないときは取りに行かず、「未設定」を返す（試験つき）。


## 手動掲載の原典の利用条件（2026-12-10 確認）

手動で載せている原典のうち、ここまで条件の記録が無かったホストを1件ずつ確かめた。本サイトはどの原典も**見出し・自前の短い要約・該当ページへのリンクだけ**で、文章・図表・写真・ロゴは転載しない。この使い方は、下の条件のどれにも当たらない（リンクと事実の要約だけのため）。「要確認」は、条件が厳しいか記録が取れなかったもの。転載・翻訳・画像の利用を始めるときは、その前に必ず個別に読み直す。

| ホスト | 運営 | 条件の要点（確認したページ） | 区分 |
|---|---|---|---|
| www.kokusen.go.jp | 国民生活センター | 著作権は同センター。私的利用・引用の範囲を超える利用は不可。オープンデータは別の条件。リンクは自由（/info/data/copyright.html） | 要確認（転載しない） |
| www.npa.go.jp | 警察庁 | 政府標準利用規約に準じる。出典の記載と、編集したときはその旨の記載（/rules/） | 可 |
| www.cao.go.jp / www8.cao.go.jp | 内閣府 | 公共データ利用規約（PDL1.0）（/notice/rule.html） | 可 |
| www.bousai.go.jp | 防災庁（2026年11月2日に内閣府（防災担当）から移行） | 移行前は内閣府の PDL1.0。移行後の利用規約のページは 2026-12-11 時点で未確認 | 要確認（転載しない） |
| www.mlit.go.jp | 国土交通省 | CC BY 4.0 と両立する利用規約（/links/terms-of-use.html） | 可 |
| www.caa.go.jp | 消費者庁 | PDL1.0（/terms_of_use/） | 可 |
| www.mext.go.jp | 文部科学省 | 出典の記載で、商用を含めて自由に利用できる（/b_menu/1351168.htm） | 可 |
| www.maff.go.jp | 農林水産省 | PDL1.0（/j/use/link.html） | 可 |
| www.city.nagoya.jp | 名古屋市 | 著作権あり。私的利用を超える利用は許可が必要（CC表示のあるデータを除く）。リンクは自由 | 要確認（転載しない） |
| www.paho.org | 汎米保健機構 | 出版物は CC BY-NC-SA 3.0 IGO。サイトの利用条件あり | 要確認（非営利・継承の条件） |
| www.interpol.int | インターポール | 情報の再利用は限定的。商用不可。名称・ロゴの利用は制限 | 要確認（転載しない） |
| www.police.gov.sg / www.mha.gov.sg | シンガポール警察・内務省 | 改変や別目的の利用は著作権侵害になるとの規約（/terms-of-use） | 要確認（転載しない） |
| ahacentre.org / adinet.ahacentre.org | AHA Centre | 著作権は AHA Centre。サイトは CC BY-NC-ND 3.0 IGO の表示（adinet は同センター運営として同じ扱い） | 要確認（改変不可） |
| www.canada.ca | カナダ政府 | 非営利の複製は条件つきで可 | 可（転載しない） |
| www150.statcan.gc.ca | カナダ統計局 | Statistics Canada Open Licence | 可 |
| antifraudcentre-centreantifraude.ca | カナダ詐欺対策センター | 名称・紋章・ロゴは保護された標章。本文の条件は terms-avis のページ | 要確認（転載しない） |
| www.census.gov | 米国勢調査局 | 連邦政府の著作物でパブリックドメイン。出典の記載を求める | 可 |
| www.ic3.gov | 米国FBI（IC3） | 免責事項のページはリンク先の内容に責任を持たない旨のみ。FBIの公開情報は複製可だが、FBIの紋章などの無断使用は法律で禁止 | 要確認（記録が部分的） |
| www.reportfraud.police.uk | ロンドン市警察（Report Fraud） | サイトの利用条件のページは見つからなかった | 要確認（記録なし） |
| wmo.int / public.wmo.int | 世界気象機関 | 個人の非商用利用。短い抜粋は出典つきで可。名称・ロゴは制限（/copyright） | 要確認（転載しない） |
| www.ons.gov.uk | 英国統計局 | Open Government Licence v3.0 | 可 |
| www.ecdc.europa.eu | 欧州疾病予防管理センター | CC BY 4.0 | 可 |
| www.ilo.org | 国際労働機関 | 2023-05-03 以降の公開物は出典つきで自由。それ以前は許可が必要 | 可（古い資料は転載しない） |
| www.oecd.org | 経済協力開発機構 | 2024-07-01 以降は既定で CC BY 4.0 | 可 |
| www.inegi.org.mx | メキシコ統計地理情報院 | Términos de Libre Uso（「Fuente: INEGI」の記載） | 可 |
| www.statssa.gov.za | 南アフリカ統計局 | 出典を示せばデータの利用・加工は可 | 可 |
| www-cloud.cso.ie | アイルランド中央統計局 | CC BY 4.0 | 可 |
| www.destatis.de | ドイツ連邦統計局 | Datenlizenz Deutschland – Namensnennung 2.0 | 可 |
| www.drees.solidarites-sante.gouv.fr | フランス保健省 DREES | 文書は Licence Ouverte 2.0。ロゴは対象外 | 可 |
| www.ncsc.govt.nz | ニュージーランド NCSC | CC BY 4.0（/legal） | 可 |
| www.undrr.org | 国連防災機関 | 国連のサイト利用条件 | 要確認（転載しない） |
| www.unognewsroom.org | 国連ジュネーブ事務局 | 国連のサイト利用条件に従うとみなす（個別のページは未確認） | 要確認（記録なし） |
| eu-space.europa.eu | EU宇宙計画機関（EUSPA） | 著作権の告知あり。画像の商用利用は承認が必要（/legal-notice-copyright） | 要確認（画像は使わない） |
| www.nasc.gov.au | 豪州 National Anti-Scam Centre（ACCC） | ACCC の資料は CC BY 4.0（豪州） | 可 |
| extranet.who.int | WHO | WHO の利用条件（上の節のとおり） | 可（転載しない） |

- 確認は Web 検索と各機関の公式ページの記載による（2026-12-10、AI 1体。独立した二重確認はしていない）。条件は変わることがあるので、年1回を目安に見直す
- 上の表に無いホスト（WHO・厚生労働省・UNICEF・FTC・JPCERT・気象庁・消防庁・金融庁・IPA・CDC・NCSC UK・世界銀行・gov.uk など）は、ほかの節または allowed-sources の記録で条件を確認済み

## 運営者が作った学習データ：英単語（2026-12-17 記録）
- `site/js/ew-01.js`〜`ew-11.js`（ことばの深呼吸／英単語）は、運営者（吉岡有隆）が自分で編集・作成した英単語帳（中学1年相当〜大学4年・留学相当の本編10冊と、ビジネス英語・実務英語の補完別冊1冊）から、番号・英単語・日本語の意味の3つだけを取り出したもの。品詞・学習目安・語法・例文などは載せていない。
- 元の単語帳は、特定の教科書・参考書・辞書・Web上の単語リストの掲載順や章立てを再現したものではない独自の編集で、公的機関・教育機関・出版社・試験実施団体が発行・監修・認定した教材ではない（元の単語帳の「この教材の位置付け」に明記）。固定の例文は元から収録していない。
- 元の単語帳は、難しさの目安の基礎資料として「CEFR-J Wordlist Version 1.6」（東京外国語大学 投野由紀夫研究室、https://www.cefr-j.org/ 。出典を示せば研究・教育・商用の利用と改変を認める条件）を、意味をまとめる参考として英和辞書データ「EJDict」（CC0 1.0）を使った（元の単語帳のロードマップ第7節・8.5節に記載）。このサイトのデータには難しさの級（CEFR など）は含めていない。ページ（英単語）の注意書きに参考資料として名前を出している（2026-12-19）
- 元の単語帳を作ったときの CEFR-J・EJDict の取得年月は、元の記録に残っていない。推測では書かない
- 元の単語帳は運営者が非公開で保管している。サイトの組み立て時に Drive は読み込まない。
- 単語や意味を直すときは、元の単語帳も合わせて直すか、違いをこの節に書く（例：2026-12-17、holocaust の意味から、まれな語義を外した）。

## 運営者が作った学習データ：心理学のことば・情報・セキュリティのことば（2026-12-19 記録）
- `site/js/sw-ps-*.js`（心理学のことば）は、運営者が心理学検定の学習のために作った用語辞典（6冊）から、用語と短い説明だけを取り出したもの。用語の選び方は、日本心理学諸学会連合「心理学検定」の公式キーワードや公式の用語辞典を参考にした。説明は運営者が学習用に短くまとめたもので、診断基準表・検査項目・設問はのせていない。ページの注意書きに参考資料として名前を出している。
- `site/js/sw-it-*.js`（情報・セキュリティのことば）は、運営者が情報処理安全確保支援士などの学習のために作った教材（10巻）から、用語と「一言・意味」だけを取り出したもの。範囲の目安は IPA のシラバス、技術の確認先は NIST・IETF（RFC）・OWASP・各社の公式ドキュメント。資料の文・表・図はのせず、参照と運営者の説明にとどめる。
- 元の教材は運営者が非公開で保管している。2026-12-19、外部の確認（AI）で、医療保護入院・措置入院・エクスポージャー法・強迫症・双極性障害・急性ストレス障害・キャノン・バード説・分散分析・負の強化・医療観察制度・介護保険制度・生活困窮者自立支援法・連想配列・S3 Object Lock・Kubernetes Secret・LLM02 の説明を、一次資料に合わせて直した。元の教材も合わせて直すか、違いをこの節で管理する。
- 英単語は同じ日に、差別的な古い訳語（レベル10の17語）と、trillion・pallet・immigrate・funky・psychotic・confabulation・manicure・everyday・manslaughter・homely・tap・holocaust の意味を直した。
- 2026-12-22、英単語の146語（レベル10の143語と、exemplar・stroke・widow）の意味を直した。古い語義や、まれな語義だけが載っていたもの（curfew・attic・hospice・penthouse・gig・poke・noodle など）、誤り（sophomore）、誤字（deaf・profile・briefing など）を、今の中心の意味にした。抜き取りと、意味の多い語を中心にした見直しで、全語の点検ではない。心理学の「精神保健福祉センター」に政令指定都市を足した。元の単語帳も合わせて直すか、この節で違いを管理する。
- 2026-12-22（2回目）、レベル10の5,475語を最初から最後まで読み直し、さらに335語の意味を直した。基礎の語なのに珍しい意味だけが載っていたもの（duck・sock・corn・ring・boil など）、誤字、古い語義、人を傷つけるおそれのある訳語を、今の中心の意味にした。別の辞書との1語ずつの照合ではない。
- 2026-12-22（3回目）、残りのレベル1〜9と11（6,999語）も最初から最後まで読み、65語の意味を直した（レベル10の2語を含む）。珍しい意味だけだったもの（quarry・compress・traverse・spell・rider など）、語義の取り違え（entrance）、今の言い方に合わないもの（elderly・addict・blindly など）、「障がい」の書き方。これで全11冊を一度ずつ読んだ。読んで判断した見直しで、別の辞書との1語ずつの照合ではない。
- 2026-12-22（4回目）、外部の確認で挙がった候補のうち、妥当と判断した英単語228語・心理学73語・情報50語の意味を直した。確認では、辞書や公的機関の資料と照らした語と、読んで判断した語が混ざっている。差別語・侮蔑語・下品な語は、注意を付けて残す（運営者の決定）。英単語のページにもその説明を書いた。
- 2026-12-24、レベル10の一部（約1,100語）を抜き取って読み直し、同じ意味のくり返し、古い言い方、言葉足らずの訳を115語直した（karma・singularity・susceptibility・squadron・seaweed など）。レベル10の残りには、古い言い方が残っている可能性がある。
- 2026-12-24（2回目）、外部の確認で挙がった英単語のうち、妥当と判断した64語の意味を直した。人を傷つけるおそれのある語には、その旨か、性別を決めない言い方を添えた。心理学のことばも4語（急性ストレス症・家庭環境要因・学校適応と非行・要求特性）を直した。
