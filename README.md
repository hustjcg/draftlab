# DraftLab · 投机解码中文技术指南

[打开在线知识库](https://hustjcg.github.io/draftlab/) · [候选验证演示](https://hustjcg.github.io/draftlab/#demo) · [实验分析](https://hustjcg.github.io/draftlab/#lab)

**小模型一次提出多个候选，大模型一次验证。究竟能省多少时间？**

DraftLab 用交互演示、工程步骤和 Qwen3-8B × DSpark 实验案例，解释投机解码的工作原理和性能边界。首次接触这个主题的读者也可以从一次候选验证开始。

[工程指南](content/guide.md) · [论文导读](content/dspark.md) · [实验分析](content/case.md) · [指标说明](content/metrics.md) · [参与贡献](CONTRIBUTING.md)

首页原理图参考 [Leviathan 等人的 ICML 2023 论文](https://proceedings.mlr.press/v202/leviathan23a.html)中的接受与修正机制，用星期序列重新绘制。切换两种解码方式可比较本例中主模型的运行次数，实际耗时还包括起草和验证成本。

![DraftLab 首页，比较投机解码与常规解码](assets/preview.png)

[前沿追踪](https://hustjcg.github.io/draftlab/#frontier) 支持中英文对照阅读。选择论文后，点击「中文」或「English」切换正文与章节目录。五篇论文按各自许可提供，DMTP 提供独立双语导读和原文入口。作者、版本及改编说明见[论文来源](content/papers/README.md)。

[DLite 论文](https://hustjcg.github.io/draftlab/#frontier/dlite) 附有四种起草方式对比、图 3 分步演示和架构源码导读。点击右侧「交互导读」可在正文区查看演示。点击「本篇导航」切换章节，或用「返回论文」回到原阅读位置。三个导读均可单独复制链接。演示与源码片段随单文件网页提供，访问 GitHub 原文需要网络。

## 三分钟体验

下载 [单文件网页](docs/index.html) 后用浏览器打开。在 GitHub 文件页可点击 **Download raw file**。无需安装环境或连接模型服务。

1. 进入 **基础原理 → 候选验证演示**，逐步执行一次验证。改变首个预测错误的位置，观察为什么后续候选也会被丢弃。
2. 进入 **性能评测 → 实验分析**，选择不同的训练步区间，比较估算接受率、预期推进长度和损失。
3. 按 **Ctrl + K** 搜索“隐藏状态”或“TTFT”，直接跳转到相关章节。

## 目录结构

首页按知识概要、前沿追踪、知识体系分成三屏。在论文卡片外，纵向滚动或上下滑动可以切换分区，也可以点击屏幕底部的下一分区名称。桌面右侧的三个定位点可直接跳转。

前沿追踪默认每 5 秒切换一篇论文。鼠标指向论文卡片时，向下滚动查看下一篇，向上滚动查看上一篇。首篇上滚、末篇下滚进入相邻分区。点击编号可选中并停留，再次点击同一编号恢复自动切换。也可横向滑动、拖动或使用方向键切换，点击图片可放大。系统启用减少动态效果时默认手动切换。

进入“前沿追踪”可以切换专题图解，并按版本更新和论文解读筛选中文内容。每篇解读附有原文短摘、日期、适用条件、实验建议和来源链接。通过“本篇导航”跳到文章段落后，可复制带段落编号的链接。

前沿追踪按最新动态、研究文献、框架发布、产业动态、InferenceX 分栏浏览。首页第二屏的最新三条动态与各栏目共用一份快照。自动采集包括 OpenAlex、vLLM、vLLM Ascend、SGLang、Speculators、NVIDIA TensorRT-LLM、ROCm ATOM 和 [InferenceX 中文动态](https://inferencex.semianalysis.com/zh/news)。最新动态按时间汇总各类来源。产业动态只展示 NVIDIA 和 ROCm 的厂商发布，可切换正式版和预发布。InferenceX 单独收录评测动态。两个栏目先展示站内摘要，再提供原文链接。文献检索最近 90 天标题包含 speculative decoding 的 30 条结果，项目各检查最近 10 条版本说明。按链接去重并保留近 90 天记录，每个来源最多 20 条，OpenAlex 最多 40 条。自动收录不代表经过同行评审。中文解读和轮播内容单独维护。产业解读存放在 `content/industry.json`，以 InferenceX 动态 ID 或厂商名加版本号为键，依次填写标题、摘要、解读，可选指标、测试记录链接和可交互的实测数据点（并发数、单卡总吞吐、P90 单用户速度）。没有单独解读的新增条目会明确标注自动整理。

页面打开时不请求外部资讯接口。「拉取最新」仅在当前浏览器查询 OpenAlex 和 GitHub，InferenceX 使用构建时的快照。日期为来源发布日期，快照同步日期按北京时间记录。

顶部导航提供「知识库」「全部目录」「关于项目」三个站点入口。左侧只显示「前沿追踪」和四个知识栏目，点击栏目即可在正文区浏览文章和工具。也可以从「全部目录」直接打开任意文章。

| 目录分组 | 栏目下的文章和工具 |
| --- | --- |
| 基础原理 | 认识投机解码、DSpark 架构、隐藏状态、候选验证演示 |
| 训练与部署 | 数据准备、草稿模型训练、推理部署、训练与部署指南 |
| 性能评测 | 评测方法、性能指标、实验分析、训练与服务接受率、对照评测清单 |
| 学习资源 | DSpark 论文导读、术语速查 |

阅读时，左侧高亮文章所属的栏目，右侧显示本文小节。手机上点击左上角菜单切换栏目，正文上方可横向滚动查看小节。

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

- `content/frontier.json` 存放前沿解读和核对日期。全部前沿动态按日期倒序展示。
- `node refresh-feed.cjs` 可选地联网更新 `content/feed.json`。单个来源失败时沿用近 90 天内的历史记录，不影响其他来源。检查更新结果后运行 `node build.cjs`。网页内的“拉取最新”不会写入项目文件。
- `content/navigation.json` 中的 `sections` 维护栏目与文章的归属，`footer` 按列配置全站页脚，每一列可包含多个分组。各链接依次填写站内页面 ID 或 HTTPS 地址、显示名称。
- `content/gallery.json` 决定论文轮播内容与顺序。原图出处和许可见[图片清单](assets/papers/README.md)。
- `content/` 还存放专题文章、文章清单和图表数据。
- `src/` 存放页面、交互演示、术语、样式和插图。
- `docs/index.html` 是可独立分发的完整网页。修改源文件后重新构建。
- `vendor/` 保留 Marked 和 Lucide 的许可文件。

### 内容增多时如何维护

展示数量统一在 [src/catalog.js](src/catalog.js) 的 `limits` 中调整。双语论文按发表日期倒序排列，前沿追踪显示前三篇，完整目录位于 [双语论文库](https://hustjcg.github.io/draftlab/#frontier/papers)。添加双语条目时，在 [content/frontier.json](content/frontier.json) 填写元数据，在 [content/papers](content/papers) 放入正文和配图数据。可选的 `topic` 字段用于展示主题，其余条目默认使用关联知识页名称。保留 `papers` 作为论文库路由，不用它作为文章 ID。

首页选取轮播配置的前三项和知识体系的前四个栏目。其余内容从全部目录、前沿追踪或搜索进入。栏目、术语、论文、精选内容、原文速递和全站搜索共用分页控件，超过五页时可选页码直达。单文件预览仍内嵌论文全文和图片，分页只控制展示数量。

## 通过 GitHub Pages 分享

本站保留 GitHub Pages 从 `main` 的 `/docs` 目录发布代码改动。每日资讯由 **DraftLab daily Pages** 在北京时间 08:17 单独构建并部署，以免一次推送触发两次发布。也可以在 **Actions → DraftLab daily Pages → Run workflow** 手动执行。定时执行可能延迟。公开仓库若连续 60 天没有活动，GitHub 可能停用定时任务，可在 Actions 中重新启用。

工作流使用最近一次缓存的快照，无缓存时回退到仓库快照。采集、构建和校验均在临时环境中完成，只发布 docs 目录，不回写 main。若全部来源不可用，任务失败并保留在线版本。手动发布代码前请运行 `node refresh-feed.cjs` 和 `node build.cjs`，同步提交最新快照和构建结果，避免覆盖每日更新。参见 [GitHub Pages 工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

部署成功后，将 Pages 显示的地址填入仓库的 **About → Website**。使用 GitHub 默认项目域名时，网站会自动显示仓库入口和各篇文档的源文件链接。读者可以分享具体章节，如站点地址后加 `#demo` 或 `#lab`。
