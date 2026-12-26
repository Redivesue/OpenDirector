/* 首页与全部项目。静态原型：数据写死在这里，状态只在内存里，不连后端。
   产品能力边界见 notes/home-redesign/research/capabilities.md */
(function () {
  const S = ODState; const P = OD.pages; const pin = OD.pin; const A = OD.acts;
  const T = (zh, en) => ({ zh, en });
  const tx = (v) => (v && typeof v === 'object' && 'zh' in v ? L(v.zh, v.en) : v);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IMG = 'assets/img/home/';
  const store = window.ODStore;
  const icon = {
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  };
  const lg = (id) => (id === 'builtin' ? I.agent.replace('<svg', '<svg class="lgs"') : `<span class="lg" style="--m:url('../assets/img/logos/${id}.svg')"></span>`);

  /* ---------- 这台电脑：与应用内一键部署目录一致 ---------- */
  const MACHINES = {
    win: {
      hw: 'win-nv', opt: T('Windows + N 卡', 'Windows + NVIDIA'), name: 'RTX 4080', sub: 'Windows 11 · x64', memLabel: T('显存', 'VRAM'), mem: [11.2, 16], ram: '64 GB', disk: 412,
      models: [
        { id: 'h3l', seat: 'video', name: 'MiniMax H3 Lite', what: T('视频', 'Video'), on: true },
        { id: 'moss', seat: 'image', name: 'MOSS-Image-SFT', what: T('图片', 'Images'), on: true },
        { id: 'qwen', seat: 'image', name: 'Qwen-Image-2.1-Turbo', what: T('图片，仅限研究或评估', 'Images, research or evaluation only'), on: false },
      ],
      seats: { image: 'moss', video: 'h3l', audio: 'api-audio' },
      miss: { audio: T('这类电脑还没有一键部署的配音模型', 'No one-click voice model for this kind of computer yet') },
      deploy: { image: ['moss', ''], video: ['h3l', '51.2 GiB'] },
    },
    mac: {
      hw: 'mac-studio', opt: T('Mac（Apple 芯片）', 'Mac (Apple silicon)'), name: 'Apple M4 Max', sub: 'macOS 26 · arm64', memLabel: T('统一内存', 'Unified memory'), mem: [38.4, 64], ram: '64 GB', disk: 286,
      models: [
        { id: 'moss', seat: 'image', name: 'MOSS-Image-SFT', what: T('图片，实验性', 'Images, experimental'), on: true },
        { id: 'tts', seat: 'audio', name: 'MOSS-TTS-Nano', what: T('配音，实验性', 'Voice, experimental'), on: true },
        { id: 'yue', seat: 'audio', name: 'YuE2-3B', what: T('音乐，实验性', 'Music, experimental'), on: false },
      ],
      seats: { image: 'moss', video: 'api-video', audio: 'tts' },
      miss: { video: T('Mac 上还没有一键部署的视频模型，可以在“管理模型”里接入自己部署的服务', 'No one-click video model for Mac yet. You can connect your own service under Manage models') },
      deploy: { image: ['moss', '25.4 GiB'], audio: ['tts', '0.3 GiB'] },
    },
    linux: {
      hw: 'win-nv', opt: T('Linux + N 卡', 'Linux + NVIDIA'), name: 'RTX 4090', sub: 'Ubuntu 24.04 · x86_64', memLabel: T('显存', 'VRAM'), mem: [15.8, 24], ram: '64 GB', disk: 880,
      models: [
        { id: 'moss', seat: 'image', name: 'MOSS-Image-SFT', what: T('图片，实验性', 'Images, experimental'), on: true },
        { id: 'tts', seat: 'audio', name: 'MOSS-TTS-Nano', what: T('配音，实验性', 'Voice, experimental'), on: true },
        { id: 'yue', seat: 'audio', name: 'YuE2-3B', what: T('音乐，实验性', 'Music, experimental'), on: false },
      ],
      seats: { image: 'moss', video: 'api-video', audio: 'tts' },
      miss: { video: T('Linux 上还没有一键部署的视频模型，可以在“管理模型”里接入自己部署的服务', 'No one-click video model for Linux yet. You can connect your own service under Manage models') },
      deploy: { image: ['moss', ''], audio: ['tts', '0.3 GiB'] },
    },
    none: {
      hw: 'mac-low', opt: T('没有本地模型可用', 'No local models available'), name: 'Intel Core i7', sub: 'Windows 11 · x64', memLabel: T('内存', 'Memory'), mem: [9.1, 16], ram: '16 GB', disk: 96,
      models: [], seats: { image: 'api-image', video: 'api-video', audio: 'api-audio' },
      miss: { image: T('这台电脑没有可用的本地配置', 'No local setup available on this computer'), video: T('这台电脑没有可用的本地配置', 'No local setup available on this computer'), audio: T('这台电脑没有可用的本地配置', 'No local setup available on this computer') },
      deploy: {},
    },
  };
  const API = {
    'api-image': { name: T('图片 API', 'Image API'), to: T('MiniMax', 'MiniMax') },
    'api-video': { name: T('MiniMax H3 官方 API', 'MiniMax H3 API'), to: T('MiniMax', 'MiniMax') },
    'api-audio': { name: T('MiniMax 语音 API', 'MiniMax speech API'), to: T('MiniMax', 'MiniMax') },
  };
  const SEATS = [
    ['director', T('助手', 'Assistant'), 'agent'], ['image', T('图片', 'Images'), 'image'], ['video', T('视频', 'Video'), 'video'], ['audio', T('声音', 'Sound'), 'mic'],
  ];
  /* 助手：产品现有的 9 个入口。to 是对话内容的去向；own 表示模型由用户自己配置，可能在本机也可能在云端 */
  const DIRECTORS = [
    { id: 'claudecode', name: 'Claude Code', st: 'ready', to: T('Claude Code 所用的模型服务（默认是 Anthropic）', 'the model service Claude Code uses (Anthropic by default)') },
    { id: 'codex', name: 'Codex', st: 'login', cmd: 'codex login', to: T('Codex 所用的模型服务（默认是 OpenAI）', 'the model service Codex uses (OpenAI by default)') },
    { id: 'antigravity', name: 'Antigravity', st: 'ready', to: T('Antigravity 所用的模型服务（默认是 Google）', 'the model service Antigravity uses (Google by default)') },
    { id: 'opencode', own: true, name: 'OpenCode', st: 'missing', to: T('你在 OpenCode 里配置的对话模型', 'the chat model you set up in OpenCode') },
    { id: 'deepseek', name: 'DeepSeek Harness', st: 'missing', to: T('DeepSeek', 'DeepSeek') },
    { id: 'jiuwenswarm', own: true, name: 'JiuwenSwarm', st: 'missing', to: T('你配置的对话模型', 'the chat model you set up') },
    { id: 'pi', own: true, name: 'Pi', st: 'missing', to: T('你配置的对话模型', 'the chat model you set up') },
    { id: 'workbuddy', name: 'WorkBuddy Code', st: 'missing', to: T('WorkBuddy 的模型服务', "WorkBuddy's model service") },
  ];
  const BUILTIN = { id: 'builtin', own: true, name: T('内置助手', 'Built-in assistant'), st: 'ready', to: T('你填写的对话模型地址（127.0.0.1:8000）', 'the chat model address you entered (127.0.0.1:8000)') };

  const SKILLS = [
    ['screenplay', T('剧本创作', 'Screenplay'), T('从一句话写到分场剧本', 'From one line to a scene-by-scene script'), T('雨夜，便利店店员收到一张十年前的纸币，写成三分钟短片', 'A clerk on a rainy night is handed a banknote from ten years ago. Make it a three-minute short')],
    ['science-explainer', T('科普讲解', 'Science explainer'), T('讲解稿、分镜、配音一起做', 'Script, storyboard and narration together'), T('用 60 秒讲清楚为什么天空是蓝的，给小学生看', 'Explain why the sky is blue in 60 seconds, for primary school kids')],
    ['character-replacement', T('角色替换', 'Character replacement'), T('换掉视频里的人物，保留其余画面', 'Swap a person in a video and keep the rest'), T('把这段视频里的守灯人换成我上传的角色', 'Replace the lighthouse keeper in this clip with my character')],
    ['video-link-import', T('从链接导入视频', 'Import video from a link'), T('联网下载后放进项目', 'Downloads the video into the project'), T('导入这个链接里的视频，拆成镜头', 'Import the video at this link and split it into shots')],
  ];
  const IDEAS = [
    T('守灯人等了一夜，船没有来。拍成 45 秒的短片，黄昏，海风很大', 'The keeper waits all night and no ship comes. A 45-second short, dusk, strong wind'),
    T('给我的猫拍一支 20 秒的下午，从纸箱里醒来，到跑进草地', 'A 20-second afternoon with my cat, from waking in a box to running into the grass'),
    T('一间网吧，五个朋友，二十岁到三十五岁。60 秒，只有旁白', 'One internet cafe, five friends, from twenty to thirty-five. 60 seconds, narration only'),
  ];

  /* ---------- 项目。镜头 = 时间线片段；没有时间线时取画布上的视频节点 ----------
     st: done 有画面 / gen 生成中 / wait 排队 / sk 只有草图 / tx 只有文字 / ko 失败 */
  const seedFilms = () => [
    { id: 'keeper', name: T('守灯人', 'The Keeper'), at: T('今天 21:14', 'today 21:14'), serie: 'light',
      say: { who: 'claudecode', kind: 'ask', text: T('Claude Code 在等你：第 5 镜用哪张参考图？', 'Claude Code asks: which reference for shot 5?'), act: 'hm-ask', label: T('选图', 'Choose') },
      shots: [
        { d: 8, img: 'lh-man-wide', st: 'done', t: T('守灯人站在崖边，海风很大', 'The keeper on the cliff, strong wind') },
        { d: 6, img: 'lh-man-light', st: 'done', isNew: true, t: T('灯塔亮起', 'The lighthouse lights up') },
        { d: 6, img: 'lh-man-face', st: 'done', isNew: true, t: T('他望向海面', 'He looks out to sea') },
        { d: 8, img: 'lh-sketch-sea', to: 'lh-man-sea', st: 'gen', p: 46, t: T('浪打在礁石上', 'Waves break on the rocks') },
        { d: 6, img: 'lh-sketch-coat', to: 'lh-man-coat', st: 'sk', hold: true, t: T('他拉紧雨衣', 'He pulls his raincoat tight') },
        { d: 10, img: 'lh-sketch-wide', st: 'sk', t: T('天亮，海面空着', 'Dawn, the sea is empty') },
      ] },
    { id: 'win', name: T('我们还能赢', 'We Can Still Win'), at: T('昨天 23:02', 'yesterday 23:02'),
      shots: ['0', '1', '2', '3', '4', '5'].map((k, i) => ({ d: 10, img: `win-${k}0`, st: 'done', t: [T('网吧，五个人挤一排', 'Five friends in one row at the cafe'), T('加班回来的夜晚', 'A night after overtime'), T('办公室，还没下班', 'Still at the office'), T('群里那句“来一把”', 'The message: one more game?'), T('回到家，孩子睡了', 'Home, the child is asleep'), T('我们还能赢', 'We can still win')][i] })) },
    { id: 'cat', name: T('猫的下午', 'Cat Afternoon'), at: T('周四 16:40', 'Thu 16:40'),
      say: { kind: 'bad', get text() { return koText(); }, act: 'hm-fix', label: T('处理', 'Fix') },
      shots: [
        { d: 5, img: 'cat-03', st: 'done', t: T('猫在纸箱旁醒来', 'The cat wakes by the box') }, { d: 5, img: 'cat-16', st: 'done', t: T('它听见什么', 'It hears something') },
        { d: 5, img: 'cat-28', st: 'done', isNew: true, t: T('走进草地', 'Into the grass') }, { d: 5, img: 'cat-44', st: 'ko', t: T('跑起来', 'It runs') },
      ] },
    { id: 'ep2', name: T('守灯人 第 2 集', 'The Keeper, episode 2'), at: T('周四 11:05', 'Thu 11:05'), serie: 'light',
      shots: Array.from({ length: 48 }, (_, i) => { const a = ['lh-man-wide', 'lh-man-sea', 'lh-man-face', 'lh-woman-face', 'lh-man-light', 'lh-woman-wide', 'lh-man-coat']; const b = ['lh-sketch-wide', 'lh-sketch-light', 'lh-sketch-face', 'lh-sketch-sea', 'lh-sketch-coat']; const k = Math.floor(i / 3); return { d: 5, st: i < 29 ? 'done' : 'sk', img: i < 29 ? a[k % 7] : b[k % 5], t: T('第 2 集', 'Episode 2') }; }) },
    { id: 'store', name: T('雨夜便利店', 'Rainy Night Store'), at: T('周三 22:18', 'Wed 22:18'),
      say: { who: 'antigravity', kind: '', text: T('Antigravity 正在补第 6 镜', 'Antigravity is adding shot 6'), short: T('正在补第 6 镜', 'Adding shot 6') },
      shots: [[6, T('雨打在招牌上', 'Rain on the sign')], [8, T('店员抬头，门开了', 'The clerk looks up, the door opens')], [7, T('一张旧纸币', 'An old banknote')], [9, T('他认出了编号', 'He knows the serial number')], [6, T('门外没有人', 'Nobody outside')]].map(([d, t]) => ({ d, st: 'tx', t })) },
    { id: 'keeper2', name: T('守灯人：女主版', 'The Keeper, recast'), at: T('12 月 20 日', '20 Dec'), serie: 'light',
      shots: [
        { d: 8, img: 'lh-woman-wide', st: 'done', t: T('她站在崖边', 'She stands on the cliff') }, { d: 6, img: 'lh-woman-face', st: 'done', t: T('她望向海面', 'She looks out to sea') },
        { d: 6, img: 'lh-red-coat', st: 'done', t: T('雨衣换成红色', 'The raincoat turns red') }, { d: 8, img: 'lh-red-wide', st: 'done', t: T('灯塔亮起', 'The lighthouse lights up') },
      ] },
    { id: 'looks', name: T('海报与定妆', 'Posters and looks'), at: T('12 月 19 日', '19 Dec'), shots: [], stills: ['lh-woman-face', 'lh-red-wide', 'lh-man-face', 'lh-woman-coat', 'lh-red-coat', 'lh-sketch-face', 'lh-man-wide', 'lh-red-face'] },
    { id: 'ad', name: T('新品广告 30 秒', 'Product ad, 30 s'), at: T('12 月 18 日', '18 Dec'), shots: [], empty: T('有一份剧本文档，还没有镜头', 'One script document, no shots yet') },
  ];

  const fresh = () => ({
    scene: 'back', mac: 'win', text: '', idea: 0, skill: null, files: [], open: 'canvas', films: seedFilms(),
    crew: { director: 'claudecode' }, off: {}, login: {}, dl: {}, seen: false, q: '', filter: 'all', group: false, sort: 'at', view: 'reel', n: 0,
  });
  const keep = { theme: store.getItem('odp.theme') || 'dark', shell: store.getItem('odp.shell') || 'desktop', start: 'home' };
  let H = fresh();
  const seatInit = () => { H.crew = { director: H.scene === 'first' ? null : 'claudecode', ...(H.scene === 'first' ? { image: null, video: null, audio: null } : MACHINES[H.mac].seats) }; H.dl = {}; H.have = H.scene === 'first' ? [] : null; };
  seatInit();
  OD.pageReset.push(() => { const { scene, mac } = H; H = fresh(); H.scene = scene; H.mac = mac; seatInit(); if (scene === 'first') findAgents(); });

  const M = () => MACHINES[H.mac];
  const vram = () => H.mac === 'win';
  const koText = () => (vram() ? T('第 4 镜没有生成出来：显存不足', 'Shot 4 did not generate: out of VRAM') : T('第 4 镜没有生成出来：服务超时', 'Shot 4 did not generate: the service timed out'));
  const director = () => (H.crew.director === 'builtin' ? BUILTIN : DIRECTORS.find((d) => d.id === H.crew.director));
  const mods = () => M().models.filter((m) => !H.have || H.have.includes(m.id));
  const local = (id) => M().models.find((m) => m.id === id);
  const isHome = () => ['home', 'projects'].includes(OD.route());

  /* ---------- 评审工具条、侧栏：由 app.js 的外壳调用 ---------- */
  const sel = (act, val, opts) => `<select data-hm="${act}">${opts.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${tx(t)}</option>`).join('')}</select>`;
  OD.strip = () => `<div class="strip"><b>${L('OpenDirector 原型，数据为示例', 'OpenDirector prototype, sample data')}</b>
    <label>${L('状态', 'State')} ${sel('scene', H.scene, [['back', T('已有项目', 'Returning')], ['first', T('第一次打开', 'First run')]])}</label>
    <label>${L('电脑', 'Computer')} ${sel('mac', H.mac, Object.entries(MACHINES).map(([k, m]) => [k, m.opt]))}</label>
    <label>${L('外壳', 'Shell')} ${sel('shell', keep.shell, [['desktop', T('桌面端', 'Desktop app')], ['web', T('网页端', 'Web')]])}</label>
    <label>${L('主题', 'Theme')} ${sel('theme', keep.theme, [['dark', T('深色', 'Dark')], ['light', T('浅色', 'Light')]])}</label>
    <span class="spacer"></span>
    <button class="txt" data-act="reset">${L('重置', 'Reset')}</button>
    <button class="txt" id="toggleHot" aria-pressed="${S.hot}">${L('可点区域', 'Clickable areas')}</button>
    <button class="txt" id="toggleNotes" aria-pressed="${S.notes}">${L('评审标注', 'Review notes')}</button>
    <a href="#/review">${L('原型说明', 'About')}</a></div>`;

  document.addEventListener('change', (e) => {
    const k = e.target.dataset && e.target.dataset.hm; if (!k) return;
    const v = e.target.value;
    if (k === 'scene' || k === 'mac') { H[k] = v; if (k === 'mac') S.hw = MACHINES[v].hw; seatInit(); if (H.scene === 'first') findAgents(); } else { keep[k] = v; store.setItem(`odp.${k}`, v); }
    OD.render(true);
  });

  /* 侧栏项目列表沿用现有外壳，只在右侧加一个状态标记 */
  const mark = (f) => {
    if (count(f, 'ko')) return `<i class="mk bad" title="${L('有镜头没有生成出来', 'A shot did not generate')}"></i>`;
    if (f.say && f.say.who) return `<span class="mk ${f.say.kind}" title="${esc(tx(f.say.text))}">${lg(f.say.who)}</span>`;
    return count(f, 'gen', 'wait') ? `<i class="mk run" title="${L('正在生成', 'Generating')}"></i>` : '';
  };
  const onN = () => mods().filter((x) => x.on !== !!H.off[x.id]).length;
  OD.side = (page) => {
    const m = M(); const first = H.scene === 'first';
    const nav = [['home', 'home', L('首页', 'Home')], ['projects', 'film', L('全部项目', 'All projects'), first ? '' : H.films.length], ['library', 'folder', L('资产库', 'Library')], ['recipes', 'spark', L('技能', 'Skills')], ['models', 'chip', L('模型', 'Models')]];
    return `<div class="hs" style="display:contents">
      <div class="hs-cap" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="hs-brand"><img src="assets/img/logo.png" alt="">OpenDirector</div>
      <button class="hs-new" data-act="hm-blank">${I.plus}${L('新建项目', 'New project')}</button>
      <nav class="hs-nav" aria-label="${L('主导航', 'Main')}">${nav.map(([id, ic, t, n]) => `<a href="#/${id}" class="${page === id ? 'on' : ''}" ${page === id ? 'aria-current="page"' : ''}>${I[ic]}${t}${n ? `<small>${n}</small>` : ''}</a>`).join('')}
        <button data-act="hm-more">${icon.dots}${L('更多', 'More')}</button></nav>
      ${first ? '' : `<div class="hs-lab">${L('项目', 'Projects')}</div><div class="hs-nav hs-pj">${H.films.slice(0, 6).map((f) => `<button data-act="hm-open" data-id="${f.id}">${I.timeline}<span>${esc(tx(f.name))}</span>${mark(f)}</button>`).join('')}</div>`}
      <div class="hs-grow"></div>
      <div class="hs-foot"><button class="hs-mac" data-act="hm-machine" aria-label="${L('这台电脑', 'This computer')}"><b>${L('本机 ', 'Local: ')}${m.name}</b><span>${!mods().length ? L(`磁盘剩 ${m.disk} GB`, `${m.disk} GB free`) : `${onN() ? L(`${onN()} 个模型已启动`, `${onN()} running`) : L('没有启动模型', 'No models running')}${L('，剩 ', ', ')}${m.disk} GB${L('', ' free')}`}</span></button>
        <button class="hs-gear" data-act="hm-gear" aria-label="${L('设置', 'Settings')}">${I.gear}</button></div></div>`;
  };
  /* 主题只作用于首页和项目页；旧页面还没有浅色版本 */
  OD.shellState = () => {
    const home = isHome();
    document.body.classList.toggle('pg-home', home);
    document.body.dataset.theme = home ? keep.theme : 'dark';
    document.body.dataset.shell = keep.shell;
  };

  /* ---------- 片子 ---------- */
  const secs = (f) => f.shots.reduce((a, s) => a + s.d, 0);
  const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const count = (f, ...st) => f.shots.filter((s) => st.includes(s.st)).length;
  const thumb = (f) => { const n = (f.stills || [])[0] || (f.shots.find((s) => s.img) || {}).img; return n ? `<img src="${IMG}${n}.webp" alt="">` : I.note; };
  function facts(f) {
    if (f.stills) return L(`${f.stills.length} 张图片`, `${f.stills.length} images`);
    if (!f.shots.length) return tx(f.empty) || '';
    const n = f.shots.length; const d = count(f, 'done');
    const have = d === n ? L(`${n} 镜都有画面`, `All ${n} shots have footage`) : d ? L(`${n} 镜，${d} 镜有画面`, `${d} of ${n} shots have footage`) : L(`${n} 镜，都还是文字`, `${n} shots, text only so far`);
    return `${have}，${mmss(secs(f))}`.replace('，', L('，', ', '));
  }
  const SHOT_ST = () => ({ done: L('已有画面', 'Has footage'), gen: L('生成中', 'Generating'), wait: L('排队中', 'Queued'), sk: L('只有草图', 'Sketch only'), tx: L('只有文字', 'Text only'), ko: L('没有生成出来', 'Did not generate') });
  function frame(f, c, scale, lead) {
    const { s, i, n, d } = c;
    const w = scale ? `width:calc(${(d / scale) * 100}% - 2px)` : `flex:${n} 1 0;min-width:40px`;
    const at = n > 1 ? L(`第 ${i + 1} 到 ${i + n} 镜`, `shots ${i + 1} to ${i + n}`) : L(`第 ${i + 1} 镜`, `shot ${i + 1}`);
    const label = `${tx(f.name)}, ${at}, ${d}s, ${SHOT_ST()[s.st]}`;
    const cls = { done: '', gen: 'sk', wait: 'sk', sk: 'sk', tx: '', ko: 'ko' }[s.st];
    const pic = s.st === 'ko' ? `<span class="tx">${L('失败', 'Failed')}</span>` : s.img ? `${s.from ? `<img src="${IMG}${s.from}.webp" alt="">` : ''}<img src="${IMG}${s.img}.webp" alt="" loading="lazy">` : `<span class="tx">${esc(tx(s.t))}</span>`;
    const bd = s.st === 'gen' ? `<span class="bd">${s.p}%</span><i class="pg" style="width:${s.p}%"></i>` : s.st === 'wait' ? `<span class="bd">${L('排队', 'Queued')}</span>` : n > 1 ? `<span class="bd">${L(`${n} 镜`, `${n} shots`)}</span>` : s.isNew && lead ? `<span class="bd new">${L('新', 'New')}</span>` : '';
    return `<button class="fr ${cls} ${s.from ? 'wipe' : ''}" style="${w}" data-act="hm-open" data-id="${f.id}" data-shot="${i}" data-n="${n}" aria-label="${esc(label)}">${pic}${bd}</button>`;
  }
  const say = (f) => (f.say ? `<span class="say ${f.say.kind}">${f.say.who ? lg(f.say.who) : ''}<span>${esc(tx(f.say.text))}</span></span>${f.say.act ? `<button class="act" data-act="${f.say.act}" data-id="${f.id}">${tx(f.say.label)}</button>` : ''}` : '');
  function reel(f, lead) {
    if (f.stills) return `<div class="reel stills">${f.stills.map((n) => `<button class="fr" data-act="hm-open" data-id="${f.id}" aria-label="${esc(tx(f.name))}"><img src="${IMG}${n}.webp" alt="" loading="lazy"></button>`).join('')}</div>`;
    if (!f.shots.length) return `<div class="reel void"><button class="fr" data-act="hm-open" data-id="${f.id}"><span class="tx">${f.stage ? esc(tx(f.stage)) : L('打开剧本，拆成镜头', 'Open the script and split it into shots')}</span></button></div>`;
    const c = cells(f); const long = secs(f) > FULL;
    return `<div class="reel">${c.map((x) => frame(f, x, long ? 0 : FULL, lead)).join('')}</div>`;
  }
  function film(f, lead, line) {
    const cls = `film ${lead ? 'lead' : ''} ${line ? 'line' : ''} ${f.enter ? 'enter' : ''}`;
    return `<article class="${cls}" data-film="${f.id}"><div class="film-h">${line ? `<span class="mini">${thumb(f)}</span>` : ''}<a class="nm" href="#/canvas" data-act="hm-open" data-id="${f.id}">${esc(tx(f.name))}</a><span class="ft">${facts(f)}</span>${say(f)}<span class="sp"></span>
        <time>${L('修改于 ', 'Edited ')}${tx(f.at)}</time>
        <button class="dots" data-act="hm-dots" data-id="${f.id}" aria-label="${L('更多操作', 'More actions')}">${icon.dots}</button>${lead ? `<button class="go" data-act="hm-open" data-id="${f.id}">${L('继续', 'Resume')}</button>` : ''}</div>
      ${line ? '' : reel(f, lead)}</article>`;
  }
  /* 60 秒以内：每格宽度就是时长。更长的片子铺满整行，相邻镜头合并成段；失败、生成中、等决定的镜头始终单独显示 */
  const FULL = 60;
  function cells(f) {
    const all = f.shots.map((s, i) => ({ s, i, n: 1, d: s.d }));
    const max = 18;
    if (all.length <= max && secs(f) <= FULL * 1.5) return all;
    const own = (c) => ['gen', 'ko'].includes(c.s.st) || c.s.hold;
    const size = Math.ceil(all.length / (max - all.filter(own).length));
    const out = [];
    all.forEach((c) => {
      const p = out[out.length - 1];
      if (p && !own(c) && !own(p) && p.n < size && p.s.st === c.s.st) { p.n += 1; p.d += c.d; } else out.push(c);
    });
    return out;
  }
  function sinceAway() {
    const list = H.films;
    const n = list.reduce((a, f) => a + f.shots.filter((s) => s.isNew).length, 0);
    const bad = list.reduce((a, f) => a + count(f, 'ko'), 0);
    const ask = list.filter((f) => f.say && f.say.kind === 'ask').length;
    const zh = [n && `${n} 个镜头生成好了`, bad && `${bad} 个没有生成出来`, ask && `${ask} 件事等你决定`].filter(Boolean);
    const en = [n && `${n} shots finished`, bad && `${bad} did not generate`, ask && `${ask} decision waiting`].filter(Boolean);
    return zh.length ? L(`你离开后，${zh.join('，')}`, `While you were away: ${en.join(', ')}`) : '';
  }

  /* ---------- 班底 ---------- */
  function seat([k, role, ic]) {
    const id = H.crew[k]; let name; let at; let mark = I[ic];
    if (k === 'director') {
      const d = director();
      if (H.finding) { name = L('正在查找…', 'Looking…'); at = `<em>${L('查找这台电脑上的 agent', 'Checking this computer for agents')}</em>`; }
      else if (!d) { const n = DIRECTORS.filter((x) => x.st !== 'missing').length; name = L('选择助手', 'Choose an assistant'); at = `<em class="at-none">${L(`找到 ${n} 个`, `${n} found`)}</em>`; }
      else { name = tx(d.name); mark = d.id === 'builtin' ? I.agent : lg(d.id); at = d.own ? L('模型由你配置', 'Uses the model you set up') : L('在本机运行，对话联网', 'Runs here, chat online'); }
    } else if (H.dl[k] !== undefined) { name = M().models.find((m) => m.id === M().deploy[k][0]).name; at = L(`正在下载 ${H.dl[k]}%`, `Downloading ${H.dl[k]}%`); }
    else if (!id) { name = L('还没有模型', 'No model yet'); at = L('需要时再设置', 'Set up when needed'); }
    else if (local(id)) { const on = local(id).on !== !!H.off[id]; name = local(id).name; at = on ? `<em class="at-local">${L('本机', 'This computer')}</em>` : `<em class="at-none">${L('本机，未启动', 'This computer, stopped')}</em>`; }
    else { name = tx(API[id].name); at = `<em class="at-cloud">${L('云端，可能计费', 'Online, may cost money')}</em>`; }
    return `<button class="seat" data-act="hm-seat" data-k="${k}" id="seat-${k}">${mark}<span style="min-width:0"><small>${tx(role)}${at ? `<span style="opacity:.5">·</span> ${at}` : ''}</small><b>${name}</b></span>${I.down}${H.dl[k] !== undefined ? `<span class="dl"><i style="width:${H.dl[k]}%"></i></span>` : ''}</button>`;
  }
  function route() {
    const d = director(); const out = [];
    if (d) out.push(L(`对话和它读到的项目内容会发给${/^[A-Z]/.test(tx(d.to)) ? ' ' : ''}${tx(d.to)}。`, `Your chat, and the project content it reads, goes to ${tx(d.to)}.`));
    const nm = { image: T('图片', 'images'), video: T('视频', 'video'), audio: T('声音', 'sound') };
    const here = []; const away = []; const miss = [];
    Object.keys(nm).forEach((k) => { const id = H.crew[k]; if (!id || H.dl[k] !== undefined) miss.push(k); else (local(id) ? here : away).push(k); });
    const j = (a) => a.map((k) => tx(nm[k])).join(L('、', ', ')).replace(/(.*)(、|, )/, `$1${L('和', ' and ')}`);
    if (here.length) out.push(L(`${j(here)}在这台电脑上生成。`, `${j(here).replace(/^./, (c) => c.toUpperCase())} ${here.length > 1 || here[0] === 'image' ? 'are' : 'is'} generated on this computer.`));
    if (away.length) out.push(L(`${j(away)}的提示词和参考素材会发给 ${tx(API[H.crew[away[0]]].to)}。`, `Prompts and references for ${j(away)} go to ${tx(API[H.crew[away[0]]].to)}.`));
    if (miss.length === 3) out.push(L('还没有生成模型也能开始，可以先写剧本和分镜。', 'You can start without a generation model: write the script and storyboard first.'));
    else if (miss.includes('video')) out.push(L('还没有视频模型，可以先做到分镜图。', 'No video model yet, so you can go as far as storyboard images.'));
    return out.join(L('', ' '));
  }

  /* ---------- 首页 ---------- */
  const idea = () => (H.skill ? SKILLS.find((s) => s[0] === H.skill)[3] : IDEAS[H.idea % IDEAS.length]);
  const OPEN = () => ({ canvas: L('发送后打开画布', 'Then open Canvas'), chat: L('发送后打开对话', 'Then open Chat'), stay: L('发送后留在首页', 'Then stay here') });
  function composer() {
    const chips = [...(H.skill ? [['skill', I.spark, tx(SKILLS.find((s) => s[0] === H.skill)[1])]] : []), ...H.files.map((n, i) => [i, I.note, esc(n)])];
    const slim = H.scene === 'back' && !chips.length;
    return `<div class="hm-box ${slim ? 'slim' : ''}">
      ${pin('change', L('输入框沿用现有对话创作', 'Composer reuses the existing chat composer'), L('上半部分就是对话模式现有的输入框：附件、@、技能、发送。首页只多了两样：灰色示例可以按 Tab 直接填入；发送后去哪里可以选，留在首页就能接着派下一部。留在首页时 agent 能否在释放编辑权后继续，需要实测。', 'The top half is today’s chat composer. Home adds two things: press Tab to accept the example, and choose where to go after sending. Whether an agent keeps working after home releases the edit lease needs testing.'), 'right:14px;top:-10px')}
      <div class="hm-row"><div class="hm-in">${chips.length ? `<div class="hm-chips">${chips.map(([k, ic, t]) => `<span class="hm-chip">${ic}${t}<button data-act="hm-unchip" data-k="${k}" aria-label="${L('移除', 'Remove')}">${I.x}</button></span>`).join('')}</div>` : ''}
        <div style="position:relative"><textarea id="hmText" aria-label="${L('描述你想拍的片子', 'Describe the film you want to make')}">${esc(H.text)}</textarea>
        <div class="hm-ph" id="hmPh" style="inset:0 2px auto;${H.text ? 'display:none' : ''}">${esc(tx(idea()))}<kbd>Tab</kbd></div></div></div>
      <div class="hm-tools">
        <button class="hm-link" data-act="hm-attach" aria-label="${L('添加剧本或素材', 'Add a script or media')}" title="${L('添加剧本或素材', 'Add a script or media')}">${I.upload}<span>${L('添加剧本或素材', 'Add a script or media')}</span></button>
        <button class="hm-link" data-act="hm-skill" aria-label="${L('使用技能', 'Use a skill')}" title="${L('使用技能', 'Use a skill')}">${I.spark}<span>${L('使用技能', 'Use a skill')}</span></button>
        <span class="spacer"></span>
        <button class="hm-link opt" data-act="hm-after">${OPEN()[H.open]}${I.down}</button>
        <button class="hm-send ${H.text || H.files.length ? '' : 'idle'}" id="hmSend" data-act="hm-send" aria-label="${L('发送', 'Send')}">${icon.up}</button></div></div>
      <div class="hm-crew">${SEATS.map(seat).join('')}
        ${pin('new', L('四个席位：谁来做，在哪里算', 'Four seats: who does it and where'), L('这是首页最想说清的一件事：你自己的 agent 和本地模型就在这里干活。把现有的“选择 agent”和“媒体模型”两个下拉换成四个席位。每一席都写明在本机还是云端。只有应用内部署的模型才标“本机”；填了 localhost 的服务不算，因为它可能是转发。第一次打开只列出找到的 agent，不替用户选，因为选它就决定了内容发给谁。从 NAS 或局域网访问时，“本机”要改成“运行 OpenDirector 的电脑”。', 'Replaces the agent and media model dropdowns with four seats, each saying whether it runs here or online. Only models deployed by the app are marked “This computer”. On first run we list the agents we find but never pick one, because that choice decides where content goes. Over a NAS or LAN, “This computer” must become “the computer running OpenDirector”.'), 'left:-10px;bottom:20px')}</div></div>
      <p class="hm-route" style="position:relative"><span id="hmRoute">${route()}</span>${pin('new', L('内容去向写在发送之前', 'Where content goes, stated before sending'), L('这句话随四个席位实时变化。我们不写“完全离线”或“数据不出本机”：Claude Code 这类 agent 在本机运行，但对话会发给它的模型服务。写清楚比笼统的“本地优先”更可信。', 'Updates live with the seats. We avoid “fully offline”: agents such as Claude Code run here, but their chat goes to a model service.'), 'left:-22px;top:0')}</p>`;
  }
  const lede = () => (H.mac === 'none' ? L('项目存在你自己的电脑里，用你自己的 agent 来做', 'Your projects stay on your computer. Your own agents do the work') : L('项目存在你自己的电脑里，用你自己的 agent 和本地模型来做', 'Your projects stay on your computer. Your own agents and local models do the work'));
  const homeBody = () => {
    const first = H.scene === 'first'; const films = H.films;
    const alt = first ? '' : `<div class="hm-alt"><button class="hm-link" data-act="hm-eg">${I.book}${L('示例', 'Examples')}</button></div>`;
    const shown = films.slice(0, 5);
    const body = first ? firstRun() : `
      <div class="hm-sec" style="position:relative"><h2>${L('继续创作', 'Continue')}</h2><p id="hmAway">${sinceAway()}</p>
        ${pin('new', L('项目是一条胶片，不是一张封面', 'A project is a strip of film, not a cover'), L('每一格是一个镜头，有画面、草图、文字、生成中、失败五种样子，一眼看出拍到哪了。60 秒以内的片子，格子宽度就是时长；更长的铺满整行，相邻镜头合并，失败和等你决定的始终单独显示。只有图片的项目显示图片。数据来自项目快照；列表接口要加镜头摘要和缩略图，视频抽帧的开销要实测。#1409 正在改同一个文件，需要排在它后面。', 'Each frame is a shot: footage, sketch, text, generating or failed. Up to 60 seconds, width equals length; longer films fill the row and merge neighbours, while failures and open questions stay separate. The list API needs a shot summary, and thumbnail cost needs testing. #1409 is changing the same file.'), 'left:-22px;top:2px')}
        ${pin('ask', L('离开后发生了什么', 'What happened while you were away'), L('本地生成慢，agent 也会在你走开时继续。回来先看到结果、失败和等你决定的事，并且能在首页直接回答。待决策：回答问题的接口今天需要编辑权，而首页不应占用编辑权；项目在别的窗口打开时怎么办，要先定。', 'Local generation is slow and agents keep working. Home shows results, failures and questions, and lets you answer in place. To decide: answering needs an edit session today, and home should not hold one.'), 'right:0;top:2px')}</div>
      <div id="hmFilms">${shown.map((f, i) => film(f, i === 0)).join('')}</div>
      ${films.length > shown.length ? `<div class="hm-more"><a class="hm-link" href="#/projects">${L(`查看全部 ${films.length} 个项目`, `See all ${films.length} projects`)}</a></div>` : ''}`;
    return `<div class="hm-head"><div class="hm-ti"><h1>${L('从一个想法开始', 'Start from an idea')}</h1><p>${lede()}</p></div>${alt}</div>${composer()}${body}`;
  };
  const page = (title, body) => ({ wide: true, title, after, html: `${top()}<div class="hm" data-drop="${L('放开，用这个文件新建项目', 'Drop to start a project from this file')}">${body}</div>` });
  P.home = () => page(L('首页', 'Home'), H.q ? projBody() : homeBody());
  P.projects = () => page(L('全部项目', 'All projects'), projBody());
  const top = () => `<header class="hm-top"><button class="dots" data-act="hm-side" aria-label="${L('显示或隐藏侧栏', 'Show or hide the sidebar')}">${I.panel}</button><span class="hm-saved"><i></i>${L('项目保存在本机', 'Projects saved on this computer')}</span><span class="spacer"></span><label class="hm-search">${I.search}<input id="hmQ" placeholder="${L('搜索项目', 'Search projects')}" value="${esc(H.q)}" aria-label="${L('搜索项目', 'Search projects')}"></label>
    <div class="hm-lang"><button data-lang="zh" class="${S.lang === 'zh' ? 'on' : ''}">中文</button><button data-lang="en" class="${S.lang === 'en' ? 'on' : ''}">EN</button></div></header>`;
  function firstRun() {
    const w = H.films.find((f) => f.id === 'win') || seedFilms()[1];
    return `<div class="hm-sec" style="position:relative"><h2>${L('先看一部拍完的', 'See a finished one first')}</h2><p>${L('打开它的画布，每个镜头的提示词和参考都能改', 'Open its canvas and change the prompt or references of any shot')}</p>
        ${pin('idea', L('第一次打开：不登录，不先装模型', 'First run: no sign-in, no model download first'), L('没有项目时不放占位卡，放一部真实完成的片子。《我们还能赢》已经在仓库文档里，建议做成随产品提供的示例项目（今天的示例是另外两个，需要联网下载）。模型在后台下载，不挡住写剧本。', 'Instead of placeholders, show a real finished film. We suggest shipping “We Can Still Win” as an example project; today’s two examples are downloads.'), 'left:-22px;top:2px')}</div>
      ${film({ ...w, at: null }, true).replace(/<time>.*?<\/time>/, '').replace(/<button class="dots".*?<\/button>/, '').replace(L('继续', 'Resume') + '</button>', L('打开示例', 'Open example') + '</button>')}
      <div class="eg">${I.image}<b>${L('图像创作示例画布', 'Image creation example canvas')}</b><span>${L('图片生成、主体替换与参考素材的入门示例，下载约 28 MB', 'Image generation, subject replacement and references. About 28 MB to download')}</span><button class="act" data-act="hm-egdl">${L('下载并打开', 'Download and open')}</button></div>
      <div class="eg">${I.video}<b>${L('视频创作示例画布', 'Video creation example canvas')}</b><span>${L('时间线、文生视频与图生视频的组合示例，下载约 26 MB', 'Timeline with text-to-video and image-to-video. About 26 MB to download')}</span><button class="act" data-act="hm-egdl">${L('下载并打开', 'Download and open')}</button></div>`;
  }

  /* ---------- 全部项目 ---------- */
  const FILT = () => [['all', L('全部', 'All'), () => true], ['run', L('进行中', 'In progress'), (f) => count(f, 'gen', 'wait') || (f.say && f.say.who)], ['need', L('要处理', 'Needs attention'), (f) => count(f, 'ko') || (f.say && f.say.kind === 'ask')], ['raw', L('还没有画面', 'No footage yet'), (f) => !count(f, 'done') && !f.stills]];
  const projBody = () => {
    const q = H.q.trim().toLowerCase();
    const films = H.scene === 'first' ? [] : H.films;
    const hit = (f) => !q || [f.name.zh, f.name.en, ...f.shots.map((s) => tx(s.t) || '')].some((v) => String(v).toLowerCase().includes(q));
    const list = films.filter(FILT().find((x) => x[0] === H.filter)[2]).filter(hit);
    if (H.sort === 'name') list.sort((a, b) => tx(a.name).localeCompare(tx(b.name), S.lang === 'en' ? 'en' : 'zh-CN'));
    const groups = H.group ? [[L('守灯人系列', 'The Keeper series'), list.filter((f) => f.serie === 'light')], [L('未归入系列', 'Not in a series'), list.filter((f) => f.serie !== 'light')]].filter((g) => g[1].length) : [[null, list]];
    return `<div class="hm-head"><h1>${L('全部项目', 'All projects')}</h1></div>
        <div class="pj-bar" style="position:relative">${FILT().map(([k, t, fn]) => `<button class="tabx ${H.filter === k ? 'on' : ''}" data-act="hm-filter" data-k="${k}" aria-pressed="${H.filter === k}">${t}<small>${films.filter(fn).length}</small></button>`).join('')}<span class="spacer"></span><button class="tabx ${H.group ? 'on' : ''}" data-act="hm-group" aria-pressed="${H.group}">${L('按系列分组（规划中）', 'Group by series (planned)')}</button>
          <button class="tabx" data-act="hm-sort">${H.sort === 'name' ? L('按名称', 'By name') : L('最近修改', 'Last edited')}</button>
          <button class="tabx ${H.view === 'line' ? 'on' : ''}" data-act="hm-view" aria-pressed="${H.view === 'line'}">${L('紧凑列表', 'Compact list')}</button>
          ${pin('ask', L('系列分组需要新的存储', 'Series need new storage'), L('短剧和连载需要把多部片子放在一起管理。今天项目只有名字，没有文件夹、标签或系列，要新增后端能力，建议放在第二期。筛选和搜索镜头文字用现有快照就能做。', 'Serial work needs films grouped together. Projects have no folders, tags or series today, so this needs backend work: phase two. Filters and shot-text search work with existing snapshots.'), 'right:0;top:-24px')}</div>
        ${list.length ? groups.map(([t, l]) => `${t ? `<div class="serie">${t}<small>${L(`${l.length} 部，共 ${mmss(l.reduce((a, f) => a + secs(f), 0))}`, `${l.length} films, ${mmss(l.reduce((a, f) => a + secs(f), 0))} in total`)}</small></div>` : ''}${l.map((f) => film(f, false, H.view === 'line')).join('')}`).join('') : `<div class="none">${films.length ? L('没有符合条件的项目。换个词，或选“全部”。', 'No projects match. Try another word, or choose All.') : L('还没有项目。回到首页，用一句话开始。', 'No projects yet. Go to Home and start with one line.')}</div>`}`;
  };

  /* ---------- 渲染后绑定 ---------- */
  const mute = () => H.films.forEach((f) => { delete f.enter; f.shots.forEach((s) => delete s.from); });
  /* 进度更新只替换变化的区域：正在输入的文字、输入法组字和键盘焦点都不受影响 */
  const keyOf = (n) => {
    if (!n || n === document.body || !n.dataset) return null;
    if (n.id) return `#${n.id}`;
    return n.dataset.act ? `[data-act="${n.dataset.act}"]${['id', 'shot', 'k'].map((k) => (n.dataset[k] !== undefined ? `[data-${k}="${n.dataset[k]}"]` : '')).join('')}` : null;
  };
  const focusKey = (k) => { const n = k && document.querySelector(k); if (n) n.focus({ preventScroll: true }); };
  function paint() {
    if (!isHome()) return;
    if (document.querySelector('.pop, #layer .modal')) { OD.refresh(true); return; }
    const k = keyOf(document.activeElement); const put = (id, v) => { const n = document.getElementById(id); if (n) n.innerHTML = v; };
    SEATS.forEach((x) => { const o = document.getElementById(`seat-${x[0]}`); if (o) o.outerHTML = seat(x); });
    put('hmRoute', route()); put('hmAway', sinceAway()); put('side', OD.side(OD.route()));
    if (document.getElementById('hmFilms')) put('hmFilms', H.films.slice(0, 5).map((f, i) => film(f, i === 0)).join(''));
    else if (OD.route() === 'projects' || H.q) { document.querySelector('.hm').innerHTML = projBody(); document.querySelectorAll('.hm .pin').forEach((n) => n.remove()); }
    bindFrames(); mute();
    if (document.activeElement === document.body) focusKey(k);
  }
  const bindFrames = () => document.querySelectorAll('.fr[data-shot]').forEach((n) => { if (n.dataset.b) return; n.dataset.b = 1; n.addEventListener('mouseenter', () => peek(n)); n.addEventListener('mouseleave', unpeek); });
  function after(main) {
    const q = main.querySelector('#hmQ');
    q.addEventListener('input', () => {
      H.q = q.value;
      main.querySelector('.hm').innerHTML = H.q || OD.route() === 'projects' ? projBody() : homeBody();
      main.querySelectorAll('.hm .pin').forEach((n) => n.remove());
      bindBody(main);
    });
    q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && q.value) { q.value = ''; q.dispatchEvent(new Event('input')); } });
    bindBody(main);
    setTimeout(tickStart, 0);
  }
  function bindBody(main) {
    const t = main.querySelector('#hmText');
    if (t) {
      const ph = main.querySelector('#hmPh'); const send = main.querySelector('#hmSend');
      const sync = () => { H.text = t.value; ph.style.display = t.value ? 'none' : ''; send.classList.toggle('idle', !t.value.trim() && !H.files.length); const lo = t.closest('.slim') ? 24 : 48; t.style.height = `${lo}px`; t.style.height = `${Math.min(168, Math.max(lo, t.scrollHeight))}px`; };
      t.addEventListener('input', sync);
      t.addEventListener('keydown', (e) => {
        if (e.key === 'Tab' && !e.shiftKey && !t.value) { e.preventDefault(); t.value = tx(idea()); sync(); }
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); A['hm-send'](); }
      });
      if (H.text) sync();
    }
    bindFrames(); mute();
  }
  let pk = null; let pkT = null;
  const unpeek = () => { clearTimeout(pkT); if (pk) pk.remove(); pk = null; };
  function peek(n) {
    unpeek();
    pkT = setTimeout(() => {
      const f = H.films.find((x) => x.id === n.dataset.id); const s = f && f.shots[+n.dataset.shot]; if (!s || !n.isConnected) return;
      pk = document.createElement('div'); pk.className = 'peek';
      pk.innerHTML = `${s.img && s.st !== 'ko' ? `<img src="${IMG}${s.img}.webp" alt="">` : ''}<div><b>${+n.dataset.n > 1 ? L(`第 ${+n.dataset.shot + 1} 到 ${+n.dataset.shot + +n.dataset.n} 镜`, `Shots ${+n.dataset.shot + 1} to ${+n.dataset.shot + +n.dataset.n}`) : `${L(`第 ${+n.dataset.shot + 1} 镜`, `Shot ${+n.dataset.shot + 1}`)}${L('，', ', ')}${L(`${s.d} 秒`, `${s.d} s`)}`}</b>${esc(tx(s.t))}<br><span>${s.st === 'gen' ? L(`生成中 ${s.p}%`, `Generating ${s.p}%`) : SHOT_ST()[s.st]}</span></div>`;
      document.body.appendChild(pk);
      const r = n.getBoundingClientRect(); const h = pk.offsetHeight;
      pk.style.left = `${Math.min(Math.max(12, r.left + r.width / 2 - 165), innerWidth - 342)}px`;
      pk.style.top = `${r.top - h - 10 > 44 ? r.top - h - 10 : r.bottom + 10}px`;
    }, 260);
  }
  window.addEventListener('hashchange', () => { unpeek(); H.q = ''; clearTimeout(H.go); if (innerWidth <= 900) document.body.classList.remove('side-off'); }, true);
  window.addEventListener('scroll', unpeek, true);

  /* ---------- 模拟进度 ---------- */
  function tickStart() {
    if (OD.timers.hm) return;
    OD.loop('hm', 1100, () => {
      let change = false;
      Object.keys(H.dl).forEach((k) => { H.dl[k] += 4; change = true; if (H.dl[k] >= 100) { delete H.dl[k]; H.crew[k] = M().deploy[k][0]; if (H.have) H.have.push(H.crew[k]); OD.toast(L(`${local(H.crew[k]).name} 可以用了`, `${local(H.crew[k]).name} is ready to use`)); } });
      if (H.scene === 'back') H.films.forEach((f) => {
        const s = f.shots.find((x) => x.st === 'gen');
        if (s) {
          s.p += 3;
          if (s.p >= 100) { s.from = s.img; if (s.to) s.img = s.to; s.st = 'done'; s.isNew = true; delete s.p; change = true; if (f.say && f.say.until === f.shots.indexOf(s)) delete f.say; } else {
            const n = document.querySelector(`.fr[data-id="${f.id}"][data-shot="${f.shots.indexOf(s)}"]`);
            if (n) { n.querySelector('.bd').textContent = `${s.p}%`; n.querySelector('.pg').style.width = `${s.p}%`; }
          }
        } else { const w = f.shots.find((x) => x.st === 'wait'); if (w) { w.st = 'gen'; w.p = 2; change = true; } }
        if (f.steps && f.steps.length && (f.wait = (f.wait || 0) + 1) > 2) { f.wait = 0; f.steps.shift()(f); change = true; }
      });
      if (change) paint();
      return true;
    });
  }
  function findAgents() { H.finding = true; setTimeout(() => { H.finding = false; paint(); }, 1500); }

  /* ---------- 动作 ---------- */
  let from = null;
  const back = () => setTimeout(() => { if (document.activeElement === document.body && isHome() && !document.querySelector('.pop, #layer .modal')) focusKey(from); }, 40);
  const rr = () => { OD.closePop(true); OD.refresh(); back(); };
  const pop = (el, html, w, o) => {
    from = keyOf(el);
    const p = OD.pop(el, html, { cls: 'hp', w, below: true, ...o });
    if (p) { const n = p.querySelector('button'); if (n) n.focus({ preventScroll: true }); }
    return p;
  };
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });
  const omc = OD.onModalClose; OD.onModalClose = () => { if (omc) omc(); back(); };
  const film1 = (id) => H.films.find((f) => f.id === id);
  const oi = (ic, b, s, act, o = {}) => `<${act ? 'button' : 'div'} class="oi ${o.cur ? 'cur' : ''} ${o.off ? 'off' : ''} ${o.cls || ''}" ${act ? `data-act="${act}"` : ''} ${o.d || ''}>${ic}<span class="c"><b>${b}</b>${s ? `<span>${s}</span>` : ''}</span>${o.r || ''}</${act ? 'button' : 'div'}>`;

  A['hm-open'] = (el) => { unpeek(); const id = el.dataset.id; location.hash = { keeper: '#/canvas', win: '#/canvas' }[id] || '#/canvas/blank'; OD.toast(L('原型里统一打开示例画布', 'The prototype opens a sample canvas here')); };
  A['hm-blank'] = () => { OD.closePop(true); location.hash = '#/canvas/blank'; };
  A['hm-egdl'] = () => OD.toast(L('正在下载示例，完成后自动打开（原型不会真的下载）', 'Downloading the example. It opens when ready (not a real download)'));
  A['hm-unchip'] = (el) => { if (el.dataset.k === 'skill') H.skill = null; else H.files.splice(+el.dataset.k, 1); OD.refresh(); };
  A['hm-filter'] = (el) => { H.filter = el.dataset.k; OD.refresh(); };
  A['hm-sort'] = () => { H.sort = H.sort === 'name' ? 'at' : 'name'; OD.refresh(); };
  A['hm-view'] = () => { H.view = H.view === 'line' ? 'reel' : 'line'; OD.refresh(); };
  A['hm-side'] = () => { document.body.classList.toggle('side-off'); };
  A['hm-group'] = () => { H.group = !H.group; OD.refresh(); };

  A['hm-eg'] = (el) => pop(el, `<h4>${L('可编辑的示例画布', 'Editable example canvases')}</h4>${oi(I.image, L('图像创作示例画布', 'Image creation example canvas'), L('下载约 28 MB', 'About 28 MB to download'), 'hm-egdl')}${oi(I.video, L('视频创作示例画布', 'Video creation example canvas'), L('下载约 26 MB', 'About 26 MB to download'), 'hm-egdl')}`, 290, { right: true });
  A['hm-more'] = (el) => pop(el, `${oi(I.terminal, L('Agent 与集成', 'Agents and integrations'), '', 'go', { d: 'data-href="#/integrations"' })}${oi(I.book, L('提示词框架', 'Prompt frameworks'), '', 'go', { d: 'data-href="#/prompts"' })}${oi(I.tool, L('专业工具', 'Pro tools'), '', 'go', { d: 'data-href="#/tools"' })}${oi(I.globe, L('API 接入', 'API access'), '', 'go', { d: 'data-href="#/cloud"' })}`, 216);
  A['hm-attach'] = (el) => pop(el, `${[[I.note, L('剧本或表格', 'Script or spreadsheet'), 'DOCX, XLSX, CSV', L('雨夜便利店.docx', 'Rainy night store.docx')], [I.image, L('图片、视频、音频', 'Images, video, audio'), L('作为参考素材', 'Used as references'), L('灯塔参考.jpg', 'lighthouse-ref.jpg')], [I.canvas, L('画布归档', 'Canvas archive'), L('从另一台电脑导出的项目', 'A project exported from another computer'), L('守灯人.canvas', 'the-keeper.canvas')]].map(([ic, b, s, n]) => oi(ic, b, s, 'hm-file', { d: `data-n="${esc(n)}"` })).join('')}<p>${L('也可以把文件直接拖进这个页面。', 'You can also drop files anywhere on this page.')}</p>`, 280);
  A['hm-file'] = (el) => { H.files.push(el.dataset.n); if (!H.text && /docx/.test(el.dataset.n)) H.text = L('把这份剧本拆成分镜，先出草图给我看', 'Split this script into shots and show me sketches first'); if (OD.route() !== 'home') location.hash = '#/home'; rr(); };
  A['hm-skill'] = (el) => pop(el, `${SKILLS.map(([id, n, d]) => oi(I.spark, tx(n), tx(d), 'hm-skillset', { d: `data-id="${id}"`, cur: H.skill === id })).join('')}<hr>${oi(I.folder, L('管理全部技能', 'Manage all skills'), '', 'go', { d: 'data-href="#/recipes"' })}`, 300);
  A['hm-skillset'] = (el) => { H.skill = H.skill === el.dataset.id ? null : el.dataset.id; rr(); };
  A['hm-after'] = (el) => pop(el, [['canvas', I.canvas, L('打开画布', 'Open Canvas'), L('看着镜头一个个放上来', 'Watch shots land one by one')], ['chat', I.chat, L('打开对话', 'Open Chat'), L('先把故事聊清楚', 'Talk the story through first')], ['stay', I.home, L('留在首页', 'Stay on Home'), L('让它先做，接着派下一部', 'Let it work and hand off the next one')]].map(([k, ic, b, s]) => oi(ic, b, s, 'hm-afterset', { d: `data-k="${k}"`, cur: H.open === k })).join(''), 260, { right: true });
  A['hm-afterset'] = (el) => { H.open = el.dataset.k; rr(); };

  A['hm-dots'] = (el) => { const id = el.dataset.id; pop(el, `${oi(I.canvas, L('打开画布', 'Open Canvas'), '', 'hm-open', { d: `data-id="${id}"` })}${oi(I.chat, L('打开对话', 'Open Chat'), '', 'hm-open', { d: `data-id="${id}"` })}<hr>${oi(I.text, L('重命名', 'Rename'), '', 'hm-rename', { d: `data-id="${id}"` })}${oi(I.export, L('导出画布归档', 'Export canvas archive'), '', 'toast', { d: `data-msg="${L('会保存一个 .canvas 文件（原型不会真的导出）', 'Saves a .canvas file (not a real export)')}"` })}<hr>${oi(I.x, L('删除…', 'Delete…'), '', 'hm-del', { d: `data-id="${id}"`, cls: 'danger' })}`, 200, { right: true }); };
  A['hm-rename'] = (el) => {
    const f = film1(el.dataset.id); OD.closePop(true);
    const m = OD.modal(L('重命名项目', 'Rename project'), `<input id="hmName" type="text" value="${esc(tx(f.name))}" style="width:100%;height:36px;padding:0 10px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel-2)"><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-act="close">${L('取消', 'Cancel')}</button><button class="btn primary" id="hmNameOk">${L('重命名', 'Rename')}</button></div>`);
    const i = m.querySelector('#hmName'); i.select();
    const ok = () => { const v = i.value.trim(); if (!v) return; f.name = T(v, v); OD.closeModal(); OD.refresh(); };
    m.querySelector('#hmNameOk').onclick = ok; i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) ok(); };
  };
  A['hm-del'] = (el) => {
    const f = film1(el.dataset.id); OD.closePop(true);
    const busy = count(f, 'gen', 'wait') || (f.say && f.say.who);
    const m = OD.modal(busy ? L('现在不能删除', 'Can’t delete right now') : L('删除项目', 'Delete project'), `<div>${busy ? L(`《${esc(tx(f.name))}》还有任务在进行。等它完成，或先打开项目停止任务。`, `“${esc(tx(f.name))}” still has work in progress. Wait for it to finish, or open the project and stop it.`) : L(`《${esc(tx(f.name))}》会移到系统回收站，要从回收站里恢复。`, `“${esc(tx(f.name))}” moves to your system’s recycle bin. Restore it from there.`)}</div><div class="row" style="justify-content:flex-end;margin-top:16px"><button class="btn" data-act="close">${busy ? L('知道了', 'OK') : L('取消', 'Cancel')}</button>${busy ? '' : `<button class="btn" id="hmDel" style="color:var(--h-bad)">${L('删除', 'Delete')}</button>`}</div>`);
    (m.querySelector('#hmDel') || m.querySelector('[data-act=close]')).focus(); const b = m.querySelector('#hmDel'); if (b) b.onclick = () => { H.films = H.films.filter((x) => x !== f); OD.closeModal(); OD.refresh(); OD.toast(L('已移到系统回收站', 'Moved to the recycle bin')); };
  };

  /* agent 的问题直接在首页回答 */
  A['hm-ask'] = (el) => pop(el, `<h4>${L('第 5 镜，“他拉紧雨衣”', 'Shot 5, “He pulls his raincoat tight”')}</h4><div class="pick">${[['lh-man-coat', L('沿用黄色雨衣', 'Keep the yellow coat')], ['lh-red-coat', L('换成红色雨衣', 'Switch to the red coat')]].map(([i, t]) => `<button data-act="hm-answer" data-v="${i}"><img src="${IMG}${i}.webp" alt=""><span>${t}</span></button>`).join('')}</div><hr>${oi(I.chat, L('在对话里回复', 'Reply in Chat'), '', 'hm-open', { d: 'data-id="keeper"' })}`, 360);
  A['hm-answer'] = (el) => { const f = film1('keeper'); const s = f.shots[4]; s.to = el.dataset.v; s.st = 'wait'; delete s.hold; f.say = { who: 'claudecode', kind: '', until: 4, text: T('Claude Code 接着做，第 5 镜已排队', 'Claude Code is carrying on; shot 5 is queued'), short: T('继续编排镜头', 'Arranging shots') }; rr(); };
  /* 失败：给选择，不替用户换模型或切云端 */
  A['hm-fix'] = (el) => pop(el, !vram() ? `<p style="margin-top:8px">${L('视频服务没有在限定时间内返回。提示词和参考图都还在。再试一次可能会再次计费。', 'The video service didn’t respond in time. The prompt and references are still there. Trying again may cost money again.')}</p>${oi(I.refresh, L('再试一次', 'Try again'), L('仍用 MiniMax H3 官方 API', 'Still using the MiniMax H3 API'), 'hm-retry')}${oi(I.canvas, L('打开这一镜', 'Open this shot'), L('先改提示词或参考图', 'Change the prompt or references first'), 'hm-open', { d: 'data-id="cat"' })}` : `<p style="margin-top:8px">${L('这一镜按 768p 生成时显存不够。提示词和参考图都还在。', 'There wasn’t enough VRAM for this shot at 768p. The prompt and references are still there.')}</p>${[[I.refresh, L('降到 480p 再试一次', 'Try again at 480p'), L('在这台电脑上生成', 'Generated on this computer')], [I.chip, L('先停掉图片模型再试', 'Stop the image model, then retry'), L('腾出显存，画质不变', 'Frees VRAM and keeps the quality')], [I.globe, L('这一镜改用官方 API', 'Use the online API for this shot'), L('提示词和参考图会发给 MiniMax，可能计费', 'Sends the prompt and references to MiniMax and may cost money')]].map(([ic, b, s]) => oi(ic, b, s, 'hm-retry')).join('')}`, 330);
  A['hm-retry'] = () => { const f = film1('cat'); const s = f.shots[3]; s.st = 'wait'; delete f.say; rr(); };

  /* 班底弹层 */
  const stOf = (d) => (d.st === 'login' && H.login[d.id] ? 'ready' : d.st);
  A['hm-seat'] = (el) => {
    const k = el.dataset.k; H.last = k;
    if (k === 'director') {
      const row = (d) => { const st = stOf(d); return oi(d.id === 'builtin' ? I.agent : lg(d.id), tx(d.name), '', st === 'ready' ? 'hm-dir' : 'hm-dirset', { d: `data-id="${d.id}"`, cur: H.crew.director === d.id, off: st !== 'ready', r: `<span class="s">${{ ready: H.crew.director === d.id ? I.check.replace('<svg', '<svg style="width:15px;display:block"') : (d.own ? L('已配置', 'Set up') : L('已登录', 'Signed in')), login: L('需要登录', 'Sign in needed'), missing: L('没有安装', 'Not installed') }[st]}</span>` }); };
      const have = DIRECTORS.filter((d) => d.st !== 'missing'); const no = DIRECTORS.filter((d) => d.st === 'missing');
      pop(el, `<h4>${L('这台电脑上的 agent', 'Agents on this computer')}</h4>${have.map(row).join('')}${row(BUILTIN)}<hr><h4>${L('还可以安装', 'You can also install')}</h4>${no.map(row).join('')}`, 300);
      return;
    }
    const m = M(); const cur = H.crew[k]; const dl = H.dl[k];
    const mine = mods().filter((x) => x.seat === k);
    const dep = m.deploy[k];
    const rows = H.have && !mine.length ? (dep ? oi(I.chip, local(dep[0]).name, dl !== undefined ? L(`正在下载 ${dl}%，可以先写剧本`, `Downloading ${dl}%. You can write the script meanwhile`) : dep[1] ? L(`下载 ${dep[1]}，磁盘还剩 ${m.disk} GB`, `${dep[1]} to download, ${m.disk} GB free`) : L(`磁盘还剩 ${m.disk} GB`, `${m.disk} GB free`), dl !== undefined ? '' : 'hm-deploy', { d: `data-k="${k}"`, r: `<span class="s">${dl !== undefined ? '' : L('部署', 'Deploy')}</span>` }) : '')
      : mine.map((x) => { const on = x.on !== !!H.off[x.id]; return oi(I.chip, x.name, tx(x.what) + (on ? '' : L('，未启动', ', stopped')), 'hm-use', { d: `data-k="${k}" data-id="${x.id}"`, cur: cur === x.id, r: cur === x.id ? `<span class="s">${I.check.replace('<svg', '<svg style="width:15px;display:block"')}</span>` : '' }); }).join('');
    const api = { image: 'api-image', video: 'api-video', audio: 'api-audio' }[k];
    pop(el, `<h4>${L('在这台电脑上生成', 'Generate on this computer')}</h4>${rows || `<p>${tx((m.miss || {})[k]) || ''}</p>`}<h4>${L('发到云端生成', 'Generate online')}</h4>${oi(I.globe, tx(API[api].name), L(`提示词和参考素材发给 ${tx(API[api].to)}，可能计费`, `Prompts and references go to ${tx(API[api].to)} and may cost money`), 'hm-use', { d: `data-k="${k}" data-id="${api}"`, cur: cur === api })}<hr>${oi(I.gear, L('管理模型', 'Manage models'), '', 'go', { d: 'data-href="#/models"' })}`, 330);
  };
  A['hm-dir'] = (el) => { H.crew.director = el.dataset.id; rr(); };
  A['hm-dirset'] = (el) => {
    const d = DIRECTORS.find((x) => x.id === el.dataset.id); OD.closePop(true); const a = document.getElementById('seat-director');
    pop(a, d.st === 'login' ? `<h4>${L(`登录 ${d.name}`, `Sign in to ${d.name}`)}</h4><p>${L('在这台电脑的终端里运行下面的命令，然后重新检查。', 'Run this in a terminal on this computer, then check again.')}</p><div class="cmd">${d.cmd}<button class="act" data-act="toast" data-msg="${L('已复制', 'Copied')}">${L('复制', 'Copy')}</button></div><div class="foot"><button class="go" data-act="hm-login" data-id="${d.id}">${L('重新检查', 'Check again')}</button></div>`
      : `<h4>${d.name}</h4><p>${L('装好以后回来重新检查，就能让它来做。它使用自己的账号和模型。', 'Install it, then check again to use it here. It uses its own account and models.')}</p><div class="foot"><button class="go" data-act="go" data-href="#/integrations">${L('查看安装方法', 'How to install')}</button></div>`, 320);
  };
  A['hm-login'] = (el) => { H.login[el.dataset.id] = true; H.crew.director = el.dataset.id; rr(); OD.toast(L('已登录，可以用了', 'Signed in and ready')); };
  A['hm-use'] = (el) => { H.crew[el.dataset.k] = el.dataset.id; delete H.dl[el.dataset.k]; rr(); };
  A['hm-deploy'] = (el) => { H.dl[el.dataset.k] = 1; rr(); };

  A['hm-machine'] = (el) => {
    const m = M();
    pop(el, `<h4>${L('这台电脑', 'This computer')}</h4><div class="stat"><span>${m.sub}</span><b>${m.name}</b></div><div class="stat"><span>${tx(m.memLabel)}${L('，整机占用', ', whole machine')}</span><b>${m.mem[0]} / ${m.mem[1]} GB</b></div><div style="padding:0 10px"><span class="hm-meter"><i style="width:${(m.mem[0] / m.mem[1]) * 100}%"></i></span></div><div class="stat"><span>${L('磁盘可用', 'Disk free')}</span><b>${m.disk} GB</b></div><hr>
      ${mods().length ? mods().map((x) => { const on = x.on !== !!H.off[x.id]; return `<div class="oi">${I.chip}<span class="c"><b>${x.name}</b><span>${tx(x.what)}</span></span><button class="sw" role="switch" aria-checked="${on}" aria-label="${x.name}" data-act="hm-sw" data-id="${x.id}"></button></div>`; }).join('') : `<p>${m.models.length ? L('还没有部署本地模型。', 'No local models deployed yet.') : L('这台电脑没有可用的本地配置，仍可使用云端 API。', 'No local setup is available on this computer. Online APIs still work.')}</p>`}
      <hr>${oi(I.gear, L('管理模型和磁盘', 'Manage models and disk'), '', 'go', { d: 'data-href="#/models"' })}`, 320);
  };
  A['hm-sw'] = (el) => {
    const id = el.dataset.id; H.off[id] = !H.off[id]; el.setAttribute('aria-checked', String(local(id).on !== !!H.off[id]));
    SEATS.forEach((x) => { const o = document.getElementById(`seat-${x[0]}`); if (o) o.outerHTML = seat(x); });
    document.querySelector('.hs-mac > span').textContent = `${onN() ? L(`${onN()} 个模型已启动`, `${onN()} running`) : L('没有启动模型', 'No models running')}${L('，剩 ', ', ')}${M().disk} GB${L('', ' free')}`;
  };
  A['hm-gear'] = (el) => pop(el, `<h4>${L('打开 OpenDirector 时', 'When OpenDirector opens')}</h4>${[['home', L('显示首页', 'Show Home')], ['last', L('直接回到上次的项目', 'Go straight to the last project')]].map(([k, t]) => oi(k === 'home' ? I.home : I.canvas, t, '', 'hm-start', { d: `data-k="${k}"`, cur: keep.start === k })).join('')}<hr>${oi(I.gear, L('全部设置', 'All settings'), '', 'go', { d: 'data-href="#/models"' })}`, 260);
  A['hm-start'] = (el) => { keep.start = el.dataset.k; OD.closePop(true); OD.toast(keep.start === 'home' ? L('下次打开时显示首页', 'Home will show next time') : L('下次直接回到上次的项目', 'Next time you’ll go straight to your last project')); };

  /* 发送：建项目，交给助手 */
  A['hm-send'] = () => {
    const t = H.text.trim() || (H.files[0] || '').replace(/\.\w+$/, '');
    if (!t) { const n = document.getElementById('hmText'); if (n) n.focus(); return; }
    const d = director();
    if (!d) { const n = document.getElementById('seat-director'); n.classList.add('nudge'); OD.toast(L('先选一个助手，你写的内容会保留', 'Choose an assistant first. Your text is kept')); return; }
    const lead = t.replace(/^[\s，。、,.!?！？：:“”"]+/, '').split(/[，。！？!?\n]|[,.](?=\s|$)/)[0].trim();
    const nm = (/^[\x00-\x7f]+$/.test(lead) ? lead.slice(0, 32).replace(/(.{12,})\s\S*$/, (m, a) => (lead.length > 32 ? a : m)) : lead.slice(0, 14)) || L('未命名项目', 'Untitled');
    const dn = typeof d.name === 'string' ? T(d.name, d.name) : d.name;
    const say = (zh, en, kind = '', o = {}) => ({ who: d.id, kind, text: T(`${dn.zh} ${zh}`, `${dn.en} ${en}`), short: T(zh, en), ...o });
    const beats = [[6, T('开场', 'Opening')], [8, T('人物出现', 'The character appears')], [8, T('事情变了', 'Something changes')], [10, T('最高点', 'The peak')], [6, T('结尾', 'Ending')]];
    const f = { id: `n${H.n += 1}`, name: T(nm, nm), at: T('刚刚', 'just now'), shots: [], enter: true, stage: T('剧本写好后，镜头会出现在这里', 'Shots appear here once the script is ready'), empty: T('新项目', 'New project'),
      say: say('正在写剧本', 'is writing the script'),
      steps: [(x) => { x.shots = beats.slice(0, 2).map(([a, b]) => ({ d: a, st: 'tx', t: b })); x.say = say('正在拆分镜', 'is splitting it into shots'); }, (x) => { x.shots = beats.map(([a, b]) => ({ d: a, st: 'tx', t: b })); }, (x) => { x.say = say('写好了分镜，等你看', 'finished the storyboard for you to review', 'ask', { act: 'hm-open', label: T('打开看看', 'Review') }); }] };
    if (H.scene === 'first') { H.scene = 'back'; H.films = []; }
    H.films.unshift(f); H.text = ''; H.files = []; H.skill = null; H.idea += 1;
    if (H.open === 'stay') { OD.refresh(); focusKey('#hmText'); return; }
    OD.refresh();
    OD.toast(H.open === 'chat' ? L(`已新建《${nm}》。原型没有单独的对话页，这里打开画布`, `Created “${nm}”. The prototype has no Chat page, so Canvas opens instead`) : L(`已新建《${nm}》，正在打开画布`, `Created “${nm}”. Opening Canvas`));
    H.go = setTimeout(() => { if (OD.route() === 'home') location.hash = '#/canvas/blank'; }, 1300);
  };

  /* 拖文件进来 */
  let dragT = null;
  const hasFile = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files') && isHome();
  const dragEnd = () => { clearTimeout(dragT); document.body.classList.remove('dropping'); };
  document.addEventListener('dragover', (e) => { if (!hasFile(e)) return; e.preventDefault(); document.body.classList.add('dropping'); clearTimeout(dragT); dragT = setTimeout(dragEnd, 600); });
  document.addEventListener('drop', (e) => { if (!hasFile(e)) return; e.preventDefault(); dragEnd(); [...e.dataTransfer.files].forEach((f) => H.files.push(f.name)); if (OD.route() !== 'home') location.hash = '#/home'; else OD.refresh(); });
})();
