# GitHub 側で運用者が手動で行う設定

ファイル側の安全設計は、ここの設定とあわせて働く。設定を変えたとき、別のアカウントや場所へ移したときは、上から順に確かめる。
（画面の項目名は GitHub の更新で変わることがある。見つからない場合は近い名前の項目を探す）

この文書には、必要な設定の一覧だけを書く。設定のあとの試し方や、過去の経緯は、運用者の控え（公開しない）に置く（2026-12-30。書き方の決まりは [SECURITY-DESIGN.md](SECURITY-DESIGN.md)）。

## 0. アカウント

- 2要素認証（2FA）を有効にする。**パスキーかセキュリティキーを推奨**
- 月1回、Settings の Applications（連携アプリ）・Developer settings（トークン）・SSH and GPG keys・Sessions を見て、覚えのないもの・使っていないものが無いか確かめる。侵害の疑いがあれば、消す前に [ops/INCIDENT.md](../ops/INCIDENT.md) を読む
- Settings → Emails →「Keep my email addresses private」と「Block command line pushes that expose my email」を有効にし、コミットには GitHub が用意する noreply アドレスを使う
- 手元の `git config user.email` は noreply アドレス、`user.name` は GitHub のユーザー名にする（本名を入れない。CI が拒否する）
- プロフィールの「Name」は、筆名（Yutaka Yoshioka または 吉岡有隆）か空欄にする。GitHub がマージのときに作るコミットに、この名前が入って公開される（`scripts/check-history.mjs` が確かめる）

## 1. リポジトリ作成

- 専用のリポジトリ `Tomoshibi-atlas` を使う（ほかのプロジェクトと混ぜない）
- 無料プランで GitHub Pages を使う場合は **Public** が必要。中身に秘密情報が無いことを、公開の前に確かめる
- `.github/CODEOWNERS` は `@gilvane6174` に設定済み。別のアカウントで運用する場合は置き換える

## 2. Actions の権限

Settings → Actions → General

- Actions permissions：**GitHub が作成した Action のみ**を許可する（`actions/*` だけを使っている）
- 「Require actions to be pinned to a full-length commit SHA」：**有効**
- Workflow permissions：**読み取りのみ**（Read repository contents and packages permissions。要る権限は、ワークフローごとに中で決めている）
- 「Allow GitHub Actions to create and approve pull requests」：**オフ**
- Fork pull request workflows：**Require approval for all external contributors**（外部の人の PR は、運用者が承認してから実行）

自分で動くワークフローのうち、公開・検査のほかの2つ：

- `patrol.yml`（公開サイトの見回り。1日1回。読み取りだけ）
- `keepalive.yml`（自動の更新を続ける。月2回）。**ただ1つ、Actions の操作（actions: write）の権限を持つ例外**。ファイルの読み書きはできず、中身は `scripts/check-repo.mjs` が確かめる。くわしくは [KEEPALIVE.md](KEEPALIVE.md)

月のまとめ（`scripts/check-monthly.mjs`）は、見直しの時期（`scripts/check-upkeep.mjs`）もまとめて知らせる。

## 2.5 リポジトリ変数

Settings → Secrets and variables → Actions → **Variables**（Secrets ではない。このサイトは秘密情報を使わない）

| 名前 | 中身 |
|------|------|
| `MAINTAINER_LOGIN` | 運用者の GitHub ユーザー名。PR の範囲の検査に使う（未登録なら、すべての PR が失敗する） |
| `AI_ACCOUNT_LOGINS` | AI 用アカウントを作ったときだけ。複数ならカンマ区切り |
| `OWNER_PR_CHECK` | 6.2 を確かめたあとに `verified-null` |
| `SITE_URL` | 公開しているサイトの URL。毎時の公開に必須 |
| `GOOGLE_SITE_VERIFICATION`・`BING_SITE_VERIFICATION` | 任意。[SEARCH.md](SEARCH.md) |

## 2.6 Issue・コメント

