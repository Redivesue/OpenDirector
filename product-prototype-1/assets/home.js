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
      hw: 'win-nv', opt: T('Windows + N 卡', 'Windows + NVIDIA'), name: 'RTX 4080', sub: 'Windows 11', memLabel: T('显存', 'VRAM'), mem: [11.2, 16], ram: '64 GB', disk: 412,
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
      hw: 'mac-studio', opt: T('Mac（Apple 芯片）', 'Mac (Apple silicon)'), name: 'Apple M4 Max', sub: 'macOS 26', memLabel: T('统一内存', 'Unified memory'), mem: [38.4, 64], ram: '64 GB', disk: 286,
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
      hw: 'win-nv', opt: T('Linux + N 卡', 'Linux + NVIDIA'), name: 'RTX 4090', sub: 'Ubuntu 24.04', memLabel: T('显存', 'VRAM'), mem: [15.8, 24], ram: '64 GB', disk: 880,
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
      hw: 'mac-low', opt: T('没有本地模型可用', 'No local models available'), name: 'Intel Core i7', sub: 'Windows 11', memLabel: T('内存', 'Memory'), mem: [9.1, 16], ram: '16 GB', disk: 96,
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
    { id: 'claudecode', name: 'Claude Code', st: 'ready', to: T('Anthropic（默认）', 'Anthropic by default') },
    { id: 'codex', name: 'Codex', st: 'login', cmd: 'codex login', to: T('OpenAI（默认）', 'OpenAI by default') },
    { id: 'antigravity', name: 'Antigravity', st: 'ready', to: T('Google（默认）', 'Google by default') },
    { id: 'opencode', own: true, name: 'OpenCode', st: 'missing', to: T('你在 OpenCode 里配置的对话模型', 'the chat model you set up in OpenCode') },
    { id: 'deepseek', name: 'DeepSeek Harness', st: 'missing', to: T('DeepSeek', 'DeepSeek') },
    { id: 'jiuwenswarm', own: true, name: 'JiuwenSwarm', st: 'missing', to: T('你配置的对话模型', 'the chat model you set up') },
    { id: 'pi', own: true, name: 'Pi', st: 'ready', to: T('你配置的对话模型', 'the chat model you set up') },
    { id: 'workbuddy', name: 'WorkBuddy Code', st: 'missing', to: T('WorkBuddy 的模型服务', "WorkBuddy's model service") },
  ];
  const BUILTIN = { id: 'builtin', own: true, name: T('内置助手', 'Built-in assistant'), st: 'setup', to: T('你填写的对话模型', 'the chat model you entered') };

  const SKILLS = [
    ['screenplay', T('剧本创作', 'Screenplay'), T('从一句话写到分场剧本', 'From one line to a scene-by-scene script'), T('雨夜，便利店店员收到一张十年前的纸币，写成三分钟短片', 'A clerk on a rainy night is handed a banknote from ten years ago. Make it a three-minute short')],
    ['science-explainer', T('科普讲解', 'Science explainer'), T('讲解稿、分镜、配音一起做', 'Script, storyboard and narration together'), T('用 60 秒讲清楚为什么天空是蓝的，给小学生看', 'Explain why the sky is blue in 60 seconds, for primary school kids')],
    ['character-replacement', T('角色替换', 'Character replacement'), T('换掉视频里的人物，保留其余画面', 'Swap a person in a video and keep the rest'), T('把这段视频里的守灯人换成我上传的角色', 'Replace the lighthouse keeper in this clip with my character')],
    ['video-link-import', T('从链接导入视频', 'Import video from a link'), T('联网下载后放进项目', 'Downloads the video into the project'), T('导入这个链接里的视频，拆成镜头', 'Import the video at this link and split it into shots')],
  ];
  const IDEAS = [
    [T('守灯人等船', 'The keeper waits'), T('守灯人等了一夜，船没有来。45 秒，黄昏，海风很大', 'The keeper waits all night and no ship comes. 45 seconds, dusk, strong wind')],
    [T('猫的下午', 'A cat’s afternoon'), T('给我的猫拍一支 20 秒的下午，从纸箱里醒来，到跑进草地', 'A 20-second afternoon with my cat, from waking in a box to running into the grass')],
    [T('五个朋友', 'Five friends'), T('一间网吧，五个朋友，从二十岁到三十五岁。60 秒，只有旁白', 'One internet cafe, five friends, from twenty to thirty-five. 60 seconds, narration only')],
  ];

  /* ---------- 项目。镜头 = 时间线片段；没有时间线时取画布上的视频节点 ----------
     st: done 有画面 / gen 生成中 / wait 排队 / sk 只有草图 / tx 只有文字 / ko 失败 */
  const seedFilms = () => [
    { id: 'keeper', name: T('守灯人', 'The Keeper'), at: T('今天 21:14', 'today 21:14'), serie: 'light',
      say: { who: 'claudecode', kind: 'ask', text: T('给第 5 镜选一张图', 'Choose a picture for shot 5'), act: 'hm-ask', act2: 'hm-pick5', ask: T('第 5 镜，他拉紧雨衣。用哪一张？', 'Shot 5, he pulls his raincoat tight. Which one?'), pick: [['lh-man-coat', T('黄色雨衣', 'Yellow coat')], ['lh-red-coat', T('红色雨衣', 'Red coat')]] },
      shots: [
        { d: 8, img: 'lh-man-wide', st: 'done', t: T('守灯人站在崖边，海风很大', 'The keeper on the cliff, strong wind') },
        { d: 6, img: 'lh-man-light', st: 'done', isNew: true, t: T('灯塔亮起', 'The lighthouse lights up') },
        { d: 6, img: 'lh-man-face', st: 'done', isNew: true, t: T('他望向海面', 'He looks out to sea') },
        { d: 8, img: 'lh-sketch-sea', to: 'lh-man-sea', st: 'gen', p: 46, t: T('浪打在礁石上', 'Waves break on the rocks') },
        { d: 6, img: 'lh-sketch-coat', to: 'lh-man-coat', st: 'sk', hold: true, t: T('他拉紧雨衣', 'He pulls his raincoat tight') },
        { d: 10, img: 'lh-sketch-wide', st: 'sk', t: T('天亮，海面空着', 'Dawn, the sea is empty') },
      ] },
    { id: 'win', r: '720/306', name: T('我们还能赢', 'We Can Still Win'), at: T('昨天 23:02', 'yesterday 23:02'),
      shots: ['0', '1', '2', '3', '4', '5'].map((k, i) => ({ d: 10, img: `win-${k}0`, st: 'done', t: [T('网吧，五个人挤一排', 'Five friends in one row at the cafe'), T('加班回来的夜晚', 'A night after overtime'), T('办公室，还没下班', 'Still at the office'), T('群里那句“来一把”', 'The message: one more game?'), T('回到家，孩子睡了', 'Home, the child is asleep'), T('我们还能赢', 'We can still win')][i] })) },
    { id: 'cat', name: T('猫的下午', 'Cat Afternoon'), at: T('周四 16:40', 'Thu 16:40'),
      shots: [
        { d: 5, img: 'cat-03', st: 'done', t: T('猫在纸箱旁醒来', 'The cat wakes by the box') }, { d: 5, img: 'cat-16', st: 'done', t: T('它听见什么', 'It hears something') },
        { d: 5, img: 'cat-28', st: 'done', isNew: true, t: T('走进草地', 'Into the grass') }, { d: 5, img: 'cat-44', st: 'ko', t: T('跑起来', 'It runs') },
      ] },
    { id: 'ep2', name: T('守灯人 第 2 集', 'The Keeper, episode 2'), at: T('周四 11:05', 'Thu 11:05'), serie: 'light',
      shots: Array.from({ length: 48 }, (_, i) => { const a = ['lh-man-wide', 'lh-man-sea', 'lh-man-face', 'lh-woman-face', 'lh-man-light', 'lh-woman-wide', 'lh-man-coat']; const b = ['lh-sketch-wide', 'lh-sketch-light', 'lh-sketch-face', 'lh-sketch-sea', 'lh-sketch-coat']; const k = i; return { d: 5, st: i < 29 ? 'done' : 'sk', img: i < 29 ? a[k % 7] : b[k % 5], t: T('第 2 集', 'Episode 2') }; }) },
    { id: 'store', name: T('雨夜便利店', 'Rainy Night Store'), at: T('周三 22:18', 'Wed 22:18'),
      say: { who: 'antigravity', kind: '', text: T('正在写第 6 镜', 'Writing shot 6') },
      shots: [[6, T('雨打在招牌上', 'Rain on the sign')], [8, T('店员抬头，门开了', 'The clerk looks up, the door opens')], [7, T('一张旧纸币', 'An old banknote')], [9, T('他认出了编号', 'He knows the serial number')], [6, T('门外没有人', 'Nobody outside')]].map(([d, t]) => ({ d, st: 'tx', t })) },
    { id: 'keeper2', name: T('守灯人：女主版', 'The Keeper, recast'), at: T('12 月 20 日', '20 Dec'), serie: 'light',
      shots: [
        { d: 8, img: 'lh-woman-wide', st: 'done', t: T('她站在崖边', 'She stands on the cliff') }, { d: 6, img: 'lh-woman-face', st: 'done', t: T('她望向海面', 'She looks out to sea') },
        { d: 6, img: 'lh-red-coat', st: 'done', t: T('雨衣换成红色', 'The raincoat turns red') }, { d: 8, img: 'lh-red-wide', st: 'done', t: T('灯塔亮起', 'The lighthouse lights up') },
      ] },
    { id: 'looks', name: T('海报与定妆', 'Posters and looks'), at: T('12 月 19 日', '19 Dec'), shots: [], stills: ['lh-woman-face', 'lh-red-wide', 'lh-man-face', 'lh-woman-coat', 'lh-red-coat', 'lh-sketch-face', 'lh-man-wide', 'lh-red-face'] },
    { id: 'ad', name: T('新品广告 30 秒', 'Product ad, 30 s'), at: T('12 月 18 日', '18 Dec'), shots: [], stage: T('剧本写好了，还没有镜头', 'Script written, no shots yet'), doc: T('一杯冷萃咖啡，从冰块落下开始。\n第一镜：冰块入杯。\n第二镜：咖啡漫过冰面。\n第三镜：递到手里。', 'A cold brew, starting with falling ice.\nShot 1: ice drops into the glass.\nShot 2: coffee rises over it.\nShot 3: the glass is handed over.') },
  ];

  const fresh = () => ({
    scene: 'back', base: 'back', mac: 'win', text: '', skill: null, files: [], open: 'canvas', films: seedFilms(),
    crew: { director: 'claudecode' }, off: {}, login: {}, dl: {}, seen: false, q: '', filter: 'all', group: false, sort: 'at', view: 'reel', n: 0,
  });
  const keep = { theme: store.getItem('odp.theme') || 'dark', shell: store.getItem('odp.shell') || 'desktop', start: 'home' };
  let H = fresh();
  const seatInit = () => { H.crew = { director: H.scene === 'first' ? null : 'claudecode', ...(H.scene === 'first' ? { image: null, video: null, audio: null } : MACHINES[H.mac].seats) }; H.dl = {}; H.have = H.scene === 'first' ? [] : null; S.ui.harness = H.scene === 'first' ? null : 'Claude Code'; };
  seatInit();
  OD.pageReset.push(() => { const { base, mac } = H; clearTimeout(H.go); H = fresh(); H.scene = H.base = base; H.mac = mac; seatInit(); });

  const M = () => MACHINES[H.mac];
  const vram = () => H.mac === 'win';
  const director = () => (H.crew.director === 'builtin' ? BUILTIN : DIRECTORS.find((d) => d.id === H.crew.director));
  const mods = () => M().models.filter((m) => !H.have || H.have.includes(m.id));
  const local = (id) => M().models.find((m) => m.id === id);
  const isHome = () => ['home', 'projects'].includes(OD.route());

  const secs = (f) => f.shots.reduce((a, s) => a + s.d, 0);
  const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const count = (f, ...st) => f.shots.filter((s) => st.includes(s.st)).length;

  /* ---------- 评审按钮：不属于产品，平时收在右下角 ---------- */
  const sel = (act, val, opts) => `<select data-hm="${act}">${opts.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${tx(t)}</option>`).join('')}</select>`;
  OD.strip = () => '';
  const demo = /[?&]demo\b/.test(location.search);
  let rvOpen = false;
  function review() {
    let n = document.getElementById('rv');
    if (demo) { if (n) n.remove(); S.notes = S.hot = false; document.body.classList.remove('notes-on', 'hot-on'); return; }
    if (!n) { n = document.createElement('div'); n.id = 'rv'; document.body.appendChild(n); }
    const home = isHome();
    n.innerHTML = rvOpen ? `<div class="rv-p"><div class="rv-h"><b>${L('评审原型', 'Review the prototype')}</b><button data-act="rv" aria-label="${L('收起', 'Collapse')}">${I.x}</button></div>
      ${home ? `<label>${L('状态', 'State')} ${sel('scene', H.scene, [['back', T('已有项目', 'Returning')], ['first', T('第一次打开', 'First run')]])}</label>
      <label>${L('电脑', 'Computer')} ${sel('mac', H.mac, Object.entries(MACHINES).map(([k, m]) => [k, m.opt]))}</label>
      <label>${L('外壳', 'Shell')} ${sel('shell', keep.shell, [['desktop', T('桌面端', 'Desktop app')], ['web', T('网页端', 'Web')]])}</label>
      <label>${L('主题', 'Theme')} ${sel('theme', keep.theme, [['dark', T('深色', 'Dark')], ['light', T('浅色', 'Light')]])}</label>` : ''}
      <label>${L('语言', 'Language')} ${sel('lang', S.lang, [['zh', T('中文', '中文')], ['en', T('English', 'English')]])}</label>
      <div class="rv-b"><button data-act="rv-notes" aria-pressed="${S.notes}">${L('评审标注', 'Review notes')}</button><button data-act="rv-hot" aria-pressed="${S.hot}">${L('可点区域', 'Clickable areas')}</button><button data-act="reset">${L('重置', 'Reset')}</button><a href="#/review">${L('原型说明', 'About')}</a></div></div>`
      : `<button class="rv-b0" data-act="rv">${L('评审', 'Review')}</button>`;
  }
  A.rv = () => { rvOpen = !rvOpen; review(); const n = document.querySelector('#rv [data-act=rv]'); if (n) n.focus(); };
  A['rv-notes'] = () => { S.notes = !S.notes; store.setItem('odp2.notes', S.notes ? '1' : '0'); document.body.classList.toggle('notes-on', S.notes); review(); };
  A['rv-hot'] = () => { S.hot = !S.hot; store.setItem('odp2.hot', S.hot ? '1' : '0'); document.body.classList.toggle('hot-on', S.hot); review(); };
  document.addEventListener('click', (e) => { if (e.target.closest('#closeNotes')) setTimeout(review, 0); });
  document.addEventListener('change', (e) => {
    const k = e.target.dataset && e.target.dataset.hm; if (!k) return;
    const v = e.target.value;
    if (k === 'lang') { S.lang = v; store.setItem('odp.lang', v); } else if (k === 'scene' || k === 'mac') { H[k] = v; if (k === 'scene') { H.base = v; H.order = null; } if (k === 'mac') S.hw = MACHINES[v].hw; H.need = false; seatInit(); } else { keep[k] = v; store.setItem(`odp.${k}`, v); }
    OD.render(true);
  });

  /* ---------- 侧栏：沿用桌面端 ---------- */
  const alert = (f) => (f.say && f.say.kind === 'ask' ? 'ask' : count(f, 'ko') ? 'bad' : '');
  const lights = '<span class="hs-l" aria-hidden="true"><i></i><i></i><i></i></span>';
  const tog = () => `<button class="hs-t" data-act="hm-side" aria-label="${L('显示或隐藏侧栏', 'Show or hide the sidebar')}">${I.panel}</button>`;
  OD.side = (page) => {
    const first = H.scene === 'first';
    const nav = [['home', 'home', L('首页', 'Home')], ['library', 'folder', L('资产库', 'Library')], ['recipes', 'spark', L('技能', 'Skills')]];
    return `<div class="hs" style="display:contents"><div class="hs-cap">${lights}${isHome() ? tog() : ''}</div>
      <div class="hs-brand"><img src="assets/img/logo.png" alt="">OpenDirector</div>
      ${first ? '' : `<button class="hs-new" data-act="hm-blank">${I.plus}${L('新建项目', 'New project')}</button>`}
      <nav class="hs-nav" aria-label="${L('主导航', 'Main')}">${nav.map(([id, ic, t]) => `<a href="#/${id}" class="${page === id ? 'on' : ''}" ${page === id ? 'aria-current="page"' : ''}>${I[ic]}${t}</a>`).join('')}${first ? `<button data-act="hm-blank">${I.plus}${L('空白画布', 'Blank canvas')}</button>` : ''}</nav>
      ${first ? '' : `<div class="hs-lab"><a href="#/projects" class="${page === 'projects' ? 'on' : ''}">${L('全部项目', 'All projects')}</a><button data-act="hm-find" aria-label="${L('搜索项目', 'Search projects')}">${I.search}</button></div>
      <div class="hs-nav hs-pj">${films().slice(0, 5).map((f) => `<button data-act="hm-open" data-id="${f.id}">${I.timeline}<span>${esc(tx(f.name))}</span>${alert(f) ? `<i class="mk ${alert(f)}" role="img" aria-label="${esc(status(f).text)}" title="${esc(status(f).text)}"></i>` : ''}</button>`).join('')}</div>`}
      <div class="hs-grow"></div>
      <div class="hs-foot"><button class="hs-gear" data-act="hm-gear" aria-label="${L('设置', 'Settings')}">${I.gear}</button><button class="hs-mac" data-act="hm-machine">${L('本机', 'This computer')} ${M().name}</button></div></div>`;
  };
  /* 助手在首页和画布上是同一个 */
  const HX = { claudecode: 'Claude Code', codex: 'Codex', antigravity: 'Antigravity', opencode: 'OpenCode', deepseek: 'DeepSeek Harness', jiuwenswarm: 'JiuwenSwarm', pi: 'Pi', builtin: 'Built-in' };
  OD.shellState = () => {
    if (location.hash === '#/canvas/blank' && S.ui.boards && S.ui.boards.blank && !S.ui.boards.blank.name) adopt();
    const home = isHome(); const hx = Object.keys(HX).find((k) => HX[k] === S.ui.harness);
    if (home && hx && hx !== H.crew.director) H.crew.director = hx;
    document.body.classList.toggle('pg-home', home);
    document.body.dataset.theme = home ? keep.theme : 'dark';
    document.body.dataset.shell = keep.shell;
    review();
  };

  /* ---------- 片子：一条胶片，一格一镜 ---------- */
  function status(f) {
    if (f.say && f.say.until !== undefined && f.shots[f.say.until].st === 'wait') return { k: '', text: tx(f.say.text) };
    if (f.say && f.say.kind === 'ask') return { k: 'ask', text: tx(f.say.text), act: f.say.act };
    const ko = f.shots.findIndex((s) => s.st === 'ko');
    if (ko >= 0) return { k: 'bad', text: L(`第 ${ko + 1} 镜没有生成出来`, `Shot ${ko + 1} did not generate`), act: 'hm-fix' };
    const g = f.shots.findIndex((s) => s.st === 'gen');
    if (g >= 0) return { k: '', text: L(`正在生成第 ${g + 1} 镜`, `Generating shot ${g + 1}`) };
    const w = f.shots.findIndex((s) => s.st === 'wait');
    if (w >= 0) return { k: '', text: L(`第 ${w + 1} 镜正在排队`, `Shot ${w + 1} is queued`) };
    if (f.say) return { k: '', text: tx(f.say.text) };
    return null;
  }
  const facts = (f) => {
    if (f.stills) return L(`${f.stills.length} 张图片`, `${f.stills.length} images`);
    if (f.blank) return '';
    if (!f.shots.length) return f.stage ? '' : L('只有剧本', 'Script only');
    const n = f.shots.length; const d = count(f, 'done');
    return d === n ? L(`${n} 镜，${mmss(secs(f))}`, `${n} shots, ${mmss(secs(f))}`) : L(`${n} 镜，完成 ${d}`, `${d} of ${n} shots done`);
  };
  const CAP = 10;
  function cell(f, s, i) {
    const pic = s.img && s.st !== 'ko' ? `${s.from ? `<img src="${IMG}${s.from}.webp" alt="">` : ''}<img src="${IMG}${s.img}.webp" alt="" draggable="false">` : `<span class="tx">${s.st === 'ko' ? L('换个办法再试', 'Try another way') : esc(tx(s.t))}</span>`;
    return `<span class="fr ${s.st} ${s.from ? 'wipe' : ''}" style="aspect-ratio:${f.r || '16/9'}" data-f="${f.id}" data-s="${i}">${pic}${s.st === 'gen' ? `<i class="pg" style="width:${s.p}%"></i>` : ''}</span>`;
  }
  function film(f, o = {}) {
    const st = status(f); const name = esc(tx(f.name));
    const cells = f.stills ? f.stills.map((n, i) => cell(f, { img: n, st: 'done' }, i)) : f.shots.slice(0, CAP).map((s, i) => cell(f, s, i));
    if (!cells.length) cells.push(`<span class="fr tx0" style="aspect-ratio:16/9"><span class="tx">${f.blank && f.board && f.board.nodes.length ? L(`画布上有 ${f.board.nodes.length} 个节点`, `${f.board.nodes.length} node${f.board.nodes.length === 1 ? '' : 's'} on the canvas`) : f.stage ? esc(tx(f.stage)) : L('还没有镜头', 'No shots yet')}</span></span>`);
    const say = st ? (st.act ? `<button class="say ${st.k}" data-act="${st.act}" data-id="${f.id}">${esc(st.text)}</button>` : `<span class="say">${esc(st.text)}</span>`) : '';
    return `<section class="film ${o.lead ? 'lead' : ''} ${o.big ? 'big' : ''} ${f.enter ? 'enter' : ''}" data-film="${f.id}"><header><a class="nm" href="#/canvas/blank" data-act="hm-open" data-id="${f.id}">${name}</a>${o.note ? `<span class="say">${o.note}</span>` : say}${o.list ? `<span class="mt">${facts(f)}</span><button class="dots" data-act="hm-dots" data-id="${f.id}" aria-label="${L(`《${name}》的更多操作`, `More actions for ${name}`)}">${icon.dots}</button>` : ''}${o.right || ''}</header>
      <a class="reel" href="#/canvas/blank" data-act="hm-open" data-id="${f.id}" tabindex="-1" aria-label="${L(`打开《${name}》，${facts(f)}`, `Open ${name}, ${facts(f)}`)}">${cells.join('')}</a></section>`;
  }

  /* ---------- 内容去向：写了字才出现，只说一句 ---------- */
  const NM = { image: T('图片', 'images'), video: T('视频', 'video'), audio: T('声音', 'sound') };
  const joinNm = (a) => a.map((k) => tx(NM[k])).join(L('、', ', ')).replace(/(.*)(、|, )/, `$1${L('和', ' and ')}`);
  const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
  const goes = (d) => L(`内容发给${/^[A-Z]/.test(tx(d.to)) ? ' ' : ''}${tx(d.to)}`, `Your words go to ${tx(d.to)}`);
  function route() {
    const d = director(); const here = []; const away = []; const miss = []; const out = [];
    Object.keys(NM).forEach((k) => { const id = H.crew[k]; if (!id || H.dl[k] !== undefined) miss.push(k); else (local(id) ? here : away).push(k); });
    if (d) out.push(goes(d));
    if (away.length) out.push(L(`${joinNm(away)}由 MiniMax 生成，可能计费`, `MiniMax makes the ${joinNm(away)} (may cost money)`));
    if (here.length) out.push(L(`${joinNm(here)}在本机生成`, `${cap(joinNm(here))} ${here.length > 1 || here[0] === 'image' ? 'are' : 'is'} made on this computer`));
    if (miss.length === 3) out.push(L('还没有生成模型，先写剧本和分镜', 'With no generation models yet, it starts with the script and storyboard'));
    else if (miss.includes('video') && miss.includes('image')) out.push(L('还没有图片和视频模型，先写剧本和分镜', 'With no image or video model yet, it starts with the script and storyboard'));
    else if (miss.includes('video')) out.push(L('还没有视频模型，先做到分镜图', 'With no video model yet, it stops at storyboard images'));
    return out.join(L('。', '. ')) + L('。', '.');
  }
  const ready = () => !!(H.text.trim() || H.files.length);
  function hint() {
    if (H.sending) return `<span class="spin"></span>${L(`正在新建《${esc(H.sending.nm)}》`, `Creating “${esc(H.sending.nm)}”`)}<button data-act="hm-stay">${L('留在首页', 'Stay on Home')}</button>`;
    if (H.need) return L('还差一个助手，选好就开始。', 'Choose an assistant to start.');
    if (ready()) return route();
    if (H.scene === 'first') return `${L('试试', 'Try')}${IDEAS.map((x, i) => `<button data-act="hm-try" data-k="${i}">${tx(x[0])}</button>`).join('')}`;
    return '';
  }

  /* ---------- 输入框 ---------- */
  const who = () => { const d = director(); if (!d && !ready() && !H.need) return ''; return `${d ? lg(d.id) : ''}<span>${d ? tx(d.name) : L('选择助手', 'Choose an assistant')}</span>${I.down}`; };
  const chips = () => `${H.skill ? `<span class="chip0">${I.spark}${tx(SKILLS.find((s) => s[0] === H.skill)[1])}<button data-act="hm-unchip" data-k="skill" aria-label="${L('移除技能', 'Remove skill')}">${I.x}</button></span>` : ''}${H.files.map((n, i) => `<span class="chip0" title="${esc(n)}">${I.note}<span>${esc(n)}</span><button data-act="hm-unchip" data-k="${i}" aria-label="${L(`移除 ${esc(n)}`, `Remove ${esc(n)}`)}">${I.x}</button></span>`).join('')}`;
  function composer() {
    return `<div class="box ${H.text ? 'typed' : ''} ${H.sending ? 'busy' : ''} ${H.files.length || H.skill ? 'has' : ''}" id="hmBox">
      <div class="in"><textarea id="hmText" rows="1" aria-label="${L('想拍什么？写一句话或贴上剧本', 'What do you want to film? Write a line or paste a script')}" aria-describedby="hmHint" ${H.sending ? 'readonly' : ''}>${esc(H.text)}</textarea>
        <div class="ph" aria-hidden="true"><b>${L('想拍什么？', 'What do you want to film?')}</b><span>${L('写一句话或贴上剧本，AI 助手把它拍成短片', 'Write a line or paste a script. Your AI assistant turns it into a short film')}</span></div></div>
      <div class="chips" id="hmChips">${chips()}</div>
      <div class="tools"><button class="ic" data-act="hm-plus" id="hmPlus" aria-label="${L('添加文件或技能', 'Add files or a skill')}">${I.plus}</button><span class="sp"></span>
        <button class="who" data-act="hm-who" id="hmWho" title="${L('助手和模型', 'Assistant and models')}" ${who() ? '' : 'hidden'}>${who()}</button>
        <button class="send ${ready() ? 'on' : ''}" data-act="hm-send" id="hmSend" aria-label="${L('发送', 'Send')}">${H.sending ? '<span class="spin"></span>' : icon.up}</button></div>
      ${pin('change', L('输入框只做一件事：写', 'The box does one thing: write'), L('平时只有添加、助手和发送三个控件。图片、视频、声音用什么模型，点助手名字才看到。上传和技能收在加号里。', 'Only add, assistant and send are visible. Image, video and sound models sit behind the assistant name; files and skills sit behind the plus.'), 'right:22px;top:-11px')}</div>
      <div class="hint" id="hmHint" role="status">${hint()}</div>`;
  }
  /* 只更新输入框里变化的部分，不碰正在输入的文字 */
  function sync() {
    const put = (id, v) => { const n = document.getElementById(id); if (n && n.innerHTML !== v) n.innerHTML = v; return n; };
    const b = document.getElementById('hmBox'); if (!b) return;
    b.classList.toggle('typed', !!H.text); b.classList.toggle('busy', !!H.sending); b.classList.toggle('has', !!(H.files.length || H.skill));
    document.getElementById('hmText').readOnly = !!H.sending;
    put('hmChips', chips()); put('hmHint', hint()); put('hmWho', who()).hidden = !who();
    put('hmSend', H.sending ? '<span class="spin"></span>' : icon.up).classList.toggle('on', ready());
  }

  /* ---------- 页面 ---------- */
  const page = (title, body, cls = '') => ({ wide: true, title, after, html: `<div class="hm ${cls}" data-drop="${L('放开，用这个文件开始', 'Drop to start from this file')}"><div class="hm-cap">${lights}${tog()}</div>${body}</div>` });
  P.home = () => {
    const first = H.scene === 'first';
    const films = first ? film({ ...seedFilms()[1], id: 'eg' }, { lead: true, big: true, note: L('一部示例，打开看看', 'A finished example to explore'), right: `<button class="more" data-act="hm-eg">${L('更多示例', 'More examples')}</button>` }) : `<div id="hmFilms">${homeFilms()}</div>`;
    return page(L('首页', 'Home'), `<h1 class="sr">${L('首页', 'Home')}</h1>${composer()}<div class="films">${films}
      ${first ? pin('idea', L('第一次打开：不登录，不先装模型', 'First run: no sign-in, no model download'), L('先看到一部真实完成的片子。《我们还能赢》要做成随产品提供的示例，今天的两个示例需要下载。助手不替用户选，因为选它就决定了内容发给谁。', 'People first see a real finished film. “We Can Still Win” would need to ship as an example. We never pick the assistant for them, because that decides where content goes.'), 'left:calc(var(--g) - 26px);top:0')
    : pin('new', L('项目是一条胶片', 'A project is a strip of film'), L('首页只放两部：有事要你处理的在前，其余按最近。片名旁边最多一句话，点开就能处理。其余项目在侧栏和“全部项目”。画面需要项目列表接口提供镜头缩略图；在首页回答助手的提问涉及编辑权，需要先定方案。', 'Home shows two films: ones that need you first, then the latest. At most one line sits beside the title. The list API needs shot thumbnails, and answering here needs a decision on edit sessions.'), 'left:calc(var(--g) - 26px);top:0')}</div>`);
  };
  /* 刚新建的在最前，然后是有事要处理的，其余按最近 */
  const rank = (f) => (f.id === H.last ? 2 : alert(f) ? 1 : 0);
  /* 建了但没动过的空项目不占位置 */
  const idle = (f) => f.blank && f.name.zh === '未命名项目' && !(f.board && (f.board.nodes.length || f.board.msgs.length));
  const films = () => H.films.filter((f) => !idle(f));
  /* 停在首页时不换位置，免得处理完一部就跳走；离开再回来才重排 */
  const homeFilms = () => {
    const top = films().sort((a, b) => rank(b) - rank(a));
    const kept = (H.order || []).map((id) => films().find((f) => f.id === id)).filter(Boolean);
    const list = [...top.filter((f) => f.id === H.last && !(H.known || []).includes(f.id)), ...kept, ...top.filter((f) => !kept.includes(f))].filter((f, i, a) => a.indexOf(f) === i).slice(0, 2);
    H.order = list.map((f) => f.id); H.known = H.films.map((f) => f.id); return list.map((f, i) => film(f, { lead: i === 0 })).join('');
  };
  const TABS = () => [['all', L('全部', 'All')], ['need', L('要处理', 'Needs you')], ['serie', L('按系列', 'By series')]];
  function listHtml() {
    const q = H.q.trim().toLowerCase(); const all = H.scene === 'first' ? [] : films();
    const list = all.filter((f) => (H.filter !== 'need' || alert(f)) && (!q || [f.name.zh, f.name.en, ...f.shots.map((s) => tx(s.t) || '')].some((v) => String(v).toLowerCase().includes(q))));
    if (!list.length) return `<p class="none">${all.length ? L('没有找到。换个词，或者看看“全部”。', 'Nothing found. Try another word, or choose All.') : L('还没有项目。回到首页，写一句话就能开始。', 'No projects yet. Go to Home and write one line to start.')}</p>`;
    const row = (f) => film(f, { list: true });
    if (H.filter !== 'serie') return list.map(row).join('');
    return [[L('守灯人', 'The Keeper'), list.filter((f) => f.serie)], [L('未归入系列', 'Not in a series'), list.filter((f) => !f.serie)]].filter((g) => g[1].length).map(([t, l]) => `<h2>${t}</h2>${l.map(row).join('')}`).join('');
  }
  P.projects = () => page(L('全部项目', 'All projects'), `<div class="pj"><h1>${L('全部项目', 'All projects')}</h1><label class="find">${I.search}<input type="text" id="hmQ" placeholder="${L('搜索片名或镜头', 'Search titles or shots')}" aria-label="${L('搜索片名或镜头', 'Search titles or shots')}" value="${esc(H.q)}"></label></div>
    <div class="tabs">${TABS().map(([k, t]) => `<button data-act="hm-filter" data-k="${k}" aria-pressed="${H.filter === k}">${t}</button>`).join('')}${pin('ask', L('按系列管理是下一步', 'Series come next'), L('短剧和连载要把多部片子放在一起管理。今天的项目没有文件夹、标签或系列，需要新的存储。', 'Serial work needs films grouped together. Projects have no folders, tags or series today, so this needs new storage.'), 'left:260px;top:4px')}</div><div class="films" id="hmList">${listHtml()}</div>`, 'pj-pg');

  /* ---------- 渲染后绑定。进度更新只替换片子和侧栏，不动输入框 ---------- */
  const mute = () => H.films.forEach((f) => { delete f.enter; f.shots.forEach((s) => delete s.from); });
  const keyOf = (n) => {
    if (!n || n === document.body || !n.dataset) return null;
    if (n.id) return `#${n.id}`;
    const box = n.closest('#side, #hmFilms, #hmList'); const pre = box ? `#${box.id} ` : '';
    if (n.dataset.act) return `${pre}${n.classList.contains('nm') ? '.nm' : n.classList.contains('say') ? '.say' : ''}[data-act="${n.dataset.act}"]${['id', 'k'].map((k) => (n.dataset[k] !== undefined ? `[data-${k}="${n.dataset[k]}"]` : '')).join('')}`;
    return n.getAttribute('href') ? `${pre}[href="${n.getAttribute('href')}"]` : null;
  };
  /* 原来的按钮不在了，就落到同一部片子的片名，再没有就落到第一部 */
  const near = (n) => { const f = n && n.closest && n.closest('.film'); return f ? `.film[data-film="${f.dataset.film}"] .nm` : null; };
  const focusKey = (...ks) => { for (const k of ks) { const n = k && document.querySelector(k); if (n && n.offsetParent) { n.focus({ preventScroll: true }); return; } } };
  function paint() {
    if (!isHome()) return;
    if (document.querySelector('.pop, #layer .modal')) { H.late = true; return; }
    H.late = false;
    const k = keyOf(document.activeElement); const put = (id, v) => { const n = document.getElementById(id); if (n) n.innerHTML = v; };
    const sx = [...document.querySelectorAll('.reel')].map((n) => n.scrollLeft);
    put('side', OD.side(OD.route())); put('hmFilms', homeFilms()); put('hmList', listHtml()); sync(); mute();
    [...document.querySelectorAll('.reel')].forEach((n, i) => { if (sx[i]) n.scrollLeft = sx[i]; });
    if (document.activeElement === document.body) focusKey(k);
  }
  function after(main) {
    const quiet = H.quiet; H.quiet = false; const t = main.querySelector('#hmText'); const q = main.querySelector('#hmQ');
    if (t) {
      const fit = () => { t.style.height = 'auto'; t.style.height = `${Math.min(280, t.scrollHeight)}px`; };
      const on = (e) => { H.text = t.value; H.need = false; document.getElementById('hmBox').classList.toggle('typed', !!t.value); fit(); if (!e || !e.isComposing) sync(); };
      t.addEventListener('input', on); t.addEventListener('compositionend', () => on());
      t.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(e.metaKey || e.ctrlKey); }
      });
      main.querySelector('#hmBox').addEventListener('mousedown', (e) => { if (!e.target.closest('button, textarea, .pin')) { e.preventDefault(); t.focus(); } });
      t.addEventListener('blur', () => { H.caret = [t.selectionStart, t.selectionEnd]; });
      fit();
      if (!quiet && innerWidth > 900 && document.activeElement === document.body && !S.notes) { t.focus({ preventScroll: true }); t.setSelectionRange(...(H.caret && H.caret[1] <= t.value.length ? H.caret : [t.value.length, t.value.length])); }
    }
    if (q) {
      q.addEventListener('input', () => { H.q = q.value; document.getElementById('hmList').innerHTML = listHtml(); });
      q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) { q.value = ''; q.dispatchEvent(new Event('input')); } });
      if (H.find) { H.find = false; q.focus(); }
    }
    mute();
    setTimeout(tickStart, 0);
  }
  window.addEventListener('hashchange', () => { H.order = H.known = null; if (OD.route() !== 'projects') H.q = ''; document.body.classList.remove('side-open'); }, true);

  /* ---------- 模拟进度 ---------- */
  function tickStart() {
    if (OD.timers.hm) return;
    OD.loop('hm', 1100, () => {
      let change = false;
      Object.keys(H.dl).forEach((k) => {
        H.dl[k] += 4; const n = document.querySelector(`[data-dl="${k}"]`); if (n) n.textContent = `${Math.min(99, H.dl[k])}%`;
        if (H.dl[k] >= 100) { delete H.dl[k]; H.crew[k] = M().deploy[k][0]; if (H.have) H.have.push(H.crew[k]); OD.toast(L(`${local(H.crew[k]).name} 可以用了`, `${local(H.crew[k]).name} is ready to use`)); sync(); if (H.pan && H.pan !== 'login') { const k0 = keyOf(document.activeElement); panel(H.pan); setTimeout(() => { if (document.activeElement === document.body && cur && cur.isConnected) { const n = (k0 && cur.querySelector(k0)) || cur.querySelector('button'); if (n) n.focus({ preventScroll: true }); } }, 0); } }
      });
      if (H.scene === 'back') H.films.forEach((f) => {
        const s = f.shots.find((x) => x.st === 'gen');
        if (s) {
          s.p += 3;
          if (s.p >= 100) { s.from = s.img; if (s.to) { s.img = s.to; delete s.to; } s.st = 'done'; delete s.p; change = true; if (f.say && f.say.until === f.shots.indexOf(s)) delete f.say; } else document.querySelectorAll(`.fr[data-f="${f.id}"][data-s="${f.shots.indexOf(s)}"] .pg`).forEach((n) => { n.style.width = `${s.p}%`; });
        } else { const w = f.shots.find((x) => x.st === 'wait'); if (w) { w.st = 'gen'; w.p = 2; change = true; } }
        if (f.steps && f.steps.length && (f.wait = (f.wait || 0) + 1) > 2) { f.wait = 0; f.steps.shift()(f); change = true; }
      });
      if (change || (H.late && !document.querySelector('.pop, #layer .modal'))) paint();
      return true;
    });
  }

  /* ---------- 弹层 ---------- */
  let from = null; let from2 = null; let cur = null;
  const back = () => setTimeout(() => { if (document.activeElement === document.body && !document.querySelector('.pop, #layer .modal')) focusKey(from, from2, '#hmList .nm', '#hmFilms .nm', '#hmText'); }, 40);
  const ocp = OD.closePop; OD.closePop = (silent) => { const had = OD.popOpen(); if (had) H.shut = Date.now(); ocp(silent); if (had && !silent) { H.pan = null; if (H.need) { H.need = false; sync(); } back(); } };
  const done = () => { OD.closePop(true); H.pan = null; paint(); back(); };
  const pop = (el, html, w, o) => {
    from = keyOf(el); from2 = near(el); H.pan = null;
    cur = OD.pop(el, html, { cls: 'hp', w, below: true, ...o });
    if (cur) { const n = cur.querySelector('button'); if (n) n.focus({ preventScroll: true }); }
    return cur;
  };
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (document.body.classList.contains('side-open') && !(Date.now() - (H.shut || 0) < 80)) A['hm-side'](); back(); return; }
    const p = document.querySelector('.pop.hp'); if (!p || !/^Arrow(Up|Down)$/.test(e.key)) return;
    const l = [...p.querySelectorAll('button')]; const i = l.indexOf(document.activeElement);
    e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : -1) + l.length) % l.length].focus();
  });
  const omc = OD.onModalClose; OD.onModalClose = () => { if (omc) omc(); back(); };
  const film1 = (id) => H.films.find((f) => f.id === id);
  const oi = (ic, b, s, act, o = {}) => `<${act ? 'button' : 'div'} class="oi ${o.cur ? 'cur' : ''} ${o.off ? 'off' : ''} ${o.cls || ''}" ${act ? `data-act="${act}"` : ''} ${o.d || ''}>${ic || ''}<span class="c"><b>${b}</b>${s ? `<span>${s}</span>` : ''}</span>${o.r ? `<span class="s">${o.r}</span>` : ''}</${act ? 'button' : 'div'}>`;
  const tick = I.check.replace('<svg', '<svg class="ck"');
  const stOf = (d) => (d.st === 'login' && (H.login[d.id] || (S.ui.hx || {})[d.id] === 'ready') ? 'ready' : d.st);

  /* 助手名字后面的面板：先看四行，点哪行换哪行 */
  const place = (k) => { if (k === 'director') { const d = director(); return d ? (d.own ? '' : L('联网', 'Online')) : ''; } if (H.dl[k] !== undefined) return `<span data-dl="${k}">${H.dl[k]}%</span>`; const id = H.crew[k]; return !id ? '' : local(id) ? L('本机', 'This computer') : L('云端', 'Online'); };
  const val = (k) => { if (k === 'director') { const d = director(); return d ? tx(d.name) : L('选择助手', 'Choose an assistant'); } const id = H.crew[k]; if (H.dl[k] !== undefined) return local(M().deploy[k][0]).name; return !id ? L('以后再设置', 'Set up later') : local(id) ? local(id).name : tx(API[id].name); };
  function panelHtml(k) {
    if (k === 'root') return `${SEATS.map(([id, role, ic]) => `<button class="pr" data-act="hm-pan" data-k="${id}">${id === 'director' && director() ? lg(director().id) : I[ic]}<small>${tx(role)}</small><b>${val(id)}</b><span class="s ${local(H.crew[id]) && id !== 'director' ? 'here' : ''}">${place(id)}</span>${I.chev}</button>`).join('')}<p class="ft">${route()}</p>`;
    const head = (t) => `<button class="bk" data-act="hm-pan" data-k="root">${I.chev}${t}</button>`;
    if (k === 'director') {
      const row = (d) => { const st = stOf(d); return oi(lg(d.id), tx(d.name), goes(d), st === 'ready' ? 'hm-dir' : st === 'setup' ? 'hm-setup' : 'hm-login0', { d: `data-id="${d.id}"`, cur: H.crew.director === d.id, r: H.crew.director === d.id ? tick : st === 'login' ? L('需要登录', 'Sign in needed') : st === 'setup' ? L('需要填写', 'Needs setup') : '' }); };
      const l = DIRECTORS.filter((d) => d.st !== 'missing').sort((a, b) => (stOf(a) === 'ready' ? 0 : 1) - (stOf(b) === 'ready' ? 0 : 1));
      return `${H.need ? `<h4>${L('选一个助手，选好就开始', 'Choose an assistant to start')}</h4>` : head(tx(SEATS[0][1]))}${l.map(row).join('')}${row(BUILTIN)}<hr>${oi(I.plus, L('安装其他助手', 'Install another assistant'), '', 'go', { d: 'data-href="#/integrations"' })}`;
    }
    const m = M(); const c = H.crew[k]; const dep = m.deploy[k]; const mine = mods().filter((x) => x.seat === k); const api = `api-${k}`;
    const here = mine.length ? mine.map((x) => oi(I.chip, x.name, x.on !== !!H.off[x.id] ? tx(x.what) : `${tx(x.what)}${L('，用到时启动', ', starts when needed')}`, 'hm-use', { d: `data-k="${k}" data-id="${x.id}"`, cur: c === x.id, r: c === x.id ? tick : '' })).join('')
      : dep ? oi(I.chip, local(dep[0]).name, H.dl[k] !== undefined ? L('正在下载，不耽误写剧本', 'Downloading. You can keep writing') : dep[1] ? L(`需要下载 ${dep[1]}，磁盘还剩 ${m.disk} GB`, `${dep[1]} to download, ${m.disk} GB free`) : L('需要先下载', 'Needs a download first'), H.dl[k] !== undefined ? '' : 'hm-deploy', { d: `data-k="${k}"`, r: H.dl[k] !== undefined ? `<span data-dl="${k}">${H.dl[k]}%</span>` : L('下载', 'Download') })
        : `<p class="no">${tx((m.miss || {})[k])}</p>`;
    return `${head(tx(SEATS.find((x) => x[0] === k)[1]))}<h4>${L('本机生成', 'On this computer')}</h4>${here}<h4>${L('云端生成', 'Online')}</h4>${oi(I.globe, tx(API[api].name), L('提示词和参考素材发给 MiniMax，可能计费', 'Sends prompts and references to MiniMax; may cost money'), 'hm-use', { d: `data-k="${k}" data-id="${api}"`, cur: c === api, r: c === api ? tick : '' })}`;
  }
  function panel(k, focus) { H.pan = k; if (!cur || !cur.isConnected) return; cur.innerHTML = panelHtml(k); if (focus) { const n = cur.querySelector(focus) || cur.querySelector('button'); if (n) n.focus({ preventScroll: true }); } }
  const openPanel = (k) => { H.pan = k; sync(); if (pop(document.getElementById('hmWho'), panelHtml(k), 340, { right: true, gap: 20 })) H.pan = k; };
  A['hm-who'] = () => { H.need = false; openPanel(director() ? 'root' : 'director'); };
  A['hm-pan'] = (el) => { const k = el.dataset.k; const was = H.pan; H.need = false; panel(k, k === 'root' ? `[data-k="${was}"]` : '.oi'); };
  A['hm-dir'] = (el) => { const wasNeed = H.need; H.crew.director = el.dataset.id; H.need = false; S.ui.harness = HX[H.crew.director]; sync(); if (wasNeed) { OD.closePop(true); H.pan = null; focusKey('#hmText'); send(H.stay); } else if (ready()) { OD.closePop(true); H.pan = null; focusKey('#hmSend'); } else panel('root', '[data-k="director"]'); };
  A['hm-use'] = (el) => { H.crew[el.dataset.k] = el.dataset.id; delete H.dl[el.dataset.k]; sync(); panel('root', `[data-k="${el.dataset.k}"]`); };
  A['hm-deploy'] = (el) => { H.dl[el.dataset.k] = 1; panel(el.dataset.k, '.bk'); };
  A['hm-login0'] = (el) => {
    const d = DIRECTORS.find((x) => x.id === el.dataset.id);
    H.pan = 'login';
    cur.innerHTML = `<button class="bk" data-act="hm-pan" data-k="director">${I.chev}${L(`登录 ${d.name}`, `Sign in to ${d.name}`)}</button><p class="no">${L('在终端里运行这行命令，登录后回到这里。', 'Run this in a terminal, sign in, then come back.')}</p><div class="cmd"><code>${d.cmd}</code><button data-act="hm-copy">${L('复制', 'Copy')}</button></div><button class="go" data-act="hm-login" data-id="${d.id}">${L('我已登录', 'I’ve signed in')}</button>`;
    cur.querySelector('[data-act=hm-copy]').focus();
  };
  A['hm-setup'] = () => { OD.closePop(true); S.ui.cloudKind = 'agent'; location.hash = '#/cloud'; };
  A['hm-copy'] = (el) => { if (navigator.clipboard) navigator.clipboard.writeText(el.previousElementSibling.textContent).catch(() => {}); el.textContent = L('已复制', 'Copied'); };
  A['hm-login'] = (el) => { H.login[el.dataset.id] = true; (S.ui.hx = S.ui.hx || {})[el.dataset.id] = 'ready'; A['hm-dir'](el); };

  A['hm-plus'] = (el) => !H.sending && pop(el, `${oi(I.upload, L('剧本或素材', 'Script or media'), L('文档、表格、图片、视频、音频', 'Documents, sheets, images, video, audio'), 'hm-file')}${oi(I.spark, L('使用技能', 'Use a skill'), L('按现成的步骤来做', 'Follow a ready-made process'), 'hm-skill', { r: I.chev })}`, 270, { gap: 20 });
  A['hm-skill'] = () => { cur.innerHTML = `<h4>${L('技能', 'Skills')}</h4>${SKILLS.map(([id, n, d]) => oi('', tx(n), tx(d), 'hm-skillset', { d: `data-id="${id}"`, cur: H.skill === id, r: H.skill === id ? tick : '' })).join('')}`; cur.querySelector('button').focus(); };
  const backToText = () => { OD.closePop(true); sync(); focusKey('#hmText'); };
  A['hm-skillset'] = (el) => { H.skill = H.skill === el.dataset.id ? null : el.dataset.id; backToText(); };
  A['hm-file'] = () => { H.files.push(H.files.length % 2 ? L('灯塔参考.jpg', 'lighthouse-ref.jpg') : L('雨夜便利店.docx', 'Rainy night store.docx')); backToText(); };
  A['hm-unchip'] = (el) => { if (H.sending) return; if (el.dataset.k === 'skill') H.skill = null; else H.files.splice(+el.dataset.k, 1); sync(); focusKey('#hmText'); };
  A['hm-try'] = (el) => { const t = document.getElementById('hmText'); t.value = tx(IDEAS[+el.dataset.k][1]); t.dispatchEvent(new Event('input')); t.focus(); };

  A['hm-gear'] = (el) => pop(el, `<div class="rw"><span>${L('语言', 'Language')}</span><span class="sg"><button data-act="hm-lang" data-k="zh" aria-pressed="${S.lang === 'zh'}">中文</button><button data-act="hm-lang" data-k="en" aria-pressed="${S.lang === 'en'}">English</button></span></div>
    <div class="rw"><span>${L('打开时显示', 'Open to')}</span><span class="sg"><button data-act="hm-start" data-k="home" aria-pressed="${keep.start === 'home'}">${L('首页', 'Home')}</button><button data-act="hm-start" data-k="last" aria-pressed="${keep.start === 'last'}">${L('上次的项目', 'Last project')}</button></span></div><hr>
    ${[['chip', L('本机与模型', 'This computer and models'), 'models'], ['terminal', L('助手与集成', 'Assistants and integrations'), 'integrations'], ['globe', L('云端接口', 'Online services'), 'cloud'], ['book', L('提示词框架', 'Prompt frameworks'), 'prompts'], ['tool', L('专业工具', 'Pro tools'), 'tools']].map(([ic, t, h]) => oi(I[ic], t, '', 'go', { d: `data-href="#/${h}"` })).join('')}`, 280, { below: false });
  A['hm-lang'] = (el) => { S.lang = el.dataset.k; store.setItem('odp.lang', S.lang); H.quiet = true; OD.render(true); from = '[data-act="hm-gear"]'; back(); };
  A['hm-start'] = (el) => { keep.start = el.dataset.k; el.parentNode.querySelectorAll('button').forEach((n) => n.setAttribute('aria-pressed', n === el)); };
  A['hm-machine'] = (el) => {
    const m = M();
    pop(el, `<div class="rw"><b>${m.name}</b><span class="s">${m.sub}</span></div><div class="mtr"><span>${tx(m.memLabel)} ${m.mem[0]} / ${m.mem[1]} GB</span><span>${L(`磁盘剩 ${m.disk} GB`, `${m.disk} GB free`)}</span><i><i style="width:${(m.mem[0] / m.mem[1]) * 100}%"></i></i></div>
      ${mods().length ? `<hr>${mods().map((x) => `<div class="rw"><span>${x.name}</span><button class="sw" role="switch" aria-checked="${x.on !== !!H.off[x.id]}" aria-label="${x.name}" data-act="hm-sw" data-id="${x.id}"></button></div>`).join('')}` : `<p class="no">${m.models.length ? L('还没有下载本地模型。', 'No local models downloaded yet.') : L('这台电脑没有可用的本地模型，可以用云端接口。', 'No local models are available for this computer. Online services still work.')}</p>`}<hr>${oi(I.gear, L('管理模型', 'Manage models'), '', 'go', { d: 'data-href="#/models"' })}`, 290, { below: false });
  };
  A['hm-sw'] = (el) => { const id = el.dataset.id; H.off[id] = !H.off[id]; el.setAttribute('aria-checked', String(local(id).on !== !!H.off[id])); };
  A['hm-eg'] = (el) => pop(el, `${oi(I.image, L('图像创作示例画布', 'Image creation example'), L('下载约 28 MB', 'About 28 MB to download'), 'hm-egdl')}${oi(I.video, L('视频创作示例画布', 'Video creation example'), L('下载约 26 MB', 'About 26 MB to download'), 'hm-egdl')}`, 270, { right: true });
  A['hm-egdl'] = () => { OD.closePop(true); OD.toast(L('正在下载示例，好了会自动打开（原型不会真的下载）', 'Downloading. It opens when ready (not a real download)')); };

  /* ---------- 动作 ---------- */
  document.addEventListener('click', (e) => { if (innerWidth <= 900 && document.body.classList.contains('side-open') && !e.target.closest('.side, .pop, #layer')) { e.preventDefault(); e.stopPropagation(); A['hm-side'](); } }, true);
  window.addEventListener('resize', () => { if (innerWidth > 900) document.body.classList.remove('side-open'); });
  document.addEventListener('click', (e) => { if (e.target.closest('.side a')) document.body.classList.remove('side-open'); });
  A['hm-side'] = () => { document.body.classList.toggle(innerWidth <= 900 ? 'side-open' : 'side-off'); setTimeout(() => { const n = [...document.querySelectorAll('.hs-t')].find((x) => x.offsetParent); if (n) n.focus({ preventScroll: true }); }, 0); };
  A['hm-find'] = () => { H.find = true; document.body.classList.remove('side-open'); if (OD.route() === 'projects') OD.render(true); else location.hash = '#/projects'; };
  A['hm-filter'] = (el) => { H.filter = el.dataset.k; document.querySelectorAll('.tabs button[data-k]').forEach((n) => n.setAttribute('aria-pressed', n === el)); document.getElementById('hmList').innerHTML = listHtml(); };
  const seen = (f) => { if (f.say && f.say.act === 'hm-open') delete f.say; };
  const go = () => { if (location.hash === '#/canvas/blank') OD.render(); else location.hash = '#/canvas/blank'; };
  OD.newFilm = () => {
    let f = H.films.find((x) => x.board && idle(x));
    if (!f) { f = blankFilm(); }
    OD.openFilm(f.name, [], f); go();
  };
  /* 从标签直接进画布时，也给它一个项目 */
  function adopt() { const f = H.films.find((x) => x.board && idle(x)) || blankFilm(); f.board = S.ui.boards.blank; f.board.name = f.name; }
  function blankFilm() {
    const f = { id: `n${H.n += 1}`, blank: true, name: T('未命名项目', 'Untitled project'), at: T('刚刚', 'just now'), shots: [] };
    if (H.scene === 'first') { H.scene = 'back'; H.films = []; } H.films.unshift(f); H.last = f.id; return f;
  }
  A['hm-blank'] = () => { OD.closePop(true); OD.newFilm(); };
  A['hm-open'] = (el, ev) => {
    const hit = ev && ev.target && ev.target.closest && ev.target.closest('.fr.ko');
    if (hit) { A['hm-fix'](hit); return; }
    const f = el.dataset.id === 'eg' ? seedFilms()[1] : film1(el.dataset.id); if (!f) return;
    f.why = vram() ? T('显卡内存不够。', 'Not enough graphics memory.') : T('视频服务没有按时返回。', 'The video service didn’t respond in time.');
    OD.closePop(true); OD.openFilm(f.name, f.stills ? f.stills.map((n) => ({ img: n, st: 'done', kind: 'image', t: T('', '') })) : f.shots, f); seen(f); go();
  };
  A['hm-dots'] = (el) => { const id = el.dataset.id; pop(el, `${oi('', L('打开', 'Open'), '', 'hm-open', { d: `data-id="${id}"` })}${oi('', L('重命名', 'Rename'), '', 'hm-rename', { d: `data-id="${id}"` })}${oi('', L('导出画布归档', 'Export canvas archive'), '', 'toast', { d: `data-msg="${L('会保存一个 .canvas 文件（原型不会真的导出）', 'Saves a .canvas file (not a real export)')}"` })}${oi('', L('删除…', 'Delete…'), '', 'hm-del', { d: `data-id="${id}"`, cls: 'danger' })}`, 180, { right: true }); };
  A['hm-rename'] = (el) => {
    const f = film1(el.dataset.id); OD.closePop(true);
    const m = OD.modal(L('重命名项目', 'Rename project'), `<input id="hmName" type="text" value="${esc(tx(f.name))}" aria-label="${L('项目名称', 'Project name')}"><div class="mbtn"><button class="btn" data-act="close">${L('取消', 'Cancel')}</button><button class="btn primary" id="hmNameOk">${L('重命名', 'Rename')}</button></div>`);
    const i = m.querySelector('#hmName'); i.focus(); i.select();
    const ok = () => { const v = i.value.trim(); if (!v) return; f.name.zh = v; f.name.en = v; OD.closeModal(); paint(); back(); };
    m.querySelector('#hmNameOk').onclick = ok; i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) ok(); };
  };
  A['hm-del'] = (el) => {
    const f = film1(el.dataset.id); OD.closePop(true); const bd = f.board; const busy = count(f, 'gen', 'wait') || (bd && (bd.building || (bd.mrun && bd.mrun.st === 'run') || bd.nodes.some((x) => x.st === 'gen' || x.st === 'queue'))) || (f.say && f.say.who && f.say.kind !== 'ask'); const n = esc(tx(f.name));
    const m = OD.modal(busy ? L('现在不能删除', 'Can’t delete right now') : L(`删除《${n}》？`, `Delete “${n}”?`), `<div>${busy ? L('还有任务在进行。等它完成，或先打开项目停止任务。', 'Work is still in progress. Wait for it to finish, or open the project and stop it.') : L('会移到系统回收站，可以从那里恢复。', 'It moves to your system’s recycle bin, where you can restore it.')}</div><div class="mbtn"><button class="btn" data-act="close">${busy ? L('知道了', 'OK') : L('取消', 'Cancel')}</button>${busy ? '' : `<button class="btn danger" id="hmDel">${L('删除', 'Delete')}</button>`}</div>`);
    m.querySelector('.btn[data-act=close]').focus();
    const b = m.querySelector('#hmDel'); if (b) b.onclick = () => { H.films = H.films.filter((x) => x !== f); if (bd && S.ui.boards.blank === bd) OD.openFilm(null, [], {}); OD.closeModal(); paint(); OD.toast(L('已移到系统回收站', 'Moved to the recycle bin')); };
  };
  A['hm-ask'] = (el) => pop(el, `<h4>${L('他拉紧雨衣，用哪一张？', 'He pulls his raincoat tight. Which one?')}</h4><div class="pick">${[['lh-man-coat', L('黄色雨衣', 'Yellow coat')], ['lh-red-coat', L('红色雨衣', 'Red coat')]].map(([i, t]) => `<button data-act="hm-answer" data-v="${i}"><img src="${IMG}${i}.webp" alt=""><span>${t}</span></button>`).join('')}</div>`, 372);
  A['hm-answer'] = (el) => { const f = film1('keeper'); const s = f.shots[4]; s.to = el.dataset.v; s.st = 'wait'; f.say = { who: 'claudecode', until: 4, text: T('第 5 镜选好了，正在排队', 'Shot 5 is chosen and queued') }; done(); };
  A['hm-pick5'] = (el) => { const f = film1('keeper'); const s = f.shots[4]; s.to = el.dataset.v; s.st = 'wait'; delete f.say; OD.redoShot(4, el.dataset.v); };
  A['hm-fix'] = (el) => pop(el, `<p class="no">${vram() ? L('显卡内存不够。提示词和参考图都还在。', 'Not enough graphics memory. The prompt and references are still there.') : L('视频服务没有按时返回。提示词和参考图都还在。', 'The video service didn’t respond in time. The prompt and references are still there.')}</p>${(vram() ? [[L('降低清晰度再试', 'Try again at a lower resolution'), L('本机生成，480p', 'On this computer, 480p')], [L('先停掉图片模型再试', 'Stop the image model, then retry'), L('本机生成，画质不变', 'On this computer, same quality')], [L('这一镜改用云端', 'Use the online service for this shot'), L('发给 MiniMax，可能计费', 'Goes to MiniMax; may cost money')]] : [[L('再试一次', 'Try again'), L('仍发给 MiniMax，可能再次计费', 'Goes to MiniMax again; may cost money again')]]).map(([b, s]) => oi('', b, s, 'hm-retry')).join('')}`, 290);
  A['hm-retry'] = () => { const s = film1('cat').shots[3]; if (s.st === 'ko') { s.to = s.img; s.img = null; s.st = 'wait'; } done(); };

  /* 发送：没选助手就地打开列表；选过就新建项目，打开画布 */
  A['hm-send'] = () => send(false);
  function send(stay) {
    if (H.sending) return;
    if (!ready()) { focusKey('#hmText'); return; }
    const d = director();
    H.stay = !!stay;
    if (!d) { H.need = true; openPanel('director'); return; }
    const t = H.text.trim() || H.files[0].replace(/\.\w+$/, '');
    const nm = nameOf(t);
    H.sending = { nm, t, d }; sync();
    H.go = setTimeout(() => finish(stay || OD.route() !== 'home'), stay ? 500 : 1500);
  }
  /* 起名：取第一句，去掉引号和开头的符号。真实产品由助手起名 */
  function nameOf(t) {
    const s = t.replace(/[“”"「」『』]/g, '').replace(/^(?:(?!《)[\s\p{P}\p{S}])+/u, '').split(/[。！？!?\n…]|(?<=[a-z]{3})\.(?=\s+[A-Z]|\s*$)/)[0].trim();
    if (!s) return L('未命名项目', 'Untitled project');
    const n = s.split(/([，,；;])/).reduce((a, x) => (a.replace(/[，,；;]/g, '').length < 5 ? a + x : a), '').replace(/[，,；;\s]+$/, '').trim();
    const c = Array.from(n); const max = /[\u3040-\u9fff\uac00-\ud7af]/.test(n) ? 14 : 32;
    if (c.length <= max) return n;
    const cut = c.slice(0, max - 1).join(''); return `${max === 32 && cut.lastIndexOf(' ') > 10 ? cut.slice(0, cut.lastIndexOf(' ')) : cut}…`;
  }
  A['hm-stay'] = () => { clearTimeout(H.go); finish(true); };
  function finish(stay) {
    if (!H.sending) return;
    const { nm, t, d } = H.sending; H.sending = null; H.caret = null;
    const sk = SKILLS.find((x) => x[0] === H.skill); const add = [H.files.length && [`附件：${H.files.join('、')}`, `Files: ${H.files.join(', ')}`], sk && [`技能：${sk[1].zh}`, `Skill: ${sk[1].en}`]].filter(Boolean);
    const say = (zh, en, o = {}) => ({ who: d.id, text: T(zh, en), ...o });
    const f = { id: `n${H.n += 1}`, idea: t, name: T(nm, nm), at: T('刚刚', 'just now'), shots: [], enter: true, stage: T('剧本写好后，镜头会出现在这里', 'Shots appear here once the script is ready'), say: say('正在写剧本', 'Writing the script'),
      extra: add.length ? T(`\n${add.map((x) => x[0]).join('\n')}`, `\n${add.map((x) => x[1]).join('\n')}`) : null,
      steps: [(x) => { if (x.board && x.board.drafted) return; x.script = true; x.stage = T('剧本写好了，看过后再拆成镜头', 'The script is ready. Shots come after you read it'); x.say = say('剧本写好了，等你看', 'The script is ready to read', { kind: 'ask', act: 'hm-open' }); }] };
    f.onDraft = (shown) => { f.script = true; f.stage = T('剧本在画布上，看过后再拆成镜头', 'The script is on the canvas. Shots come after you read it'); f.say = say('剧本写好了，等你看', 'The script is ready to read', { kind: 'ask', act: 'hm-open' }); if (shown && OD.route() === 'canvas') seen(f); };
    if (H.scene === 'first') { H.scene = 'back'; H.films = []; }
    H.films.unshift(f); H.last = f.id; H.text = ''; H.files = []; H.skill = null;
    if (stay) { if (OD.route() === 'home') { OD.render(true); focusKey('#hmText'); } else paint(); return; }
    OD.openFilm(f.name, [], f); go();
  }

  /* 拖文件进来 */
  let dragT = null;
  const hasFile = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files') && isHome();
  const dragEnd = () => { clearTimeout(dragT); document.body.classList.remove('dropping'); };
  document.addEventListener('dragover', (e) => { if (!hasFile(e)) return; e.preventDefault(); document.body.classList.add('dropping'); clearTimeout(dragT); dragT = setTimeout(dragEnd, 600); });
  document.addEventListener('drop', (e) => { if (!hasFile(e)) return; e.preventDefault(); dragEnd(); if (H.sending) return; [...e.dataTransfer.files].forEach((f) => H.files.push(f.name)); if (OD.route() !== 'home') location.hash = '#/home'; else { sync(); focusKey('#hmText'); } });
})();
