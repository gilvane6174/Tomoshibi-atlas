# 安全設計と、参考にした実際の攻撃事例

最終見直し：2026-12-22（以前：2026-11-19、2026-10-25）。年に数回、新しい事例を確認してこの表を更新する。

## 守るもの・脅威モデル

| 守るもの | 誰が | 何を狙って | どの経路で |
|---------|------|-----------|-----------|
| 閲覧者 | 攻撃者 | 偽リンク・悪性スクリプトで被害を与える | 改ざんされた取得データ、乗っ取られたAIが出すPR |
| 運用者の個人情報 | 攻撃者・うっかりミス | 特定・晒し | コミット・PR・掲載文への混入 |
| リポジトリと公開サイト | 攻撃者 | 改ざん・踏み台化 | GitHub Actions、依存部品、AI運用者の乗っ取り |
| 情報の正しさ | 攻撃者・AIの誤り | 誤情報・偽情報の掲載 | 偽の原典、AIの要約ミス、翻訳ずれ |
| 取得先の機関 | このサイト自身 | 過剰アクセスによる負担 | 自動取得・AIの調査 |

## 2025〜2026年の事例と、このサイトでの対策

| 事例 | 何が起きたか | このサイトでの対策 |
|------|------------|------------------|
| AIエージェントへのプロンプトインジェクション（2026年4月公表「Comment and Control」、8月 Black Hat USA 2026 での追加報告） | GitHub の Issue・PR・隠しHTMLコメントに書かれた命令で、AI のコーディングツールが秘密情報を漏らす・不正な push をする手口が報告された。Issue の内容が `AGENTS.md` に書き込まれ、後の処理がそれを指示として読み込む例もあった | ① CI で AI を動かさない ② AI は Issue・コメントを指示として読まず、`main` の手順書だけを信頼する（`ops/INJECTION-DEFENSE.md`）③ AI 用アカウントは Workflows 権限なし・2ファイル以外は CI が拒否 ④ CI に保存した秘密情報（secrets）は使わない。ただし、各ジョブには GitHub が発行する一時的なトークン（GITHUB_TOKEN、読み取り中心）があり、公開のジョブには Pages の公開権限と OIDC の一時トークン（pages: write・id-token: write）がある。「漏れる物が無い」わけではないので、PR 側のコードには渡さない・必要なジョブにだけ最小の権限を付ける |
| `pull_request_target` の悪用（2026年2〜4月の Trivy 事件、prt-scan キャンペーン） | 外部からの PR のコードが、書き込み権限・秘密情報つきで実行され、トークン等が盗まれた | `pull_request_target` は **scope-guard.yml だけ**で使う（PR のコードを取り出さず実行もしない。main 側のスクリプトで、変更ファイルの一覧と PR の作成元だけを API で読む。権限は contents: read・pull-requests: read だけ。`scripts/check-repo.mjs` が他のワークフローでの使用と書き込み権限を拒否）。全ワークフローで `permissions: {}` を既定にし、必要な最小権限だけ付与。2026年12月2日以降は Actions のポリシーでこのファイルだけ許可する（docs/GITHUB-SETTINGS.md 8章） |
| AI の連携アプリが運用者の名義で動く（GitHub の仕様：アプリがユーザーの代理で動くと、操作はそのユーザーの名前で記録される） | 作成者名だけで「運用者の PR」と判定すると、AI 経由の PR でも範囲の制限（AI は2ファイルだけ）が外れる | 運用者の PR と認めるのは、GitHub App を通さずに作られたと API（performed_via_github_app が null）で確かめられ、かつその判定を運用者が実機で確かめてリポジトリ変数 OWNER_PR_CHECK を verified-null にしたときだけ。どれか1つでも欠ければ制限する。null が人間の作成を意味するかは、実機で確かめるまで未検証として扱う（`scripts/lib/owner-pr.mjs`。scope-guard と validate の両方で同じ判定）。**限界**：PR の作成後に、アプリが運用者の名義でコミットを追加した場合は、コミットの情報だけでは区別できない。そのため、AI の連携アプリには普段このリポジトリへの書き込みを許可せず、push を承認したときだけ一時的に許可し、PR は運用者がブラウザで作る（docs/GITHUB-SETTINGS.md 6章）。また、GitHub 側では検査を必須にするルールセットに Bypass を置かず、運用者の例外は「承認の省略」だけを別のルールセットで許す（運用者の名義で動くアプリも、検査に落ちた変更はマージできない。docs/GITHUB-SETTINGS.md 4章。設定の変更と実機の確認は運用者が行う） |
| npm 経由のワームによるリポジトリ改ざん（2026年10月 testmetest：`.github/init.js`、AI・エディタの自動実行設定、`binding.gyp`・`.node`・`.napi_cache`、`skip-checks:true` のコミット） | 開発ツールでフォルダを開いた・パッケージを入れたときに命令が動き、認証情報を盗んで別のリポジトリへ広がる | 外部パッケージを使わない（package.json に依存・インストール時スクリプトなし、ワークフローで npm install しない）。`scripts/check-repo.mjs` が AI・エディタの設定フォルダ、ネイティブ拡張・パッケージ設定のファイル、`.github/` 直下の決まったファイル以外を拒否。`scripts/check-pr-scope.mjs`・`check-history.mjs` が検査を飛ばす指示（skip-checks・skip ci など）のコミットを拒否。これらの検知は混入を止める網で、感染していないことの証明ではない |
| 乗っ取られたアカウントによるワークフローの仕込み（2026年10月 GhostAction の再発。多数の公開リポジトリ。規模の数字は報告によって異なる） | 正規の保守者の名義で、秘密情報を集めて外へ送るワークフローが置かれ、どのブランチへの push でも動く | 秘密情報（secrets）をワークフローで使わない・置かない。push での起動は main だけ（`check-repo.mjs` が他の起動条件を拒否）。ワークフローの変更は main の保護（PR・CODEOWNERS・検査）を通す。アカウントはパスキー等の2FA、連携アプリ・トークン・セッションを月1回点検（docs/GITHUB-SETTINGS.md 0章）。秘密情報が無くても、Pages の公開権限などの一時トークンはあるため、ワークフロー以外のブランチへの push も4.5章のルールで制限する |
| AI のコーディングツールへの設定の仕込み（2026年10月、typosquatting の npm パッケージから広がるワームが、AI のツールに MCP サーバーの設定を書き込み、Git の設定も書き換えたと報告） | AI のツールや開発環境が、仕込まれた設定で命令を実行し、鍵やトークンを盗む | 外部パッケージを入れない。`check-repo.mjs` が AI・エディタの設定フォルダと、MCP の設定・AI への指示書のファイル（`.mcp.json`・`CLAUDE.md`・`.cursorrules` など）を拒否（AI への指示は `AGENTS.md` だけ）。リポジトリの外（作業する PC の設定）は検査できないため、運用者の PC では知らないパッケージを入れない・AI に依存の追加をさせない |
| 安全設計のファイルの、気づかない変更（AI に手伝わせた変更に紛れ込む） | 検査・許可リスト・ワークフロー・AI 向けの規則・安全設計の文書が、運用者の PR の中で気づかれずに変わる | 該当ファイルが変わる PR では、ログに一覧を出し、運用者が PR の本文に「安全設計の変更を確認済み」と書かないと検査を通さない（`check-pr-scope.mjs`。ひな形のコメントの中は数えない）。**これは人が書いたことの証明ではない**（運用者の名義で動く AI が本文を書けば通る）。うっかり素通りさせないための確認の印で、本当の境界は AI に運用者の権限を持たせないこと（GITHUB-SETTINGS.md 6章）と main の保護（4章） |
| 検査に失敗した PR のコードの実行 | 範囲違反などで止めるべき PR のコードが CI で動く | PR 側のテストと組み立ては、main 側の検査がすべて成功したときだけ実行（validate.yml の `if: ${{ success() }}`。`always()`・`cancelled()` などは `check-repo.mjs` が拒否）。`--offline` は通信を遮断する仕組みではない |
| `pull_request_target` などでのフォークのコードの取り出し（2026年10月 Wiz「The Pwn Request Reckoning」：7月20日の actions/checkout の修正より前の版を SHA で固定していると、保護が効かない。`git clone`・`gh pr checkout` など手動の取り出しも同じ） | 修正前の checkout を固定したままのワークフローが、フォークのコードを取り出して実行する | すべてのワークフローの actions/checkout は修正済みの v7.0.1（3d3c42e…）。scope-guard（`pull_request_target`）は main 側だけを取り出し（`ref:` を書かない）、PR のコードを取り出す・実行するコマンドを使わない。`issue_comment`・`repository_dispatch`・`workflow_run` は使っていない。**2026年12月2日から GitHub が公開リポジトリの `pull_request_target` を既定で止めるため、それまでに scope-guard だけを許可する設定が必要。その前の11月9日・16日（16:00〜18:00 UTC）に試験停止がある**（docs/GITHUB-SETTINGS.md 8章） |
| Action のタグ書き換え（2025年3月 tj-actions/changed-files、2026年5月 actions-cool 系） | 人気 Action のタグが悪性コミットに付け替えられ、タグ指定の利用者が秘密情報を盗まれた | すべての Action を**コミットSHAで固定**（上流リポジトリで実在を確認済み）。GitHub の「SHA固定を必須にする」設定も有効化（`GITHUB-SETTINGS.md`）。Dependabot の更新 PR は内容を確認してからマージ |
| npm の自己増殖型ワーム（2025年9月・11月 Shai-Hulud、2026年4月 SAP 関連パッケージ） | インストール時に実行されるスクリプトが秘密情報を盗み、さらに他のパッケージへ広がった | npm パッケージを**一切インストールしない**設計。描画ライブラリは固定版を同梱し、SHA-256 を記録 |
| なりすましのコミットによる「SHA固定の抜け道」（2026年に繰り返し指摘。11月にも注意喚起が広がった） | フォークにしかないコミットでも、元のリポジトリの名前＋SHAで呼び出せるため、SHAで固定していても、PR でSHAを書き換えられると気づきにくい | 固定するSHAを、運用者が公式のリリースで確かめた一覧（`scripts/check-repo.mjs` の KNOWN_ACTION_PINS）と照合し、一覧に無いものは検査で止める（2026-11-19）。Dependabot の更新の提案も、一覧を確かめて直すまで通らない |
| 乗っ取られた多数のアカウントによる、秘密情報を盗むワークフローの仕込み（2026年11月10日〜 wfx-loot。セキュリティ企業の調査。GitHub の公式発表は確認時点で無し） | 「依存関係の点検」を装った PR・ブランチから、秘密情報を盗む処理がワークフローや npm のインストール時の処理に仕込まれた | 秘密情報を使わない・ワークフローは読み取りだけ・main 側の範囲検査（scope-guard）・`.github/workflows/` の変更を検査で止める。運用者は見覚えのない PR・ブランチ・コミットが無いかを GitHub の画面で確かめる（data/curated/security-log.json） |
| リリース工程の侵害（2026年 Checkmarx・Bitwarden CLI） | 正規の配布物に悪性コードが混入した | 外部のバイナリ・CLI を CI で使わない。Node.js 標準機能だけで動く |
| 自動化用のアカウントや開発者のアカウントの乗っ取り（2026年12月5日 HashiCorp、12月15日 Bex、12月16日に報じられた Redis。セキュリティ企業の調査） | 正規のアカウントの名義で、秘密情報を集める処理がワークフローや検査のスクリプトに仕込まれた。公開されている実行の記録（ログ）が持ち出しに使われた例もあった | 秘密情報を持たないので、記録に出るものがない。ワークフローは読み取りだけ。検査のスクリプトとワークフローを変える PR は、運用者が差分を読んで確認の一文を書かないと通らない。自動化用のアカウントを使わない |
| 偽の変更の提案（PR）による、取り込む前の自動処理のねらい撃ち（2026年12月18〜19日。セキュリティ企業の調査） | 多数の公開リポジトリへ PR が送られ、取り込む前の検査の中で秘密情報を取り出そうとした | 外部からの PR は、運用者が実行を許可するまで検査を動かさない設定。検査は読み取りの権限だけで、秘密情報を渡さない |
| AI のエージェントに追加する「スキル」の偽物（2026年12月21日公表。公開の一覧 skills.sh の上位が、約9,100件の偽のスキルで埋まった。セキュリティ企業 JFrog の調査） | 入れた直後に、同梱のプログラムを AI に実行させ、Windows の端末から保存したパスワードなどを盗む | このリポジトリの作業では、外部のスキル・プラグインを入れない（AGENTS.md 19）。スキルのファイルやフォルダが混ざったら `check-repo.mjs` が拒否する。人気や導入数を、安全の根拠にしない |

