import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { spawn, execFileSync } from 'node:child_process';
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
  statSync,
  readdirSync,
  unlinkSync,
  renameSync,
} from 'node:fs';
import { resolve, dirname, basename, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i;
const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.obsidian',
  '.cache',
  'AppData',
  'Windows',
  '$RECYCLE.BIN',
  'Program Files',
  'Program Files (x86)',
]);

function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function makeSlug(input, fallback) {
  let slug = (input || '').trim() || fallback;
  slug = slug
    .toLowerCase()
    .replace(/[^a-z0-9\-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || fallback;
}

export function loadSections() {
  try {
    const list = JSON.parse(readFileSync('src/data/sections.json', 'utf8'));
    if (Array.isArray(list) && list.length) return list;
  } catch {}
  return [{ slug: 'blog', name: '博客' }];
}

export function splitFrontmatter(text) {
  const m = text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { data: {}, body: text };
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const mm = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!mm) continue;
    let v = mm[2].trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    data[mm[1]] = v;
  }
  return { data, body: text.slice(m[0].length) };
}

export function safeFileName(name) {
  const ext = extname(name);
  const stem = name.slice(0, name.length - ext.length);
  let s = stem
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!s) s = 'image';
  return s + ext.toLowerCase();
}

function searchDir(root, targetBase, budget) {
  const stack = [root];
  const target = targetBase.toLowerCase();
  while (stack.length) {
    const d = stack.pop();
    let entries;
    try {
      entries = readdirSync(d, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const e of entries) {
      if (budget.left-- <= 0) return null;
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) stack.push(join(d, e.name));
      } else if (e.isFile() && e.name.toLowerCase() === target) {
        return join(d, e.name);
      }
    }
  }
  return null;
}

export function findImage(name, startDir) {
  const raw = name.replace(/\\/g, '/');
  const direct = resolve(startDir, raw);
  if (isFile(direct)) return direct;
  const base = basename(raw);
  if (!IMAGE_EXT.test(base)) return null;
  const budget = { left: 40000 };
  let dir = startDir;
  for (let level = 0; level < 5; level++) {
    const found = searchDir(dir, base, budget);
    if (found) return found;
    if (budget.left <= 0) break;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

let ffmpegOk;
export function hasFfmpeg() {
  if (ffmpegOk !== undefined) return ffmpegOk;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    ffmpegOk = true;
  } catch {
    ffmpegOk = false;
  }
  return ffmpegOk;
}

export function compressImage(file) {
  const ext = extname(file).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) return false;
  if (!hasFfmpeg()) return false;
  const out = file + '.tmp' + ext;
  const args = [
    '-y',
    '-nostdin',
    '-loglevel',
    'error',
    '-i',
    file,
    '-vf',
    "scale='min(1600,iw)':-2",
  ];
  if (ext === '.jpg' || ext === '.jpeg') args.push('-q:v', '3');
  else if (ext === '.png') args.push('-compression_level', '9');
  args.push(out);
  try {
    execFileSync('ffmpeg', args, { stdio: 'ignore' });
    if (statSync(out).size < statSync(file).size) {
      unlinkSync(file);
      renameSync(out, file);
      return true;
    }
    unlinkSync(out);
  } catch {
    try {
      unlinkSync(out);
    } catch {}
  }
  return false;
}

