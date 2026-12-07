/* 从「产品讲解动画」自主编排沉淀出的 skill 草稿：motion-product-explainer。
   同一份内容三处用：原型里的沉淀动画与审核卡、「查看完整 SKILL.md」与下载、
   notes/product-prototype/skills/motion-product-explainer/SKILL.md（由本文件用 node 渲染出中文版）。 */
(function () {
  const B = (zh, en) => ({ zh, en });
  const BLOCKS = [
    B(`---
name: motion-product-explainer
description: 一句话做产品讲解动效 v0.1：用画布上的角色卡当主讲人，品牌 logo 与品牌名全程露出，产品介绍拆成 3 张卖点卡，本地配音 + 音效；先配音、后按配音时长编排 4 个节拍，逐帧自检后渲染成片放回画布并接入时间线。已有素材一律复用，缺的本地生成并标为占位。Use when the user wants a 10-60 s product or brand explainer motion with a presenter character, logo and brand name, voice-over and sound effects, especially when a character card, product notes or a logo already sit on the canvas.
---`, `---
name: motion-product-explainer
description: One-line product explainer motion v0.1. A character card on the canvas presents; the brand logo and name stay on screen; product notes become 3 point cards; local voice-over plus SFX. Voice first, then 4 beats timed to the measured voice, frame checks, and a render published back to the canvas and timeline. Reuse every existing asset; make only what is missing and mark it as a placeholder. Use when the user wants a 10-60 s product or brand explainer motion with a presenter character, logo and brand name, voice-over and sound effects, especially when a character card, product notes or a logo already sit on the canvas.
---`),
    B(`# 产品讲解动效（主讲人 + 品牌 + 配音音效）v0.1

> 来源：从一次画布上的自主编排沉淀而来（7 步、18 次工具调用、1 处自检修正），草稿，待维护者审核。
> 依赖 \`motion-director\`：动效手法、节拍三态和验证方式以它为准；本 skill 只规定素材怎么进片、按什么顺序做、做完怎么验。`, `# Product explainer motion (presenter + brand + voice and SFX) v0.1

> Source: distilled from one autonomous run on the canvas (7 steps, 18 tool calls, 1 self-fix). Draft, pending maintainer review.
> Depends on \`motion-director\`: motion craft, the three states per beat and verification follow it; this skill only fixes how assets enter the film, the order of work and how to check the result.`),
    B(`## 何时用

- 用户要 10–60 秒的产品 / 品牌讲解动画，希望有人物讲解、logo 和品牌名露出、配音和音效。
- 画布上已有角色卡、产品介绍或 logo 时优先用本 skill；只要纯文字大字卡或发布片头时直接用 \`motion-director\`。`, `## When to use

- The user wants a 10–60 s product or brand explainer with a presenter, the logo and brand name on screen, voice-over and SFX.
- Prefer this skill when a character card, product notes or a logo already sit on the canvas; for a pure text card or a launch sting, use \`motion-director\` directly.`),
    B(`## 槽位（开始前只确认缺的）

| 槽位 | 来源顺序 | 缺了怎么办 |
| --- | --- | --- |
| 主讲人 | 画布上已采用的角色卡 → 用户指定的图片 | 本地生成正 / 侧 / 背 3 视图，锁定为新角色卡 |
| 品牌名 | 产品介绍第一行冒号前 → logo 节点标题 → 用户的话 | 停下来问，不要自己编 |
| logo | 画布上已采用的 logo 图片 / 上传的 SVG | 本地生成候选，显式采用 1 张作占位，标「待替换」 |
| 卖点 ×3 | 标为产品介绍的文本节点 | 按用户的话起草，标「待确认」 |
| 时长 | 用户的话（如「20 秒」） | 默认 20 秒，最终以配音实测为准 |
| 音色 | 角色卡上记录的音色 | 按人物形象选 3 个候选，试听同一句 |

已有素材一律复用，不覆盖、不重画：logo 用挂载（\`prepare_reference_asset\`），不要描摹。新建的素材都是普通节点，用户可以直接改。`, `## Slots (confirm only what is missing)

| Slot | Look in this order | If missing |
| --- | --- | --- |
| Presenter | adopted character card on the canvas → an image the user names | make front / side / back locally and lock them as a new card |
| Brand name | before the colon on line 1 of the product notes → logo node title → the user's words | stop and ask; never invent it |
| Logo | adopted logo image / uploaded SVG on the canvas | make candidates locally, explicitly adopt one as a placeholder, mark "to replace" |
| Points ×3 | the text node marked as product notes | draft from the user's words, mark "to confirm" |
| Length | the user's words (e.g. "20 s") | default 20 s; the measured voice decides |
| Voice | the voice recorded on the character card | pick 3 candidates from the look and audition one line |

Reuse every existing asset; never overwrite or redraw it: mount the logo (\`prepare_reference_asset\`), never trace it. New assets are ordinary nodes the user can edit.`),
    B(`## 流程（7 步，每步都是一次项目操作）

1. **读画布，写 Brief 与讲解稿**：只读查询，不切换项目。讲解稿 4 句，一句一个节拍，每句不超过 18 字：开场（主讲人自我介绍 + 品牌名）、卖点 1、卖点 2 和 3、行动号召。Brief 写明目标、时长、主讲人来源、产品来源和讲解稿。
2. **补齐素材**：按槽位表复用或生成；生成走本机队列，一次一个。多张候选时由助手显式采用第 1 张并在对话里说明，不覆盖用户已采用的结果。
3. **配音与音效**：先配音、后编排。总长 = 配音实测时长 + 0.6 秒收尾。音效：每个转场 1 个 whoosh，每张卖点卡弹出 1 个提示音，结尾 1 个收束音。
4. **新建动效节点并连线**：Brief、主讲人、产品介绍、logo、配音、音效都连到动效节点。连线只表示引用，不触发上下游任务。
5. **按配音时长编排 4 个节拍**（\`replace_composition\`）：

| 节拍 | 时间 | 画面 |
| --- | --- | --- |
| 1 | 0–25% | 主讲人从左入场；大 logo + 品牌名 + 一句定位 |
| 2 | 25–50% | 卖点 01 卡片弹出，与提示音同帧 |
| 3 | 50–75% | 卖点 02、03 依次弹出 |
| 4 | 75–100% | 小 logo + 行动号召 + 一枚标签 |

   版式：主讲人占画面宽 30–35%，底部对齐，在左；卡片区在右侧 40%–96%；logo 角标全程露出；字幕在右下，跟着配音时间戳；口型只在有声段动。
6. **逐帧自检并修正**（\`inspect_frames\` overview，取每拍中段 4 帧）：按下方验收清单核对，最多 2 轮修正；同一问题重复出现就换策略。
7. **渲染并发布**（\`motion_render --publish\`）：混入配音和音效（-14 LUFS），成片作为关联视频节点放回画布并加入时间线；不替换用户已采用的版本。`, `## Flow (7 steps, each one a project operation)

1. **Read the canvas, write the brief and script**: read-only queries, no project switch. The script has 4 lines, one per beat, each ≤ 12 words: opening (presenter introduces self + brand name), point 1, points 2 and 3, call to action. The brief records goal, length, presenter source, product source and the script.
2. **Fill in assets**: reuse or make them per the slot table; generation goes through the local queue, one job at a time. With several candidates, the assistant explicitly adopts #1 and says so in chat; never overwrite a result the user adopted.
3. **Voice and SFX**: voice first, then composition. Length = measured voice + 0.6 s tail. SFX: one whoosh per cut, one ding per point card, one closing chime.
4. **Create the motion node and wire it**: brief, presenter, product notes, logo, voice and SFX all wire into the motion node. Wires are references only; they do not run upstream or downstream jobs.
5. **Lay out 4 beats on the voice timing** (\`replace_composition\`):

| Beat | Time | Picture |
| --- | --- | --- |
| 1 | 0–25% | presenter enters from the left; big logo + brand name + one-line positioning |
| 2 | 25–50% | point 01 card pops, on the same frame as the ding |
| 3 | 50–75% | points 02 and 03 pop in turn |
| 4 | 75–100% | small logo + call to action + one tag |

   Layout: presenter 30–35% of the width, bottom-aligned on the left; cards on the right from 40% to 96%; the logo corner mark stays on the whole film; subtitles bottom right on the voice timestamps; lips move only while there is voice.
6. **Inspect frames and fix** (\`inspect_frames\` overview, 4 frames at mid-beat): check the acceptance list below; at most 2 fix rounds; if a finding repeats, change strategy.
7. **Render and publish** (\`motion_render --publish\`): mix voice and SFX (-14 LUFS), publish the film as a linked video node and add it to the timeline; never replace a version the user adopted.`),
    B(`## 验收清单

- [ ] 主讲人与卖点卡间距 ≥ 24px，不遮挡
- [ ] 正文字号 ≥ 28px（1080p），文字离画面边缘 ≥ 48px
- [ ] logo 每一帧可见；品牌名与产品介绍逐字一致
- [ ] 字幕与配音偏差 ≤ 0.15 秒；静止文字停留 ≥ 1 秒
- [ ] 每张卖点卡弹出与提示音同帧
- [ ] 占位素材（AI logo、起草的产品介绍）在交付说明里点名`, `## Acceptance list

- [ ] Presenter and point cards keep ≥ 24px apart; nothing is covered
- [ ] Body text ≥ 28px at 1080p; text ≥ 48px from the frame edge
- [ ] The logo is visible on every frame; the brand name matches the product notes exactly
- [ ] Subtitles within 0.15 s of the voice; still text holds ≥ 1 s
- [ ] Each point card pops on the same frame as its ding
- [ ] Placeholders (AI logo, drafted product notes) are named in the delivery notes`),
    B(`## 交付说明（固定格式）

- 做了什么：时长、主讲人、卖点数、音频
- 用到的素材：逐个列出，注明「复用 / 新建 / 占位」
- 最强的一拍，以及 2–3 个值得看的时间点
- 是否检查过像素：没调 \`inspect_frames\` 就如实说没有
- 还缺什么：真实 logo、确认过的文案、讲解稿过稿
- 指标：用时、用户操作次数、工具调用次数、自检修正数`, `## Delivery notes (fixed format)

- What was made: length, presenter, number of points, audio
- Assets used: list each one as reused / new / placeholder
- The strongest beat, plus 2–3 timestamps worth a look
- Whether pixels were inspected: if \`inspect_frames\` was not called, say so
- What is still missing: the real logo, confirmed copy, a script read-through
- Metrics: time, user actions, tool calls, self-fixes`),
    B(`## 停止、恢复与失败

- 「停止后续编排」：做完当前这一步就停，已完成的节点保留；用户说「继续」时先重读画布上的新改动，再从下一步接着做。
- 停止回复不等于取消已提交的生成任务；已提交的任务照常可以查询。
- 本地配音不可用：只出字幕版，并在交付说明里写明，不假装有声音。
- 品牌名无法确定：停下来问，不要编。
- 用户在编排中改了素材：下一步先读最新版本，按新素材继续。`, `## Stop, resume and failure

- "Stop remaining steps": stop after the current step and keep finished nodes; on "continue", re-read the canvas for new edits first, then resume from the next step.
- Stopping the reply does not cancel submitted generation jobs; those stay queryable.
- Local voice unavailable: deliver a subtitles-only cut and say so in the notes; never pretend there is audio.
- Brand name unclear: stop and ask; never invent it.
- The user edits an asset mid-run: the next step reads the latest version and continues with it.`),
    B(`## 示例（一句话）

- 让角色卡「小导」当主讲人，结合产品介绍做 20 秒讲解动画，带配音和音效
- 用画布上的 logo 和品牌名做 15 秒卖点动画，主讲人用新生成的女性讲师
- 给「产品介绍 · 咖啡机」做 30 秒讲解，主讲人是咖啡师角色卡，配温暖的女声`, `## Examples (one line each)

- Have character "Dao" present a 20 s product explainer from the product notes, with voice-over and SFX
- Use the logo and brand name on the canvas for a 15 s points film; the presenter is a newly made female instructor
- A 30 s explainer for "Product notes · Coffee maker", presented by the barista character card with a warm female voice`),
  ];
  const md = (lang) => `${BLOCKS.map((b) => b[lang === 'en' ? 'en' : 'zh']).join('\n\n')}\n`;
  OD.SKILL_EXPLAINER = { name: 'motion-product-explainer', version: 'v0.1', md };
})();
