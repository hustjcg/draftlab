# 双语阅读与来源

[DraftLab 前沿追踪](https://hustjcg.github.io/draftlab/#frontier) 使用以下论文版本。英文来自对应的 arXiv HTML，英文正文及图表做了网页重排。DraftLab 使用 AI 辅助翻译并精简部分表述，原作者未审校。文中第一人称指原论文作者。各篇论文、图表及相应译文适用各自许可，独立于本站代码许可。FreeLong 仅限非商业用途，改编作品以相同许可共享。原文及原图如另有权利声明，以该声明为准。

- [MMFlash](https://arxiv.org/abs/2611.18482v1) · 2611.18482v1 · Sicheng Feng, Zigeng Chen, Song Wang, Gongfan Fang, Xinchao Wang · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [DFly2](https://arxiv.org/abs/2611.34776v1) · 2611.34776v1 · Hong Liu, Rui Cen, Junhan Shi, Lin Niu, Runzhi Fan, Zhaojing Zhou, Haodi Lei, Jiebin Zhang, Saiyong Yang, Junqiang Zheng, Zhenghai Xue, Guanghua Yu, Jianchen Zhu · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [DMTP](https://arxiv.org/abs/2611.37561v2) · 2611.37561v2 · Yuhao Shen, Jianuo Huang, Yi Zhang, Yang Xu, Hao Yu, Xin Wang, Yucheng Li, Huiqiang Jiang, Xi Lin, Di Liu, Jun Zhang, Tianyu Liu, Bo Zheng, Dayiheng Liu, Jianwei Zhang, Cong Wang · 仅提供本站撰写的双语导读，算例由本站构造。
- [FreeLong](https://arxiv.org/abs/2612.03576v1) · 2612.03576v1 · Xiaolin Lin, Kai-Chiang Wu, Freddy Gabbay, Shaoyi Huang, Bing Li, Grace Li Zhang · [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- [DLite](https://arxiv.org/abs/2610.23787v1) · 2610.23787v1 · Jiaming Xu, Hanzhen Wang, Tianlang Zhao, Jiewen Xiao, Chengze Yuan, Jiayi Pan, Yongkang Zhou, Jiancai Ye, Yu Wang, Guohao Dai · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [DSpine](https://arxiv.org/abs/2609.36173v2) · 2609.36173v2 · Haohui Zhang, Keyu Chen, Haocheng Sun, Weibo Gu, Ruizhi Qiao, Xing Sun, Bo Jiang · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

每篇的 JSON 按阅读顺序保存段落、公式、表格与参考文献。图像以 gzip 压缩后用 Base64 存在同名的 `.figures.json` 中。DLite 的中文稿及图表继续使用[现有来源](../dlite/zh.md)。DMTP 的两个语言版本均为原创导读。

运行 `node build.cjs` 生成可离线阅读的单文件页面。建议使用支持 MathML 和 DecompressionStream 的现代浏览器。
