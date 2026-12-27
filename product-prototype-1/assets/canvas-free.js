/* 通用节点引擎：空白画布 + 在任意画布上新建节点、拖动、连线、平移缩放、按类型生成。纯前端模拟。 */
(function () {
  const P = OD.pages;
  const S = ODState;
  const pin = OD.pin;
  const T = (zh, en) => ({ zh, en });
  const tx = (v) => (v && typeof v === 'object' && 'zh' in v ? L(v.zh, v.en) : (v || ''));
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const G = {};
  OD.G = G;

  /* ---------- 状态：每块画布一份，和示例画布的镜头队列互不干扰 ---------- */
  const freshBoard = () => ({ nodes: [], wires: [], view: null, gsel: null, msgs: [], seq: 0, focus: null, fitNext: false, building: false, qc: 0 });
  const initBoards = () => { S.ui.boards = { demo: freshBoard(), blank: freshBoard() }; };
  const ensureComp = () => {
    const cp = S.ui.cv.comp;
    cp.model = { video: 'fasth3', image: 'moss-image', voice: 'moss-tts', music: 'music3', ...cp.model };
    if (cp.voice == null) cp.voice = 0;
    if (!cp.imgN) cp.imgN = 4;
    if (!cp.musicLen) cp.musicLen = 60;
  };
  initBoards(); ensureComp();
  OD.pageReset.push(() => { initBoards(); ensureComp(); });

  const proj = () => (location.hash.split('/')[2] === 'blank' ? 'blank' : 'demo');
  const B = (p = proj()) => S.ui.boards[p];
  const byId = (b, id) => b.nodes.find((n) => n.id === id);
  G.sel = (p) => B(p).gsel;
  G.count = (p) => B(p).nodes.length;

  const TYPES = () => ({
    text: { icon: 'text', name: L('文本', 'Text'), w: 260 },
    image: { icon: 'image', name: L('图片', 'Image'), w: 240 },
    video: { icon: 'video', name: L('视频', 'Video'), w: 280 },
    audio: { icon: 'mic', name: L('配音', 'Voice-over'), w: 280 },
    music: { icon: 'music', name: L('配乐', 'Music'), w: 280 },
    timeline: { icon: 'timeline', name: L('时间线', 'Timeline'), w: 520 },
    board: { icon: 'table', name: L('分镜表', 'Storyboard'), w: 380 },
    char: { icon: 'user', name: L('角色卡', 'Character'), w: 260 },
    style: { icon: 'palette', name: L('风格锁定', 'Style lock'), w: 240 },
    motion: { icon: 'motion', name: L('动效动画', 'Motion'), w: 360 },
  });
  const DOWN = { text: ['image', 'video', 'board', 'audio', 'motion'], image: ['video', 'image', 'char', 'motion'], video: ['video', 'timeline', 'motion'], audio: ['timeline', 'motion'], music: ['timeline', 'motion'], board: ['video', 'timeline'], char: ['image', 'video'], style: ['image', 'video'], timeline: [], motion: [] };
  const SPEED = { text: 20, board: 20, style: 25, image: 12, char: 10, audio: 14, music: 8, video: 9 };
  const VISUAL = ['image', 'char', 'video'];

  const SCRIPT = T(
    '为什么会有彩虹\n主持人：小蓝 · 语气：轻松好奇\n\n00–05s 雨刚停，天边挂着一道彩虹。\n05–12s 阳光照进空中无数个小水滴。\n12–22s 光在水滴里折射、反射，不同颜色拐的角度不一样。\n22–30s 所以彩虹总出现在太阳的对面。',
    'Why rainbows happen\nHost: Lan · curious, light\n\n00–05s The rain stops; a rainbow hangs in the sky.\n05–12s Sunlight enters countless tiny droplets.\n12–22s Inside each drop light bends and reflects; each colour turns a different angle.\n22–30s That is why a rainbow always faces away from the sun.',
  );
  const ROWS = () => [
    { t: T('雨后天边出现彩虹', 'A rainbow after the rain'), cam: T('远景 · 固定', 'Wide · static'), dur: 5, sc: 4 },
    { t: T('阳光照进小水滴', 'Sunlight enters a droplet'), cam: T('推镜头', 'Push in'), dur: 7, sc: 0 },
    { t: T('光在水滴里折射与反射', 'Light bends and reflects inside'), cam: T('特写', 'Extreme close'), dur: 10, sc: 2 },
    { t: T('彩虹总在太阳对面', 'Rainbows face away from the sun'), cam: T('拉远', 'Pull out'), dur: 8, sc: 1 },
  ];
  const STYLES = () => [
    [T('柔和扁平插画', 'Soft flat illustration'), ['#8fd3ff', '#2d6fc4', '#ffd166', '#2b4c3f', '#f1c7a8']],
    [T('水彩手绘', 'Watercolour'), ['#f4d9c6', '#9cc5a1', '#6d9dc5', '#e9b872', '#f7f3e3']],
    [T('3D 黏土', '3D clay'), ['#ff8fab', '#ffd6a5', '#9bf6ff', '#bdb2ff', '#caffbf']],
  ];
  const FILES = () => [
    ['image', T('棱镜照片.jpg', 'prism.jpg'), 0], ['image', T('雨后天空.jpg', 'after-rain.jpg'), 4],
    ['video', T('天空延时.mp4', 'sky-timelapse.mp4'), 3], ['audio', T('旁白试录.wav', 'vo-take.wav'), 0],
  ];
  const hue = (v) => (v > 1 ? `filter:hue-rotate(${(v - 1) * 28}deg) saturate(1.1)` : '');

  const TN = { text: T('文本', 'Text'), image: T('图片', 'Image'), video: T('视频', 'Video'), audio: T('配音', 'Voice-over'), music: T('配乐', 'Music'), timeline: T('时间线', 'Timeline'), board: T('分镜表', 'Storyboard'), char: T('角色卡', 'Character'), style: T('风格锁定', 'Style lock'), motion: T('动效动画', 'Motion') };
  const titleT = (n) => (n.title && typeof n.title === 'object' ? n.title : n.title ? T(n.title, n.title) : T(`${TN[n.type].zh} ${n.num}`, `${TN[n.type].en} ${n.num}`));
  const title = (n) => tx(titleT(n));
  const fixedName = (id) => {
    if (id.startsWith('shot-')) return L(`镜头${id.slice(5)}`, `Shot ${id.slice(5)}`);
    return { 'fx-script': L('剧本', 'Script'), 'fx-board': L('分镜表', 'Storyboard'), 'fx-char': L('小蓝', 'Lan'), 'fx-style': L('风格锁定', 'Style lock'), 'fx-vo': L('旁白', 'Narration'), 'fx-music': L('配乐', 'Music'), 'fx-tl': L('时间线', 'Timeline') }[id] || id;
  };
  const nameOf = (b, id) => { const n = byId(b, id); return n ? title(n) : fixedName(id); };
  const FIXED_T = { 'fx-script': T('剧本', 'Script'), 'fx-board': T('分镜表', 'Storyboard'), 'fx-char': T('小蓝', 'Lan'), 'fx-style': T('风格锁定', 'Style lock'), 'fx-vo': T('旁白', 'Narration'), 'fx-music': T('配乐', 'Music'), 'fx-tl': T('时间线', 'Timeline') };
  const nameT = (b, id) => { const n = byId(b, id); if (n) return titleT(n); if (id.startsWith('shot-')) return T(`镜头${id.slice(5)}`, `Shot ${id.slice(5)}`); return FIXED_T[id] || T(id, id); };
  const ups = (b, id) => b.wires.filter(([, c]) => c === id).map(([a]) => a);
  const isVisual = (b, id) => { const n = byId(b, id); return n ? VISUAL.includes(n.type) && n.st !== 'idle' : /^shot-|fx-char/.test(id); };

  const say = (p, k, text, extra = {}) => { (p === 'blank' ? B(p).msgs : S.ui.cv.msgs).push({ k, text, ...extra }); OD._scrollChat = true; };

  /* ---------- 摆放：优先放在来源节点右侧，否则放在视野中央；避开已有节点 ---------- */
  function rects() {
    return [...document.querySelectorAll('#stage > .node')].map((el) => [el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight]);
  }
  function place(p, from, w, pref) {
    const b = B(p);
    const host = document.getElementById('stageHost');
    const v = b.view || { x: 70, y: 54, z: 1 };
    let [px, py] = pref || [0, 0];
    const fe = from && document.getElementById(from);
    if (!pref && fe) { px = fe.offsetLeft + fe.offsetWidth + 80; py = fe.offsetTop; }
    else if (!pref && host) { px = (host.clientWidth * 0.42 - v.x) / v.z - w / 2; py = (host.clientHeight * 0.3 - v.y) / v.z; }
    const rs = rects().concat(b.nodes.filter((n) => !document.getElementById(n.id)).map((n) => [n.x, n.y, TYPES()[n.type].w, 200]));
    const free = (x, y) => rs.every(([a, c, ww, hh]) => x + w + 24 < a || x > a + ww + 24 || y + 190 < c || y > c + hh + 24);
    for (let dx = 0; dx < 4; dx += 1) for (let dy = 0; dy < 9; dy += 1) { const x = px + dx * (w + 50); const y = py + dy * 70; if (free(x, y)) return [Math.round(x), Math.round(y)]; }
    return [Math.round(px), Math.round(py)];
  }

  function addNode(p, type, o = {}) {
    const b = B(p); b.seq += 1;
    const n = { id: `n${b.seq}`, num: b.nodes.filter((x) => x.type === type).length + 1, type, st: 'idle', pct: 0, vers: 0, adopted: 0, sc: b.seq % 6, prompt: '', fresh: true, ...o };
    delete n.from; delete n.pos; delete n.noSel;
    if (type === 'board' && !n.rows) n.rows = [];
    if (type === 'timeline' && !n.clips) n.clips = [];
    if (type === 'style' && n.preset == null) n.preset = 0;
    if (type === 'motion' && !n.motion) n.motion = { preset: null, chat: [] };
    const [x, y] = o.pos && o.exact ? o.pos : place(p, o.from, TYPES()[type].w, o.pos);
    n.x = x; n.y = y;
    b.nodes.push(n);
    if (o.from) b.wires.push([o.from, n.id]);
    if (!o.noSel) { b.gsel = n.id; b.focus = n.id; }
    return n;
  }
  G.add = addNode;
  const pic = (n) => (n.img ? `<img src="assets/img/home/${n.img}.webp" alt="" style="width:100%;height:100%;object-fit:cover;display:block${n.sk ? ';filter:brightness(.7)' : ''}">` : scene(n.sc, { caption: false }));
  const mark = (s) => `${s.st} ${s.img}`;
  const look = (s) => {
    const has = s.img && s.st !== 'ko'; const done = has && s.st === 'done';
    return { was: mark(s), type: s.kind === 'image' || (has && !done) ? 'image' : 'video', ko: s.st === 'ko', img: s.img, sk: has && !done, st: has ? 'done' : 'idle', vers: has ? 1 : 0, adopted: has ? 1 : 0, cnt: 1, pick: 0 };
  };
  /* 从首页打开项目：把镜头放到画布上；刚发送的想法先变成剧本节点 */
  OD.openFilm = (name, shots, f = {}) => {
    OD.stopLoop('gbuild'); OD.stopLoop('gq-blank'); OD.stopLoop('mauto-blank');
    const p = 'blank';
    /* 首页上重试、还没出图的镜头，在画布上接着排队 */
    const wake = (o) => {
      o.nodes.forEach((n) => { if (n.shot && !n.shot.img && /^(wait|gen)$/.test(n.shot.st) && n.st !== 'gen' && n.st !== 'queue') { n.img = n.shot.to; n.ko = false; enqueue(p, n); } });
      if (o.nodes.some((n) => n.st === 'gen' || n.st === 'queue')) runQ(p);
      if (o.building && o.build) o.build();
      if (o.mrun && o.mrun.st === 'run' && OD.motionLoop) OD.motionLoop(p);
    };
    if (f.board) {
      const o = S.ui.boards.blank = f.board; o.name = name; o.fitNext = true;
      /* 首页上有进展的镜头换成新画面，用户自己改过的节点不动 */
      o.nodes.forEach((n) => { if (n.shot && n.st !== 'gen' && n.st !== 'queue' && n.was !== mark(n.shot)) Object.assign(n, look(n.shot)); });
      wake(o);
      return;
    }
    S.ui.boards.blank = freshBoard(); const b = B('blank'); b.name = name; b.fitNext = true; b.mine = !!(shots.length || f.idea || f.doc); f.board = b;
    const tw = (v) => (typeof v === 'string' ? T(v, v) : v);
    const put = (type, x, y, title, o) => addNode(p, type, { pos: [x, y], exact: true, title, noSel: true, st: 'done', vers: 1, adopted: 1, ...o });
    if (f.idea) {
      b.brief = f.idea;
      S.assistant = true; const more = f.extra || T('', '');
      say(p, 'user', T(f.idea + more.zh, f.idea + more.en));
      const src = put('text', 80, 80, T('想法', 'Idea'), { text: T(f.idea + more.zh, f.idea + more.en) });
      const draft = () => {
        b.drafted = true;
        const nd = put('text', 420, 80, T('剧本草稿', 'Script draft'), { text: f.draftText ?? OD.drafts.draft(f.idea) });
        b.draftId = nd.id;
        b.wires.push([src.id, nd.id]);
        say(p, 'bot', T('这是按文字分段的演示草稿，未解析附件。可以直接改写，每行一镜。', 'This demo arranges your text into a draft without reading attachments. Edit it directly, one shot per line.'));
        if (f.storyRows) {
          const board = put('board', 760, 80, T('分镜表', 'Storyboard'), { rows: f.storyRows });
          b.wires.push([nd.id, board.id]);
          if (f.splitRequest) say(p, 'user', f.splitRequest);
          b.splitRequest = f.splitRequest;
          say(p, 'tool', T(`已恢复 ${board.rows.length} 镜`, `Restored ${board.rows.length} shots`));
        }
        if (f.onDraft) f.onDraft(b.onScreen !== false);
      };
      if (f.script) draft(); else {
        say(p, 'bot', T('收到。我先把它写成剧本，写好放在画布上给你看。', 'Got it. I’ll write a script first and put it on the canvas for you.'));
        setTimeout(() => { if (b.drafted || f.board !== b) return; const keep = S.ui.boards.blank; S.ui.boards.blank = b; b.onScreen = keep === b && OD.route() === 'canvas'; draft(); S.ui.boards.blank = keep; b.fitNext = true; if (keep === b && OD.route() === 'canvas') OD.refresh(true); }, 750);
      }
    } else if (f.doc) put('text', 80, 80, T('剧本', 'Script'), { text: f.doc });
    else if (f.say && f.say.kind === 'ask') { S.assistant = true; say(p, f.say.pick ? 'pick' : 'bot', f.say.ask || tw(f.say.text), { pick: f.say.pick, act: f.say.act2 }); }
    const bad = shots.findIndex((s) => s.st === 'ko');
    if (bad >= 0) { S.assistant = true; say(p, 'bot', T(`第 ${bad + 1} 镜没有生成出来：${tw(f.why).zh}提示词和参考图都还在，可以直接在这一镜上再试一次。`, `Shot ${bad + 1} did not generate. ${tw(f.why).en} The prompt and references are still there, so you can try again on the shot itself.`)); }
    const cols = shots.length > 12 ? 8 : 3;
    shots.forEach((s, i) => {
      const l = look(s); const pic1 = s.kind === 'image';
      addNode(p, l.type, { pos: [60 + (i % cols) * 330, 60 + Math.floor(i / cols) * 250], exact: true, title: pic1 ? T(`图片 ${i + 1}`, `Image ${i + 1}`) : T(`镜头 ${i + 1}`, `Shot ${i + 1}`), prompt: s.t || '', dur: s.d || 5, noSel: true, shot: s, ...l });
    });
    wake(b);
  };
  Object.assign(G, { ups, byId, B, proj, title, titleT, say, esc });

  /* ---------- 生成队列：本机显存一次只跑一个任务 ---------- */
  function enqueue(p, n) { const b = B(p); b.qc += 1; n.st = 'queue'; n.qt = b.qc; n.pct = 0; }
  const modelOf = (n) => {
    if (B().canvasBrief && (n.type === 'text' || n.type === 'board')) return L('本地演示', 'Local demo');
    const cp = S.ui.cv.comp;
    return { video: OD.modelName('video', cp.model.video), image: OD.modelName('image', cp.model.image), char: OD.modelName('image', cp.model.image), audio: OD.modelName('voice', cp.model.voice), music: 'MiniMax-Music3', text: L('助手 · 外部 CLI', 'Assistant · external CLI'), board: L('助手 · 外部 CLI', 'Assistant · external CLI'), style: L('本地分析', 'Local analysis') }[n.type];
  };
  function swapFor(p, n) {
    const sv = S.ui.svc;
    if (n.type === 'music' && sv.music !== 'run') { sv.video = 'idle'; sv.music = 'run'; say(p, 'tool', T('显存不够同时放两个模型：已释放 FastH3 Omni，加载 MiniMax-Music3', 'Not enough VRAM for both: unloaded FastH3 Omni, loaded MiniMax-Music3')); }
    if (n.type === 'video' && sv.video !== 'run') { sv.music = 'idle'; sv.video = 'run'; say(p, 'tool', T('重新加载 FastH3 Omni（已释放音乐模型）', 'Reloaded FastH3 Omni (music model unloaded)')); }
  }
  function finish(p, n) {
    const b = B(p);
    n.vers += 1; n.pct = 100; n.ko = false;
    if (n.type === 'video' && n.adopted) n.st = 'cand'; else { n.st = 'done'; n.adopted = n.vers; }
    if (n.shot && n.type === 'video' && n.st === 'done') { const s = n.shot; s.img = n.img || s.to || s.img; s.st = 'done'; delete s.to; delete s.p; n.img = s.img; n.was = mark(s); }
    if (n.type === 'text') n.text = n.genKind === 'polish' && tx(n.text).trim() ? `${tx(n.text)}\n${L('（已润色：句子更短，语气更轻松）', '(Polished: shorter lines, lighter tone)')}` : b.brief ? OD.drafts.draft(tx(n.prompt) || b.brief) : SCRIPT;
    if (n.type === 'board') {
      n.rows = n.pendingRows || ROWS();
      delete n.pendingRows;
      if (b.brief) {
        const film = OD.homeState().films.find(f => f.board === b);
        if (film) film.stage = T(`已拆成 ${n.rows.length} 镜`, `${n.rows.length} shots planned`);
      }
    }
    if (n.type === 'image') { n.cnt = S.ui.cv.comp.imgN; n.pick = n.cnt === 1 ? 0 : null; }
    const tt = titleT(n); const tn = tt.zh; const te = tt.en;
    say(p, 'tool', n.st === 'cand' ? T(`${tn} 新结果 v${n.vers} 已生成 · 作为候选，当前仍用 v${n.adopted}`, `${te} v${n.vers} ready · kept as a candidate, v${n.adopted} still in use`) : T(`${tn} 已生成${n.type === 'image' && n.cnt > 1 ? ` · ${n.cnt} 张候选，点一张采用` : ''}`, `${te} done${n.type === 'image' && n.cnt > 1 ? ` · ${n.cnt} candidates, click one to adopt` : ''}`));
    if (b.nodes.filter((x) => x.type === 'video').length && b.nodes.filter((x) => x.type === 'video').every((x) => x.st === 'done' || x.st === 'cand') && n.type === 'video' && p === 'blank' && b.built && !b.doneSaid) {
      b.doneSaid = true;
      say(p, 'bot', T('镜头都生成好了，时间线里已经按分镜表的顺序排好。可以点时间线节点的「全屏编辑」检查字幕和导出。', 'All shots are done and placed on the timeline in storyboard order. Open the timeline to check subtitles and export.'));
    }
  }
  function gtick(p) {
    const b = B(p);
    const g = b.nodes.find((n) => n.st === 'gen');
    if (g) { g.pct = Math.min(100, g.pct + SPEED[g.type]); if (g.pct >= 100) finish(p, g); }
    if (!b.nodes.some((n) => n.st === 'gen')) {
      const q = b.nodes.filter((n) => n.st === 'queue').sort((a, c) => a.qt - c.qt)[0];
      if (q) { q.st = 'gen'; q.pct = 0; swapFor(p, q); }
    }
    if (OD.route() === 'canvas' && proj() === p) OD.refresh(true);
    return b.nodes.some((n) => n.st === 'gen' || n.st === 'queue');
  }
  const runQ = (p) => OD.loop(`gq-${p}`, 300, () => gtick(p));

  /* ---------- 节点渲染 ---------- */
  const ov = (n) => (n.st === 'gen'
    ? `<div class="gen-ov"><span class="row" style="gap:6px"><span class="dot run"></span>${L('本地生成中', 'Generating locally')} · ${n.pct}%</span><div class="progress" style="width:70%"><i style="width:${n.pct}%;transition:width .3s"></i></div><span class="dim">${modelOf(n)}</span></div>`
    : n.st === 'queue' ? `<div class="gen-ov" style="background:#141416e6"><span class="dim">${L('排队中 · 本机一次跑一个', 'Queued · one job at a time locally')}</span></div>` : '');
  const ph = (icon, t) => `<div class="gph">${I[icon]}<span>${t}</span></div>`;

  function scriptCell(n, i, compact = false) {
    const label = L(`第 ${i + 1} 镜`, `Shot ${i + 1}`);
    return `<textarea class="${compact ? 'compact-shot' : 'script-shot'}" data-row="${i}" aria-label="${label}" rows="2" style="width:100%;resize:vertical;line-height:1.5;padding:6px 8px;font-size:14px;border-radius:6px;background:#17171b;color:#ececf2;border:1px solid #38383f">${esc(tx(n.rows[i].t))}</textarea>`;
  }
  function scriptTable(n) {
    return `<div class="nbody" style="position:relative">
      <div class="script-scroll" style="max-height:300px;overflow:auto;overscroll-behavior:contain">
        <table class="tbl sb-tbl"><thead><tr><th>#</th><th>${L('分镜文字', 'Shot text')}</th><th style="width:70px">${L('秒数', 'Seconds')}</th></tr></thead>
          <tbody>${n.rows.map((r,i) => `<tr><td>${i + 1}</td><td>${scriptCell(n, i)}</td><td>
            <input type="number" class="script-duration" min="1" max="600" data-row="${i}" aria-label="${L(`第 ${i+1} 镜秒数`, `Shot ${i+1} seconds`)}" value="${r.dur}" style="width:54px;background:#17171b;border-radius:6px;border:1px solid #38383f;padding:6px;color:inherit"></td></tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="row" style="padding:8px 10px;border-top:1px solid var(--line)">
        <button class="btn sm" data-act="grow" data-id="${n.id}">${I.plus}${L('加一镜', 'Add shot')}</button>
        <button class="btn sm" data-act="gbatch" data-id="${n.id}">${I.spark}${L('模拟批量生成', 'Simulate batch')}</button>
        <button class="btn sm" data-act="wf-preview" style="margin-left:auto">${I.eye}${L('预览分镜稿', 'Preview shots')}</button>
      </div></div>`;
  }

  function body(p, n) {
    const b = B(p);
    switch (n.type) {
      case 'text':
        return `<div class="nbody text" style="padding:0;position:relative"><textarea class="gta" ${n.id === b.draftId && b.scriptBoard ? 'style="font-size:14px;height:286px"' : B(p).ideaId ? 'style="font-size:14px"' : ''} id="ta-${n.id}" data-id="${n.id}" placeholder="${L('写剧本、旁白或任何文字；也可以选中后让助手写', 'Write a script or notes, or let the assistant write it')}">${esc(tx(n.text))}</textarea>${ov(n)}</div>`;
      case 'image': {
        let inner;
        if (n.vers && n.cnt > 1) inner = `<div class="ggrid">${Array.from({ length: n.cnt }, (_, k) => `<div class="gpick ${n.pick === k ? 'on' : ''}" data-act="gpick" data-id="${n.id}" data-v="${k}"><div style="position:absolute;inset:0;${hue(k + n.vers)}">${n.art && OD.art ? OD.art.card(n.art, k) : scene((n.sc + k) % 6, { caption: false })}</div>${n.pick === k ? `<span class="badge accent">${L('采用', 'In use')}</span>` : ''}</div>`).join('')}</div>`;
        else if (n.vers) inner = `<div style="position:absolute;inset:0;${n.art ? '' : hue(n.vers)}">${n.art && OD.art ? OD.art.card(n.art, n.pick || 0) : pic(n)}</div>`;
        else inner = ph('image', L('在下方写画面描述，点发送生成', 'Describe the picture below and send'));
        const cap = n.vers && n.cnt > 1 && n.pick == null && n.st === 'done' ? `<div class="cand-bar"><span>${L('4 张候选 · 点一张采用', 'Pick one to adopt')}</span></div>` : '';
        return `<div class="nbody" style="position:relative;aspect-ratio:16/9">${inner}${cap}${ov(n)}</div>`;
      }
      case 'video': {
        if (n.ko && !n.vers) return `<div class="nbody" style="position:relative;aspect-ratio:16/9"><div class="gph" style="color:#f0a3a3">${I.video}<span>${L('没有生成出来', 'Did not generate')}</span>${n.st === 'gen' || n.st === 'queue' ? '' : `<button class="btn sm" data-act="gretry" data-id="${n.id}" style="margin-top:8px">${L('再试一次', 'Try again')}</button>`}</div>${ov(n)}</div>`;
        let inner = n.shot && !n.vers && (n.st === 'gen' || n.st === 'queue') ? '' : ph('video', n.mode === 'cont' ? L('接续：画面和声音从上一段结尾接着生成', 'Continue: picks up from the previous clip') : L('连一张参考图或写提示词，点发送生成', 'Connect a reference or write a prompt, then send'));
        if (n.adopted) inner = `<div style="position:absolute;inset:0;${hue(n.adopted)}">${n.motionSrc && OD.motionThumb ? OD.motionThumb(p, n.motionSrc) : pic(n)}</div><span class="gplay">${I.play}</span><div class="ncap">${n.mode === 'cont' ? `<span class="lock">${L('接续', 'Continue')}</span>` : ''}<span class="lock" style="background:#2a2a2f;color:var(--text-2)">${n.dur || 5}s</span>${n.vers > 1 ? `<span class="lock" style="background:#2a2a2f;color:var(--text-2)">v${n.adopted}/${n.vers}</span>` : ''}</div>`;
        const cand = n.st === 'cand' ? `<div class="cand-bar"><span>${L(`新候选 v${n.vers}`, `New v${n.vers}`)}</span><button data-act="gadopt" data-id="${n.id}">${L('采用', 'Adopt')}</button><button class="ghost" data-act="gkeep" data-id="${n.id}">${L(`保留 v${n.adopted}`, `Keep v${n.adopted}`)}</button></div>` : '';
        return `<div class="nbody" style="position:relative;aspect-ratio:16/9">${inner}${cand}${ov(n)}</div>`;
      }
      case 'audio': case 'music': {
        const live = n.st === 'gen' || n.playing;
        const right = n.st === 'gen' ? `<span class="badge info">${n.pct}%</span>` : n.st === 'queue' ? `<span class="badge">${L('排队', 'Queued')}</span>` : n.vers ? `<span class="dim" style="font-size:11px">${n.type === 'music' ? `00:${String(Math.min(59, n.len || 60)).padStart(2, '0')}` : '00:30'}</span>` : `<span class="badge">${L('未生成', 'Empty')}</span>`;
        const sub = n.type === 'audio' ? `${OD.VOICES()[S.ui.cv.comp.voice][0]} · MOSS-TTS-Nano` : `MiniMax-Music3 · ${L('按需加载', 'on demand')}`;
        return `<div class="nbody" style="padding:10px"><div class="row"><span class="voice" style="padding:0;border:0;background:none"><span class="play" ${n.vers ? `data-act="gplay" data-id="${n.id}"` : ''}>${n.playing ? I.pause : I.play}</span></span><div class="wave ${live ? 'anim' : ''}" style="opacity:${n.vers || live ? 0.85 : 0.25}"></div>${right}</div><div class="dim" style="font-size:10.5px;margin-top:6px">${n.vers ? sub : n.type === 'audio' ? L('在下方写台词、选音色', 'Write lines and pick a voice below') : L('在下方描述风格和时长', 'Describe style and length below')}</div></div>`;
      }
      case 'char': {
        const views = [L('正面', 'Front'), L('侧面', 'Side'), L('背面', 'Back')];
        return `<div class="nbody" style="position:relative"><div class="gslots">${views.map((v, k) => (n.vers ? `<div class="gslot done"><div style="position:absolute;inset:0;filter:hue-rotate(${n.art ? 0 : k * 12}deg)">${n.art === 'presenter' && OD.art ? `<div class="art-card host">${OD.art.presenter(k)}</div>` : scene(5, { caption: false })}</div><span class="lb">${v}</span></div>` : `<div class="gslot">${v}</div>`)).join('')}</div>
          <div class="row" style="padding:0 8px 8px;font-size:10.5px">${n.vers ? `<span class="lock">${I.lock}${L('已锁定 · 下游镜头会引用它', 'Locked · used by downstream shots')}</span>` : `<span class="dim">${L('描述外貌，生成正 / 侧 / 背 3 张定妆图', 'Describe the look; makes front / side / back')}</span>`}</div>${ov(n)}</div>`;
      }
      case 'style': {
        const [nm, cols] = STYLES()[n.preset];
        return `<div class="nbody" style="padding:10px;font-size:11px;position:relative;min-height:70px">${n.vers ? `<div class="row" style="gap:6px;margin-bottom:6px">${cols.map((c) => `<span style="width:18px;height:18px;border-radius:5px;background:${c}"></span>`).join('')}</div><div>${tx(nm)}</div><div class="dim">${L('连到的镜头都按这套色彩和质感生成', 'Connected shots follow this palette and texture')}</div>` : `<div class="dim">${L('选一个预设，或从选中的图片提取', 'Pick a preset or extract from an image')}</div>`}${ov(n)}</div>`;
      }
      case 'board': {
        if (n.id === b.scriptBoard) return scriptTable(n);
        const rows = n.rows || [];
        return `<div class="nbody" style="position:relative">${rows.length ? `<table class="tbl sb-tbl" style="font-size:10.5px"><thead><tr><th>#</th><th>${L('画面', 'Shot')}</th><th>${L('运镜', 'Camera')}</th><th>${L('镜长', 'Len')}</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(tx(r.t))}</td><td class="muted">${tx(r.cam)}</td><td>${r.dur}s</td></tr>`).join('')}</tbody></table>` : `<div class="gph" style="height:90px">${I.table}<span>${L('从上游剧本拆分，或手动加一行', 'Split from an upstream script, or add rows')}</span></div>`}
          <div class="row" style="padding:7px 10px;border-top:1px solid var(--line)"><button class="btn sm" data-act="grow" data-id="${n.id}">${I.plus}${L('加一行', 'Add row')}</button>${rows.length ? `<button class="btn sm primary" data-act="gbatch" data-id="${n.id}">${I.spark}${L(`批量生成 ${rows.length} 镜`, `Generate ${rows.length} shots`)}</button>` : ''}<span class="dim" style="font-size:10.5px">${L('每镜一个视频节点，排队生成', 'One video node per row, queued')}</span></div>${ov(n)}</div>`;
      }
      case 'timeline': {
        const clips = n.clips.map((id) => byId(b, id)).filter(Boolean);
        const total = clips.reduce((s, c) => s + (c.dur || 5), 0);
        const vo = ups(b, n.id).map((id) => byId(b, id)).filter((x) => x && x.type === 'audio' && x.vers);
        const mu = ups(b, n.id).map((id) => byId(b, id)).filter((x) => x && x.type === 'music' && x.vers);
        return `<div class="nbody" style="padding:8px 10px;position:relative">
          <div class="row" style="font-size:11px;margin-bottom:4px"><span class="dim">00:00 / 00:${String(total).padStart(2, '0')}</span><span style="flex:1"></span><a class="btn sm" data-act="go" data-href="#/timeline">${L('全屏编辑', 'Full screen')}</a></div>
          <div class="gtl-track">${clips.length ? clips.map((c, i) => `<div class="gclip ${c.adopted ? '' : 'wait'}" style="flex:${c.dur || 5}">${c.adopted ? `${i + 1}${c.vers > 1 ? ` · v${c.adopted}` : ''}` : L('待生成', 'Pending')}</div>`).join('') : `<div class="gclip wait" style="flex:1">${L('在视频节点上点「加入时间线」，或用「+」连过来', 'Use “Add to timeline” on a video node, or “+” from it')}</div>`}</div>
          <div class="gtl-track">${vo.length ? `<div class="gclip a" style="flex:1">${L('旁白', 'Narration')}</div>` : '<div class="gclip wait" style="flex:1;opacity:.5">&nbsp;</div>'}</div>
          <div class="gtl-track">${mu.length ? '<div class="gclip m" style="flex:1">♪</div>' : '<div class="gclip wait" style="flex:1;opacity:.5">&nbsp;</div>'}</div></div>`;
      }
      case 'motion': return OD.motionCard ? OD.motionCard(p, n) : '';
      default: return '';
    }
  }

  function nodeBar(p, n) {
    const btn = (act, ic, label, extra = '') => `<button data-act="${act}" data-id="${n.id}" ${extra}>${I[ic]}${label}</button>`;
    const out = [];
    if (n.type === 'board') out.push(btn('ggen', 'spark', L('从上游拆分', 'Split from upstream')));
    else if (n.type === 'text') out.push(btn('ggen', 'spark', L('AI 写', 'AI write'), 'data-k="write"'));
    else if (n.type === 'motion') out.push(btn('gmotion', 'motion', L('编辑动效', 'Edit motion')));
    else if (n.type !== 'timeline') out.push(btn('ggen', n.vers ? 'refresh' : 'spark', n.vers ? L('重新生成', 'Regenerate') : L('生成', 'Generate')));
    if (n.type === 'text') out.push(btn('gsplit', 'table', L('拆成分镜表', 'To storyboard')));
    if (n.type === 'image') out.push(btn('gderive', 'video', L('转视频', 'To video')));
    if (n.type === 'video') { out.push(btn('gcont', 'chev', L('接续', 'Continue'))); out.push(btn('gtotl', 'timeline', L('加入时间线', 'Add to timeline'))); }
    if (n.type === 'board' && n.rows.length) out.push(btn('gbatch', 'spark', L('批量生成', 'Generate all')));
    if (n.type === 'timeline') out.push(`<button data-act="go" data-href="#/timeline">${I.timeline}${L('全屏编辑', 'Full screen')}</button>`);
    out.push(btn('gdup', 'layers', L('复制', 'Duplicate')));
    out.push(btn('gdel', 'x', L('删除', 'Delete')));
    return `<div class="node-bar">${out.join('')}</div>`;
  }

  function gnode(p, n) {
    const b = B(p); const ty = TYPES()[n.type]; const sel = b.gsel === n.id;
    if (n.role) return OD.workflow.node(b, n, I[ty.icon]);
    const tag = n.type === 'image' && n.pick != null && n.cnt > 1 ? `<span class="badge" style="height:15px;margin-left:4px">${L(`采用第 ${n.pick + 1} 张`, `using #${n.pick + 1}`)}</span>` : '';
    const plus = DOWN[n.type].length ? `<button class="gplus" id="gp-${n.id}" data-act="gplus" data-id="${n.id}" title="${L('接一个下游节点', 'Add a downstream node')}">${I.plus}</button>` : '';
    return `<div class="node gnode ${sel ? 'sel' : ''} ${n.fresh ? 'born' : ''}" id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${n.id === b.scriptBoard ? 436 : ty.w}px" data-act="gsel" data-id="${n.id}"><div class="nlabel">${I[ty.icon]}${esc(title(n))}${tag}</div>${sel ? nodeBar(p, n) : ''}<div style="position:relative">${body(p, n)}${plus}</div></div>`;
  }
  G.nodes = (p) => B(p).nodes.map((n) => gnode(p, n)).join('');

  /* ---------- 选中节点后的生成面板：按节点类型换内容 ---------- */
  function gcomposer(p) {
    const b = B(p); const n = byId(b, b.gsel); if (!n) return '';
    const cp = S.ui.cv.comp; const ty = TYPES()[n.type];
    const upIds = ups(b, n.id);
    const refChips = upIds.map((id) => `<span class="ref-chip">@${esc(nameOf(b, id))}</span>`).join('');
    const chip = (act, id, inner, extra = '') => `<button class="chip-sel" ${id ? `id="${id}"` : ''} data-act="${act}" ${extra}>${inner}</button>`;
    let chips = ''; let hint = ''; let warn = ''; let phTxt = ''; let cost = L('本地 · 不计费', 'Local · free'); let prompt = true;
    const mode = n.mode || cp.mode;
    switch (n.type) {
      case 'video': {
        chips = chip('g-model', 'cModel', `${I.video}${OD.modelName('video', cp.model.video)}${I.down}`, 'data-k="video"')
          + (n.mode === 'cont' ? `<span class="chip-sel" title="${L('接续节点固定用接续模式', 'Continuation nodes always use Continue')}">${OD.modeName('cont')} ${I.lock}</span>` : chip('c-mode', 'cMode', `${OD.modeName(cp.mode)}${I.down}`))
          + chip('c-ratio', 'cRatio', `${cp.ratio} · ${cp.res}${I.down}`) + chip('g-dur', 'cDur', `${I.clock}${n.dur || cp.dur}s${I.down}`, `data-id="${n.id}"`) + chip('g-at', 'cAt', '@', `data-id="${n.id}"`);
        hint = n.adopted ? L('改完点发送：结果作为新候选，不替换当前版本', 'Send to regenerate: the result is a candidate') : L('上游连过来的节点会自动作为参考', 'Connected upstream nodes are used as references');
        phTxt = L('描述画面、动作和声音…', 'Describe the picture, motion and sound…');
        cost = L('本地 · 不计费 · 约 40 秒', 'Local · free · ~40 s');
        const needRef = mode !== 'cont' && !upIds.some((id) => isVisual(b, id));
        if (needRef) warn = `<div class="gwarn">${I.warn}<span style="flex:1">${S.ui.part === 'ref2va' ? L('当前 Ref2VA 分区不能纯文本生成：至少连一张参考图。', 'Ref2VA cannot do text-only: connect at least one reference image.') : L('素材参考模式至少需要 1 个参考。', 'Reference mode needs at least one reference.')}</span><button class="btn sm primary" data-act="gref" data-id="${n.id}">${I.image}${L('先生成一张参考图', 'Make a reference image first')}</button><button class="btn sm" data-act="go" data-href="#/models">${L('去切换分区', 'Change partition')}</button></div>`;
        break;
      }
      case 'image':
        chips = chip('g-model', 'cModel', `${I.image}${OD.modelName('image', cp.model.image)}${I.down}`, 'data-k="image"') + chip('c-ratio', 'cRatio', `${cp.ratio} · ${cp.res}${I.down}`) + chip('gcount', '', `${L('张数', 'Count')} ${cp.imgN}`) + chip('g-at', 'cAt', '@', `data-id="${n.id}"`);
        hint = L('一次出多张候选，点一张采用；下游只用采用的那张', 'Several candidates; downstream uses the one you adopt');
        phTxt = L('描述画面主体、构图、光线…', 'Describe subject, framing, light…');
        cost = L('本地 · 不计费 · 约 8 秒', 'Local · free · ~8 s');
        break;
      case 'audio':
        chips = chip('g-voice', 'cVoice', `${I.mic}${OD.VOICES()[cp.voice][0]}${I.down}`) + `<span class="chip-sel">MOSS-TTS-Nano</span>`;
        hint = L('配音的实测时长可以回写到分镜表的镜长', 'Measured VO length can re-time the storyboard');
        phTxt = L('写要念的台词…', 'Type the lines to read…');
        cost = L('本地 · 不计费 · 约 5 秒', 'Local · free · ~5 s');
        break;
      case 'music':
        chips = chip('g-model', 'cModel', `${I.music}MiniMax-Music3${I.down}`, 'data-k="music"') + chip('gmlen', '', `${I.clock}${cp.musicLen}s`);
        hint = S.ui.svc.music === 'run' ? L('音乐模型已加载', 'Music model loaded') : L('生成前会先释放视频模型（显存不够同时放两个）', 'The video model unloads first (VRAM cannot hold both)');
        phTxt = L('描述风格、乐器、情绪…', 'Describe genre, instruments, mood…');
        cost = L('本地 · 不计费 · 约 1 分钟', 'Local · free · ~1 min');
        break;
      case 'char':
        chips = chip('g-model', 'cModel', `${I.image}${OD.modelName('image', cp.model.image)}${I.down}`, 'data-k="image"') + `<span class="chip-sel">${L('正 / 侧 / 背 3 张', 'Front / side / back')}</span>`;
        hint = L('生成后自动锁定：发型、服装颜色、比例在下游镜头里保持一致', 'Locked after generation: hair, outfit and proportions stay consistent');
        phTxt = L('描述外貌：发型、脸型、服装…', 'Describe the look: hair, face, outfit…');
        break;
      case 'style':
        chips = STYLES().map(([nm], k) => chip('gstyle', '', `${n.preset === k ? I.check : ''}${tx(nm)}`, `data-id="${n.id}" data-v="${k}"`)).join('');
        hint = L('选预设后点发送，或连一张图片后提取', 'Pick a preset and send, or connect an image to extract');
        phTxt = L('补充要求，比如「颗粒感轻一点」…', 'Extra notes, e.g. “less grain”…');
        break;
      case 'board':
        chips = chip('grow', '', `${I.plus}${L('加一行', 'Add row')}`, `data-id="${n.id}"`) + (n.rows.length ? chip('gbatch', '', `${I.spark}${L(`批量生成 ${n.rows.length} 镜`, `Generate ${n.rows.length} shots`)}`, `data-id="${n.id}"`) : '');
        hint = upIds.length ? L('发送 = 让助手按上游剧本拆成分镜行', 'Send = split the upstream script into rows') : L('没有上游剧本：发送会按下面的描述拆分', 'No upstream script: send splits the text below');
        phTxt = L('补充要求，比如「每镜不超过 8 秒」…', 'Notes, e.g. “max 8 s per shot”…');
        break;
      case 'text':
        prompt = false;
        chips = chip('ggen', '', `${I.spark}${L('AI 写剧本', 'AI write script')}`, `data-id="${n.id}" data-k="write"`) + chip('ggen', '', `${I.wand}${L('润色', 'Polish')}`, `data-id="${n.id}" data-k="polish"`) + chip('gsplit', '', `${I.table}${L('拆成分镜表', 'To storyboard')}`, `data-id="${n.id}"`);
        hint = L('直接在节点里打字；或让助手写', 'Type in the node, or let the assistant write');
        cost = b.canvasBrief ? L('本地演示', 'Local demo') : L('外部 CLI 助手', 'External CLI assistant');
        break;
      case 'timeline':
        prompt = false;
        chips = `<a class="chip-sel" data-act="go" data-href="#/timeline">${I.timeline}${L('全屏编辑', 'Full screen')}</a><a class="chip-sel" data-act="go" data-href="#/timeline">${I.export}${L('导出', 'Export')}</a>`;
        hint = L('只放已采用的版本；顺序是显式排的，不按连线顺序', 'Only adopted versions; order is set explicitly, not by wires');
        cost = '';
        break;
      case 'motion': {
        const r = OD.motionComposer(p, n, upIds);
        chips = r.chips; hint = r.hint; phTxt = r.ph; cost = r.cost;
        break;
      }
      default: break;
    }
    const send = ['text', 'timeline'].includes(n.type) ? '' : `<span class="send" data-act="${n.type === 'motion' ? 'gmotion-gen' : 'ggen'}" data-id="${n.id}" style="cursor:pointer">${I.chev}</span>`;
    return `<div class="composer gcomp" id="composer"><div class="box" style="position:relative">
      <div class="row" style="margin-bottom:6px;font-size:11px"><span class="badge accent">${I[ty.icon]}${esc(title(n))}</span><span class="dim">${hint}</span></div>
      ${warn}
      ${prompt ? `${refChips ? `<div class="gref">${refChips}</div>` : ''}<textarea class="gprompt" id="gPrompt" data-id="${n.id}" placeholder="${phTxt}">${esc(tx(n.prompt))}</textarea>` : ''}
      <div class="bar">${chips}<span class="cost">${cost}</span>${send}</div>
      ${pin('new', L('生成面板跟着节点类型变', 'Panel follows the node type'), L('选中哪个节点，下方就换成它的生成面板：视频有模型、模式、比例、时长；图片有张数；配音有音色；配乐会提示先释放视频模型。上游连过来的节点自动作为 @ 参考。', 'The panel switches with the selected node type; upstream nodes become @ references automatically.'), 'right:-10px;top:-10px')}
    </div></div>`;
  }
  G.composer = gcomposer;

  /* ---------- 共用的工具栏、底栏 ---------- */
  G.toolrail = (p) => `<div class="toolrail" style="position:absolute">
      ${[['text', 'text', L('文本', 'Text')], ['image', 'image', L('图片', 'Image')], ['video', 'video', L('视频', 'Video')], ['audio', 'mic', L('配音', 'Voice-over')], ['music', 'music', L('配乐', 'Music')], ['timeline', 'timeline', L('时间线', 'Timeline')]].map(([k, ic, t]) => `<button class="icon-btn" title="${t}" data-act="gadd" data-k="${k}">${I[ic]}</button>`).join('')}
      <hr>
      <button class="icon-btn new" id="tr-board" title="${L('分镜表', 'Storyboard')}" data-act="${p === 'demo' ? 'new-node' : 'gadd'}" data-k="board">${I.table}</button>
      <button class="icon-btn new" id="tr-char" title="${L('角色卡', 'Character')}" data-act="${p === 'demo' ? 'new-node' : 'gadd'}" data-k="char">${I.user}</button>
      <button class="icon-btn new" id="tr-style" title="${L('风格锁定', 'Style lock')}" data-act="${p === 'demo' ? 'new-node' : 'gadd'}" data-k="style">${I.palette}</button>
      <button class="icon-btn" title="${L('动效动画', 'Motion')}" data-act="gadd" data-k="motion">${I.motion}</button>
      <hr>
      <button class="icon-btn" id="trFolder" title="${L('本地文件夹', 'Local folder')}" data-act="gfiles" data-k="folder">${I.folder}</button><button class="icon-btn" id="trUpload" title="${L('上传素材', 'Upload')}" data-act="gfiles" data-k="upload">${I.upload}</button>
      ${pin('new', L('点一下就在画布上放节点', 'Click to place a node'), L('上面 6 个是现有节点类型，下面带紫点的是新增的分镜表、角色卡、风格锁定；Motion 放一个现有的「动效动画」节点（src/canvas/motion），双击或「编辑动效」进入动效编辑器：左侧 AI 导演对话（阶段条沿用配方 motion-director 的五步）、中间 HTML 舞台、右侧图层与主题、下方多轨时间线，「输出视频到画布」把成片作为视频节点放回来。点一下就在视野中央放一个真实节点并选中，下方换成它的生成面板；文件夹和上传会把素材登记成项目资产再放上画布。', 'Each button places a real node at the view centre and selects it. Motion places the existing motion node; double-click opens the motion editor (AI director chat, HTML stage, layers, timeline) and “Export video to canvas” returns a video node. Folder/upload register an asset first.'), 'right:-12px;top:-8px')}
    </div>`;
  G.foot = (p) => {
    const v = B(p).view;
    return `<div class="canvas-foot"><div class="group"><button class="icon-btn">${I.gear}</button></div><div class="group"><button class="icon-btn" data-act="gzoom" data-v="-1" title="${L('缩小', 'Zoom out')}">−</button><span id="zoomPct" data-act="gfit" title="${L('适应画布', 'Fit to content')}">${v ? Math.round(v.z * 100) : 100}%</span><button class="icon-btn" data-act="gzoom" data-v="1" title="${L('放大', 'Zoom in')}">+</button><button class="icon-btn" data-act="gfit" title="${L('适应画布', 'Fit to content')}">${I.map}</button></div><div class="group"><button class="icon-btn" data-act="toast" data-msg="${L('撤销只回滚工程内容；已经提交的生成任务和已产生的结果不会被撤回', 'Undo only rolls back project content; submitted jobs and results stay')}">${I.undo}</button><button class="icon-btn">${I.redo}</button></div>
      <div class="group dim" style="padding:0 8px;font-size:11px">${L('拖空白处平移 · ⌘/Ctrl + 滚轮缩放 · Delete 删除', 'Drag background to pan · ⌘/Ctrl + wheel to zoom · Delete removes')}</div></div>`;
  };

  /* ---------- 视图：平移、缩放、适应内容 ---------- */
  const AV = (main) => {
    const host = main.querySelector('#stageHost');
    const comp = main.querySelector('#composer');
    const bottom = comp ? host.clientHeight - comp.offsetTop + 12 : 64;
    return { host, l: 70, t: 58, w: host.clientWidth - 90, h: host.clientHeight - 58 - bottom };
  };
  function fit(main, p, full = false) {
    const b = B(p); const a = AV(main);
    if (!full && b.workflow && !b.gsel && OD.workflow.frame(b, a)) return;
    const els = [...main.querySelectorAll('#stage > .node')];
    if (!els.length) { b.view = { x: a.l + 20, y: a.t + 20, z: 1 }; return; }
    let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
    els.forEach((el) => { x0 = Math.min(x0, el.offsetLeft); y0 = Math.min(y0, el.offsetTop - 44); x1 = Math.max(x1, el.offsetLeft + el.offsetWidth + 16); y1 = Math.max(y1, el.offsetTop + el.offsetHeight); });
    const z = Math.max(0.3, Math.min(a.w / (x1 - x0), a.h / (y1 - y0), p === 'blank' ? 1.1 : 1));
    b.view = { x: a.l + (a.w - (x1 - x0) * z) / 2 - x0 * z, y: a.t + (a.h - (y1 - y0) * z) / 2 - y0 * z, z };
  }
  function apply(main, p) {
    const v = B(p).view; const st = main.querySelector('#stage');
    if (!st || !v) return;
    st.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.z})`;
    const cvEl = main.querySelector('.canvas');
    if (cvEl) { cvEl.style.backgroundPosition = `${v.x}px ${v.y}px`; cvEl.style.backgroundSize = `${22 * v.z}px ${22 * v.z}px`; }
    const zp = main.querySelector('#zoomPct'); if (zp) zp.textContent = `${Math.round(v.z * 100)}%`;
  }
  function drawWires(p) {
    const svg = document.getElementById('gwires'); if (!svg) return;
    const b = B(p);
    svg.innerHTML = b.wires.map(([a, c]) => {
      const A = document.getElementById(a); const C = document.getElementById(c);
      if (!A || !C) return '';
      const x1 = A.offsetLeft + A.offsetWidth; const y1 = A.offsetTop + 10 + A.offsetHeight / 2;
      const x2 = C.offsetLeft; const y2 = C.offsetTop + 10 + C.offsetHeight / 2;
      if (b.workflow && A.offsetLeft === C.offsetLeft) {
        const x = A.offsetLeft + A.offsetWidth / 2, start = A.offsetTop + A.offsetHeight;
        return `<path d="M${x} ${start} V ${C.offsetTop + C.querySelector('.nbody').offsetTop}"/><circle cx="${x}" cy="${C.offsetTop + C.querySelector('.nbody').offsetTop}" r="3" fill="#9584bc"/>`;
      }
      const k = Math.max(28, Math.abs(x2 - x1) / 2);
      const tn = byId(b, c); const hot = tn && (tn.st === 'gen');
      return `<path class="${hot ? 'hot' : ''}" d="M${x1} ${y1} C ${x1 + k} ${y1}, ${x2 - k} ${y2}, ${x2} ${y2}"/><circle cx="${x2}" cy="${y2}" r="3" fill="#6b6578"/>`;
    }).join('');
  }
  function ensureVisible(main, p, id) {
    const el = main.querySelector(`#${id}`); const b = B(p); if (!el || !b.view) return;
    const a = AV(main); const v = b.view;
    const sx = el.offsetLeft * v.z + v.x; const sy = el.offsetTop * v.z + v.y; const sw = el.offsetWidth * v.z; const sh = el.offsetHeight * v.z;
    if (sx < a.l || sy < a.t || sx + sw > a.l + a.w || sy + sh > a.t + a.h) {
      v.x = a.l + a.w / 2 - (el.offsetLeft + el.offsetWidth / 2) * v.z;
      v.y = a.t + Math.max(40, a.h / 2 - sh / 2) - el.offsetTop * v.z;
    }
  }

  /* 拖动中不整页刷新，松手后补一次 */
  const origRefresh = OD.refresh;
  OD.refresh = (soft) => { if (soft && OD._gdrag) { OD._gdirty = true; return; } origRefresh(soft); };
  window.addEventListener('click', (e) => { if (OD._gsup) { e.stopPropagation(); e.preventDefault(); OD._gsup = false; } }, true);
  window.addEventListener('keydown', (e) => {
    if (OD.route() !== 'canvas' || !/Delete|Backspace/.test(e.key)) return;
    const a = document.activeElement; if (a && /TEXTAREA|INPUT/.test(a.tagName)) return;
    const b = B(); if (b.gsel) { delNode('', b.gsel); }
  });

  G.after = function (main, p) {
    const b = B(p);
    const host = main.querySelector('#stageHost');
    if (!b.view || b.fitNext) { fit(main, p); b.fitNext = false; }
    if (b.focus) { ensureVisible(main, p, b.focus); b.focus = null; }
    apply(main, p); drawWires(p);
    b.nodes.forEach((n) => { n.fresh = false; });
    const board = byId(b, b.scriptBoard);
    if (board) {
      main.querySelectorAll('.script-shot,.compact-shot').forEach(field => field.addEventListener('input', () => {
        const i = Number(field.dataset.row);
        board.rows[i].t = T(field.value, field.value);
        board.edited = true;
        const other = main.querySelector(`.${field.matches('.script-shot') ? 'compact-shot' : 'script-shot'}[data-row="${i}"]`);
        if (other) other.value = field.value;
      }));
      main.querySelectorAll('.script-duration').forEach(input => {
        const row = board.rows[Number(input.dataset.row)];
        input.addEventListener('input', () => {
          if (!input.value || !input.validity.valid) return;
          row.dur = Number(input.value);
          board.edited = true;
        });
        input.addEventListener('change', () => { input.value = row.dur; });
      });
    }
    const editors = main.querySelectorAll('.gta');
    // HTML discards the first line break immediately following a textarea tag.
    // Restore it when a pasted screenplay begins with blank lines.
    if (b.scriptBoard) editors.forEach(field => {
      if (field.dataset.id === b.draftId) field.value = tx(byId(b, b.draftId)?.text);
    });
    editors.forEach(t => t.addEventListener('input', () => {
      const n = byId(b, t.dataset.id);
      if (!n) return;
      n.text = t.value;
      if (n.id === b.draftId || n.id === b.ideaId) editors.forEach(other => {
        if (other !== t && other.dataset.id === n.id) other.value = t.value;
      });
    }));
    const gp = main.querySelector('#gPrompt');
    if (gp) gp.addEventListener('input', () => { const n = byId(b, gp.dataset.id); if (n) n.prompt = gp.value; });
    if (b.refocus) { const el = main.querySelector(`#${b.refocus}`); b.refocus = null; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }

    host.addEventListener('wheel', (e) => {
      if (e.target.closest('textarea, .script-scroll')) return;
      e.preventDefault();
      const v = b.view; const r = host.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const mx = e.clientX - r.left; const my = e.clientY - r.top;
        const z2 = Math.max(0.25, Math.min(2, v.z * Math.exp(-e.deltaY * 0.0025)));
        v.x = mx - (mx - v.x) * (z2 / v.z); v.y = my - (my - v.y) * (z2 / v.z); v.z = z2;
      } else { v.x -= e.deltaX; v.y -= e.deltaY; }
      apply(main, p);
    }, { passive: false });

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const t = e.target;
      const gn = t.closest('.gnode');
      const blocked = t.closest('button, a, textarea, input, audio, video, .pin, .gplus, .node-bar, [data-act]:not(.gnode):not(tr)');
      let mode = null;
      if (gn && !blocked) mode = 'node';
      else if (!t.closest('.node, .pin, button, a, textarea')) mode = 'pan';
      if (!mode) return;
      const sx = e.clientX; const sy = e.clientY; const v = b.view;
      const n = mode === 'node' ? byId(b, gn.id) : null;
      const ox = n ? n.x : v.x; const oy = n ? n.y : v.y;
      let moved = false;
      const mv = (ev) => {
        const dx = ev.clientX - sx; const dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        if (!moved) { moved = true; OD._gdrag = true; host.classList.add(mode === 'pan' ? 'panning' : 'dragging'); }
        if (n) { n.x = Math.round(ox + dx / v.z); n.y = Math.round(oy + dy / v.z); gn.style.left = `${n.x}px`; gn.style.top = `${n.y}px`; drawWires(p); } else { v.x = ox + dx; v.y = oy + dy; apply(main, p); }
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
        host.classList.remove('panning', 'dragging');
        OD._gdrag = false;
        if (moved) { OD._gsup = true; setTimeout(() => { OD._gsup = false; }, 0); if (OD._gdirty) { OD._gdirty = false; OD.refresh(true); } }
        else if (mode === 'pan' && b.gsel) { b.gsel = null; OD.refresh(); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    });
    if (b.nodes.some((n) => n.st === 'gen' || n.st === 'queue')) runQ(p);
  };

  /* ---------- 动作 ---------- */
  const node = (el) => byId(B(), el.dataset.id);
  OD.acts.gsel = (el, e) => {
    const b = B(); const id = el.dataset.id;
    if (b.scriptBoard && e?.target.closest('textarea,input,.script-scroll')) return;
    if (b.gsel === id) return;
    b.gsel = id;
    if (e && e.target && e.target.tagName === 'TEXTAREA') b.refocus = e.target.id;
    OD.refresh();
  };
  OD.acts.gadd = (el) => {
    const p = proj(); const k = el.dataset.k; const b = B(p);
    // Keep the first few notes side by side while the creator compares ideas.
    // Leave manual zoom, large boards and explicit drop positions alone.
    const notes = k === 'text' && p === 'blank' && !b.workflow && !b.drafted
      && b.view?.z >= 0.95 && b.view.z <= 1.1 && b.nodes.length > 0
      && b.nodes.length < 3 && b.nodes.every(item => item.type === 'text');
    let pos;
    if (notes) {
      const a = AV(document.getElementById('main'));
      const right = Math.max(...b.nodes.map(item => item.x)) + TYPES().text.w + 48;
      const span = right + TYPES().text.w + 16 - Math.min(...b.nodes.map(item => item.x));
      if (a.w >= span * 0.8 && Math.max(...b.nodes.map(item => item.y)) - Math.min(...b.nodes.map(item => item.y)) < 200) {
        pos = [right, b.nodes[0].y];
        b.fitNext = true;
      }
    }
    const n = addNode(p, k, { pos });
    if (k === 'text') b.refocus = `ta-${n.id}`;
    OD.closePop(true); OD.refresh();
  };
  OD.acts.gplus = (el) => {
    const b = B(); const n = node(el);
    OD.pop(el, `<div class="pop-sec">${L('接一个下游节点', 'Add downstream')}</div>${DOWN[n.type].map((k) => `<div class="pop-item" data-act="gaddfrom" data-id="${n.id}" data-k="${k}"><span class="pi-ico">${I[TYPES()[k].icon]}</span><div style="flex:1"><b>${TYPES()[k].name}</b><div class="dim">${{ 'video:video': L('接续：从这段结尾接着生成', 'Continue from the end of this clip'), 'video:timeline': L('加入时间线，排在最后', 'Append to the timeline'), 'text:board': L('按段落拆成分镜行', 'Split into storyboard rows'), 'board:video': L('按每一行建一个视频节点', 'One video node per row'), 'image:video': L('这张图作为参考', 'Use this image as reference'), 'image:char': L('从这张图建角色卡', 'Build a character from it') }[`${n.type}:${k}`] || L(`引用「${title(n)}」`, `References “${title(n)}”`)}</div></div></div>`).join('')}<div class="pop-foot"><span class="dim">${L('连线只表示引用；不会自动执行上下游，也不决定拼接顺序', 'Wires mean reference only; they do not run jobs or set clip order')}</span></div>`, { w: 300 });
    return b;
  };
  OD.acts.gaddfrom = (el) => {
    const p = proj(); const b = B(p); const src = node(el); const k = el.dataset.k;
    OD.closePop(true);
    if (src.type === 'video' && k === 'video') return contFrom(p, src.id, src.sc);
    if (k === 'timeline' && src.type === 'video') return toTimeline(p, src);
    if (src.type === 'board' && k === 'video') return batch(p, src, false);
    if (src.type === 'text' && k === 'board') return split(p, src);
    const n = addNode(p, k, { from: src.id, sc: src.sc, prompt: src.type === 'text' ? '' : '' });
    if (k === 'timeline' && ['audio', 'music'].includes(src.type)) n.clips = [];
    OD.refresh(); return b;
  };
  function contFrom(p, fromId, sc) {
    const b = B(p);
    const n = addNode(p, 'video', { from: fromId, mode: 'cont', sc: sc == null ? 0 : sc, title: T(`接续 · ${nameT(b, fromId).zh}`, `Continue · ${nameT(b, fromId).en}`) });
    say(p, 'cmd', `opendirector node create --type video --from ${fromId} --mode continue`);
    OD.refresh(); return n;
  }
  OD.acts.gcont = (el) => { const p = proj(); const id = el.dataset.id; const src = byId(B(p), id); OD.closePop(true); contFrom(p, id, src ? src.sc : Number(id.slice(5)) - 1); };
  function toTimeline(p, src) {
    const b = B(p);
    let tl = b.nodes.find((n) => n.type === 'timeline');
    if (!tl) tl = addNode(p, 'timeline', { from: src.id, noSel: true });
    else if (!b.wires.some(([a, c]) => a === src.id && c === tl.id)) b.wires.push([src.id, tl.id]);
    if (!tl.clips.includes(src.id)) tl.clips.push(src.id);
    b.gsel = tl.id; b.focus = tl.id;
    say(p, 'cmd', `opendirector timeline append --clip ${src.id} --position end`);
    OD.refresh();
  }
  OD.acts.gtotl = (el) => toTimeline(proj(), node(el));
  OD.acts.gderive = (el) => { const p = proj(); const src = node(el); addNode(p, 'video', { from: src.id, sc: src.pick != null ? (src.sc + src.pick) % 6 : src.sc, prompt: T('让画面动起来：镜头缓慢推进', 'Bring it to life: slow push in') }); OD.refresh(); };
  function resplitScript(b) {
    const source = byId(b, b.draftId);
    if (!source || !tx(source.text).trim()) return OD.toast(L('请先填写原剧本。', 'Enter the script first.'));
    const previous = byId(b, b.scriptBoard);
    const apply = () => {
      OD.closeModal();
      const board = previous || addNode('blank', 'board', { from: source.id, noSel: true, title: T('分镜表', 'Storyboard'), st: 'done', vers: 1, adopted: 1 });
      b.scriptBoard = board.id;
      b.brief = tx(source.text);
      board.rows = OD.drafts.scriptRows(b.brief);
      board.edited = false;
      b.gsel = b.focus = null;
      b.fitNext = true;
      const f = OD.homeState().films.find(f => f.board === b);
      if (f) f.stage = T(`已拆成 ${board.rows.length} 镜`, `${board.rows.length} shots planned`);
      say('blank', 'tool', T(`已按当前剧本重新拆成 ${board.rows.length} 镜`, `Split the current script into ${board.rows.length} shots`));
      OD.refresh();
    };
    if (!previous?.edited) return apply();
    const modal = OD.modal(L('按当前剧本重新拆镜？', 'Split the current script again?'),
      `<p>${L('当前分镜表中手动编辑的内容将被替换。', 'This will replace your manual storyboard edits.')}</p>
       <div class="mbtn"><button class="btn" data-act="close">${L('保留修改','Keep edits')}</button><button class="btn primary" id="scriptReplace">${L('重新拆镜','Split again')}</button></div>`);
    modal.querySelector('#scriptReplace').onclick = apply;
  }
  function split(p, src, instruction = '') {
    if (B(p).scriptBoard && B(p).draftId === src.id) return resplitScript(B(p));
    const n = addNode(p, 'board', { from: src.id });
    if (src.id === B(p).ideaId) B(p).brief = tx(src.text);
    if (B(p).brief) {
      n.pendingRows = OD.drafts.storyboard(tx(src.text), B(p).brief, instruction);
      B(p).fitNext = true;
      B(p).focus = null;
      // Keep the full storyboard readable until the user selects a node.
      if (B(p).ideaId) B(p).gsel = null;
    }
    n.genKind = 'split'; enqueue(p, n);
    if (!B(p).brief) say(p, 'cmd', `opendirector storyboard create --from ${src.id} --split paragraphs`);
    OD.refresh(); runQ(p); return n;
  }
  OD.acts.gsplit = (el) => { const p = proj(); const src = node(el); if (!tx(src.text).trim()) { OD.toast(L('剧本还是空的：先打字或点「AI 写剧本」', 'The script is empty: type or use AI write first')); return; } split(p, src); };
  function batch(p, bd, queue = true) {
    const b = B(p);
    if (!bd.rows.length) { OD.toast(L('先填分镜行', 'Add storyboard rows first')); return; }
    const vids = [];
    let y = bd.y;
    bd.rows.forEach((r, i) => {
      const ex = b.wires.find(([a, c]) => a === bd.id && byId(b, c) && byId(b, c).row === i);
      if (ex) { vids.push(byId(b, ex[1])); return; }
      const v = addNode(p, 'video', { from: bd.id, pos: [bd.x + 380 + 90, y], prompt: r.t, title: b.brief ? T(`镜头 ${i + 1}`, `Shot ${i + 1}`) : T(`镜头 ${i + 1} · ${r.t.zh}`, `Shot ${i + 1} · ${r.t.en}`), sc: r.sc == null ? i % 6 : r.sc, dur: r.dur, row: i, noSel: true });
      y = v.y + 200; vids.push(v);
    });
    const ch = b.nodes.find((n) => n.type === 'char' && n.vers);
    if (ch) vids.forEach((v) => { if (!b.wires.some(([a, c]) => a === ch.id && c === v.id)) b.wires.push([ch.id, v.id]); });
    let tl = b.nodes.find((n) => n.type === 'timeline');
    if (!tl) tl = addNode(p, 'timeline', { pos: [bd.x + 380 + 90 + 280 + 90, bd.y + 120], noSel: true });
    vids.forEach((v) => { if (!tl.clips.includes(v.id)) tl.clips.push(v.id); if (!b.wires.some(([a, c]) => a === v.id && c === tl.id)) b.wires.push([v.id, tl.id]); });
    if (queue) vids.forEach((v) => { if (v.st === 'idle') enqueue(p, v); });
    say(p, 'cmd', `opendirector video create --from ${bd.id} --per-row --count ${vids.length}${queue ? '' : ' --no-submit'}`);
    if (queue) say(p, 'tool', T(`已建 ${vids.length} 个视频节点并排队；时间线按分镜表的顺序放好了`, `Created ${vids.length} video nodes and queued them; the timeline follows storyboard order`));
    b.gsel = bd.id; b.fitNext = true;
    OD.refresh(); runQ(p);
  }
  OD.acts.gbatch = (el) => batch(proj(), node(el));
  OD.acts.grow = (el) => {
    const n = node(el);
    if (n.id === B().scriptBoard) {
      n.rows.push({t: T('',''), cam: T('未指定','Unspecified'), dur: 5, sc: n.rows.length % 6});
      n.edited = true;
      OD.refresh();
      document.querySelector('.script-scroll tr:last-child .script-shot')?.focus();
      return;
    }
    n.rows.push({ t: T('新的一镜', 'New shot'), cam: T('固定', 'Static'), dur: 5, sc: n.rows.length % 6 }); OD.refresh(); };

  OD.acts.ggen = (el) => {
    const p = proj(); const b = B(p); const n = node(el);
    if (!n) return;
    const gp = document.getElementById('gPrompt'); if (gp && gp.dataset.id === n.id && gp.value !== tx(n.prompt)) n.prompt = gp.value;
    if (n.st === 'gen' || n.st === 'queue') { OD.toast(L('这个节点已经在队列里', 'This node is already queued')); return; }
    if (n.type === 'video' && (n.mode || S.ui.cv.comp.mode) !== 'cont' && !ups(b, n.id).some((id) => isVisual(b, id))) { OD.toast(L('还缺参考图：见生成面板里的提示', 'A reference is missing: see the panel')); return; }
    if (n.type === 'style' && n.vers) { n.vers = 0; }
    if (n.id === b.scriptBoard) return resplitScript(b);
    if (n.type === 'board' && b.brief) {
      const source = ups(b, n.id).map(id => byId(b, id)).find(node => node?.type === 'text');
      n.pendingRows = OD.drafts.storyboard(tx(source?.text || n.prompt || b.brief), b.brief, tx(n.prompt));
    }
    n.genKind = el.dataset.k || 'gen';
    enqueue(p, n);
    const cmd = { text: 'assistant write', board: 'storyboard split', image: 'image create', char: 'character create --views 3', audio: 'voice create', music: 'music create', video: 'video create', style: 'style lock' }[n.type];
    say(p, 'cmd', `opendirector ${cmd} --node ${n.id}${n.type === 'video' && n.vers ? ' --as-candidate' : ''}`);
    OD.closePop(true); OD.refresh(); runQ(p);
  };
  /* 在画布上回答“用哪张图”，再生成这一镜 */
  OD.redoShot = (i, img) => {
    const b = B('blank'); const n = b.nodes.find((x) => x.shot && x.title && x.title.zh === `镜头 ${i + 1}`); if (!n) return;
    const m = b.msgs.find((x) => x.k === 'pick' && !x.done); if (m) m.done = true;
    Object.assign(n, { type: 'video', img, sk: false, vers: 0, adopted: 0 });
    say('blank', 'bot', T(`好，就用这张。正在生成第 ${i + 1} 镜。`, `Got it. Generating shot ${i + 1} with that picture.`));
    enqueue('blank', n); OD.refresh(true); runQ('blank');
  };
  OD.acts.gretry = (el) => {
    const p = proj(); const n = node(el); if (!n || n.st === 'gen' || n.st === 'queue') return;
    if (n.shot) { n.shot.to = n.shot.img; n.shot.img = null; n.shot.st = 'wait'; }
    enqueue(p, n); OD.refresh(); runQ(p);
  };
  OD.acts.gref = (el) => {
    const p = proj(); const b = B(p); const v = node(el);
    const gp = document.getElementById('gPrompt'); if (gp && gp.value !== tx(v.prompt)) v.prompt = gp.value;
    const img = addNode(p, 'image', { pos: [v.x - 330, v.y], sc: v.sc, prompt: tx(v.prompt) ? v.prompt : T('参考画面', 'Reference frame'), noSel: true });
    b.wires.push([img.id, v.id]);
    S.ui.cv.comp.imgN = 1;
    enqueue(p, img); enqueue(p, v);
    say(p, 'cmd', `opendirector image create --node ${img.id} && opendirector reference add --target ${v.id} --source ${img.id} --pin-version`);
    say(p, 'tool', T('先生成参考图，再用它生成视频；两个任务按顺序排队', 'Reference image first, then the video; both queued in order'));
    b.focus = img.id; OD.refresh(); runQ(p);
  };
  OD.acts.gpick = (el) => { const n = node(el); n.pick = Number(el.dataset.v); const t = titleT(n); say(proj(), 'tool', T(`${t.zh} 采用第 ${n.pick + 1} 张；下游节点会用这张`, `${t.en}: adopted #${n.pick + 1}; downstream uses it`)); OD.refresh(); };
  OD.acts.gadopt = (el) => { const n = node(el); n.adopted = n.vers; n.st = 'done'; const t = titleT(n); say(proj(), 'tool', T(`采用 ${t.zh} 的 v${n.vers}，时间线已同步`, `Adopted ${t.en} v${n.vers}; timeline updated`)); OD.refresh(); };
  OD.acts.gkeep = (el) => { const n = node(el); n.st = 'done'; OD.refresh(); };
  OD.acts.gplay = (el) => { const n = node(el); n.playing = !n.playing; OD.refresh(); };
  OD.acts.gstyle = (el) => { const n = node(el); n.preset = Number(el.dataset.v); if (n.vers) n.vers += 0; OD.refresh(); };
  OD.acts.gcount = () => { const cp = S.ui.cv.comp; cp.imgN = { 1: 2, 2: 4, 4: 1 }[cp.imgN]; OD.refresh(); };
  OD.acts.gmlen = () => { const cp = S.ui.cv.comp; cp.musicLen = { 30: 60, 60: 90, 90: 120, 120: 30 }[cp.musicLen] || 60; OD.refresh(); };
  OD.acts['g-model'] = (el) => OD.modelMenu(el, 'comp', el.dataset.k);
  OD.acts['g-voice'] = (el) => OD.voiceMenu(el, 'comp');
  OD.acts['g-dur'] = (el) => {
    const n = node(el);
    OD.pop(el, `<div class="pop-sec">${L('单段时长 · 4–15 秒', 'Clip length · 4–15 s')}</div><div class="dur-grid">${Array.from({ length: 12 }, (_, i) => i + 4).map((d) => `<button class="${(n.dur || 5) === d ? 'on' : ''}" data-act="gdurset" data-id="${n.id}" data-v="${d}">${d}s</button>`).join('')}</div><div class="pop-foot"><span class="dim">${L(`帧数按 17n+5 对齐：${n.dur || 5} 秒 → ${OD.frames(n.dur || 5)[0]} 帧`, `Frames align to 17n+5: ${n.dur || 5} s → ${OD.frames(n.dur || 5)[0]} frames`)}</span></div>`, { w: 300 });
  };
  OD.acts.gdurset = (el) => { node(el).dur = Number(el.dataset.v); OD.closePop(true); OD.refresh(); };
  OD.acts['g-at'] = (el) => {
    const b = B(); const n = node(el);
    const cands = b.nodes.filter((x) => x.id !== n.id && ['image', 'char', 'video', 'style', 'audio'].includes(x.type) && !ups(b, n.id).includes(x.id));
    OD.pop(el, `<div class="pop-sec">${L('画布上的节点', 'Nodes on this canvas')}</div>${cands.length ? cands.map((x) => `<div class="pop-item" data-act="glink" data-id="${n.id}" data-v="${x.id}"><span class="pi-ico">${I[TYPES()[x.type].icon]}</span><div style="flex:1"><b>${esc(title(x))}</b><div class="dim">${x.vers ? L('已生成', 'Generated') : L('未生成', 'Empty')}</div></div></div>`).join('') : `<div class="dim" style="padding:8px">${L('还没有可引用的节点', 'Nothing to reference yet')}</div>`}<div class="pop-foot"><span class="dim">${L('@ 一个节点 = 画一条引用线', '@ a node = draw a reference wire')}</span></div>`, { w: 280 });
  };
  OD.acts.glink = (el) => { const b = B(); b.wires.push([el.dataset.v, el.dataset.id]); OD.closePop(true); OD.refresh(); };

  function delNode(_, id) {
    const p = proj(); const b = B(p); const n = byId(b, id); if (!n) return;
    if (n.st === 'gen') { OD.toast(L('正在生成的节点不能直接删：先在助手里「取消已提交任务」', 'Cannot delete while generating: cancel the job first')); return; }
    b.nodes = b.nodes.filter((x) => x.id !== id);
    b.wires = b.wires.filter(([a, c]) => a !== id && c !== id);
    b.nodes.forEach((x) => { if (x.clips) x.clips = x.clips.filter((c) => c !== id); });
    b.gsel = null;
    OD.toast(L(`已删除「${title(n)}」· 素材和生成记录仍保留在项目里`, `Deleted “${title(n)}” · its assets and job history stay in the project`));
    OD.refresh();
  }
  OD.acts.gdel = (el) => delNode(null, el.dataset.id);
  OD.acts.gdup = (el) => { const p = proj(); const n = node(el); const c = addNode(p, n.type, { ...JSON.parse(JSON.stringify(n)), id: undefined, pos: [n.x + 30, n.y + 30], exact: true, st: n.st === 'gen' || n.st === 'queue' ? 'idle' : n.st, title: T(`${titleT(n).zh} 副本`, `${titleT(n).en} copy`) }); c.id = `n${B(p).seq}`; OD.refresh(); };

  OD.acts.gzoom = (el) => {
    const p = proj(); const b = B(p); const main = document.getElementById('main'); const a = AV(main); const v = b.view;
    const z2 = Math.max(0.25, Math.min(2, v.z * (Number(el.dataset.v) > 0 ? 1.2 : 1 / 1.2)));
    const cx = a.l + a.w / 2; const cy = a.t + a.h / 2;
    v.x = cx - (cx - v.x) * (z2 / v.z); v.y = cy - (cy - v.y) * (z2 / v.z); v.z = z2;
    apply(main, p);
  };
  OD.acts.gfit = () => { const p = proj(); const main = document.getElementById('main'); fit(main, p, true); apply(main, p); };

  OD.acts.gfiles = (el) => {
    if (proj() === 'blank') return OD.workflow.choose(B(), null, el.dataset.k === 'folder');
    OD.pop(el, `<div class="pop-sec">${el.dataset.k === 'folder' ? L('本地文件夹 · ~/Movies/rainbow', 'Local folder · ~/Movies/rainbow') : L('上传（模拟系统文件选择器）', 'Upload (simulated file picker)')}</div>${FILES().map(([k, nm, sc], i) => `<div class="pop-item" data-act="gfile" data-v="${i}">${k === 'audio' ? `<span class="pi-ico">${I.mic}</span>` : `<span class="pi-thumb">${scene(sc, { caption: false })}</span>`}<div style="flex:1"><b>${tx(nm)}</b><div class="dim">${TYPES()[k].name}</div></div></div>`).join('')}<div class="pop-foot"><span class="dim">${L('先登记成项目素材（带指纹），再放上画布；不依赖原路径', 'Registered as a project asset (fingerprinted) first; the original path is not needed')}</span></div>`, { w: 300, right: false });
  };
  OD.acts.gfile = (el) => {
    const p = proj(); const [k, nm, sc] = FILES()[Number(el.dataset.v)];
    const n = addNode(p, k, { title: nm, sc, st: 'done', vers: 1, adopted: 1, cnt: 1, pick: 0, dur: 6 });
    say(p, 'cmd', T(`opendirector asset import "${nm.zh}" --place-on-canvas --node ${n.id}`, `opendirector asset import "${nm.en}" --place-on-canvas --node ${n.id}`));
    OD.closePop(true); OD.refresh();
  };

  /* 示例画布「新建分镜表 / 角色卡 / 风格锁定」的各个入口 */
  OD.acts.gnewk = (el) => {
    const p = proj(); const v = el.dataset.v; OD.closePop(true);
    const sel = S.ui.cv.sel;
    const map = {
      'board-split': () => { const n = addNode(p, 'board', { from: 'fx-script', title: T('分镜表 · 从剧本拆分', 'Storyboard · from script') }); n.genKind = 'split'; enqueue(p, n); },
      'board-blank': () => addNode(p, 'board'),
      'board-import': () => addNode(p, 'board', { rows: ROWS(), st: 'done', vers: 1, adopted: 1, title: T('分镜表 · 导入的 CSV', 'Storyboard · imported CSV') }),
      'char-img': () => addNode(p, 'char', { from: 'fx-char', st: 'done', vers: 1, adopted: 1, title: T('角色卡 · 从已有图片', 'Character · from images') }),
      'char-gen': () => { const n = addNode(p, 'char', { title: T('角色卡 · 新角色', 'Character · new') }); n.prompt = T('戴眼镜的女老师，短卷发，白大褂', 'A teacher with glasses, short curly hair, lab coat'); },
      'char-lib': () => addNode(p, 'char', { st: 'done', vers: 1, adopted: 1, title: T('角色卡 · 林教授', 'Character · Prof. Lin') }),
      'style-shot': () => { const n = addNode(p, 'style', { from: `shot-${sel || 1}`, title: T(`风格 · 取自镜头 ${sel || 1}`, `Style · from shot ${sel || 1}`) }); enqueue(p, n); },
      'style-lib': () => addNode(p, 'style', { preset: 1, st: 'done', vers: 1, adopted: 1, title: T('风格 · 水彩手绘', 'Style · watercolour') }),
    };
    map[v]();
    say(p, 'cmd', `opendirector node create --type ${v.split('-')[0]} --source ${v.split('-')[1]}`);
    OD.refresh(); runQ(p);
  };

  /* ---------- 空白画布页面 ---------- */
  OD.acts['cv-proj'] = (el) => {
    const cur = proj();
    const f = cur === 'blank' && OD.homeState().films.find(f => f.board === B());
    if (f) {
      OD.pop(el, `<div class="pop-item" data-act="hm-rename" data-id="${f.id}">${I.text}${L('重命名项目', 'Rename project')}</div>
        <div class="pop-item" data-act="go" data-href="#/projects">${I.folder}${L('全部项目', 'All projects')}</div>
        <div class="pop-item" data-act="hm-blank">${I.plus}${L('新建空白画布', 'New blank canvas')}</div>`, { w: 214, below: true });
      return;
    }
    OD.pop(el, `<div class="pop-sec">${L('打开的画布', 'Open canvases')}</div>
      <div class="pop-item ${cur === 'demo' ? 'cur' : ''}" data-act="go" data-href="#/canvas"><span class="pi-thumb">${scene(2, { caption: false })}</span><div style="flex:1"><b>${L('科普短片 · 为什么天空是蓝的', 'Explainer · Why is the sky blue')}</b><div class="dim">${L('示例项目 · 助手已推进到第 5 阶段', 'Sample · assistant at stage 5')}</div></div></div>
      <div class="pop-item ${cur === 'blank' ? 'cur' : ''}" data-act="go" data-href="#/canvas/blank"><span class="pi-ico">${I.canvas}</span><div style="flex:1"><b>${B('blank').name ? esc(tx(B('blank').name)) : L('未命名画布', 'Untitled canvas')}</b><div class="dim">${L(`${G.count('blank')} 个节点`, `${G.count('blank')} node${G.count('blank') === 1 ? '' : 's'}`)}</div></div></div>
      <div class="pop-item" data-act="gnew-blank"><span class="pi-ico">${I.plus}</span><div style="flex:1"><b>${L('新建空白画布', 'New blank canvas')}</b><div class="dim">${L('不影响现在的项目', 'Your current project stays as it is')}</div></div></div>`, { w: 320, below: true });
  };
  OD.acts['gnew-blank'] = () => { OD.closePop(true); OD.newFilm(); if (location.hash === '#/canvas/blank') OD.render(); else location.hash = '#/canvas/blank'; };

  function splitDraft(instruction = '') {
    const b = B('blank');
    if (b.scriptBoard) return resplitScript(b);
    const source = byId(b, b.draftId);
    if (!source || !tx(source.text).trim()) { OD.toast(L('请先填写草稿', 'Write your draft first')); return; }
    if (b.nodes.some(n => n.type === 'board' && n.pendingRows)) { OD.toast(L('正在拆分镜头', 'Preparing shots')); return; }
    b.splitRequest = instruction || T('按草稿拆成分镜表', 'Turn draft into shots');
    say('blank', 'user', b.splitRequest);
    split('blank', source, instruction);
  }
  OD.acts['draft-split'] = () => splitDraft();

  const bMsg = (m) => {
    const t = tx(m.text);
    if (m.k === 'user') return `<div class="msg user">${esc(t)}</div>`;
    if (m.k === 'tool') return `<div class="tool-call">${I.check}${esc(t)}</div>`;
    if (m.k === 'cmd') return `<div class="tool-call">${I.terminal}<code>${t}</code></div>`;
    if (m.k === 'plan' && OD.motionPlanMsg) return OD.motionPlanMsg('blank', m);
    if (m.k === 'skill' && OD.skillMsg) return OD.skillMsg('blank', m);
    if (m.k === 'pick') return `<div class="msg bot">${t}${m.done ? '' : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px">${m.pick.map(([v, lb]) => `<button data-act="${m.act}" data-v="${v}" style="text-align:left"><img src="assets/img/home/${v}.webp" alt="" style="display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:8px"><span style="display:block;padding:5px 2px 0">${tx(lb)}</span></button>`).join('')}</div>`}</div>`;
    if (m.k === 'gate') return `<div class="stagebox"><div class="sh">${m.done ? I.check : I.warn}<b>${m.done ? L('已决定', 'Decided') : L('需要你决定', 'Your call')}</b></div><div class="sb">${t}</div>${m.done ? '' : `<div class="gate">${m.btns.map(([act, lb], i) => `<button class="btn sm ${i ? '' : 'primary'}" data-act="${act}">${tx(lb)}</button>`).join('')}</div>`}</div>`;
    return `<div class="msg bot">${t}</div>`;
  };
  function compactDraft(b) {
    const draft = byId(b, b.draftId);
    const idea = byId(b, b.ideaId);
    if (!draft && idea) return `<div class="compact-draft"><label>${L('创意想法', 'Creative idea')}
      <textarea class="gta" rows="4" data-id="${idea.id}">${esc(tx(idea.text))}</textarea></label></div>`;
    if (!draft) return '';
    if (b.scriptBoard) {
      const shots = byId(b, b.scriptBoard);
      return `<div class="compact-draft"><label>${L('原剧本', 'Original script')}
        <textarea class="gta" rows="4" data-id="${draft.id}">${esc(tx(draft.text))}</textarea></label>
        ${shots ? `<b>${L('分镜表','Storyboard')}</b>${shots.rows.map((r, i) => `<label>${i+1} · ${r.dur}s${scriptCell(shots, i, true)}</label>`).join('')}` : ''}</div>`;
    }
    const board = b.nodes.findLast(n => n.type === 'board' && n.rows.length);
    return `<div class="compact-draft">
      <label>${L('剧本草稿', 'Script draft')}
        <textarea class="gta" rows="4" data-id="${draft.id}">${esc(tx(draft.text))}</textarea>
      </label>
      ${board ? `<b>${L('分镜表', 'Storyboard')}</b><ol>${board.rows.map(r => `<li>${esc(tx(r.t))} <small>${esc(tx(r.cam))} · ${r.dur}s</small></li>`).join('')}</ol>
        <button class="btn sm" data-act="draft-split">${L('按当前草稿重新拆镜', 'Split revised draft')}</button>` : ''}
    </div>`;
  }
  function canvasBriefStatus(b) {
    const { skill, fileCount, hasMedia } = b.canvasBrief;
    const labels = [];
    if (fileCount) labels.push(L(`已放入 ${fileCount} 个文件节点。`, `${fileCount} file node${fileCount === 1 ? '' : 's'} added.`));
    if (hasMedia) labels.push(L('刷新后需重选媒体。', 'Reselect media after a refresh.'));
    if (skill) labels.push(L(`技能「${esc(tx(skill))}」尚未执行。`, `Skill “${esc(tx(skill))}” has not run.`));
    return `<section class="stagebox" role="status">
      <div class="sh">${I.canvas}<strong>${L('已放到画布，尚未发给助手。', 'On the canvas. Nothing sent to the assistant.')}</strong></div>
      <div class="sb" style="line-height:1.7">${L('可先编辑「创意想法」。点击「按这份想法起草」或发送补充要求后，才会用文字起草脚本。', 'Edit the idea first. Drafting starts only when you choose “Draft from this idea” or send instructions below. Only text is used.')}
      ${labels.length ? `<div class="dim" style="margin-top:6px">${labels.join(' ')}</div>` : ''}</div>
    </section>`;
  }
  function assistantBlank() {
    const b = B('blank');
    if (b.workflow) return OD.workflow.assistant(b);
    const staged = b.canvasBrief && !b.drafted && byId(b, b.ideaId);
    const sel = b.gsel && byId(b, b.gsel);
    const qs = [];
    if (byId(b, b.ideaId) && !byId(b, b.draftId)) qs.push(['brief-draft', L('按这份想法起草', 'Draft from this idea')]);
    if (byId(b, b.scriptBoard)) qs.push(['wf-preview', L('预览与下载分镜稿', 'Preview and download outline')]);
    if (b.scriptBoard && byId(b, b.draftId)) qs.push(['draft-split', L('按当前剧本重新拆镜', 'Split revised script')]);
    else if (byId(b, b.draftId) && !b.nodes.some(n => n.type === 'board')) qs.push(['draft-split', L('按草稿拆成分镜表', 'Turn draft into shots')]);
    const scriptActions = qs.length;
    if (OD.skillReady && OD.skillReady(b)) qs.push(['skill-distill', L('将刚刚的流程沉淀成一个供你审核的 skill？', 'Turn that run into a skill for you to review?')]);

    if (b.nodes.length && !b.mine && (!b.mrun || b.mrun.st !== 'run')) qs.push(['motion-auto', L('一句话出动效成片：OpenDirector 本地版发布，12 秒', 'One line to a motion cut: OpenDirector local launch, 12 s')]);
    const ch = b.nodes.find((n) => n.type === 'char' && n.vers);
    if (b.nodes.length && !b.mine && (!b.mrun || b.mrun.st !== 'run')) qs.push(['motion-auto', ch ? L(`让「${titleT(ch).zh}」当主讲人，结合产品介绍做 20 秒讲解动画（配音 + 音效）`, `Have “${titleT(ch).en}” present a 20 s product explainer (voice-over + SFX)`) : OD.EXP_Q()]);
    if (b.nodes.length && !b.mine && !ch && (!b.mrun || b.mrun.st !== 'run')) qs.push(['mx-seed', L('先放示例素材：主讲人角色卡 + 产品介绍 + logo', 'Place sample assets first: presenter, product notes, logo')]);
    if (sel && sel.type === 'image' && sel.vers) qs.push(['bq-video', L('把选中的图片做成 5 秒视频', 'Turn the selected image into a 5 s video')]);
    if (b.nodes.some((n) => n.type === 'video' && n.vers)) qs.push(['bq-tl', L('把所有视频按顺序放进时间线', 'Put every video on the timeline in order')]);
    if (staged || b.scriptBoard) qs.splice(scriptActions);
    else if (qs.length < 3) qs.push(['bq-hint', L('你能帮我做什么？', 'What can you do here?')]);
    return `<aside class="assistant ${S.assistant ? '' : 'hidden'}" id="assistant">
      <div class="as-head"><span class="who">${I.spark}${L('AI 助手', 'Assistant')}</span><span class="badge">${b.canvasBrief ? L('本地演示', 'Local demo') : OD.agentBadge()}</span><span style="flex:1"></span><button class="icon-btn" id="closeAs" aria-label="${L('关闭助手', 'Close assistant')}">${I.x}</button></div>
      <div class="as-body" style="position:relative">
        ${b.name && b.nodes.length ? '' : `<div class="msg bot">${L('想做什么样的作品？描述一下场景和主角，我会先在画布上起草一份可编辑的脚本。', 'What do you want to make? Describe the scene and your subject for an editable draft on the canvas.')}</div>`}
        ${staged ? canvasBriefStatus(b) : ''}${b.msgs.map(bMsg).join('')}${compactDraft(b)}
        ${b.building ? `<div class="tool-call"><span class="dot run"></span>${L('正在搭建…', 'Building…')}</div>` : ''}
      </div>
      <div class="as-input">
        <div class="quick">${qs.slice(0, 4).map(([a, t]) => `<button data-act="${a}"${a === 'motion-auto' ? ` data-q="${esc(t)}"` : ''}>${t}</button>`).join('')}</div>
        <div class="box"><textarea id="asText" placeholder="${b.scriptBoard ? L('修改原剧本后，输入「重新拆镜」…', 'After editing the script, type “split into shots”…') : staged ? L('补充要求，按回车开始起草…', 'Add instructions, then press Enter to draft…') : L('说出你的目标，或 @ 画布上的节点…（回车发送）', 'Describe a goal, or @ a node… (Enter to send)')}"></textarea>
        <div class="row"><span style="flex:1"></span><span class="send" data-act="as-send" style="cursor:pointer">${I.chev}</span></div></div>
        ${b.canvasBrief ? `<div class="dim" style="margin-top:7px;font-size:12px">${b.scriptBoard ? L('本地拆镜，默认每镜 5 秒，可修改。', 'Split locally. Each shot defaults to 5s and can be edited.') : L('本地模拟起草，内容不会发往外部服务。', 'Local draft demo. Nothing is sent to external services.')}</div>` : OD.agentChip()}
        ${pin('idea', L('交互建议：助手在画布上现场搭建', 'Idea: the assistant builds on the canvas'), L('点上面的快捷回复：助手每一步都是一次真实的节点操作（左边能看到节点一个个出现、连线），搭完停在确认点。你随时可以拖动、改字、删节点，助手下一步会先读最新状态。', 'Each assistant step is a real node operation you can watch; it stops at a checkpoint.'), 'right:60px;bottom:40px')}
      </div></aside>`;
  }
  function empty() {
    return `<div class="gempty wf-empty">
      <div>${L('双击画布添加文本，或拖入素材', 'Double-click to add text, or drop in media')}</div>
      <div class="grow-btns"><button class="btn sm" data-act="gadd" data-k="text">${I.text}${L('添加文本','Add text')}</button>
        <button class="btn sm" data-act="gfiles" data-k="upload">${I.upload}${L('导入素材','Import media')}</button>
        <button class="btn sm" data-act="wf-chat">${I.spark}${L('让助手起草','Draft with AI')}</button>
      </div></div>`;
  }

  OD.acts['agent-build'] = () => {
    const p = 'blank'; const b = B(p);
    if (b.building) return;
    if (b.nodes.length) { OD.toast(L('画布上已经有节点了：先在标题菜单里「新建空白画布」', 'The canvas already has nodes: start a new blank canvas first')); return; }
    if (location.hash !== '#/canvas/blank') location.hash = '#/canvas/blank';
    S.assistant = true; b.building = true; b.built = true;
    say(p, 'user', T('帮我搭一支 30 秒科普短片的结构：为什么会有彩虹，主持人用小蓝', 'Build a 30 s explainer: why rainbows happen, hosted by Lan'));
    say(p, 'bot', T('好的。我先放剧本、分镜表、角色卡、风格锁定、旁白、4 个镜头和时间线，全部是普通节点；搭好后停下来等你确认，再开始生成。', 'OK. I will place a script, storyboard, character, style, narration, 4 shots and a timeline, all ordinary nodes, then stop for your OK before generating.'));
    const ids = {};
    const steps = [
      () => { ids.s = addNode(p, 'text', { pos: [40, 40], exact: true, title: T('剧本 · 彩虹', 'Script · rainbow'), text: SCRIPT, st: 'done', vers: 1, adopted: 1, noSel: true }).id; say(p, 'cmd', `opendirector node create --type text --title "${L('剧本', 'Script')}" --write-script`); },
      () => { ids.b = addNode(p, 'board', { pos: [360, 40], exact: true, from: ids.s, rows: ROWS(), st: 'done', vers: 1, adopted: 1, noSel: true }).id; say(p, 'cmd', `opendirector storyboard create --from ${ids.s} --rows 4`); },
      () => { ids.c = addNode(p, 'char', { pos: [40, 330], exact: true, title: T('角色卡 · 小蓝', 'Character · Lan'), st: 'done', vers: 1, adopted: 1, noSel: true }).id; say(p, 'cmd', 'opendirector character use --name Lan --lock'); },
      () => { ids.y = addNode(p, 'style', { pos: [40, 560], exact: true, title: T('风格锁定', 'Style lock'), st: 'done', vers: 1, adopted: 1, noSel: true }).id; say(p, 'cmd', 'opendirector style lock --preset soft-flat'); },
      () => { ids.v = addNode(p, 'audio', { pos: [360, 330], exact: true, from: ids.s, title: T('旁白', 'Narration'), prompt: T(SCRIPT.zh.split('\n').slice(3).map((l) => l.replace(/^\S+\s/, '')).join(''), SCRIPT.en.split('\n').slice(3).map((l) => l.replace(/^\S+\s/, '')).join(' ')), noSel: true }).id; say(p, 'cmd', `opendirector voice create --from ${ids.s} --voice bright-youth --no-submit`); },
      ...ROWS().map((r, i) => () => {
        const v = addNode(p, 'video', { pos: [860, 40 + i * 200], exact: true, from: ids.b, title: b.brief ? T(`镜头 ${i + 1}`, `Shot ${i + 1}`) : T(`镜头 ${i + 1} · ${r.t.zh}`, `Shot ${i + 1} · ${r.t.en}`), prompt: r.t, sc: r.sc, dur: r.dur, row: i, noSel: true });
        B(p).wires.push([ids.c, v.id]);
        (ids.vs = ids.vs || []).push(v.id);
        say(p, 'cmd', `opendirector video create --node ${v.id} --row ${i + 1} --ref ${ids.c},${ids.y} --no-submit`);
      }),
      () => {
        const tl = addNode(p, 'timeline', { pos: [1220, 300], exact: true, title: T('时间线 · 16:9', 'Timeline · 16:9'), clips: ids.vs.slice(), noSel: true });
        ids.vs.forEach((id) => B(p).wires.push([id, tl.id])); B(p).wires.push([ids.v, tl.id]);
        say(p, 'cmd', `opendirector timeline arrange --clips ${ids.vs.join(',')} --order storyboard`);
      },
    ];
    let i = 0;
    OD.refresh();
    b.build = () => OD.loop('gbuild', 600, () => {
      steps[i](); i += 1; B(p).fitNext = true;
      if (i >= steps.length) {
        b.building = false;
        say(p, 'gate', T('结构搭好了：10 个节点，镜头都引用了角色卡，并按风格锁定生成。先生成旁白（实测时长会回写镜长），再按顺序生成 4 个镜头，本机一次跑一个。现在开始吗？', 'Structure ready: 10 nodes; every shot references the character and follows the style lock. I will make the narration first (its length re-times the shots), then the 4 shots one at a time. Start now?'), { btns: [['gstart', T('开始生成', 'Start generating')], ['gtweak', T('我先改改', 'Let me edit first')]] });
      }
      if (OD.route() === 'canvas' && proj() === p) OD.refresh(true);
      return i < steps.length;
    });
    b.build();
  };
  const closeGate = (b) => b.msgs.forEach((m) => { if (m.k === 'gate') m.done = true; });
  OD.acts.gstart = () => {
    const p = 'blank'; const b = B(p); closeGate(b);
    say(p, 'user', T('开始生成', 'Start generating'));
    b.nodes.filter((n) => n.type === 'audio' && !n.vers).forEach((n) => enqueue(p, n));
    b.nodes.filter((n) => n.type === 'video' && n.st === 'idle').forEach((n) => enqueue(p, n));
    say(p, 'tool', T(`已提交 ${b.nodes.filter((n) => n.st === 'queue').length} 个任务 · 每个都有自己的回执，可以单独取消`, `Submitted ${b.nodes.filter((n) => n.st === 'queue').length} jobs · each has its own receipt and can be cancelled`));
    OD.refresh(); runQ(p);
  };
  OD.acts.gtweak = () => { const b = B('blank'); closeGate(b); say('blank', 'user', T('我先改改', 'Let me edit first')); say('blank', 'bot', T('好的。你直接在画布上改：拖动、改字、删节点都行。改完选中镜头点发送，或者回来跟我说「继续」，我会先读你的改动再接着做。', 'Sure. Edit right on the canvas. When done, send from a node or tell me “continue”; I will read your changes first.')); OD.refresh(); };
  OD.acts['bq-video'] = () => { const b = B('blank'); const img = byId(b, b.gsel); say('blank', 'user', T('把选中的图片做成 5 秒视频', 'Turn the selected image into a 5 s video')); const v = addNode('blank', 'video', { from: img.id, sc: img.pick != null ? (img.sc + img.pick) % 6 : img.sc, prompt: T('镜头缓慢推进，画面轻微流动', 'Slow push in, gentle motion'), dur: 5 }); enqueue('blank', v); say('blank', 'cmd', `opendirector video create --node ${v.id} --ref ${img.id} --duration 5`); OD.refresh(); runQ('blank'); };
  OD.acts['bq-tl'] = () => { const p = 'blank'; const b = B(p); say(p, 'user', T('把所有视频按顺序放进时间线', 'Put every video on the timeline in order')); const vids = b.nodes.filter((n) => n.type === 'video').sort((a, c) => a.y - c.y || a.x - c.x); vids.forEach((v) => toTimelineQuiet(p, v)); say(p, 'tool', T(`时间线按画布上从上到下的顺序放了 ${vids.length} 段；顺序是显式写进时间线的，之后挪节点不会打乱它`, `Placed ${vids.length} clips top-to-bottom; the order is stored on the timeline, so moving nodes later will not change it`)); OD.refresh(); };
  function toTimelineQuiet(p, src) { const b = B(p); let tl = b.nodes.find((n) => n.type === 'timeline'); if (!tl) tl = addNode(p, 'timeline', { noSel: true }); if (!b.wires.some(([a, c]) => a === src.id && c === tl.id)) b.wires.push([src.id, tl.id]); if (!tl.clips.includes(src.id)) tl.clips.push(src.id); }
  OD.acts['bq-hint'] = () => { say('blank', 'user', T('你能帮我做什么？', 'What can you do here?')); say('blank', 'bot', T('我能做的和你在画布上能做的一样：放节点、写剧本、拆分镜、生成图片 / 视频 / 配音 / 配乐、采用结果、排时间线。你可以让我从零搭一个结构，也可以选中一个节点让我只处理它。', 'Anything you can do here: place nodes, write, split, generate image / video / voice / music, adopt results and arrange the timeline. Ask me to build from scratch or select a node and ask about just that.')); OD.refresh(); };

  const demoSend = OD.acts['as-send'];
  OD.acts['as-send'] = (el) => {
    if (!(OD.route() === 'canvas' && proj() === 'blank')) return demoSend(el);
    const ta = document.getElementById('asText'); const v = ta ? ta.value.trim() : '';
    if (!v) return null;
    ta.value = '';
    const b = B('blank');
    if (b.workflow) return OD.workflow.send(b, v);
    if (b.ideaId && !byId(b, b.draftId)) return OD.workflow.draftFromChat(b, v);
    if (!b.nodes.length || (b.imported && !b.draftId)) return OD.workflow.draft(b, v);
    if (b.draftId && /拆.{0,12}镜|分镜|storyboard|split.{0,20}shots/i.test(v)) { splitDraft(v); return null; }
    if (OD.skillReady && OD.skillReady(b) && /沉淀|skill|技能/i.test(v)) { OD.acts['skill-distill'](); return null; }
    if (b.mrun && b.mrun.st === 'stopped' && /^(继续|接着|continue|resume)/i.test(v)) { OD.acts['motion-resume'](); return null; }
    if (OD.motionAuto && /动效|动画|讲解|主讲|motion|animat|explainer|presenter/i.test(v)) { OD.motionAuto('blank', v); return null; }

    say('blank', 'user', v);
    say('blank', 'bot', T('收到。我会先读画布上的最新状态（包括你刚才的改动）再继续。原型不接后端，这条回复只做示意；可以试试上面的快捷回复。', 'Got it. I will read the latest canvas state, including your edits, before continuing. (Prototype: try the quick replies above.)'));
    OD.refresh(); return null;
  };

  function blankPage() {
    const b = B('blank');
    const html = `<div class="canvas-wrap home-canvas ${b.workflow ? 'wf-wrap' : ''}">
      <div class="canvas" id="cv">
        <div class="canvas-head"><img src="assets/img/logo.png" style="width:26px;border-radius:6px"><span class="title" id="cvTitle" data-act="cv-proj" style="cursor:pointer">${b.name ? esc(tx(b.name)) : L('未命名画布', 'Untitled canvas')} ${I.down}</span><span class="meta">${L(`节点 ${b.nodes.length}`, `${b.nodes.length} node${b.nodes.length === 1 ? '' : 's'}`)}</span>${OD.draftStatus(b)}
          <span class="spacer"></span>
          ${b.name ? '' : `<a class="badge ok" href="#/models" style="height:24px;padding:0 9px">${I.chip}${L(`本地 ${Object.values(S.ui.svc).filter((v) => v === 'run').length + 1}/5 就绪`, `Local ${Object.values(S.ui.svc).filter((v) => v === 'run').length + 1}/5 ready`)}</a>`}
          ${OD.saveButton(b)}</div>
        ${b.workflow ? OD.workflow.navigation(b) : ''}
        ${G.toolrail('blank')}
        <div id="stageHost" class="stageHost" style="position:absolute;inset:0"><div class="stage" id="stage" style="width:2000px;height:1200px"><svg class="wires" id="gwires" width="2000" height="1200"></svg>${G.nodes('blank')}</div></div>
        ${b.nodes.length ? '' : empty()}
        ${b.gsel ? gcomposer('blank') : ''}
        ${G.foot('blank')}
        ${S.assistant ? '' : `<button class="ai-fab" id="openAs">${I.spark}${L('与 AI 对话', 'Chat with AI')}</button>`}
      </div>
      ${assistantBlank()}
    </div>`;
    return {
      html, wide: true, noSide: true, title: L('空白画布', 'Blank canvas'),
      after(main) {
        G.after(main, 'blank');
        OD.workflow.after(main, b);
        main.querySelector('#stageHost').addEventListener('dblclick', e => {
          if (e.target.closest('.node')) return;
          const r = main.querySelector('#stageHost').getBoundingClientRect(), v = b.view;
          const n = addNode('blank', 'text', { pos: [(e.clientX-r.left-v.x)/v.z, (e.clientY-r.top-v.y)/v.z], exact: true });
          b.refocus = 'ta-' + n.id;
          OD.refresh();
        });
        const cl = main.querySelector('#closeAs'); cl && cl.addEventListener('click', () => { S.assistant = false; b.fitNext = true; OD.render(); });
        const o = main.querySelector('#openAs'); o && o.addEventListener('click', () => { S.assistant = true; b.fitNext = true; OD.render(); });
        const t = main.querySelector('#asText'); t && t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); OD.acts['as-send'](); } });
      },
    };
  }
  const demoCanvas = P.canvas;
  P.canvas = (rest) => (rest && rest[0] === 'blank' ? blankPage() : demoCanvas(rest));
})();
