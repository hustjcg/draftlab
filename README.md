# DraftLab · 投机解码中文技术指南

[打开在线知识库](https://hustjcg.github.io/draftlab/) · [候选验证演示](https://hustjcg.github.io/draftlab/#demo) · [实验分析](https://hustjcg.github.io/draftlab/#lab)

**小模型一次提出多个候选，大模型一次验证。究竟能省多少时间？**

DraftLab 用交互演示、工程步骤和 Qwen3-8B × DSpark 实验案例，解释投机解码的工作原理和性能边界。首次接触这个主题的读者也可以从一次候选验证开始。

[工程指南](content/guide.md) · [论文导读](content/dspark.md) · [实验分析](content/case.md) · [指标说明](content/metrics.md) · [参与贡献](CONTRIBUTING.md)

![DraftLab 首页，包含基础概念、模型架构、训练与部署、性能评测四个专题](assets/preview.png)

## 三分钟体验

下载 [单文件网页](docs/index.html) 后用浏览器打开。在 GitHub 文件页可点击 **Download raw file**。无需安装环境或连接模型服务。

1. 进入 **基础原理 → 候选验证演示**，逐步执行一次验证。改变首个预测错误的位置，观察为什么后续候选也会被丢弃。
2. 进入 **性能评测 → 实验分析**，选择不同的训练步区间，比较估算接受率、预期推进长度和损失。
3. 按 **Ctrl + K** 搜索“隐藏状态”或“TTFT”，直接跳转到相关章节。

## 目录结构

首页展示最新内容和四个栏目。鼠标移到轮播区后可以滚动切换，也可使用左右箭头或在手机上左右滑动。点击“全部目录”可查看所有文章。

| 顶部栏目 | 栏目下的文章和工具 |
| --- | --- |
| 基础原理 | 认识投机解码、DSpark 架构、隐藏状态、候选验证演示 |
| 训练与部署 | 数据准备、草稿模型训练、推理部署、训练与部署指南 |
| 性能评测 | 评测方法、性能指标、实验分析、训练与服务接受率、对照评测清单 |
| 学习资源 | DSpark 论文导读、术语速查 |

文章页左侧只显示同一栏目的文章，右侧显示本文小节。手机上点击左上角菜单切换栏目，正文上方可横向滚动查看小节。

## 按问题阅读

| 想了解的问题 | 阅读材料 |
| --- | --- |
| 并行预测如何利用前一个词元的信息？ | [DSpark 论文导读](content/dspark.md) |
| 在线和离线提取如何选择？ | [从数据准备到推理部署](content/guide.md) |
| 为什么训练估算和服务计数不同？ | [训练接受率与服务接受率](content/case.md) |
| 每轮预计推进 4.394 个词元意味着什么？ | [解码性能指标](content/metrics.md) |
| 怎样判断某个负载下是否真正提速？ | [对照评测方案](content/protocol.md) |

实验页展示固定的汇总数据。63.63% 来自训练末段的估算，实际加速比需要在同一负载下比较开启和关闭投机解码的运行结果。

## 维护网站

使用 Node.js 22 或更高版本，在项目根目录运行以下命令。构建工具和图标已经随项目提供。

```sh
node build.cjs
node build.cjs --check
```

- `content/navigation.json` 中的 `sections` 维护栏目与文章的归属，`latest` 决定首页轮播顺序。轮播使用手动选取的站内内容。
- `content/` 还存放专题文章、文章清单和图表数据。
- `src/` 存放页面、交互演示、术语、样式和插图。
- `docs/index.html` 是可独立分发的完整网页。修改源文件后重新构建。
- `vendor/` 保留 Marked 和 Lucide 的许可文件。

## 通过 GitHub Pages 分享

将本项目根目录作为仓库根目录，推送到 `main` 分支。在仓库 **Settings → Pages** 中选择 **Deploy from a branch**，设置 `main` 和 `/docs`，点击 **Save**。[GitHub Pages 发布说明](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

部署成功后，将 Pages 显示的地址填入仓库的 **About → Website**。使用 GitHub 默认项目域名时，网站会自动显示仓库入口和各篇文档的源文件链接。读者可以分享具体章节，如站点地址后加 `#demo` 或 `#lab`。

