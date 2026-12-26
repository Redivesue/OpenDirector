/* 页面：配方与技能、提示词框架、专业工具、角色与资产、Agent 与集成、原型说明 */
(function () {
  const P = OD.pages;
  const S = ODState;
  const pin = OD.pin;

  /* ---------------- 配方与技能 ---------------- */
  const RECIPES = () => ({
    explainer: {
      title: L('AI 人物科普短片', 'AI host explainer'), skill: 'science-explainer', scene: 0, len: L('60–180 秒', '60–180 s'),
      desc: L('一个概念讲透：AI 人物主持，配图表和动作，配音驱动镜长，三轨分离交付。', 'One concept, an AI host, VO-driven shot lengths, stem delivery.'),
      stages: [
        [L('剧本与坐标级分镜表', 'Script & storyboard'), L('文字里能发现的错，不留到图上', 'Catch errors in text first'), L('对话模型', 'Chat model')],
        [L('人物定妆图', 'Character looks'), L('正面 / 侧面 / 背面，锁定为角色卡', 'Front/side/back, locked as a card'), 'MOSS-Image-SFT'],
        [L('按形象选音色，优化断句后配音', 'Pick voice, tune phrasing, narrate'), L('先听再定，配音时长作为镜长依据', 'Listen first; VO sets shot length'), 'MOSS-TTS-Nano'],
        [L('以实测配音时长回写镜长', 'Re-time shots to measured VO'), L('分镜表自动更新', 'Storyboard updates'), L('本地计算', 'Local')],
        [L('逐镜生成视频', 'Generate shots'), L('镜头锁死、嘴部不动、动作定格约 1 秒', 'Locked cam, no lip sync, ~1 s hold'), 'FastH3 Omni'],
        [L('配乐与音效', 'Music & SFX'), L('与解说节奏匹配', 'Matched to narration'), 'MiniMax-Music3'],
        [L('三轨交付', 'Stem delivery'), L('无声成片 + 人声 / 音效 / 背景音乐，全部 0 秒起等长', 'Silent MP4 + three stems, aligned'), L('时间线导出', 'Timeline export')],
      ],
      swap: L('原 skill 用云端图片和视频模型；本地版换成 MOSS-Image-SFT 与 FastH3 Omni，流程与检查点不变。', 'Original skill used cloud image/video models; local version swaps in MOSS-Image-SFT and FastH3 Omni.'),
    },
    motion: {
      title: L('动效讲解 / 品牌动画', 'Motion explainer / brand'), skill: 'motion-director', scene: -1, len: L('10–60 秒', '10–60 s'),
      desc: L('用 HTML + CSS + SVG 做可编辑的动效短片，确定性导出，不占用显存。', 'Editable HTML/CSS/SVG motion; deterministic export; no GPU.'),
      stages: [
        [L('从真实素材出发写 Brief', 'Brief from the real subject'), L('品牌、链接或已连接的素材', 'Brand, link or source'), L('对话模型', 'Chat model')],
        [L('锁定一个视觉前提', 'Lock one visual premise'), L('第 0 帧视线落点', 'Where the eye goes at frame 0'), 'Motion Studio'],
        [L('每个节拍三个状态', 'Three states per beat'), L('起始 · 动作中剪影 · 落定', 'Opening · mid-action · landed'), 'Motion Studio'],
        [L('动效与包装', 'Animate & package'), L('只在一处大胆，其余克制', 'One bold signature'), 'Motion Studio'],
        [L('确定性导出', 'Deterministic export'), L('Headless Chrome + FFmpeg', 'Headless Chrome + FFmpeg'), L('本地', 'Local')],
      ],
      swap: L('不需要生成模型，适合 M5 以下 Mac 等只开放语音的设备。', 'No generation model; good for voice-only devices.'),
    },
    shortfilm: {
      title: L('角色短片（多镜头）', 'Character short (multi-shot)'), skill: L('规划中', 'Planned'), scene: 4, len: L('30–120 秒', '30–120 s'),
      desc: L('角色卡锁定 + 分镜批量生成 + 接续延长，保证多镜头人物一致。', 'Locked cast + batch shots + continuation.'),
      stages: [[L('故事与分场', 'Story & scenes'), '', L('对话模型', 'Chat')], [L('角色卡', 'Character cards'), '', 'MOSS-Image-SFT'], [L('分镜表', 'Storyboard'), '', L('对话模型', 'Chat')], [L('批量生成 + 接续', 'Batch + continue'), '', 'FastH3 Omni'], [L('对白配音', 'Dialogue'), '', 'MOSS-TTS-Nano'], [L('剪辑导出', 'Edit & export'), '', L('时间线', 'Timeline')]],
      swap: L('需要新写一份 skill；参考现有两份的阶段和检查点写法。', 'Needs a new skill modelled on the existing two.'),
    },
    remake: {
      title: L('参考视频改编', 'Remix a reference'), skill: 'character-replacement', scene: 5, len: L('跟随参考', 'Follows source'),
      desc: L('导入参考视频，按分段换角色或用深度 / 姿态做结构控制。', 'Import a reference; recast per segment or use structure control.'),
      stages: [[L('导入与分段', 'Import & segment'), '', 'video-link-import'], [L('逐段提示词', 'Per-segment prompts'), '', L('对话模型', 'Chat')], [L('换角色 / 结构控制', 'Recast / structure'), '', 'FastH3 Omni + ControlNet'], [L('接续与拼接', 'Continue & assemble'), '', L('时间线', 'Timeline')]],
      swap: L('已有 skill；结构控制需要服务启动时加载 ControlNet。', 'Existing skill; structure control needs ControlNet loaded.'),
    },
  });

  P.recipes = function (rest) {
    const R = RECIPES();
    if (rest[0] && R[rest[0]]) return recipeDetail(rest[0], R[rest[0]]);
    const cats = [L('全部', 'All'), L('科普讲解', 'Explainers'), L('动效', 'Motion'), L('短片', 'Shorts'), L('改编', 'Remix')];
    const catIds = [null, 'explainer', 'motion', 'shortfilm', 'remake'];
    const rc = S.ui.recipeCat || 0;
    const html = `<h1 class="hero">${L('配方与技能', 'Recipes & skills')}</h1><p class="hero-sub">${L('把一类成片的完整流程固定下来：阶段、检查点、提示词和模型都已配好', 'Fixed end-to-end flows with stages, gates, prompts and models')}</p>
      <div class="row" style="justify-content:center;margin-bottom:18px"><div class="pills">${cats.map((c, i) => `<button class="pill ${i === rc ? 'active' : ''}" data-act="rcat" data-v="${i}">${c}</button>`).join('')}</div></div>
      <div class="grid g2" style="position:relative">
        ${pin('new', L('配方页', 'Recipes page'), L('第一版只放 4 个配方：2 个已有 skill（科普、动效）可以直接展示，换角色已有 skill，角色短片规划中。宁少要准，每个配方都要在固定的本地模型组合上验证过（清单 D1、E 组）。', 'Four recipes; each verified on the fixed local bundle.'), 'left:-26px;top:0')}
        ${Object.entries(R).filter(([id]) => !catIds[rc] || catIds[rc] === id).map(([id, r]) => `<a class="card hover" href="#/recipes/${id}" style="display:grid;grid-template-columns:220px 1fr;gap:16px;color:inherit">
          ${r.scene < 0 ? '<div class="thumb grad-6"><div class="ph" style="font-size:22px;font-weight:700;color:#d9ccff">MOTION</div></div>' : sceneThumb(r.scene, '', { caption: false })}
          <div><div class="row"><h3 style="margin:0">${r.title}</h3><span class="badge accent">${r.skill}</span></div><div class="muted" style="margin:6px 0">${r.desc}</div>
          <div class="row wrap" style="gap:6px"><span class="badge">${r.len}</span><span class="badge">${r.stages.length} ${L('个阶段', 'stages')}</span>${id === 'shortfilm' ? `<span class="badge warn">${L('规划中', 'Planned')}</span>` : `<span class="badge ok">${L('本地可跑', 'Runs locally')}</span>`}</div></div></a>`).join('')}
      </div>
      <h2>${L('同一份技能，三个入口', 'One skill, three entry points')}</h2>
      <div class="grid g3">
        <div class="card"><h3>${I.canvas} ${L('画布', 'Canvas')}</h3><div class="muted">${L('点配方 → 填几个参数 → 在画布上生成阶段结构，用户逐个推进或交给助手。', 'Pick a recipe, fill a few fields, get the stage structure on canvas.')}</div></div>
        <div class="card"><h3>${I.chat} ${L('AI 助手', 'Assistant')}</h3><div class="muted">${L('在对话里说需求，或输入', 'Describe the goal, or type')} <span class="skill-chip">/science-explainer</span>${L('；助手按同一份阶段推进。', '; same stages.')}</div></div>
        <div class="card"><h3>${I.terminal} CLI</h3><div class="muted"><code>opendirector</code> ${L('命令和外部 agent（Claude Code、Codex 等）读取同一份 SKILL.md。', 'commands and external agents read the same SKILL.md.')}</div></div>
      </div>`;
    return { html, title: L('配方与技能', 'Recipes') };
  };

  function recipeDetail(id, r) {
    const html = `<div class="row" style="margin-bottom:14px"><a class="btn sm ghost" href="#/recipes">${I.chev.replace('<svg', '<svg style="transform:rotate(180deg)"')}${L('全部配方', 'All recipes')}</a></div>
      <div class="grid" style="grid-template-columns:1.3fr 1fr;gap:18px">
        <div>
          <div class="row"><h2 style="margin:0">${r.title}</h2><span class="badge accent">${r.skill}</span></div>
          <p class="muted">${r.desc}</p>
          <div class="callout info" style="margin-bottom:14px;position:relative">${I.info}<div>${r.swap}</div>
            ${pin('change', L('本地化改造', 'Localised'), L('配方里每个阶段都写明用哪个本地模型。科普配方原来依赖云端模型，这是第一条需要移植到本地组合的配方（清单 D1）。', 'Each stage names its local model; explainer needs porting from cloud.'), 'right:-8px;top:-8px')}</div>
          <div class="card" style="padding:0;position:relative">
            ${pin('new', L('阶段与检查点', 'Stages & gates'), L('每个阶段有完成条件。阶段确认模式下每步停下等用户确认；一次性模式下助手自动审查并迭代，只在需要创作决定时停下。模式在第一轮确定后不再切换（与 science-explainer 一致）。', 'Each stage has a done gate; staged vs one-shot mode fixed after round one.'), 'right:10px;top:10px')}
            ${r.stages.map(([a, b, m], i) => `<div class="row" style="padding:12px 16px;border-bottom:1px solid var(--line);gap:12px"><span class="step cur" style="margin:0"><i>${i + 1}</i></span><div style="flex:1"><b style="font-weight:500">${a}</b>${b ? `<div class="dim" style="font-size:12px">${b}</div>` : ''}</div><span class="badge">${m}</span></div>`).join('')}
          </div>
        </div>
        <div class="col" style="gap:12px">
          <div class="card">${r.scene < 0 ? '<div class="thumb grad-6"><div class="ph" style="font-size:22px;font-weight:700;color:#d9ccff">MOTION</div></div>' : sceneThumb(r.scene)}</div>
          <div class="card" style="position:relative">
            ${pin('new', L('开始前只问必要的', 'Ask only what matters'), L('启动配方只需要主题、时长、画幅和执行模式；其余（风格、角色、音色）可以留给助手先提案。', 'Only topic, length, ratio, mode up front.'), 'right:10px;top:10px')}
            <h3>${L('开始', 'Start')}</h3>
            <span class="label">${L('主题', 'Topic')}</span><input class="input" value="${id === 'motion' ? L('OpenDirector 0.2 发布', 'OpenDirector 0.2 launch') : L('为什么天空是蓝的', 'Why is the sky blue')}">
            <div class="grid g2" style="margin-top:10px"><div><span class="label">${L('时长', 'Length')}</span><select class="select"><option>90 ${L('秒', 's')}</option><option>60 ${L('秒', 's')}</option><option>180 ${L('秒', 's')}</option></select></div><div><span class="label">${L('画幅', 'Ratio')}</span><select class="select"><option>16:9</option></select></div></div>
            <span class="label" style="margin-top:10px">${L('执行模式', 'Mode')}</span>
            <div class="seg" style="width:100%"><button class="${S.ui.rmode !== 'one' ? 'on' : ''}" style="flex:1" data-act="rmode" data-v="staged">${L('阶段确认', 'Staged')}</button><button class="${S.ui.rmode === 'one' ? 'on' : ''}" style="flex:1" data-act="rmode" data-v="one">${L('一次性生成', 'One-shot')}</button></div>
            <div class="dim" style="font-size:11.5px;margin-top:6px">${S.ui.rmode === 'one' ? L('助手自己审查并迭代，只在需要创作取舍时停下来问你。', 'The assistant reviews and iterates on its own; it stops only for creative calls.') : L('每个阶段做完停下，等你确认再进入下一阶段。', 'Stops after every stage for your OK.')}</div>
            <div class="kv" style="margin-top:12px"><dt>${L('预计用时', 'Est. time')}</dt><dd>${id === 'motion' ? L('约 10 分钟', '~10 min') : L('约 25 分钟', '~25 min')} <span class="badge warn">${L('待实测', 'TBD')}</span></dd><dt>${L('需要的模型', 'Needs')}</dt><dd>${id === 'motion' ? L('对话模型', 'Chat model') : L('视频 · 图片 · 配音 · 音乐（可选）', 'Video · image · voice · music (opt.)')}</dd><dt>${L('费用', 'Cost')}</dt><dd>${L('本地生成，不计费', 'Local, free')}</dd></div>
            <div class="row" style="margin-top:14px"><button class="btn primary" data-act="r-start" data-v="${id}">${I.spark}${L('在画布中开始', 'Start on canvas')}</button><button class="btn" data-act="r-hand">${I.chat}${L('交给助手', 'Hand to assistant')}</button></div>
          </div>
          <div class="card"><h3>${L('用到的提示词框架', 'Frameworks used')}</h3><div class="row wrap" style="gap:6px">${[L('分镜表（坐标级）', 'Storyboard (coordinates)'), L('人物一致性卡', 'Character card'), L('音色选择与断句', 'Voice & phrasing'), L('H3 参考模式结构', 'H3 reference structure'), L('镜头锁死规则', 'Locked-camera rules')].map((t) => `<a class="badge accent" href="#/prompts">${t}</a>`).join('')}</div></div>
        </div>
      </div>${id === 'motion' && OD.motionExamples ? `<h2 style="margin-top:26px">${L('一句话出动效成片 · 示例', 'One line to a motion cut · examples')}</h2><p class="muted" style="margin-top:-6px">${L('每个示例就是一句话。点「让 Agent 跑一遍」，助手在空白画布上按 motion-director 自己走完：写 Brief、备素材、编排、逐帧自检、渲染放回画布，全程可停。', 'Each example is one sentence. Click “Let the agent run it” and the assistant follows motion-director on a blank canvas: brief, inputs, composition, frame checks, render; stoppable at any step.')}</p>${OD.motionExamples()}` : ''}`;
    return { html, title: r.title };
  }

  /* ---------------- 提示词框架 ---------------- */
  const FW = () => [
    { id: 'cam', layer: 'L2', cat: L('运镜', 'Camera'), icon: 'camera', name: L('运镜词典 · 12 种', 'Camera moves · 12'), model: 'FastH3 Omni', ver: 'v0.3', sample: 2,
      tpl: L('镜头 <s>推镜头 | 拉远 | 横移 | 环绕 | 仰拍 | 俯拍</s>，速度 <s>缓慢 | 中速</s>，从 <s>起始景别</s> 到 <s>结束景别</s>。\n主体始终保持在画面 <s>左三分之一</s>。\n结尾 <s>1</s> 秒保持静止，便于剪辑衔接。', 'Camera <s>push in | pull out | truck | orbit | low | high</s>, <s>slow | medium</s>, from <s>start framing</s> to <s>end framing</s>.\nKeep subject on the <s>left third</s>.\nHold still for the last <s>1</s> s for editing.') },
    { id: 'shot', layer: 'L2', cat: L('景别', 'Framing'), icon: 'eye', name: L('景别与构图', 'Framing & composition'), model: 'FastH3 Omni', ver: 'v0.2', sample: 0,
      tpl: L('<s>远景 | 全景 | 中景 | 近景 | 特写</s>，<s>平视 | 仰视 | 俯视</s>，主体占画面高度 <s>约 2/3</s>，背景 <s>虚化 | 清晰</s>。', '<s>wide | full | medium | close | extreme close</s>, <s>eye | low | high</s> angle, subject <s>~2/3</s> of height, background <s>soft | sharp</s>.') },
    { id: 'light', layer: 'L2', cat: L('光线', 'Light'), icon: 'sun', name: L('光线氛围', 'Lighting moods'), model: 'FastH3 Omni · MOSS-Image-SFT', ver: 'v0.2', sample: 1,
      tpl: L('<s>晨光 | 正午 | 黄金时刻 | 蓝调 | 夜景霓虹</s>，主光从 <s>左后方</s>，<s>柔和 | 硬朗</s>，保留 <s>轮廓光</s>。', '<s>dawn | noon | golden | blue hour | neon</s>, key from <s>back-left</s>, <s>soft | hard</s>, keep <s>rim light</s>.') },
    { id: 'char', layer: 'L2', cat: L('角色一致性', 'Consistency'), icon: 'user', name: L('人物一致性卡', 'Character card'), model: 'MOSS-Image-SFT · FastH3 Omni', ver: 'v0.4', sample: 5,
      tpl: L('角色：<s>名字</s>\n不可变：<s>发型、发色、服装主色、体型、标志物</s>\n可变：<s>表情、动作、手持物</s>\n参考：@<s>正面</s> @<s>侧面</s> @<s>背面</s>\n禁止：<s>改变年龄、换装、多出人物</s>', 'Character: <s>name</s>\nFixed: <s>hair, outfit colour, build, signature item</s>\nVariable: <s>expression, action, props</s>\nRefs: @<s>front</s> @<s>side</s> @<s>back</s>\nNever: <s>age change, outfit swap, extra people</s>') },
    { id: 'voice', layer: 'L2', cat: L('音色语气', 'Voice'), icon: 'mic', name: L('音色选择与断句', 'Voice & phrasing'), model: 'MOSS-TTS-Nano', ver: 'v0.2', sample: 4,
      tpl: L('先按人物形象选 3 个候选音色试听同一句。\n语气：<s>轻松好奇 | 沉稳权威 | 温暖亲切</s>\n断句：每句不超过 <s>18</s> 字，在 <s>逗号</s> 处停顿 <s>0.3</s> 秒。', 'Audition 3 voices on one line.\nTone: <s>curious | authoritative | warm</s>\nPhrasing: ≤ <s>18</s> chars per line, pause <s>0.3</s> s at <s>commas</s>.') },
    { id: 'color', layer: 'L2', cat: L('色彩', 'Colour'), icon: 'palette', name: L('色彩与调色', 'Colour & grade'), model: 'FastH3 Omni · MOSS-Image-SFT', ver: 'v0.1', sample: 3,
      tpl: L('主色 <s>青蓝</s>，辅色 <s>暖黄</s>，饱和度 <s>中</s>，对比 <s>柔和</s>，颗粒 <s>轻微</s>。全片所有镜头沿用同一组色彩描述。', 'Primary <s>cyan-blue</s>, accent <s>warm yellow</s>, <s>medium</s> saturation, <s>soft</s> contrast, <s>light</s> grain. Reuse for every shot.') },
    { id: 'board', layer: 'L2', cat: L('分镜表', 'Storyboard'), icon: 'table', name: L('坐标级分镜表', 'Coordinate storyboard'), model: L('对话模型', 'Chat model'), ver: 'v2.1', sample: 2,
      tpl: L('| 镜号 | 时长（按配音实测） | 画面（主体位置 x,y） | 运镜 | 旁白 | 动作定格 |\n| 1 | <s>6.2s</s> | <s>小蓝 (0.3,0.6)，棱镜 (0.6,0.5)</s> | <s>固定</s> | <s>……</s> | <s>1s</s> |', '| # | length (measured) | frame (x,y) | camera | VO | hold |\n| 1 | <s>6.2s</s> | <s>Lan (0.3,0.6), prism (0.6,0.5)</s> | <s>static</s> | <s>…</s> | <s>1s</s> |') },
    { id: 'h3', layer: 'L1', cat: L('模型适配', 'Model'), icon: 'video', name: L('H3 参考模式结构', 'H3 reference structure'), model: 'FastH3 Omni · MiniMax-H3', ver: L('已有', 'existing'), sample: 1,
      tpl: L('（h3-prompt-optimization）保留所有 @ 参考标记、场景、对白和交付约束，只润色描述。\n（h3-official-prompt-optimization）改写为：指令行 + integrated_multimodal_description + overall_soundscape + non_diegetic_music。', '(h3-prompt-optimization) keep all @ refs, scene, dialogue, constraints.\n(h3-official-…) instruction + integrated_multimodal_description + overall_soundscape + non_diegetic_music.') },
    { id: 'dialog', layer: 'L2', cat: L('对白', 'Dialogue'), icon: 'chat', name: L('人物对白细化', 'Dialogue pass'), model: L('对话模型', 'Chat model'), ver: 'v0.1', sample: 5,
      tpl: L('为 <s>角色</s> 在 <s>场景</s> 写对白：符合 <s>人物小传</s>，每句可在 <s>3</s> 秒内说完，标出 <s>停顿</s> 和 <s>重音</s>。', 'Write lines for <s>character</s> in <s>scene</s>: true to <s>bio</s>, each ≤ <s>3</s> s, mark <s>pauses</s> and <s>stress</s>.') },
  ];

  P.prompts = function () {
    const list = FW();
    const layers = [['L1', L('模型适配', 'Model adapters'), L('每个模型的提示词结构和禁忌', 'Prompt structure per model')], ['L2', L('创作手法', 'Craft'), L('运镜、景别、光线、一致性、音色、色彩、分镜、对白', 'Camera, framing, light, consistency, voice, colour, boards, dialogue')], ['L3', L('成品配方', 'Recipes'), L('从想法到成片的分阶段流程', 'Staged idea-to-film flows')]];
    const html = `<h1 class="hero">${L('提示词框架', 'Prompt frameworks')}</h1><p class="hero-sub">${L('经过本地模型验证的提示词，带槽位、示例和版本；画布、助手和 CLI 共用', 'Prompts verified on local models, with slots, samples and versions')}</p>
      <div class="grid g3" style="margin-bottom:18px;position:relative">
        ${pin('new', L('三层结构', 'Three layers'), L('L1 模型适配（已有 H3 两份）、L2 创作手法（基本空白，本轮重点）、L3 成品配方（见配方页）。清单 E3 要求的运镜、角色一致性、音色、色彩都在 L2。', 'L1 exists for H3; L2 is the focus; L3 lives in Recipes.'), 'left:-26px;top:0')}
        ${layers.map(([k, a, b], i) => `<div class="card ${i === 1 ? 'sel' : ''}"><div class="row"><span class="badge accent">${k}</span><b>${a}</b></div><div class="dim" style="font-size:12px;margin-top:4px">${b}</div><div style="margin-top:8px;font-size:12px" class="muted">${i === 0 ? L('2 份（已有）', '2 (existing)') : i === 1 ? L('8 份 · 本轮新增', '8 · new this round') : L('4 个配方', '4 recipes')}</div></div>`).join('')}
      </div>
      <div class="row between"><div class="pills">${[L('全部', 'All'), L('运镜', 'Camera'), L('景别', 'Framing'), L('光线', 'Light'), L('角色一致性', 'Consistency'), L('音色语气', 'Voice'), L('色彩', 'Colour'), L('分镜表', 'Storyboard'), L('对白', 'Dialogue'), L('模型适配', 'Model')].map((c, i) => `<button class="pill ${i === (S.ui.fwCat || 0) ? 'active' : ''}" data-act="fwcat" data-v="${i}">${c}</button>`).join('')}</div><button class="btn sm" data-act="toast" data-msg="${L('从一份已有框架复制开始，保存后带版本号', 'Start from a copy of an existing framework; saved with a version')}">${I.plus}${L('新建我的框架', 'New framework')}</button></div>
      <div class="grid g3" style="margin-top:14px">
        ${list.filter((f, i) => !(S.ui.fwCat) || ['cam', 'shot', 'light', 'char', 'voice', 'color', 'board', 'dialog', 'h3'][S.ui.fwCat - 1] === f.id).map((f) => `<div class="card hover" data-fw="${f.id}" style="padding:0;overflow:hidden">${sceneThumb(f.sample, `<span class="tag badge accent">${f.layer} · ${f.cat}</span><span class="tag-r badge">${f.ver}</span>`, { caption: false }).replace('class="thumb"', 'class="thumb" style="border-radius:0;aspect-ratio:16/7"')}
          <div style="padding:12px"><div class="row">${I[f.icon]}<b>${f.name}</b></div><div class="dim" style="font-size:11.5px;margin:4px 0 8px">${L('验证于', 'Verified on')} ${f.model}</div>
          <div class="tpl" style="max-height:72px;overflow:hidden;font-size:11px">${fmt(f.tpl)}</div></div></div>`).join('')}
      </div>`;
    return {
      html, title: L('提示词框架', 'Prompt frameworks'),
      after(main) { main.querySelectorAll('[data-fw]').forEach((n) => n.addEventListener('click', () => fwModal(list.find((f) => f.id === n.dataset.fw)))); },
    };
  };
  const fmt = (t) => t.replace(/<s>(.*?)<\/s>/g, '<span class="slot">$1</span>');
  let slotN = 0;
  const fmtPick = (t) => t.replace(/<s>(.*?)<\/s>/g, (_, v) => { slotN += 1; const opts = v.split('|').map((x) => x.trim()); return `<span class="slot pick" id="slot${slotN}" data-act="slot" data-opts="${opts.join('|')}">${opts[0]}${opts.length > 1 ? ' ▾' : ''}</span>`; });

  function fwModal(f) {
    OD.modal(`${f.name} <span class="badge accent">${f.layer} · ${f.cat}</span> <span class="badge">${f.ver}</span>`, `
      <div class="grid" style="grid-template-columns:1.2fr 1fr;gap:16px">
        <div><span class="label">${L('框架（紫色为可填槽位，点一下换选项）', 'Framework (purple slots: click to choose)')}</span><div class="tpl" id="fwTpl">${fmtPick(f.tpl)}</div>
          <span class="label" style="margin-top:12px">${L('填好的示例', 'Filled example')}</span><div class="tpl">${L('镜头缓慢推镜头，从中景到近景。小蓝保持在画面左三分之一，指向光束。结尾 1 秒保持静止。', 'Slow push-in from medium to close. Lan stays on the left third pointing at the beam. Hold 1 s.')}</div>
          <div class="kv" style="margin-top:12px"><dt>${L('验证于', 'Verified on')}</dt><dd>${f.model}</dd><dt>${L('来源', 'Source')}</dt><dd>${f.layer === 'L1' ? 'packages/agent/skills/h3-*' : L('维护者整理 · 示例与种子一起保存', 'Curated · sample stored with seed')}</dd><dt>${L('语言', 'Languages')}</dt><dd>${L('中文 / English', 'Chinese / English')}</dd></div></div>
        <div><span class="label">${L('示例输出（同一种子）', 'Sample output (same seed)')}</span>${sceneThumb(f.sample)}
          <div class="col" style="margin-top:12px"><button class="btn primary" data-act="fw-insert">${I.plus}${L('插入到选中节点', 'Insert into selected node')}</button><button class="btn" data-act="fw-agent" data-v="${f.name}">${I.spark}${L('让助手按框架填写', 'Let the assistant fill it')}</button><button class="btn ghost" data-act="toast" data-msg="${L('已复制为「我的框架」v0.1，可以自由修改', 'Duplicated as “My framework” v0.1')}">${I.note}${L('复制一份自己改', 'Duplicate & edit')}</button></div></div>
      </div>`);
  }

  /* ---------------- 专业工具 ---------------- */
  P.tools = function () {
    const hw = HW[S.hw];
    const T = [
      [L('视频', 'Video'), [
        ['keep', L('接续 / 延长', 'Continue / extend'), L('画面和声音从上一段结尾接着生成', 'Picture and sound continue seamlessly'), 'video'],
        ['keep', L('局部重拍', 'Partial reshoot'), L('重画某个时间段，其余保持', 'Regenerate a time range'), 'video'],
        ['keep', L('视频编辑（框选重绘）', 'Region edit'), L('框选区域重画，跑两遍让修改从片头出现', 'Two passes so edits start at frame 0'), 'video'],
        ['keep', L('字幕擦除', 'Subtitle removal'), L('擦掉画面里已有的字幕', 'Remove burned-in subtitles'), 'video'],
        ['keep', L('结构控制（深度 / 姿态）', 'Structure control'), L('需加载 ControlNet', 'Needs ControlNet'), 'video'],
        ['keep', L('关键帧', 'Keyframes'), L('最多 8 张图固定到指定时间点', 'Pin up to 8 images in time'), 'video'],
        ['keep', L('首尾帧', 'First & last frame'), L('fasth3_dual · 20 步', 'fasth3_dual · 20 steps'), 'video'],
        ['keep', L('深度动作捕捉', 'Depth capture'), L('Video-Depth-Anything', 'Video-Depth-Anything'), 'video'],
        ['keep', L('视频脱模', 'Video blockout'), L('SAM 3 + Depth Anything 3 + SAM 3D Body', 'SAM 3 + DA3 + SAM 3D Body'), 'video'],
      ]],
      [L('创作辅助（本轮新增）', 'Creative helpers (new)'), [
        ['new', L('分镜表批量生成', 'Batch from storyboard'), L('一行一镜，按显存排队', 'One row, one shot; queued'), 'video'],
        ['new', L('角色 / 风格锁定', 'Character / style lock'), L('多镜头一致', 'Consistency across shots'), 'image'],
        ['new', L('运镜与景别模板', 'Camera & framing'), L('生成面板上方的手法条', 'Craft bar above the composer'), 'video'],
        ['new', L('色彩统一', 'Colour match'), L('按风格锁定统一色调', 'Match grade to style lock'), 'video'],
        ['new', L('剧本字幕', 'Script subtitles'), L('按剧本和配音时长对齐', 'Aligned to script & VO'), 'tts'],
        ['new', L('平台比例导出', 'Platform export'), L('16:9 已有；9:16 需重新取景', '16:9 now; 9:16 needs reframing'), 'video'],
      ]],
      [L('规划中', 'Planned'), [
        ['ask', L('图片多角度', 'Multi-angle image'), L('补充同一主体的不同机位', 'New camera angles of a subject'), 'image'],
        ['ask', L('智能打光', 'Relight'), L('依赖合适的本地模型', 'Needs a suitable local model'), 'image'],
        ['ask', L('画质增强', 'Upscale'), L('依赖合适的本地模型', 'Needs a suitable local model'), 'video'],
        ['ask', L('字幕识别（ASR）', 'Transcription'), L('等上游转写接口', 'Waiting on upstream'), 'asr'],
      ]],
    ];
    const tag = { keep: `<span class="badge">${L('已有', 'Existing')}</span>`, new: `<span class="badge accent">${L('新增', 'New')}</span>`, ask: `<span class="badge warn">${L('规划中', 'Planned')}</span>` };
    const html = `<h1 class="hero">${L('专业工具', 'Pro tools')}</h1><p class="hero-sub">${L('给专业创作者的精细控制；每个工具也能被助手调用', 'Fine control for pros; every tool is callable by the assistant')}</p>
      <div style="position:relative">${pin('new', L('按本机能力显示', 'Availability per device'), L('工具卡右上角显示在当前硬件档位下能不能用。左侧切到「M5 以下 Mac」档位时，视频类工具会显示「连远程服务」。大部分视频工具已经在代码里实现，本轮主要补「创作辅助」一组（清单 F1 第 2 条、G3）。', 'Shows availability on this hardware; most video tools already exist.'), 'left:-26px;top:0')}</div>
      ${T.map(([sec, items]) => `<h2>${sec}</h2><div class="grid g3">${items.map(([k, a, b, cap]) => `<div class="card hover" data-act="tool" data-k="${k}" data-a="${a}" data-b="${b}" data-cap="${cap}"><div class="row between"><b>${a}</b>${tag[k]}</div><div class="dim" style="font-size:12px;margin:4px 0 10px">${b}</div><div class="row between"><span class="dim" style="font-size:11px">${L('画布 · 助手 · CLI', 'Canvas · assistant · CLI')}</span>${({ ok: `<span class="badge ok">${L('本机可用', 'Available')}</span>`, test: `<span class="badge warn">${L('待实测', 'Needs test')}</span>`, remote: `<span class="badge info">${L('连远程服务', 'Remote')}</span>`, soon: `<span class="badge">${L('即将支持', 'Soon')}</span>` })[hw.caps[cap]]}</div></div>`).join('')}</div>`).join('')}`;
    return { html, title: L('专业工具', 'Pro tools') };
  };

  /* ---------------- 角色与资产 ---------------- */
  P.library = function (rest) {
    const tab = rest[0] || 'cast';
    const tabs = [['cast', L('角色', 'Characters')], ['scene', L('场景', 'Scenes')], ['style', L('风格', 'Styles')], ['voice', L('音色', 'Voices')], ['history', L('生成历史', 'History')]];
    let body = '';
    if (tab === 'voice') {
      const voices = [[L('清亮少年', 'Bright youth'), L('男 · 少年 · 中文', 'M · youth · zh'), true], [L('温暖讲述', 'Warm narrator'), L('女 · 成年 · 中文', 'F · adult · zh'), false], [L('沉稳纪录片', 'Calm documentary'), L('男 · 中年 · 中文', 'M · middle · zh'), false], [L('活泼主播', 'Lively host'), L('女 · 青年 · 中英', 'F · young · zh/en'), false], ['Narrator EN', L('男 · 成年 · 英文', 'M · adult · en'), false], [L('我的声音（已授权）', 'My voice (consented)'), L('自建 · 带参考录音', 'Custom · with reference'), false]];
      const lb = S.ui.lib || (S.ui.lib = { vtab: 0, fav: { 1: true }, playing: -1, cast: 0, style: 0, mine: [] });
      const allV = voices.concat(lb.mine.map((n) => [n, L('自建 · 带参考录音', 'Custom · with reference'), false]));
      const shown = allV.map((v, i) => [v, i]).filter(([v, i]) => lb.vtab === 0 || (lb.vtab === 1 ? i >= 5 : lb.fav[i]));
      body = `<div class="row between"><div class="pills">${[L('全部音色', 'All'), L('我的音色', 'Mine'), L('收藏', 'Favourites')].map((c, i) => `<button class="pill ${i === lb.vtab ? 'active' : ''}" data-act="vtab" data-v="${i}">${c}</button>`).join('')}</div><div class="row"><select class="select" style="width:auto"><option>${L('性别', 'Gender')}</option></select><select class="select" style="width:auto"><option>${L('语言', 'Language')}</option></select><button class="btn sm primary" data-act="voice-new">${I.plus}${L('创建音色', 'Create voice')}</button></div></div>
        <div class="grid g3" style="margin-top:14px;position:relative">${pin('keep', L('音色库沿用现有', 'Existing voice library'), L('现有的音色库（全部 / 我的 / 收藏、试听、创建音色）保留。本地 MOSS-TTS-Nano 需要带参考录音的已注册音色，创建时要填写授权录音 ID。新增：音色可以绑定到角色卡。', 'Existing library kept; voices can now bind to a character card.'), 'left:-26px;top:0')}
        ${shown.map(([[a, b, bound], i]) => `<div class="voice ${lb.playing === i ? 'on' : ''}"><span class="play" data-act="vplay" data-v="${i}">${lb.playing === i ? I.pause : I.play}</span><div style="flex:1;min-width:0"><b style="font-weight:500">${a}</b><div class="dim" style="font-size:11.5px">${lb.playing === i ? `<span class="wave anim" style="display:inline-block;width:90px;height:10px;vertical-align:middle"></span> ${L('试听中', 'Playing')}` : `${b} · MOSS-TTS-Nano`}</div></div>${bound ? `<span class="lock">${I.lock}${L('小蓝', 'Lan')}</span>` : `<button class="icon-btn ${lb.fav[i] ? 'faved' : ''}" data-act="vfav" data-v="${i}">${I.star}</button>`}</div>`).join('') || `<div class="empty-hint" style="grid-column:1/-1">${L('这里还没有音色', 'Nothing here yet')}</div>`}</div>`;
    } else if (tab === 'cast') {
      body = `<div class="grid" style="grid-template-columns:1fr 1.4fr;gap:16px">
        <div class="card" style="position:relative">${pin('new', L('角色卡', 'Character card'), L('角色卡是项目对象：定妆图（多视角）、不可变特征、可变特征、绑定音色、使用它的镜头。用户和助手都可以创建、修改；修改后提示受影响的镜头。', 'A project object: looks, fixed/variable traits, voice, shots using it.'), 'right:10px;top:10px')}
          <div class="row"><h3 style="margin:0">${L('小蓝', 'Lan')}</h3><span class="lock">${I.lock}${L('已锁定', 'Locked')}</span></div>
          <div class="grid g3" style="margin:10px 0">${[L('正面', 'Front'), L('侧面', 'Side'), L('背面', 'Back')].map((v) => `<div><div class="thumb" style="aspect-ratio:3/4">${scene(5, { caption: false })}</div><div class="dim" style="font-size:11px;text-align:center;margin-top:4px">${v}</div></div>`).join('')}</div>
          <div class="kv"><dt>${L('不可变', 'Fixed')}</dt><dd>${L('短发、圆脸、蓝色卫衣、身高比例', 'Short hair, round face, blue hoodie, proportions')}</dd><dt>${L('可变', 'Variable')}</dt><dd>${L('表情、手势、手持物', 'Expression, gestures, props')}</dd><dt>${L('音色', 'Voice')}</dt><dd>${L('清亮少年', 'Bright youth')} · MOSS-TTS-Nano</dd><dt>${L('使用于', 'Used in')}</dt><dd>${L('科普短片 · 6 个镜头', 'Explainer · 6 shots')}</dd></div>
          <div class="row" style="margin-top:12px"><button class="btn sm">${L('生成新视角', 'New view')}</button><button class="btn sm">${L('编辑描述', 'Edit')}</button><button class="btn sm ghost">${L('解锁', 'Unlock')}</button></div></div>
        <div><div class="row between"><h3 style="margin:0">${L('我的角色', 'My characters')}</h3><div class="row"><button class="btn sm">${I.upload}${L('导入已有素材', 'Import')}</button><button class="btn sm primary" data-act="char-gen">${I.plus}${L('生成新角色', 'Generate')}</button></div></div>
          <div class="grid g4" style="margin-top:12px">${[[L('小蓝', 'Lan'), 5], [L('林教授', 'Prof. Lin'), 4], [L('纸船', 'Paper boat'), 1], [L('阿乐', 'Le'), 0], [L('店长', 'Manager'), 3]].map(([n, s]) => `<div class="card hover" style="padding:8px"><div class="thumb" style="aspect-ratio:3/4">${scene(s, { caption: false })}</div><div style="margin-top:6px">${n}</div></div>`).join('')}<div class="card hover" style="padding:8px;display:grid;place-items:center;color:var(--text-3)">${I.plus}<span>${L('新建', 'New')}</span></div></div>
          <h3 style="margin-top:18px">${L('从模板开始', 'From a template')}</h3><div class="row wrap" style="gap:6px">${[L('科普主持人', 'Explainer host'), L('纪录片旁白者', 'Documentary narrator'), L('卡通吉祥物', 'Cartoon mascot'), L('产品讲解员', 'Product presenter')].map((t) => `<button class="pill" data-act="char-gen" data-v="${t}">${t}</button>`).join('')}</div></div></div>`;
    } else if (tab === 'style') {
      const ls = (S.ui.lib && S.ui.lib.style) || 0;
      body = `<div class="grid g4">${[[L('柔和扁平插画', 'Soft flat illustration'), 0], [L('胶片纪录', 'Film documentary'), 3], [L('黄金时刻写实', 'Golden-hour realism'), 1], [L('夜景霓虹', 'Neon night'), 3], [L('清新科普', 'Bright explainer'), 4], [L('暖色手绘', 'Warm hand-drawn'), 5]].map(([n, s], i) => `<div class="card hover ${i === ls ? 'sel' : ''}" data-act="style-pick" data-v="${i}" data-n="${n}" style="padding:0;overflow:hidden">${sceneThumb(s, i === ls ? `<span class="tag lock">${I.lock}${L('当前项目', 'This project')}</span>` : '', { caption: false }).replace('class="thumb"', 'class="thumb" style="border-radius:0"')}<div style="padding:10px"><b style="font-weight:500">${n}</b><div class="dim" style="font-size:11.5px">${L('色彩 · 光线 · 质感 · 禁止项', 'Colour · light · texture · don’ts')}</div></div></div>`).join('')}</div>`;
    } else {
      body = `<div class="empty-hint">${I.folder}<div>${L('这一栏沿用现有的资产列表与生成历史，原型不重画。', 'Uses the existing asset list and history; not redrawn here.')}</div></div>`;
    }
    const html = `<div class="topline"><h2 style="margin:0">${L('角色与资产', 'Cast & assets')}</h2><span class="spacer"></span><div class="pills">${tabs.map(([k, n]) => `<a class="pill ${tab === k ? 'active' : ''}" href="#/library/${k}" style="display:inline-flex;align-items:center">${n}</a>`).join('')}</div></div>${body}`;
    return { html, title: L('角色与资产', 'Cast & assets') };
  };

  /* ---------------- Agent 与集成 ---------------- */
  P.integrations = function () {
    const harness = [['OpenDirector 内置', 'Built-in', 'ok'], ['Claude Code', 'Claude Code', 'ok'], ['Codex', 'Codex', 'ok'], ['OpenCode', 'OpenCode', 'ok'], ['Antigravity', 'Antigravity', 'ok'], ['Pi', 'Pi', 'ok'], ['DeepSeek Harness', 'DeepSeek Harness', S.ui.agentInstalled ? 'ok' : ''], ['JiuwenSwarm', 'JiuwenSwarm', '']];
    const mcp = [['Blender', L('3D 场景布置、白模、相机路径', '3D layout, blockout, camera paths'), 'ask'], [L('本地文件夹', 'Local folder'), L('素材随取随用', 'Use assets in place'), 'keep'], ['Figma', L('导入品牌素材给 Motion', 'Brand assets for Motion'), 'ask'], [L('浏览器', 'Browser'), L('从网页链接导入参考视频（video-link-import）', 'Import reference videos (video-link-import)'), 'keep']];
    const html = `<h1 class="hero">${L('Agent 与集成', 'Agents & integrations')}</h1><p class="hero-sub">${L('用你喜欢的 agent 驱动 OpenDirector；也让 OpenDirector 调用外部工具', 'Drive OpenDirector from your agent; let it call external tools')}</p>
      <div class="grid g2" style="gap:16px">
        <div class="card" style="position:relative">${pin('keep', L('Harness 机制不变', 'Harness unchanged'), L('沿用现有的 harness 接入和 CLI 机制（清单 H1）。这里只把检测状态和「同一套技能」讲清楚。', 'Existing harness and CLI kept as is (H1).'), 'right:10px;top:10px')}
          <h3>${L('助手引擎', 'Assistant engines')}</h3><div class="dim" style="font-size:12px;margin-bottom:10px">${L('点已检测到的一项切换；技能、工具和工程状态不变', 'Click a detected engine to switch; skills, tools and project state stay the same')}</div>
          ${harness.map(([zh, en, st]) => { const cur = (S.ui.harness || 'Claude Code') === en; return `<div class="row between hrow ${cur ? 'cur' : ''}" ${st ? `data-act="harness" data-v="${en}"` : ''} style="padding:7px 6px;border-bottom:1px solid var(--line);${st ? 'cursor:pointer' : ''}"><span class="row">${I.agent}${L(zh, en)}</span>${cur ? `<span class="badge accent">${L('当前', 'Current')}</span>` : st ? `<span class="badge ok">${L('已检测到', 'Detected')}</span>` : `<span class="badge">${L('未安装', 'Not installed')}</span>`}</div>`; }).join('')}</div>
        <div class="col" style="gap:16px">
          <div class="card" style="position:relative">${pin('new', L('外部工具（MCP）', 'External tools (MCP)'), L('让助手调用外部 MCP 或 CLI，例如 Blender 做 3D 白模和相机路径，再作为结构控制或参考视频回到画布（清单 F2 第 4 条）。需要先定权限边界，标为规划中。', 'Let the assistant call MCP tools like Blender; permission model TBD.'), 'right:10px;top:10px')}
            <h3>${L('外部工具', 'External tools')}</h3>
            ${mcp.map(([a, b, k]) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${I.plug}<div style="flex:1"><b style="font-weight:500">${a}</b><div class="dim" style="font-size:11.5px">${b}</div></div>${k === 'keep' ? `<span class="badge">${L('已有', 'Existing')}</span>` : `<span class="badge warn">${L('规划中', 'Planned')}</span>`}</div>`).join('')}
            <button class="btn sm" style="margin-top:10px" data-act="mcp-add">${I.plus}${L('添加 MCP 服务', 'Add MCP server')}</button><button class="btn sm ghost" style="margin-top:10px" data-act="mcp-ask">${I.eye}${L('看看授权请求长什么样', 'Preview a permission request')}</button></div>
          <div class="card"><h3>${L('在终端里使用', 'From the terminal')}</h3><div class="log" style="height:auto;white-space:pre-wrap">$ opendirector model list
$ opendirector video create --model fasth3-omni --duration 6.583333 …
$ opendirector video blockout …
# ${L('外部 agent 读取同一份 SKILL.md：', 'External agents read the same SKILL.md:')} science-explainer, motion-director …</div></div>
        </div></div>`;
    return { html, title: L('Agent 与集成', 'Agents & integrations') };
  };

  /* ---------------- 原型说明（给维护者） ---------------- */
  P.review = function () {
    const pages = [['#/home', L('首页', 'Home'), L('12 月重做：一个输入框，加上最近两部片子', 'Redone in December: one box to write in, plus your two latest films')], ['#/projects', L('全部项目', 'All projects'), L('搜索片名和镜头、只看要处理的、按系列分组（规划中）', 'Search titles and shots, show what needs you, group by series (planned)')], ['#/models/setup/1', L('部署向导（5 步）', 'Setup wizard (5 steps)'), L('检测硬件 → 选模型 → 下载 → 启动检测 → 试生成', 'Detect → choose → download → probe → try')], ['#/models', L('本地模型中心', 'Local models'), L('服务表、能力分区、故障与恢复', 'Services, partitions, recovery')], ['#/recipes/explainer', L('配方详情', 'Recipe detail'), L('科普短片的本地版阶段与检查点', 'Local explainer stages and gates')], ['#/canvas', L('画布 + 助手', 'Canvas + assistant'), L('分镜表、角色卡、风格锁定、手法条、阶段推进', 'Storyboard, cast, style lock, craft bar, stages')], ['#/timeline', L('全屏时间线', 'Timeline'), L('剧本字幕、导出预设、三轨交付', 'Script subtitles, presets, stems')], ['#/prompts', L('提示词框架', 'Frameworks'), L('L1 / L2 / L3，带槽位与示例', 'L1/L2/L3 with slots and samples')], ['#/tools', L('专业工具', 'Pro tools'), L('已有 / 新增 / 规划中，按本机能力显示', 'Existing/new/planned per device')], ['#/library', L('角色与资产', 'Cast & assets'), L('角色卡、风格、音色', 'Cards, styles, voices')], ['#/integrations', L('Agent 与集成', 'Agents'), L('Harness、外部 MCP、CLI', 'Harness, MCP, CLI')]];
    const decisions = [
      [L('首页', 'Home'), L('打开应用时默认进首页，还是回到上次的项目？原型默认首页，可以在设置里改。', 'Should the app open on Home or the last project? The prototype defaults to Home, with a setting.')],
      ['C1a', L('FastH3 / H3 在 32 GB 单卡 + 64 GB 内存上能否跑通，需不需要量化或 offload。决定第一档最低配置能否成立。', 'Can FastH3/H3 run on a 32 GB card? Decides the tier-1 minimum.')],
      ['C1b', L('视频默认用 FastH3 Omni（Ref2VA）还是原版 H3。两者能力不完全重叠。', 'Default video: FastH3 Omni (Ref2VA) or original H3?')],
      ['C1c', L('本地图片模型选哪个。原型暂用 MOSS-Image-SFT（#706 候选）。', 'Which local image model? Prototype uses MOSS-Image-SFT.')],
      ['C1e', L('M5 及以上 Mac Studio 跑 H3 视频：写「已支持」还是「计划支持」。', 'Mac Studio video: supported or planned?')],
      ['G2', L('部署引导由谁负责：原型里由画布外的向导完成，助手负责解释和排错。', 'Who guides setup: a wizard, with the assistant for troubleshooting.')],
      ['H1↔F1', L('「对话 + 外部 CLI 效率低」与「不改 agent 框架」之间的取舍。原型只用配方、阶段检查点和画布节点提高效率。', 'Efficiency without framework changes: recipes, gates, canvas nodes.')],
      ['MCP', L('外部 MCP（如 Blender）的权限边界和授权方式。', 'Permission model for external MCP tools.')],
    ];
    const html = `<h1 class="hero">${L('原型说明', 'About this prototype')}</h1><p class="hero-sub">${L('给 OpenDirector 维护者，也是第一批使用者', 'For OpenDirector maintainers, who are also the first users')}</p>
      <div class="grid g3">
        <div class="card"><h3>${L('目标', 'Goal')}</h3><div class="muted">${L('下一阶段只做一条主线：快速指导用户在本机部署模型，用本地模型跑通图片、视频、音频，最后导出成片。以 MiniMax H3 为核心。', 'One main line: guided local setup, then image, video and audio on local models, then export. MiniMax H3 at the core.')}</div></div>
        <div class="card"><h3>${L('北极星指标', 'North-star metric')}</h3><div class="muted">${L('从干净机器到导出第一支带画面和配音的片子：总时长、手动操作次数、外部测试者成功率。', 'Clean machine to first exported clip with picture and VO: time, manual steps, tester success rate.')}</div></div>
        <div class="card"><h3>${L('怎么看这个原型', 'How to read it')}</h3><div class="muted">${L('大部分按钮、下拉和节点都能点，点完显示交互后的画面。「可点区域」用虚线框标出能点的地方，「重置演示」恢复初始状态。「评审标注」的圆点：紫 = 新增，灰 = 保留现有，蓝 = 体验调整，黄 = 待实测，红 = 待决策，青 = 交互建议。', 'Most buttons, dropdowns and nodes are clickable. “Clickable” outlines them; “Reset demo” restores state. Pins: purple new, grey existing, blue UX change, yellow needs test, red decision, teal idea.')}</div></div>
      </div>
      <h2>${L('首页为什么重做', 'Why Home was redone')}</h2>
      <div class="grid g3">
        <div class="card"><h3>${L('和产品长得一样', 'Matches the product')}</h3><div class="muted">${L('侧栏和配色取自现在的桌面端。去掉了顶栏，平时只看见一个输入框和自己的片子。只有首页和“全部项目”换了新样式，浅色主题也只做了这两页。', 'The sidebar and colours come from today’s desktop app. The top bar is gone: you see one box and your films. Only Home and All projects use the new style and the light theme so far.')}</div></div>
        <div class="card"><h3>${L('看得见本地', 'Local is visible')}</h3><div class="muted">${L('写了字才出现一句话，说明内容发给谁、什么在本机生成。点助手名字能看到每一项用什么、在哪里。不承诺完全离线。', 'Once you write, one line says where your words go and what is made on this computer. Click the assistant name to see each model and where it runs. We don’t promise fully offline.')}</div></div>
        <div class="card"><h3>${L('项目按镜头显示', 'Projects shown by shot')}</h3><div class="muted">${L('一眼看出拍到哪了、哪镜失败、谁在等你。这是以后做系列和项目管理的基础。', 'See how far each film is, what failed and what is waiting. This is the base for series and project management.')}</div></div>
      </div>
      <h3 style="margin-top:22px">${L('分期建议', 'Suggested phases')}</h3>
      <table class="tbl"><thead><tr><th>${L('阶段', 'Phase')}</th><th>${L('做什么', 'What')}</th><th>${L('依赖', 'Depends on')}</th></tr></thead><tbody>
        ${[
          [L('第一期', 'Phase 1'), L('首页、输入框、助手与模型面板、侧栏项目列表、第一次打开、“打开时显示首页或上次的项目”', 'Home, the box, the assistant and model panel, projects in the sidebar, first run, “open Home or the last project”'), L('主要是前端。需要把“打开就进项目”改成按设置决定', 'Mostly front end. Opening a project on launch must become a setting')],
          [L('第二期', 'Phase 2'), L('胶片条、修改时间、失败和提问汇总', 'Film strips, edit times, failures and questions in one place'), L('项目列表接口要加镜头摘要；要有跨项目的状态接口；首页回答提问涉及编辑权，需先定方案', 'Shot summaries in the project list; a cross-project status endpoint; a decision on edit sessions for answering')],
          [L('第三期', 'Phase 3'), L('系列分组、归档、标签', 'Series, archive, tags'), L('需要新的存储', 'New storage')],
        ].map((x) => `<tr>${x.map((c, i) => `<td class="${i ? 'muted' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <h2>${L('页面地图', 'Page map')}</h2>
      <table class="tbl"><thead><tr><th>${L('页面', 'Page')}</th><th>${L('看什么', 'What to look at')}</th></tr></thead><tbody>${pages.map(([h, a, b]) => `<tr><td><a href="${h}">${a}</a></td><td class="muted">${b}</td></tr>`).join('')}</tbody></table>
      <h2>${L('需要维护者决定', 'Decisions needed')}</h2>
      <div class="grid g2">${decisions.map(([k, v]) => `<div class="callout warn"><span class="badge err">${k}</span><div>${v}</div></div>`).join('')}</div>
      <h2>${L('参考了同类产品的哪些交互', 'What we borrowed from comparable products')}<small>${L('匿名，只取交互思路，不照搬样式', 'Anonymous; ideas only, no visual copying')}</small></h2>
      <table class="tbl"><thead><tr><th>${L('同类产品的做法', 'Their pattern')}</th><th>${L('我们怎么用', 'How we use it')}</th><th>${L('刻意不同', 'Deliberately different')}</th></tr></thead><tbody>
        ${[
          [L('首页中央一个输入框，下面是作品流或模板', 'One composer on Home, with a feed or templates below'), L('保留输入框，平时只有添加、助手、发送三个控件；写了字才说明内容去向', 'Keep the box, with only add, assistant and send; where content goes appears once you write'), L('下面是我自己最近的两部片子，一格一镜；没有推广位和作品流', 'Below it are my own two latest films, one frame per shot; no promotions or feed')],
          [L('生成面板上方有「配色 / 风格 / 运镜」快捷项', 'Colour / style / camera chips above the composer'), L('手法条：运镜、景别、光线、色彩、角色、声音', 'Craft bar: camera, framing, light, colour, cast, sound'), L('每项背后是有版本、验证过的提示词框架', 'Each item is a versioned, verified framework')],
          [L('工具总览按类别排列，点开是上传入口', 'Tool overview by category'), L('专业工具页，标注已有 / 新增 / 规划中', 'Pro tools tagged existing / new / planned'), L('每个工具也能被助手和 CLI 调用', 'Every tool is assistant- and CLI-callable')],
          [L('角色造型室：我的角色库 + 从模板创建', 'Character studio with library and templates'), L('角色卡：多视角、不可变特征、绑定音色', 'Character card: views, fixed traits, bound voice'), L('角色卡是项目对象，锁定后影响所有引用它的镜头', 'A project object that propagates to shots')],
          [L('音色库：全部 / 我的 / 收藏 + 筛选', 'Voice library with filters'), L('沿用现有音色库', 'Existing library kept'), L('本地音色需要授权录音', 'Local voices need consented recordings')],
          [L('工作室：一个输入框 + 场景标签 + 模板', 'Studios: one prompt + scene tags + templates'), L('配方：阶段、检查点、模型都写明', 'Recipes with stages, gates, models'), L('配方就是 agent skill，用户和助手走同一流程', 'Recipes are agent skills; same flow for both')],
          [L('积分、会员、促销横幅', 'Credits, membership, promo banners'), '—', L('不做。使用云端 API 时，费用由服务商收取', 'Not doing. Online APIs are billed by their providers')],
        ].map(([a, b, c]) => `<tr><td class="muted">${a}</td><td>${b}</td><td class="muted">${c}</td></tr>`).join('')}
      </tbody></table>
      <h2 style="position:relative">${L('交互建议清单（明早讨论）', 'Interaction ideas (for discussion)')}<small>${L('青色圆点 = 交互建议；「可点体验」的可以直接在原型里试', 'Teal pins = ideas; “Try it” ones are clickable in the prototype')}</small></h2>
      <table class="tbl"><thead><tr><th style="width:34px">#</th><th>${L('建议', 'Idea')}</th><th>${L('为什么', 'Why')}</th><th>${L('在哪看', 'Where')}</th></tr></thead><tbody>
        ${[
          [L('agent 的提问和失败的镜头，直接在首页处理', 'Handle agent questions and failed shots on Home'), L('本地生成慢，用户会离开；回来第一件事是看结果和做决定', 'Local generation is slow, so people leave; they come back to check and decide'), '#/home', L('《守灯人》片名旁的「给第 5 镜选一张图」', '“Choose a picture for shot 5” beside The Keeper')],
          [L('部署时就显示分区能解锁哪些模式', 'Show what each partition unlocks during setup'), L('用户在选择时就知道以后哪些功能会置灰', 'Users learn the trade-off when choosing'), '#/models/setup/2', L('向导第 2 步', 'Setup step 2')],
          [L('一次生成一镜的本地队列，「暂停」只停后续排队', 'Local queue, one shot at a time; pause stops only queued work'), L('本地显存有限；已提交的任务不应因暂停而丢失', 'VRAM is limited; submitted jobs must not be lost'), '#/canvas', L('分镜表「暂停队列」', 'Storyboard “Pause queue”')],
          [L('重新生成 = 新候选，显式「采用」后才进时间线', 'Regenerate = new candidate; adopt explicitly before it reaches the timeline'), L('对应 AGENTS.md 原则 3：生成成功不等于有权覆盖当前内容', 'AGENTS.md principle 3: success does not grant overwrite'), '#/canvas', L('选中镜头 → 重新生成 / 版本', 'Select a shot → Regenerate / versions')],
          [L('「停止」拆成三种：停回复 / 停后续编排 / 取消已提交任务', 'Split Stop into: reply / orchestration / submitted jobs'), L('三者后果不同，混在一个按钮里容易误取消', 'Different consequences; one button invites mistakes'), '#/canvas', L('助手「停止…」', 'Assistant “Stop…”')],
          [L('改角色卡前先列出受影响的镜头，再选「只用于之后」或「重做」', 'List affected shots before applying a character change'), L('多镜头一致性是创作者最怕被悄悄破坏的东西', 'Silent consistency breaks are what creators fear most'), '#/canvas', L('角色卡「编辑」', 'Character card “Edit”')],
          [L('助手只在创作取舍时停下，等待项不阻塞后面的镜头', 'Assistant stops only for creative calls; waiting items do not block others'), L('减少人工等待（AGENTS.md Path 4）', 'Less human waiting (AGENTS.md Path 4)'), '#/canvas', L('镜头 4 的决定卡', 'Shot 4 decision card')],
          [L('参考图默认固定版本', 'Pin reference versions by default'), L('上游镜头改了也不会悄悄改变下游输入', 'Upstream edits never silently change downstream inputs'), '#/canvas', L('决定卡选完后的工具调用', 'Tool call after the decision')],
          [L('你和助手的改动在同一条记录流里', 'One change log for you and the assistant'), L('协作时知道谁改了什么；助手继续前也读这里', 'Know who changed what; the assistant reads it too'), '#/canvas', L('画布右上角时钟', 'Clock icon, canvas top right')],
          [L('字幕在时间线上直接改，可选同步回剧本', 'Edit subtitles on the timeline, optionally sync to the script'), L('改一处而不是三处', 'Edit once, not three times'), '#/timeline', L('点字幕轨任意一条', 'Click any subtitle')],
          [L('发送后可以留在首页，接着派下一部', 'Stay on Home after sending and hand off the next film'), L('多部片子同时推进，不用在画布之间来回切', 'Move several films forward without switching canvases'), '#/home', L('发送后点「留在首页」，或按 ⌘/Ctrl + Enter 发送', 'Choose “Stay on Home” after sending, or send with ⌘/Ctrl + Enter')],
          [L('空白画布 + 工具栏点一下就放真实节点，下方换成该类型的生成面板', 'Blank canvas: each toolbar button places a real node and swaps in its panel'), L('「点了只有提示」看不到效果；节点、生成面板和结果都在画布上才能评估', 'A toast shows nothing; nodes, panels and results must be on the canvas'), '#/canvas/blank', L('空白画布', 'Blank canvas')],
          [L('节点右侧「+」接下游：接续、转视频、拆分镜、加入时间线', '“+” on a node adds downstream: continue, to video, split, add to timeline'), L('最常见的下一步一键完成，连线自动画好', 'The usual next step in one click, wired automatically'), '#/canvas/blank', L('选中任一节点', 'Select any node')],
          [L('助手在空白画布上逐个放节点，搭完停在确认点', 'The assistant places nodes one by one and stops at a checkpoint'), L('看得见助手做了什么；它放的节点和你放的一样能改', 'You see each step; its nodes are ordinary editable nodes'), '#/canvas/blank', L('「让助手搭一支 30 秒科普短片」', '“Let the assistant build…”')],
          [L('缺参考图时不让提交，直接给「先生成一张参考图」', 'Block text-only video on Ref2VA and offer “make a reference first”'), L('把失败前移到提交前，并给出一步修复', 'Fail before submitting, with a one-click fix'), '#/canvas/blank', L('放一个视频节点', 'Place a video node')],
          [L('连线只表示引用；时间线顺序显式保存', 'Wires mean reference only; timeline order is stored explicitly'), L('对应 AGENTS.md：连线不自动执行也不决定拼接顺序', 'Per AGENTS.md: wires neither run jobs nor set clip order'), '#/canvas/blank', L('时间线节点', 'Timeline node')],
          [L('命令面板 ⌘K：搜索任何操作', 'Command palette ⌘K for any action'), L('UI 与助手共用一份能力目录，键盘用户更快', 'UI and assistant share one capability catalogue'), '', ''],
          [L('助手的大改动先给「变更预览」再应用', 'Preview large assistant edits as a canvas diff before applying'), L('一次新增 / 修改多个节点时，用户能先看再决定', 'Users review multi-node changes first'), '', ''],
          [L('生成中的节点显示低分辨率中间帧', 'Show low-res intermediate frames while generating'), L('早点判断要不要取消，省本地算力', 'Cancel early and save local compute'), '', ''],
          [L('长任务完成时系统通知 + 窗口标题显示进度', 'System notification and window-title progress for long jobs'), L('用户可以离开，不用盯着等', 'Users can walk away'), '', ''],
          [L('硬件变化（新显卡、远程服务器）后自动重新探测', 'Re-probe automatically when hardware changes'), L('提示新解锁的能力，不用重跑向导', 'Announce newly unlocked modes without rerunning setup'), '', ''],
        ].map(([a, b, h, w], i) => `<tr><td><span class="badge" style="background:#7fd6c222;color:#7fd6c2">${i + 1}</span></td><td>${a}</td><td class="muted">${b}</td><td>${h ? `<a href="${h}">${L('可点体验', 'Try it')} · ${w}</a>` : `<span class="dim">${L('只写建议', 'Proposal only')}</span>`}</td></tr>`).join('')}
      </tbody></table>
      <h2>${L('边界', 'Boundaries')}</h2>
      <div class="grid g3">
        <div class="card"><h3>${L('不做', 'Not doing')}</h3><ul class="list-tight"><li>${L('积分、会员、登录（本地开源，没有云端账户）', 'Credits, membership, login')}</li><li>${L('修改 agent 框架和 CLI 机制', 'Changing the agent framework or CLI')}</li><li>${L('重做现有画布交互', 'Redoing existing canvas interactions')}</li></ul></div>
        <div class="card"><h3>${L('保留', 'Keeping')}</h3><ul class="list-tight"><li>${L('画布、节点、时间线、导出流程', 'Canvas, nodes, timeline, export')}</li><li>${L('能力契约与置灰规则', 'Capability contract and greying')}</li><li>${L('音色库、生成历史、资产列表', 'Voices, history, assets')}</li></ul></div>
        <div class="card"><h3>${L('数据来源', 'Sources')}</h3><ul class="list-tight"><li>${L('资料清单 notes/product-prototype/inputs-checklist.md', 'Inputs checklist')}</li><li>${L('仓库文档：user-guide、video-model-capabilities、h3-conditioning-features、video-gateway', 'Repo docs')}</li><li>${L('#224、#264、#706、#190', '#224, #264, #706, #190')}</li></ul></div>
      </div>
      <div class="callout" style="margin-top:18px">${I.info}<div>${L('这是静态原型：所有数据、耗时、显存数字均为示意，标「待实测」的地方没有实测依据。示例画面为自绘插图和仓库自带的演示截图。界面文字和评审标注都支持中英切换。', 'Static prototype; numbers are illustrative. UI and review notes switch between Chinese and English.')}</div></div>`;
    return { html, title: L('原型说明', 'About') };
  };

  /* ---------------- 交互：配方、框架、工具、资产、集成 ---------------- */
  OD.acts.rcat = (el) => { S.ui.recipeCat = Number(el.dataset.v); OD.refresh(); };
  OD.acts.rmode = (el) => { S.ui.rmode = el.dataset.v; OD.refresh(); };
  OD.acts['r-start'] = (el) => {
    const nodes = el.dataset.v === 'motion' ? [L('Brief 节点', 'Brief node'), L('视觉前提', 'Visual premise'), L('节拍表（3 状态 / 拍）', 'Beat sheet (3 states / beat)'), L('Motion 节点', 'Motion node'), L('时间线', 'Timeline')] : [L('剧本节点（空，等助手起草）', 'Script node (empty, for the draft)'), L('分镜表节点', 'Storyboard node'), L('角色卡「主持人」', 'Character card “Host”'), L('风格锁定', 'Style lock'), L('旁白节点', 'Narration node'), L('配乐节点（按需）', 'Music node (on demand)'), L('时间线 · 16:9', 'Timeline · 16:9')];
    const m = OD.modal(L('按配方搭好画布', 'Laying out the recipe'), `<div class="dim" style="margin-bottom:10px">${L('这些都是普通的工程节点，搭好后你和助手都可以改。', 'These are ordinary project nodes; you and the assistant can both edit them.')}</div><div class="col" id="rsN" style="gap:8px">${nodes.map((n) => `<div class="row" style="opacity:.35"><span class="dot"></span>${n}</div>`).join('')}</div>`);
    let i = 0;
    const t = setInterval(() => {
      const rows = m.querySelectorAll('#rsN .row'); if (!rows.length) { clearInterval(t); return; }
      if (i < rows.length) { rows[i].style.opacity = 1; rows[i].querySelector('.dot').className = 'dot ok'; i += 1; return; }
      clearInterval(t);
      m.querySelector('.mb').insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:14px"><button class="btn primary" data-act="go" data-href="#/canvas">${I.canvas}${L('打开画布', 'Open the canvas')}</button><span class="dim">${S.ui.rmode === 'one' ? L('一次性模式：助手会直接开始写剧本', 'One-shot: the assistant starts writing now') : L('阶段确认：助手写完剧本会停下等你确认', 'Staged: the assistant stops after the script')}</span></div>`);
    }, 260);
  };
  OD.acts['r-hand'] = () => { S.assistant = true; location.hash = '#/canvas'; setTimeout(() => OD.toast(L('已交给助手：它会先问主题和时长，其余先提案', 'Handed to the assistant; it asks topic and length, proposes the rest')), 300); };
  OD.acts.fwcat = (el) => { S.ui.fwCat = Number(el.dataset.v); OD.refresh(); };
  OD.acts.slot = (el) => {
    const opts = el.dataset.opts.split('|');
    if (opts.length < 2) { OD.pop(el, `<div class="pop-sec">${L('填写这个槽位', 'Fill this slot')}</div><input class="input" id="slotIn" value="${el.textContent}"><div class="row" style="margin-top:8px"><button class="btn sm primary" data-act="slot-in" data-id="${el.id}">${L('确定', 'OK')}</button></div>`, { w: 220, below: true }); return; }
    OD.pop(el, `<div class="pop-sec">${L('选一个', 'Pick one')}</div>${opts.map((o) => `<div class="pop-item" data-act="slot-set" data-id="${el.id}" data-v="${o}"><b style="font-weight:500">${o}</b></div>`).join('')}`, { w: 180, below: true });
  };
  OD.acts['slot-in'] = (el) => { const s = document.getElementById(el.dataset.id); const v = document.getElementById('slotIn').value; if (s && v) { s.textContent = v; s.classList.add('filled'); } OD.closePop(true); };
  OD.acts['slot-set'] = (el) => { const s = document.getElementById(el.dataset.id); if (s) { s.textContent = `${el.dataset.v} ▾`; s.classList.add('filled'); } OD.closePop(true); };
  OD.acts['fw-insert'] = () => {
    const txt = (document.getElementById('fwTpl') || {}).textContent || '';
    OD.closeModal(); location.hash = '#/canvas';
    setTimeout(() => OD.toast(L(`已插入到镜头 ${S.ui.cv.sel} 的提示词：${txt.replace(/ ▾/g, '').slice(0, 24)}…`, `Inserted into shot ${S.ui.cv.sel}: ${txt.replace(/ ▾/g, '').slice(0, 30)}…`)), 300);
  };
  OD.acts['fw-agent'] = (el) => {
    S.ui.cv.msgs.push({ k: 'user', text: { zh: `按「${el.dataset.v}」框架给镜头 ${S.ui.cv.sel} 填好提示词`, en: `Fill shot ${S.ui.cv.sel}'s prompt with the “${el.dataset.v}” framework` } }, { k: 'bot', text: { zh: '已按框架填好每个槽位，结果放在镜头的提示词里，你可以直接改。', en: 'Filled every slot and put the result in the shot prompt; edit it freely.' } });
    OD.closeModal(); S.assistant = true; location.hash = '#/canvas';
  };
  OD.acts.tool = (el) => {
    const { k, a, b, cap } = el.dataset; const hw = HW[S.hw];
    const cli = { [L('接续 / 延长', 'Continue / extend')]: 'opendirector video create --mode continue --source shot-03', [L('分镜表批量生成', 'Batch from storyboard')]: 'opendirector storyboard generate --all --queue local' }[a] || `opendirector tools run "${a}" …`;
    OD.modal(`${a} ${k === 'keep' ? `<span class="badge">${L('已有', 'Existing')}</span>` : k === 'new' ? `<span class="badge accent">${L('新增', 'New')}</span>` : `<span class="badge warn">${L('规划中', 'Planned')}</span>`}`, `<div class="muted">${b}</div>
      <h3 style="margin-top:14px">${L('同一个能力，三个入口', 'One capability, three entry points')}</h3>
      <div class="grid g3"><div class="card" style="padding:12px"><b>${I.canvas} ${L('画布', 'Canvas')}</b><div class="dim" style="font-size:12px;margin-top:4px">${L('选中节点 → 节点上方工具条', 'Select a node → toolbar above it')}</div></div>
      <div class="card" style="padding:12px"><b>${I.chat} ${L('助手', 'Assistant')}</b><div class="dim" style="font-size:12px;margin-top:4px">${L(`“对镜头 3 用${a}”`, `“Use ${a} on shot 3”`)}</div></div>
      <div class="card" style="padding:12px"><b>${I.terminal} CLI</b><div style="margin-top:4px"><code style="font-size:11px">${cli}</code></div></div></div>
      <div class="kv" style="margin-top:14px"><dt>${L('这台电脑', 'This computer')}</dt><dd>${hw.name()} · ${({ ok: L('本机可用', 'Available'), test: L('待实测', 'Needs test'), remote: L('连远程服务', 'Remote'), soon: L('即将支持', 'Coming soon') })[hw.caps[cap]]}</dd><dt>${L('结果', 'Result')}</dt><dd>${L('作为节点的新候选版本，不自动替换', 'A new candidate on the node; nothing replaced')}</dd></div>
      <div class="row" style="margin-top:14px">${k === 'ask' ? `<span class="dim">${L('规划中：先确认可用的本地模型', 'Planned: needs a suitable local model first')}</span>` : `<button class="btn primary" data-act="go" data-href="#/canvas">${I.canvas}${L('在画布中使用', 'Use on canvas')}</button>`}</div>`);
  };
  OD.acts.vtab = (el) => { S.ui.lib.vtab = Number(el.dataset.v); OD.refresh(); };
  OD.acts.vplay = (el) => { const lb = S.ui.lib; const i = Number(el.dataset.v); lb.playing = lb.playing === i ? -1 : i; OD.refresh(); if (lb.playing === i) setTimeout(() => { if (lb.playing === i) { lb.playing = -1; OD.refresh(true); } }, 3000); };
  OD.acts.vfav = (el) => { const lb = S.ui.lib; const i = Number(el.dataset.v); lb.fav[i] = !lb.fav[i]; OD.refresh(); };
  OD.acts['voice-new'] = () => {
    OD.modal(L('创建音色', 'Create a voice'), `<div class="col" style="gap:12px" id="vnBox">
      <div><span class="label">${L('音色名称', 'Name')}</span><input class="input" id="vnName" value="${L('我的讲解声音', 'My explainer voice')}"></div>
      <div><span class="label">${L('参考录音（10–30 秒，安静环境）', 'Reference recording (10–30 s, quiet room)')}</span><div class="row"><button class="btn sm" data-act="vn-rec">${I.mic}${L('录一段', 'Record')}</button><button class="btn sm ghost" data-act="vn-rec">${I.upload}${L('选择文件', 'Choose file')}</button><span class="dim" id="vnRec">${L('还没有录音', 'No recording yet')}</span></div></div>
      <label class="row" style="font-size:12px"><input type="checkbox" id="vnOk">${L('这是我本人的声音，或我已取得声音所有者的授权', 'This is my voice, or I have the owner’s consent')}</label>
      <div class="callout">${I.info}<div>${L('MOSS-TTS-Nano 用这段录音作为音色参考，录音只保存在本机，并记下授权录音 ID。', 'MOSS-TTS-Nano uses this as the voice reference; stored locally with a consent recording ID.')}</div></div>
      <div class="row"><button class="btn primary" data-act="vn-save">${L('创建', 'Create')}</button><button class="btn ghost" data-act="close">${L('取消', 'Cancel')}</button></div></div>`);
  };
  OD.acts['vn-rec'] = () => { const r = document.getElementById('vnRec'); r.innerHTML = `<span class="wave anim" style="display:inline-block;width:80px;height:12px;vertical-align:middle"></span> ${L('录音中…', 'Recording…')}`; setTimeout(() => { if (r.isConnected) r.innerHTML = `<span style="color:var(--ok)">✓ 00:18 · consent_rec_7a2</span>`; }, 1500); };
  OD.acts['vn-save'] = () => {
    if (!document.getElementById('vnOk').checked || !/consent/.test(document.getElementById('vnRec').textContent)) { OD.toast(L('需要先录音，并勾选授权声明', 'Record first and confirm consent')); return; }
    const lb = S.ui.lib || (S.ui.lib = { vtab: 0, fav: {}, playing: -1, style: 0, mine: [] });
    lb.mine.push(document.getElementById('vnName').value || L('新音色', 'New voice')); lb.vtab = 1;
    OD.closeModal(); OD.refresh(); OD.toast(L('音色已登记到 MOSS-TTS-Nano', 'Voice registered with MOSS-TTS-Nano'));
  };
  OD.acts['char-gen'] = (el) => {
    const tpl = el.dataset.v || L('科普主持人', 'Explainer host');
    const m = OD.modal(L('生成新角色', 'Generate a character'), `<div class="grid" style="grid-template-columns:1fr 1.3fr;gap:16px"><div>
      <span class="label">${L('模板', 'Template')}</span><input class="input" value="${tpl}">
      <span class="label" style="margin-top:10px">${L('描述', 'Description')}</span><textarea class="textarea">${L('二十多岁的女科普主持人，齐肩短发，绿色针织衫，表情温和好奇。', 'Woman in her twenties, shoulder-length hair, green cardigan, warm and curious.')}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn primary" data-act="char-run">${I.spark}${L('生成三视图', 'Generate 3 views')}</button><span class="dim">MOSS-Image-SFT · ${L('本地', 'local')}</span></div></div>
      <div id="cgOut" class="grid g3">${[L('正面', 'Front'), L('侧面', 'Side'), L('背面', 'Back')].map((v) => `<div><div class="thumb" style="aspect-ratio:3/4"><div class="ph">${v}</div></div></div>`).join('')}</div></div>`);
    return m;
  };
  OD.acts['char-run'] = () => {
    const out = document.getElementById('cgOut'); let k = 0;
    out.querySelectorAll('.ph').forEach((p) => { p.innerHTML = `<span class="dot run"></span>`; });
    const t = setInterval(() => {
      const th = out.querySelectorAll('.thumb'); if (!th.length) { clearInterval(t); return; }
      th[k].innerHTML = `<div style="position:absolute;inset:0;filter:hue-rotate(${110 + k * 6}deg)">${scene(5, { caption: false })}</div>`; k += 1;
      if (k < 3) return;
      clearInterval(t);
      out.insertAdjacentHTML('afterend', `<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn" data-act="char-run">${I.refresh}${L('再生成一组', 'Another set')}</button><button class="btn primary" data-act="char-save">${I.lock}${L('保存为角色卡并锁定', 'Save & lock as a card')}</button></div>`);
    }, 700);
  };
  OD.acts['char-save'] = () => { OD.closeModal(); OD.toast(L('已保存为角色卡「新主持人」，可以在画布里 @ 引用', 'Saved as a character card; @ it on the canvas')); };
  OD.acts['style-pick'] = (el) => { const lb = S.ui.lib || (S.ui.lib = { vtab: 0, fav: {}, playing: -1, style: 0, mine: [] }); lb.style = Number(el.dataset.v); OD.refresh(); OD.toast(L(`「${el.dataset.n}」已设为当前项目风格；已生成的镜头不会自动改变`, `“${el.dataset.n}” is now the project style; existing shots are unchanged`)); };
  OD.acts.harness = (el) => { S.ui.harness = el.dataset.v; OD.refresh(); OD.toast(L(`助手引擎已切换为 ${el.dataset.v}；同一套技能和工程状态`, `Assistant engine switched to ${el.dataset.v}; same skills and project`)); };
  OD.acts['mcp-add'] = () => OD.modal(L('添加 MCP 服务', 'Add an MCP server'), `<div class="col" style="gap:12px">
    <div class="grid g2"><div><span class="label">${L('名称', 'Name')}</span><input class="input" value="Blender"></div><div><span class="label">${L('启动命令', 'Command')}</span><input class="input" value="blender-mcp --port 9876"></div></div>
    <div><span class="label">${L('允许它做什么', 'What it may do')}</span>
      ${[[L('只读：读取场景和相机信息', 'Read only: scenes and cameras'), true], [L('写入当前工程：把渲染结果登记为素材', 'Write to this project: register renders as assets'), true], [L('执行外部操作：在 Blender 里改场景、渲染', 'Act externally: edit scenes and render in Blender'), false]].map(([a, on], i) => `<label class="row" style="padding:6px 0;font-size:12.5px"><input type="checkbox" ${on ? 'checked' : ''}>${a}${i === 2 ? `<span class="badge warn">${L('每次询问', 'Ask every time')}</span>` : ''}</label>`).join('')}</div>
    <div class="callout warn">${I.warn}<div>${L('权限边界待维护者决定（见「原型说明」MCP 一项）。原型的默认：只读和写入工程可以预先授权，外部执行每次都问。', 'Permission model pending (see MCP decision). Default here: read/write-project pre-approved, external actions ask each time.')}</div></div>
    <div class="row"><button class="btn primary" data-act="mcp-save">${L('连接并检测', 'Connect & probe')}</button><button class="btn ghost" data-act="close">${L('取消', 'Cancel')}</button></div></div>`);
  OD.acts['mcp-save'] = () => { OD.closeModal(); OD.toast(L('已连接 Blender MCP · 检测到 6 个工具', 'Connected Blender MCP · 6 tools found')); };
  OD.acts['mcp-ask'] = () => OD.modal(L('助手请求使用外部工具', 'The assistant asks to use an external tool'), `<div class="stagebox"><div class="sh">${I.plug}<b>Blender · scene.render_camera_path</b></div><div class="sb">${L('为镜头 4「太空是黑的」生成一段 6 秒的相机上升路径白模视频，作为结构控制参考。会在 Blender 里新建场景，不改动你已有的 .blend 文件。', 'Render a 6 s camera-rise blockout for shot 4 as a structure reference. Creates a new scene; your existing .blend files are untouched.')}</div>
    <div class="gate"><button class="btn sm primary" data-act="toast" data-msg="${L('已允许一次', 'Allowed once')}">${L('允许这一次', 'Allow once')}</button><button class="btn sm" data-act="toast" data-msg="${L('本工程内此操作不再询问', 'Will not ask again in this project')}">${L('本工程内总是允许', 'Always in this project')}</button><button class="btn sm ghost" data-act="toast" data-msg="${L('已拒绝；助手会改用镜头 3 尾帧', 'Denied; the assistant will use shot 3 last frame instead')}">${L('拒绝', 'Deny')}</button></div></div>`);
})();