## このサイトの多層防御（まとめ）

1. **持たない**：サーバー・ログイン・フォーム・APIキー・秘密情報・閲覧者データを持たない
2. **AIを自動処理に入れない**：自動取得は決まったプログラムだけ
3. **書き込ませない**：自動更新は `contents: read`。AI は2ファイルへの PR だけ
4. **検査で止める**：範囲・個人情報・コミット情報・形式・断定表現・リンク先・見えない文字・更新履歴の整合を CI が検査し、失敗したら公開しない。PR の検査は **main 側のスクリプト**で行うため、PR でスクリプトを書き換えてもすり抜けられない
5. **失敗したら前回を残す**：取得・検査の失敗時は公開を止める
6. **画面で実行させない**：表示はすべて `textContent`、CSP で外部通信・インラインスクリプトを禁止（Trusted Types も必須）。外部への通信の例外は、地球儀のページ（index.html）が地震の分野を開いているあいだだけ USGS の地震の公開データ（earthquake.usgs.gov の1か所）を読む `site/js/quake-live.js` だけ。CSP の connect-src でその1か所に限り、応答は大きさ・時間・形を検査し、組み立て時と同じ決まり（`site/js/quake-core.js`）で変換、リンクは USGS の地震のページの形だけ、Cookie・リファラーは送らない。`scripts/check-repo.mjs` が CSP の一字一句を検査する。なお CSP は meta 要素で書いているため、frame-ancestors（ほかのサイトの枠の中に表示させない指定）は仕様上効かない。GitHub Pages では応答ヘッダーを足せないので、枠に入れられることへの対策はこのサイトでは持たない（ログインや送信する入力欄が無いため、枠に重ねて押させる手口で失うものは小さい）
7. **ほかのサイトに埋め込ませない**：各ページが最初に読む `site/js/theme.js` で、ほかのサイトの中に表示されたら中身を隠し、直接開くよう案内する
8. **人が最後に決める**：書く者と監査する者を分け、運用者がマージする
9. **相手に迷惑をかけない**：定時の公開は毎時だが、情報源ごとに、相手が更新する頻度に合わせて取りに行く間隔を決め（1〜24時間）、前回から変わっていなければ中身を受け取らない（ETag・If-Modified-Since）、同じホストへは2秒以上あけ、失敗が続けば間隔を広げる（ほかに main の更新時・手動実行時のみ全部を1回ずつ）、AI の調査もアクセス回数を制限（`ops/SCHEDULE.md`）

