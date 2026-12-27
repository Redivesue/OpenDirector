# OpenDirector prototypes

Personal design prototypes for discussing OpenDirector RFCs. Not shipped features.

- [`454/generation-wait-option-1b.html`](https://redivesue.github.io/OpenDirector/454/generation-wait-option-1b.html): generation wait experience ([ThinkFlowLab/OpenDirector#454](https://github.com/ThinkFlowLab/OpenDirector/issues/454)). Use the View switch to compare Today, Option 1 and Option 1 + B.

## 首页、画布与项目 V4 / Home, Canvas and Projects V4

- [交互原型 / Interactive prototype](https://redivesue.github.io/OpenDirector/product-prototype-1/?v=4#/home) · [RFC #735](https://github.com/ThinkFlowLab/OpenDirector/issues/735)
- 在首页起草脚本、拆分已有剧本，或把想法和素材带入新画布。左侧「画布」用于续编，顶部「＋ 空白画布」直接新建。「项目」支持搜索、排序和列表切换。
- Draft a script, split existing copy into shots, or take notes and files into a new canvas. Resume work from Canvas in the sidebar or start fresh with the plus button. Search, sort and change views in Projects.
- 纯静态交互演示。生成和模型服务均为模拟。手动保存的草稿仅保留在此浏览器，刷新后需重选本地媒体。请勿输入敏感资料。
- A static prototype with simulated generation and model services. Saved drafts stay in this browser. Reselect media after refreshing. Avoid sensitive data.
- 本地预览 / Local preview: `python3 -m http.server 8765 --bind 127.0.0.1` → [http://127.0.0.1:8765/product-prototype-1/](http://127.0.0.1:8765/product-prototype-1/).
- GitHub Pages 从 `codex/product-prototype-1` 分支根目录发布，保留原有链接。
- GitHub Pages publishes the root of `codex/product-prototype-1`. Existing links remain available.

## 产品需求 Wiki 第一版 / Product requirements wiki v1

- [在线访问 / Live wiki](https://redivesue.github.io/OpenDirector/product-prd-1/)
- 依据产品原型稿件 1 整理：5 大类、20 个模块群、121 个功能点，每个功能点有 PRD 和代码核查卡片（用户入口、Agent 入口、已落地、未落地、代码依据）。
- Derived from product prototype 1: 5 categories, 20 module groups and 121 feature points. Each point has a PRD and a code-audit card (user entry, agent entry, landed, gaps, code evidence).
- 状态四档：完整可用 / 代码有·无入口 / 部分落地 / 未实现。核查基于 2026-12-07 的仓库代码静态阅读，未逐项实机运行。
- Four statuses: fully usable / implemented but no UI entry / partially landed / not implemented. The audit is a static code reading as of 2026-12-07; features were not run end to end.
- 单文件 HTML，内容仅中文。Single-file HTML; content is in Chinese only.

## Agent PRD Wiki 第一版 / Agent PRD wiki v1

- [在线访问 / Live wiki](https://redivesue.github.io/OpenDirector/agent-prd-1/)
- 只讲 agent 能力：过程呈现、反馈与控制、交付与技能、harness 底座，共 67 个功能点。先以 Antigravity CLI 落地。草稿，征求意见中。
- Agent capabilities only: progress display, feedback and control, delivery and skills, harness foundation; 67 feature points, Antigravity CLI first. Draft for comment.
- 现状依据 2026-12-08 的仓库代码静态阅读；另有小样本 agy 探针（假 `opendirector` 命令，未连真实工程）。提议的命令与事件名尚未评审。
- Current state comes from a static code reading as of 2026-12-08 plus a small agy probe using a stub `opendirector` command. Proposed commands and event names are not yet reviewed.
- 单文件 HTML，内容仅中文。Single-file HTML; content is in Chinese only.
