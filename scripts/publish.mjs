import { execFileSync, execSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';

if (!existsSync('astro.config.mjs')) {
  console.error('✗ 请在项目根目录（含 astro.config.mjs）运行本脚本。');
  process.exit(1);
}

function unquote(v) {
  const s = v.trim();
  if (s.startsWith('"') && s.endsWith('"')) {
    try {
      return JSON.parse(s);
    } catch {
      return s.slice(1, -1);
    }
  }
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1);
  return s;
}

export function metaOf(file) {
  try {
    const text = readFileSync(file, 'utf8');
    const m = text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/);
    const fm = m ? m[1] : text;
    const pick = (key) => {
      const r = fm.match(new RegExp('^' + key + ':\\s*(.+)$', 'm'));
      return r ? unquote(r[1]) : '';
    };
    return { title: pick('title'), description: pick('description') };
  } catch {
    return { title: '', description: '' };
  }
}

export async function run(opts = {}) {
  const raw = execFileSync('git', [
    '-c',
    'core.quotePath=false',
    'status',
    '--porcelain',
    '-uall',
  ]).toString();
  const entries = raw
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const status = l.slice(0, 2);
      let path = l.slice(3);
      const arrow = path.indexOf(' -> ');
      if (arrow !== -1) path = path.slice(arrow + 4);
      path = path.replace(/^"|"$/g, '');
      return { status, path };
    });
  if (entries.length === 0) {
    console.log('没有需要发布的改动。');
    return;
  }

  console.log('将要发布的改动：');
  for (const e of entries) console.log('  ' + e.path);

  console.log('\n本地构建校验...');
  try {
    execSync('npm run build', { stdio: 'inherit' });
  } catch {
    console.error('\n✗ 构建失败，已中止，未提交。请先修复报错。');
    process.exit(1);
  }

  const postFiles = entries
    .filter(
      (e) =>
        !e.status.includes('D') &&
        /^src[\\/]content[\\/][^\\/]+[\\/].+\.md$/.test(e.path) &&
        existsSync(e.path)
    )
    .map((e) => e.path);

  const hint = opts.postHint && existsSync(opts.postHint) ? opts.postHint : null;
  const focus = hint || (postFiles.length === 1 ? postFiles[0] : null);

  let message;
  let body = '';
  if (focus) {
    const { title, description } = metaOf(focus);
    message = title ? `发布: ${title}` : `发布: ${basename(focus)}`;
    body = description;
  } else if (postFiles.length > 1) {
    message = `发布 ${postFiles.length} 篇文章`;
  } else {
    message = '更新站点';
  }

  if (stdin.isTTY) {
    const rl = createInterface({ input: stdin, output: stdout });
    const ans = (await rl.question(`\n提交信息「${message}」，确认提交并推送？(Y/n) `))
      .trim()
      .toLowerCase();
    rl.close();
    if (ans && ans !== 'y' && ans !== 'yes') {
      console.log('已取消。改动仍保留在本地。');
      return;
    }
  } else {
    console.log(`\n提交信息「${message}」（非交互环境，直接提交推送）`);
  }

  const full = body ? `${message}\n\n${body}\n` : `${message}\n`;
  const msgFile = join(tmpdir(), `commit-msg-${Date.now()}.txt`);
  writeFileSync(msgFile, full, 'utf8');
  try {
    execFileSync('git', ['add', '-A'], { stdio: 'inherit' });
    execFileSync('git', ['commit', '-F', msgFile], { stdio: 'inherit' });
  } catch {
    console.error('\n✗ 本地提交失败，未推送。');
    try {
      unlinkSync(msgFile);
    } catch {}
    process.exit(1);
  }
  try {
    unlinkSync(msgFile);
  } catch {}

  let pushed = false;
  for (let attempt = 1; attempt <= 2 && !pushed; attempt++) {
    try {
      execFileSync('git', ['push'], { stdio: 'inherit' });
      pushed = true;
    } catch {
      if (attempt === 1) {
        console.log('\n推送失败，2 秒后自动重试一次...');
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
      }
    }
  }
  if (!pushed) {
    console.error(
      '\n✗ 推送失败（多半是网络抖动）。提交已保存在本地，稍后运行  git push  重试即可。'
    );
    process.exit(1);
  }
  console.log('\n✓ 已推送。GitHub Actions 会自动构建部署，约 1 分钟后上线。');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await run();