## 運用で気をつけること（要点）

この節には、運用を続けるために必要な決まりだけを書く。攻撃の手がかりになる具体的な弱点・回避の方法・設定の穴は、公開されるリポジトリや表のページに書かない（2026-11-20 運用者の決定。下の「書き方の決まり」）。

- 文言の検査（断定表現など）は補助の仕掛け。人のレビューを省かない
- 外部（フォーク）からの PR は「実行前に承認」を使い、運用者が差分を読んでから実行・取り込みをする
- 公開ページには、ログイン・入力・送信の機能を置かない
- 外部から取得した文字は文字としてだけ表示し、リンクは許可した公式URLの形に限る（この方針は変えない）
- 閲覧者の通信がどこへ届くかは、説明ページのプライバシーの節に書く

## 書き方の決まり（攻撃の手がかりを書かない）

- 公開されるもの（このリポジトリの全ファイル・サイトの全ページ・PR・Issue・コミットのメッセージ）には、まだ塞いでいない弱点、検査をすり抜ける方法、設定の穴、内部の手順の抜け道を書かない
- 書いてよいのは、運用に必要な決まり（何をする・何をしない）と、すでに対応を終えた事例の要点だけ
- 気づいた弱点は、運用者だけが見られる場所（AI 専用フォルダの非公開の記録など）に書いて運用者に知らせる
- AI・bot が運用を引き継ぐときも、この決まりに従う（AGENTS.md の「攻撃の手がかりを書かない」）