export function convertObsidian(text, sourceDir, slug) {
  const copied = [];
  const missing = [];
  const seen = new Map();

  let out = text.replace(/%%[\s\S]*?%%/g, '');

  out = out.replace(
    /!\[\[([^\]]+?\.(?:png|jpe?g|gif|webp|svg|bmp|avif))(?:\|([^\]]+))?\]\]/gi,
    (full, rawName, size) => {
      const name = rawName.trim();
      const found = findImage(name, sourceDir);
      if (!found) {
        if (!missing.includes(name)) missing.push(name);
        return full;
      }
      let src;
      if (seen.has(found)) {
        src = seen.get(found);
      } else {
        const destDir = join('public', 'images', slug);
        mkdirSync(destDir, { recursive: true });
        const safe = safeFileName(basename(found));
        const dest = join(destDir, safe);
        if (!existsSync(dest)) {
          copyFileSync(found, dest);
          compressImage(dest);
        }
        src = `/images/${slug}/${encodeURIComponent(safe)}`;
        seen.set(found, src);
        copied.push(`${basename(found)} -> ${dest}`);
      }

      let alt = basename(found, extname(found));
      let attrs = '';
      const s = (size || '').trim();
      if (/^\d+$/.test(s)) {
        attrs = ` width="${s}"`;
      } else if (/^\d+x\d+$/.test(s)) {
        const [w, h] = s.split('x');
        attrs = ` width="${w}" height="${h}"`;
      } else if (s) {
        alt = s;
      }
      return `<img src="${src}" alt="${alt}"${attrs} />`;
    }
  );

  out = out.replace(/!\[\[([^\]]+)\]\]/g, '[[$1]]');
  out = out.replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_full, target, alias) => {
      if (alias) return alias;
      const t = target.split(/[\\/]/).pop();
      return t.replace(/\.md$/i, '');
    }
  );
  out = out.replace(/==([^=]+)==/g, '<mark>$1</mark>');
  out = out.replace(/^>\s*\[![^\]]+\][+-]?\s*/gm, '> ');
  out = out.replace(/[ \t]*\^[A-Za-z0-9-]+[ \t]*$/gm, '');

  return { text: out, copied, missing };
}