- Discussions・Wiki・Projects は、使わないならオフ
- Issue は誤り報告の受付に使う。AI・bot が Issue をきっかけに自動で動く仕組みは作らない（[ops/INJECTION-DEFENSE.md](../ops/INJECTION-DEFENSE.md)）
- 荒らしが来たら Settings → Moderation options → Interaction limits で一時的に制限する

## 3. GitHub Pages

- Settings → Pages → Source：**GitHub Actions**
- Settings → Environments → `github-pages` → Deployment branches：**main のみ**

## 4. main ブランチの保護（Rulesets）

ルールセットを2つに分ける。検査を省略できる例外は作らない。

**(A) `main-checks`**（対象：`main`、Active、**Bypass list は空**）

- Restrict deletions、Block force pushes
- Require status checks to pass：`validate` と `scope-guard`。「Require branches to be up to date before merging」も有効

**(B) `main-review`**（対象：`main`、Active）

- Require a pull request before merging：Required approvals 1、Require review from Code Owners、Dismiss stale pull request approvals when new commits are pushed
- Bypass list：**運用者（Repository admin）だけ、「For pull requests only」**。自分の PR は自分で承認できないため、承認だけを省略できるようにする。検査は (A) で必須のまま
- AI 用アカウントは Bypass に入れない

## 4.5 AI 用アカウントが触れるブランチ（Rulesets）

AI 用アカウントを作ったときに設定する。名前は `only-owner-outside-curated`。

- 対象：Include all branches、Exclude by pattern `curated/**` と `dependabot/**`
- Rules：Restrict creations、Restrict updates、Restrict deletions、Block force pushes
- Bypass list：運用者だけ
- 運用者の作業は `curated/` 以外の名前のブランチで行う（`curated/` の PR は、だれが作っても2ファイルだけの検査になる）

## 5. セキュリティ機能

Settings → Security（Code security）

- Private vulnerability reporting：**有効**（SECURITY.md と `/.well-known/security.txt` の連絡先）
- Secret scanning と Push protection：**有効**
- Dependabot alerts / security updates：**有効**
- Code scanning：**有効**。`.github/workflows/codeql.yml` を使う「Advanced」の設定にし、「Default setup」は使わない（二重に動くため）

## 6. AI 運用者のアカウントとトークン

AI に自動で push や PR の作成をさせるときだけ要る。**AI に運用者のアカウントやトークンを使わせない。**

- AI 専用のアカウントを別に作る。名前・プロフィールに個人情報を入れない。2FA を有効にする
- 権限は、このリポジトリの Contents と Pull requests だけ。Workflows・Actions・Administration・Secrets・Pages・Environments は付けない
- トークンは fine-grained だけ（classic は作らない）。有効期限は30〜90日。AI の設定画面にだけ入力し、チャット・ファイル・Issue には貼らない
- 使わなくなったら、トークンを失効させ、メンバーから外す
- 監査だけをする AI は、さらに別のアカウントで **Read 権限のみ**

## 6.1 AI アカウントは「読み取り」権限＋フォークからの PR にする（推奨）

AI アカウントにはリポジトリの Read だけを与え、AI は自分のフォークで作業して PR を出す。この場合、4.5 の `curated/**` への push の許可は要らない。

どの方法でも、**AI の PR の「Files changed」に `data/curated/` の2ファイル以外があれば、検査の結果にかかわらずマージしない。**

AI が作ったプログラムの修正は、差分を文章で受け取り、運用者が読んで理解できたものだけを、自分の PR として出す（`node scripts/prepublish-check.mjs` を通してから）。

## 6.2 運用者の名義で動く AI の連携アプリ

連携アプリが運用者の代わりに動くと、その操作は運用者の名前で記録される。

- 連携アプリは、**普段は Tomoshibi-atlas を対象から外す**（Settings → Applications → Installed GitHub Apps → Repository access）。push を承認したときだけ対象に入れ、終わったら外す
- 使っていない連携アプリの許可は、月1回の点検で整理する
- PR は**運用者がブラウザで**作る。Files changed を読み、検査がすべて緑になってからマージする。PR を作ったあとにコミットが増えていたら、その差分を読み直す
- 変数 `OWNER_PR_CHECK` は、試験用の PR で判定を確かめてから設定する（`scripts/lib/owner-pr.mjs`）。設定するまでは、運用者の PR も範囲が制限される