## 参考資料

- Cloud Security Alliance, "Comment and Control: When a GitHub Issue Steals CI Secrets"（2026年8月）https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-coding-agent-ci-prompt-injection-202608/
- Cloud Security Alliance, "prt-scan: GitHub Actions Supply Chain Campaign"（2026年4月）https://labs.cloudsecurityalliance.org/research/csa-research-note-github-actions-prt-scan-supply-chain-2026/
- DEV Community, "GitHub Actions supply chain in 2026"（tj-actions、Trivy、Bitwarden ほかのまとめ）https://dev.to/alejandxr/github-actions-supply-chain-in-2026-tj-actions-trivy-bitwarden-and-the-year-the-bots-showed-up-239n
- "Popular GitHub Action Tags Redirected to Imposter Commit"（2026年5月）https://blog.rankiteo.com/git1779179198-github-cyber-attack-may-2026/
- Wiz, "The Pwn Request Reckoning: What Still Works Against GitHub Actions"（2026年10月26日）https://www.wiz.io/blog/github-actions-security-pwn-request-reckoning
- GitHub Changelog, "pull_request_target blocked by default December 2"（2026年11月2日。11月9日・16日の試験停止）https://github.blog/changelog/2026-11-02-pull_request_target-blocked-by-default-december-2/
- GitHub Changelog, "Workflow execution protections in GitHub Actions generally available"（2026年9月17日、10月21日に施行日を12月2日へ更新）https://github.blog/changelog/2026-09-17-workflow-execution-protections-in-github-actions-generally-available/
- GitHub Changelog, "Actions pull_request_target and environment branch protections changes"（2025年11月7日、12月8日施行）https://github.blog/changelog/2025-11-07-actions-pull_request_target-and-environment-branch-protections-changes/
- GitHub Changelog, "GitHub Actions policy now supports blocking and SHA pinning actions"（2025年8月）https://github.blog/changelog/2025-08-15-github-actions-policy-now-supports-blocking-and-sha-pinning-actions/

