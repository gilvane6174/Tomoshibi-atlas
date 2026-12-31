// リポジトリ全体の「安全の前提」が崩れていないかを機械的に確認する（CIで実行）。
// 1. CODEOWNERS の仮のユーザー名が置き換わっているか（置き換え忘れるとコードオーナーの承認が効かない）
// 2. ワークフロー：外部の処理（uses）がコミットSHAで固定されているか、危険な起動条件・秘密情報・
//    run 内への ${{ }} 埋め込み（スクリプト注入の入口）が無いか、権限が既定で空になっているか
// 3. 依存パッケージを使っていないか（package.json に依存・インストール時スクリプトが無いか、ロックファイルが無いか）
// 4. サーバー側で動くファイル（PHP など）や実行ファイルが入っていないか（このサイトは静的ファイルだけ）
// 5. 画面の HTML：CSP（外部読み込み・インライン実行の禁止）が保たれているか、インラインのスクリプトや on〜= 属性が無いか
// 6. 同梱ライブラリが、確認済みの中身から変わっていないか（SHA-256）
// （7〜11 は、それぞれの所に説明）
// 12. 目に見えない文字が、どのファイルにも入っていないか
// 13. 文字列をプログラムとして動かす書き方が増えていないか
// 使い方: node scripts/check-repo.mjs     ※ 1 だけを一時的に見逃す確認用： TA_ALLOW_PLACEHOLDER=1
import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { resolve, join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { DATA_ROOT as ROOT, readCode, isAllowedUrl, isDirectoryUrl, isAnimalUrl } from './lib/safety.mjs';

const errors = [];
const read = (rel) => readFileSync(resolve(ROOT, rel), 'utf8');

// 1. CODEOWNERS
if (read('.github/CODEOWNERS').includes('OWNER_GITHUB_USERNAME') && process.env.TA_ALLOW_PLACEHOLDER !== '1')
  errors.push('.github/CODEOWNERS の @OWNER_GITHUB_USERNAME を運用者の GitHub ユーザー名に置き換えてください（docs/GITHUB-SETTINGS.md 1章）');

// 2. ワークフロー
// 運用者が公式のリリースで確かめた、外部の処理（action）と固定のSHAの組（版はコメントの値。更新は1つずつ確かめてから）
const KNOWN_ACTION_PINS = new Set([
  'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1', // v7.0.1
  'actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce', // v7.2.0（2026-12-02 公開。2026-12-19 公式のタグで確認）
  'actions/upload-pages-artifact@184611a949513b20f61dfa428290541c8711cfdf', // v5.0.1（2026-12-27 公式のタグで確認）
  'actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346', // v5.0.1
  'github/codeql-action/init@536ab0cf61cdc964bbc218ac93b5274e7c297b2c', // v4.39.7（2026-12-14 公開。2026-12-27 公式のタグで確認）
  'github/codeql-action/analyze@536ab0cf61cdc964bbc218ac93b5274e7c297b2c', // v4.39.7（同上）
]);
const WF = '.github/workflows';
// 置いてよいワークフロー（知らない自動処理が紛れ込まないように、名前を決めておく。足すときは、中身を確かめてからここにも足す）
const KNOWN_WORKFLOWS = new Set(['codeql.yml', 'deploy.yml', 'keepalive.yml', 'link-check.yml', 'patrol.yml', 'scope-guard.yml', 'validate.yml']);
// 自動の更新を続けるための keepalive.yml だけは actions: write を持つ（2026-12-26 運用者の決定）。
// その代わり、中身を一字一句（SHA-256）で決めておく。1文字でも違えば止める。変えるときは、中身を確かめてからこの値も直す
const KEEPALIVE = { name: 'keepalive.yml', sha: 'a9cde02f0ce187bd5d1d032ffa480f90b3c6c467d901b801775986aff844a6fb' };
const isKeepalive = (name, text) => name === KEEPALIVE.name && createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex') === KEEPALIVE.sha;
for (const name of readdirSync(resolve(ROOT, WF))) {
  const rel = `${WF}/${name}`;
  if (!/\.ya?ml$/.test(name)) {
    errors.push(`${rel}: ワークフロー以外のファイルは置かない`);
    continue;
  }
  if (!KNOWN_WORKFLOWS.has(name)) errors.push(`${rel}: 決めていないワークフロー（scripts/check-repo.mjs の KNOWN_WORKFLOWS）`);
  const text = read(rel);
  const lines = text.split('\n');
  if (!/^permissions:\s*\{\}\s*$/m.test(text)) errors.push(`${rel}: 先頭で permissions: {} （既定の権限なし）にする`);
  const noComments = lines.map((l) => l.replace(/\s#.*$|^\s*#.*$/, '')).join('\n');
  // pull_request_target は scope-guard.yml だけに許す（PR のコードを取り出さず、変更ファイルの一覧だけを読む検査）
  const isGuard = name === 'scope-guard.yml';
  for (const bad of ['pull_request_target', 'workflow_run', 'issue_comment', 'repository_dispatch', 'pull_request_review_comment', 'discussion_comment'])
    if (!(isGuard && bad === 'pull_request_target') && new RegExp(`\\b${bad}\\b`).test(noComments)) errors.push(`${rel}: 危険な起動条件 ${bad} は使わない`);
  if (isGuard) {
    if (/^\s*ref:/m.test(noComments) || /head\.sha|merge_commit_sha|refs\/pull/.test(noComments)) errors.push(`${rel}: PR 側のコードを取り出さない（ref: などを書かない）`);
    if (/npm|npx|yarn|pnpm/.test(noComments)) errors.push(`${rel}: パッケージを入れたり実行したりしない`);
    if (!/run: node scripts\/scope-guard\.mjs\s*$/m.test(noComments) || (noComments.match(/\brun:/g) || []).length !== 1) errors.push(`${rel}: 実行してよいのは node scripts/scope-guard.mjs だけ`);
    if (/write/.test(noComments.replace(/#.*$/gm, ''))) errors.push(`${rel}: 書き込み権限は与えない`);
  }
  // PR 側のコード（working-directory: pr）は、main 側の検査がすべて成功したときだけ実行する（validate.yml）
  if (/always\(\)|cancelled\(\)|failure\(\)|continue-on-error:\s*true/.test(noComments)) errors.push(`${rel}: always()・cancelled()・failure()・continue-on-error は使わない（検査の失敗後に処理を続けない）`);
  {
    const steps = noComments.split(/\n(?=\s*- (?:name|uses|run):)/);
    for (const st of steps) if (/working-directory:\s*pr\b/.test(st) && !/run:\s*node\s+\.\.\/trusted\//.test(st) && !/\bif:\s*\$\{\{\s*success\(\)\s*\}\}/.test(st)) errors.push(`${rel}: PR 側のコードを実行する手順には if: \${{ success() }} を付ける`);
  }
  // push での起動は main だけに限る（乗っ取られたアカウントが別のブランチに置いたワークフローを、push で動かされないように。
  // 2026年10月の GhostAction の再発では、どのブランチへの push でも動くワークフローが仕込まれた）
  {
    // 起動条件を1行で書く省略形（on: push、on: [push, …]、on: { push: … }）や、引用符つきの "push": は使わない（検査のため、ブロックの形だけにする）
    const onLine = noComments.match(/^["']?on["']?[ \t]*:[ \t]*(\S.*)$/m);
    if (onLine) errors.push(`${rel}: on: は1行で書かず、次の行から起動条件を1つずつ書く（${onLine[1].trim()}）`);
    if (/^[ \t]+["']push["'][ \t]*:/m.test(noComments) || /^[ \t]+push[ \t]*:[ \t]*\S/m.test(noComments)) errors.push(`${rel}: push: は「push:」だけを書き、次の行で branches: [main] を指定する`);
    if (/^[ \t]*-[ \t]*["']?push["']?[ \t]*$/m.test(noComments)) errors.push(`${rel}: 起動条件を「- push」の並べ方で書かない`);
    // on: のブロックを字下げで読み、push の書き方を確かめる（字下げの幅は2でも4でも同じに扱う）
    const ls = noComments.split('\n');
    const onIdx = ls.findIndex((l) => /^["']?on["']?[ \t]*:[ \t]*$/.test(l));
    if (onIdx >= 0) {
      const ind = (l) => l.search(/\S/);
      const block = [];
      for (let i = onIdx + 1; i < ls.length; i++) {
        if (!ls[i].trim()) continue;
        if (ind(ls[i]) === 0) break;
        block.push(ls[i]);
      }
      if (block.some((l) => /\t/.test(l.slice(0, ind(l))))) errors.push(`${rel}: on: のブロックの字下げにタブを使わない`);
      const child = block.length ? ind(block[0]) : 0;
      const pi = block.findIndex((l) => ind(l) === child && /^["']?push["']?[ \t]*:/.test(l.trim()));
      if (pi >= 0) {
        if (block[pi].trim() !== 'push:') errors.push(`${rel}: push: は「push:」だけを書き、次の行で branches: [main] を指定する`);
        const kids = [];
        for (let i = pi + 1; i < block.length && ind(block[i]) > child; i++) kids.push(block[i]);
        const gi = kids.length ? ind(kids[0]) : -1;
        const keys = kids.filter((l) => ind(l) === gi).map((l) => l.trim());
        const branchesOk = keys.filter((k) => /^branches[ \t]*:[ \t]*\[[ \t]*main[ \t]*\]$/.test(k)).length === 1;
        const others = keys.filter((k) => !/^branches[ \t]*:/.test(k) && !/^paths[ \t]*:[ \t]*$/.test(k));
        if (!branchesOk || others.length || keys.some((k) => /^branches[ \t]*:/.test(k) && !/^branches[ \t]*:[ \t]*\[[ \t]*main[ \t]*\]$/.test(k)))
          errors.push(`${rel}: push での起動は branches: [main] だけにする（タグ・ほかのブランチ・除外の指定で動かさない。paths の指定だけは可）`);
      }
      // push の書き方の抜け道（並べ方・別の場所での push）を見逃さないよう、push の行以外に push という語があれば止める
      block.forEach((l, i) => {
        if (i !== pi && /\bpush\b/.test(l)) errors.push(`${rel}: on: の中の push は「push:」の形だけで書く（${l.trim()}）`);
      });
    } else if (/\bpush\b/.test(noComments.split('\njobs:')[0]) && !onLine) errors.push(`${rel}: on: の形を読み取れない（push の起動条件を確かめられない）`);
  }
  if (/\bsecrets\./.test(text)) errors.push(`${rel}: secrets（秘密情報）は使わない設計`);
  const keepalive = isKeepalive(name, text);
  if (name === KEEPALIVE.name && !keepalive) errors.push(`${rel}: 中身が、決めたものと違う（scripts/check-repo.mjs の KEEPALIVE）`);
  if ((keepalive ? /write-all|contents:\s*write|pull-requests:\s*write/ : /write-all|contents:\s*write|pull-requests:\s*write|actions:\s*write/).test(text)) errors.push(`${rel}: リポジトリへの書き込み権限は与えない`);
  // 書き込みの権限は、決まったワークフローの決まった種類だけを許す（許可する方を書く方式。2026-11 のセキュリティ確認の指摘）
  //   codeql.yml：security-events（検査結果の登録）／deploy.yml：pages・id-token（GitHub Pages への公開）／keepalive.yml：actions（中身が決めたとおりのときだけ）
  // 書き方の抜け道（"packages": write、{ packages: write }、"write" と値を引用符で囲む、\u0077rite のようなエスケープ、アンカー）を通さないよう、
  // write という語が出てくる行は、すべて「種類: write」の1行1つの形で、かつ許可した種類でなければならない（それ以外の書き方は形を問わず止める）
  const WRITE_OK = { 'codeql.yml': ['security-events'], 'deploy.yml': ['pages', 'id-token'], ...(keepalive ? { 'keepalive.yml': ['actions'] } : {}) };
  const wfName = rel.split('/').pop();
  if (/\\(?:u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|x[0-9a-fA-F]{2})/.test(noComments)) errors.push(`${rel}: ワークフローに \\u・\\x などのエスケープを書かない（権限などの検査をすり抜けられるため）`);
  noComments.split('\n').forEach((line, i) => {
    if (!/\bwrite\b/i.test(line)) return;
    const m = line.match(/^\s*([a-z-]+)\s*:\s*write\s*$/);
    if (!m) errors.push(`${rel}:${i + 1}: 書き込みの権限は「種類: write」の形で1行に1つだけ書く（引用符・{ }・アンカーなどの書き方は使わない）`);
    else if (!(WRITE_OK[wfName] || []).includes(m[1])) errors.push(`${rel}:${i + 1}: 書き込みの権限「${m[1]}: write」は許可していない（許可：${JSON.stringify(WRITE_OK)}）`);
  });
  let runIndent = -1;
  lines.forEach((line, i) => {
    const at = `${rel}:${i + 1}`;
    if (/\{\s*uses:/.test(line)) errors.push(`${at}: uses は1行1つの通常の書き方にする（検査のため）`);
    const u = line.match(/^\s*-?\s*["']?uses["']?:\s*["']?([^\s#"']+)/);
    if (u && !/^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(u[1]) && !u[1].startsWith('./')) errors.push(`${at}: uses は40桁のコミットSHAで固定する（${u[1]}）`);
    // 固定したSHAが、運用者が公式のリリースの画面で確かめたものか（なりすましのコミット対策。2026-11 の「SHA固定の抜け道」：
    // フォークにしかないコミットでも、元のリポジトリの名前＋SHAで呼び出せてしまう）。SHA を変えるときは、
    // 公式のリポジトリの Releases でタグとSHAが一致することを確かめてから、下の一覧（KNOWN_ACTION_PINS）も同時に直す
    if (u && /@[0-9a-f]{40}$/.test(u[1]) && !KNOWN_ACTION_PINS.has(u[1])) errors.push(`${at}: 確かめていない外部の処理（${u[1]}）。公式のリリースでSHAを確かめ、scripts/check-repo.mjs の KNOWN_ACTION_PINS に足す`);
    if (/persist-credentials:\s*true/.test(line)) errors.push(`${at}: persist-credentials は false にする`);
    // run: ブロックの中に ${{ }} を書かない（値は env: で渡す）
    const indent = line.search(/\S/);
    if (runIndent >= 0 && indent >= 0 && indent <= runIndent) runIndent = -1;
    const r = line.match(/^(\s*)-?\s*run:\s*(.*)$/);
    if (r) {
      if (r[2].includes('${{')) errors.push(`${at}: run の中に \${{ }} を書かない（env: で渡す）`);
      runIndent = r[1].length;
    } else if (runIndent >= 0 && line.includes('${{')) errors.push(`${at}: run の中に \${{ }} を書かない（env: で渡す）`);
  });
}

// 3. 依存パッケージ
const pkg = JSON.parse(read('package.json'));
for (const k of ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies'])
  if (pkg[k] && Object.keys(pkg[k]).length) errors.push(`package.json: ${k} は使わない（外部パッケージなしの設計）`);
for (const k of Object.keys(pkg.scripts || {}))
  if (/^(pre|post)?(install|prepare|prepublish|pack)$/.test(k)) errors.push(`package.json: インストール時に動くスクリプト ${k} は置かない`);
for (const f of ['package-lock.json', 'npm-shrinkwrap.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', '.npmrc'])
  if (existsSync(resolve(ROOT, f))) errors.push(`${f}: 外部パッケージを使わないので置かない`);

// 4. サーバー側で動くファイル・実行ファイル
const SERVER_EXT = new Set(['.php', '.phtml', '.php3', '.php4', '.php5', '.php7', '.php8', '.phar', '.inc', '.asp', '.aspx', '.ashx', '.jsp', '.jspx', '.cgi', '.pl', '.py', '.rb', '.sh', '.bash', '.ps1', '.bat', '.cmd', '.exe', '.dll', '.so', '.dylib', '.jar', '.war', '.wasm', '.htaccess', '.htpasswd', '.shtml']);
const SERVER_NAMES = new Set(['.htaccess', '.htpasswd', 'web.config', '.user.ini', 'php.ini', 'Dockerfile']);
const ALLOWED_OUTSIDE_SITE = new Set(['.githooks/pre-commit']);
// ネイティブ拡張・インストール時に動く仕組み（2026-10 の testmetest ワーム：binding.gyp・.node・.napi_cache を悪用。JFrog の調査）
const NATIVE_NAMES = new Set(['binding.gyp', '.napi_cache', '.npmrc', '.yarnrc', '.yarnrc.yml']);
const NATIVE_EXT = new Set(['.node', '.gyp', '.gypi']);
// .github/ の直下に置いてよいもの（それ以外のファイル、たとえば同じワームの .github/init.js は置かない）
const GITHUB_ROOT_ALLOWED = new Set(['CODEOWNERS', 'dependabot.yml', 'pull_request_template.md']);
// 開発ツールの自動実行設定（エディタやAIツールが開いただけで命令を実行しうるもの）は置かない。
// 2026年のサプライチェーン攻撃（Mini Shai-Hulud）は .claude/ や .vscode/ に自動実行の設定を仕込んで広がった。
// AI のコーディングツールに読ませる設定・指示のファイル（MCP サーバーの設定や、AI への指示書を仕込まれる手口がある。
// 2026年10月のワームは、AI のツールに MCP サーバーの設定を書き込んで居座った）。このリポジトリでは AGENTS.md だけを使う
const AI_CONFIG_NAMES = new Set(['.mcp.json', 'mcp.json', 'claude.md', 'claude.local.md', 'gemini.md', '.cursorrules', '.windsurfrules', '.clinerules', '.aider.conf.yml', 'copilot-instructions.md', 'skill.md', 'skills-lock.json', 'agents.override.md']);
const TOOL_DIRS = new Set(['.claude', '.vscode', '.idea', '.cursor', '.devcontainer', '.husky', '.windsurf', '.gemini', '.codex', '.continue', '.zed', '.kiro', '.amazonq', '.roo', '.clinerules', '.mcp.json', '.cursorrules', '.windsurfrules', 'CLAUDE.md', 'GEMINI.md', '.agents', '.agent', '.skills', '.opencode', '.cline']);
function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules', '_site'].includes(name)) continue;
    // 名前の判定は大文字小文字を区別しない（大文字小文字を区別しない端末では大文字と小文字だけが違う名前も同じフォルダとして動くため）
    if ([...TOOL_DIRS].some((d) => d.toLowerCase() === name.toLowerCase())) {
      errors.push(`${relative(ROOT, join(dir, name)) || name}: 開発ツール・AIツールの設定はリポジトリに置かない（自動実行の設定を仕込まれるおそれ）`);
      continue;
    }
    const full = join(dir, name);
    const rel = relative(ROOT, full).split('\\').join('/');
    const st = lstatSync(full);
    if (AI_CONFIG_NAMES.has(name.toLowerCase())) {
      errors.push(`${rel}: AI のツールの設定・指示のファイルは置かない（AI への指示は AGENTS.md だけ。MCP サーバーの設定などを仕込まれるおそれ）`);
      continue;
    }
    // ネイティブ拡張・パッケージ設定の名前は、ファイルでもフォルダでも置かない（.napi_cache などはフォルダとしても使われうる）
    if (NATIVE_NAMES.has(name.toLowerCase()) || NATIVE_EXT.has(extname(name).toLowerCase())) {
      errors.push(`${rel}: ネイティブ拡張・パッケージ設定のファイル・フォルダは置かない（インストール時に命令を実行させる手口に使われる）`);
      continue;
    }
    // 候補の追加ツール（scripts/add-candidates.mjs）が途中で止まった印・書きかけのファイル：中途半端なデータのまま PR・公開しない
    if (name === '.add-candidates-pending.json' || name.endsWith('.tmp-add-candidates')) {
      errors.push(`${rel}: 候補の追加が途中で止まっています。「node scripts/add-candidates.mjs --restore」で元に戻してから進めてください`);
      continue;
    }
    if (st.isSymbolicLink()) errors.push(`${rel}: シンボリックリンクは置かない`);
    else if (st.isDirectory()) walk(full);
    else {
      if (SERVER_NAMES.has(name) || SERVER_EXT.has(extname(name).toLowerCase())) errors.push(`${rel}: サーバー側で動くファイル・実行ファイルは置かない（静的サイト）`);
      if (/^\.github\/[^/]+$/.test(rel) && !GITHUB_ROOT_ALLOWED.has(name)) errors.push(`${rel}: .github/ の直下には決まったファイル（${[...GITHUB_ROOT_ALLOWED].join('・')}）以外を置かない`);
      if ((st.mode & 0o111) && !ALLOWED_OUTSIDE_SITE.has(rel)) errors.push(`${rel}: 実行権限を付けない`);
    }
  }
}
walk(ROOT);

// 5. 画面の HTML
const LIVE_QUAKE_CSP = "connect-src 'self' https://earthquake.usgs.gov";
const REQUIRED_CSP = ["default-src 'none'", "script-src 'self'", "base-uri 'none'", "form-action 'none'", "object-src 'none'", "require-trusted-types-for 'script'"];
for (const name of readdirSync(resolve(ROOT, 'site')).filter((n) => n.endsWith('.html'))) {
  const rel = `site/${name}`;
  const html = read(rel);
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  if (!csp) errors.push(`${rel}: CSP の meta が無い`);
  else {
    // 外部への通信の例外は、地球儀のページ（index.html）から USGS の地震の公開データを読む1か所だけ（site/js/quake-live.js）
    let policy = csp[1];
    // （認めるのは、この一字一句と完全に一致するときだけ。ほかのページ・ほかの書き方は下の検査で止める）
    if (name === 'index.html') policy = policy.replace(LIVE_QUAKE_CSP + ';', "connect-src 'self';");
    for (const d of REQUIRED_CSP) if (!policy.includes(d)) errors.push(`${rel}: CSP に ${d} が無い`);
    if (/unsafe-inline|unsafe-eval|unsafe-hashes|\bhttps?:|\*/.test(policy)) errors.push(`${rel}: CSP に外部読み込み・インライン実行の許可を入れない`);
    if (!/connect-src 'self';/.test(policy)) errors.push(`${rel}: CSP の connect-src は 'self' だけにする（例外は index.html の USGS の1か所）`);
  }
  // 閉じタグの書き方の揺れ（</script >・</SCRIPT foo>）も拾う。開始タグの数と一致しなければ止める
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)];
  if (scripts.length !== (html.match(/<script\b/gi) || []).length) errors.push(`${rel}: script タグの開始と終了が対応していない`);
  for (const m of scripts) {
    const attrs = m[1];
    const isData = /type="application\/ld\+json"/.test(attrs);
    if (!isData && !/\bsrc="(?:js|vendor)\/[\w.-]+\.js"/.test(attrs)) errors.push(`${rel}: 自サイトの js/・vendor/ 以外のスクリプトは読み込まない`);
    if (!isData && m[2].trim()) errors.push(`${rel}: インラインのスクリプトは書かない`);
  }
  if (/\son[a-z]+\s*=/i.test(stripScripts(html))) errors.push(`${rel}: onclick= などのイベント属性は使わない`);
  if (/<(?:iframe|embed|object|form)\b/i.test(html)) errors.push(`${rel}: iframe / embed / object / form は使わない`);
  if (/(?:src|href)="http:/i.test(html)) errors.push(`${rel}: http:// のリンク・読み込みは使わない`);
}

// 5.1 吉岡美術館（site/museum/ の下の展示。2026-12-12 追加）：トップの階層と同じ安全の決まりを、下の階層のページとスクリプトにも当てる。
//     外部への通信・外部の読み込み・外部リンクは無し（SVG の名前空間の宣言だけは除く）。
//     例外は、入口（museum/index）に置く、運用者の応援チップ・個人サイト・note のリンクだけ（allowed-sources.json の pageLinks に、URL とページの両方が完全一致で書いてあるもの）
{
  const MUSEUM = 'site/museum';
  const files = [];
  const walkMu = (dir) => {
    for (const name of readdirSync(resolve(ROOT, dir))) {
      const rel = `${dir}/${name}`;
      if (lstatSync(resolve(ROOT, rel)).isDirectory()) walkMu(rel);
      else files.push(rel);
    }
  };
  if (existsSync(resolve(ROOT, MUSEUM))) walkMu(MUSEUM);
  const noNs = (t) => t.replace(/xmlns(?::\w+)?="http:\/\/www\.w3\.org\/[^"]*"/g, '').replace(/'http:\/\/www\.w3\.org\/2000\/svg'/g, '');
  const pageLinks = readCode('scripts/allowed-sources.json').pageLinks || [];
  // 許可したリンク（<a href="…"> の形で、URL が完全に一致するもの）だけを取り除いてから、残りに外部の URL が無いかを調べる
  const noAllowed = (t, rel) => pageLinks.filter((l) => (l.pages || []).includes(rel.slice('site/'.length))).reduce((s, l) => s.replaceAll(`<a href="${l.url}" `, '<a '), t);
  for (const rel of files) {
    if (!/\.(html|js|css)$/.test(rel)) { errors.push(`${rel}: 美術館に置けるのは html・js・css だけ`); continue; }
    const text = read(rel);
    if (/https?:\/\//i.test(noAllowed(noNs(text), rel).replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, ''))) errors.push(`${rel}: 美術館のファイルに外部の URL を書かない`);
    if (/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|innerHTML|outerHTML|insertAdjacentHTML|eval)\b/.test(rel.endsWith('.js') ? text.replace(/\/\/.*$/gm, '') : '')) errors.push(`${rel}: 美術館のスクリプトでは、通信・保存・HTML の文字列の挿入・eval を使わない`);
    if (!rel.endsWith('.html')) continue;
    const csp = text.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
    if (!csp) errors.push(`${rel}: CSP の meta が無い`);
    else {
      for (const d of REQUIRED_CSP) if (!csp[1].includes(d)) errors.push(`${rel}: CSP に ${d} が無い`);
      if (/unsafe-inline|unsafe-eval|unsafe-hashes|\bhttps?:|\*/.test(csp[1])) errors.push(`${rel}: CSP に外部読み込み・インライン実行の許可を入れない`);
      if (!/connect-src 'self';/.test(csp[1])) errors.push(`${rel}: CSP の connect-src は 'self' だけにする`);
    }
    const scripts = [...text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)];
    if (scripts.length !== (text.match(/<script\b/gi) || []).length) errors.push(`${rel}: script タグの開始と終了が対応していない`);
    for (const m of scripts) {
      if (!/\bsrc="(?:\.\.\/)*(?:js\/)?[\w.-]+\.js"/.test(m[1])) errors.push(`${rel}: 自サイトの .js 以外のスクリプトは読み込まない`);
      if (m[2].trim()) errors.push(`${rel}: インラインのスクリプトは書かない`);
    }
    if (/\son[a-z]+\s*=/i.test(stripScripts(text))) errors.push(`${rel}: onclick= などのイベント属性は使わない`);
    if (/<(?:iframe|embed|object|form)\b/i.test(text)) errors.push(`${rel}: iframe / embed / object / form は使わない`);
    if (/\b(?:href|src|action|formaction|poster|srcset)\s*=\s*["']?\s*(?:\/\/|javascript:|vbscript:|data:)/i.test(text)) errors.push(`${rel}: スキームを省いたリンクや javascript:・data: のリンクは使わない`);
  }
}

// script の中身を取り除いた HTML（イベント属性の検査用。表示や書き出しには使わない）。取り除いた結果に新しく script が現れても残らないよう、変わらなくなるまで繰り返す
function stripScripts(html) {
  let prev, t = html;
  do { prev = t; t = t.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, ''); } while (t !== prev);
  return t;
}

// 5.5 説明ページ・画面のプログラムに直接書いた外部リンク：許可リスト（公的機関などのドメイン）か、
//     scripts/allowed-sources.json の pageLinks に完全一致で書いた URL（置いてよいページも一致）だけ。
//     許可リストは main 側（信頼できる側）のものを使う（PR で許可リストとリンクを同時に足して通すことはできない）
{
  const pageLinks = readCode('scripts/allowed-sources.json').pageLinks || [];
  const okLink = (url, page) => isAllowedUrl(url) || isDirectoryUrl(url) || isAnimalUrl(url) || pageLinks.some((l) => l.url === url && (l.pages || []).includes(page));
  // 文字参照（&#x2F; など）を元の文字に戻してから、引用符の種類や属性に関係なく、HTML の中のすべての http(s) の URL を調べる
  const decode = (h) =>
    h
      .replace(/&#x([0-9a-f]+);?/gi, (_, x) => String.fromCodePoint(parseInt(x, 16)))
      .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&colon;/gi, ':')
      .replace(/&sol;/gi, '/')
      .replace(/&period;/gi, '.')
      .replace(/&amp;/gi, '&');
  for (const name of readdirSync(resolve(ROOT, 'site')).filter((n) => n.endsWith('.html'))) {
    // CSP の meta（上の 5. で一字一句検査済み）は、リンクではないので除いてから調べる
    const html = decode(read(`site/${name}`)).replace(/<meta http-equiv="Content-Security-Policy" content="[^"]*">/, '');
    for (const m of html.matchAll(/https?:\/\/[^\s"'<>()]+/gi)) {
      const url = m[0].replace(/[.,、。）)]+$/, '');
      if (url === 'https://schema.org') continue; // 構造化データの書式の宣言（リンクではない）
      if (!okLink(url, name)) errors.push(`site/${name}: 許可リストに無い外部リンク（${url}）。公的機関などは scripts/allowed-sources.json の許可リスト、それ以外は pageLinks に置くページと一緒に登録する`);
    }
    // スキームを省いた外部リンク（//example.com）や、javascript:・vbscript:・data: のリンクを置かない
    if (/\b(?:href|src|action|formaction|poster|srcset)\s*=\s*["']?\s*(?:\/\/|javascript:|vbscript:|data:)/i.test(html)) errors.push(`site/${name}: スキームを省いたリンク（//…）や javascript:・data: のリンクは使わない`);
  }
  for (const name of readdirSync(resolve(ROOT, 'site/js')).filter((n) => n.endsWith('.js'))) {
    const js = read(`site/js/${name}`);
    // 引用符の種類や書き方に関係なく、プログラムの中のすべての http(s) の URL を調べる（SVG の名前空間の宣言だけは除く）
    for (const m of js.matchAll(/https?:\/\/[^\s'"`)\\]+/gi)) {
      if (m[0] === 'http://www.w3.org/2000/svg') continue;
      if (!okLink(m[0], `js/${name}`)) errors.push(`site/js/${name}: 許可リストに無い外部リンク（${m[0]}）`);
    }
    // 文字のエスケープや、つなぎ合わせで URL を組み立てて検査を逃れる書き方を置かない
    // 許可した URL を取り除いたあとに「://」や、URL の部品になる文字列が残っていれば、組み立てとみなして止める
    // （'https' + '://' + …、'http' + 's:' + '//…'、`${'https'}://` などの書き方を、正しい URL の一覧と照合できないため）
    const rest = js.replace(/https?:\/\/[^\s'"`)\\]+/gi, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (/:\s*\/\/|:\\\/\\\/|['"`]\s*\/\/[^'"`\s]|['"`]\s*:\s*\/|['"`](?:https?:?|ttps?:?)['"`]\s*[+,\]]|[+,\[]\s*['"`](?:https?:?|ttps?:?)['"`]|\$\{\s*['"`](?:https?:?|ttps?:?)['"`]|\\u00?2[fF]|\\x2[fF]|\\u00?3[aA]|\\x3[aA]|atob\s*\(|String\.raw|decodeURI/i.test(rest))
      errors.push(`site/js/${name}: URL を文字のエスケープ・つなぎ合わせ・符号化で組み立てない（検査を逃れる書き方）`);
  }
}

// 6. 同梱ライブラリの中身（更新するときは中身を確認してから、ここの値も更新する）
const VENDOR = {
  'site/vendor/d3-array.min.js': '80aa70d0cd17dabddf6d056494ea17926a45a69da8b7850220aace331bad671d',
  'site/vendor/d3-geo.min.js': '23e574f1e8d4716d622bce45356a379b66a277162b145f5f147e4c8daefb73d2',
};
for (const [rel, hash] of Object.entries(VENDOR)) {
  const got = createHash('sha256').update(readFileSync(resolve(ROOT, rel))).digest('hex');
  if (got !== hash) errors.push(`${rel}: 確認済みの中身から変わっている（SHA-256 不一致）`);
}
for (const name of readdirSync(resolve(ROOT, 'site/vendor')))
  if (name.endsWith('.js') && !VENDOR[`site/vendor/${name}`]) errors.push(`site/vendor/${name}: 未確認のライブラリ`);

// 7. AI の名前・署名を残さない（コメント・文書・ページ。2026-12-15 運用者の決定）
//    ツールの設定ファイル名の一覧（上の TOOL_FILES など）は対象外。この検査自体に名前が残らないよう、語を分けて書く
const AI_TRACE = new RegExp('(Chat' + 'GPT|G' + 'PT|Cl' + 'aude|Gr' + 'ok|Gem' + 'ini|Co' + 'pilot|Perp' + 'lexity)\\s*(\u658e|dots|\u7d2c|\u7384|の(指摘|提案|レビュー|確認|案|助言|意見|作業))|' + '\u658e（|' + 'ミ' + 'ューズ|Co-' + 'Authored-By|Gener' + 'ated with (Cl' + 'aude|Chat' + 'GPT)', 'i');
const TEXT_EXT = /\.(mjs|js|json|html|css|md|txt|yml|yaml|svg)$/;
function walkText(dir) {
  for (const name of readdirSync(resolve(ROOT, dir))) {
    if (['node_modules', '_site', '.git'].includes(name)) continue;
    const rel = dir === '.' ? name : `${dir}/${name}`;
    const st = lstatSync(resolve(ROOT, rel));
    if (st.isDirectory()) { walkText(rel); continue; }
    if (!TEXT_EXT.test(name) || /song-audio-\d+\.js$/.test(name)) continue;
    const m = readFileSync(resolve(ROOT, rel), 'utf8').match(AI_TRACE);
    if (m) errors.push(`${rel}: AI の名前・署名を書かない（「${m[0]}」）。「レビューでの指摘」などに言い換える`);
  }
}
walkText('.');

// 8. 英単語のページのデータ（site/js/ew-NN.js）は [番号, 英単語, 日本語の意味] だけ（2026-12-15。レビューでの指摘を受けて強めた）
//    ・ファイルは ew-01〜ew-11 がそろい、どれも「説明の1行コメント＋決まった2行＋配列」の形だけ（ほかの文やコードを入れない）
//    ・意味には日本語の文字がある（略語などで英語と同じ表記のときは可）。【】の注記や「侮蔑」の注記がある語は出さない
//    ・english-words.html／.en.html が11ファイルを全部読み込んでいる
{
  const names = readdirSync(resolve(ROOT, 'site/js')).filter((n) => /^ew-\d\d\.js$/.test(n)).sort();
  const want = Array.from({ length: 11 }, (_, i) => `ew-${String(i + 1).padStart(2, '0')}.js`);
  // 英単語のページがまだ無い段階（ページを足す前の変更だけを当てたとき）は、データのファイルも無くてよい
  const ewPage = existsSync(resolve(ROOT, 'site/english-words.html')) || existsSync(resolve(ROOT, 'site/english-words.en.html'));
  if ((ewPage || names.length) && JSON.stringify(names) !== JSON.stringify(want)) errors.push(`site/js: 英単語のデータは ew-01〜ew-11 の11ファイル（いま：${names.join(', ') || 'なし'}）`);
  for (const page of ['site/english-words.html', 'site/english-words.en.html']) {
    if (!existsSync(resolve(ROOT, page))) continue;
    const html = readFileSync(resolve(ROOT, page), 'utf8');
    for (const n of want) if (!html.includes(`<script src="js/${n}" defer></script>`)) errors.push(`${page}: js/${n} を読み込んでいない`);
  }
  for (const name of names) {
    const rel = `site/js/${name}`, lv = name.slice(3, 5);
    const text = readFileSync(resolve(ROOT, rel), 'utf8');
    const m = text.match(new RegExp(`^// [^\\n]*\\nself\\.EW_LV = self\\.EW_LV \\|\\| \\{\\};\\nself\\.EW_LV\\["${lv}"\\] = (\\[[\\s\\S]*\\]);\\n$`));
    if (!m) { errors.push(`${rel}: 決まった形（説明の1行・2行の宣言・配列）以外の内容がある`); continue; }
    let rows = null;
    try { rows = JSON.parse(m[1]); } catch { errors.push(`${rel}: データを読み取れない`); continue; }
    if (!rows.length) errors.push(`${rel}: 単語が1つもない`);
    rows.forEach((r, i) => {
      const ok = Array.isArray(r) && r.length === 3 && r[0] === i + 1 && typeof r[1] === 'string' && typeof r[2] === 'string'
        && /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’\- .,/()~]*$/.test(r[1]) && r[1].length <= 40 && r[2].length >= 1 && r[2].length <= 60
        && (/[぀-ヿ一-鿿]/.test(r[2]) || r[2] === r[1])
        && !/https?:|www\.|@|<|>|【|侮蔑/.test(r[1] + r[2]);
      if (!ok) errors.push(`${rel}: ${i + 1}件目が [番号, 英単語, 日本語の意味] の形になっていない、または出さない注記がある（${JSON.stringify(r).slice(0, 60)}）`);
    });
  }
}

// 9. 学び直しのことば（情報・セキュリティ／心理学）のデータ（site/js/sw-it-NN.js・sw-ps-NN.js）は [番号, 用語, 説明] だけ（2026-12-16）
//    ・決まったファイルがそろい、どれも「説明の1行コメント＋決まった2行＋配列」の形だけ
//    ・用語と説明には日本語の文字があり、URL・メールアドレス・【】の注記を入れない。画面には textContent で入れる
//    ・it-words／psychology-words のページ（日本語・英語）が、それぞれのファイルを全部読み込んでいる
{
  const SETS = { it: { v: 'SW_IT', keys: ['01', '02', '03', '04', '05', '07', '08', '09', '10'], page: 'it-words' }, ps: { v: 'SW_PS', keys: ['01', '02', '03', '04', '05', '06'], page: 'psychology-words' } };
  const have = readdirSync(resolve(ROOT, 'site/js')).filter((n) => /^sw-(it|ps)-\d\d\.js$/.test(n)).sort();
  for (const [k, s] of Object.entries(SETS)) {
    const want = s.keys.map((n) => `sw-${k}-${n}.js`);
    const got = have.filter((n) => n.startsWith(`sw-${k}-`));
    const pages = [`site/${s.page}.html`, `site/${s.page}.en.html`].filter((p) => existsSync(resolve(ROOT, p)));
    if ((pages.length || got.length) && JSON.stringify(got) !== JSON.stringify(want)) errors.push(`site/js: ${s.page} のデータは ${want.join(', ')}（いま：${got.join(', ') || 'なし'}）`);
    for (const page of pages) {
      const html = readFileSync(resolve(ROOT, page), 'utf8');
      for (const n of want) if (!html.includes(`<script src="js/${n}" defer></script>`)) errors.push(`${page}: js/${n} を読み込んでいない`);
    }
    for (const name of got) {
      const rel = `site/js/${name}`, key = name.slice(6, 8);
      const text = readFileSync(resolve(ROOT, rel), 'utf8');
      const m = text.match(new RegExp(`^// [^\\n]*\\nself\\.${s.v} = self\\.${s.v} \\|\\| \\{\\};\\nself\\.${s.v}\\["${key}"\\] = (\\[[\\s\\S]*\\]);\\n$`));
      if (!m) { errors.push(`${rel}: 決まった形（説明の1行・2行の宣言・配列）以外の内容がある`); continue; }
      let rows = null;
      try { rows = JSON.parse(m[1]); } catch { errors.push(`${rel}: データを読み取れない`); continue; }
      if (!rows.length) errors.push(`${rel}: 用語が1つもない`);
      rows.forEach((r, i) => {
        const ok = Array.isArray(r) && r.length === 3 && r[0] === i + 1 && typeof r[1] === 'string' && typeof r[2] === 'string'
          && r[1].length >= 1 && r[1].length <= 60 && r[2].length >= 4 && r[2].length <= 200
          && /[぀-ヿ一-鿿]/.test(r[2]) && !/https?:|www\.|@|【/.test(r[1] + r[2]);
        if (!ok) errors.push(`${rel}: ${i + 1}件目が [番号, 用語, 説明] の形になっていない、または入れない文字がある（${JSON.stringify(r).slice(0, 60)}）`);
      });
    }
  }
}

// 10. サイトのスクリプト（site/js。用語・単語のデータファイルは除く）に、HTML の文字列の挿入・文字列からのコード実行・保存の仕組みを入れない（2026-12-17）
//     CSP（trusted-types 'none'）でも止まるが、ここで先に見つけて、うっかり入れたまま公開しないようにする
{
  const DANGER = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval|localStorage|sessionStorage|indexedDB|document\.cookie)\b|\bnew Function\b|\bset(?:Timeout|Interval)\(\s*['"`]/;
  for (const name of readdirSync(resolve(ROOT, 'site/js'))) {
    if (!name.endsWith('.js') || /^(?:sw-(?:it|ps)|ew)-\d\d\.js$/.test(name)) continue;
    const code = readFileSync(resolve(ROOT, 'site/js', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const m = code.match(DANGER);
    if (m) errors.push(`site/js/${name}: 「${m[0]}」を使わない（HTML の文字列の挿入・文字列からのコード実行・ブラウザへの保存）`);
  }
}

// 11. 公開するページ・画面のプログラム・見た目（site/ の下）に、制作の作業の回や版の名前（「G回」「第4版」など）を残さない（2026-12-17）
//     作業の進め方が公開物から読み取れないようにする。用語・単語のデータと、君の音の音声データは対象外
{
  const ROUND = /(?<![A-Za-z0-9])[A-Q][0-9]?回|第[0-9]+版/;
  const walkSite = (dir) => {
    for (const name of readdirSync(resolve(ROOT, dir))) {
      const rel = `${dir}/${name}`;
      const st = lstatSync(resolve(ROOT, rel));
      if (st.isDirectory()) { walkSite(rel); continue; }
      if (!/\.(?:html|js|css)$/.test(name) || /^(?:sw-(?:it|ps)|ew)-\d\d\.js$/.test(name) || /song-audio-\d+\.js$/.test(name)) continue;
      const m = readFileSync(resolve(ROOT, rel), 'utf8').match(ROUND);
      if (m) errors.push(`${rel}: 制作の作業の回・版の名前（「${m[0]}」）を公開物に残さない。コメントなら消す`);
    }
  };
  walkSite('site');
}

// 12. リポジトリの全部の文字のファイル（プログラム・ページ・文書・設定）に、目に見えない文字を入れない（2026-12-30）
//     見えない文字にプログラムを隠す手口（GlassWorm など）は、差分を目で見ても空白にしか見えないため、機械で探す
//     データの中の文は validate-data.mjs も調べる。使ってよいのは、ページの改行を防ぐ U+2060 が1つずつのときだけ
//     プログラムの中で文字そのものを扱うときは、\u で始まる書き方にする
// 13. プログラムに、文字列をプログラムとして動かす書き方を増やさない（2026-12-30）
//     隠した文字を動かすには、この書き方が要る。今ある正当な所（テストと組み立て）は、数を決めておく。増やすときは、中身を確かめてから数を直す
{
  const HIDDEN = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\u115F\u1160\u3164\uFFA0\u2800\u2028\u2029\u034F\u180B-\u180F\uFE00-\uFE0F\u{E0100}-\u{E01EF}]+/gu;
  const RUNS_TEXT = /\beval\s*\(|,\s*eval\s*\)|['"`]eval['"`]|=\s*eval\b|\bFunction\s*\(|\bnew\s+Function\b|\bnode:vm\b|\bvm\s*\.\s*\w|\bset(?:Timeout|Interval)\s*\(\s*['"`]|\bimport\s*\(\s*(?!['"](?:\.{1,2}\/|node:))/g;
  const RUNS_OK = { 'scripts/test.mjs': 4, 'scripts/build.mjs': 1 };
  const PICTURES = new Set(['site/og-image.png', 'site/og-museum.png']);
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const walkAll = (dir) => {
    for (const name of readdirSync(resolve(ROOT, dir))) {
      if (!dir && ['node_modules', '_site', '.git'].includes(name)) continue;
      const rel = dir ? `${dir}/${name}` : name;
      const st = lstatSync(resolve(ROOT, rel));
      if (st.isDirectory()) { walkAll(rel); continue; }
      if (!st.isFile() || PICTURES.has(rel)) continue;
      let text;
      try { text = decoder.decode(readFileSync(resolve(ROOT, rel))); } catch { errors.push(`${rel}: 文字のファイル（UTF-8）として読めない`); continue; }
      for (const m of text.matchAll(HIDDEN)) {
        const run = m[0].replace(/[\t\n\r]/g, '');
        if (!run || (run === '\u2060' && /^site\/.*\.html$/.test(rel))) continue;
        const codes = [...new Set([...run].map((c) => 'U+' + c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')))].slice(0, 4).join('・');
        errors.push(`${rel}: ${text.slice(0, m.index).split('\n').length}行目に、目に見えない文字が${[...run].length}個ある（${codes}）。中身を確かめるまで取り込まない`);
        break;
      }
      if (!/\.(?:js|mjs|cjs|html)$/.test(name) && !rel.startsWith('.githooks/')) continue;
      const found = [...text.matchAll(RUNS_TEXT)], ok = RUNS_OK[rel] ?? 0;
      if (found.length > ok) errors.push(`${rel}: 文字列をプログラムとして動かす書き方が、決めた数（${ok}）より多い（${found.length}）。例：${text.slice(0, found.at(-1).index).split('\n').length}行目「${found.at(-1)[0].trim()}」`);
    }
  };
  walkAll('');
}

if (errors.length) {
  console.error(`repo check 失敗: ${errors.length}件`);
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('repo check OK');
