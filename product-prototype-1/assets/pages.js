/* 页面：首页、本地模型中心（部署向导 + 服务管理） */
(function () {
  const P = OD.pages;
  const S = ODState;
  const pin = OD.pin;

  const capBadge = (c) => ({
    ok: `<span class="badge ok">${L('本地可用', 'Local')}</span>`,
    test: `<span class="badge warn">${L('待实测', 'Needs test')}</span>`,
    remote: `<span class="badge info">${L('连远程服务', 'Remote server')}</span>`,
    soon: `<span class="badge">${L('即将支持', 'Coming soon')}</span>`,
  }[c]);

  /* ---------------- 首页 ---------------- */
  P.home = function () {
    const hw = HW[S.hw];
    const entries = [
      ['image', L('生成图片', 'Image'), L('定妆图、分镜图', 'Looks, boards'), 'MOSS-Image-SFT', hw.caps.image, 'image'],
      ['video', L('生成视频', 'Video'), L('带同期声的镜头', 'Shots with sound'), 'FastH3 Omni', hw.caps.video, 'video'],
      ['mic', L('生成配音', 'Voice-over'), L('旁白与对白', 'Narration & lines'), 'MOSS-TTS-Nano', hw.caps.tts, 'voice'],
      ['music', L('生成音乐', 'Music'), L('配乐与歌曲', 'Score & songs'), 'MiniMax-Music3', hw.caps.music, 'music'],
      ['motion', L('动效短片', 'Motion'), L('HTML 动效，不占显存', 'HTML motion, no GPU'), 'Motion Studio', 'ok'],
      ['user', L('创建角色', 'New character'), L('一致性角色卡', 'Consistent cast'), L('角色与资产', 'Cast library'), 'ok'],
    ];
    const recipes = [
      ['explainer', 0, L('AI 人物科普短片', 'AI host explainer'), L('1–3 分钟 · 剧本→分镜→配音→逐镜生成→三轨交付', '1–3 min · script→board→voice→shots→stems'), 'science-explainer'],
      ['motion', 2, L('动效讲解 / 品牌动画', 'Motion explainer'), L('Brief→视觉前提→节拍→动效→导出', 'Brief→premise→beats→motion→export'), 'motion-director'],
      ['shortfilm', 4, L('角色短片（多镜头）', 'Character short'), L('角色卡锁定 + 分镜批量生成 + 接续', 'Locked cast + batch shots + continuation'), L('规划中', 'Planned')],
      ['remake', 5, L('参考视频改编', 'Remix a reference'), L('导入参考 → 结构控制 / 换角色', 'Import → structure control / recast'), 'character-replacement'],
    ];
    const h = S.ui.home;
    const KIND = {
      video: [I.video, L('视频生成', 'Video'), 'video'], image: [I.image, L('图片生成', 'Image'), 'image'],
      voice: [I.mic, L('配音生成', 'Voice-over'), 'tts'], music: [I.music, L('音乐生成', 'Music'), 'music'],
    };
    const kindKey = { video: 'video', image: 'image', voice: 'voice', music: 'music' }[h.kind];
    const mdl = OD.MODELS()[kindKey].find((m) => m.id === h.model[kindKey]) || OD.MODELS()[kindKey][0];
    const where = mdl.st === 'remote' ? `<span class="badge info" style="height:16px">${L('远程', 'remote')}</span>` : `<span class="badge ok" style="height:16px">${L('本地', 'local')}</span>`;
    const placeholder = {
      video: L('描述你的想法，或 @ 引用素材、角色、配方。例如：做一支 90 秒科普短片，主题「为什么天空是蓝的」，主持人用 @小蓝', 'Describe your idea, or @ an asset, character or recipe. E.g. a 90 s explainer on why the sky is blue, hosted by @Lan'),
      image: L('描述画面。例如：小蓝的定妆图，正面、侧面、背面三视图，柔和扁平插画', 'Describe the picture. E.g. Lan character sheet, front / side / back, soft flat illustration'),
      voice: L('输入要说的台词（必填），可以补充语气和停顿。例如：你有没有想过，阳光其实是彩色的？', 'Type the lines to speak. E.g. Did you know sunlight is made of colours?'),
      music: L('描述音乐。例如：轻快木琴，好奇感，90 BPM，适合科普讲解，结尾干净收住', 'Describe the music. E.g. light marimba, curious, 90 BPM, clean ending'),
    }[h.kind];
    const chips = {
      video: `<button class="chip-sel" id="hModel" data-act="h-model">${I.video}${mdl.name} ${where}${I.down}</button>
        <button class="chip-sel" id="hMode" data-act="h-mode">${OD.modeName(h.mode)}${I.down}</button>
        <button class="chip-sel" id="hRatio" data-act="h-ratio">${h.ratio} · ${h.res}${I.down}</button>
        <button class="chip-sel" id="hDur" data-act="h-dur">${I.clock}${h.dur}s${I.down}</button>
        <button class="chip-sel" id="hRecipe" data-act="h-recipe">${I.spark}${L('配方：', 'Recipe: ')}${OD.RECIPE_LIST().find((r) => r[0] === h.recipe)[1]}${I.down}</button>`,
      image: `<button class="chip-sel" id="hModel" data-act="h-model">${I.image}${mdl.name} ${where}${I.down}</button>
        <button class="chip-sel" id="hRatio" data-act="h-ratio">${h.ratio} · ${h.res}${I.down}</button>
        <button class="chip-sel" data-act="h-imgn">${I.layers}${h.imgN} ${L('张', 'images')}</button>`,
      voice: `<button class="chip-sel" id="hModel" data-act="h-model">${I.mic}${mdl.name} ${where}${I.down}</button>
        <button class="chip-sel" id="hVoice" data-act="h-voice">${I.audio}${OD.VOICES()[h.voice][0]}${I.down}</button>
        <button class="chip-sel" data-act="toast" data-msg="${L('语速与停顿在生成后的配音节点里也能改', 'Speed and pauses can also be changed on the voice node')}">${L('语速 1.0×', 'Speed 1.0×')}</button>`,
      music: `<button class="chip-sel" id="hModel" data-act="h-model">${I.music}${mdl.name} ${mdl.st === 'idle' ? `<span class="badge" style="height:16px">${L('按需加载', 'on demand')}</span>` : where}${I.down}</button>
        <button class="chip-sel" id="hMlen" data-act="h-mlen">${I.clock}${h.musicLen}s${I.down}</button>
        <div class="seg"><button class="${h.vocal === 'inst' ? 'on' : ''}" data-act="h-vocal" data-v="inst">${L('纯音乐', 'Instrumental')}</button><button class="${h.vocal === 'song' ? 'on' : ''}" data-act="h-vocal" data-v="song">${L('带人声', 'With vocals')}</button></div>`,
    }[h.kind];
    const html = `
      <div style="position:relative">
        ${pin('new', L('本地优先的首页', 'Local-first home'), L('首页第一屏同时回答三件事：本地模型是否就绪、能做什么、从哪个配方开始。没有积分、登录和会员入口（清单 F3）。', 'First screen answers: are local models ready, what can I make, which recipe to start.'), 'left:-8px;top:24px')}
        <h1 class="hero">${L('今天想创作什么？', 'What do you want to make today?')}</h1>
        <p class="hero-sub">${L('所有生成都在你的机器上完成 · 工程保存在本机', 'Everything runs on your machine · projects stay local')}</p>
        <div class="prompt-box" style="position:relative">
          ${pin('change', L('统一的创作输入框', 'One creation box'), L('沿用现有「对话创作」入口，把类型、模型、模式、规格、配方收进一行。点每个下拉都能看到展开后的样子。发送视频需求会新建工程并交给右侧助手；图片、配音、音乐直接在这里出结果，再一键放到画布（清单 G1）。', 'Reuses the chat entry; every dropdown opens. Video briefs open a project with the assistant; image, voice and music return results right here.'), 'right:-10px;top:-10px')}
          ${pin('idea', L('交互建议：类型切换不跳页', 'Idea: switch type in place'), L('点「视频生成 ▾」或下面的入口卡，只切换输入框的参数行和示例，不跳到新页面。同类产品是切到另一个对话页，我们建议原地切换，少一次页面跳转。', 'Switching type only swaps the parameter row in place instead of opening another page.'), 'left:-10px;top:-10px')}
          ${h.refs.length ? `<div class="row wrap" style="gap:6px;margin-bottom:6px">${h.refs.map((r) => `<span class="ref-chip">@${r}<span class="x" data-act="rmref" data-ctx="home" data-v="${r}">×</span></span>`).join('')}</div>` : ''}
          <textarea id="homeText" placeholder="${placeholder}">${h.text}</textarea>
          <div class="bar">
            <button class="chip-sel kind" id="hKind" data-act="h-kind">${KIND[h.kind][0]}${KIND[h.kind][1]}${I.down}</button>
            ${chips}
            <button class="chip-sel" id="hAt" data-act="h-at">@</button>
            <span class="dim" style="margin-left:auto;font-size:11.5px;white-space:nowrap">${mdl.st === 'remote' ? L('远程服务 · 不计费', 'Remote · no charge') : L('本地生成 · 不计费', 'Local · no charge')}</span>
            <button class="send" data-act="h-send" style="margin-left:8px">${I.chev}</button>
          </div>
        </div>
      </div>
      <div class="entry-grid">
        <a class="entry big" href="#/models" style="position:relative;color:inherit">
          ${pin('new', L('本地模型状态卡', 'Local model card'), L('首次打开时这里是「3 步完成本地部署」；部署后显示显卡、显存占用和各服务状态。点击进入本地模型中心。', 'Before setup: “Set up local models in 3 steps”. After: GPU, VRAM and service status.'), 'right:10px;top:10px')}
          <div class="gpu">${I.chip.replace('<svg', '<svg style="width:36px;height:36px;color:var(--accent-2)"')}</div>
          <div><b>${hw.name()}</b><div class="dim" style="font-size:12px">${hw.tier()}</div></div>
          <div class="row" style="justify-content:center;gap:6px">${S.hw === 'mac-low' ? `<span class="badge ok">${L('语音在本机运行', 'Voice runs locally')}</span><span class="badge info">${L('图片和视频连远程', 'Image & video remote')}</span>` : `<span class="badge ok">${L(`${Object.values(S.ui.svc).filter((v) => v === 'run').length} 个服务运行中`, `${Object.values(S.ui.svc).filter((v) => v === 'run').length} services running`)}</span><span class="badge warn">${L('视频待实测', 'Video untested')}</span>`}</div>
          <span class="btn sm">${L('管理本地模型', 'Manage local models')}</span>
        </a>
        ${entries.map(([ic, t, s, m, c, act]) => `<a class="entry ${act && act === h.kind ? 'on' : ''}" ${act ? `data-act="h-kind-set" data-v="${act}"` : `href="${ic === 'motion' ? '#/recipes/motion' : '#/library/cast'}"`} href="#/home" style="color:inherit"><div class="row between"><span class="ico">${I[ic]}</span>${capBadge(c)}</div><div><b>${t}</b><span>${s}</span><div class="dim" style="font-size:11px;margin-top:2px">${m}</div></div></a>`).join('')}
      </div>
      <h2 style="position:relative">${L('从配方开始', 'Start from a recipe')}<small>${L('同一份技能：UI 里是配方，助手里是 skill，CLI 里是命令', 'Same skill in UI, assistant and CLI')}</small>
        ${pin('new', L('配方 = 技能', 'Recipe = skill'), L('配方卡直接对应仓库里已有的 agent skill（science-explainer、motion-director、character-replacement）。用户点配方或在对话里说需求，执行的是同一份流程和提示词（AGENTS.md：用户与 agent 能力对等）。', 'Each recipe maps to an existing agent skill; UI and assistant run the same flow.'), 'left:-26px;top:2px')}</h2>
      <div class="grid g4">
        ${recipes.map(([id, sc, t, d, k]) => `<a class="card hover" href="#/recipes/${id}" style="padding:0;overflow:hidden;color:inherit">${id === 'motion' ? `<div class="thumb grad-6" style="border-radius:0"><div class="ph" style="font-size:26px;font-weight:700;letter-spacing:2px;color:#d9ccff">MOTION</div></div>` : sceneThumb(sc, '', { caption: false }).replace('class="thumb"', 'class="thumb" style="border-radius:0"')}
          <div style="padding:12px"><b>${t}</b><div class="dim" style="font-size:12px;margin:4px 0 8px">${d}</div><span class="badge accent">${k}</span></div></a>`).join('')}
      </div>
      <div class="row between" style="margin-top:28px"><h2 style="margin:0">${L('最近', 'Recent')}</h2><div class="pills"><button class="pill ${h.tab === 'projects' ? 'active' : ''}" data-act="h-tab" data-v="projects">${L('项目', 'Projects')}</button><button class="pill ${h.tab === 'chats' ? 'active' : ''}" data-act="h-tab" data-v="chats">${L('对话', 'Chats')}</button></div></div>
      ${h.tab === 'projects' ? `<div class="grid g4" style="margin-top:12px">
        <a href="#/canvas" style="color:inherit">${sceneThumb(4, `<span class="tag badge warn">${L('生成中', 'Generating')} ${OD.cvDone ? OD.cvDone() : 3}/6</span>`, { caption: false })}<div style="margin-top:6px">${L('科普短片 · 为什么天空是蓝的', 'Explainer · Why is the sky blue')}</div><div class="dim" style="font-size:11px">${L('刚刚 · 14 个节点', 'Just now · 14 nodes')}</div></a>
        <a href="#/canvas" style="color:inherit">${OD.thumb(6, `<span class="tag badge ok">${L('已导出', 'Exported')}</span>`)}<div style="margin-top:6px">${L('我们还能赢 · 60 秒成片', 'Still Winning · 60s film')}</div><div class="dim" style="font-size:11px">${L('FastH3 Omni 本地生成 · 9 个节点', 'Local FastH3 Omni · 9 nodes')}</div></a>
        <a href="#/recipes/motion" style="color:inherit"><div class="thumb grad-6"><div class="ph" style="font-size:20px;font-weight:700;color:#d9ccff">DROP</div></div><div style="margin-top:6px">${L('产品发布动效', 'Launch motion')}</div><div class="dim" style="font-size:11px">${L('昨天 · Motion', 'Yesterday · Motion')}</div></a>
        <a href="#/canvas/blank" style="color:inherit"><div class="thumb"><div class="ph">${I.plus.replace('<svg', '<svg style="width:22px"')}</div></div><div style="margin-top:6px">${L('新建空白画布', 'New blank canvas')}</div><div class="dim" style="font-size:11px">${L('或拖入本地文件夹', 'or drop a local folder')}</div></a>
      </div>` : `<div class="col" style="margin-top:12px;gap:6px">${[[L('黄昏海边的纸船镜头', 'Paper boat at dusk'), L('3 条消息 · 生成 2 段视频', '3 messages · 2 clips')], [L('给科普短片挑音色', 'Pick a voice for the explainer'), L('试听 3 个候选 · 已选「清亮少年」', '3 voices auditioned · chose Bright youth')], [L('把横屏改成竖屏要注意什么', 'Landscape to vertical: what to watch'), L('助手解答 · 无生成', 'Answer only · no generation')]].map(([a, b]) => `<a class="card hover row" href="#/canvas" style="padding:10px 14px;color:inherit">${I.chat}<b style="font-weight:500">${a}</b><span class="dim" style="margin-left:auto;font-size:12px">${b}</span></a>`).join('')}</div>`}`;
    return {
      html, title: L('首页', 'Home'),
      after(main) { const t = main.querySelector('#homeText'); t.addEventListener('input', () => { h.text = t.value; }); },
    };
  };

  /* 首页交互 */
  OD.acts['h-kind'] = (el) => OD.pop(el, `<div class="pop-sec">${L('创作类型', 'Create')}</div>${[['video', 'video', L('视频生成', 'Video'), 'FastH3 Omni'], ['image', 'image', L('图片生成', 'Image'), 'MOSS-Image-SFT'], ['voice', 'mic', L('配音生成', 'Voice-over'), 'MOSS-TTS-Nano'], ['music', 'music', L('音乐生成', 'Music'), 'MiniMax-Music3']].map(([k, ic, n, m]) => `<div class="pop-item ${S.ui.home.kind === k ? 'cur' : ''}" data-act="h-kind-set" data-v="${k}"><span class="pi-ico">${I[ic]}</span><div style="flex:1"><b>${n}</b><div class="dim">${m}</div></div>${S.ui.home.kind === k ? `<span class="pk">${I.check}</span>` : ''}</div>`).join('')}<div class="pop-sec">${L('多步骤', 'Multi-step')}</div><div class="pop-item" data-act="go" data-href="#/recipes"><span class="pi-ico">${I.spark}</span><div style="flex:1"><b>${L('从配方开始', 'Start from a recipe')}</b><div class="dim">${L('科普、动效、改编', 'Explainer, motion, remix')}</div></div></div>`, { w: 260 });
  OD.acts['h-kind-set'] = (el) => { S.ui.home.kind = el.dataset.v; OD.closePop(true); OD.refresh(); document.getElementById('main').scrollTop = 0; };
  OD.acts['h-model'] = (el) => OD.modelMenu(el, 'home', { video: 'video', image: 'image', voice: 'voice', music: 'music' }[S.ui.home.kind]);
  OD.acts['h-mode'] = (el) => OD.modeMenu(el, 'home');
  OD.acts['h-ratio'] = (el) => OD.ratioMenu(el, 'home');
  OD.acts['h-dur'] = (el) => OD.durMenu(el, 'home');
  OD.acts['h-recipe'] = (el) => OD.recipeMenu(el, 'home');
  OD.acts['h-at'] = (el) => OD.atMenu(el, 'home');
  OD.acts['h-voice'] = (el) => OD.voiceMenu(el, 'home');
  OD.acts['h-tab'] = (el) => { S.ui.home.tab = el.dataset.v; OD.refresh(); };
  OD.acts['h-vocal'] = (el) => { S.ui.home.vocal = el.dataset.v; OD.refresh(); };
  OD.acts['h-imgn'] = () => { S.ui.home.imgN = S.ui.home.imgN === 4 ? 1 : S.ui.home.imgN + 1; OD.refresh(); };
  OD.acts['h-mlen'] = (el) => OD.pop(el, `<div class="pop-sec">${L('音乐时长 · 8–360 秒', 'Length · 8–360 s')}</div><div class="dur-grid">${[15, 30, 60, 90, 120, 180, 240, 360].map((d) => `<button class="${S.ui.home.musicLen === d ? 'on' : ''}" data-act="pick" data-ctx="home" data-k="musicLen" data-v="${d}">${d}s</button>`).join('')}</div><div class="pop-foot"><span class="dim">${L('第一次生成会先加载音乐模型；显存不够时会先释放视频模型', 'First run loads the music model; may unload video when VRAM is tight')}</span></div>`, { w: 280 });

  /* 发送：视频需求 → 新建工程交给助手；其余类型 → 在弹层里直接出结果 */
  OD.acts['h-send'] = () => {
    const h = S.ui.home;
    if (h.kind === 'video') {
      const steps = [L('新建工程 · 保存在本机', 'Create project · saved locally'), L(`助手读需求，选配方：${h.recipe === 'auto' ? 'AI 人物科普短片' : OD.RECIPE_LIST().find((r) => r[0] === h.recipe)[1]}`, `Assistant reads the brief, picks recipe: ${h.recipe === 'auto' ? 'AI host explainer' : OD.RECIPE_LIST().find((r) => r[0] === h.recipe)[1]}`), L('在画布上放好剧本、分镜表、角色卡节点', 'Place script, storyboard and character nodes on the canvas'), L('打开画布，助手在右侧继续', 'Open the canvas; the assistant continues on the right')];
      const m = OD.modal(L('正在开始', 'Getting started'), `<div class="col" id="goSteps" style="gap:10px">${steps.map((s) => `<div class="row"><span class="dot"></span><span>${s}</span></div>`).join('')}</div>
        <div class="callout" style="margin-top:14px">${I.info}<div>${L('你随时可以在画布上直接改节点；助手下一步会先读最新状态。', 'You can edit any node directly; the assistant re-reads the latest state before its next step.')}</div></div>`);
      let i = 0;
      const t = setInterval(() => {
        const rows = m.querySelectorAll('#goSteps .row');
        if (i > 0) rows[i - 1].querySelector('.dot').className = 'dot ok';
        if (i < rows.length) { rows[i].querySelector('.dot').className = 'dot run'; i += 1; return; }
        clearInterval(t); OD.closeModal(); location.hash = '#/canvas';
        setTimeout(() => OD.toast(L('已新建工程，助手开始写剧本', 'Project created; the assistant is writing the script')), 300);
      }, 550);
      return;
    }
    const mName = OD.modelName(h.kind === 'voice' ? 'voice' : h.kind, h.model[h.kind]);
    const m = OD.modal(`${{ image: L('图片生成', 'Image'), voice: L('配音生成', 'Voice-over'), music: L('音乐生成', 'Music') }[h.kind]} · ${mName}`, `<div id="genBox"><div class="row"><span class="dot run"></span><span id="genTxt">${h.kind === 'music' && S.ui.svc.music !== 'run' ? L('正在加载音乐模型（按需启动）…', 'Loading the music model (on demand)…') : L('已提交到本地服务…', 'Submitted to the local service…')}</span><span class="dim" style="margin-left:auto" id="genPct">0%</span></div><div class="progress" style="margin-top:8px"><i id="genBar" style="width:0%"></i></div></div>`);
    let p = 0;
    const t = setInterval(() => {
      p += 9;
      const bar = m.querySelector('#genBar'); if (!bar) { clearInterval(t); return; }
      bar.style.width = `${Math.min(p, 100)}%`; m.querySelector('#genPct').textContent = `${Math.min(p, 100)}%`;
      if (p === 36) m.querySelector('#genTxt').textContent = { image: L('去噪中…', 'Denoising…'), voice: L('合成语音…', 'Synthesising…'), music: L('生成旋律与配器…', 'Composing…') }[h.kind];
      if (p < 100) return;
      clearInterval(t);
      if (h.kind === 'music') S.ui.svc.music = 'run';
      const res = h.kind === 'image'
        ? `<div class="grid ${h.imgN > 2 ? 'g4' : 'g2'}">${Array.from({ length: h.imgN }, (_, k) => `<div class="thumb sel-able ${k === 0 ? 'on' : ''}" style="aspect-ratio:${h.ratio.replace(':', '/')}">${scene([5, 0, 4, 2][k], { caption: false })}<span class="tag badge">${k + 1}</span></div>`).join('')}</div>`
        : h.kind === 'voice'
          ? `<div class="voice"><span class="play">${I.play}</span><div class="wave anim"></div><span class="dim">00:04.8</span></div><div class="dim" style="margin-top:8px;font-size:12px">${OD.VOICES()[h.voice][0]} · MOSS-TTS-Nano · ${L('已按标点停顿 0.3 秒', 'pauses 0.3 s at punctuation')}</div>`
          : `<div class="voice"><span class="play">${I.play}</span><div class="wave anim" style="opacity:.6"></div><span class="dim">00:${String(h.musicLen % 60).padStart(2, '0')}</span></div><div class="dim" style="margin-top:8px;font-size:12px">MiniMax-Music3 · ${h.vocal === 'inst' ? L('纯音乐', 'instrumental') : L('带人声', 'with vocals')} · ${h.musicLen}s</div>`;
      m.querySelector('#genBox').innerHTML = `<div class="callout ok" style="margin-bottom:12px">${I.check}<div>${L('本地生成完成，已存入生成历史。还没有放到任何工程里。', 'Done locally and saved to history. Not placed in any project yet.')}</div></div>${res}
        <div class="row" style="margin-top:14px"><button class="btn primary" data-act="go" data-href="#/canvas">${I.canvas}${L('放到当前画布', 'Place on current canvas')}</button><button class="btn" data-act="close">${L('继续调整', 'Keep tweaking')}</button><span class="dim" style="margin-left:auto;font-size:12px">${L('耗时', 'Took')} ${h.kind === 'image' ? '11s' : h.kind === 'voice' ? '2s' : '38s'} · ${L('本地', 'local')}</span></div>`;
      m.querySelectorAll('.sel-able').forEach((n) => n.addEventListener('click', () => { m.querySelectorAll('.sel-able').forEach((x) => x.classList.remove('on')); n.classList.add('on'); }));
    }, 260);
  };

  /* ---------------- 本地模型中心 ---------------- */
  const bundle = () => [
    { k: 'video', icon: 'video', name: 'FastH3 Omni', alt: L('备选：原版 MiniMax-H3', 'Alt: MiniMax-H3'), role: L('视频（含同期声、环境声、配乐）', 'Video with synced sound'), iface: L('vLLM-Omni 视频接口 · 适配 fasth3', 'vLLM-Omni video · fasth3 adapter'), req: true, size: '—', port: 8091, st: 'run', vram: 18.4 },
    { k: 'image', icon: 'image', name: 'MOSS-Image-SFT', alt: L('可替换为其他 vLLM-Omni 图片模型', 'Any vLLM-Omni image model'), role: L('图片（定妆图、分镜图）', 'Images'), iface: L('vLLM-Omni 图片接口', 'vLLM-Omni image'), req: true, size: '—', port: 8092, st: 'run', vram: 6.1 },
    { k: 'tts', icon: 'mic', name: 'MOSS-TTS-Nano', alt: L('音色需带参考录音', 'Voices need reference audio'), role: L('旁白 / 对白配音', 'Narration & dialogue'), iface: L('vLLM-Omni 语音合成接口', 'vLLM-Omni speech'), req: true, size: '—', port: 8093, st: 'run', vram: 1.9 },
    { k: 'music', icon: 'music', name: 'MiniMax-Music3', alt: 'm-a-p/YuE2-3B', role: L('配乐 / 歌曲（8–360 秒）', 'Music 8–360 s'), iface: L('vLLM-Omni 音乐生成接口', 'vLLM-Omni music'), req: false, size: '—', port: 8094, st: 'idle', vram: 0 },
    { k: 'asr', icon: 'sub', name: 'MOSS-Transcribe-Diarize 0.9B', alt: L('上游转写接口尚未开放', 'Upstream endpoint pending'), role: L('字幕识别（ASR）', 'Transcription'), iface: L('上游 --omni 暂无 /v1/audio/transcriptions', 'No upstream endpoint yet'), req: false, size: '—', port: '—', st: 'soon', vram: 0 },
  ];

  const stBadge = (st) => ({
    run: `<span class="row" style="gap:6px"><span class="dot ok"></span>${L('运行中', 'Running')}</span>`,
    idle: `<span class="row" style="gap:6px"><span class="dot"></span>${L('按需启动', 'On demand')}</span>`,
    soon: `<span class="row" style="gap:6px"><span class="dot"></span>${L('即将支持', 'Coming soon')}</span>`,
    err: `<span class="row" style="gap:6px"><span class="dot err"></span>${L('启动失败', 'Failed')}</span>`,
    starting: `<span class="row" style="gap:6px"><span class="dot run"></span>${L('启动中', 'Starting')}</span>`,
    stopping: `<span class="row" style="gap:6px"><span class="dot warn"></span>${L('停止中', 'Stopping')}</span>`,
  }[st]);

  function modelsOverview() {
    const hw = HW[S.hw];
    const b = bundle().map((m) => (S.ui.svc[m.k] ? { ...m, st: S.ui.svc[m.k] } : m));
    const remoteMac = S.hw === 'mac-low';
    const VR = { video: 18.4, image: 6.1, tts: 1.9, music: 9.8 };
    const on = (k) => S.ui.svc[k] === 'run' || S.ui.svc[k] === 'starting';
    const used = remoteMac ? 1.9 : Math.round(Object.keys(VR).filter(on).reduce((a, k) => a + VR[k], 0) * 10) / 10;
    const pct = (k) => (on(k) ? (VR[k] / hw.vram) * 100 : 0);
    const html = `
      <div class="topline"><h2 style="margin:0">${L('本地模型中心', 'Local models')}</h2><span class="badge accent">vLLM-Omni ${L('由 OpenDirector 托管', 'managed by OpenDirector')}</span><span class="spacer"></span>
        <a class="btn" href="#/models/setup/1">${I.wand}${L('重新运行部署向导', 'Run setup again')}</a>
        <button class="btn" data-act="remote-open">${I.link}${L('连接已有服务器', 'Connect existing server')}</button><a class="btn" href="#/cloud">${I.globe}${L('API 接入', 'API access')}</a></div>
      <div class="grid" style="grid-template-columns:minmax(240px,1fr) 2.6fr">
        <div class="card" style="position:relative">
          ${pin('new', L('硬件档位', 'Hardware tier'), L('按清单 B1–B3 分三档：Windows + NVIDIA（经 WSL2）、M5 及以上 Mac Studio、M5 以下 Mac（只开放语音，其余连远程服务器）。点下面切换可以看到每档的界面差异。', 'Three tiers from the checklist; switch to preview differences.'), 'right:10px;top:10px')}
          <h3>${L('这台电脑', 'This computer')}</h3>
          <div class="col" style="gap:6px;margin:8px 0 12px">${Object.keys(HW).map((k) => `<label class="card hover ${S.hw === k ? 'sel' : ''}" data-hw="${k}" style="padding:10px 12px"><div class="row between"><b>${HW[k].name()}</b>${S.hw === k ? `<span class="badge accent">${L('当前', 'Current')}</span>` : ''}</div><div class="dim" style="font-size:11.5px">${HW[k].detail}</div><div class="muted" style="font-size:12px;margin-top:2px">${HW[k].tier()}</div></label>`).join('')}</div>
          <div class="meter"><div class="row between"><span>${L('显存 / 统一内存', 'VRAM / unified memory')}</span><span>${used} / ${hw.vram} GB</span></div>
            <div class="progress" style="display:flex;background:#2a2a2f">${remoteMac ? '<i style="width:5%;background:#8fdcb7"></i>' : `<i style="width:${pct('video')}%;background:#a78bd4;border-radius:0;transition:width .4s"></i><i style="width:${pct('image')}%;background:#73c6ff;border-radius:0;transition:width .4s"></i><i style="width:${pct('tts')}%;background:#8fdcb7;border-radius:0;transition:width .4s"></i><i style="width:${pct('music')}%;background:#f2c46d;border-radius:0;transition:width .4s"></i>`}</div>
            <div class="row" style="gap:12px;font-size:11px;color:var(--text-3)">${remoteMac ? `<span><span class="dot" style="background:#8fdcb7"></span> TTS</span>` : `<span><span class="dot" style="background:#a78bd4"></span> ${L('视频', 'Video')}</span><span><span class="dot" style="background:#73c6ff"></span> ${L('图片', 'Image')}</span><span><span class="dot" style="background:#8fdcb7"></span> TTS</span>${on('music') ? `<span><span class="dot" style="background:#f2c46d"></span> ${L('音乐', 'Music')}</span>` : ''}`}</div></div>
          <div class="callout ${remoteMac ? 'info' : 'warn'}" style="margin-top:12px">${remoteMac ? I.info : I.warn}<div>${remoteMac ? L('这台 Mac 只在本地运行语音合成。图片、视频和音乐可以连接你自己的 GPU 服务器，或换到第一档设备。', 'This Mac runs voice locally only. Connect your own GPU server for image, video and music.') : L('显存紧张时按「低显存模式」逐个加载：切换到音乐会先释放视频模型，再加载音乐模型。具体门槛待 32 GB 单卡实测。', 'Low-VRAM mode loads one media model at a time. Thresholds pending 32 GB tests.')}</div></div>
        </div>
        <div class="card" style="padding:0;position:relative;overflow-x:auto;min-width:0">
          ${pin('new', L('服务表', 'Service table'), L('每类生成能力一行：模型、OpenDirector 里对应的接口、端口、显存、状态和操作。启动成功后自动登记到「设置 → 模型接入」，不需要用户手填地址和 Model ID。', 'One row per capability; models auto-register after a health check.'), 'right:10px;top:10px')}
          <div class="row between" style="padding:14px 16px 8px"><h3 style="margin:0">${L('模型组合 · H3 本地全能包', 'Bundle · H3 local all-in-one')}</h3><span class="dim" style="font-size:12px">${L('视频主选 FastH3 Omni（Ref2VA 分区）', 'Video: FastH3 Omni (Ref2VA)')}</span></div>
          <table class="tbl svc"><thead><tr><th>${L('能力', 'Capability')}</th><th>${L('模型', 'Model')}</th><th>${L('接口', 'Interface')}</th><th>${L('显存', 'VRAM')}</th><th>${L('状态', 'Status')}</th><th></th></tr></thead><tbody>
          ${b.map((m) => {
            const st = remoteMac && m.k !== 'tts' && m.k !== 'asr' ? 'remote' : m.st;
            return `<tr><td><span class="row">${I[m.icon].replace('<svg', '<svg style="width:14px;height:14px"')}${m.role}</span>${m.req ? '' : `<span class="dim" style="font-size:11px">${L('可选', 'optional')}</span>`}</td>
              <td><b style="font-weight:500">${m.name}</b><div class="dim" style="font-size:11px">${m.alt}</div></td>
              <td class="muted">${m.iface}${m.port !== '—' && st !== 'remote' ? `<div class="dim" style="font-size:11px">127.0.0.1:${m.port}</div>` : ''}</td>
              <td>${st === 'run' ? `${VR[m.k] || m.vram} GB <span class="badge warn" style="height:16px">${L('估', 'est')}</span>` : '—'}</td>
              <td>${st === 'remote' ? `<span class="row" style="gap:6px"><span class="dot" style="background:var(--info)"></span>${L('连远程', 'Remote')}</span>` : stBadge(st)}</td>
              <td style="white-space:nowrap">${st === 'run' ? `<button class="icon-btn" title="${L('日志', 'Logs')}" data-log="${m.name}">${I.terminal}</button><button class="icon-btn" title="${L('重启', 'Restart')}" data-act="svc-restart" data-k="${m.k}">${I.refresh}</button><button class="icon-btn" title="${L('停止', 'Stop')}" data-act="svc-stop" data-k="${m.k}">${I.stop}</button>` : st === 'idle' ? `<button class="btn sm" data-act="svc-start" data-k="${m.k}">${I.play}${L('启动', 'Start')}</button>` : st === 'starting' || st === 'stopping' ? `<span class="dim" style="font-size:11px">${st === 'starting' ? L('加载权重…', 'Loading weights…') : L('释放显存…', 'Freeing VRAM…')}</span>` : st === 'remote' ? `<button class="btn sm" data-act="remote-open">${I.link}${L('填写地址', 'Set URL')}</button>` : `<span class="dim" style="font-size:11px">${L('跟进上游', 'Tracking upstream')}</span>`}</td></tr>`;
          }).join('')}
          </tbody></table>
          <div style="padding:12px 16px 16px;position:relative">
            ${pin('keep', L('能力探测与置灰', 'Capability probing'), L('沿用仓库已有的能力契约：服务分区决定可用的视频模式。不可用的模式在画布里直接置灰并写明原因，而不是等生成失败（#224 V2、#340）。', 'Reuses the existing capability contract; unavailable modes are greyed with a reason.'), 'right:14px;top:10px')}
            <h3>${L('视频能力（由服务分区决定）', 'Video modes by partition')}</h3>
            <table class="tbl"><thead><tr><th>${L('分区', 'Partition')}</th><th>${L('文生 / 首帧', 'Text / first frame')}</th><th>${L('素材参考', 'References')}</th><th>${L('结构控制', 'Structure')}</th><th>${L('接续', 'Continue')}</th><th>${L('局部重绘', 'Inpaint')}</th><th>${L('关键帧', 'Keyframes')}</th></tr></thead><tbody>
              <tr style="background:#211d28"><td><b>Ref2VA</b> <span class="badge accent">${L('当前', 'Current')}</span><div class="dim" style="font-size:11px">--task-type ref2va</div></td><td><span class="badge">${L('否', 'No')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('需参考图', 'Needs ref')}</span></td><td><span class="badge ok">${L('最多 8 张', 'Up to 8')}</span></td></tr>
              <tr><td>FL2VA<div class="dim" style="font-size:11px">--task-type fl2va</div></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge">${L('否', 'No')}</span></td><td><span class="badge ok">${L('无参考', 'No ref')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td></tr>
              <tr><td>${L('合并服务（两个 DiT）', 'Combined (two DiTs)')}</td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge">${L('否', 'No')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td><td><span class="badge ok">${L('是', 'Yes')}</span></td></tr>
            </tbody></table>
            <div class="dim" style="font-size:11.5px;margin-top:8px">${L('输出：24 fps，帧数对齐 17n+5（请求 4 秒实际约 4.458 秒），32 像素对齐，单段 4–15 秒。', 'Output: 24 fps, 17n+5 frames, 32 px alignment, 4–15 s per clip.')}</div>
          </div>
        </div>
      </div>
      <h2 style="position:relative">${L('故障与恢复', 'Failures & recovery')}<small>${L('来自 generation_errors.py 的错误分类与使用指南故障排查表', 'From generation_errors.py and the troubleshooting guide')}</small>
        ${pin('new', L('错误要能直接处理', 'Actionable errors'), L('每种常见失败都给出原因和一步可做的操作。任务状态不明时只提供「继续查询原任务」，不自动用新 ID 重新提交（AGENTS.md 异步原则 5）。', 'Each failure shows a cause and one next action; unknown submissions are never auto-resubmitted.'), 'left:-26px;top:2px')}</h2>
      <div class="grid g3">
        ${[
          ['err', L('视频服务未响应', 'Video server not responding'), L('127.0.0.1:8091 连接被拒绝。服务可能还在加载权重，或已经退出。', 'Connection refused; still loading or exited.'), L('查看日志', 'View logs'), L('重启服务', 'Restart')],
          ['warn', L('显存不足', 'Out of memory'), L('加载 MiniMax-Music3 需要释放视频模型。正在生成的任务会先完成。', 'Loading music needs the video model to unload first.'), L('切换并排队', 'Switch & queue'), L('取消', 'Cancel')],
          ['warn', L('对话服务上下文太短', 'Chat context too short'), L('检测到 --max-model-len=4096，OpenDirector 每次请求需要 8192。', 'Detected 4096; OpenDirector needs 8192.'), L('复制修正命令', 'Copy fix'), L('改用外部 CLI', 'Use external CLI')],
          ['info', L('接续源已不在缓存', 'Continuation source evicted'), L('服务已不保留这段视频的潜变量，「延长」将改为素材参考模式。', 'The server dropped the latent; Extend falls back to reference mode.'), L('按参考模式延长', 'Extend as reference'), ''],
          ['info', L('提交状态不明', 'Submission unknown'), L('网络中断时服务可能已经受理。先查询原任务，避免重复生成。', 'The server may have accepted it; query before retrying.'), L('继续查询原任务', 'Query original job'), ''],
          ['err', L('WSL2 未启用', 'WSL2 not enabled'), L('Windows 上的 vLLM-Omni 运行在 WSL2 中。需要管理员权限开启一次。', 'vLLM-Omni runs inside WSL2 on Windows.'), L('打开开启指引', 'Open guide'), ''],
        ].map(([t, a, b, c, d], i) => `<div class="callout ${t}" style="flex-direction:column;gap:6px"><div class="row">${t === 'err' ? I.warn : I.info}<b style="color:var(--text)">${a}</b></div><div>${b}</div><div class="row">${c ? `<button class="btn sm" data-act="fail" data-i="${i}" data-b="0">${c}</button>` : ''}${d ? `<button class="btn sm ghost" data-act="fail" data-i="${i}" data-b="1">${d}</button>` : ''}</div></div>`).join('')}
      </div>
      <template id="tpl-remote"><div class="col" id="remoteBox" style="gap:12px">
        <div class="callout info">${I.info}<div>${L('适合：模型跑在另一台机器或团队服务器上，或 M5 以下 Mac 需要远程生成视频。OpenDirector 只连接，不托管。', 'For models on another machine; OpenDirector connects but does not manage it.')}</div></div>
        <div><span class="label">${L('服务地址', 'Server URL')}</span><input class="input" value="http://192.168.1.20:8091/v1"></div>
        <div class="grid g2"><div><span class="label">${L('接口', 'Interface')}</span><select class="select"><option>vLLM-Omni ${L('视频接口', 'video')}</option></select></div><div><span class="label">${L('适配方式', 'Adapter')}</span><select class="select"><option>FastH3-Omni（8 步、多素材参考）</option><option>MiniMax-H3</option><option>FastH3 ${L('首尾帧', 'first/last')}</option></select></div></div>
        <div class="row"><button class="btn primary" data-act="remote-probe">${I.check}${L('检测并登记', 'Probe & register')}</button><span class="dim">${L('探测服务能力后再保存，未部署的模式会标为不可用。', 'Probes capabilities before saving.')}</span></div></div></template>`;
    return {
      html, title: L('本地模型中心', 'Local models'),
      after(main) {
        main.querySelectorAll('[data-hw]').forEach((n) => n.addEventListener('click', () => { S.hw = n.dataset.hw; ODStore.setItem('odp.hw', S.hw); OD.render(); }));
        main.querySelectorAll('[data-log]').forEach((n) => n.addEventListener('click', () => OD.modal(`${L('服务日志', 'Service log')} · ${n.dataset.log}`, `<div class="log" style="height:320px">${logText()}</div>`)));
      },
    };
  }

  const logText = () => `[01:12:03] vllm serve FastH3-Omni --omni --task-type ref2va --port 8091
[01:12:05] Loading weights 1/4 …
[01:13:41] <span class="ok">Model loaded</span> · ${L('显存', 'VRAM')} 18.4 GB
[01:13:42] Uvicorn running on http://127.0.0.1:8091
[01:13:44] GET /v1/models 200
[01:13:44] <span class="ok">OpenDirector: ${L('能力探测通过', 'capability probe passed')} · video.generate · ref2va</span>
[01:13:45] <span class="ok">OpenDirector: ${L('已登记模型 FastH3 Omni（适配 fasth3）', 'registered FastH3 Omni (fasth3)')}</span>
[01:21:10] POST /v1/videos 202 · job vid_7f2c
[01:21:52] job vid_7f2c completed · 107 frames · 4.458 s
[01:22:30] <span class="warn">${L('显存占用 86%，建议开启低显存模式', 'VRAM 86%, consider low-VRAM mode')}</span>`;

  /* ---- 部署向导 ---- */
  const PROBES = () => [
    [L('启动视频服务 · ', 'Start video · ') + { ref2va: 'Ref2VA', fl2va: 'FL2VA', combined: L('合并服务', 'Combined') }[S.ui.part], '127.0.0.1:8091 · 1m38s'],
    [L('探测视频能力', 'Probe video capabilities'), OD.MODES().filter((m) => m.ok).map((m) => m.name).join(' · ')],
    [L('启动图片服务', 'Start image service'), '127.0.0.1:8092'],
    [L('启动语音服务并读取音色', 'Start voice & load voices'), L('12 个音色', '12 voices')],
    [L('检查助手对话模型上下文', 'Check assistant chat context'), '≥ 8192'],
    [L('登记到「设置 → 模型接入」', 'Register in Settings → Model access'), L('3 个模型配置', '3 model configs')],
  ];
  function setup(step) {
    const hw = HW[S.hw];
    const su = S.ui.setup;
    const steps = [L('检测硬件', 'Detect hardware'), L('选择模型', 'Choose models'), L('下载与安装', 'Download'), L('启动与检测', 'Start & probe'), L('试生成', 'First generation')];
    const head = `<div class="steps">${steps.map((s, i) => `${i ? '<span class="bar"></span>' : ''}<a class="step ${i + 1 < step ? 'done' : i + 1 === step ? 'cur' : ''}" href="#/models/setup/${i + 1}" style="color:inherit"><i>${i + 1 < step ? '✓' : i + 1}</i>${s}</a>`).join('')}</div>`;
    const nav = (back, next, nextLabel, hot) => `<div class="row" style="margin-top:22px">${back ? `<a class="btn" href="#/models/setup/${back}">${L('上一步', 'Back')}</a>` : `<a class="btn ghost" href="#/home">${L('稍后再说', 'Later')}</a>`}<span style="flex:1"></span><a class="btn ghost" href="#/models">${L('我已有服务器，直接连接', 'I already have a server')}</a>${next ? `<a class="btn primary ${hot ? 'glow' : ''}" href="#/models/setup/${next}">${nextLabel || L('下一步', 'Next')}${I.chev}</a>` : ''}</div>`;
    let body = '';
    let after = null;
    if (step === 1) {
      const wsl = {
        need: ['warn', L('未启用', 'Not enabled'), L('vLLM-Omni 在 Windows 上运行于 WSL2。点击后按系统提示授权，开启后需要重启一次。', 'vLLM-Omni runs in WSL2 on Windows. Approve the system prompt, then restart once.'), `<button class="btn sm" data-act="wsl" style="margin-top:6px">${L('开启 WSL2', 'Enable WSL2')}</button>`],
        running: ['run', L('正在开启…', 'Enabling…'), L('等待系统管理员授权，并安装 Ubuntu-24.04 发行版。', 'Waiting for admin approval and installing Ubuntu-24.04.'), ''],
        restart: ['warn', L('已开启，需要重启', 'Enabled, restart needed'), L('重启后 OpenDirector 会自动回到这一步继续，不需要重新选择。', 'After restart OpenDirector resumes here automatically.'), `<div class="row" style="margin-top:6px"><button class="btn sm primary" data-act="wsl-restart">${L('现在重启（模拟）', 'Restart now (simulated)')}</button><button class="btn sm ghost" data-act="toast" data-msg="${L('已记住进度，下次打开会回到这一步', 'Progress saved; you will return here next time')}">${L('稍后重启', 'Later')}</button></div>`],
        ok: ['ok', L('已启用 · Ubuntu-24.04', 'Enabled · Ubuntu-24.04'), '', ''],
      }[su.wsl];
      const checks = S.hw === 'win-nv' ? [
        ['ok', L('显卡', 'GPU'), 'NVIDIA GeForce RTX 5090 · 32 GB', '', ''],
        ['ok', L('驱动 / CUDA', 'Driver / CUDA'), '576.02 · CUDA 12.9', '', ''],
        [wsl[0], 'WSL2', wsl[1], wsl[2], wsl[3]],
        ['ok', L('内存', 'RAM'), '64 GB', '', ''],
        ['ok', L('磁盘', 'Disk'), L('D: 可用 412 GB', 'D: 412 GB free'), '', ''],
      ] : S.hw === 'mac-studio' ? [
        ['ok', L('芯片', 'Chip'), 'Apple M5 Ultra', '', ''],
        ['ok', L('统一内存', 'Unified memory'), '128 GB', '', ''],
        ['ok', L('推理后端', 'Backend'), 'vLLM-Omni + vLLM-Metal', '', ''],
        ['ok', L('磁盘', 'Disk'), L('可用 1.2 TB', '1.2 TB free'), '', ''],
      ] : [
        ['ok', L('芯片', 'Chip'), 'Apple M3 Pro', '', ''],
        ['warn', L('统一内存', 'Unified memory'), '36 GB', L('低于 M5 档：本地只开放语音合成。', 'Below M5: local voice only.'), ''],
        ['ok', L('推理后端', 'Backend'), 'vLLM-Omni + vLLM-Metal', '', ''],
      ];
      const blocked = S.hw === 'win-nv' && su.wsl !== 'ok';
      body = `<div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
        <div class="card" style="position:relative">${pin('new', L('自动检测', 'Auto detection'), L('检测显卡、驱动、WSL2、内存和磁盘，给出每项能力在本机能不能跑。点「开启 WSL2」可以看到授权 → 重启 → 自动回到本步的完整过程。', 'Detects GPU, driver, WSL2, RAM, disk. Click Enable WSL2 to see approve → restart → resume.'), 'right:10px;top:10px')}
          <h3>${L('检测结果', 'Results')}</h3>
          ${checks.map(([t, a, b, c, btn]) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line);align-items:flex-start"><span class="dot ${t}" style="margin-top:6px"></span><div style="flex:1"><div class="row between"><span class="muted">${a}</span><b style="font-weight:500">${b}</b></div>${c ? `<div class="dim" style="font-size:11.5px">${c}</div>` : ''}${btn}</div></div>`).join('')}
          <div class="dim" style="font-size:11px;margin-top:10px">${L('模拟其他设备：', 'Simulate:')} ${Object.keys(HW).map((k) => `<a href="javascript:void 0" data-hw="${k}" style="margin-right:8px;${S.hw === k ? 'color:var(--text)' : ''}">${HW[k].name()}</a>`).join('')}</div>
        </div>
        <div class="card" style="position:relative">${pin('test', L('能力结论需实测', 'Verdicts need tests'), L('这里的结论来自档位规则。32 GB 单卡跑 H3、Mac Studio 跑视频目前仓库里没有实测记录，界面上明确标「待实测」，不承诺可用（清单 C 组 🔬）。', 'No measured evidence yet for H3 on 32 GB or Mac Studio video; shown as needs-test.'), 'right:10px;top:10px')}
          <h3>${L('这台电脑能做什么', 'What this computer can do')}</h3>
          <div class="dim" style="font-size:12px;margin-bottom:8px">${hw.tier()}</div>
          ${[['image', L('图片', 'Image')], ['video', L('视频（含同期声）', 'Video with sound')], ['tts', L('配音', 'Voice-over')], ['music', L('音乐', 'Music')], ['asr', L('字幕识别', 'Transcription')]].map(([k, n]) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>${n}</span>${capBadge(hw.caps[k])}</div>`).join('')}
          ${S.hw === 'mac-low' ? `<div class="callout info" style="margin-top:10px">${I.info}<div>${L('图片和视频可以在下一步填写你自己的 GPU 服务器地址。', 'Add your own GPU server for image and video in the next step.')}</div></div>` : ''}
          ${blocked ? `<div class="callout warn" style="margin-top:10px">${I.warn}<div>${L('WSL2 开启前也可以先选模型和下载，启动服务前会再检查一次。', 'You can choose and download models before WSL2 is ready; it is checked again before starting services.')}</div></div>` : ''}
        </div></div>${nav(0, 2, '', !blocked)}`;
    } else if (step === 2) {
      const b = bundle();
      const checked = (m) => (m.k === 'asr' ? false : su.bundle === 'video' ? m.k === 'video' : su.bundle === 'custom' ? m.k !== 'music' : true);
      const locked = (m) => m.k === 'asr' || (su.bundle === 'rec' && m.req) || (m.k === 'video');
      body = `<div class="card" style="position:relative">${pin('ask', L('默认组合待维护者确认', 'Default bundle needs sign-off'), L('视频默认 FastH3 Omni（快、多素材参考、结构控制），原版 H3 作为备选（首帧、接续、局部重绘）。图片模型代码里只接了接口，默认值取自 #706 候选，需要维护者拍板（清单 C1b、C1c）。', 'Defaults need maintainer sign-off (C1b, C1c).'), 'right:10px;top:10px')}
        ${pin('idea', L('交互建议：分区决定的能力当场可见', 'Idea: show what a partition unlocks'), L('切换服务分区或勾选 ControlNet，下方「可用的视频模式」立即变化；画布里的模式菜单读同一份结果。用户在部署时就知道以后哪些模式会置灰，而不是生成时才失败。', 'Switching partition or ControlNet updates the available modes right away; the canvas mode menu reads the same result.'), 'right:40px;top:10px')}
        <div class="row between"><div><h3 style="margin:0">${{ rec: L('推荐：H3 本地全能包', 'Recommended: H3 local bundle'), video: L('只要视频', 'Video only'), custom: L('自定义组合', 'Custom bundle') }[su.bundle]}</h3><div class="dim" style="font-size:12px">${L('以 MiniMax H3 为核心，图片、配音、音乐各配一个本地模型', 'MiniMax H3 at the core, plus local image, voice and music')}</div></div><div class="pills">${[['rec', L('推荐', 'Recommended')], ['video', L('只要视频', 'Video only')], ['custom', L('自定义', 'Custom')]].map(([k, n]) => `<button class="pill ${su.bundle === k ? 'active' : ''}" data-act="bundle" data-v="${k}">${n}</button>`).join('')}</div></div>
        <div class="sep"></div>
        ${b.map((m) => `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line);align-items:flex-start;gap:12px;${checked(m) ? '' : 'opacity:.55'}">
          <input type="checkbox" ${checked(m) ? 'checked' : ''} ${locked(m) ? 'disabled' : ''} style="margin-top:4px">
          <span class="ico" style="display:grid;place-items:center;width:30px;height:30px;border-radius:8px;background:#2a2a2f">${I[m.icon].replace('<svg', '<svg style="width:15px"')}</span>
          <div style="flex:1"><div class="row"><b>${m.name}</b>${m.req && su.bundle === 'rec' ? `<span class="badge">${L('必选', 'Required')}</span>` : `<span class="badge">${L('可选', 'Optional')}</span>`}${m.k === 'asr' ? `<span class="badge">${L('即将支持', 'Coming soon')}</span>` : ''}</div><div class="dim" style="font-size:12px">${m.role} · ${m.alt}</div>
          ${m.k === 'video' ? `<div class="row" style="margin-top:8px"><span class="label" style="margin:0">${L('服务分区', 'Partition')}</span><div class="seg">${[['ref2va', 'Ref2VA'], ['fl2va', 'FL2VA'], ['combined', L('合并服务', 'Combined')]].map(([k, n]) => `<button class="${S.ui.part === k ? 'on' : ''}" data-act="part" data-v="${k}">${n}</button>`).join('')}</div><label class="row dim" style="font-size:12px;margin-left:10px;cursor:pointer" data-act="cn"><input type="checkbox" ${S.ui.cn ? 'checked' : ''} ${S.ui.part === 'combined' ? 'disabled' : ''}>${L('加载 ControlNet（结构控制）', 'Load ControlNet')}</label></div>
            <div class="mode-strip">${OD.MODES().map((md) => `<span class="badge ${md.ok ? 'ok' : ''}" title="${md.ok ? '' : md.why}">${md.ok ? '✓' : '—'} ${md.name}</span>`).join('')}</div>` : ''}</div>
          <div style="text-align:right;font-size:12px"><div class="muted">${L('下载', 'Download')} <span class="badge warn">${L('待实测', 'TBD')}</span></div><div class="muted" style="margin-top:4px">${L('显存', 'VRAM')} <span class="badge warn">${L('待实测', 'TBD')}</span></div></div></div>`).join('')}
        <div class="grid g2" style="margin-top:14px"><div><span class="label">${L('模型存放位置', 'Model folder')}</span><input class="input" value="${S.hw === 'win-nv' ? 'D:\\OpenDirector\\models' : '~/OpenDirector/models'}"></div><div><span class="label">${L('显存策略', 'Memory policy')}</span><select class="select"><option>${L('自动（显存不足时逐个加载）', 'Auto (one at a time when tight)')}</option><option>${L('常驻全部模型', 'Keep all loaded')}</option></select></div></div></div>
        ${nav(1, 3, L('开始下载', 'Start download'))}`;
    } else if (step === 3) {
      const d = su.dl;
      const done = d.video >= 100 && d.music >= 100;
      const left = Math.max(0, Math.round((100 - d.video) / 6 * 0.9));
      body = `<div class="grid" style="grid-template-columns:1.3fr 1fr;gap:16px">
        <div class="card" style="position:relative">${pin('new', L('可关窗的托管下载', 'Managed download'), L('下载在桌面 Host 里进行：可暂停、恢复，关掉窗口也继续；断点续传。对应 #706 的下载与托管验收项。点「暂停」试试。', 'Runs in the desktop host; pause, resume, survives closing the window (#706).'), 'right:10px;top:10px')}
          <h3>${done ? L('4 个模型已就绪', '4 models ready') : L('正在准备 4 个模型', 'Preparing 4 models')}</h3>
          ${[['vLLM-Omni ' + L('运行时', 'runtime'), 100, L('已安装', 'Installed')], ['FastH3 Omni', d.video, d.video >= 100 ? L('已完成', 'Done') : su.dlPaused ? L('已暂停', 'Paused') : L(`权重 ${1 + Math.floor(d.video / 25)}/4 · 剩余约 ${left} 分钟`, `Shard ${1 + Math.floor(d.video / 25)}/4 · ~${left} min left`)], ['MOSS-Image-SFT', 100, L('已完成', 'Done')], ['MOSS-TTS-Nano', 100, L('已完成', 'Done')], ['MiniMax-Music3', d.music, d.music >= 100 ? L('已完成', 'Done') : d.music > 0 ? `${d.music}%` : L('排队中', 'Queued')]].map(([n, p, s]) => `<div style="padding:9px 0;border-bottom:1px solid var(--line)"><div class="row between"><span>${n}</span><span class="dim" style="font-size:12px">${s}</span></div><div class="progress ${p >= 100 ? 'ok' : su.dlPaused ? 'warn' : ''}" style="margin-top:6px"><i style="width:${Math.min(p, 100)}%;transition:width .4s"></i></div></div>`).join('')}
          ${done ? `<div class="callout ok" style="margin-top:12px">${I.check}<div>${L('下载完成，校验通过。下一步启动服务并检测能力。', 'Downloaded and verified. Next: start services and probe.')}</div></div>` : `<div class="row" style="margin-top:12px"><button class="btn" data-act="dl-pause">${su.dlPaused ? I.play : I.pause}${su.dlPaused ? L('继续', 'Resume') : L('暂停', 'Pause')}</button><span class="dim" style="font-size:12px">${L('可以关闭窗口，下载会在后台继续。', 'You can close the window; download continues.')}</span></div>`}</div>
        <div class="card"><h3>${L('安装日志', 'Install log')}</h3><div class="log" id="dlLog" style="height:260px">[01:02:11] ${L('创建隔离环境', 'create isolated env')} ~/OpenDirector/runtime/vllm-omni
[01:02:40] <span class="ok">vllm-omni ${L('已安装（版本已固定）', 'installed (pinned)')}</span>
[01:03:02] ${S.hw === 'win-nv' ? 'wsl --status → Ubuntu-24.04 · WSL2' : 'vllm-metal backend ready'}
[01:03:15] ${L('下载', 'download')} MOSS-TTS-Nano … <span class="ok">ok</span>
[01:06:48] ${L('下载', 'download')} MOSS-Image-SFT … <span class="ok">ok</span>
[01:07:02] ${L('下载', 'download')} FastH3 Omni shard 1/4 … <span class="ok">ok</span>
${su.dlLog.join('\n')}</div>
        <div class="callout" style="margin-top:10px">${I.info}<div>${L('推理环境与 OpenDirector 隔离，升级 OpenDirector 不会破坏已下载的模型。', 'Inference env is isolated from OpenDirector.')}</div></div></div></div>
        ${nav(2, 4, L('下一步：启动并检测', 'Next: start & probe'), done)}`;
      after = (main) => {
        const lg = main.querySelector('#dlLog'); if (lg) lg.scrollTop = lg.scrollHeight;
        if (done) return;
        OD.loop('dl', 450, () => {
          if (su.dlPaused) return true;
          const t = `[01:${String(11 + su.dlLog.length).padStart(2, '0')}:${String((su.dlLog.length * 17) % 60).padStart(2, '0')}]`;
          if (d.video < 100) { d.video = Math.min(100, d.video + 6); if (d.video % 25 < 6 || d.video === 100) su.dlLog.push(`${t} ${L('下载', 'download')} FastH3 Omni shard ${Math.min(4, Math.ceil(d.video / 25))}/4 … <span class="ok">ok</span>`); } else if (d.music < 100) { d.music = Math.min(100, d.music + 14); if (d.music === 100) su.dlLog.push(`${t} ${L('下载', 'download')} MiniMax-Music3 … <span class="ok">ok</span>`, `${t} <span class="ok">${L('全部校验通过（sha256）', 'all checksums verified (sha256)')}</span>`); }
          if (OD.route() === 'models') OD.refresh(true);
          return !(d.video >= 100 && d.music >= 100);
        });
      };
    } else if (step === 4) {
      const items = PROBES();
      const failAt = 4;
      const stuck = su.failSim && !su.failFixed && su.probe >= failAt;
      const fin = su.probe >= items.length;
      body = `<div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
        <div class="card" style="position:relative">${pin('new', L('检测后自动登记', 'Probe then register'), L('每个服务启动后依次做：健康检查 → 能力探测 → 登记到模型接入 → 检查对话上下文长度。点下方「模拟一次失败」可以看到失败时的提示和一键修复。', 'Health check → capability probe → register → context check. Try “Simulate a failure”.'), 'right:10px;top:10px')}
          <h3>${L('启动与检测', 'Start & probe')}</h3>
          ${items.map(([a, b], i) => {
            const fail = stuck && i === failAt;
            const st = fail ? 'err' : i < su.probe ? 'ok' : i === su.probe && !fin ? 'run' : '';
            return `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><span class="dot ${st}"></span><span style="flex:1;${st ? '' : 'color:var(--text-3)'}">${a}</span><span class="dim" style="font-size:12px">${fail ? `<span style="color:var(--err)">${L('检测到 4096，需要 8192', 'Found 4096, need 8192')}</span>` : i < su.probe ? b : i === su.probe && !fin ? L('进行中…', 'running…') : L('等待', 'waiting')}</span></div>`;
          }).join('')}
          <div class="row" style="padding:8px 0"><span class="dot"></span><span style="flex:1;color:var(--text-3)">${L('音乐服务', 'Music service')}</span><span class="dim" style="font-size:12px">${L('按需启动，不占用显存', 'on demand')}</span></div>
          ${stuck ? `<div class="callout err" style="margin-top:8px;flex-direction:column;gap:6px"><b style="color:var(--text)">${L('对话服务上下文太短', 'Chat context too short')}</b><div>${L('本机的对话服务用 --max-model-len=4096 启动，助手每次请求需要 8192。图片、视频、配音不受影响。', 'The chat server was started with --max-model-len=4096; the assistant needs 8192. Image, video and voice are unaffected.')}</div><div class="row"><button class="btn sm primary" data-act="probe-fix">${I.refresh}${L('用 8192 重启对话服务', 'Restart chat with 8192')}</button><button class="btn sm" data-act="toast" data-msg="${L('已复制：vllm serve … --max-model-len 8192', 'Copied: vllm serve … --max-model-len 8192')}">${L('复制修正命令', 'Copy fix')}</button><button class="btn sm ghost" data-act="toast" data-msg="${L('已改用外部 CLI（Claude Code）作为助手引擎', 'Switched the assistant to an external CLI (Claude Code)')}">${L('改用外部 CLI', 'Use external CLI')}</button></div></div>` : ''}
          <div class="dim" style="font-size:11.5px;margin-top:8px"><a href="javascript:void 0" data-act="probe-fail">${L('模拟一次失败', 'Simulate a failure')}</a> · <a href="javascript:void 0" data-act="probe-rerun">${L('重新检测', 'Run again')}</a></div>
        </div>
        <div class="card"><h3>${L('检测结论', 'Summary')}</h3>
          ${fin ? `<div class="callout ok">${I.check}<div>${L('图片、视频、配音已可在本机生成。', 'Image, video and voice are ready on this machine.')}</div></div>
          <div class="sep"></div>
          <div class="kv"><dt>${L('视频模式', 'Video modes')}</dt><dd>${OD.MODES().filter((m) => m.ok).map((m) => m.name).join(' · ')}</dd>
          <dt>${L('不可用', 'Unavailable')}</dt><dd class="muted">${OD.MODES().filter((m) => !m.ok).map((m) => `${m.name}（${m.why}）`).join('；')}</dd>
          <dt>${L('对话 / 助手', 'Assistant')}</dt><dd>${su.failFixed ? L('本机对话服务（8192 上下文）', 'Local chat server (8192 context)') : L('使用 Claude Code（已检测到）', 'Claude Code (detected)')}</dd>
          <dt>${L('显存占用', 'VRAM')}</dt><dd>26.4 / ${hw.vram} GB <span class="badge warn">${L('估', 'est')}</span></dd></div>` : `<div class="empty-hint">${stuck ? I.warn : I.clock}<div>${stuck ? L('有一项需要处理，处理后自动继续。', 'One item needs attention; it continues after the fix.') : L('检测中，完成后在这里汇总可用能力。', 'Probing… results will be summarised here.')}</div></div>`}</div></div>
        ${nav(3, 5, L('下一步：试生成', 'Next: try it'), fin)}`;
      after = () => {
        if (fin || stuck) return;
        OD.loop('probe', 650, () => {
          if (su.failSim && !su.failFixed && su.probe >= failAt) { OD.refresh(true); return false; }
          su.probe += 1;
          if (OD.route() === 'models') OD.refresh(true);
          return su.probe < items.length;
        });
      };
    } else {
      const g = su.gen;
      const stage = su.genPct < 15 ? L('加载模型权重…', 'Loading weights…') : su.genPct < 75 ? L(`去噪 ${Math.ceil(su.genPct / 75 * 8)}/8 步`, `Denoising step ${Math.ceil(su.genPct / 75 * 8)}/8`) : su.genPct < 92 ? L('合成同期声…', 'Synthesising synced sound…') : L('写入工程的生成历史…', 'Saving to project history…');
      body = `<div class="grid" style="grid-template-columns:1.3fr 1fr;gap:16px">
        <div class="card" style="position:relative">${pin('new', L('第一段视频', 'First clip'), L('部署完立刻用一段带同期声的视频证明可用，而不是停在设置页。点「生成」看完整过程。', 'Prove it works with one clip right after setup. Click Generate.'), 'right:10px;top:10px')}
          <h3>${L('试生成一段视频', 'Generate a test clip')}</h3>
          <div class="tpl" style="margin:8px 0">${L('一只纸船在雨后的城市街道积水里漂过，路灯倒影晃动，远处传来电车铃声。镜头低机位缓慢跟随。', 'A paper boat drifts through a rain-soaked street at dusk; low tracking shot; distant tram bell.')}</div>
          ${g === 'idle' ? `<div class="thumb" style="aspect-ratio:16/9"><div class="ph" style="display:flex;flex-direction:column;gap:10px"><span>FastH3 Omni · 832×480 · 4s</span><button class="btn primary" data-act="try-gen">${I.spark}${L('生成', 'Generate')}</button></div></div>`
            : g === 'run' ? `<div class="thumb grad-2" style="aspect-ratio:16/9"><div class="ph" style="display:flex;flex-direction:column;gap:8px;color:var(--text)"><span class="row" style="gap:6px"><span class="dot run"></span>${stage}</span><div class="progress" style="width:60%"><i style="width:${su.genPct}%;transition:width .3s"></i></div><span class="dim">${su.genPct}% · ${L('已用', 'elapsed')} ${Math.round(su.genPct * 0.42)}s</span></div></div>`
              : `<div class="thumb" style="aspect-ratio:16/9">${scene(1, { caption: false })}<span class="tag badge ok">${L('本地生成完成', 'Done locally')}</span><span class="tag-r badge">${L('▶ 4.458 秒 · 含同期声', '▶ 4.458 s · with sound')}</span></div>`}
          <div class="row" style="margin-top:10px"><span class="dim" style="font-size:12px">${g === 'done' ? `${L('耗时', 'Took')} 42s · FastH3 Omni · seed 1234 · 107 ${L('帧', 'frames')}` : L('预计 40 秒左右', 'About 40 s')}</span><span style="flex:1"></span>${g === 'done' ? `<button class="btn sm" data-act="try-gen">${I.refresh}${L('再来一次', 'Again')}</button>` : ''}</div></div>
        <div class="card" style="position:relative">${pin('new', L('北极星指标', 'North-star metric'), L('只在本机记录：从安装到第一段视频的时长和手动操作次数。维护者可以导出这组数字，在不同硬件、不同版本之间对比（清单「北极星指标」）。', 'Measured locally: time and manual steps from install to first clip.'), 'right:10px;top:10px')}
          <h3>${L('你的首次部署', 'Your first setup')}</h3>
          <div class="grid g2" style="margin:10px 0"><div class="card" style="padding:12px;background:var(--bg-2)"><div class="dim" style="font-size:12px">${L('总耗时', 'Total time')}</div><div style="font-size:24px;font-weight:600">${g === 'done' ? `23 ${L('分钟', 'min')}` : '—'}</div></div><div class="card" style="padding:12px;background:var(--bg-2)"><div class="dim" style="font-size:12px">${L('手动操作', 'Manual steps')}</div><div style="font-size:24px;font-weight:600">${g === 'done' ? `${S.hw === 'win-nv' ? 6 : 4} ${L('次', '')}` : '—'}</div></div></div>
          <div class="dim" style="font-size:12px">${g === 'done' ? L('其中下载 17 分钟、启动 2 分钟、首次生成 42 秒。数据只保存在本机，可以导出给维护者对比。', 'Download 17 min, start 2 min, first clip 42 s. Stored locally; export to compare.') : L('第一段视频生成后计时结束。', 'The clock stops when the first clip is done.')}</div>
          ${g === 'done' ? `<button class="btn sm" style="margin-top:8px" data-act="toast" data-msg="${L('已导出 first-run-metrics.json（只含时长、步骤数、硬件档位）', 'Exported first-run-metrics.json (timings, step count, tier only)')}">${I.download}${L('导出指标', 'Export metrics')}</button>` : ''}
          <div class="sep"></div>
          <h3>${L('接下来', 'Next')}</h3>
          <div class="col"><a class="btn primary" href="#/recipes/explainer">${I.spark}${L('用配方做一支科普短片', 'Make an explainer from a recipe')}</a><a class="btn" href="#/canvas">${I.canvas}${L('打开空白画布', 'Open a blank canvas')}</a></div></div></div>
        ${nav(4, 0)}`;
    }
    return { html: `<h1 class="hero" style="margin-top:6px">${L('在这台电脑上部署本地模型', 'Set up local models on this computer')}</h1><p class="hero-sub">${L('OpenDirector 会帮你安装 vLLM-Omni、下载权重、启动并托管服务', 'OpenDirector installs vLLM-Omni, downloads weights, and runs the services')}</p>${head}${body}`, title: L('部署向导', 'Setup wizard'),
      after(main) { main.querySelectorAll('[data-hw]').forEach((n) => n.addEventListener('click', () => { S.hw = n.dataset.hw; ODStore.setItem('odp.hw', S.hw); OD.render(); })); if (after) after(main); } };
  }

  /* 向导交互 */
  OD.acts.wsl = () => { S.ui.setup.wsl = 'running'; OD.refresh(); setTimeout(() => { S.ui.setup.wsl = 'restart'; OD.refresh(true); }, 1600); };
  OD.acts['wsl-restart'] = () => {
    const m = OD.modal(L('正在重启（模拟）', 'Restarting (simulated)'), `<div class="empty-hint">${I.refresh}<div>${L('重启后 OpenDirector 自动打开，回到「检测硬件」继续。', 'OpenDirector reopens after restart and resumes at Detect hardware.')}</div></div>`);
    setTimeout(() => { if (m.isConnected) OD.closeModal(); S.ui.setup.wsl = 'ok'; OD.refresh(); OD.toast(L('已回到部署向导 · WSL2 已启用', 'Back in setup · WSL2 enabled')); }, 1400);
  };
  OD.acts.bundle = (el) => { S.ui.setup.bundle = el.dataset.v; OD.refresh(); };
  OD.acts.part = (el) => { S.ui.part = el.dataset.v; if (S.ui.part === 'combined') S.ui.cn = false; OD.refresh(); };
  OD.acts.cn = () => { if (S.ui.part === 'combined') return; S.ui.cn = !S.ui.cn; OD.refresh(); };
  OD.acts['dl-pause'] = () => { S.ui.setup.dlPaused = !S.ui.setup.dlPaused; OD.refresh(); };
  OD.acts['probe-fail'] = () => { Object.assign(S.ui.setup, { failSim: true, failFixed: false, probe: 0 }); OD.stopLoop('probe'); OD.refresh(); };
  OD.acts['probe-rerun'] = () => { Object.assign(S.ui.setup, { failSim: false, failFixed: false, probe: 0 }); OD.stopLoop('probe'); OD.refresh(); };
  OD.acts['probe-fix'] = () => { S.ui.setup.failFixed = true; OD.toast(L('对话服务已用 8192 重启', 'Chat server restarted with 8192')); OD.refresh(); };
  OD.acts['try-gen'] = () => {
    const su = S.ui.setup; su.gen = 'run'; su.genPct = 0; OD.refresh();
    OD.loop('trygen', 300, () => { su.genPct = Math.min(100, su.genPct + 4); if (su.genPct >= 100) su.gen = 'done'; if (OD.route() === 'models') OD.refresh(true); return su.gen !== 'done'; });
  };

  /* 模型中心交互：启动 / 停止 / 重启、显存不足时切换、故障处理、远程探测 */
  const svcSet = (k, st, then, ms = 1300) => { S.ui.svc[k] = st; OD.refresh(); setTimeout(() => { S.ui.svc[k] = then; OD.refresh(true); }, ms); };
  OD.acts['svc-stop'] = (el) => svcSet(el.dataset.k, 'stopping', 'idle', 900);
  OD.acts['svc-restart'] = (el) => svcSet(el.dataset.k, 'starting', 'run');
  OD.acts['svc-start'] = (el) => {
    const k = el.dataset.k;
    if (k === 'music' && S.ui.svc.video === 'run' && S.hw === 'win-nv') {
      OD.modal(L('显存不够同时加载', 'Not enough VRAM for both'), `<div class="col" style="gap:12px">
        <div class="callout warn">${I.warn}<div>${L('MiniMax-Music3 预计需要 9.8 GB，当前已用 26.4 / 32 GB。低显存模式会先释放视频模型，再加载音乐模型。', 'MiniMax-Music3 needs about 9.8 GB; 26.4 / 32 GB in use. Low-VRAM mode unloads video first.')}</div></div>
        <div class="kv"><dt>${L('正在进行的视频任务', 'Running video jobs')}</dt><dd>${L('1 个（镜头 3，62%）· 会先完成再切换', '1 (shot 3, 62%) · finishes before switching')}</dd><dt>${L('切换后', 'After switching')}</dt><dd>${L('视频模型按需重新加载，约 1 分 30 秒', 'Video reloads on demand, ~1 min 30 s')}</dd></div>
        <div class="row"><button class="btn primary" data-act="swap-music">${L('等视频任务完成后切换', 'Switch after the video job')}</button><button class="btn" data-act="close">${L('取消', 'Cancel')}</button></div></div>`);
      return;
    }
    svcSet(k, 'starting', 'run');
  };
  OD.acts['swap-music'] = () => {
    OD.closeModal();
    S.ui.svc.video = 'stopping'; OD.refresh();
    OD.toast(L('镜头 3 已完成，正在释放视频模型', 'Shot 3 finished; unloading video'));
    setTimeout(() => { S.ui.svc.video = 'idle'; S.ui.svc.music = 'starting'; OD.refresh(true); }, 1000);
    setTimeout(() => { S.ui.svc.music = 'run'; OD.refresh(true); OD.toast(L('音乐模型已加载', 'Music model loaded')); }, 2400);
  };
  OD.acts.fail = (el) => {
    const i = Number(el.dataset.i); const b = el.dataset.b === '1';
    if (i === 0 && !b) return OD.modal(`${L('服务日志', 'Service log')} · FastH3 Omni`, `<div class="log" style="height:320px">${logText()}</div>`);
    if (i === 0) return svcSet('video', 'starting', 'run');
    if (i === 1) return b ? OD.toast(L('已取消，音乐模型不加载', 'Cancelled; music not loaded')) : OD.acts['svc-start']({ dataset: { k: 'music' } });
    if (i === 2 && !b) return OD.modal(L('修正命令', 'Fix command'), `<div class="log" style="height:auto;white-space:pre-wrap">vllm serve &lt;chat-model&gt; --port 8000 \\\n  --max-model-len 8192</div><div class="row" style="margin-top:12px"><button class="btn primary" data-act="toast" data-msg="${L('已复制到剪贴板', 'Copied')}">${L('复制', 'Copy')}</button><span class="dim">${L('或者在部署向导第 4 步一键重启', 'Or restart it in setup step 4')}</span></div>`);
    if (i === 2) return OD.toast(L('已改用外部 CLI（Claude Code）作为助手引擎', 'Switched the assistant to an external CLI'));
    if (i === 3) return OD.toast(L('已按素材参考模式提交延长：用上一段最后 2 秒作参考', 'Extend submitted as reference mode using the last 2 s'));
    if (i === 4) {
      const m = OD.modal(L('查询原任务', 'Query the original job'), `<div class="row"><span class="dot run"></span>${L('查询 job vid_7f2c …', 'Querying job vid_7f2c …')}</div>`);
      setTimeout(() => { if (!m.isConnected) return; m.querySelector('.mb').innerHTML = `<div class="callout ok">${I.check}<div>${L('服务确实已经受理并完成。已取回结果，没有重新提交。', 'The server had accepted and finished it. Result fetched; nothing resubmitted.')}</div></div><div class="kv" style="margin-top:12px"><dt>job</dt><dd>vid_7f2c · completed</dd><dt>${L('提交时间', 'Submitted')}</dt><dd>01:21:10</dd><dt>${L('结果', 'Result')}</dt><dd>107 ${L('帧', 'frames')} · 4.458 s · ${L('已存入镜头 3 的候选', 'added to shot 3 candidates')}</dd><dt>${L('操作 ID', 'Operation ID')}</dt><dd><code>op_3c91…</code> ${L('（同一 ID 重放返回原回执）', '(replaying returns the original receipt)')}</dd></div>`; }, 1100);
      return null;
    }
    if (i === 5) location.hash = '#/models/setup/1';
    return null;
  };
  OD.acts['remote-open'] = () => OD.modal(L('连接已有服务', 'Connect an existing server'), document.getElementById('tpl-remote').innerHTML);
  OD.acts['remote-probe'] = () => {
    const box = document.querySelector('#layer #remoteBox'); if (!box) return;
    box.innerHTML = `<div class="col" style="gap:8px" id="rp">${[L('连接 http://192.168.1.20:8091/v1', 'Connect http://192.168.1.20:8091/v1'), 'GET /v1/models', L('探测视频能力', 'Probe video capabilities'), L('登记到「模型接入」', 'Register in Model access')].map((t) => `<div class="row"><span class="dot"></span>${t}</div>`).join('')}</div>`;
    let i = 0;
    const t = setInterval(() => {
      const rows = box.querySelectorAll('#rp .row'); if (!rows.length) { clearInterval(t); return; }
      if (i > 0) rows[i - 1].querySelector('.dot').className = 'dot ok';
      if (i < rows.length) { rows[i].querySelector('.dot').className = 'dot run'; i += 1; return; }
      clearInterval(t);
      box.insertAdjacentHTML('beforeend', `<div class="callout ok">${I.check}<div>${L('已登记：远程 · FastH3 Omni（Ref2VA 分区）。可用：素材参考、接续、关键帧、局部重拍；不可用：首帧（分区不支持）、结构控制（未加载 ControlNet）。', 'Registered: remote FastH3 Omni (Ref2VA). Available: reference, continue, keyframes, reshoot. Unavailable: first frame, structure control.')}</div></div><div class="row"><button class="btn primary" data-act="close">${L('完成', 'Done')}</button></div>`);
    }, 500);
  };

  P.models = function (rest) {
    if (rest[0] === 'setup') return setup(Number(rest[1]) || 1);
    return modelsOverview();
  };
})();