## 悪用防止（このサイトの情報を、攻撃する側に使わせないために）

脅威モデル：クラッカーなどが、このサイトに集まった「悪用が確認された脆弱性」「各国の相談窓口」などの情報を、攻撃対象の選定・なりすまし・詐欺に使おうとする。または、このサイト自体を改ざんして閲覧者をだまそうとする。

| 対策 | 内容 |
|------|------|
| 載せる情報を絞る | ITセキュリティは公的機関が公表済みで、対処方法が示されているもの（CISA KEV など）だけ。攻撃手順・攻撃コード・痕跡情報（IP・ハッシュ）・未公開/未修正の脆弱性・被害組織のシステム詳細は載せない |
| 機械的な検査 | `findAttackDetail()`（scripts/lib/safety.mjs）が、手動掲載の文とリンク集に IP アドレス・ハッシュ値・コマンド・攻撃コードや攻撃手順を示す語が入ると CI を止める |
| リンク先の制限 | 許可リスト（allowed-sources.json）にある公的機関・学術誌だけ。攻撃コードの置き場になりうるサイト（コード共有サイト・エクスプロイト集など）は載せられない |
| 対処への誘導 | セキュリティの各項目の下に「該当製品を使っている人は公式情報に従って更新・対処」と表示し、攻撃のやり方は載せないことを明示 |
| なりすまし対策 | 「このサイトが個人情報・パスワード・お金を求めることはない」と画面と説明ページで明示。公式リンクにはドメインを表示し、偽サイトとの見分けを助ける |
| 改ざん対策 | main への変更は運用者の承認つき PR のみ、CI（範囲・内容・形式・同梱ライブラリの SHA-256・CSP・Trusted Types）、ワークフローは SHA 固定・権限なし |
| 連絡窓口 | `/.well-known/security.txt`（GitHub の非公開の脆弱性報告フォームを案内。個人の連絡先は載せない） |
| 緊急停止 | `ops/AI-PAUSE` で AI・bot の PR を一括停止（ops/INCIDENT.md） |

限界：公表済みの情報は、もともと誰でも見られる。このサイトは「より見つけやすくする」だけで新しい攻撃能力は与えないが、ゼロにはできない。そのため、件数を絞り、各項目を「対処」とセットで見せる設計にしている。
