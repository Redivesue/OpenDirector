# OpenDirector prototypes

Personal design prototypes for discussing OpenDirector RFCs. Not shipped features.

- [`454/generation-wait-option-1b.html`](https://redivesue.github.io/OpenDirector/454/generation-wait-option-1b.html): generation wait experience ([ThinkFlowLab/OpenDirector#454](https://github.com/ThinkFlowLab/OpenDirector/issues/454)). Use the View switch to compare Today, Option 1 and Option 1 + B.

## 产品原型稿件 1 / Product prototype 1

- [在线访问 / Live prototype](https://redivesue.github.io/OpenDirector/product-prototype-1/)
- 来源：用户提供的 `OpenDirector 产品原型稿件1.zip`。19 个原始文件完整保留在 `product-prototype-1/`。
- Source: the supplied ZIP. All 19 original files are preserved in `product-prototype-1/`.
- 纯静态 HTML/CSS/JavaScript，包含双语页面、画布、时间线、动效编辑器和演示交互。生成、部署、登录和导出等流程以原型的模拟行为为准，不连接实际模型服务。
- Static HTML/CSS/JavaScript with bilingual pages, canvas, timeline, motion editor and demo interactions. Generation, deployment, sign-in and export flows retain the prototype's simulated behavior; no live model service is connected.
- 本地预览 / Local preview: `python3 -m http.server 8765`，然后打开 / then open `http://localhost:8765/product-prototype-1/`.
- GitHub Pages 从 `codex/product-prototype-1` 分支根目录发布。根地址跳转到新原型，已有 `454/` 原型保持可访问。
- GitHub Pages publishes the root of `codex/product-prototype-1`. The site root redirects to this prototype; the existing `454/` prototype remains available.

### 验证范围 / Validation scope

- 14 个 JavaScript 文件通过 `node --check`；HTML/CSS 引用的本地资源齐全。
- All 14 JavaScript files pass `node --check`; local assets referenced by HTML/CSS exist.
- 浏览器检查了 26 个页面/子页面的中英文渲染，并抽查类型菜单切换、创建画布节点、文本编辑和打开动效编辑器；这些操作没有捕获到控制台错误。
- Browser checks cover rendering of 26 routes in both languages plus type switching, canvas node creation, text editing and opening the motion editor, with no captured console errors in those checks.
- 未逐一验证每个按钮、拖拽组合及模拟任务的完整过程；未验证真实生成或真实模型服务。
- Every button, drag combination and simulated task completion path has not been tested. Real generation and live model services are outside this validation.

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