## 6.5 同じアカウントで公開するページ

- 同じアカウントのほかの GitHub Pages のサイトも、信頼できるページだけにする

## 7. 公開の前と後

- `node scripts/prepublish-check.mjs` がすべて OK になる
- Actions の「Build and deploy」が成功したら、公開ページ・説明ページの「現在のデータの時点」・`.well-known/security.txt` を開いて確かめる
- ご意見フォーム（Google フォーム）は、「回答を1回に制限」がオフ、メールアドレスの収集はサイトの説明と同じになっているか確かめる
- 別の場所へ引っ越すときは [MOVING.md](MOVING.md)

## 8. 変更範囲の検査（scope-guard）を動かすための設定

GitHub は、公開リポジトリの `pull_request_target` を、2026年12月2日から既定で止めている。このリポジトリでは `.github/workflows/scope-guard.yml` だけがこの仕組みを使うので、このファイルだけを許可する。**PR の「Scope guard」が動かないときは、まずここを確かめる。**

1. リポジトリの **Settings → Actions → Policies** で、新しいポリシーを作る
2. 対象（target）を **`.github/workflows/scope-guard.yml` だけ**に絞る
3. イベントのルール（event rules）で `pull_request_target` を許可し、Active で保存する
4. ほかのワークフローには許可しない（`scripts/check-repo.mjs` も禁止している）

参考：GitHub Docs「Control workflow execution」「About Actions policies」。

## 9. ワークフローとタグの保護（推奨）

- Rulesets で、対象を **All branches** にしたルールを作り、「Restrict file paths」で `.github/workflows/**` の変更を運用者だけにする（料金プランで使える場合）
- **Tags（すべてのタグ）** にもルールを作り、作成・更新・削除を運用者だけにする

## 10. 運用者が「検査のプログラム」と「データ」を同時に変えるとき（2段階）

PR のデータは、**main 側（取り込み前）の検査プログラム**が調べる。新しい分野・印・許可ドメインを使うデータを、検査プログラムの更新と同じ PR に入れると、検査が失敗する（設計どおり）。迂回せず、2つに分ける。

1. **段階1**：検査プログラムの更新と、今の main の検査で通るデータだけの PR
2. **段階2**：段階1を取り込んだあとに、データの PR

どちらも、Validate と Scope guard がすべて緑になってから取り込む。失敗したらログで理由を読む。手元では `npm test`、`npm run validate`、`node scripts/check-repo.mjs`、`node scripts/check-privacy.mjs`、`npm run check:history` で確かめられる。

検査を迂回した取り込みはしない。サイトが壊れていて、ほかに直す方法がないときだけ、運用者が理由と検査の結果を PR に書いて行い、すぐに通常の状態へ戻す。

## リンク確認の通知

週1回のリンク安全確認（Link safety check）は、危険なリンクがあると「失敗」になる。

1. GitHub の Settings → Notifications → 「Actions」で、失敗したワークフローの通知を受け取る（失敗のときだけ）
2. 失敗したら、Actions → Link safety check → Summary の一覧を見る。危険は外すか差し替え、要確認はブラウザで開いて確かめる
3. 通知が来ない場合に備え、月に1回は Actions の画面で最新の結果を見る

## そのほか

- Node.js：CI は24系の最新版を毎回取得し、`scripts/lib/node-guard.mjs` が、修正前の版では処理を止める。止まったときは、最新版の配布待ちか、表の値の誤りを確かめる（公開中のサイトは前回の内容のまま残る）
- `robots.txt` と `security.txt` は、サイトのフォルダの中に置かれる。検索エンジンへのサイトマップの送信は Search Console から行う（[SEARCH.md](SEARCH.md)）
