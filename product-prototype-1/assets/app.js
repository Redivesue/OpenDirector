/* OpenDirector 产品原型：外壳、路由、语言、标注层。纯静态，无后端。 */
(function () {
  /* 沙箱里 localStorage 可能不可用：读写失败时只在内存里记 */
  const mem = {};
  const localStorage = {
    getItem(k) { try { return window.localStorage.getItem(k); } catch (e) { return k in mem ? mem[k] : null; } },
    setItem(k, v) { mem[k] = String(v); try { window.localStorage.setItem(k, v); } catch (e) { /* 忽略 */ } },
  };
  window.ODStore = localStorage;
  const S = (window.ODState = {
    lang: localStorage.getItem('odp.lang') || 'zh',
    notes: localStorage.getItem('odp2.notes') === '1',
    hot: localStorage.getItem('odp2.hot') === '1',
    hw: localStorage.getItem('odp.hw') || 'win-nv',
    assistant: true,
    sideCollapsed: false,
  });
  const L = (zh, en) => (S.lang === 'en' ? en : zh);
  window.L = L;

  /* 硬件档位：与清单 B1–B3 对应 */
  const HW = {
    'win-nv': {
      name: () => L('Windows + NVIDIA', 'Windows + NVIDIA'),
      detail: 'RTX 5090 · 32 GB VRAM · 64 GB RAM · WSL2',
      vram: 32, ram: 64,
      tier: () => L('第一档 · 图片 / 视频 / 音频全部本地', 'Tier 1 · image / video / audio all local'),
      caps: { image: 'ok', video: 'test', tts: 'ok', music: 'ok', asr: 'soon' },
    },
    'mac-studio': {
      name: () => L('Mac Studio（M5 及以上）', 'Mac Studio (M5 or later)'),
      get detail() { return L('M5 Ultra · 128 GB 统一内存 · vLLM-Metal', 'M5 Ultra · 128 GB unified memory · vLLM-Metal'); },
      vram: 128, ram: 128,
      tier: () => L('第一档 · 全部本地（视频待实测）', 'Tier 1 · all local (video pending test)'),
      caps: { image: 'ok', video: 'test', tts: 'ok', music: 'test', asr: 'soon' },
    },
    'mac-low': {
      name: () => L('Mac（M5 以下）', 'Mac (below M5)'),
      get detail() { return L('M3 Pro · 36 GB 统一内存', 'M3 Pro · 36 GB unified memory'); },
      vram: 36, ram: 36,
      tier: () => L('第二档 · 本地只开放语音', 'Tier 2 · voice only on this Mac'),
      caps: { image: 'remote', video: 'remote', tts: 'ok', music: 'remote', asr: 'soon' },
    },
  };
  window.HW = HW;

  const notes = [];
  let pinCount = 0;
  const OD = (window.OD = {
    pages: {},
    S, HW,
    /* 页面里放一个标注圆点：pin(类型, 标题, 说明, 样式) */
    pin(type, title, text, style = '') {
      pinCount += 1;
      notes.push({ n: pinCount, type, title, text });
      return `<span class="pin t-${type}" data-n="${pinCount}" style="${style}" title="${title}">${pinCount}</span>`;
    },
    go(hash) { location.hash = hash; },
    toast(msg) {
      const el = document.createElement('div');
      el.className = 'toast';
      el.textContent = msg;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 2200);
    },
    modal(title, body, foot = '') {
      if (document.activeElement && document.activeElement !== document.body && !document.activeElement.closest('#layer')) OD._mf = document.activeElement;
      const layer = document.getElementById('layer');
      layer.innerHTML = `<div class="modal-mask" data-close><div class="modal" role="dialog" aria-modal="true" aria-label="${String(title).replace(/<[^>]*>|"/g, '')}">
        <div class="mh"><h3 style="margin:0">${title}</h3><span style="flex:1"></span>${foot}<button class="icon-btn" data-close aria-label="${L('关闭', 'Close')}">${I.x}</button></div>
        <div class="mb">${body}</div></div></div>`;
      layer.querySelectorAll('[data-close]').forEach((n) => n.addEventListener('click', (e) => { if (e.target === n || n.tagName === 'BUTTON') OD.closeModal(); }));
      return layer.querySelector('.modal');
    },
    closeModal() { const l = document.getElementById('layer'); const had = !!l.innerHTML; l.innerHTML = ''; if (had && OD.onModalClose) OD.onModalClose(); if (had && OD._mf && OD._mf.isConnected) OD._mf.focus({ preventScroll: true }); OD._mf = null; },
    render,
    start() {
      window.addEventListener('hashchange', render);
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') OD.closeModal();
        const m = e.key === 'Tab' && document.querySelector('#layer .modal'); if (!m) return;
        const l = [...m.querySelectorAll('button, input, textarea, select, a[href]')].filter((n) => !n.disabled && n.offsetParent);
        const i = l.indexOf(document.activeElement); const go = i < 0 ? 0 : e.shiftKey && i === 0 ? l.length - 1 : !e.shiftKey && i === l.length - 1 ? 0 : -1;
        if (go >= 0 && l[go]) { e.preventDefault(); l[go].focus(); }
      });
      document.body.classList.toggle('notes-on', S.notes);
      document.body.classList.toggle('hot-on', S.hot);
      if (!location.hash) location.hash = '#/home';
      render();
    },
  });

  const NAV = [
    { sec: () => L('创作', 'Create') },
    { id: 'home', icon: 'home', label: () => L('首页', 'Home') },
    { id: 'canvas', icon: 'canvas', label: () => L('画布', 'Canvas'), badge: () => `<span class="badge">${L('当前', 'Open')}</span>` },
    { id: 'recipes', icon: 'spark', label: () => L('配方与技能', 'Recipes & skills'), badge: () => '<span class="badge accent">New</span>' },
    { id: 'prompts', icon: 'book', label: () => L('提示词框架', 'Prompt frameworks'), badge: () => '<span class="badge accent">New</span>' },
    { id: 'tools', icon: 'tool', label: () => L('专业工具', 'Pro tools') },
    { id: 'library', icon: 'user', label: () => L('角色与资产', 'Cast & assets') },
    { sec: () => L('本地', 'Local') },
    { id: 'models', icon: 'chip', label: () => L('本地模型中心', 'Local models'), badge: () => '<span class="badge accent">New</span>' },
    { id: 'integrations', icon: 'plug', label: () => L('Agent 与集成', 'Agents & integrations') },
    { sec: () => L('云端', 'Cloud') },
    { id: 'cloud', icon: 'globe', label: () => L('API 接入', 'API access'), badge: () => (OD.cloudCount && OD.cloudCount() ? `<span class="badge ok">${OD.cloudCount()}</span>` : '') },
    { sec: () => L('评审', 'Review') },
    { id: 'review', icon: 'flag', label: () => L('原型说明', 'About this prototype') },
  ];

  function tabbar(page) {
    if (page === 'home' || page === 'projects') return OD.strip();
    /* 从首页打开的片子只留“首页”和它自己 */
    const film = location.hash === '#/canvas/blank' && S.ui.boards && S.ui.boards.blank && S.ui.boards.blank.name;
    const tabs = [
      { id: 'home', icon: 'home', label: L('首页', 'Home') },
      ...(film ? [] : [{ id: 'canvas', icon: 'canvas', label: L('科普短片 · 为什么天空是蓝的', 'Explainer · Why is the sky blue') }]),
      { id: 'canvas/blank', icon: 'plus', label: (S.ui.boards && S.ui.boards.blank && S.ui.boards.blank.name) ? L(S.ui.boards.blank.name.zh, S.ui.boards.blank.name.en).replace(/</g, '&lt;') : L('未命名画布', 'Untitled canvas') },
      ...(film ? [] : [{ id: 'timeline', icon: 'timeline', label: L('时间线 · 全屏编辑', 'Timeline · full screen') }]),
    ];
    const cur = location.hash.replace(/^#\/?/, '') || 'home';
    const on = (id) => cur === id || (id !== 'canvas' && cur.split('/')[0] === id && !id.includes('/'));
    return `<div class="dots"><i></i><i></i><i></i></div>${tabs.map((t) => `<a class="tab ${on(t.id) ? 'active' : ''}" href="#/${t.id}">${I[t.icon]}${t.label}</a>`).join('')}
      <span class="spacer"></span>`;
  }

  function side(page) {
    if (OD.side) return OD.side(page);
    const hw = HW[S.hw];
    return `<div class="brand"><img src="assets/img/logo.png" alt="">OpenDirector</div>
      ${NAV.map((n) => (n.sec ? `<div class="nav-sec">${n.sec()}</div>` : `<a class="nav ${page === n.id ? 'active' : ''}" href="#/${n.id}">${I[n.icon]}<span>${n.label()}</span>${n.badge ? n.badge() : ''}</a>`)).join('')}
      <div class="grow"></div>
      <a class="hw-card" href="#/models" style="display:block;color:inherit">
        <div class="row" style="margin-bottom:6px"><span class="dot ok"></span><b>${S.hw === 'mac-low' ? L('本地服务 1 个运行中', '1 local service running') : L('本地服务 4/5 运行中', 'Local services 4/5 running')}</b></div>
        <div class="row"><span>${hw.name()}</span></div>
        <div class="dim" style="font-size:11px;margin:2px 0 8px">${hw.detail}</div>
        <div class="meter"><div class="row"><span>${L('显存', 'VRAM')}</span><span>${S.hw === 'mac-low' ? '4.1' : '27.6'} / ${hw.vram} GB</span></div>
        <div class="progress ${S.hw === 'mac-low' ? 'ok' : 'warn'}"><i style="width:${S.hw === 'mac-low' ? 11 : 86}%"></i></div></div>
      </a>`;
  }

  const TYPE_NAMES = () => ({ new: L('新增', 'New'), keep: L('保留现有', 'Existing'), change: L('体验调整', 'UX change'), test: L('待实测', 'Needs testing'), ask: L('待决策', 'Decision'), idea: L('交互建议', 'Interaction idea') });
  const TYPE_COLORS = { new: '#a78bd4', keep: '#9aa0aa', change: '#73c6ff', test: '#f2c46d', ask: '#f3a3a3', idea: '#7fd6c2' };

  function notesPanel(title) {
    const tn = TYPE_NAMES();
    return `<div class="nh">${I.flag}<b>${L('评审标注', 'Review notes')}</b><span class="dim">· ${title}</span><span style="flex:1"></span><button class="icon-btn" id="closeNotes" aria-label="${L('关闭', 'Close')}">${I.x}</button></div>
      <div class="nb">${notes.length ? notes.map((n) => `<div class="note" id="note-${n.n}"><span class="k" style="background:${TYPE_COLORS[n.type]}">${n.n}</span><div><b>${n.title}</b> <span class="badge" style="background:${TYPE_COLORS[n.type]}22;color:${TYPE_COLORS[n.type]}">${tn[n.type]}</span><div>${n.text}</div></div></div>`).join('') : `<div class="dim">${L('本页没有标注。', 'No notes on this page.')}</div>`}</div>
      <div class="legend">${Object.keys(tn).map((k) => `<span><i style="background:${TYPE_COLORS[k]}"></i>${tn[k]}</span>`).join('')}</div>`;
  }

  let lastHash = null;
  function render(keep) {
    const [, name = 'home', ...rest] = location.hash.replace(/^#/, '').split('/');
    const fn = OD.pages[name] || OD.pages.home;
    if (OD.closePop) OD.closePop(true);
    if (keep !== true || location.hash !== lastHash) { OD.closeModal(); }
    lastHash = location.hash;
    notes.length = 0;
    pinCount = 0;
    if (OD.shellState) OD.shellState();
    document.documentElement.lang = S.lang === 'en' ? 'en' : 'zh-CN';
    const out = fn(rest);
    const navId = name === 'timeline' ? 'canvas' : name;
    document.getElementById('tabbar').innerHTML = tabbar(name);
    document.getElementById('side').innerHTML = side(navId);
    document.getElementById('shell').classList.toggle('collapsed', !!out.noSide);
    const main = document.getElementById('main');
    main.innerHTML = `<div class="page ${out.wide ? 'wide' : ''}">${out.html}</div>`;
    main.scrollTop = 0;
    document.getElementById('notes').innerHTML = notesPanel(out.title || '');
    bindShell();
    if (out.after) out.after(main);
  }

  function bindShell() {
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
      S.lang = b.dataset.lang; localStorage.setItem('odp.lang', S.lang); render();
    }));
    const th = document.getElementById('toggleHot');
    th && th.addEventListener('click', () => { S.hot = !S.hot; th.setAttribute('aria-pressed', S.hot); localStorage.setItem('odp2.hot', S.hot ? '1' : '0'); document.body.classList.toggle('hot-on', S.hot); });
    const tn = document.getElementById('toggleNotes');
    tn && tn.addEventListener('click', () => {
      S.notes = !S.notes; tn.setAttribute('aria-pressed', S.notes); localStorage.setItem('odp2.notes', S.notes ? '1' : '0');
      document.body.classList.toggle('notes-on', S.notes);
    });
    const cn = document.getElementById('closeNotes');
    cn && cn.addEventListener('click', () => { S.notes = false; localStorage.setItem('odp2.notes', '0'); document.body.classList.remove('notes-on'); });
    document.querySelectorAll('.pin').forEach((p) => p.addEventListener('click', (e) => {
      e.stopPropagation();
      const el = document.getElementById(`note-${p.dataset.n}`);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    }));
  }

  /* 示例画面：从仓库自带的画布截图里取镜头（6 个分镜 + 成片） */
  const FR = [
    [384, 110, 231, 102], [661, 110, 231, 102], [939, 110, 231, 102],
    [384, 304, 231, 102], [661, 304, 231, 102], [939, 304, 231, 102],
    [827, 508, 354, 152],
  ];
  OD.frame = (i) => {
    const [x, y, w, h] = FR[i % FR.length];
    return `background-size:${(1280 / w) * 100}% auto;background-position:${(x / (1280 - w)) * 100}% ${(y / (720 - h)) * 100}%`;
  };
  OD.thumb = (i, inner = '') => `<div class="thumb"><div class="frame" style="${OD.frame(i)}"></div>${inner}</div>`;
})();
