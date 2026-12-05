# 主页维护说明

个人学术主页，纯静态单页，不需要安装或构建任何东西，托管在 GitHub Pages 上。
线上地址：<https://myd-tech.github.io>

`README.md` 会显示在 GitHub 个人资料页的顶部，是给访客看的介绍；维护笔记都在本文件里。

## 本地预览

```bash
node serve.mjs
```

然后打开 <http://127.0.0.1:8000>。

## 怎么改内容

| 想改什么 | 改哪里 |
|---|---|
| 头像 | 替换 `assets/images/portrait.jpg`（正方形，建议 800×800） |
| 简介 | `index.html` 里 `<section class="section bio">` |
| 新闻 | `index.html` 里 `<ul class="news-list">`，复制一行 `<li>` 加在最上面。新闻区是固定高度的滚动区，条目再多也不用改样式 |
| 代表作 | `index.html` 里 `<div class="featured">`，每张卡片是一个 `<a class="featured-card">`，改链接、文字和图片即可 |
| 论文 | `index.html` 里 `<div class="pub-list">`，复制整个 `<article class="pub">` 来添加；缩略图放到 `assets/images/publications/` |
| 邮箱 | `assets/js/main.js` 顶部的 `EMAIL`（打码显示，点击复制） |
| CV | 把 PDF 放到 `assets/files/`，在 `<div class="chips">` 下方加一个按钮 |
| 网址 | `index.html` 的 `<head>` 里的 `canonical` / `og:url`（只有换域名时才需要改） |
| 搜索结果里显示的标题 | `index.html` 的 `<head>` 里的 `<title>` 和 `og:title`，两处保持一致 |

页面里搜索 `TODO` 能找到所有待补充的位置。

## 每月巡检

`scripts/monitor.mjs` 会做两件事：

1. 查 arXiv 上署名 Yiding Ma 的论文，找出主页上还没有的。判断依据是作者里有 Yiding Ma 且至少有一位主页上已出现的合作者，同名作者的论文会被忽略。
2. 查每篇论文的开源状态：代码仓库的 star、fork、最近推送，以及还没有代码链接的论文是否新出现了仓库。

手动运行：

```bash
node scripts/monitor.mjs
```

报告写在 `reports/<日期>.md`（只留在本地，不进仓库），`reports/latest.json` 记录上次的数据，用来计算 star 的月度变化。

除了手动运行，还有一个定时任务会在每月 1 日自动运行它并汇报；发现新论文时会先在本地起草页面改动，等你确认后再推送。

局限：只覆盖 arXiv 上的论文，期刊独占的论文检测不到；它不访问 Google Scholar（会触发人机验证）。

## 搜索引擎收录

别人搜 "Yiding Ma" 时能找到这个主页，靠两件事：页面本身方便搜索引擎读懂，以及别的网站链接过来。

页面这边已经做了：

- `index.html` 的 `<head>` 里有标题、描述、canonical、Open Graph，以及 JSON-LD 的 Person 结构化数据（`sameAs` 指向 Google Scholar 和 GitHub，用来告诉搜索引擎这几个页面是同一个人）。
- `robots.txt` 允许所有爬虫抓取，并指向 `sitemap.xml`。
- `README.md` 会显示在 GitHub 个人资料页顶部，里面有主页和 Google Scholar 的链接。
- IndexNow：根目录的 `<一长串字符>.txt` 是密钥文件。内容有实质更新并上线后运行 `node scripts/indexnow.mjs`，会通知 Bing、Yandex 等支持 IndexNow 的搜索引擎重新抓取（Google 不支持 IndexNow，返回 200 或 202 都算成功）。

只能本人登录账号去做的：

- Google Search Console 里验证站点并提交 sitemap（进入 Google 索引最快的办法，还能看到别人用什么词搜到你）。
- Google Scholar 档案的“主页”一栏填上主页地址。
- GitHub 个人资料页的 Name、Bio、Website。

换域名时要一起改的地方：`index.html` 里的 `canonical`、`og:url`、JSON-LD 的 `url` 和 `image`、`sitemap.xml`、`robots.txt`、`scripts/indexnow.mjs` 里的 `HOST`，以及密钥文件对应的地址。

## 部署到 GitHub Pages

仓库是 `Myd-tech.github.io`，本地目录已经和它关联。每次修改后：

```bash
git add .
git commit -m "Update ..."
git -c http.proxy=http://127.0.0.1:7897 push
```

这台电脑访问 GitHub 需要走本地代理（Clash，`127.0.0.1:7897`），所以推送前要确认代理开着。换到不需要代理的网络时，直接 `git push` 即可。推送后 1–2 分钟生效。

## 文件结构

```
index.html                        页面内容
README.md                         GitHub 个人资料页顶部显示的介绍
MAINTAINING.md                    本文件
assets/css/style.css              样式
assets/js/main.js                 交互（导航高亮、新闻滚动区的磨砂交界、摘要展开、邮箱复制）
assets/images/portrait.jpg        头像
assets/images/publications/*.jpg  论文缩略图
scripts/monitor.mjs               每月巡检脚本
scripts/indexnow.mjs              通知搜索引擎重新抓取
robots.txt                        搜索引擎抓取规则
sitemap.xml                       站点地图
<一长串字符>.txt                   IndexNow 密钥文件
reports/                          巡检报告（本地，不进仓库）
serve.mjs                         本地预览服务器
```
