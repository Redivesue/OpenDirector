/* 页面：画布（含右侧 AI 助手）与全屏时间线。所有交互都是前端模拟，不连后端。 */
(function () {
  const P = OD.pages;
  const S = ODState;
  const pin = OD.pin;
  const T = (zh, en) => ({ zh, en });
  const tx = (v) => (v && typeof v === 'object' && 'zh' in v ? L(v.zh, v.en) : v);

  const SHOTS = () => [
    { n: 1, t: L('阳光其实包含所有颜色', 'Sunlight holds every colour'), desc: L('一束白光穿过棱镜，分成七种颜色洒在地面上。', 'A white beam passes through a prism and fans into colours on the ground.'), cam: L('固定 · 中景', 'Static · medium'), dur: 6.2 },
    { n: 2, t: L('日落时光穿过更厚的大气', 'Sunset light crosses more air'), desc: L('夕阳贴近地平线，光线斜穿厚厚的大气层，天空变成橙红。', 'The sun sits low; light crosses thick air and the sky turns orange.'), cam: L('缓慢横移', 'Slow truck'), dur: 7.1 },
    { n: 3, t: L('蓝光更容易被分子散射', 'Blue light scatters more'), desc: L('空气分子像小弹珠一样漂浮，一束白光射入后，蓝色光点向四周弹散，其他颜色直直穿过。', 'Air molecules float like marbles; a white beam enters and blue points scatter while other colours pass straight.'), cam: L('推镜头 · 近景', 'Push in · close'), dur: 8.4 },
    { n: 4, t: L('太空里没有大气，所以是黑的', 'No air in space, so black'), desc: L('镜头从地面升到太空，天空由蓝渐变成黑，星星出现。', 'The camera rises into space; the sky fades from blue to black and stars appear.'), cam: L('拉远 · 远景', 'Pull out · wide'), dur: 6.0 },
    { n: 5, t: L('所以我们看到蓝色的天空', 'So the sky looks blue'), desc: L('小蓝站在草地上抬头，头顶是干净的蓝天。', 'Lan stands on the grass looking up at a clean blue sky.'), cam: L('仰拍', 'Low angle'), dur: 5.6 },
    { n: 6, t: L('下次抬头时想一想', 'Next time, look up'), desc: L('小蓝面向镜头挥手，画面定格。', 'Lan waves at the camera; the frame holds.'), cam: L('固定 · 中景', 'Static · medium'), dur: 5.2 },
  ];

  /* ---------- 画布状态 ---------- */
  const init = () => ({
    sel: 3, paused: false, gate: 'open', music: 'none', msgs: [], playing: false, hoodie: 'blue', camOverride: {},
    shots: [
      { st: 'done', vers: 1, adopted: 1 }, { st: 'done', vers: 2, adopted: 2 }, { st: 'gen', pct: 62, vers: 0, adopted: 0 },
      { st: 'wait', vers: 0, adopted: 0 }, { st: 'queue', vers: 0, adopted: 0 }, { st: 'queue', vers: 0, adopted: 0 },
    ],
    comp: { model: { video: 'fasth3' }, mode: 'ref', ratio: '16:9', res: '768P', dur: 8, durVO: true, refs: [], recipe: 'auto' },
    craft: { cam: 1, shot: 3, light: -1, color: 0, cast: 0, sound: 1 },
    log: [
      [T('助手', 'Assistant'), T('采用镜头 2 的 v2（色温调回青蓝）', 'Adopted shot 2 v2 (cooler grade)'), '01:24'],
      [T('助手', 'Assistant'), T('按实测配音回写 6 个镜长', 'Re-timed 6 shots to measured VO'), '01:19'],
      [T('你', 'You'), T('确认剧本与分镜表', 'Approved script & storyboard'), '01:12'],
      [T('你', 'You'), T('锁定角色卡「小蓝」', 'Locked character “Lan”'), '01:10'],
    ],
  });
  S.ui.cv = init();
  OD.pageReset.push(() => { S.ui.cv = init(); S.ui.tl = initTl(); });
  const cv = () => S.ui.cv;
  OD.cvDone = () => cv().shots.filter((s) => s.st === 'done' || s.st === 'cand').length;

  const say = (k, text, extra = {}) => { cv().msgs.push({ k, text, ...extra }); OD._scrollChat = true; };
  const logEv = (who, what) => { const d = new Date(); cv().log.unshift([who, what, `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`]); };

  /* 本地显存只够一次生成一个镜头：排队逐个推进 */
  function tick() {
    const c = cv();
    if (c.paused) return true;
    const shots = SHOTS();
    let g = c.shots.findIndex((s) => s.st === 'gen');
    if (g >= 0) {
      const s = c.shots[g];
      s.pct = Math.min(100, s.pct + 7);
      if (s.pct >= 100) {
        s.vers += 1;
        if (s.adopted) { s.st = 'cand'; say('tool', T(`镜头 ${g + 1} 新结果 v${s.vers} 已生成 · 作为候选，未替换当前 v${s.adopted}`, `Shot ${g + 1} v${s.vers} ready · kept as a candidate, v${s.adopted} still in use`)); } else { s.st = 'done'; s.adopted = s.vers; say('tool', T(`镜头 ${g + 1} 已生成 · ${shots[g].dur} 秒 · 已检查：人物一致、无口型、动作定格`, `Shot ${g + 1} done · ${shots[g].dur} s · checked: consistent, no lip sync, hold`)); }
        g = -1;
      }
    }
    if (g < 0) {
      const q = c.shots.findIndex((s) => s.st === 'queue');
      if (q >= 0) { c.shots[q].st = 'gen'; c.shots[q].pct = 0; if (!OD.G.sel('demo')) c.sel = q + 1; } else if (c.shots.every((s) => s.st === 'done' || s.st === 'cand') && c.music === 'none') {
        c.music = 'ask';
        say('bot', T('6 个镜头都生成完了。下一步是配乐：需要加载 MiniMax-Music3。本机显存不够同时放视频和音乐，会先释放视频模型（之后再生成视频要重新加载约 1 分 30 秒）。', 'All 6 shots are done. Next is music, which needs MiniMax-Music3. VRAM cannot hold video and music together, so the video model unloads first (reloading later takes ~1 min 30 s).'), { gate: 'music' });
      }
    }
    if (OD.route() === 'canvas') OD.refresh(true);
    return c.shots.some((s) => s.st === 'gen' || s.st === 'queue');
  }
  const run = () => OD.loop('cvq', 600, tick);

  const stageIdx = () => { const c = cv(); if (c.music === 'done') return 6; if (c.music === 'ask' || c.music === 'gen') return 5; return 4; };

  function node(x, y, w, label, icon, body, extra = '', attrs = '') {
    return `<div class="node ${extra}" style="left:${x}px;top:${y}px;width:${w}px" ${attrs}><div class="nlabel">${I[icon]}${label}</div>${body}</div>`;
  }
  const hue = (v) => (v > 1 ? `filter:hue-rotate(${(v - 1) * 28}deg) saturate(1.1)` : '');

  function stage() {
    const c = cv();
    const shots = SHOTS();
    const pos = shots.map((s, i) => [780 + (i % 2) * 236, 40 + Math.floor(i / 2) * 185]);
    const shotNodes = shots.map((s, i) => {
      const [x, y] = pos[i];
      const st = c.shots[i];
      const pic = st.adopted ? `<div style="position:absolute;inset:0;${hue(st.adopted)}">${scene(i, { caption: true })}</div>` : '';
      const ov = st.st === 'done' ? `<div class="ncap"><span class="lock">${I.lock}${L('小蓝', 'Lan')}</span><span class="lock">${I.lock}${L('风格', 'Style')}</span>${st.vers > 1 ? `<span class="lock" style="background:#2a2a2f;color:var(--text-2)">v${st.adopted}/${st.vers}</span>` : ''}</div>`
        : st.st === 'cand' ? `<div class="cand-bar"><span>${L(`新候选 v${st.vers}`, `New v${st.vers}`)}</span><button data-act="adopt" data-n="${i + 1}" data-v="${st.vers}">${L('采用', 'Adopt')}</button><button class="ghost" data-act="keep-cur" data-n="${i + 1}">${L(`保留 v${st.adopted}`, `Keep v${st.adopted}`)}</button></div>`
          : st.st === 'gen' ? `<div class="gen-ov" style="${st.adopted ? 'background:#0d0d0fb0' : ''}"><span class="row" style="gap:6px"><span class="dot run"></span>${c.paused ? L('队列已暂停 · 本镜继续', 'Queue paused · this shot continues') : L('本地生成中', 'Generating locally')} · ${st.pct}%</span><div class="progress" style="width:70%"><i style="width:${st.pct}%;transition:width .5s"></i></div><span class="dim">FastH3 Omni · ${L(`预计还需 ${Math.max(1, Math.round((100 - st.pct) / 7 * 0.6 * 4))} 秒`, `~${Math.max(1, Math.round((100 - st.pct) / 7 * 0.6 * 4))} s left`)}</span></div>`
            : st.st === 'wait' ? `<div class="gen-ov" style="background:#1a1720"><span class="row" style="gap:6px;color:var(--warn)">${I.warn}${L('等你决定参考图', 'Waiting for your call')}</span><span class="dim">${L('见右侧助手', 'See the assistant')}</span></div>`
              : `<div class="gen-ov" style="background:#141416"><span class="dim">${L('排队中', 'Queued')} · ${L('第', '#')}${c.shots.slice(0, i).filter((x) => x.st === 'queue').length + 1}</span></div>`;
      const isSel = c.sel === i + 1 && !OD.G.sel('demo');
      const bar = isSel ? `<div class="node-bar">
        <button data-act="regen" data-n="${i + 1}" title="${L('结果作为新候选，不会自动替换', 'Result becomes a candidate; nothing is replaced')}">${I.refresh}${L('重新生成', 'Regenerate')}</button>
        <button data-act="gcont" data-id="shot-${i + 1}" title="${L('在右侧新建一个接续节点', 'Add a continuation node to the right')}">${I.chev}${L('接续', 'Continue')}</button>
        <button data-act="reshoot" data-n="${i + 1}">${I.film}${L('局部重拍', 'Reshoot')}</button>
        <button id="verBtn" data-act="versions" data-n="${i + 1}" ${st.vers ? '' : 'disabled'}>${I.layers}${st.vers ? `v${st.adopted || st.vers}/${st.vers}` : L('无版本', 'No versions')}${I.down}</button>
        <button data-act="go" data-href="#/timeline">${I.timeline}</button></div>` : '';
      const vpin = isSel ? pin('idea', L('交互建议：候选与采用分开', 'Idea: candidates vs adoption'), L('「重新生成」的结果作为新候选挂在节点上，要点「采用」才会替换并同步到时间线；「版本」里可以随时切回。对应 AGENTS.md 原则 3。', 'Regenerated results are candidates; only Adopt replaces and syncs the timeline.'), 'right:-10px;top:-40px') : '';
      return node(x, y, 216, `${String(s.n).padStart(2, '0')} | ${s.t}`, 'video', `${vpin}${bar}<div class="nbody" style="position:relative;aspect-ratio:16/9">${pic}${ov}</div>`, isSel ? 'sel' : '', `id="shot-${i + 1}" data-act="sel-shot" data-n="${i + 1}"`);
    }).join('');
    const wires = [
      [290, 150, 330, 150], [730, 110, 780, 100], [730, 200, 780, 285],
      [290, 470, 780, 470], [290, 640, 780, 110],
      [730, 435, 760, 600], [730, 535, 760, 640], [1120, 520, 1060, 590],
    ].map(([a, b, cc, d], k) => `<path class="${k === 2 || k === 3 ? 'hot' : ''}" d="M${a} ${b} C ${(a + cc) / 2} ${b}, ${(a + cc) / 2} ${d}, ${cc} ${d}"/>`).join('');
    const doneN = OD.cvDone();
    const busy = c.shots.some((s) => s.st === 'gen' || s.st === 'queue');
    return `<div class="stage" id="stage" style="width:1260px;height:770px">
      <svg class="wires" width="1260" height="770">${wires}</svg><svg class="wires" id="gwires" width="1260" height="770"></svg>
      ${node(30, 40, 260, L('剧本 · 90 秒 · 已确认', 'Script · 90 s · approved'), 'text', `<div class="nbody text" style="height:300px;overflow:hidden">
        <b>${L('为什么天空是蓝的', 'Why is the sky blue')}</b><br><span class="dim">${L('主持人：小蓝 · 语气：轻松好奇', 'Host: Lan · curious, light')}</span><br><br>
        ${[['00–06s', L('你有没有想过，阳光其实是彩色的？', 'Did you know sunlight is made of colours?')], ['06–13s', L('日落时，光要穿过更厚的大气……', 'At sunset, light crosses more air…')], ['13–22s', L('空气分子很小，蓝光波长短，更容易被它们弹开。', 'Tiny molecules scatter short blue waves.')], ['22–28s', L('到了太空，没有空气可以散射……', 'In space there is nothing to scatter…')], ['28–34s', L('所以我们抬头，看到的是蓝色。', 'So when we look up, we see blue.')], ['34–39s', L('下次抬头时，想一想今天的小知识。', 'Next time, remember this.')]].map(([a, b], i) => `<div class="${c.sel === i + 1 ? 'hl' : ''}"><b>${a}</b> ${b}</div>`).join('')}</div>`, '', 'id="fx-script"')}
      ${node(330, 40, 400, L('分镜表 · 6 镜 · 镜长已按配音回写', 'Storyboard · 6 shots · timed to VO'), 'table', `<div class="nbody" style="position:relative">
        <table class="tbl sb-tbl" style="font-size:10.5px"><thead><tr><th>#</th><th>${L('画面', 'Shot')}</th><th>${L('运镜', 'Camera')}</th><th>${L('镜长', 'Len')}</th><th></th></tr></thead><tbody>
        ${shots.map((s, i) => { const st = c.shots[i].st; return `<tr class="${c.sel === i + 1 ? 'on' : ''} ${c.camOverride[i + 1] ? 'flash-row' : ''}" data-act="sel-shot" data-n="${i + 1}"><td>${s.n}</td><td>${s.t}</td><td class="muted">${tx(c.camOverride[i + 1]) || s.cam}</td><td>${s.dur}s</td><td>${st === 'done' ? '<span class="dot ok"></span>' : st === 'cand' ? '<span class="dot" style="background:var(--accent)"></span>' : st === 'gen' ? '<span class="dot run"></span>' : st === 'wait' ? '<span class="dot warn"></span>' : '<span class="dot"></span>'}</td></tr>`; }).join('')}
        </tbody></table>
        <div class="row" style="padding:8px 10px;border-top:1px solid var(--line)">${busy ? `<button class="btn sm ${c.paused ? 'primary' : ''}" data-act="q-pause">${c.paused ? I.play : I.pause}${c.paused ? L('继续队列', 'Resume queue') : L('暂停队列', 'Pause queue')}</button>` : `<button class="btn sm primary" data-act="toast" data-msg="${L('6 镜都已生成；要重做某一镜，选中它点「重新生成」', 'All 6 done; select a shot and Regenerate to redo it')}">${I.spark}${L('批量生成 6 镜', 'Generate all 6')}</button>`}<span class="dim" style="font-size:11px">${L(`${doneN} 完成 · ${c.shots.filter((s) => s.st === 'gen').length} 生成中 · ${c.shots.filter((s) => s.st === 'queue').length} 排队${c.shots.some((s) => s.st === 'wait') ? ' · 1 等待决定' : ''}`, `${doneN} done · ${c.shots.filter((s) => s.st === 'gen').length} running · ${c.shots.filter((s) => s.st === 'queue').length} queued${c.shots.some((s) => s.st === 'wait') ? ' · 1 waiting' : ''}`)}</span></div>
        ${pin('new', L('分镜表节点 + 批量生成', 'Storyboard node + batch'), L('点任意一行会选中对应镜头。队列按本地显存一次生成一镜，每镜仍是独立的任务和回执。打开页面后可以看到镜头 3 → 5 → 6 依次完成；「暂停队列」只停后续排队，正在生成的那一镜会继续完成。', 'Click a row to select its shot. One shot at a time on local VRAM; each is its own job. Pausing stops queued work only.'), 'right:-10px;top:-10px')}</div>`, '', 'id="fx-board"')}
      ${node(30, 400, 260, L('角色卡 · 小蓝', 'Character · Lan'), 'user', `<div class="nbody" style="position:relative;padding:10px">
        <div class="row" style="gap:10px;align-items:flex-start"><div class="thumb" style="width:80px;aspect-ratio:3/4;flex:none;${c.hoodie === 'yellow' ? 'filter:hue-rotate(190deg)' : ''}">${scene(5, { caption: false })}</div>
        <div style="font-size:11px;line-height:1.6"><div><span class="dim">${L('外貌', 'Look')}</span> ${c.hoodie === 'yellow' ? L('短发、圆脸、黄色卫衣', 'Short hair, round face, yellow hoodie') : L('短发、圆脸、蓝色卫衣', 'Short hair, round face, blue hoodie')}</div><div><span class="dim">${L('不可变', 'Fixed')}</span> ${L('发型、服装颜色、身高比例', 'Hair, outfit colour, proportions')}</div><div><span class="dim">${L('音色', 'Voice')}</span> ${L('清亮少年 · MOSS-TTS-Nano', 'Bright youth · MOSS-TTS-Nano')}</div></div></div>
        <div class="row" style="margin-top:8px"><span class="lock">${I.lock}${L('已锁定 · 用于 6 镜', 'Locked · in 6 shots')}</span><button class="btn sm ghost" style="height:20px;padding:0 6px;font-size:10.5px" data-act="char-open">${L('编辑', 'Edit')}</button></div>
        ${pin('new', L('角色锁定', 'Character lock'), L('角色卡把定妆图、文字描述和音色绑在一起。点「编辑」试着把卫衣改成黄色：会先列出受影响的镜头，再由你决定只用于之后的镜头，还是重做已完成的镜头（重做结果作为候选，不自动替换）。', 'Edit the card: affected shots are listed first; you choose future-only or redo (redos become candidates).'), 'right:-10px;top:-10px')}</div>`, '', 'id="fx-char"')}
      ${node(30, 600, 260, L('风格锁定', 'Style lock'), 'palette', `<div class="nbody" style="padding:10px;font-size:11px;position:relative">
        <div class="row" style="gap:6px;margin-bottom:6px">${['#8fd3ff', '#2d6fc4', '#ffd166', '#2b4c3f', '#f1c7a8'].map((cc) => `<span style="width:18px;height:18px;border-radius:5px;background:${cc}"></span>`).join('')}</div>
        <div>${L('柔和扁平插画 · 轻微胶片颗粒 · 青蓝主色', 'Soft flat illustration · light grain · cyan-blue')}</div><div class="dim">${L('镜头锁死，嘴部不动，动作定格约 1 秒', 'Locked camera, no lip sync, ~1 s hold')}</div></div>`, '', 'id="fx-style"')}
      ${node(330, 400, 400, L('旁白 · MOSS-TTS-Nano · 00:39', 'Narration · MOSS-TTS-Nano · 00:39'), 'mic', `<div class="nbody" style="padding:10px"><div class="row"><span class="voice" style="padding:0;border:0;background:none"><span class="play" data-act="vo-play">${c.playing ? I.pause : I.play}</span></span><div class="wave ${c.playing ? 'anim' : ''}"></div><span class="dim" style="font-size:11px">${c.playing ? '00:12' : '00:39'}</span></div></div>`, '', 'id="fx-vo"')}
      ${node(330, 500, 400, L('配乐 · MiniMax-Music3 · 轻快木琴', 'Music · MiniMax-Music3 · light marimba'), 'music', `<div class="nbody" style="padding:10px"><div class="row"><span class="voice" style="padding:0;border:0;background:none"><span class="play">${I.play}</span></span><div class="wave ${c.music === 'gen' ? 'anim' : ''}" style="opacity:${c.music === 'done' ? 0.8 : 0.3}"></div>${{ none: `<span class="badge">${L('按需加载', 'On demand')}</span>`, ask: `<span class="badge warn">${L('等你确认', 'Needs OK')}</span>`, gen: `<span class="badge info">${L('生成中', 'Generating')}</span>`, done: `<span class="badge ok">00:39</span>`, skip: `<span class="badge">${L('已跳过', 'Skipped')}</span>` }[c.music]}</div></div>`, '', 'id="fx-music"')}
      ${shotNodes}
      ${OD.G.nodes('demo')}
      ${node(330, 590, 896, L('时间线 · 16:9 · 24 fps', 'Timeline · 16:9 · 24 fps'), 'timeline', `<div class="nbody" style="padding:8px 10px;position:relative">
        <div class="row" style="margin-bottom:6px;font-size:11px"><span class="dim">00:00 / 00:39</span><span style="flex:1"></span><span class="badge accent">${L('字幕：取自剧本', 'Subtitles from script')}</span><a class="btn sm" href="#/timeline">${L('全屏编辑', 'Full screen')}</a></div>
        ${[['v', 6], ['a', 1], ['m', 1], ['s', 6]].map(([k, n]) => `<div style="position:relative;height:22px;margin:4px 0">${Array.from({ length: n }, (_, j) => (k === 'v' && !c.shots[j].adopted) || (k === 'm' && c.music !== 'done') ? '' : `<div class="clip ${k}" style="left:${(j / n) * 100}%;width:calc(${100 / n}% - 3px);${k !== 'v' && n === 1 ? 'width:100%' : ''}">${k === 'v' ? `<span>${j + 1}${c.shots[j].vers > 1 ? ` · v${c.shots[j].adopted}` : ''}</span>` : k === 's' ? '<span>Aa</span>' : ''}</div>`).join('')}</div>`).join('')}
        <div class="playhead" style="left:31%"></div>
        ${pin('keep', L('时间线节点保留现有交互', 'Timeline node unchanged'), L('沿用现有时间线节点和「全屏编辑」。时间线只放「已采用」的版本：候选结果不会自动进入成片。', 'Existing node; only adopted versions appear, candidates never slip in.'), 'right:-10px;top:-10px')}</div>`, '', 'id="fx-tl"')}
    </div>`;
  }

  function msgHtml(m0) {
    const m = { ...m0, text: tx(m0.text), link: m0.link ? [m0.link[0], tx(m0.link[1])] : null };
    if (m.k === 'user') return `<div class="msg user">${m.text}</div>`;
    if (m.k === 'tool') return `<div class="tool-call">${I.check}${m.text}</div>`;
    if (m.k === 'cmd') return `<div class="tool-call">${I.terminal}<code>${m.text}</code></div>`;
    const gate = m.gate === 'music' && cv().music === 'ask' ? `<div class="gate"><button class="btn sm primary" data-act="music-go">${L('加载音乐模型并生成', 'Load music & generate')}</button><button class="btn sm" data-act="music-skip">${L('先不配乐', 'Skip music')}</button></div>` : '';
    const link = m.link ? `<div class="gate"><a class="btn sm primary" href="${m.link[0]}">${m.link[1]}</a></div>` : '';
    return gate || link ? `<div class="stagebox"><div class="sb" style="color:#d9d9de">${m.text}</div>${gate}${link}</div>` : `<div class="msg bot">${m.text}</div>`;
  }

  function assistant() {
    const c = cv();
    const si = stageIdx();
    const doneN = OD.cvDone();
    const stages = [[L('剧本与分镜表', 'Script & storyboard'), L('已确认', 'Approved')], [L('角色定妆图', 'Character looks'), L('3 张 · 已锁定', '3 views · locked')], [L('选音色并生成配音', 'Voice & narration'), '00:39'], [L('按实测配音回写镜长', 'Re-time shots to VO'), L('6 镜', '6 shots')], [L('逐镜生成视频', 'Generate shots'), `${doneN}/6`], [L('配乐与音效', 'Music & SFX'), c.music === 'done' ? '00:39' : c.music === 'skip' ? L('已跳过', 'Skipped') : ''], [L('三轨交付与导出', 'Stems & export'), '']];
    return `<aside class="assistant ${S.assistant ? '' : 'hidden'}" id="assistant">
      <div class="as-head"><span class="who">${I.spark}${L('AI 助手', 'Assistant')}</span><span class="badge">${OD.agentBadge()}</span><span style="flex:1"></span><button class="icon-btn" title="Trace" id="traceBtn" data-act="trace">${I.clock}</button><button class="icon-btn" id="closeAs">${I.x}</button></div>
      <div class="as-body" style="position:relative">
        ${pin('change', L('助手按配方阶段推进', 'Assistant follows recipe stages'), L('不改 agent 框架和 CLI 机制（清单 H1）。效率来自三处：配方把流程固定成阶段、每阶段有确认点、助手直接在画布上产出可编辑的节点。下方有三个快捷回复可以点，看助手怎样改画布。', 'No framework change. Try the quick replies below to see the assistant edit the canvas.'), 'right:6px;top:4px')}
        <div class="msg user">${L('做一支 90 秒科普短片，主题「为什么天空是蓝的」，主持人用', 'Make a 90 s explainer on why the sky is blue, host')} <span class="ref-chip">@${L('小蓝', 'Lan')}</span>，${L('阶段确认模式', 'staged mode')} <span class="skill-chip">/science-explainer</span></div>
        <div class="msg bot">${L('好的，按「AI 人物科普短片」配方推进。本机已就绪：FastH3 Omni（视频）、MOSS-Image-SFT（图片）、MOSS-TTS-Nano（配音）。每个阶段完成后我会停下来等你确认。', 'Using the explainer recipe. Local video, image and voice are ready. I will pause after each stage.')}</div>
        <div class="stagebox"><div class="sh">${I.spark}<b>${L('科普短片 · 阶段确认模式', 'Explainer · staged mode')}</b><span style="flex:1"></span><span class="dim">${si + 1}/7</span></div>
          <div class="sb stagelist">${stages.map(([a, b], i) => { const s = i < si ? 'done' : i === si ? 'cur' : ''; return `<div class="it ${s}"><span class="n">${s === 'done' ? '✓' : i + 1}</span><span style="flex:1">${a}</span><span class="dim">${b}</span></div>`; }).join('')}</div></div>
        <div class="tool-call">${I.terminal}<code>opendirector video create --node shot-03 --model fasth3-omni</code></div>
        <div class="tool-call">${I.check}${L('镜头 2 已生成 · 7.125 秒 · 已检查：人物一致、无口型、动作定格', 'Shot 2 done · 7.125 s · checked: consistent, no lip sync, hold')}</div>
        <div class="msg bot">${L('镜头 2 的光线比镜头 1 偏暖。我按风格锁定把色温调回青蓝后再生成了一次，第二版已采用；第一版保留在该节点的历史里。', 'Shot 2 came out warmer than shot 1; I regenerated with the style lock and adopted v2. v1 stays in history.')}</div>
        <div class="stagebox" style="position:relative"><div class="sh">${c.gate === 'open' ? I.warn : I.check}<b>${c.gate === 'open' ? L('需要你决定', 'Your call') : L('已决定', 'Decided')}</b></div>
          <div class="sb">${L('镜头 4「太空是黑的」在 Ref2VA 分区下不能用纯文本生成。用镜头 3 的最后一帧作参考图，还是你上传一张太空图？', 'Shot 4 cannot be text-only on Ref2VA. Use shot 3’s last frame as reference, or upload a space image?')}</div>
          ${c.gate === 'open' ? `<div class="gate"><button class="btn sm primary" data-act="gate4" data-v="frame">${L('用镜头 3 最后一帧', 'Use shot 3 last frame')}</button><button class="btn sm" data-act="gate4-upload">${I.upload}${L('上传参考图', 'Upload')}</button></div>` : `<div class="gate" style="color:var(--text-2);font-size:12px">${I.check}${c.gate === 'frame' ? L('用镜头 3 最后一帧作参考', 'Using shot 3 last frame') : L('使用你选的「太空.jpg」', 'Using your space.jpg')}</div>`}
          ${pin('new', L('只在需要创作决定时打断', 'Interrupt only for creative calls'), L('助手不为每次工具调用请求确认，只在超出授权或需要创作取舍时停下。镜头 4 在你决定前一直等待，队列会先跳过它生成镜头 5、6。', 'Asks only for creative calls. Shot 4 waits while the queue moves on to 5 and 6.'), 'right:6px;top:4px')}</div>
        ${c.msgs.map(msgHtml).join('')}
      </div>
      <div class="as-input">
        <div class="quick">${[[1, L('把镜头 5 改成仰拍，更有气势', 'Make shot 5 a low angle, more heroic')], [2, L('镜头 1 的光再亮一点', 'Brighten shot 1 a little')], [3, L('先暂停，我自己改改分镜', 'Pause, I will edit the storyboard')]].map(([k, t]) => `<button data-act="qr" data-v="${k}">${t}</button>`).join('')}</div>
        <div class="box"><textarea id="asText" placeholder="${L('继续说，或 @ 节点、角色、提示词框架…（回车发送）', 'Reply, or @ a node, character or framework… (Enter to send)')}"></textarea>
        <div class="row"><button class="chip-sel" id="skBtn" data-act="skills">${I.spark}${L('技能', 'Skills')}</button><button class="chip-sel" id="fwBtn" data-act="fws">${I.book}${L('框架', 'Frameworks')}</button><button class="chip-sel" id="asAt" data-act="as-at">@</button><span style="flex:1"></span><button class="btn sm ghost" id="stopBtn" data-act="stop-menu">${I.stop}${L('停止…', 'Stop…')}</button><span class="send" data-act="as-send" style="cursor:pointer">${I.chev}</span></div></div>
        ${OD.agentChip()}
        ${pin('idea', L('交互建议：停止分三种', 'Idea: three kinds of stop'), L('点「停止…」：停止回复、停止后续编排、取消已提交任务是三件不同的事。后两者分别对应「不再提交」和「请求本地服务取消并等确认」，避免一个按钮误杀正在跑的镜头。', 'Stop reply, stop orchestration and cancel submitted jobs are different; split them.'), 'right:60px;bottom:40px')}</div>
    </aside>`;
  }

  const CRAFT = () => ({
    cam: ['camera', L('运镜', 'Camera'), [L('固定', 'Static'), L('推镜头', 'Push in'), L('拉远', 'Pull out'), L('横移', 'Truck'), L('环绕', 'Orbit'), L('仰拍', 'Low angle')], L('运镜词典 v0.3', 'Camera moves v0.3')],
    shot: ['eye', L('景别', 'Framing'), [L('远景', 'Wide'), L('全景', 'Full'), L('中景', 'Medium'), L('近景', 'Close'), L('特写', 'Extreme close')], L('景别与构图 v0.2', 'Framing v0.2')],
    light: ['sun', L('光线', 'Light'), [L('晨光侧逆', 'Morning rim'), L('正午', 'Noon'), L('黄金时刻', 'Golden hour'), L('蓝调', 'Blue hour')], L('光线氛围 v0.2', 'Lighting v0.2')],
    color: ['palette', L('色彩', 'Colour'), [L('青蓝 · 跟随风格', 'Cyan · from style'), L('暖黄', 'Warm yellow'), L('低饱和', 'Muted')], L('色彩与调色 v0.1', 'Colour v0.1')],
    cast: ['user', L('角色', 'Cast'), [L('小蓝 🔒', 'Lan 🔒'), L('林教授', 'Prof. Lin')], L('人物一致性卡 v0.4', 'Character card v0.4')],
    sound: ['mic', L('声音', 'Sound'), [L('只要环境声', 'Ambience only'), L('环境声 + 无对白', 'Ambience, no lines'), L('旁白对位', 'Under narration')], L('H3 声音描述', 'H3 soundscape')],
  });

  function composer() {
    const c = cv(); const cp = c.comp;
    const shot = SHOTS()[c.sel - 1];
    const cr = CRAFT();
    const chipTxt = [c.craft.cam, c.craft.shot].every((v) => v < 0) ? '' : `<span class="skill-chip">${I.camera}${[c.craft.cam >= 0 ? cr.cam[2][c.craft.cam] : '', c.craft.shot >= 0 ? cr.shot[2][c.craft.shot] : ''].filter(Boolean).join('·')}</span>`;
    const extra = [c.craft.light >= 0 ? cr.light[2][c.craft.light] : '', c.craft.color >= 0 ? cr.color[2][c.craft.color] : '', c.craft.sound >= 0 ? cr.sound[2][c.craft.sound] : ''].filter(Boolean);
    const st = c.shots[c.sel - 1];
    return `<div class="composer" id="composer">
      <div class="chips" style="position:relative">${Object.entries(cr).map(([k, [ic, a, opts]]) => `<button class="craft ${c.craft[k] >= 0 ? 'on' : ''}" id="craft-${k}" data-act="craft" data-k="${k}">${I[ic]}<span><small>${a}</small>${c.craft[k] >= 0 ? opts[c.craft[k]] : L('不使用', 'Off')}</span></button>`).join('')}
        ${pin('new', L('创作手法条', 'Craft bar'), L('点任意一项会展开可选手法，选中后作为「技能片段」插进下面的提示词。每一项背后是一份有版本、验证过的提示词框架，和现有图片预设 chip 是同一机制（promptSkill.ts），扩展到视频（清单 E3）。', 'Click any item to pick a move; it is inserted into the prompt as a versioned framework snippet.'), 'right:-6px;top:-8px')}</div>
      <div class="box">
        <div class="row" style="margin-bottom:6px;font-size:11px"><span class="badge accent">${L(`镜头 ${c.sel}`, `Shot ${c.sel}`)}</span><span class="dim">${st.st === 'gen' ? L('生成中，可以先改提示词，下次生成生效', 'Generating; edits apply to the next run') : st.st === 'wait' ? L('等你在右侧决定参考图', 'Waiting for your call on the right') : L('改完点发送：结果作为新候选', 'Send to regenerate: result becomes a candidate')}</span></div>
        <div class="ptext">${chipTxt} ${shot.desc} ${c.craft.cast >= 0 ? `<span class="ref-chip">@${c.craft.cast === 0 ? L('小蓝', 'Lan') : L('林教授', 'Prof. Lin')}</span>` : ''} ${extra.length ? `<span class="dim">${extra.join(' · ')}</span>` : ''} ${c.sel > 1 ? `<span class="ref-chip">@${L(`镜头${c.sel - 1}·尾帧`, `Shot ${c.sel - 1} · last frame`)}</span>` : ''}${cp.refs.map((r) => `<span class="ref-chip">@${r}<span class="x" data-act="rmref" data-ctx="comp" data-v="${r}">×</span></span>`).join('')}</div>
        <div class="bar">
          <button class="chip-sel" id="cModel" data-act="c-model">${I.video}${OD.modelName('video', cp.model.video)} ${OD.stTag(OD.MODELS().video.find((m) => m.id === cp.model.video).st).replace('class="badge', 'style="height:16px" class="badge')}${I.down}</button>
          <button class="chip-sel" id="cMode" data-act="c-mode">${OD.modeName(cp.mode)}${I.down}</button>
          <button class="chip-sel" id="cRatio" data-act="c-ratio">${cp.ratio} · ${cp.res}${I.down}</button>
          <button class="chip-sel" id="cDur" data-act="c-dur">${I.clock}${cp.durVO ? `${shot.dur}s ${L('(跟随配音)', '(from VO)')}` : `${cp.dur}s`}${I.down}</button>
          <button class="chip-sel" id="cAt" data-act="c-at">@</button>
          <span class="cost">${L('本地 · 不计费 · 约 40 秒', 'Local · free · ~40 s')}</span>
          <span class="send" data-act="regen" data-n="${c.sel}" style="cursor:pointer">${I.chev}</span>
        </div>
      </div>
      ${pin('change', L('模型与计费提示', 'Model & cost hint'), L('模型选择器只列出已登记的本地模型并显示状态；点「素材参考」可以看到置灰的模式和原因，原因来自部署向导里选的服务分区。原来显示积分的位置改为显示本地耗时预估。', 'Model picker lists registered local models; the mode menu greys out modes with reasons from the chosen partition.'), 'left:-10px;bottom:6px')}
    </div>`;
  }

  P.canvas = function () {
    const c = cv();
    const html = `<div class="canvas-wrap">
      <div class="canvas" id="cv">
        <div class="canvas-head"><img src="assets/img/logo.png" style="width:26px;border-radius:6px"><span class="title" id="cvTitle" data-act="cv-proj" style="cursor:pointer">${L('科普短片 · 为什么天空是蓝的', 'Explainer · Why is the sky blue')} ${I.down}</span><span class="meta">${L(`节点 ${14 + OD.G.count('demo')}`, `${14 + OD.G.count('demo')} nodes`)}</span><span class="meta"><span class="dot ok"></span> ${L('已保存到本机', 'Saved locally')}</span>
          <span class="spacer"></span>
          <div class="seg"><button data-act="toast" data-msg="${L('对话视图沿用现有界面', 'Chat view stays as it is today')}">${L('对话', 'Chat')}</button><button class="on">${L('画布', 'Canvas')}</button></div>
          <a class="badge ok" href="#/models" style="height:24px;padding:0 9px">${I.chip}${L(`本地 ${Object.values(S.ui.svc).filter((v) => v === 'run').length + 1}/5 就绪`, `Local ${Object.values(S.ui.svc).filter((v) => v === 'run').length + 1}/5 ready`)}</a>
          <button class="icon-btn" data-act="toast" data-msg="${L('搜索节点、素材和提示词（沿用现有）', 'Search nodes, assets and prompts (existing)')}">${I.search}</button><span style="position:relative;display:inline-flex"><button class="icon-btn" id="histBtn" data-act="history">${I.clock}</button>${pin('idea', L('交互建议：同一条改动记录', 'Idea: one change log'), L('你和助手的改动进同一条记录流，带来源标签。助手继续前先读新改动，你也能看清谁改了什么。', 'Your edits and the assistant’s share one labelled log.'), 'right:-8px;top:-6px')}</span><button class="btn sm" data-act="toast" data-msg="${L('已导出画布为 PNG', 'Canvas exported as PNG')}">${L('导出画布', 'Export canvas')}</button></div>
        ${OD.G.toolrail('demo')}
        <div id="stageHost" class="stageHost" style="position:absolute;inset:0">${stage()}</div>
        ${OD.G.sel('demo') ? OD.G.composer('demo') : composer()}
        ${OD.G.foot('demo')}
        ${S.assistant ? '' : `<button class="ai-fab" id="openAs">${I.spark}${L('与 AI 对话', 'Chat with AI')}</button>`}
      </div>
      ${assistant()}
    </div>`;
    return {
      html, wide: true, noSide: true, title: L('画布', 'Canvas'),
      after(main) {
        OD.G.after(main, 'demo');
        const cl = main.querySelector('#closeAs');
        cl && cl.addEventListener('click', () => { S.assistant = false; OD.render(); });
        const o = main.querySelector('#openAs');
        o && o.addEventListener('click', () => { S.assistant = true; OD.render(); });
        const t = main.querySelector('#asText');
        t && t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); OD.acts['as-send'](); } });
        if (c.shots.some((s) => s.st === 'gen' || s.st === 'queue')) run();
      },
    };
  };

  /* ---------- 画布交互 ---------- */
  OD.acts['sel-shot'] = (el) => { cv().sel = Number(el.dataset.n); S.ui.boards.demo.gsel = null; OD.refresh(); };
  OD.acts['q-pause'] = () => { const c = cv(); c.paused = !c.paused; say('bot', c.paused ? T('已暂停后续排队。正在生成的那一镜会继续完成——已经提交的任务不会被取消。', 'Queue paused. The shot already generating will finish; submitted jobs are not cancelled.') : T('继续排队生成。', 'Queue resumed.')); OD.refresh(); };
  OD.acts.regen = (el) => {
    const n = Number(el.dataset.n); const s = cv().shots[n - 1];
    if (s.st === 'gen' || s.st === 'queue') return OD.toast(L('这一镜已经在队列里', 'This shot is already queued'));
    if (s.st === 'wait') return OD.toast(L('先在右侧决定镜头 4 的参考图', 'Decide shot 4’s reference on the right first'));
    s.st = 'queue'; s.pct = 0;
    say('cmd', `opendirector video create --node shot-0${n} --model ${cv().comp.model.video} --as-candidate`);
    logEv(T('你', 'You'), T(`重新生成镜头 ${n}`, `Regenerated shot ${n}`));
    OD.toast(L(`镜头 ${n} 已加入队列；结果会作为候选，不替换当前版本`, `Shot ${n} queued; the result becomes a candidate`));
    OD.refresh(); run();
    return null;
  };
  OD.acts.reshoot = (el) => { cv().comp.mode = 'inpaint'; OD.refresh(); OD.toast(L(`镜头 ${el.dataset.n}：在下方提示词里描述要重拍的时间段`, `Shot ${el.dataset.n}: describe the range to reshoot below`)); };
  OD.acts.versions = (el) => {
    const n = Number(el.dataset.n); const s = cv().shots[n - 1];
    OD.pop(el, `<div class="pop-sec">${L(`镜头 ${n} · 版本`, `Shot ${n} · versions`)}</div>${Array.from({ length: s.vers }, (_, k) => s.vers - k).map((v) => `<div class="pop-item ${s.adopted === v ? 'cur' : ''}"><span class="pi-thumb" style="width:72px;height:40px"><span style="position:absolute;inset:0;${hue(v)}">${scene(n - 1, { caption: false })}</span></span><div style="flex:1"><b>v${v}</b> ${s.adopted === v ? `<span class="badge ok">${L('采用中', 'In use')}</span>` : ''}<div class="dim">${v === 1 && n === 2 ? L('偏暖 · 未采用', 'Too warm · not used') : `seed ${1200 + v * 17} · FastH3 Omni`}</div></div>${s.adopted === v ? '' : `<button class="btn sm" data-act="adopt" data-n="${n}" data-v="${v}">${L('采用', 'Adopt')}</button>`}</div>`).join('')}
      <div class="pop-foot"><span class="dim">${L('采用会同步到时间线；未采用的版本和它的参数都保留，可以随时切回', 'Adopting syncs the timeline; other versions and their settings stay')}</span></div>`, { w: 330, below: true });
  };
  OD.acts.adopt = (el) => {
    const n = Number(el.dataset.n); const v = Number(el.dataset.v); const s = cv().shots[n - 1];
    s.adopted = v; s.st = 'done';
    logEv(T('你', 'You'), T(`采用镜头 ${n} 的 v${v}`, `Adopted shot ${n} v${v}`));
    OD.closePop(true); OD.refresh();
    OD.toast(L(`已采用 v${v}，时间线里的镜头 ${n} 已同步`, `Adopted v${v}; timeline shot ${n} updated`));
  };
  OD.acts['keep-cur'] = (el) => { const s = cv().shots[Number(el.dataset.n) - 1]; s.st = 'done'; OD.refresh(); OD.toast(L('保留当前版本，新结果留在版本列表里', 'Kept the current version; the new one stays in the list')); };
  OD.acts['vo-play'] = () => { cv().playing = !cv().playing; OD.refresh(); };

  const resolveGate = (v) => {
    const c = cv(); c.gate = v; c.shots[3].st = 'queue';
    say('user', v === 'frame' ? T('用镜头 3 最后一帧', 'Use shot 3 last frame') : T('用我上传的「太空.jpg」', 'Use my space.jpg'));
    say('cmd', `opendirector reference add --target shot-04 --source ${v === 'frame' ? 'shot-03:last-frame' : 'asset:space.jpg'} --pin-version`);
    say('bot', T('好，镜头 4 已加入队列，参考图固定为这一版（之后镜头 3 再改也不会悄悄改变镜头 4 的输入）。', 'Shot 4 is queued with that reference pinned, so later changes to shot 3 will not silently change it.'));
    logEv(T('你', 'You'), T('决定镜头 4 的参考图', 'Chose shot 4 reference'));
    OD.closeModal(); OD.refresh(); run();
  };
  OD.acts.gate4 = (el) => resolveGate(el.dataset.v);
  OD.acts['gate4-upload'] = () => OD.modal(L('选择参考图', 'Choose a reference image'), `<div class="dim" style="margin-bottom:10px">${L('本地文件夹 · ~/Pictures/space（模拟系统文件选择器）', 'Local folder · ~/Pictures/space (simulated picker)')}</div><div class="grid g3">${[[L('太空.jpg', 'space.jpg'), 3], [L('地球边缘.jpg', 'earth-limb.jpg'), 2], [L('星空.png', 'stars.png'), 3]].map(([n, sc], i) => `<div class="card hover" style="padding:8px" data-act="gate4" data-v="upload"><div class="thumb" style="${i === 1 ? 'filter:hue-rotate(40deg)' : ''}">${scene(sc, { caption: false })}</div><div style="margin-top:6px;font-size:12px">${n}</div></div>`).join('')}</div><div class="callout" style="margin-top:12px">${I.info}<div>${L('选中的文件会先登记为本工程的素材（带指纹），再作为参考，不依赖原路径。', 'The file is registered as a project asset (with fingerprint) before use.')}</div></div>`);

  OD.acts['music-go'] = () => {
    const c = cv(); c.music = 'gen';
    say('user', T('加载音乐模型并生成', 'Load music & generate'));
    say('cmd', 'opendirector music create --model minimax-music3 --duration 39 --prompt "light marimba, curious"');
    S.ui.svc.video = 'idle'; S.ui.svc.music = 'starting';
    OD.refresh();
    setTimeout(() => { S.ui.svc.music = 'run'; c.music = 'done'; say('tool', T('配乐已生成 · 00:39 · 已对齐旁白节奏', 'Music ready · 00:39 · matched to narration')); say('bot', T('配乐放好了。最后一步是三轨交付：去时间线确认字幕和导出设置。', 'Music is in. Last step: check subtitles and export on the timeline.'), { link: ['#/timeline', T('打开时间线', 'Open timeline')] }); logEv(T('助手', 'Assistant'), T('生成配乐', 'Generated music')); if (OD.route() === 'canvas') OD.refresh(true); }, 3200);
  };
  OD.acts['music-skip'] = () => { const c = cv(); c.music = 'skip'; say('user', T('先不配乐', 'Skip music')); say('bot', T('好的，跳过配乐。可以直接去时间线导出。', 'Skipped. You can export from the timeline.'), { link: ['#/timeline', T('打开时间线', 'Open timeline')] }); OD.refresh(); };

  OD.acts.craft = (el) => {
    const k = el.dataset.k; const [ic, a, opts, fw] = CRAFT()[k];
    OD.pop(el, `<div class="pop-sec">${a}</div><div class="craft-grid">${opts.map((o, i) => `<button class="${cv().craft[k] === i ? 'on' : ''}" data-act="craft-set" data-k="${k}" data-v="${i}"><span class="cg-pic" style="${k === 'color' ? `background:${['linear-gradient(135deg,#8fd3ff,#2d6fc4)', 'linear-gradient(135deg,#ffe29a,#e9a23b)', 'linear-gradient(135deg,#8a8f99,#3e4450)'][i]}` : ''}">${k === 'color' ? '' : I[ic]}</span>${o}</button>`).join('')}<button class="${cv().craft[k] < 0 ? 'on' : ''}" data-act="craft-set" data-k="${k}" data-v="-1"><span class="cg-pic">${I.x}</span>${L('不使用', 'Off')}</button></div>
      <div class="pop-foot"><a data-act="go" data-href="#/prompts">${I.book}${fw}</a><span class="dim">${L('验证于 FastH3 Omni', 'Verified on FastH3 Omni')}</span></div>`, { w: 320 });
  };
  OD.acts['craft-set'] = (el) => { cv().craft[el.dataset.k] = Number(el.dataset.v); OD.closePop(true); OD.refresh(); };
  OD.acts['c-model'] = (el) => OD.modelMenu(el, 'comp', 'video');
  OD.acts['c-mode'] = (el) => OD.modeMenu(el, 'comp');
  OD.acts['c-ratio'] = (el) => OD.ratioMenu(el, 'comp');
  OD.acts['c-dur'] = (el) => OD.durMenu(el, 'comp');
  OD.acts['c-at'] = (el) => OD.atMenu(el, 'comp');
  OD.acts['as-at'] = (el) => OD.atMenu(el, 'comp');

  OD.acts['new-node'] = (el) => {
    const k = el.dataset.k;
    const opts = {
      board: [L('新建分镜表', 'New storyboard'), [['board-split', L('从剧本节点拆分', 'Split from the script node'), L('每句旁白一行，镜长按配音回写', 'One row per line, timed to VO')], ['board-blank', L('空白表格', 'Blank table'), L('手动填写', 'Fill by hand')], ['board-import', L('导入 CSV / Markdown 表格', 'Import CSV / Markdown'), L('列名自动对应', 'Columns mapped automatically')]]],
      char: [L('新建角色卡', 'New character card'), [['char-img', L('从已有图片', 'From existing images'), L('选 1–3 张作为多视角参考', 'Pick 1–3 views')], ['char-gen', L('生成定妆图', 'Generate a look'), 'MOSS-Image-SFT · ' + L('正 / 侧 / 背', 'front / side / back')], ['char-lib', L('从角色库引用', 'From the cast library'), L('小蓝、林教授…', 'Lan, Prof. Lin…')]]],
      style: [L('新建风格锁定', 'New style lock'), [['style-shot', L('从选中的镜头提取', 'Extract from selected shot'), L('色彩、光线、质感', 'Colour, light, texture')], ['style-lib', L('从风格库选择', 'From the style library'), L('6 个预设', '6 presets')]]],
    }[k];
    OD.pop(el, `<div class="pop-sec">${opts[0]}</div>${opts[1].map(([v, a, b]) => `<div class="pop-item" data-act="gnewk" data-v="${v}"><div style="flex:1"><b>${a}</b><div class="dim">${b}</div></div></div>`).join('')}<div class="pop-foot"><span class="dim">${L('助手也能用同样的操作创建它', 'The assistant can create it the same way')}</span></div>`, { w: 280 });
  };

  OD.acts['char-open'] = () => {
    const c = cv();
    OD.modal(`${L('角色卡 · 小蓝', 'Character · Lan')} <span class="lock">${I.lock}${L('已锁定', 'Locked')}</span>`, `<div class="grid" style="grid-template-columns:200px 1fr;gap:16px">
      <div><div class="thumb" style="aspect-ratio:3/4;${c.hoodie === 'yellow' ? 'filter:hue-rotate(190deg)' : ''}">${scene(5, { caption: false })}</div><div class="dim" style="font-size:11px;margin-top:6px">${L('正面 · 侧面 · 背面 3 张参考', 'Front · side · back references')}</div></div>
      <div id="charBody"><span class="label">${L('不可变特征', 'Fixed traits')}</span><input class="input" value="${c.hoodie === 'yellow' ? L('短发、圆脸、黄色卫衣、身高比例', 'Short hair, round face, yellow hoodie, proportions') : L('短发、圆脸、蓝色卫衣、身高比例', 'Short hair, round face, blue hoodie, proportions')}">
        <span class="label" style="margin-top:10px">${L('音色', 'Voice')}</span><input class="input" value="${L('清亮少年 · MOSS-TTS-Nano', 'Bright youth · MOSS-TTS-Nano')}">
        <div class="row" style="margin-top:14px"><button class="btn primary" data-act="char-change">${L(c.hoodie === 'yellow' ? '把卫衣改回蓝色' : '把卫衣改成黄色', c.hoodie === 'yellow' ? 'Change hoodie back to blue' : 'Change hoodie to yellow')}</button><button class="btn" data-act="close">${L('关闭', 'Close')}</button></div></div></div>`);
  };
  OD.acts['char-change'] = () => {
    const c = cv(); const done = c.shots.map((s, i) => [s, i + 1]).filter(([s]) => s.adopted);
    document.getElementById('charBody').innerHTML = `<div class="callout warn">${I.warn}<div>${L(`小蓝出现在 6 个镜头里。其中 ${done.length} 个已经生成（${done.map((d) => `镜头 ${d[1]}`).join('、')}），改动不会自动影响它们。`, `Lan appears in 6 shots. ${done.length} are already generated (${done.map((d) => `shot ${d[1]}`).join(', ')}) and will not change automatically.`)}</div></div>
      <div class="col" style="margin-top:12px">
        <div class="card hover" data-act="char-apply" data-v="future" style="padding:12px"><b>${L('只用于之后生成的镜头', 'Only for shots generated from now on')}</b><div class="dim" style="font-size:12px">${L('已生成的镜头保持不变，可能出现前后不一致', 'Existing shots stay; may look inconsistent')}</div></div>
        <div class="card hover" data-act="char-apply" data-v="redo" style="padding:12px"><b>${L(`重做已生成的 ${done.length} 个镜头`, `Redo the ${done.length} generated shots`)}</b><div class="dim" style="font-size:12px">${L(`加入本地队列，约 ${done.length * 40} 秒；新结果作为候选，由你逐个采用`, `Queued locally, ~${done.length * 40} s; results become candidates you adopt`)}</div></div>
        <button class="btn ghost" data-act="close">${L('取消，不改', 'Cancel')}</button></div>`;
  };
  OD.acts['char-apply'] = (el) => {
    const c = cv(); c.hoodie = c.hoodie === 'yellow' ? 'blue' : 'yellow';
    logEv(T('你', 'You'), T('修改角色卡「小蓝」', 'Edited character “Lan”'));
    if (el.dataset.v === 'redo') { c.shots.forEach((s) => { if (s.adopted && s.st !== 'gen') s.st = 'queue'; }); say('bot', T('角色卡已更新。我把已生成的镜头重新排进队列，新结果都会作为候选，旧版本继续用在时间线里直到你采用。', 'Card updated. Generated shots are re-queued; results come back as candidates and the timeline keeps the old ones until you adopt.')); run(); }
    OD.closeModal(); OD.refresh();
    OD.toast(el.dataset.v === 'redo' ? L('已加入队列', 'Queued') : L('只对之后的镜头生效', 'Applies to future shots only'));
  };

  const QR = {
    1: () => { const c = cv(); say('cmd', 'opendirector storyboard update --row 5 --camera "low angle, heroic"'); c.camOverride[5] = T('仰拍 · 更夸张', 'Low angle · heroic'); c.sel = 5; say('bot', T(`已把分镜表第 5 行的运镜改成「仰拍 · 更夸张」。${c.shots[4].adopted ? '镜头 5 已经生成过，要重新生成吗？' : '镜头 5 还没生成，会直接按新运镜生成。'}`, `Storyboard row 5 is now “low angle · heroic”. ${c.shots[4].adopted ? 'Shot 5 already exists; regenerate it?' : 'Shot 5 has not run yet, so it will use the new camera.'}`)); logEv(T('助手', 'Assistant'), T('修改分镜表第 5 行运镜', 'Edited storyboard row 5 camera')); },
    2: () => { const s = cv().shots[0]; if (s.st === 'done') { s.st = 'queue'; run(); } say('cmd', 'opendirector video create --node shot-01 --prompt "+ brighter key light" --as-candidate'); say('bot', T('已提交镜头 1 重新生成（主光提亮一档）。新结果会作为候选出现在节点上，不会自动替换现在的版本。', 'Shot 1 resubmitted with a brighter key light. The result shows up as a candidate; nothing is replaced automatically.')); },
    3: () => { cv().paused = true; say('bot', T('已暂停后续编排。正在生成的那一镜会继续完成（已提交的任务不取消）。你改完分镜表告诉我，我会先读最新的表再继续。', 'Orchestration paused. The shot already generating will finish (submitted jobs are not cancelled). Tell me when you are done; I will re-read the storyboard first.')); },
  };
  OD.acts.qr = (el) => {
    const QT = { 1: T('把镜头 5 改成仰拍，更有气势', 'Make shot 5 a low angle, more heroic'), 2: T('镜头 1 的光再亮一点', 'Brighten shot 1 a little'), 3: T('先暂停，我自己改改分镜', 'Pause, I will edit the storyboard') };
    say('user', QT[el.dataset.v]); OD.refresh();
    setTimeout(() => { QR[el.dataset.v](); if (OD.route() === 'canvas') OD.refresh(); }, 650);
  };
  OD.acts['as-send'] = () => {
    const ta = document.getElementById('asText'); const v = ta && ta.value.trim();
    if (!v) return;
    say('user', v.replace(/</g, '&lt;')); ta.value = ''; ta.blur(); OD.refresh();
    setTimeout(() => { say('bot', T('（静态原型：自由输入只做示意。）真实产品里，助手会先读画布的最新状态和你的改动，再决定下一步。', '(Static prototype: free text is illustrative.) In the product the assistant reads the latest canvas state first.')); if (OD.route() === 'canvas') OD.refresh(); }, 600);
  };
  OD.acts['stop-menu'] = (el) => OD.pop(el, `<div class="pop-sec">${L('要停什么？', 'Stop what?')}</div>
    ${[['reply', L('停止这条回复', 'Stop this reply'), L('只停文字输出；已开始的工具调用和生成照常完成', 'Stops text only; started tools and jobs finish')], ['orch', L('停止后续编排', 'Stop further orchestration'), L('不再提交新任务；已提交的生成继续，结果照常回到画布', 'No new jobs; submitted ones finish and land on the canvas')], ['cancel', L('取消已提交的生成任务…', 'Cancel submitted jobs…'), L('逐个确认；本地服务确认取消后才算取消', 'Confirm one by one; cancelled only once the service confirms')]].map(([k, a, b]) => `<div class="pop-item" data-act="stop-do" data-v="${k}"><div style="flex:1"><b>${a}</b><div class="dim">${b}</div></div></div>`).join('')}`, { w: 320, right: true });
  OD.acts['stop-do'] = (el) => {
    const k = el.dataset.v; const c = cv(); OD.closePop(true);
    if (k === 'reply') { OD.toast(L('已停止这条回复', 'Reply stopped')); return; }
    if (k === 'orch') { c.paused = true; say('bot', T('已停止后续编排：不会再提交新任务。镜头队列已暂停。', 'Orchestration stopped: no new jobs. The shot queue is paused.')); OD.refresh(); return; }
    const g = c.shots.findIndex((s) => s.st === 'gen');
    OD.modal(L('取消已提交的任务', 'Cancel submitted jobs'), g < 0 ? `<div class="empty-hint">${I.check}<div>${L('现在没有正在进行的生成任务。', 'No running jobs right now.')}</div></div>` : `<div class="row" style="padding:10px 0;border-bottom:1px solid var(--line)"><span class="dot run"></span><div style="flex:1"><b>${L(`镜头 ${g + 1}`, `Shot ${g + 1}`)}</b> · FastH3 Omni · ${c.shots[g].pct}%<div class="dim" style="font-size:12px">job vid_${(g + 7).toString(16)}3a</div></div><button class="btn sm" data-act="cancel-job" data-n="${g + 1}">${L('请求取消', 'Request cancel')}</button></div><div class="dim" style="font-size:12px;margin-top:10px">${L('取消请求发出后显示「取消中」，本地服务确认后才标记为已取消；已用掉的时间不会退回，也不会影响其他镜头。', 'Shows “cancelling” until the service confirms; it does not affect other shots.')}</div>`);
  };
  OD.acts['cancel-job'] = (el) => {
    el.outerHTML = `<span class="badge warn">${L('取消中…', 'Cancelling…')}</span>`;
    setTimeout(() => { const c = cv(); const s = c.shots[Number(el.dataset.n) - 1]; s.st = s.adopted ? 'done' : 'queue'; c.paused = true; s.pct = 0; say('tool', T(`镜头 ${el.dataset.n} 的任务已由本地服务确认取消；队列已暂停`, `Shot ${el.dataset.n} job cancelled by the service; queue paused`)); OD.closeModal(); OD.refresh(); }, 1200);
  };
  OD.acts.trace = (el) => OD.pop(el, `<div class="pop-sec">${L('本轮运行记录（Trace）', 'This run (Trace)')}</div>${[['skill.load science-explainer', '0.2s'], ['project.read canvas', '0.4s'], ['storyboard.update ×6', '1.1s'], ['video.create shot-01', '41s'], ['video.create shot-02 ×2', '86s'], ['video.create shot-03', L('进行中', 'running')]].map(([a, b]) => `<div class="row" style="padding:5px 4px;font-size:12px"><code>${a}</code><span class="dim" style="margin-left:auto">${b}</span></div>`).join('')}<div class="pop-foot"><span class="dim">${L('沿用现有 Trace，按轮次显示耗时', 'Existing Trace with per-turn timing')}</span></div>`, { w: 320, below: true, right: true });
  OD.acts.history = (el) => OD.pop(el, `<div class="pop-sec">${L('工程改动记录 · 你和助手', 'Project changes · you and the assistant')}</div>${cv().log.slice(0, 8).map(([w0, a0, t]) => { const w = tx(w0); const a = tx(a0); return `<div class="row" style="padding:6px 4px;font-size:12px;align-items:flex-start"><span class="badge ${w === L('你', 'You') ? 'info' : 'accent'}">${w}</span><span style="flex:1">${a}</span><span class="dim">${t}</span></div>`; }).join('')}<div class="pop-foot"><span class="dim">${L('同一条记录流；助手继续前会先读这里的新改动', 'One stream; the assistant reads new changes before continuing')}</span></div>`, { w: 340, below: true, right: true });
  OD.acts.skills = (el) => OD.pop(el, `<div class="pop-sec">${L('技能', 'Skills')}</div>${['science-explainer', 'motion-director', 'character-replacement', 'h3-prompt-optimization', 'video-link-import'].map((k) => `<div class="pop-item" data-act="ins" data-v="/${k}"><span class="skill-chip">/${k}</span></div>`).join('')}`, { w: 260 });
  OD.acts.fws = (el) => OD.pop(el, `<div class="pop-sec">${L('提示词框架', 'Frameworks')}</div>${[L('运镜词典', 'Camera moves'), L('人物一致性卡', 'Character card'), L('音色选择与断句', 'Voice & phrasing'), L('坐标级分镜表', 'Coordinate storyboard')].map((k) => `<div class="pop-item" data-act="ins" data-v="#${k}"><span class="badge accent">#${k}</span></div>`).join('')}`, { w: 240 });
  OD.acts.ins = (el) => { const ta = document.getElementById('asText'); OD.closePop(true); if (ta) { ta.value = `${ta.value}${ta.value ? ' ' : ''}${el.dataset.v} `; ta.focus(); } };

  /* ---------------- 全屏时间线 ---------------- */
  const LENS = [6.2, 7.1, 8.4, 6.0, 5.6, 5.2];
  const TOTAL = LENS.reduce((a, b) => a + b, 0);
  function initTl() { return { playing: false, t: 15.2, subs: {}, preset: 'h', exportV: 3, files: 4 }; }
  S.ui.tl = initTl();
  const shotAt = (t) => { let acc = 0; for (let i = 0; i < LENS.length; i += 1) { acc += LENS[i]; if (t < acc) return i; } return LENS.length - 1; };
  const fmtT = (t) => `00:${t.toFixed(1).padStart(4, '0')}`;

  P.timeline = function () {
    const shots = SHOTS();
    const tl = S.ui.tl; const c = cv();
    let acc = 0;
    const vClips = LENS.map((d, i) => { const l = (acc / TOTAL) * 100; acc += d; const s = c.shots[i]; return `<div class="clip v" data-act="tl-clip" data-i="${i}" id="vclip${i}" style="left:${l}%;width:calc(${(d / TOTAL) * 100}% - 3px);${s.adopted ? '' : 'opacity:.35;border-style:dashed'}">${s.adopted && i < 3 ? `<span style="position:absolute;inset:0;opacity:.45;${hue(s.adopted)}">${scene(i, { caption: false })}</span>` : ''}<span>${i + 1} · ${d}s${s.vers > 1 ? ` · v${s.adopted}` : ''}${s.adopted ? '' : ` · ${L('未生成', 'pending')}`}</span></div>`; }).join('');
    acc = 0;
    const subs = shots.map((s, i) => { const l = (acc / TOTAL) * 100; acc += LENS[i]; return `<div class="clip s ${tl.subs[i] ? 'edited' : ''}" data-act="tl-sub" data-i="${i}" id="sclip${i}" style="left:${l}%;width:calc(${(LENS[i] / TOTAL) * 100}% - 3px)"><span>${tl.subs[i] || s.t}</span></div>`; }).join('');
    const si = shotAt(tl.t);
    const presets = [['h', L('横屏 16:9 · 1080p', 'Landscape 16:9 · 1080p'), L('当前画幅', 'Current'), true], ['v', L('竖屏 9:16 · 短视频平台', 'Vertical 9:16'), L('规划中：需要重新取景', 'Planned: needs reframing'), false], ['s', L('方形 1:1', 'Square 1:1'), L('规划中', 'Planned'), false]];
    const html = `<div style="display:grid;grid-template-columns:1fr 320px;height:100%">
      <div style="display:grid;grid-template-rows:auto 1fr auto;min-height:0;padding:16px 20px;gap:14px">
        <div class="row"><a class="btn sm ghost" href="#/canvas">${I.chev.replace('<svg', '<svg style="transform:rotate(180deg)"')}${L('返回画布', 'Back to canvas')}</a><b>${L('时间线 · 为什么天空是蓝的', 'Timeline · Why is the sky blue')}</b><span class="dim">16:9 · 1920×1080 · 24 fps · 00:38.5</span></div>
        <div style="display:grid;place-items:center;min-height:0;position:relative">
          <div class="thumb" id="pv" style="width:min(100%, 760px)">${scene(si, { caption: false })}<div class="pv-sub" id="pvSub">${tl.subs[si] || shots[si].t}</div></div>
          ${pin('keep', L('预览播放器', 'Preview player'), L('沿用现有时间线编辑器的预览与剪辑交互。点播放看字幕随镜头切换；点轨道空白处可以跳转。', 'Existing editor. Press play to see subtitles follow shots; click a lane to seek.'), 'left:12%;top:4%')}
        </div>
        <div class="tl" style="position:relative">
          <div class="tl-head"><button class="icon-btn" data-act="tl-play" id="tlPlay">${tl.playing ? I.pause : I.play}</button><span class="dim" id="tlTime">${fmtT(tl.t)} / 00:38.5</span><span style="flex:1"></span><button class="btn sm ghost" data-act="toast" data-msg="${L('在播放头处分割（沿用现有）', 'Split at playhead (existing)')}">${I.split}${L('分割', 'Split')}</button><button class="btn sm ghost" id="subStyle" data-act="sub-style">${I.sub}${L('字幕样式', 'Subtitle style')}</button></div>
          <div class="tl-ruler"><span></span><div class="ticks">${['00:00', '00:05', '00:10', '00:15', '00:20', '00:25', '00:30', '00:35'].map((t) => `<span>${t}</span>`).join('')}</div></div>
          ${[['video', L('视频', 'Video'), vClips], ['mic', L('旁白', 'Narration'), `<div class="clip a" style="left:0;width:99%"><span>MOSS-TTS-Nano · ${L('清亮少年', 'Bright youth')}</span></div>`], ['music', L('配乐', 'Music'), c.music === 'done' ? `<div class="clip m" style="left:0;width:99%"><span>MiniMax-Music3 · ${L('轻快木琴 · -18 dB', 'Light marimba · -18 dB')}</span></div>` : `<div class="clip m" style="left:0;width:99%;opacity:.35;border-style:dashed"><span>${L('配乐还没生成（画布里由助手提示）', 'Music not generated yet')}</span></div>`], ['sub', L('字幕', 'Subtitles'), subs]].map(([ic, n, cc]) => `<div class="tl-track"><div class="th">${I[ic]}${n}</div><div class="lane" data-lane="1">${cc}<div class="playhead" style="left:${(tl.t / TOTAL) * 100}%"></div></div></div>`).join('')}
          ${pin('new', L('字幕轨取自剧本', 'Subtitles from the script'), L('字幕按分镜表的旁白文本和实测配音时长自动对齐，不依赖 ASR。点任意一条字幕可以直接改，并选择是否同步回剧本。', 'Aligned from the storyboard and measured VO. Click a subtitle to edit it and optionally sync back to the script.'), 'right:10px;bottom:10px')}
        </div>
      </div>
      <aside style="border-left:1px solid #1f1f22;background:#111113;padding:16px;overflow:auto;position:relative">
        ${pin('new', L('导出预设', 'Export presets'), L('导出沿用现有的浏览器合成流程（需要保持页面打开）。点「导出」看完整过程和交付文件。竖屏重构需要重新取景，标为规划中。', 'Existing in-browser export. Click Export to see progress and deliverables.'), 'right:10px;top:10px')}
        <h3>${L('导出', 'Export')}</h3>
        <div class="col" style="margin:10px 0 14px">
          ${presets.map(([k, a, b, ok]) => `<label class="card ${tl.preset === k ? 'sel' : ''} ${ok ? '' : 'dimmed'}" data-act="${ok ? 'tl-preset' : 'toast'}" data-v="${k}" data-msg="${L('规划中：竖屏和方形需要重新取景，不能直接裁切', 'Planned: vertical and square need reframing, not cropping')}" style="padding:10px 12px;cursor:pointer"><div class="row between"><b style="font-weight:500">${a}</b>${tl.preset === k ? I.check : ''}</div><div class="dim" style="font-size:11.5px">${b}</div></label>`).join('')}
        </div>
        <h3>${L('交付内容', 'Deliverables')}</h3>
        ${[[L('成片 MP4（含声音）', 'Final MP4 with sound'), true], [L('无声成片 MP4', 'Silent MP4'), true], [L('人声 / 音效 / 背景音乐 分轨 MP3', 'VO / SFX / music stems'), true], [L('SRT 字幕', 'SRT subtitles'), true], [L('可编辑工程包', 'Editable project package'), false]].map(([a, on]) => `<label class="row" style="padding:5px 0"><input type="checkbox" ${on ? 'checked' : ''}>${a}</label>`).join('')}
        <div class="sep"></div>
        ${c.shots.some((s) => !s.adopted) ? `<div class="callout warn">${I.warn}<div>${L(`还有 ${c.shots.filter((s) => !s.adopted).length} 个镜头没有采用的版本，导出时会留黑并在文件名里标出。`, `${c.shots.filter((s) => !s.adopted).length} shots have no adopted version; they export as black and are flagged.`)}</div></div>` : `<div class="callout">${I.info}<div>${L('导出在当前窗口合成，期间请保持页面打开；可以取消。成片会作为新版本保存到本机。', 'Rendered in this window; keep it open. Saved locally as a new version.')}</div></div>`}
        <button class="btn primary" style="width:100%;justify-content:center;margin-top:12px" data-act="tl-export">${I.export}${L('导出', 'Export')}</button>
        <div class="card" style="margin-top:12px;padding:12px"><div class="row between"><span>${L('上次导出', 'Last export')}</span><span class="badge ok">${L('完成', 'Done')}</span></div><div class="dim" style="font-size:11.5px;margin-top:4px">v${tl.exportV} · 00:38.5 · 1920×1080 · ${tl.files} ${L('个文件', 'files')}</div></div>
      </aside></div>`;
    return {
      html, wide: true, noSide: true, title: L('时间线', 'Timeline'),
      after(main) {
        main.querySelectorAll('[data-lane]').forEach((ln) => ln.addEventListener('click', (e) => {
          if (e.target.closest('[data-act]')) return;
          const r = ln.getBoundingClientRect(); tl.t = Math.max(0, Math.min(TOTAL - 0.1, ((e.clientX - r.left) / r.width) * TOTAL)); paint(main, true);
        }));
      },
    };
  };
  let lastShot = -1;
  function paint(main, force) {
    const tl = S.ui.tl; const shots = SHOTS();
    main.querySelectorAll('.playhead').forEach((p) => { p.style.left = `${(tl.t / TOTAL) * 100}%`; });
    const tt = main.querySelector('#tlTime'); if (tt) tt.textContent = `${fmtT(tl.t)} / 00:38.5`;
    const si = shotAt(tl.t);
    if (si !== lastShot || force) {
      lastShot = si;
      const pv = main.querySelector('#pv'); if (pv) pv.innerHTML = `${scene(si, { caption: false })}<div class="pv-sub">${tl.subs[si] || shots[si].t}</div>`;
      main.querySelectorAll('.clip.v, .clip.s').forEach((n) => n.classList.toggle('cur', n.id === `vclip${si}` || n.id === `sclip${si}`));
    }
  }
  OD.acts['tl-play'] = () => {
    const tl = S.ui.tl; tl.playing = !tl.playing;
    const btn = document.getElementById('tlPlay'); if (btn) btn.innerHTML = tl.playing ? I.pause : I.play;
    if (!tl.playing) { OD.stopLoop('tl'); return; }
    if (tl.t >= TOTAL - 0.2) tl.t = 0;
    OD.loop('tl', 100, () => {
      if (OD.route() !== 'timeline') { tl.playing = false; return false; }
      tl.t += 0.25;
      if (tl.t >= TOTAL) { tl.t = TOTAL - 0.05; tl.playing = false; const b = document.getElementById('tlPlay'); if (b) b.innerHTML = I.play; paint(document.getElementById('main')); return false; }
      paint(document.getElementById('main'));
      return true;
    });
  };
  OD.acts['tl-sub'] = (el) => {
    const i = Number(el.dataset.i); const tl = S.ui.tl;
    OD.pop(el, `<div class="pop-sec">${L(`字幕 ${i + 1} · ${LENS[i]} 秒`, `Subtitle ${i + 1} · ${LENS[i]} s`)}</div><textarea class="textarea" id="subEdit" style="min-height:60px">${tl.subs[i] || SHOTS()[i].t}</textarea>
      <label class="row dim" style="font-size:12px;margin:8px 0"><input type="checkbox" id="subSync" checked>${L('同步改回剧本和分镜表', 'Also update script & storyboard')}</label>
      <div class="row"><button class="btn sm primary" data-act="sub-save" data-i="${i}">${L('保存', 'Save')}</button><button class="btn sm ghost" data-act="close">${L('取消', 'Cancel')}</button><span class="dim" style="margin-left:auto;font-size:11px">${L('每行不超过 18 字', '≤ 18 chars per line')}</span></div>`, { w: 300 });
  };
  OD.acts['sub-save'] = (el) => {
    const v = document.getElementById('subEdit').value.trim(); const sync = document.getElementById('subSync').checked;
    S.ui.tl.subs[Number(el.dataset.i)] = v.replace(/</g, '&lt;');
    OD.closePop(true); OD.refresh();
    OD.toast(sync ? L('字幕已改，剧本和分镜表同步更新', 'Subtitle saved; script and storyboard updated') : L('只改了字幕', 'Subtitle only'));
  };
  OD.acts['tl-clip'] = (el) => {
    const i = Number(el.dataset.i); const s = cv().shots[i];
    OD.pop(el, `<div class="pop-sec">${L(`镜头 ${i + 1}`, `Shot ${i + 1}`)} · ${LENS[i]}s</div>${s.adopted ? `<div class="kv" style="padding:0 4px"><dt>${L('使用版本', 'Version')}</dt><dd>v${s.adopted} / ${s.vers}</dd><dt>${L('来源', 'Source')}</dt><dd>${L('画布节点', 'Canvas node')} shot-0${i + 1}</dd><dt>${L('模型', 'Model')}</dt><dd>FastH3 Omni · seed ${1200 + s.adopted * 17}</dd></div>` : `<div class="dim" style="padding:4px">${L('这一镜还没有采用的版本。', 'No adopted version yet.')}</div>`}
      <div class="pop-foot"><a data-act="go" data-href="#/canvas">${I.canvas}${L('在画布中打开', 'Open on canvas')}</a>${s.vers > 1 ? `<span class="dim">${L('换版本请在节点上操作', 'Switch versions on the node')}</span>` : ''}</div>`, { w: 280 });
  };
  OD.acts['sub-style'] = (el) => OD.pop(el, `<div class="pop-sec">${L('字幕样式', 'Subtitle style')}</div><div class="craft-grid">${[L('白字黑边', 'White, outline'), L('半透明底', 'Translucent box'), L('大字居中', 'Large centre')].map((s, i) => `<button class="${i === 1 ? 'on' : ''}" data-act="toast" data-msg="${L('已应用到全部字幕', 'Applied to all subtitles')}"><span class="cg-pic">Aa</span>${s}</button>`).join('')}</div>`, { w: 300 });
  OD.acts['tl-preset'] = (el) => { S.ui.tl.preset = el.dataset.v; OD.refresh(); };
  OD.acts['tl-export'] = () => {
    const tl = S.ui.tl;
    const steps = [L('合成画面 · 924 帧', 'Compose frames · 924'), L('混音：旁白 + 配乐', 'Mix: narration + music'), L('写入 SRT 字幕', 'Write SRT subtitles'), L('导出三轨分离 MP3', 'Export three stems'), L('保存为新版本', 'Save as a new version')];
    const m = OD.modal(L('正在导出', 'Exporting'), `<div class="callout warn" style="margin-bottom:12px">${I.info}<div>${L('导出在当前窗口合成，请保持页面打开。', 'Rendering in this window; keep it open.')}</div></div><div class="col" id="exSteps" style="gap:8px">${steps.map((s) => `<div class="row"><span class="dot"></span><span style="flex:1">${s}</span><span class="dim" style="font-size:11px"></span></div>`).join('')}</div><div class="progress" style="margin-top:12px"><i id="exBar" style="width:0%;transition:width .3s"></i></div><div class="row" style="margin-top:12px"><button class="btn ghost" data-act="close">${L('取消导出', 'Cancel export')}</button></div>`);
    let p = 0;
    const t = setInterval(() => {
      if (!m.isConnected) { clearInterval(t); OD.toast(L('已取消导出，没有生成文件', 'Export cancelled; no files written')); return; }
      p += 4; m.querySelector('#exBar').style.width = `${p}%`;
      const rows = m.querySelectorAll('#exSteps .row'); const k = Math.min(rows.length - 1, Math.floor(p / 20));
      rows.forEach((r, i) => { r.querySelector('.dot').className = `dot ${i < k || p >= 100 ? 'ok' : i === k ? 'run' : ''}`; if (i === 0 && i === k) r.lastElementChild.textContent = `${Math.round(p * 46)}/924`; });
      if (p < 100) return;
      clearInterval(t);
      tl.exportV += 1; tl.files = 6;
      m.querySelector('.mb').innerHTML = `<div class="callout ok">${I.check}<div>${L(`导出完成 · v${tl.exportV} · 用时 1 分 12 秒`, `Export done · v${tl.exportV} · 1 min 12 s`)}</div></div>
        <table class="tbl" style="margin-top:12px">${[['why-sky-blue_v' + tl.exportV + '.mp4', '48.2 MB'], ['why-sky-blue_v' + tl.exportV + '_silent.mp4', '46.9 MB'], ['vo.mp3', '0.9 MB'], ['sfx.mp3', '0.4 MB'], ['music.mp3', '0.9 MB'], ['subtitles.srt', '1 KB']].map(([a, b]) => `<tr><td><code>${a}</code></td><td class="dim">${b}</td></tr>`).join('')}</table>
        <div class="dim" style="font-size:12px;margin-top:8px">${L('三条音轨都从 0 秒开始、与成片等长，方便在其他软件里重新混音。', 'All stems start at 0 s and match the film length for remixing elsewhere.')}</div>
        <div class="row" style="margin-top:12px"><button class="btn primary" data-act="toast" data-msg="${L('已在访达中显示（模拟）', 'Revealed in Finder (simulated)')}">${I.folder}${L('在访达中显示', 'Show in Finder')}</button><button class="btn" data-act="close">${L('完成', 'Done')}</button></div>`;
      if (OD.route() === 'timeline') OD.refresh(true);
    }, 120);
  };
})();
