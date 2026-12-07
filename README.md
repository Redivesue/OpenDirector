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
