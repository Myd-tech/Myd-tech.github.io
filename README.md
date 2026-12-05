# Yiding Ma — 个人学术主页

纯静态单页主页，不需要安装或构建任何东西，托管在 GitHub Pages 上。
部署后的网址：<https://myd-tech.github.io>

## 本地预览

```bash
node serve.mjs
```

然后打开 <http://127.0.0.1:8000>。

## 怎么改内容

| 想改什么 | 改哪里 |
|---|---|
| 头像 | 替换 `assets/images/portrait.jpg`（正方形，建议 600×600 以上） |
| 简介 | `index.html` 里 `<section class="section bio">` |
| 新闻 | `index.html` 里 `<ul class="news-list">`，复制一行 `<li>` 来添加 |
| 论文 | `index.html` 里 `<div class="pub-list">`，复制整个 `<article class="pub">` 来添加；缩略图放到 `assets/images/publications/` |
| 邮箱 | `assets/js/main.js` 顶部的 `EMAIL`（打码显示，点击复制） |
| CV | 把 PDF 放到 `assets/files/`，在 `<div class="chips">` 下方加一个按钮 |
| 网址 | `index.html` 的 `<head>` 里的 `canonical` / `og:url`（只有换域名时才需要改） |

页面里搜索 `TODO` 能找到所有待补充的位置。

## 部署到 GitHub Pages

第一次：

1. 在 GitHub 新建一个 **公开** 仓库，名字必须是 `Myd-tech.github.io`（不要勾选初始化 README）。
2. 在本目录执行：

   ```bash
   git init
   git add .
   git commit -m "Initial homepage"
   git branch -M main
   git remote add origin https://github.com/Myd-tech/Myd-tech.github.io.git
   git push -u origin main
   ```

3. 等 1–2 分钟，打开 <https://myd-tech.github.io>。

之后每次修改：

```bash
git add .
git commit -m "Update ..."
git push
```

## 文件结构

```
index.html                        页面内容
assets/css/style.css              样式
assets/js/main.js                 交互（导航高亮、摘要展开、邮箱复制）
assets/images/portrait.jpg        头像
assets/images/publications/*.jpg  论文缩略图
serve.mjs                         本地预览服务器
```
