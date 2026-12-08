# tobewy 个人博客

这是一个用 [Astro](https://astro.build) 搭建的极简静态博客，文章用 Markdown 编写，托管在 GitHub Pages，域名 **https://tobewy.cn**。

写文章 = 新建一个 Markdown 文件 → 保存 → 推送。推送后 GitHub 会自动构建并上线，大约 1 分钟。

## 快速上手

| 我想… | 运行 |
|---|---|
| 写新文章，或从 Obsidian 导入 | `npm run new`（先选 `1` 直接写 / `2` 导入） |
| 手动改了 / 删了 / 移动了文章，想发布 | `npm run publish` |
| 本地看效果 | `npm run dev` |

详细步骤见下面各节。

---

## 一、目录结构（只需要认识这几个）

```
tobewy/
├── src/
│   ├── content/            ← 所有文章都在这里，按栏目分文件夹
│   │   ├── blog/           ← 「博客」栏目的文章
│   │   ├── weekly/         ← 「周刊」栏目的文章
│   │   └── technology/     ← 「技术」栏目的文章
│   ├── data/sections.json  ← 栏目清单（加栏目改这里）
│   ├── pages/              ← 页面模板（一般不用动）
│   └── layouts/Base.astro  ← 网站头部/导航/底部（改站名改这里）
├── public/                 ← 放图片、图标等静态文件
├── scripts/                ← 辅助脚本（new / import / publish）
├── astro.config.mjs        ← 站点配置
└── package.json            ← 项目依赖和命令
```

**记住一句话：文章就在 `src/content/<栏目>/` 里，一个 `.md` 文件 = 一篇文章。**

---

## 二、第一次使用（只需做一次）

打开「命令提示符」或 PowerShell，进入项目目录：

```
cd /d D:\tobewy
```

安装依赖（如果 `node_modules` 文件夹已存在，可跳过）：

```
npm install
```

> 需要电脑装有 Node.js 和 Git。本项目已在你的电脑配置好，重装系统后才需要重新安装。

---

## 三、本地预览（写的时候看效果）

```
cd /d D:\tobewy
npm run dev
```

然后浏览器打开 **http://localhost:4321** 就能看到网站。
看完后回到命令行按 `Ctrl + C` 停止。

---

## 四、写一篇新文章（推荐用脚本）

```
cd /d D:\tobewy
npm run new
```

运行后会先问你「要做什么」（1 直接写 / 2 从 Obsidian 导入，默认 1），选 1 后依次问你：

1. **标题** —— 文章标题，必填。
   例：`我的第一篇博客`

2. **简介（可留空）** —— 一句话摘要，会显示在首页列表里。不想写直接回车。

3. **栏目** —— 填下面的英文名，直接回车默认 `blog`：
   | 填这个 | 归到栏目 |
   |---|---|
   | `blog` | 博客 |
   | `weekly` | 周刊 |
   | `technology` | 技术 |

4. **文件名/网址** —— 文章的网址后缀，建议用英文或拼音。
   直接回车会用「日期-时间」自动生成（如 `2026-12-09-1430`）。

回答完后，脚本会**自动用默认程序打开这个新文件**。你只需要在 `---` 下面开始写正文：

```
---
title: "我的第一篇博客"
description: "一句话简介"
pubDate: 2026-12-09
---

这里开始写正文。

## 小标题

- 列表一
- 列表二

> 引用也可以

**加粗**、*斜体*、`代码` 都支持。
```

写完 **保存文件**，回到命令行**按回车**，会问你接下来做什么：

- 输入 `1`（默认）：构建检查 → 提交 → 推送 → 上线。
- 输入 `2`：**先本地预览**（自动开一个新窗口跑 `npm run dev` 并打开浏览器，不上线）。看完关掉那个窗口，确认无误后再运行 `npm run publish`。

> 换行说明：本博客已开启「单个回车即换行」，你像聊天一样按回车就会换行，不用空一行。

---

## 五、发布已有改动（手动改了文件时用）

如果你没有用 `npm run new`，而是自己编辑 / 删除 / 移动了文章，用这条命令统一发布：

```
cd /d D:\tobewy
npm run publish
```

它会：本地构建校验 → 生成提交信息 → 提交 → 推送 → 上线。
如果构建报错，它会停下、不提交，你按提示修好再跑一次即可。

---

## 六、修改 / 删除 / 移动文章

- **修改**：打开 `src/content/<栏目>/<文件名>.md` 改内容，保存后 `npm run publish`。
- **删除**：删掉那个 `.md` 文件，然后 `npm run publish`。推送后文章从列表消失，原网址变成 404。
- **移动到别的栏目**：把 `.md` 文件从旧文件夹拖到新栏目文件夹（如 `blog/` → `weekly/`），再 `npm run publish`。**注意：网址会跟着变。**

---

## 七、给文章配图

1. 把图片放进 `public/images/` 文件夹（没有就新建）。
2. 在文章里这样引用：

```
![图片说明](/images/图片名.jpg)
```

图片名建议用英文，避免中文和空格。

---

## 八、新增一个栏目

打开 `src/data/sections.json`，照着加一行（注意 JSON 逗号）：

```json
[
  { "slug": "blog", "name": "博客" },
  { "slug": "weekly", "name": "周刊" },
  { "slug": "technology", "name": "技术" },
  { "slug": "life", "name": "生活" }
]
```

保存后，导航会自动出现「生活」。之后 `npm run new` 栏目填 `life`（或直接填「生活」），文章就会写到 `src/content/life/`。

`slug` 用英文小写（会成为网址的一部分），`name` 是显示给别人看的中文名。

---

## 九、网址规则

- 首页：`https://tobewy.cn/`
- 关于：`https://tobewy.cn/about/`
- 栏目页：`https://tobewy.cn/blog/`、`/weekly/`、`/technology/`
- 文章页：`https://tobewy.cn/<栏目>/<文件名>/`
  例：文件 `src/content/blog/past-life.md` → `https://tobewy.cn/blog/past-life/`

> 文件放在哪个栏目文件夹，网址里的栏目就是哪个。

---

## 十、常见问题

**Q：文章变成一大段、换行没了？**
已通过 `remark-breaks` 插件解决，单个回车即换行。如果还出现，确认 `astro.config.mjs` 里保留了 `remarkBreaks` 配置。

**Q：`npm run publish` 报构建错误？**
看报错里提到的文件名，常见原因：
- 新建了**空文件**（0 字节，没有 `---` 头）→ 删掉它或补上 frontmatter。
- `pubDate` 格式不对 → 必须是 `2026-12-09` 这种 `年-月-日`。
- 缺 `title` → 必须有标题。

**Q：改了本地但网站没变？**
本地改动一定要 `npm run publish`（或手动 `git push`）才会同步到线上。

**Q：怎么知道部署成功没？**
打开 https://github.com/wuyou911/wuyou911.github.io/actions ，最新一条变绿就代表成功上线。

**Q：网站打不开 / HTTPS 不安全？**
域名解析和证书已配置好；若偶尔异常，等几分钟，或到仓库 Settings → Pages 查看状态。

---

## 十一、从 Obsidian 导入文章（可选）

它和「写新文章」是同一个命令：`npm run new` 后选 **2) 从 Obsidian 导入**（也可直接 `npm run import` 跳过选择），脚本会自动转换格式并搬图片。