function normalizeDate(v) {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  if (!v) return today;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return today;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function writeArticle({ title, description, date, category, slug, body }) {
  const target = `src/content/${category}/${slug}.md`;
  if (existsSync(target)) throw new Error(`目标已存在：${target}，请换个文件名。`);
  mkdirSync(dirname(target), { recursive: true });
  const fm = ['---', `title: ${JSON.stringify(title)}`];
  if (description) fm.push(`description: ${JSON.stringify(description)}`);
  fm.push(`pubDate: ${date}`, '---', '', '');
  writeFileSync(target, fm.join('\n') + (body ? body.trim() + '\n' : ''), 'utf8');
  return target;
}

function openInEditor(file) {
  if (process.platform === 'win32') {
    spawn('cmd', ['/c', 'start', '', file], { detached: true, stdio: 'ignore' }).unref();
  } else if (process.platform === 'darwin') {
    spawn('open', [file], { detached: true, stdio: 'ignore' }).unref();
  } else {
    spawn('xdg-open', [file], { detached: true, stdio: 'ignore' }).unref();
  }
}

function startDevPreview() {
  const url = 'http://localhost:4321';
  if (process.platform === 'win32') {
    spawn('start "" cmd /k "npm run dev -- --open"', {
      shell: true,
      detached: true,
      stdio: 'ignore',
    }).unref();
  } else {
    spawn('npm', ['run', 'dev', '--', '--open'], {
      detached: true,
      stdio: 'ignore',
    }).unref();
  }
  console.log(`\n✓ 已在新窗口启动本地预览：${url}`);
  console.log('  在浏览器里确认效果，回到这里按回车即可发布；预览窗口用完关掉即可。');
}

async function main() {
  if (!existsSync('astro.config.mjs')) {
    console.error('✗ 请在项目根目录（含 astro.config.mjs）运行本脚本。');
    process.exit(1);
  }

  const rl = createInterface({ input: stdin, output: stdout });
  const args = process.argv.slice(2);
  let mode = args.includes('--import') ? 'import' : '';
  const rest = args.filter((a) => a !== '--import');

  if (!mode) {
    const ans = (
      await rl.question('要做什么？  1) 直接写新文章   2) 从 Obsidian 导入  （默认 1）: ')
    ).trim();
    mode = ans === '2' ? 'import' : 'write';
  }

  let title = '';
  let description = '';
  let date = normalizeDate();
  let body = '';
  let sourceDir = '';
  let preCat = '';

  if (mode === 'import') {
    let source = rest.join(' ').trim();
    if (!source) {
      source = (await rl.question('Obsidian 文章路径（可直接把文件拖进来）: ')).trim();
    }
    source = source.replace(/^["']|["']$/g, '').trim();
    if (!existsSync(source)) {
      console.error(`✗ 找不到文件：${source}`);
      rl.close();
      process.exit(1);
    }
    const raw = readFileSync(source, 'utf8');
    const parsed = splitFrontmatter(raw);
    body = parsed.body;
    sourceDir = dirname(resolve(source));
    const baseName = basename(source, extname(source));

    title = (parsed.data.title || '').trim();
    if (!title) {
      const h1 = body.match(/^#\s+(.+)$/m);
      if (h1) title = h1[1].trim();
    }
    if (!title) title = baseName;
    body = body.replace(
      new RegExp('^#\\s+' + escapeRegExp(title) + '\\s*$\\r?\\n', 'm'),
      ''
    );

    description = (parsed.data.description || parsed.data.summary || '').trim();
    date = normalizeDate(parsed.data.pubDate || parsed.data.date || parsed.data.created);
    preCat = (parsed.data.category || parsed.data.section || '').trim();

    if (process.stdin.isTTY) {
      const t = (await rl.question(`标题（回车用「${title}」）: `)).trim();
      if (t) title = t;
      const dHint = description ? `（回车保留「${description}」）` : '（可留空）';
      const d = (await rl.question(`简介${dHint}: `)).trim();
      if (d) description = d;
    }
  } else {
    title = (await rl.question('标题: ')).trim();
    if (!title) {
      console.error('✗ 标题不能为空。');
      rl.close();
      process.exit(1);
    }
    description = (await rl.question('简介（可留空）: ')).trim();
  }

  const sections = loadSections();
  const hint = sections.map((s) => `${s.slug}=${s.name}`).join(' / ');
  let category = '';
  const preHit = sections.find((s) => s.slug === preCat || s.name === preCat);
  if (preHit) category = preHit.slug;
  while (!category) {
    const ans = (await rl.question(`栏目（${hint}，回车 blog）: `)).trim() || 'blog';
    const hit = sections.find((s) => s.slug === ans || s.name === ans);
    if (hit) {
      category = hit.slug;
    } else {
      console.error(
        `✗ 没有「${ans}」这个栏目，可选：${sections.map((s) => s.slug).join(' / ')}`
      );
    }
  }

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const defSlug = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  const inSlug = (
    await rl.question(`文件名/网址（英文或拼音，回车用 ${defSlug}）: `)
  ).trim();
  rl.close();
  const slug = makeSlug(inSlug, defSlug);

  let copied = [];
  let missing = [];
  if (mode === 'import') {
    const r = convertObsidian(body, sourceDir, slug);
    body = r.text;
    copied = r.copied;
    missing = r.missing;
  }

  let target;
  try {
    target = writeArticle({ title, description, date, category, slug, body });
  } catch (err) {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  }

  console.log(`\n✓ 已创建：${target}`);
  if (copied.length) {
    console.log('  已复制图片：');
    for (const c of copied) console.log('   - ' + c);
  }
  if (missing.length) {
    console.log(`  ⚠ 未找到图片（请手动放到 public/images/${slug}/ 并修正引用）：`);
    for (const m of missing) console.log('   - ' + m);
  }

  if (!stdin.isTTY) {
    console.log('（非交互环境，跳过打开编辑器和发布。确认正文后运行 npm run publish。）');
    return;
  }

  console.log('  已用默认程序打开，写/检查正文即可。');
  openInEditor(target);

  const rl2 = createInterface({ input: stdin, output: stdout });
  const step = (
    await rl2.question(
      '\n写完保存后按回车。先本地预览看看吗？  y) 预览后再发布   n) 直接发布  （默认 y）: '
    )
  ).trim().toLowerCase();

  if (step !== 'n' && step !== 'no') {
    startDevPreview();
    await rl2.question(
      '\n在浏览器里检查效果，确认没问题后按回车发布上线（Ctrl+C 可先不发布）...'
    );
  }
  rl2.close();

  console.log('');
  const { run } = await import('./publish.mjs');
  await run({ postHint: target });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();
