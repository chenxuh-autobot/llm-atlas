# Model Atlas · 大模型知识图谱

一个适合边读论文边补充的中文知识库。沿年份追踪技术问题怎样变化，沿知识网络查看理解某篇论文需要哪些先修概念。

[浏览在线图谱](https://chenxuh-autobot.github.io/llm-atlas/) · [按年份阅读](https://chenxuh-autobot.github.io/llm-atlas/#/history) · [查看三张模型时间线](https://chenxuh-autobot.github.io/llm-atlas/#/charts) · [Fork 到自己的账户](https://github.com/chenxuh-autobot/llm-atlas/fork)

![Model Atlas 的可点击知识网络与按时间排序的条目索引](docs/atlas-preview.png)

## 从哪里开始读

| 路线 | 可以带着这个问题进入 | 建议入口 |
| --- | --- | --- |
| LLM | 一个词如何读取上下文？为什么 Transformer 的前馈层可以换成多个专家？ | [Transformer](content/llm/transformer.json) → [逐位置前馈网络](content/llm/ffn.json) → [Switch Transformer](content/llm/switch.json) |
| VLM | 图像如何变成能与文本匹配、参与生成的表示？ | [CLIP](content/vlm/clip.json) → [Flamingo](content/vlm/flamingo.json) → [BLIP-2](content/vlm/blip2.json) |
| VLA | 如何把一句指令和相机观察转换成动作？ | [RT-1](content/vla/rt1.json) → [RT-2](content/vla/rt2.json) → [OpenVLA](content/vla/openvla.json) |
| Agent | 外部检索、工具结果和环境反馈怎样进入下一步决策？ | [RAG](content/agent/rag.json) → [ReAct](content/agent/react.json) → [Reflexion](content/agent/reflexion.json) |

总览画出精选节点。实线表示直接先修关系，虚线表示中间条目已折叠。默认显示主干路径。打开「全部连线」可查看跨级的先修关系；悬停或用 Tab 聚焦节点可高亮相连的路径。可拖动画布或使用「全图」缩放。选择路线可浏览该路线的全部节点。跨路线的前后关系列在详情页中。技术年表按论文月份排列，适合从头通读。预习时可以先看条目的问题与先修知识，复习时可以先做自测，再展开答案、对照论文定位。

LLM 主线参考 Zhao 等人的综述 v19。图 2 讨论语言模型的发展阶段，第 4–7 节分别组织预训练、适配、使用与评估。各分支以条目列出的原始论文补充。本站收录的是精选里程碑。[综述 PDF](https://arxiv.org/pdf/2303.18223v19)

## 在自己的仓库继续整理

1. 点击 **Fork** 创建自己的副本。要直接下载文件，可在 **Code → Download ZIP** 下载，也可用 Git 克隆自己的仓库。
2. 想拥有独立网站，在自己 fork 的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。如果工作流尚未启用，先在 **Actions** 页面启用。
3. 在 **Actions → Build and publish atlas → Run workflow** 手动运行一次，或提交一次修改到 `main`。成功后的网址显示在 **Settings → Pages**。此后提交到 `main` 会自动更新网站。
4. 在自己的站点打开任意条目，点击 **在 GitHub 编辑**。修改对应 JSON 并提交后，知识网络、年表、索引与模型图会一起更新。编辑链接随构建仓库变化。

直接向本项目贡献时，可从 fork 发起 Pull Request。构建会检查条目结构、引用和先修关系。

## 本地预览

需要 Python 3.9 或更新版本，以及 Git。构建只使用 Python 标准库。

```sh
git clone https://github.com/chenxuh-autobot/llm-atlas.git
cd llm-atlas
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

打开 [本地预览](http://localhost:8000)。修改后再运行一次构建并刷新浏览器。网页资源和知识条目随构建一起打包，在线阅读原始 PDF 需要网络。

## 新增条目

复制所在路线下的一个 JSON 文件，例如 [Transformer 的完整条目](content/llm/transformer.json)。每个文件对应一个可分享的详情地址，如 `#/entry/transformer`。

| 字段 | 填写方式 |
| --- | --- |
| `id`、`track` | 文件名与稳定 ID 一致，使用小写字母、数字或连字符。路线为 LLM、VLM、VLA 或 Agent，对应小写目录名。 |
| `date` | 所引论文首次公开的年月，格式为 YYYY-MM。预印本取 v1 月份，可能与产品发布、会议或期刊出版时间不同。 |
| `title`、`subtitle`、`summary` | 填写知识点名称、解释主题及研究动机。 |
| `sections` | 每节包含 `heading` 和 `body`。正文使用纯文本，支持换行。 |
| `prereqs` | 建议先读的已有条目 ID。可跨路线，起点填空数组。 |
| `question`、`answer` | 一道能检验概念理解的题及参考答案。 |
| `sources` | 每篇提供 `title`、原文页面 `url`、在线 `pdf` 和定位到章节、图、表或页码的 `locator`。 |
| `model` | 可选。填写具名版本 `name`、十亿为单位的总参数量 `parametersB`、口径说明 `note`、对应来源在数组中从 0 起算的索引 `source`。 |

新增条目自动进入所属路线网络、年表和搜索。首页总览的精选节点列表在 [graph.js](site/graph.js) 的 `overview` 中。

## 怎样读三张模型图

横轴记录论文时间，纵轴以对数刻度显示具名模型的**总参数量**，1 B 等于 10 亿。节点进入时间线需要可追溯的总量；只披露可训练子模块规模的条目仍可在知识网络中学习。图表数据表给出具体型号、舍入情况和原文链接，支持下载 SVG。

参数量描述模型规模。比较能力还要看任务、数据和评测设置。例如，MoE 的总参数量与单个词元激活的参数量有别，多模态模型的整模参数可包含冻结的视觉或语言模块。早期翻译模型在 LLM 路线上作为架构前身标明。各图按本路线的数据设置纵轴范围。

## 许可

图谱使用随仓库提供的 [Dagre 3.1.4](site/vendor/dagre/LICENSE) 自动排列节点和预留连线空间。本站原创代码和笔记采用 [MIT 许可证](LICENSE)。外链论文的版权和许可由原作者或出版方保留。