```
cd /d D:\tobewy
npm run import
```

按提示把 Obsidian 文章的**文件路径**粘贴进去（或直接把 `.md` 文件拖进命令行窗口），再回答「栏目 / 文件名」。脚本会：

- 读取 frontmatter 里的 `title` / `description` / `date`（没有就用一级标题或文件名当标题、用今天当日期）；
- 把图片 `![[图片.jpg]]`、`![[图片.jpg|305]]` 转成网页可用的 `<img>`，并把图片复制到 `public/images/<文章>/`，顺便自动压到 1600px（需要电脑装有 ffmpeg，没有则保持原图）；
- 把内链 `[[笔记]]`、`[[笔记|别名]]` 转成纯文字；
- 把高亮 `==文字==` 转成 `<mark>`，删掉 `%%注释%%`；
- 生成到 `src/content/<栏目>/<文件名>.md`。

导入完成后 `npm run publish` 发布即可。

> 脚本会在笔记所在目录及上级目录里按文件名查找图片（相当于在你的 Obsidian 库中找）。找不到的图片会在终端列出，需要手动放到 `public/images/<文章>/` 并修正引用。
> 也可一步到位：`npm run import -- "C:\路径\文章.md"`。

---

## 十二、技术栈（了解即可）

- **Astro 5**：把 Markdown 编译成纯静态网页，无服务器、无数据库。
- **GitHub Pages**：免费托管 + 自动 HTTPS。
- **GitHub Actions**：每次 push 自动构建部署（配置在 `.github/workflows/deploy.yml`）。
- **阿里云云解析 DNS**：`tobewy.cn` 的 A 记录指向 GitHub，`www` 用 CNAME。
- 因为站点在境外 GitHub 服务器上，所以**不需要 ICP 备案**。

---

有任何改动拿不准，先 `npm run dev` 本地预览，确认没问题再 `npm run publish`。
