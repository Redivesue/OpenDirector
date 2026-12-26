/* 交互层：弹出菜单、动作分发、模拟计时器、共用选择器。纯前端，不连后端。 */
(function () {
  const S = ODState;

  /* 交互状态：只在当前标签页内存里，刷新页面即复位（「重置演示」也会复位） */
  const fresh = () => ({
    part: 'ref2va', cn: false,
    svc: { video: 'run', image: 'run', tts: 'run', music: 'idle' },
    home: { kind: 'video', model: { video: 'fasth3', image: 'moss-image', voice: 'moss-tts', music: 'music3' }, mode: 'ref', ratio: '16:9', res: '768P', dur: 5, recipe: 'auto', voice: 0, refs: [], tab: 'projects', text: '', musicLen: 60, imgN: 4, vocal: 'inst' },
    setup: { wsl: 'need', bundle: 'rec', dl: { video: 62, music: 0 }, dlPaused: false, dlLog: [], probe: 0, failSim: false, failFixed: false, gen: 'idle', genPct: 0 },
    remote: 'form',
  });
  S.ui = fresh();
  OD.resetDemo = () => {
    Object.keys(OD.timers).forEach(OD.stopLoop);
    S.ui = fresh();
    OD.pageReset.forEach((f) => f());
    OD.toast(L('演示状态已重置', 'Demo state reset'));
    OD.render();
  };
  OD.pageReset = [];

  /* ---------- 弹出菜单 ---------- */
  let pop = null; let popAnchor = null;
  OD.pop = function (anchor, html, opts = {}) {
    if (popAnchor === anchor) { OD.closePop(); return null; }
    OD.closePop(true);
    const el = document.createElement('div');
    el.className = `pop ${opts.cls || ''}`;
    if (opts.w) el.style.width = `${opts.w}px`;
    el.innerHTML = html;
    document.body.appendChild(el);
    const r = anchor.getBoundingClientRect();
    const pw = el.offsetWidth; const ph = el.offsetHeight;
    const left = Math.min(Math.max(8, opts.right ? r.right - pw : r.left), innerWidth - pw - 8);
    let top = opts.below || r.top - ph - 8 < 44 ? r.bottom + (opts.gap || 6) : r.top - ph - 6;
    if (top + ph > innerHeight - 8) top = Math.max(44, innerHeight - ph - 8);
    el.style.left = `${left}px`; el.style.top = `${top}px`;
    pop = el; popAnchor = anchor; anchor.classList.add('open');
    if (opts.onOpen) opts.onOpen(el);
    return el;
  };
  OD.closePop = function (silent) {
    if (!pop) return;
    pop.remove(); if (popAnchor) popAnchor.classList.remove('open');
    pop = null; popAnchor = null;
    if (!silent && dirty) setTimeout(() => OD.refresh(), 0);
  };
  OD.popOpen = () => !!pop;
  document.addEventListener('mousedown', (e) => { if (pop && !pop.contains(e.target) && !(popAnchor && popAnchor.contains(e.target))) OD.closePop(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') OD.closePop(); });

  /* ---------- 动作分发：元素上写 data-act，处理函数注册在 OD.acts ---------- */
  OD.acts = {};
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const fn = OD.acts[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    e.stopPropagation();
    fn(el, e);
  });
  OD.acts.go = (el) => { OD.closePop(true); OD.closeModal(); location.hash = el.dataset.href; };
  OD.acts.toast = (el) => { OD.closePop(true); OD.toast(el.dataset.msg); };
  OD.acts.close = () => { OD.closePop(); OD.closeModal(); };
  OD.acts.reset = () => OD.resetDemo();

  /* ---------- 局部刷新：保留滚动位置；有弹层或正在输入时推迟 ---------- */
  let dirty = false;
  OD.refresh = function (soft) {
    const active = document.activeElement;
    const typing = active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && active.type === 'text'));
    if (soft && (pop || typing || document.querySelector('#layer .modal'))) { dirty = true; return; }
    dirty = false;
    const main = document.getElementById('main');
    const st = main.scrollTop;
    const ab = document.querySelector('.as-body');
    const abTop = ab ? ab.scrollTop : 0;
    const abBottom = ab ? ab.scrollHeight - ab.clientHeight - ab.scrollTop < 30 : false;
    /* 助手输入框里没发的字、光标和焦点都要留住 */
    const t0 = document.getElementById('asText'); const kept = t0 && { v: t0.value, a: t0.selectionStart, b: t0.selectionEnd, f: active === t0 };
    OD.render(true);
    const t1 = kept && document.getElementById('asText'); if (t1 && kept.v) { t1.value = kept.v; if (kept.f) { t1.focus({ preventScroll: true }); t1.setSelectionRange(kept.a, kept.b); } }
    main.scrollTop = st;
    const nb = document.querySelector('.as-body');
    if (nb) nb.scrollTop = abBottom || OD._scrollChat ? nb.scrollHeight : abTop;
    OD._scrollChat = false;
  };
  document.addEventListener('focusout', () => { if (dirty) setTimeout(() => { if (!document.activeElement || !/TEXTAREA|INPUT/.test(document.activeElement.tagName)) OD.refresh(true); }, 150); });
  OD.onModalClose = () => { if (dirty) setTimeout(() => OD.refresh(true), 0); };

  /* ---------- 模拟计时器 ---------- */
  OD.timers = {};
  OD.loop = function (key, ms, fn) {
    if (OD.timers[key]) return;
    OD.timers[key] = setInterval(() => { if (fn() === false) OD.stopLoop(key); }, ms);
  };
  OD.stopLoop = (key) => { clearInterval(OD.timers[key]); delete OD.timers[key]; };
  OD.route = () => location.hash.replace(/^#\/?/, '').split('/')[0] || 'home';

  /* ---------- 共用：模型、模式、规格、时长、配方、引用、音色 ---------- */
  const tick = `<span class="pk">${I.check}</span>`;
  OD.ctx = (c) => (c === 'comp' ? S.ui.cv.comp : S.ui.home);

  OD.MODELS = () => {
    const sv = S.ui.svc; const remote = S.hw === 'mac-low';
    const st = (k) => (remote && k !== 'tts' ? 'remote' : sv[k]);
    return {
      video: [
        { id: 'fasth3', name: 'FastH3 Omni', sub: L('8 步 · 多素材参考 · 含同期声', '8 steps · multi-reference · synced sound'), st: st('video') },
        { id: 'h3', name: 'MiniMax-H3', sub: L('原版 · 首帧 / 接续 / 局部重绘', 'Original · first frame / continue / inpaint'), st: 'none' },
        { id: 'fasth3dual', name: `FastH3 ${L('首尾帧', 'first/last')}`, sub: `fasth3_dual · 20 ${L('步', 'steps')}`, st: 'none' },
      ],
      image: [
        { id: 'moss-image', name: 'MOSS-Image-SFT', sub: L('定妆图、分镜图', 'Character looks & boards'), st: st('image') },
        { id: 'img-alt', name: L('其他 vLLM-Omni 图片模型', 'Another vLLM-Omni image model'), sub: L('在模型中心添加', 'Add in Local models'), st: 'none' },
      ],
      voice: [{ id: 'moss-tts', name: 'MOSS-TTS-Nano', sub: L('12 个已注册音色 · 需参考录音', '12 registered voices · reference audio'), st: st('tts') }],
      music: [
        { id: 'music3', name: 'MiniMax-Music3', sub: L('8–360 秒 · 按需加载', '8–360 s · loads on demand'), st: st('music') },
        { id: 'yue', name: 'YuE2-3B', sub: L('歌曲 · 尚未下载', 'Songs · not downloaded'), st: 'none' },
      ],
    };
  };
  const stTag = (s) => ({
    run: `<span class="badge ok">${L('本地 · 运行中', 'Local · running')}</span>`,
    idle: `<span class="badge">${L('本地 · 按需启动', 'Local · on demand')}</span>`,
    remote: `<span class="badge info">${L('远程 · 192.168.1.20', 'Remote · 192.168.1.20')}</span>`,
    none: `<span class="badge">${L('未部署', 'Not deployed')}</span>`,
    cloud: `<span class="badge info">${L('云端 · 计费', 'Cloud · billed')}</span>`,
    starting: `<span class="badge warn">${L('启动中', 'Starting')}</span>`,
    stopping: `<span class="badge">${L('停止中', 'Stopping')}</span>`,
  }[s] || '');
  OD.stTag = stTag;
  OD.modelName = (kind, id) => (OD.MODELS()[kind].find((m) => m.id === id) || OD.MODELS()[kind][0]).name;

  OD.modelMenu = function (anchor, ctx, kind) {
    const c = OD.ctx(ctx);
    const list = OD.MODELS()[kind];
    OD.pop(anchor, `<div class="pop-search">${I.search}<input placeholder="${L('搜索已登记的模型', 'Search registered models')}"></div>
      <div class="pop-sec">${L('已登记到「模型接入」', 'Registered in Model access')}</div>
      ${list.map((m) => {
        const off = m.st === 'none';
        return `<div class="pop-item ${off ? 'off' : ''} ${c.model[kind] === m.id ? 'cur' : ''}" ${off ? '' : `data-act="pick" data-ctx="${ctx}" data-k="model.${kind}" data-v="${m.id}"`}>
          <span class="pi-ico">${I[kind === 'voice' ? 'mic' : kind]}</span><div style="flex:1;min-width:0"><div class="row"><b>${m.name}</b>${stTag(m.st)}</div><div class="dim">${m.sub}</div>
          ${off ? `<a class="pop-link" data-act="go" data-href="#/models">${L('去模型中心部署 →', 'Deploy in Local models →')}</a>` : ''}</div>${c.model[kind] === m.id ? tick : ''}</div>`;
      }).join('')}
      <div class="pop-foot"><a data-act="go" data-href="#/models">${I.chip}${L('管理本地模型', 'Manage local models')}</a><a data-act="go" data-href="#/cloud">${I.globe}${L('API 接入', 'API access')}</a></div>`, { w: 360 });
  };

  /* 视频模式：可用性来自服务分区与能力探测，不可用的写明原因并给出处理入口 */
  OD.MODES = () => {
    const p = S.ui.part;
    const partName = { ref2va: 'Ref2VA', fl2va: 'FL2VA', combined: L('合并服务', 'Combined') }[p];
    return [
      { id: 'ref', name: L('素材参考', 'Reference'), sub: L('最多 8 个图片 / 视频 / 音频参考', 'Up to 8 image / video / audio refs'), ok: p !== 'fl2va', why: L(`当前是 ${partName} 分区，不接受素材参考`, `${partName} partition has no reference input`) },
      { id: 'first', name: L('首帧 / 文生视频', 'First frame / text only'), sub: L('一张首帧或只用文字', 'One first frame or text only'), ok: p !== 'ref2va', why: L('当前是 Ref2VA 分区，不支持首帧和纯文本', 'Ref2VA partition has no first-frame or text-only mode') },
      { id: 'fl', name: L('首尾帧', 'First & last frame'), sub: 'fasth3_dual · 20 ' + L('步', 'steps'), ok: false, why: L('需要部署 FastH3 首尾帧服务（fasth3_dual）', 'Needs the fasth3_dual service') },
      { id: 'cont', name: L('接续', 'Continue'), sub: L('画面和声音从上一段结尾接着生成', 'Picture and sound pick up from the last clip'), ok: true },
      { id: 'struct', name: L('结构控制（深度 / 姿态）', 'Structure (depth / pose)'), sub: L('用参考视频的结构约束动作', 'Constrain motion with a reference structure'), ok: S.ui.cn && p !== 'combined', why: p === 'combined' ? L('合并服务不支持结构控制', 'Not available on the combined service') : L('服务启动时没有加载 ControlNet', 'ControlNet was not loaded at start') },
      { id: 'key', name: L('关键帧', 'Keyframes'), sub: L('最多 8 张图固定到时间点', 'Pin up to 8 images in time'), ok: true },
      { id: 'inpaint', name: L('局部重拍', 'Partial reshoot'), sub: L('只重画一个时间段', 'Regenerate one time range'), ok: true },
    ];
  };
  OD.modeName = (id) => (OD.MODES().find((m) => m.id === id) || {}).name || id;
  OD.modeMenu = function (anchor, ctx) {
    const c = OD.ctx(ctx);
    OD.pop(anchor, `<div class="pop-sec">${L('视频模式 · 由服务分区决定', 'Video modes · set by service partition')}</div>
      ${OD.MODES().map((m) => `<div class="pop-item ${m.ok ? '' : 'off'} ${c.mode === m.id ? 'cur' : ''}" ${m.ok ? `data-act="pick" data-ctx="${ctx}" data-k="mode" data-v="${m.id}"` : ''}>
        <div style="flex:1"><b>${m.name}</b><div class="dim">${m.ok ? m.sub : `<span style="color:var(--warn)">${m.why}</span>`}</div>
        ${m.ok ? '' : `<a class="pop-link" data-act="go" data-href="#/models">${L('在模型中心切换 →', 'Change in Local models →')}</a>`}</div>${c.mode === m.id ? tick : ''}</div>`).join('')}
      <div class="pop-foot"><span class="dim">${L('置灰的模式不会提交，避免白等一次失败', 'Greyed modes are never submitted, so nothing fails late')}</span></div>`, { w: 340 });
  };

  OD.pixel = (ratio, res) => {
    const [a, b] = ratio.split(':').map(Number);
    const short = { '480P': 480, '768P': 768, '1080P': 1088 }[res];
    const al = (v) => Math.round(v / 32) * 32;
    return a >= b ? `${al(short * a / b)}×${short}` : `${short}×${al(short * b / a)}`;
  };
  OD.ratioMenu = function (anchor, ctx) {
    const c = OD.ctx(ctx);
    const rs = ['21:9', '16:9', '4:3', '1:1', '3:4', '9:16'];
    OD.pop(anchor, `<div class="pop-sec">${L('画面比例', 'Aspect ratio')}</div>
      <div class="ratio-grid">${rs.map((r) => { const [a, b] = r.split(':').map(Number); const k = 22 / Math.max(a, b); return `<button class="ratio ${c.ratio === r ? 'on' : ''}" data-act="pick" data-keep="1" data-ctx="${ctx}" data-k="ratio" data-v="${r}"><i style="width:${a * k}px;height:${b * k}px"></i>${r}</button>`; }).join('')}</div>
      <div class="pop-sec">${L('分辨率', 'Resolution')}</div>
      <div class="seg" style="width:100%">${['480P', '768P', '1080P'].map((r) => `<button class="${c.res === r ? 'on' : ''}" style="flex:1" data-act="pick" data-keep="1" data-ctx="${ctx}" data-k="res" data-v="${r}">${r}${r === '1080P' ? ` <span class="badge warn" style="height:15px">${L('待实测', 'TBD')}</span>` : ''}</button>`).join('')}</div>
      <div class="pop-foot"><span class="dim">${L('实际输出', 'Actual output')} <b style="color:var(--text)">${OD.pixel(c.ratio, c.res)}</b> · ${L('宽高按 32 像素对齐', 'aligned to 32 px')}</span></div>`, { w: 300 });
  };

  OD.frames = (d) => { const k = Math.ceil((d * 24 - 5) / 17); const f = 17 * k + 5; return [f, (f / 24).toFixed(3)]; };
  OD.durMenu = function (anchor, ctx) {
    const c = OD.ctx(ctx);
    const [f, real] = OD.frames(c.dur);
    OD.pop(anchor, `<div class="pop-sec">${L('单段时长 · 4–15 秒', 'Clip length · 4–15 s')}</div>
      ${ctx === 'comp' ? `<div class="pop-item ${c.durVO ? 'cur' : ''}" data-act="pick" data-ctx="comp" data-k="durVO" data-v="1"><div style="flex:1"><b>${L('跟随配音', 'Follow narration')}</b><div class="dim">${L('镜长 = 这一镜旁白的实测时长', 'Length = measured narration for this shot')}</div></div>${c.durVO ? tick : ''}</div>` : ''}
      <div class="dur-grid">${Array.from({ length: 12 }, (_, i) => i + 4).map((d) => `<button class="${c.dur === d && !c.durVO ? 'on' : ''}" data-act="pick" data-keep="1" data-ctx="${ctx}" data-k="dur" data-v="${d}">${d}s</button>`).join('')}</div>
      <div class="pop-foot"><span class="dim">${L(`帧数按 17n+5 对齐：请求 ${c.dur} 秒 → ${f} 帧 ≈ ${real} 秒（24 fps）`, `Frames align to 17n+5: ${c.dur} s → ${f} frames ≈ ${real} s at 24 fps`)}</span></div>`, { w: 300 });
  };

  OD.RECIPE_LIST = () => [['auto', L('自动', 'Auto'), L('助手按你的描述挑配方', 'The assistant picks one from your brief')], ['explainer', L('AI 人物科普短片', 'AI host explainer'), 'science-explainer'], ['motion', L('动效讲解 / 品牌动画', 'Motion explainer'), 'motion-director'], ['remake', L('参考视频改编', 'Remix a reference'), 'character-replacement'], ['shortfilm', L('角色短片（多镜头）', 'Character short'), L('规划中', 'Planned')]];
  OD.recipeMenu = function (anchor, ctx) {
    const c = OD.ctx(ctx);
    OD.pop(anchor, `<div class="pop-sec">${L('配方 = agent skill', 'Recipe = agent skill')}</div>${OD.RECIPE_LIST().map(([id, a, b]) => `<div class="pop-item ${id === 'shortfilm' ? 'off' : ''} ${c.recipe === id ? 'cur' : ''}" ${id === 'shortfilm' ? '' : `data-act="pick" data-ctx="${ctx}" data-k="recipe" data-v="${id}"`}><span class="pi-ico">${I.spark}</span><div style="flex:1"><b>${a}</b><div class="dim">${b}</div></div>${c.recipe === id ? tick : ''}</div>`).join('')}
      <div class="pop-foot"><a data-act="go" data-href="#/recipes">${I.spark}${L('查看全部配方', 'All recipes')}</a></div>`, { w: 300 });
  };

  OD.REFS = () => [
    ['cast', L('角色', 'Characters'), [[L('小蓝', 'Lan'), 5, L('角色卡 · 已锁定', 'Character · locked')], [L('林教授', 'Prof. Lin'), 4, L('角色卡', 'Character')]]],
    ['asset', L('素材', 'Assets'), [[L('天空延时.mp4', 'sky-timelapse.mp4'), 4, L('本地文件夹', 'Local folder')], [L('棱镜照片.jpg', 'prism.jpg'), 0, L('本地文件夹', 'Local folder')]]],
    ['shot', L('镜头', 'Shots'), [[L('镜头2·尾帧', 'Shot 2 · last frame'), 1, L('画布节点', 'Canvas node')], [L('镜头1', 'Shot 1'), 0, L('画布节点', 'Canvas node')]]],
    ['style', L('风格', 'Styles'), [[L('柔和扁平插画', 'Soft flat illustration'), 0, L('风格锁定', 'Style lock')]]],
  ];
  OD.atMenu = function (anchor, ctx) {
    OD.pop(anchor, `<div class="pop-search">${I.search}<input placeholder="${L('搜索角色、素材、镜头', 'Search cast, assets, shots')}"></div>${OD.REFS().map(([k, n, items]) => `<div class="pop-sec">${n}</div>${items.map(([t, sc, sub]) => `<div class="pop-item" data-act="addref" data-ctx="${ctx}" data-v="${t}"><span class="pi-thumb">${scene(sc, { caption: false })}</span><div style="flex:1"><b>${t}</b><div class="dim">${sub}</div></div></div>`).join('')}`).join('')}
      <div class="pop-foot"><span class="dim">${L('也可以把本地文件直接拖进输入框', 'Or drag local files into the box')}</span></div>`, { w: 300 });
  };
  OD.acts.addref = (el) => {
    const c = OD.ctx(el.dataset.ctx);
    if (!c.refs.includes(el.dataset.v)) c.refs.push(el.dataset.v);
    OD.closePop(true); OD.refresh();
  };
  OD.acts.rmref = (el) => { const c = OD.ctx(el.dataset.ctx); c.refs = c.refs.filter((r) => r !== el.dataset.v); OD.refresh(); };

  OD.VOICES = () => [[L('清亮少年', 'Bright youth'), L('男 · 少年 · 中文', 'M · youth · zh')], [L('温暖讲述', 'Warm narrator'), L('女 · 成年 · 中文', 'F · adult · zh')], [L('沉稳纪录片', 'Calm documentary'), L('男 · 中年 · 中文', 'M · middle-aged · zh')], [L('活泼主播', 'Lively host'), L('女 · 青年 · 中英', 'F · young · zh/en')], ['Narrator EN', L('男 · 成年 · 英文', 'M · adult · en')], [L('我的声音（已授权）', 'My voice (consented)'), L('自建 · 带参考录音', 'Custom · with reference')]];
  OD.voiceMenu = function (anchor, ctx) {
    const c = OD.ctx(ctx);
    OD.pop(anchor, `<div class="row" style="padding:4px 4px 8px;gap:14px"><b>${L('全部音色', 'All voices')}</b><span class="dim">${L('我的音色', 'Mine')}</span><span class="dim">${L('收藏', 'Favourites')}</span><span style="flex:1"></span><a data-act="go" data-href="#/library/voice">${I.plus}${L('创建音色', 'Create voice')}</a></div>
      <div class="row" style="gap:6px;padding:0 4px 8px">${[L('性别', 'Gender'), L('年龄', 'Age'), L('语言', 'Language'), L('绑定角色', 'Bound to')].map((f) => `<span class="chip-sel" style="flex:1;justify-content:space-between">${f}${I.down}</span>`).join('')}</div>
      <div class="voice-grid">${OD.VOICES().map(([a, b], i) => `<div class="pop-item ${c.voice === i ? 'cur' : ''}" data-act="pick" data-ctx="${ctx}" data-k="voice" data-v="${i}"><span class="play-mini" data-act="toast" data-msg="${L('试听：', 'Preview: ')}${a}">${I.play}</span><div style="flex:1;min-width:0"><b>${a}</b><div class="dim">${b}</div></div>${c.voice === i ? tick : ''}</div>`).join('')}</div>
      <div class="pop-foot"><span class="dim">${L('MOSS-TTS-Nano 只能用带参考录音的已注册音色', 'MOSS-TTS-Nano needs registered voices with reference audio')}</span></div>`, { w: 520 });
  };

  /* 通用选择：data-k 支持一层点号，如 model.video */
  OD.acts.pick = (el) => {
    const c = OD.ctx(el.dataset.ctx);
    const [k1, k2] = el.dataset.k.split('.');
    let v = el.dataset.v;
    if (/^\d+$/.test(v) && k1 !== 'ratio') v = Number(v);
    if (k1 === 'durVO') { c.durVO = !c.durVO; } else if (k2) c[k1][k2] = v; else { c[k1] = v; if (k1 === 'dur') c.durVO = false; }
    if (el.dataset.keep) {
      const anchor = document.querySelector('.open');
      OD.closePop(true); OD.refresh();
      const a2 = anchor && anchor.id ? document.getElementById(anchor.id) : null;
      if (a2) a2.click();
    } else { OD.closePop(true); OD.refresh(); }
  };
})();
