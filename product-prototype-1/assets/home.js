/* Local Home prototype. Sample data with a tab-scoped draft checkpoint in demo-session.js. */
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

  const IDEAS = [
    [T('旅行短片', 'Travel recap'), T('海边旅行，15 秒。从清晨的海浪，到追着浪花跑的朋友，最后定格在日落的合影。', 'A 15-second seaside trip. Start with the morning waves, follow friends running in the surf, then freeze on a group photo at sunset.'), I.map],
    [T('产品广告', 'Product ad'), T('冷萃咖啡广告，30 秒。冰块落入玻璃杯，咖啡缓缓注入，最后让杯壁上的水珠映出品牌标志。', 'A 30-second cold brew ad. Ice drops into a glass, coffee pours over it, then a bead of condensation reflects the brand logo.'), I.cube],
    [T('故事短片', 'Short story'), T('守灯人等船，45 秒。黄昏时他点亮灯塔，在风暴里等了一夜。天亮时，空荡的海面上飘来一封信。', 'The keeper waits for a ship, 45 seconds. He lights the beacon at dusk and waits all night in a storm. At dawn, a letter floats in on an empty sea.'), I.film],
  ];

  const SKILLS = [
    ['screenplay', T('剧本创作', 'Screenplay'), T('从一句话写到分场剧本', 'From one line to a scene-by-scene script'), T('雨夜，便利店店员收到一张十年前的纸币，写成三分钟短片', 'A clerk on a rainy night is handed a banknote from ten years ago. Make it a three-minute short')],
    ['science-explainer', T('科普讲解', 'Science explainer'), T('讲解稿、分镜、配音一起做', 'Script, storyboard and narration together'), T('用 60 秒讲清楚为什么天空是蓝的，给小学生看', 'Explain why the sky is blue in 60 seconds, for primary school kids')],
    ['character-replacement', T('角色替换', 'Character replacement'), T('换掉视频里的人物，保留其余画面', 'Swap a person in a video and keep the rest'), T('把这段视频里的守灯人换成我上传的角色', 'Replace the lighthouse keeper in this clip with my character')],
    ['video-link-import', T('从链接导入视频', 'Import video from a link'), T('联网下载后放进项目', 'Downloads the video into the project'), T('导入这个链接里的视频，拆成镜头', 'Import the video at this link and split it into shots')],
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
    { id: 'ep2', cover: IMG + 'lh-woman-face.webp', name: T('守灯人 第 2 集', 'The Keeper, episode 2'), at: T('周四 11:05', 'Thu 11:05'), serie: 'light',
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

  const initialScene = new URLSearchParams(location.search).get('first') === '1' ? 'first' : 'back';
  const fresh = () => ({
    scene: initialScene, base: initialScene, mac: 'win', text: '', skill: null, files: [], open: 'canvas', films: seedFilms().map(f => f.serie ? { ...f, folder: 'group-1' } : f),
    folders: [{ id: 'group-1', name: T('守灯人系列', 'The Keeper series') }], trash: [], homeQuery: '',
    crew: { director: 'claudecode' }, off: {}, login: {}, dl: {}, seen: false, q: '', filter: 'all', group: false, sort: 'at', view: 'reel', n: 0,
  });
  const keep = { theme: store.getItem('odp.theme') || 'dark', shell: new URLSearchParams(location.search).get('shell') === 'desktop' ? 'desktop' : 'web', start: store.getItem('odp.start') || 'home' };
  OD.startPref = () => keep.start;
  let H = fresh();
  OD.homeState = () => H;
  const attachments = new Map();
  const previews = new Map();
  const clearPreviews = () => { previews.forEach((url) => URL.revokeObjectURL(url)); previews.clear(); attachments.clear(); };
  const seatInit = () => { H.crew = { director: H.scene === 'first' ? null : 'claudecode', ...(H.scene === 'first' ? { image: null, video: null, audio: null } : MACHINES[H.mac].seats) }; H.dl = {}; H.have = H.scene === 'first' ? [] : null; S.ui.harness = H.scene === 'first' ? null : 'Claude Code'; };
  seatInit();
  OD.pageReset.push(() => { const { base, mac } = H; clearTimeout(H.go); clearPreviews(); H = fresh(); H.scene = H.base = base; H.mac = mac; seatInit(); });

  const M = () => MACHINES[H.mac];
  const vram = () => H.mac === 'win';
  const director = () => (H.crew.director === 'builtin' ? BUILTIN : DIRECTORS.find((d) => d.id === H.crew.director));
  const mods = () => M().models.filter((m) => !H.have || H.have.includes(m.id));
  const local = (id) => M().models.find((m) => m.id === id);
  const isHome = () => ['home', 'canvases', 'projects'].includes(OD.route());

  const secs = f => {
    if (f.shots.length) return f.shots.reduce((a,s) => a + s.d, 0);
    const rows = f.board?.nodes.find(n => n.id === f.board.scriptBoard || n.role === 'shots')?.rows;
    return rows?.reduce((total, row) => total + row.dur, 0) || 0;
  };
  const mmss = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
  const count = (f, ...st) => f.shots.filter((s) => st.includes(s.st)).length;

  /* ---------- 评审入口跟随侧栏 ---------- */
  const sel = (act, val, opts) => `<select data-hm="${act}">${opts.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${tx(t)}</option>`).join('')}</select>`;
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
      : `<button class="rv-b0" data-act="rv" title="${L('评审原型', 'Review the prototype')}" aria-label="${L('评审原型', 'Review the prototype')}">${I.flag}</button>`;
  }
  A.rv = () => { rvOpen = !rvOpen; review(); focusKey('#rv [data-act=rv]', '#side [data-act=rv]'); };
  A['rv-notes'] = () => { S.notes = !S.notes; store.setItem('odp2.notes', S.notes ? '1' : '0'); document.body.classList.toggle('notes-on', S.notes); review(); };
  A['rv-hot'] = () => { S.hot = !S.hot; store.setItem('odp2.hot', S.hot ? '1' : '0'); document.body.classList.toggle('hot-on', S.hot); review(); };
  document.addEventListener('click', (e) => { if (e.target.closest('#closeNotes')) setTimeout(review, 0); });
  document.addEventListener('change', (e) => {
    const k = e.target.dataset && e.target.dataset.hm; if (!k) return;
    const v = e.target.value;
    if (k === 'lang') { S.lang = v; store.setItem('odp.lang', v); } else if (k === 'scene' || k === 'mac') { H[k] = v; if (k === 'scene') H.base = v; if (k === 'mac') S.hw = MACHINES[v].hw; H.need = false; seatInit(); } else { keep[k] = v; store.setItem(`odp.${k}`, v); }
    OD.render(true);
    focusKey(`#rv [data-hm="${k}"]`);
  });

  /* ---------- 侧栏：沿用桌面端 ---------- */
  const alert = (f) => (f.say && f.say.kind === 'ask' ? 'ask' : count(f, 'ko') ? 'bad' : '');
  OD.side = (page) => {
    const primary = [
      ['home', 'home', L('首页', 'Home')], ['canvases', 'canvas', L('画布', 'Canvas')],
      ['projects', 'folder', L('项目', 'Projects')],
      ['library', 'layers', L('资产库', 'Library')], ['recipes', 'spark', L('技能', 'Skills')],
      ['tools', 'tool', L('专业工具', 'Pro tools')],
    ];
    const settings = [
      ['models', 'chip', L('本机与模型', 'Device & models')], ['integrations', 'terminal', L('助手与集成', 'Assistants & integrations')],
      ['cloud', 'globe', L('云端接口', 'Cloud APIs')], ['prompts', 'book', L('提示词框架', 'Prompt frameworks')],
    ];
    const links = (items) => items.map(([id, ic, text]) => `<a href="#/${id}" ${page === id ? 'aria-current="page"' : ''}>${I[ic]}${text}</a>`).join('');
    return `<div class="hs">
      <div class="hs-brand"><a href="#/home"><img src="assets/img/logo.png" alt="">OpenDirector</a>
        <button class="hs-gear hs-t" data-act="hm-side" aria-label="${L('收起侧栏', 'Close sidebar')}">${I.x}</button></div>
      <nav class="hs-nav" aria-label="${L('主导航', 'Main')}">${links(primary)}
        <div class="hs-lab">${L('模型与配置', 'Models & settings')}</div>${links(settings)}
      </nav>
      <div class="hs-foot">
        <button class="hs-mac" data-act="hm-machine" title="${M().name}">${I.chip}${L('演示设备', 'Demo device')}</button>
        ${demo ? '' : `<button class="hs-gear hs-review" data-act="rv" title="${L('评审原型', 'Review the prototype')}" aria-label="${L('评审原型', 'Review the prototype')}">${I.flag}</button>`}
        <button class="hs-gear" data-act="hm-gear" title="${L('偏好设置', 'Preferences')}" aria-label="${L('偏好设置', 'Preferences')}">${I.gear}</button>
      </div></div>`;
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

  /* ---------- 项目状态 ---------- */
  function status(f) {
    const board = f.board?.nodes?.findLast((n) => n.type === 'board' && n.rows?.length);
    if (board && !f.shots.length) return { k: '', text: L(`已拆分 ${board.rows.length} 个镜头`, `Storyboard · ${board.rows.length} shots`) };
    if (f.say && f.say.until !== undefined && f.shots[f.say.until].st === 'wait') return { k: '', text: tx(f.say.text) };
    if (f.say && f.say.kind === 'ask') return { k: 'ask', text: f.say.act === 'hm-ask' ? L('第 5 镜 · 选择画面', 'Choose a frame for shot 5') : tx(f.say.text), act: f.say.act };
    const ko = f.shots.findIndex((s) => s.st === 'ko');
    if (ko >= 0) return { k: 'bad', text: L(`第 ${ko + 1} 镜失败 · 查看重试选项`, `Shot ${ko + 1} failed · Retry options`), act: 'hm-fix' };
    const g = f.shots.findIndex((s) => s.st === 'gen');
    if (g >= 0) return { k: 'working', text: L(`第 ${g + 1} 镜生成中 · ${f.shots[g].p}%`, `Rendering shot ${g + 1} · ${f.shots[g].p}%`) };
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
  const canvasMode = () => location.hash === '#/home/canvas';
  const scriptMode = () => H.splitScript && !canvasMode();
  const hasBrief = () => ready() || !!H.skill;
  function modePicker() {
    const active = canvasMode() ? 'canvas' : 'generate';
    const modes = [['generate', I.spark, L('生成', 'Generate')], ['canvas', I.canvas, L('画布', 'Canvas')]];
    return `<div class="hm-modes" role="tablist" aria-label="${L('创作方式', 'Creation mode')}">
      ${modes.map(([id, icon, name]) => `<button id="mode-${id}" data-act="hm-mode" data-mode="${id}" role="tab" aria-selected="${id === active}" aria-controls="hmPanel" tabindex="${id === active ? 0 : -1}">${icon}${name}</button>`).join('')}
    </div>`;
  }
  let focusMode = '';
  A['hm-mode'] = el => {
    if (H.sending || el.getAttribute('aria-selected') === 'true') return;
    focusMode = '.hm-modes [aria-selected=true]';
    location.hash = el.dataset.mode === 'canvas' ? '#/home/canvas' : '#/home';
  };
  A['hm-arrange'] = () => {
    if (H.sending) return;
    focusMode = '#hmPlus';
    location.hash = '#/home/canvas';
  };
  A['hm-script'] = () => {
    if (H.sending) return;
    H.splitScript = true;
    backToText();
  };
  function canvasHint() {
    if (hasBrief()) return `<span>${L('想法和素材将放到新画布，由你决定何时起草。', 'Bring the idea and files to a new canvas. Start drafting when ready.')}</span>`;
    const recent = H.scene !== 'first' && films().find(f => f.id === H.last);
    const resume = recent ? `<button data-act="hm-open" data-id="${recent.id}" title="${esc(tx(recent.name))}">${I.canvas}<span>${L('继续编辑', 'Resume')} · ${esc(tx(recent.name))}</span></button>` : '';
    return `${resume}<button data-act="go" data-href="#/canvases">${I.layers}${L('画布工作区', 'Canvas workspace')}${I.chev}</button>`;
  }
  function hint() {
    if (H.sending) return `<span class="spin"></span>${L(`正在新建《${esc(H.sending.nm)}》`, `Creating “${esc(H.sending.nm)}”`)}<button data-act="hm-stay">${L('留在首页', 'Stay on Home')}</button>`;
    if (canvasMode()) return canvasHint();
    const compact = (wide, narrow) => `<span class="hm-long">${wide}</span><span class="hm-short">${narrow}</span>`;
    const examples = `<button data-act="hm-examples" aria-haspopup="true">${compact(L('试填范例', 'Try a sample'), L('看范例', 'Samples'))}${I.down}</button>`;
    if (scriptMode()) return `${!H.text.trim() ? examples : ''}<span>${L('保留原剧本，按文字拆分镜。素材单独放到画布上。本地演示，不上传、不计费。', 'Your original script is kept. Files stay on the canvas. Local demo, no uploads or charges.')}</span>`;
    const d = director();
    const to = d ? L(`正式使用时发给 ${tx(d.to)}`, `In the app, content goes to ${tx(d.to)}`) : L('无需配置模型', 'No setup needed');
    const note = ready() ? `<span class="hm-destination">${esc(to)}${L('。演示不上传、不计费。', '. Demo only, no uploads or charges.')}</span>` : '';
    return `<button data-act="hm-script">${I.table}${compact(L('剧本拆分镜', 'Script to shots'), L('拆分镜', 'Split script'))}</button>
      <button data-act="hm-arrange">${I.layers}${compact(L('在画布排素材', 'Arrange on canvas'), L('排素材', 'Arrange'))}</button>
      ${H.text.trim() ? '' : examples}${note}`;
  }
  A['hm-examples'] = el => pop(el, `<h4>${L('选择范例，填入后可修改', 'Choose a sample to edit')}</h4>${IDEAS.map(([name, , ic], i) =>
    oi(ic, tx(name), '', 'hm-try', { d: `data-k="${i}"` })).join('')}`, 244);
  A['hm-try'] = el => {
    const t = document.getElementById('hmText');
    OD.closePop(true);
    if (!t || H.sending) return;
    const sample = tx(IDEAS[Number(el.dataset.k)][1]);
    t.value = t.value.trim() ? `${t.value}\n${sample}` : sample;
    t.dispatchEvent(new Event('input'));
    t.focus();
  };

  /* ---------- 输入框 ---------- */
  const who = () => {
    const d = director();
    return `${d ? lg(d.id) : ''}<span>${d ? tx(d.name) : L('演示助手', 'Demo assistant')}</span>${I.down}`;
  };
  const chips = () => {
    const skill = H.skill ? `<span class="chip0">${I.spark}${tx(SKILLS.find((s) => s[0] === H.skill)[1])}<button data-act="hm-unchip" data-k="skill" aria-label="${L('移除技能', 'Remove skill')}">${I.x}</button></span>` : '';
    const task = scriptMode() ? `<span class="chip0 hm-task">${I.table}${L('剧本拆分镜', 'Script to shots')}<button data-act="hm-unchip" data-k="script" aria-label="${L('取消拆镜，回到起草脚本', 'Cancel split and return to script drafting')}">${I.x}</button></span>` : '';
    return task + skill + H.files.map((n, i) => {
      const url = previews.get(n);
      const pic = url ? `<img decoding="sync" src="${esc(url)}" alt="">` : I.note;
      return `<span class="chip0" title="${esc(n)}">${pic}<span>${esc(n)}</span><button data-act="hm-unchip" data-k="${i}" aria-label="${L(`移除 ${esc(n)}`, `Remove ${esc(n)}`)}">${I.x}</button></span>`;
    }).join('');
  };
  function sendLabel() {
    if (H.sending) return `<span class="spin"></span>${L('起草中', 'Drafting')}`;
    if (scriptMode()) return `${L('拆成分镜', 'Split into shots')}${icon.up}`;
    if (!canvasMode()) return `${L('起草脚本', 'Draft script')}${icon.up}`;
    return hasBrief() ? `${L('带入新画布', 'Open in new canvas')}${icon.up}` : `${I.plus}${L('新建空白画布', 'New blank canvas')}`;
  }
  function placeholder() {
    if (canvasMode()) return L('写下想法或拖入素材，在画布上自由编排', 'Add an idea or drop files to arrange on a new canvas');
    if (scriptMode()) return L('粘贴剧本，每行一个镜头。按回车换行', 'Paste your script, one shot per line. Press Enter for a new line');
    return L('写下想法、粘贴剧本，或把照片、视频和文档拖到这里', 'Describe your idea, paste a script, or drop photos, videos and documents here');
  }
  function composer() {
    return `<div class="box" id="hmBox">
      <textarea id="hmText" rows="2" aria-label="${L('创意或剧本', 'Idea or script')}" placeholder="${placeholder()}" aria-describedby="hmHint">${esc(H.text)}</textarea>
      <div class="chips" id="hmChips">${chips()}</div>
      <div class="tools">
        <input hidden type="file" id="hmPicker" multiple accept="image/*,video/*,audio/*,.doc,.docx,.pdf,.txt,.md,.csv,.xls,.xlsx,.srt,.vtt,.ppt,.pptx">
        <button class="ic add" data-act="hm-file" id="hmPlus">${I.plus}${L('添加素材', 'Add files')}</button>
        <button class="ic" data-act="hm-skill" aria-haspopup="true">${I.wand}${L('技能', 'Skills')}</button>
        <span class="sp"></span>
        ${canvasMode() ? '' : `<button class="who" data-act="hm-who" id="hmWho" title="${L('助手和模型', 'Assistant and models')}" aria-haspopup="true">${who()}</button>`}
        <button class="send" data-act="hm-send" id="hmSend">${sendLabel()}</button>
      </div>
      ${pin('change', L('从想法或素材开始', 'Start with an idea or files'), L('选择的素材只在本页预览。点击起草脚本会打开项目，先看草稿再拆分镜。', 'Files are previewed locally. Draft script opens the project so you can review the draft before making a storyboard.'), 'right:22px;top:-11px')}</div>
      <div class="hint" id="hmHint" role="status">${hint()}</div>`;
  }
  /* 只更新输入框里变化的部分，不碰正在输入的文字 */
  const composerMarkup = new WeakMap();
  function sync() {
    // Browsers normalize SVG markup. Comparing innerHTML would rebuild buttons
    // and attachment previews on every keystroke, even while a menu has focus.
    const put = (id, v) => {
      const n = document.getElementById(id);
      if (!n || composerMarkup.get(n) === v) return;
      n.innerHTML = v;
      composerMarkup.set(n, v);
    };
    const b = document.getElementById('hmBox'); if (!b) return;
    document.querySelectorAll('.hm-modes button').forEach(el => { el.disabled = !!H.sending; });
    b.classList.toggle('busy', !!H.sending);
    const input = document.getElementById('hmText');
    input.readOnly = !!H.sending;
    if (input.placeholder !== placeholder()) input.placeholder = placeholder();
    b.classList.toggle('hm-script', !!scriptMode());
    put('hmChips', chips()); put('hmHint', hint()); put('hmWho', who()); put('hmSend', sendLabel());
    b.querySelectorAll('button:not(.pin)').forEach((n) => { n.disabled = !!H.sending; });
  }

  /* ---------- 页面 ---------- */
  const page = (title, body, cls) => ({
    wide: true, title, after,
    html: `<div class="hm ${cls}" data-drop="${L('放开，用这个文件开始', 'Drop to start from this file')}">${body}</div>`,
  });
  const search = (value) => `<label class="hm-search">${I.search}<input type="search" id="hmQ"
    placeholder="${L('搜索项目', 'Search')}" aria-label="${L('搜索片名、想法或镜头', 'Search titles, ideas or shots')}" value="${esc(value)}"></label>`;
  function templateCard(t) {
    const beats = OD.workflow.beats(t.id);
    const duration = beats.reduce((total, beat) => total + beat.duration, 0);
    const summary = L(`${duration} 秒 · ${beats.length} 个镜头`, `${duration}s · ${beats.length} shots`);
    const detail = beats.map(beat => `${esc(beat.label)} ${beat.duration}s`).join(' · ');
    const name = esc(tx(t.name));
    const use = L('使用模板', 'Use template');
    return `<button class="hm-template" data-act="studio-template" data-id="${t.id}"
        aria-label="${use} · ${name} · ${summary} · ${detail}">
      <img alt="" src="${esc(t.image)}" draggable="false">
      <span><strong>${name}</strong>
        <span class="hm-cut-summary">${summary}
          <span class="hm-beats wf-trackbar">${beats.map(beat => `<i style="flex:${beat.duration}"></i>`).join('')}</span>
        </span>
        <span class="hm-cut-detail">${detail}</span>
      </span>
      <span class="hm-use"><span>${use}</span>${icon.up}</span>
    </button>`;
  }
  P.home = () => {
    const first = H.scene === 'first';
    return page(L('首页', 'Home'), `<section class="intro">
      <h1>${L('今天想拍点什么？', 'What would you like to make?')}</h1>
      ${modePicker()}
      <div id="hmPanel" role="tabpanel" aria-labelledby="mode-${canvasMode() ? 'canvas' : 'generate'}" class="${canvasMode() ? 'hm-board' : ''}">${composer()}</div>
    </section>
      <section class="hm-templates">
        <header><h2>${L('从模板开始', 'Start from a template')}</h2><span>${L('点击模板，在新画布中展开', 'Choose a template to open it in a new canvas')}</span></header>
        <div class="hm-designs">${(OD.templates || []).map(templateCard).join('')}</div>
      </section>
      <section class="recent">
        <header><h2>${first ? L('示例项目', 'Sample projects') : L('最近项目', 'Recent projects')}</h2>
          ${first ? '' : `${search(H.homeQuery)}<a class="more" href="#/projects" data-act="hm-all">${L('全部项目', 'All projects')}${I.chev}</a>`}
        </header>
        <div class="hm-grid" id="hmFilms">${homeFilms()}</div>
        ${pin('new', L('回到最近项目', 'Resume recent work'), L('在封面上左右移动可预览镜头。点击封面继续编辑，或直接在下方选图、处理失败。', 'Move across a cover to preview shots. Open it to edit, or resolve a pending choice or failure below it.'), 'left:-24px;top:0')}
      </section>`, 'start');
  };

  function ideaText(f) {
    const b = f.board;
    if (b?.scriptBoard || b?.ideaId) {
      const id = b.scriptBoard ? b.draftId : b.ideaId;
      return tx(b.nodes.find(n => n.id === id)?.text) || '';
    }
    return f.idea || (f.blank && tx(b?.nodes.find(n => n.type === 'text' && tx(n.text))?.text)) || '';
  }
  function card(f) {
    const name = esc(tx(f.name));
    const sample = f.id.startsWith('eg-');
    const trashed = OD.route() === 'projects' && H.filter === 'trash';
    const frames = f.stills || f.shots.map((s) => s.st !== 'ko' && s.img).filter(Boolean);
    const wf = f.board?.workflow;
    const media = f.board?.nodes.find(n => n.role === 'asset' || n.role === 'file');
    const custom = wf && (!wf.sample || media?.filename);
    const poster = media?.type === 'image' && media.localUrl ? media.localUrl : custom ? '' : f.cover || (frames.length ? `${IMG}${frames.includes('cat-28') ? 'cat-28' : frames[0]}.webp` : '');
    const picture = custom && !poster
      ? `<span class="st-cover"><small>${I.table}${esc(tx(OD.templates.find(t => t.id === wf.kind).name))}</small><strong>${esc(tx(wf.subject))}</strong><span>${esc(tx(f.board.nodes.find(n => n.role === 'brief')?.text)?.split('\n')[1] || '')}</span></span>`
      : poster
      ? `<img alt="" draggable="false" src="${esc(poster)}" data-poster="${esc(poster)}" data-frames="${frames.join(',')}">`
      : `<span class="excerpt">${f.blank ? I.canvas : I.note}<span>${esc(ideaText(f) || tx(f.doc) || tx(f.stage) || tx(f.name))}</span></span>`;
    const st = sample ? null : status(f);
    const duration = secs(f);
    const meta = f.shots.length ? L(`${f.shots.length} 个镜头`, `${f.shots.length} shots`) : (tx(f.stage) || facts(f) || L('画布', 'Canvas'));
    const note = trashed
      ? `<button class="say" data-act="hm-restore" data-id="${f.id}">${I.undo}${L('恢复项目', 'Restore project')}</button>`
      : st?.act
      ? `<button class="say ${st.k}" data-act="${st.act}" data-id="${f.id}">${esc(st.text)}${I.chev}</button>`
      : `<span class="say ${st?.k || ''}">${esc(st?.text || meta)}</span>`;
    return `<article class="project ${f.enter ? 'enter' : ''}" data-film="${f.id}">
      <button class="nm" ${trashed ? "disabled" : ""} data-act="hm-open" data-id="${f.id}" aria-label="${L(`打开《${name}》`, `Open ${name}`)}">
        <span class="cover">${picture}
          ${wf && !custom ? `<span class="st-sample">${L('示例素材', 'Sample image')}</span>` : ''}
          ${duration ? `<span class="duration">${mmss(duration)}</span>` : ''}
          ${frames.length > 1 ? `<span class="scrub" aria-hidden="true">${frames.map(() => '<i></i>').join('')}</span><span class="frame-no" aria-hidden="true"></span>` : ''}
        </span>
        <span class="byline">${f.favorite ? `<span class="hm-star" title="${L('已收藏', 'Favorite')}">${I.star}</span>` : ''}<strong title="${name}">${name}</strong>${sample ? '' : `<span>${esc(OD.draftStamp(f) || tx(f.at))}</span>`}</span>
      </button>${note}
      ${sample || trashed ? '' : `<button class="hm-dots" data-act="hm-dots" data-id="${f.id}" aria-label="${L(`《${name}》的更多操作`, `More actions for ${name}`)}">${icon.dots}</button>`}
    </article>`;
  }

  function preview(cover, index) {
    const img = cover.querySelector('img[data-frames]');
    const bar = cover.querySelector('.scrub');
    if (!img || !bar) return;
    const frames = img.dataset.frames.split(',');
    const i = Math.max(0, Math.min(frames.length - 1, Math.floor(index * frames.length)));
    if (index === null) {
      cover.classList.remove('preview');
      img.src = img.dataset.poster;
      return;
    }
    if (cover.classList.contains('preview') && bar.children[i].classList.contains('on')) return;
    cover.classList.add('preview');
    bar.querySelector('.on')?.classList.remove('on');
    bar.children[i].classList.add('on');
    cover.querySelector('.frame-no').textContent = `${i + 1} / ${frames.length}`;
    img.src = `${IMG}${frames[i]}.webp`;
  }
  /* 建了但没动过的空项目不占位置 */
  const idle = (f) => f.blank && !f.savedAt && !f.renamed && !f.cover && !f.files?.length &&
    !f.shots.length && !f.board?.nodes?.length && !f.board?.msgs?.length;
  const films = () => H.films.filter((f) => !idle(f));
  /* 示例不会触发个人项目中的选图或生成任务。 */
  const examples = () => seedFilms().filter((f) => ['keeper', 'win', 'cat', 'keeper2', 'looks'].includes(f.id)).map((f) => ({
    id: `eg-${f.id}`, name: f.name, stills: f.stills,
    shots: f.shots.map((s) => ({ d: s.d, img: s.to || s.img, st: 'done', t: s.t })),
  }));
  function matches(f, query) {
    const q = query.trim().toLowerCase();
    const brief = f.board?.nodes.find(n => n.role === 'brief');
    const rows = f.board?.nodes.find(n => n.role === 'shots' || n.type === 'board')?.rows || [];
    const hit = v => String(v || '').toLowerCase().includes(q);
    return !q || [f.name.zh, f.name.en, ideaText(f), tx(brief?.text)].some(hit)
      || rows.some(r => hit(tx(r.t))) || f.shots.some(s => hit(tx(s.t)))
      || !!f.board?.nodes.some(n => n.type === 'text' && hit(tx(n.text)));
  }
  const noMatch = () => `<p class="empty">${L('没有匹配的项目，试试其他关键词。', 'No matching projects. Try another search.')}</p>`;
  const homeFilms = () => {
    if (H.scene === 'first') return examples().slice(0, 4).map(card).join('');
    const q = H.homeQuery;
    const list = films().filter(f => matches(f, q)).slice(0, q.trim() ? undefined : 4);
    if (list.length) return list.map(card).join('');
    return q.trim() ? noMatch() : `<p class="empty">${L('还没有项目。创建画布或使用模板开始吧。', 'No projects yet. Start with a blank canvas or a template.')}</p>`;
  };
  const TABS = () => [
    ['all', L('全部', 'All')], ['favorite', L('收藏', 'Favorites')], ['need', L('待处理', 'Needs attention')],
    ...(H.scene === 'first' ? [] : H.folders).map(g => [g.id, tx(g.name)]), ['trash', L('回收站', 'Trash')],
  ];
  const filters = () => TABS().map(([k, label]) =>
    `<button data-act="hm-filter" data-k="${k}" aria-pressed="${H.filter === k}">${k.startsWith('group-') ? I.folder : ''}${esc(label)}</button>`).join('');
  function listHtml() {
    const trash = H.filter === 'trash';
    const all = H.scene === 'first' ? [] : trash ? H.trash : films();
    const list = all.filter((f) => {
      if (H.filter === 'favorite' && !f.favorite) return false;
      if (H.filter === 'need' && !alert(f)) return false;
      if (H.filter.startsWith('group-') && f.folder !== H.filter) return false;
      return matches(f, H.q);
    });
    if (H.sort === 'title') {
      const compare = new Intl.Collator(S.lang === 'zh' ? 'zh-CN' : 'en-US', { numeric:true });
      list.sort((a, b) => compare.compare(tx(a.name), tx(b.name)));
    }
    if (H.sort === 'saved') list.sort((a,b) => (b.savedAt || 0) - (a.savedAt || 0));
    if (list.length) return list.map(card).join('');
    if (H.q.trim()) return noMatch();
    const empty = {
      all: L('还没有项目。新建画布开始创作。', 'No projects yet. Start with a blank canvas.'),
      favorite: L('点击项目右上角的菜单即可收藏。', 'Use the menu on a project to add it to favorites.'),
      need: L('没有待处理的项目。', 'No projects need attention.'),
      trash: L('回收站为空。', 'Trash is empty.'),
    };
    return `<p class="empty">${empty[H.filter] || L('这个文件夹为空。可在项目菜单中移动项目。', 'This folder is empty. Move projects here from their menus.')}</p>`;
  }
  function projectTools() {
    const sort = [['at', L('最近打开', 'Last opened')], ['saved', L('最近保存', 'Last saved')], ['title', L('项目名称', 'Title')]];
    const views = [['reel', I.tiles, L('网格视图', 'Grid view')], ['list', I.rows, L('列表视图', 'List view')]];
    return `<div class="pj-controls">
      <label><select id="pjSort" aria-label="${L('项目排序','Sort projects')}">${sort.map(([id, name]) =>
        `<option value="${id}" ${H.sort === id ? 'selected' : ''}>${name}</option>`).join('')}</select>${I.down}</label>
      <div role="group" aria-label="${L('项目视图','Project view')}">${views.map(([id, ic, title]) =>
        `<button data-act="pj-view" data-k="${id}" aria-pressed="${H.view === id}" aria-label="${title}" title="${title}">${ic}</button>`).join('')}</div>
    </div>`;
  }
  A['pj-view'] = el => {
    H.view = el.dataset.k;
    el.parentNode.querySelectorAll('button').forEach(n => n.setAttribute('aria-pressed', n === el));
    document.getElementById('hmList').classList.toggle('pj-list', H.view === 'list');
  };
  P.projects = () => page(L('项目', 'Projects'), `<header class="hm-project-head"><h1>${L('项目', 'Projects')}</h1>
    ${search(H.q)}
    <button data-act="hm-folder">${I.folder}${L('新建文件夹', 'New folder')}</button>
    <button data-act="hm-blank">${I.plus}${L('新建空白画布', 'New blank canvas')}</button>
    </header><div class="pj-bar"><div id="hmTabs">${filters()}</div>${projectTools()}</div><div class="hm-grid ${H.view === 'list' ? 'pj-list' : ''}" id="hmList">${listHtml()}</div>`, 'pj-pg');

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
  const near = (n) => { const f = n && n.closest && n.closest('[data-film]'); return f ? `[data-film="${f.dataset.film}"] .nm` : null; };
  const focusKey = (...ks) => { for (const k of ks) { const n = k && document.querySelector(k); if (n && n.offsetParent) { n.focus({ preventScroll: true }); return; } } };
  function paint() {
    if (!isHome()) return;
    if (document.querySelector('.pop, #layer .modal')) { H.late = true; return; }
    H.late = false;
    const k = keyOf(document.activeElement); const put = (id, v) => { const n = document.getElementById(id); if (n && n.innerHTML !== v) n.innerHTML = v; };
    put('hmTabs', filters());
    if (OD.route() === 'canvases') OD.refreshHub?.();
    else if (OD.route() === 'home') put('hmFilms', homeFilms());
    else put('hmList', listHtml());
    sync(); mute();
    if (document.activeElement === document.body) focusKey(k);
  }
  function after(main) {
    const quiet = H.quiet; H.quiet = false; const t = main.querySelector('#hmText'); const q = main.querySelector('#hmQ');
    if (t) {
      sync();
      const list = main.querySelector('.hm-modes');
      list.addEventListener('keydown', e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const target = e.key === 'Home' ? '#mode-generate' : e.key === 'End' ? '#mode-canvas' : '[aria-selected=false]';
        list.querySelector(target).click();
      });
      const picker = main.querySelector('#hmPicker');
      picker.onchange = () => { addFiles(picker.files); picker.value = ''; };
      const fit = () => { t.style.flexGrow = '0'; t.style.height = 'auto'; t.style.height = `${Math.min(280, t.scrollHeight)}px`; t.style.flexGrow = ''; };
      const on = (e) => { H.text = t.value; H.need = false; fit(); if (!e || !e.isComposing) sync(); };
      t.addEventListener('input', on); t.addEventListener('compositionend', () => on());
      t.addEventListener('keydown', (e) => {
        if (scriptMode() && !e.metaKey && !e.ctrlKey) return;
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); send(e.metaKey || e.ctrlKey); }
      });
      main.querySelector('#hmBox').addEventListener('mousedown', (e) => { if (!e.target.closest('button, textarea, .pin')) { e.preventDefault(); t.focus(); } });
      t.addEventListener('blur', () => { H.caret = [t.selectionStart, t.selectionEnd]; });
      fit();
      if (focusMode) {
        focusKey(focusMode);
        focusMode = '';
      } else if (!quiet && !rvOpen && innerWidth > 1023 && document.activeElement === document.body && !S.notes) { t.focus({ preventScroll: true }); t.setSelectionRange(...(H.caret && H.caret[1] <= t.value.length ? H.caret : [t.value.length, t.value.length])); }
    }
    {
      const grid = main.querySelector('.hm-grid');
      grid.addEventListener('pointermove', (e) => {
        const cover = e.target.closest('.cover');
        if (!cover || e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const r = cover.getBoundingClientRect();
        preview(cover, (e.clientX - r.left) / r.width);
      });
      grid.addEventListener('pointerout', (e) => {
        const cover = e.target.closest('.cover.preview');
        if (cover && !cover.contains(e.relatedTarget)) preview(cover, null);
      });
    }
    const sort = main.querySelector('#pjSort');
    if (sort) sort.addEventListener('change', () => { H.sort = sort.value; paint(); });
    if (q) {
      q.addEventListener('input', () => {
        if (t) { H.homeQuery = q.value; main.querySelector('#hmFilms').innerHTML = homeFilms(); }
        else { H.q = q.value; main.querySelector('#hmList').innerHTML = listHtml(); }
      });
      q.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.isComposing && e.keyCode !== 229) { q.value = ''; q.dispatchEvent(new Event('input')); } });
      if (H.find) { H.find = false; q.focus(); }
    }
    mute();
    setTimeout(tickStart, 0);
  }
  window.addEventListener('hashchange', () => { document.body.classList.remove('side-open'); }, true);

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
          if (!change) document.querySelectorAll(`[data-film="${f.id}"] .working`).forEach((n) => { n.textContent = status(f).text; });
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
  const ocp = OD.closePop; OD.closePop = (silent) => { const had = OD.popOpen(); if (had) H.shut = Date.now(); ocp(silent); if (had && !silent) { H.pan = null; if (H.need) { H.need = false; sync(); } focusKey(from, from2); } };
  const done = () => { OD.closePop(true); H.pan = null; paint(); back(); };
  const pop = (el, html, w, o) => {
    from = keyOf(el); from2 = near(el); H.pan = null;
    cur = OD.pop(el, html, { cls: 'hp', w, below: true, ...o });
    if (cur) {
      const title = el.closest('.say') && el.closest('.project')?.querySelector('.byline');
      if (title && cur.getBoundingClientRect().top < el.getBoundingClientRect().bottom) {
        const top = title.getBoundingClientRect().top - cur.offsetHeight - 8;
        if (top >= 8) cur.style.top = `${top}px`;
      }
      cur.querySelector('button')?.focus({ preventScroll: true });
    }
    return cur;
  };
  window.addEventListener('keydown', (e) => {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape' && rvOpen && document.activeElement.closest('#rv')) { A.rv(); return; }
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
  const val = (k) => { if (k === 'director') { const d = director(); return d ? tx(d.name) : L('演示助手', 'Demo assistant'); } const id = H.crew[k]; if (H.dl[k] !== undefined) return local(M().deploy[k][0]).name; return !id ? L('以后再设置', 'Set up later') : local(id) ? local(id).name : tx(API[id].name); };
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

  A['hm-skill'] = (el) => pop(el, `<h4>${L('技能', 'Skills')}</h4>${SKILLS.map(([id, n, d]) => oi('', tx(n), tx(d), 'hm-skillset', { d: `data-id="${id}"`, cur: H.skill === id, r: H.skill === id ? tick : '' })).join('')}`, 288);
  const backToText = () => { OD.closePop(true); sync(); focusKey('#hmText'); };
  A['hm-skillset'] = (el) => { H.skill = H.skill === el.dataset.id ? null : el.dataset.id; backToText(); };
  A['hm-file'] = () => document.getElementById('hmPicker').click();
  function addFiles(files) {
    if (H.sending) return;
    let unsupported = false;
    let duplicate = false;
    for (const file of files) {
      if (!/^(image|video|audio)\//.test(file.type) && !/\.(docx?|pdf|txt|md|csv|xlsx?|srt|vtt|pptx?|mp4|mov|webm|m4a|heic)$/i.test(file.name)) { unsupported = true; continue; }
      if (H.files.includes(file.name)) { duplicate = true; continue; }
      H.files.push(file.name);
      attachments.set(file.name, file);
      if (/^image\/(png|jpeg|webp|gif|avif)$/.test(file.type)) previews.set(file.name, URL.createObjectURL(file));
    }
    if (unsupported) OD.toast(L('部分格式无法添加，请选择图片、音视频或文档。', 'Unsupported files skipped. Choose images, audio, video or documents.'));
    else if (duplicate) OD.toast(L('已跳过同名文件。', 'Files with duplicate names were skipped.'));
    if (OD.route() !== 'home') location.hash = OD.route() === 'canvases' ? '#/home/canvas' : '#/home';
    else { sync(); focusKey('#hmText'); }
  }
  A['hm-unchip'] = (el) => {
    if (H.sending) return;
    if (el.dataset.k === 'script') H.splitScript = false;
    else if (el.dataset.k === 'skill') H.skill = null;
    else {
      const [name] = H.files.splice(+el.dataset.k, 1);
      attachments.delete(name);
      if (previews.has(name)) { URL.revokeObjectURL(previews.get(name)); previews.delete(name); }
    }
    sync(); focusKey('#hmText');
  };
  A['hm-gear'] = (el) => pop(el, `<div class="rw"><span>${L('语言', 'Language')}</span><span class="sg"><button data-act="hm-lang" data-k="zh" aria-pressed="${S.lang === 'zh'}">中文</button><button data-act="hm-lang" data-k="en" aria-pressed="${S.lang === 'en'}">English</button></span></div>
    <div class="rw"><span>${L('启动时', 'Open to')}</span><span class="sg">
      <button data-act="hm-start" data-k="home" aria-pressed="${keep.start === 'home'}">${L('首页', 'Home')}</button>
      <button data-act="hm-start" data-k="last" aria-pressed="${keep.start === 'last'}">${L('上次的项目', 'Last project')}</button>
    </span></div>
    <div class="rw"><span>${L('首页主题', 'Home theme')}</span><span class="sg">
      <button data-act="hm-theme" data-k="dark" aria-pressed="${keep.theme === 'dark'}">${L('深色', 'Dark')}</button>
      <button data-act="hm-theme" data-k="light" aria-pressed="${keep.theme === 'light'}">${L('浅色', 'Light')}</button>
    </span></div>`, 280, { below: false });
  A['hm-start'] = (el) => {
    keep.start = el.dataset.k; store.setItem('odp.start', keep.start);
    el.parentNode.querySelectorAll('button').forEach(n => n.setAttribute('aria-pressed', n === el));
  };
  A['hm-theme'] = (el) => { keep.theme = el.dataset.k; store.setItem('odp.theme', keep.theme); H.quiet = true; OD.render(true); back(); };
  A['hm-lang'] = (el) => { S.lang = el.dataset.k; store.setItem('odp.lang', S.lang); H.quiet = true; OD.render(true); from = '[data-act="hm-gear"]'; back(); };
  A['hm-machine'] = (el) => {
    const m = M();
    pop(el, `<div class="rw"><b>${L('模拟', 'Demo')} · ${m.name}</b><span class="s">${m.sub}</span></div><div class="mtr"><span>${tx(m.memLabel)} ${m.mem[0]} / ${m.mem[1]} GB</span><span>${L(`磁盘剩 ${m.disk} GB`, `${m.disk} GB free`)}</span><i><i style="width:${(m.mem[0] / m.mem[1]) * 100}%"></i></i></div>
      ${mods().length ? `<hr>${mods().map((x) => `<div class="rw"><span>${x.name}</span><button class="sw" role="switch" aria-checked="${x.on !== !!H.off[x.id]}" aria-label="${x.name}" data-act="hm-sw" data-id="${x.id}"></button></div>`).join('')}` : `<p class="no">${m.models.length ? L('还没有下载本地模型。', 'No local models downloaded yet.') : L('这台电脑没有可用的本地模型，可以用云端接口。', 'No local models are available for this computer. Online services still work.')}</p>`}<hr>${oi(I.gear, L('管理模型', 'Manage models'), '', 'go', { d: 'data-href="#/models"' })}`, 290, { below: false });
  };
  A['hm-sw'] = (el) => { const id = el.dataset.id; H.off[id] = !H.off[id]; el.setAttribute('aria-checked', String(local(id).on !== !!H.off[id])); };
  /* ---------- 动作 ---------- */
  document.addEventListener('click', (e) => { if (innerWidth <= 1023 && document.body.classList.contains('side-open') && !e.target.closest('.side, .pop, #layer, #rv')) { e.preventDefault(); e.stopPropagation(); A['hm-side'](); } }, true);
  window.addEventListener('resize', () => { if (innerWidth > 1023) document.body.classList.remove('side-open'); });
  document.addEventListener('click', (e) => { if (e.target.closest('.side a')) document.body.classList.remove('side-open'); });
  A['hm-side'] = () => {
    const open = document.body.classList.toggle(innerWidth <= 1023 ? 'side-open' : 'side-off');
    focusKey(open ? '.hs-t' : '#tabbar [data-act="hm-side"]');
  };
  A['hm-all'] = () => { H.filter = 'all'; H.q = OD.route() === 'home' ? H.homeQuery : ''; location.hash = '#/projects'; };
  A['hm-filter'] = (el) => { H.filter = el.dataset.k; paint(); };
  const seen = (f) => { if (f.say && f.say.act === 'hm-open') delete f.say; };
  const go = () => { if (location.hash === '#/canvas/blank') OD.render(); else location.hash = '#/canvas/blank'; };
  OD.newFilm = () => {
    const f = blankFilm();
    OD.openFilm(f.name, [], f);
    go();
    return f;
  };
  function adopt() { const f = blankFilm(); f.board = S.ui.boards.blank; f.board.name = f.name; }
  function startPersonalLibrary() {
    if (H.scene !== 'first') return;
    H.scene = 'back'; H.films = []; H.folders = []; H.trash = []; H.filter = 'all';
    OD.tabs.length = 0;
  }
  function blankFilm() {
    startPersonalLibrary();
    const names = new Set(H.films.flatMap((f) => [f.name.zh, f.name.en]));
    let name = T('未命名项目', 'Untitled project');
    for (let i = 2; names.has(name.zh) || names.has(name.en); i++) name = T(`未命名项目（${i}）`, `Untitled project (${i})`);
    const f = { id: OD.draftId(), blank: true, name, at: T('刚刚', 'just now'), shots: [] };
    H.films.unshift(f); H.last = f.id; H.homeQuery = '';
    return f;
  }
  A['hm-blank'] = () => { OD.closePop(true); OD.newFilm(); };
  A['hm-open'] = (el, ev) => {
    const hit = ev && ev.target && ev.target.closest && ev.target.closest('.fr.ko');
    if (hit) { A['hm-fix'](hit); return; }
    const isExample = el.dataset.id.startsWith('eg-');
    const sample = isExample && examples().find((x) => x.id === el.dataset.id);
    const f = sample ? Object.assign(blankFilm(), {
      name: sample.name, stills: sample.stills, shots: sample.shots, blank: false,
    }) : film1(el.dataset.id);
    if (!f) return;
    f.why = vram() ? T('显卡内存不够。', 'Not enough graphics memory.') : T('视频服务没有按时返回。', 'The video service didn’t respond in time.');
    if (!isExample) {
      H.films.splice(H.films.indexOf(f), 1);
      f.at = T('刚刚', 'just now');
      H.films.unshift(f); H.last = f.id;
    }
    OD.closePop(true); OD.openFilm(f.name, f.stills ? f.stills.map((n) => ({ img: n, st: 'done', kind: 'image', t: T('', '') })) : f.shots, f); seen(f); go();
  };
  A['hm-dots'] = (el) => {
    const f = film1(el.dataset.id);
    if (!f) return;
    const option = (icon, title, act, cls) => oi(icon, title, '', act, { d: `data-id="${f.id}"`, cls });
    pop(el, [
      option(I.canvas, L('打开', 'Open'), 'hm-open'),
      option(I.star, f.favorite ? L('取消收藏', 'Remove from favorites') : L('收藏', 'Add to favorites'), 'hm-fav'),
      option(I.folder, L('移动到…', 'Move to…'), 'hm-move'),
      option(I.text, L('重命名', 'Rename'), 'hm-rename'),
      '<hr>', option('', L('移到回收站', 'Move to trash'), 'hm-del', 'danger'),
    ].join(''), 224, { right: true });
  };
  A['hm-fav'] = (el) => {
    const f = film1(el.dataset.id);
    f.favorite = !f.favorite; OD.updateDraft(f);
    done();
    OD.toast(f.favorite ? L('已收藏', 'Added to favorites') : L('已取消收藏', 'Removed from favorites'));
  };
  function nameDialog(title, label, value, submit) {
    OD.closePop(true);
    const m = OD.modal(title, `<input id="hmName" type="text" maxlength="120" value="${esc(value)}" aria-label="${label}" placeholder="${label}">
      <div id="hmError" role="alert"></div><div class="mbtn"><button class="btn" data-act="close">${L('取消', 'Cancel')}</button>
      <button class="btn primary" id="hmNameOk">${L('确定', 'Save')}</button></div>`);
    const i = m.querySelector('#hmName'); i.focus(); i.select();
    const ok = () => {
      const v = i.value.trim();
      const error = v ? submit(v) : L('请输入名称。', 'Enter a name.');
      if (error) { m.querySelector('#hmError').textContent = error; i.focus(); return; }
      OD.closeModal(); H.quiet = true; OD.render(true); back();
    };
    m.querySelector('#hmNameOk').onclick = ok;
    i.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) ok(); };
  }
  A['hm-rename'] = (el) => {
    const f = film1(el.dataset.id);
    nameDialog(L('重命名项目', 'Rename project'), L('项目名称', 'Project name'), tx(f.name), (v) => {
      if (H.films.some(x => x !== f && tx(x.name) === v)) return L('这个项目名已存在。', 'This project name is in use.');
      f.name.zh = v; f.name.en = v; f.renamed = true;
      if (f.board) f.board.name = f.name;
      OD.updateDraft(f);
    });
  };
  A['hm-folder'] = (el) => {
    const f = film1(el.dataset.id);
    if (!f) { from = keyOf(el); from2 = null; }
    nameDialog(L('新建文件夹', 'New folder'), L('文件夹名称', 'Folder name'), '', (v) => {
      startPersonalLibrary();
      if (H.folders.some(g => tx(g.name) === v)) return L('这个文件夹已存在。', 'This folder already exists.');
      const id = 'group-' + OD.draftId();
      H.folders.push({ id, name: T(v, v) });
      if (f) { f.folder = id; OD.updateDraft(f); OD.toast(L(`已移到「${v}」`, `Moved to “${v}”`)); }
      else { H.filter = id; H.q = ''; }
    });
  };
  A['hm-move'] = (el) => {
    const f = film1(el.dataset.id);
    const folders = [{ id: '', name: T('未分组', 'No folder') }, ...H.folders];
    cur.innerHTML = `<h4>${L('移动到', 'Move to')}</h4>` +
      folders.map(g => oi(I.folder, esc(tx(g.name)), '', 'hm-move-to', {
        d: `data-id="${f.id}" data-k="${g.id}"`, r: g.id === (f.folder || '') ? tick : '',
      })).join('') + '<hr>' + oi(I.plus, L('新建文件夹', 'New folder'), '', 'hm-folder', { d: `data-id="${f.id}"` });
    cur.style.maxHeight = `${innerHeight - cur.getBoundingClientRect().top - 8}px`;
    cur.querySelector('button').focus();
  };
  A['hm-move-to'] = (el) => {
    const f = film1(el.dataset.id);
    f.folder = el.dataset.k; OD.updateDraft(f);
    done(); OD.toast(L('已移动项目', 'Project moved'));
  };
  A['hm-del'] = (el) => {
    const f = film1(el.dataset.id); OD.closePop(true);
    const bd = f.board;
    const busy = count(f, 'gen', 'wait') || bd?.building || bd?.mrun?.st === 'run' ||
      bd?.nodes.some((x) => x.st === 'gen' || x.st === 'queue') || (f.say?.who && f.say.kind !== 'ask');
    const n = esc(tx(f.name));
    const m = OD.modal(busy ? L('现在不能删除', 'Can’t delete right now') : L(`将《${n}》移到回收站？`, `Move “${n}” to trash?`),
      `<div>${busy ? L('还有任务在进行。等它完成，或先打开项目停止任务。', 'Wait for active tasks to finish or stop them in the project.') : L('稍后可以从项目页的回收站恢复。', 'You can restore it from Trash in Projects.')}</div>
      <div class="mbtn"><button class="btn" data-act="close">${busy ? L('知道了', 'OK') : L('取消', 'Cancel')}</button>${busy ? '' : `<button class="btn danger" id="hmDel">${L('移到回收站', 'Move to trash')}</button>`}</div>`);
    m.querySelector('.btn[data-act=close]').focus();
    const b = m.querySelector('#hmDel');
    if (b) b.onclick = () => {
      H.films = H.films.filter(x => x !== f); H.trash.unshift(f); OD.updateDraft(f);
      if (H.last === f.id) H.last = films()[0]?.id;
      OD.forgetTab(f.id);
      OD.closeModal(); H.quiet = true; OD.render(true); back();
      OD.toast(L('已移到回收站', 'Moved to trash'));
    };
  };
  A['hm-restore'] = (el) => {
    const f = H.trash.find(x => x.id === el.dataset.id);
    if (!f) return;
    H.trash = H.trash.filter(x => x !== f);
    const name = uniqueName(tx(f.name));
    if (name !== tx(f.name)) f.name = T(name, name);
    H.films.unshift(f); OD.updateDraft(f);
    paint(); focusKey('#hmList [data-act="hm-restore"]', '#hmQ');
    OD.toast(L(`已恢复「${name}」`, `Restored “${name}”`));
  };
  A['hm-ask'] = (el) => pop(el, `<h4>${L('他拉紧雨衣，用哪一张？', 'He pulls his raincoat tight. Which one?')}</h4><div class="pick">${[['lh-man-coat', L('黄色雨衣', 'Yellow coat')], ['lh-red-coat', L('红色雨衣', 'Red coat')]].map(([i, t]) => `<button data-act="hm-answer" data-v="${i}"><img src="${IMG}${i}.webp" alt=""><span>${t}</span></button>`).join('')}</div>`, 372);
  A['hm-answer'] = (el) => { const f = film1('keeper'); const s = f.shots[4]; s.to = el.dataset.v; s.st = 'wait'; f.say = { who: 'claudecode', until: 4, text: T('第 5 镜选好了，正在排队', 'Shot 5 is chosen and queued') }; done(); };
  A['hm-pick5'] = (el) => { const f = film1('keeper'); const s = f.shots[4]; s.to = el.dataset.v; s.st = 'wait'; delete f.say; OD.redoShot(4, el.dataset.v); };
  A['hm-fix'] = (el) => pop(el, `<p class="no">${vram() ? L('显卡内存不够。提示词和参考图都还在。', 'Not enough graphics memory. The prompt and references are still there.') : L('视频服务没有按时返回。提示词和参考图都还在。', 'The video service didn’t respond in time. The prompt and references are still there.')}</p>${(vram() ? [[L('降低清晰度再试', 'Try again at a lower resolution'), L('本机生成，480p', 'On this computer, 480p')], [L('先停掉图片模型再试', 'Stop the image model, then retry'), L('本机生成，画质不变', 'On this computer, same quality')], [L('这一镜改用云端', 'Use the online service for this shot'), L('发给 MiniMax，可能计费', 'Goes to MiniMax; may cost money')]] : [[L('再试一次', 'Try again'), L('仍发给 MiniMax，可能再次计费', 'Goes to MiniMax again; may cost money again')]]).map(([b, s]) => oi('', b, s, 'hm-retry')).join('')}`, 290);
  A['hm-retry'] = () => { const s = film1('cat').shots[3]; if (s.st === 'ko') { s.to = s.img; s.img = null; s.st = 'wait'; } done(); };

  /* 发送：首次使用可以先在本页起草，再按需配置模型 */
  A['hm-send'] = () => send(false);
  function bringToCanvas() {
    if (scriptMode() && !H.text.trim()) {
      focusKey('#hmText');
      OD.toast(L('请先粘贴或写下剧本。', 'Paste or write a script first.'));
      return;
    }
    if (!hasBrief()) return A['hm-blank']();
    const splitting = scriptMode();
    const text = splitting ? H.text : H.text.trim();
    const files = H.files.map(name => attachments.get(name));
    const skill = SKILLS.find(x => x[0] === H.skill)?.[1];
    const title = uniqueName(nameOf(text || H.files[0]?.replace(/\.[^.]+$/, '') || tx(skill)));
    const f = OD.newFilm();
    f.blank = false;
    f.name = T(title, title);
    f.files = H.files.slice();
    f.stage = T('画布草稿', 'Canvas draft');
    if (splitting) OD.initScriptBoard(f, { text, files, skill });
    else OD.initCanvasBrief(f, { text, files, skill });
    H.text = ''; H.caret = null; H.files = []; H.skill = null; H.splitScript = false;
    clearPreviews();
  }
  function send(stay) {
    if (H.sending) return;
    if (canvasMode() || scriptMode()) return bringToCanvas();
    if (!ready()) { focusKey('#hmText'); OD.toast(L('先写一句话，或添加素材。', 'Write an idea or add a file first.')); return; }
    const d = director() || { id: 'builtin' };
    H.stay = !!stay;
    const t = H.text.trim() || H.files[0].replace(/\.\w+$/, '');
    const nm = uniqueName(nameOf(t));
    H.sending = { nm, t, d }; sync();
    H.go = setTimeout(() => finish(stay || OD.route() !== 'home'), stay ? 350 : 950);
  }
  /* 起名：取第一句，去掉引号和开头的符号。真实产品由助手起名 */
  function uniqueName(base) {
    if (H.scene === 'first') return base;
    const names = new Set(H.films.map((f) => tx(f.name)));
    let name = base;
    for (let i = 2; names.has(name); i += 1) name = L(`${base}（${i}）`, `${base} (${i})`);
    return name;
  }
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
    const f = { id: OD.draftId(), idea: t, files: H.files.slice(), name: T(nm, nm), at: T('刚刚', 'just now'), shots: [], enter: true, stage: T('剧本写好后，镜头会出现在这里', 'Shots appear here once the script is ready'), say: say('正在写剧本', 'Writing the script'),
      extra: add.length ? T(`\n${add.map((x) => x[0]).join('\n')}`, `\n${add.map((x) => x[1]).join('\n')}`) : null,
      steps: [(x) => { if (x.board && x.board.drafted) return; x.script = true; x.stage = T('剧本写好了，看过后再拆成镜头', 'The script is ready. Shots come after you read it'); x.say = say('剧本写好了，等你看', 'The script is ready to read', { kind: 'ask', act: 'hm-open' }); }] };
    f.onDraft = (shown) => { f.script = true; f.stage = T('剧本在画布上，看过后再拆成镜头', 'The script is on the canvas. Shots come after you read it'); f.say = say('剧本写好了，等你看', 'The script is ready to read', { kind: 'ask', act: 'hm-open' }); if (shown && OD.route() === 'canvas') seen(f); else paint(); };
    startPersonalLibrary();
    H.films.unshift(f); H.last = f.id; H.homeQuery = ''; H.text = ''; clearPreviews(); H.files = []; H.skill = null;
    if (stay) { if (OD.route() === 'home') { OD.render(true); focusKey('#hmText'); } else paint(); return; }
    OD.openFilm(f.name, [], f); go();
  }

  OD.homeCards = { templateCard, card, films, after };

  /* 拖文件进来 */
  let dragT = null;
  const hasFile = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files') && isHome();
  const dragEnd = () => { clearTimeout(dragT); document.body.classList.remove('dropping'); };
  document.addEventListener('dragover', (e) => { if (!hasFile(e)) return; e.preventDefault(); document.body.classList.add('dropping'); clearTimeout(dragT); dragT = setTimeout(dragEnd, 600); });
  document.addEventListener('drop', (e) => {
    if (!hasFile(e)) return;
    e.preventDefault(); dragEnd(); addFiles(e.dataTransfer.files);
  });
})();
