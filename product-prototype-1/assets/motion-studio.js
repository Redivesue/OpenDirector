/* 画布里的「动效动画」节点 + 动效编辑器。纯前端模拟。
   对齐仓库 src/canvas/motion/*：节点 kind 为 motion，节点上显示预览，双击或「编辑动效」进入编辑器；
   编辑器 = AI 导演对话 + 舞台预览 + 图层检查器 + 多轨时间线，「输出视频到画布」把成片作为视频节点放回画布。
   预设取自 motionPresets.ts（年度发布 3 幕 / 亮色数据结论大字卡 / 参考融合），风格条取自 motion.ai.chip.*；
   对话栏顶部的阶段条复用首页配方 motion-director 的五个阶段。 */
(function () {
  const S = ODState;
  const G = OD.G;
  const pin = OD.pin;
  const T = (zh, en) => ({ zh, en });
  const tx = (v) => (v && typeof v === 'object' && 'zh' in v ? L(v.zh, v.en) : (v || ''));
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* ---------- 预设（motionPresets.ts） ---------- */
  const PRESETS = () => ({
    showcase: { name: L('年度发布 · 多段落动效展示（3 幕时间线）', 'Annual launch · 3-act motion showcase'), short: L('年度发布 · 3 幕', 'Annual launch · 3 acts'), desc: L('12 秒 3 幕：遮罩上推巨幅年份主视觉 → 指标洞察段落 → 品牌收束落版。', '12 s, 3 acts: hero year wipe-up → metrics → brand sign-off.'), dur: 12 },
    card: { name: L('亮色数据结论大字卡', 'Bright data headline card'), short: L('数据结论大字卡', 'Data headline card'), desc: L('左大字结论 + 右动态指标读数与粒子光晕，适合科普开场钩子或收束页。', 'Big statement left, live metric right; good for an explainer hook or close.'), dur: 6 },
    ref: { name: L('参考融合 · 图文音视联动', 'Reference fusion · text, image, audio, video'), short: L('参考融合', 'Reference fusion'), desc: L('自动读取连入的视频、图片、文本与音频；未连线时显示占位引导。', 'Reads connected video, images, text and audio; shows placeholders when nothing is connected.'), dur: 10 },
    ai: { name: L('AI 编排', 'AI-directed'), short: L('AI 编排', 'AI-directed'), dur: 12 },
    explainer: { name: L('产品讲解 · 主讲人 + 动效 + 配音', 'Product explainer · presenter, motion, voice'), short: L('产品讲解', 'Product explainer'), desc: L('连入的角色卡当主讲人，口型跟着配音动；产品介绍拆成卖点卡随节拍弹出，logo 全程露出，转场带音效。', 'The connected character presents with lip movement on the voice-over; product points pop on the beat, the logo stays on screen, transitions carry sound effects.'), dur: 20 },
  });
  const TPLS = ['showcase', 'card', 'ref', 'explainer'];
  const STYLES = () => [
    ['editorial', L('极简编辑美学', 'Minimal editorial'), '#D97757'], ['explainer', L('精准数据科普', 'Precise data explainer'), '#4f9dff'],
    ['commercial', L('商业发布质感', 'Commercial launch'), '#E0B354'], ['pixel', L('像素科普游戏', 'Pixel explainer game'), '#7bd88f'],
    ['storybook', L('3D 立体纸书', '3D paper storybook'), '#f2a65a'], ['particles', L('形态粒子汇聚', 'Particle convergence'), '#a78bd4'], ['glitch', L('锐利故障切镜', 'Sharp glitch cuts'), '#ff5d73'],
  ];
  const style = (id) => STYLES().find((x) => x[0] === id);
  /* 首页配方 motion-director 的五个阶段 */
  const STAGES = () => [L('Brief', 'Brief'), L('视觉前提', 'Premise'), L('节拍', 'Beats'), L('动效与包装', 'Animate'), L('导出', 'Export')];

  const M = (n) => (n.motion = n.motion || { preset: null, chat: [] });
  const D = (n) => M(n).dur || PRESETS()[M(n).preset].dur;
  const refs = (p, n) => {
    const b = G.B(p);
    const items = G.ups(b, n.id).map((id) => G.byId(b, id)).filter(Boolean);
    const c = { text: [], image: [], video: [], audio: [] };
    items.forEach((x) => { const k = x.type === 'char' ? 'image' : x.type === 'music' ? 'audio' : x.type; if (c[k]) c[k].push(x); });
    return c;
  };
  const refStats = (c) => L(`${c.text.length} 文本 · ${c.image.length} 图片 · ${c.video.length} 视频 · ${c.audio.length} 音频`, `${c.text.length} text · ${c.image.length} image · ${c.video.length} video · ${c.audio.length} audio`);
  const refCount = (c) => c.text.length + c.image.length + c.video.length + c.audio.length;

  /* ---------- 素材画面：角色卡主讲人 / 品牌标识，在节点和动效舞台里用同一份 ---------- */
  const SND = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>';
  const ART = {
    presenter(k = 0) {
      if (k === 2) return `<svg viewBox="0 0 120 150" class="art-host"><path d="M14 150C16 112 36 100 60 100s44 12 46 50Z" fill="#2c2a4a"/><rect x="52" y="84" width="16" height="20" rx="6" fill="#d9a888"/><ellipse cx="60" cy="60" rx="24" ry="28" fill="#2b2540"/><path d="M38 70c4 14 40 14 44 0" fill="#2b2540"/></svg>`;
      const side = k === 1 ? ' transform="translate(6 0) skewX(-4)"' : '';
      return `<svg viewBox="0 0 120 150" class="art-host"><g${side}>
        <path d="M14 150C16 112 36 100 60 100s44 12 46 50Z" fill="#2c2a4a"/><path d="M50 101l10 21 10-21Z" fill="#f4f1ea"/><path d="M57 106l3 18 3-18Z" style="fill:var(--acc,#a78bd4)"/>
        <rect x="76" y="118" width="16" height="6" rx="2" style="fill:var(--acc,#a78bd4)" opacity=".9"/>
        <rect x="52" y="84" width="16" height="20" rx="6" fill="#e9b996"/>
        <ellipse cx="60" cy="62" rx="22" ry="26" fill="#f1c7a8"/>
        <path d="M36 64C33 36 49 27 62 28c17 1 27 13 22 36-3-12-11-19-24-18-11 1-19 7-24 18Z" fill="#2b2540"/><path d="M36 62c-2 10 0 18 4 22l2-20Z" fill="#2b2540"/><path d="M84 62c2 10 0 18-4 22l-2-20Z" fill="#2b2540"/>
        <path d="M46 56q5-3 10 0M64 56q5-3 10 0" stroke="#2b2540" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <g class="mx-blink"><circle cx="51" cy="63" r="2.4" fill="#2a2230"/><circle cx="69" cy="63" r="2.4" fill="#2a2230"/></g>
        <circle cx="46" cy="71" r="3.2" fill="#f29c9c" opacity=".45"/><circle cx="74" cy="71" r="3.2" fill="#f29c9c" opacity=".45"/>
        <ellipse class="mx-mouth" cx="60" cy="77" rx="5" ry="2.6" fill="#a4475a"/>
        <path d="M38 66c0 12 7 16 15 14" stroke="#77738a" stroke-width="1.6" fill="none"/><circle cx="54" cy="80" r="1.9" fill="#55516a"/></g></svg>`;
    },
    logo() {
      return `<svg viewBox="0 0 120 120" class="art-logo"><defs><linearGradient id="odlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7c5cff"/><stop offset="1" stop-color="#E0B354"/></linearGradient></defs><rect x="6" y="6" width="108" height="108" rx="28" fill="url(#odlg)"/><path d="M26 40l12-14h12L38 40Zm24 0 12-14h12L62 40Zm24 0 12-14h8v14Z" fill="#ffffff55"/><rect x="22" y="40" width="76" height="56" rx="10" fill="#ffffff22"/><path d="M52 54v28l24-14Z" fill="#fff"/></svg>`;
    },
    /* 16:9 节点卡片里的画面 */
    card(kind, k = 0) {
      if (kind === 'logo') return `<div class="art-card" style="filter:hue-rotate(${k * 38}deg)"><div class="art-lm">${ART.logo()}</div><b>OpenDirector</b></div>`;
      if (kind === 'presenter') return `<div class="art-card host">${ART.presenter(0)}</div>`;
      return '';
    },
  };
  OD.art = ART;
  const visual = (x) => (x.art ? ART.card(x.art, x.pick || 0) : x.type === 'char' ? scene(5, { caption: false }) : scene(x.pick != null ? (x.sc + x.pick) % 6 : x.sc, { caption: false }));
  const logoN = (c) => c.image.find((x) => x.art === 'logo') || c.image.find((x) => x.type === 'image' && /logo|标识|品牌|brand/i.test(`${G.titleT(x).zh} ${G.titleT(x).en}`));
  const logoOf = (c) => { const x = logoN(c); return x ? (x.art === 'logo' ? ART.logo() : `<span class="ms-imgmark">${scene(x.sc, { caption: false })}</span>`) : ''; };
  const hostN = (c) => c.image.find((x) => x.type === 'char');
  const prodN = (c) => c.text.find((x) => x.role === 'product') || c.text.find((x) => /产品|product/i.test(`${G.titleT(x).zh} ${G.titleT(x).en}`));
  const nameOf = (x, fb) => { if (!x) return fb; const t = G.titleT(x); const f = (s) => String(s).split('·').pop().trim(); return T(f(t.zh), f(t.en)); };
  OD.PRODUCT_TEXT = () => T('OpenDirector 本地版：在你自己的电脑上，用本地模型做视频\n卖点 1：素材和项目都留在本机\n卖点 2：画布、时间线和 AI 助手一起做\n卖点 3：动效不占显存，笔记本也能出片', 'OpenDirector Local: make videos with local models on your own computer\nPoint 1: assets and projects stay on your machine\nPoint 2: canvas, timeline and AI assistant work together\nPoint 3: motion needs no GPU, a laptop can render it');
  function product(c) {
    const x = prodN(c);
    const parse = (raw) => {
      const ls = String(raw || '').split('\n').map((l) => l.trim()).filter(Boolean);
      const sp = (l) => { const i = l.search(/[：:]/); return i < 0 ? [l, ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; };
      const [name, tag] = sp(ls[0] || '');
      const pts = ls.slice(1).map((l) => sp(l)[1] || l).slice(0, 3);
      return { name, tag, pts };
    };
    const raw = (lang) => (x ? (x.text && typeof x.text === 'object' ? x.text[lang] : x.text) : OD.PRODUCT_TEXT()[lang]);
    const z = parse(raw('zh')); const e = parse(raw('en'));
    const d = parse(OD.PRODUCT_TEXT().zh); const de = parse(OD.PRODUCT_TEXT().en);
    return { name: T(z.name || d.name, e.name || de.name), tag: T(z.tag || d.tag, e.tag || de.tag), pts: [0, 1, 2].map((i) => T(z.pts[i] || d.pts[i], e.pts[i] || de.pts[i])), from: x };
  }
  const scriptOf = (p, n) => scriptFrom(refs(p, n));
  function scriptFrom(c) {
    const pr = product(c); const nm = nameOf(hostN(c), T('小导', 'Dao'));
    return [
      T(`大家好，我是${nm.zh}。今天带你看看 ${pr.name.zh}。`, `Hi, I'm ${nm.en}. Let me show you ${pr.name.en}.`),
      T(`第一，${pr.pts[0].zh}。`, `First: ${pr.pts[0].en}.`),
      T(`第二，${pr.pts[1].zh}；第三，${pr.pts[2].zh}。`, `Second: ${pr.pts[1].en}. Third: ${pr.pts[2].en}.`),
      T('现在就打开它，用一句话做出你的第一支片子。', 'Open it now and make your first film from one sentence.'),
    ];
  }
  function explainerStage(p, n, cls, vars, c) {
    const m = M(n); const pr = product(c); const host = hostN(c); const lg = logoOf(c);
    const lines = scriptOf(p, n);
    const hostHtml = host ? (host.art === 'presenter' ? ART.presenter(0) : `<div class="mx-hostimg">${visual(host)}</div>`) : `<div class="mx-ph">${L('连一个角色卡作为主讲人', 'Connect a character as the presenter')}</div>`;
    const mark = lg || `<div class="mx-ph sm">${L('连一张 logo', 'Connect a logo')}</div>`;
    return `<div class="${cls} ms-explainer" style="${vars}"><div class="mx-bg"></div><div class="ms-orb"></div>
      <div class="mx-corner">${lg}<span>${esc(tx(pr.name))}</span></div>
      <div class="mx-host ${m.clash ? 'clash' : ''}">${hostHtml}${host ? `<div class="mx-wave">${'<i></i>'.repeat(5)}</div>` : ''}</div>
      <div class="mx-panel">
        <div class="mx-b q1"><div class="mx-big">${mark}</div><div class="mx-name">${esc(tx(pr.name))}</div><div class="mx-tag">${esc(tx(pr.tag))}</div></div>
        <div class="mx-b q2"><div class="mx-card"><span class="mx-n">01</span><b>${esc(tx(pr.pts[0]))}</b></div></div>
        <div class="mx-b q3"><div class="mx-card"><span class="mx-n">02</span><b>${esc(tx(pr.pts[1]))}</b></div><div class="mx-card d"><span class="mx-n">03</span><b>${esc(tx(pr.pts[2]))}</b></div></div>
        <div class="mx-b q4"><div class="mx-big sm">${mark}</div><div class="mx-cta">${L('现在就打开，用一句话做出第一支片', 'Open it and make your first film in one line')}</div><div class="mx-pill">${L('本地运行 · 动效不占显存', 'Runs locally · motion needs no GPU')}</div></div>
      </div>
      <div class="mx-subs">${lines.map((l, i) => `<div class="mx-sub q${i + 1}">${esc(tx(l))}</div>`).join('')}</div></div>`;
  }

  /* ---------- 舞台：CSS 动画还原三个预设 ---------- */
  function stage(p, n, opts = {}) {
    const m = M(n);
    const id = m.preset;
    const dur = D(n);
    const st = style(m.style);
    const accent = st ? st[2] : '#E0B354';
    const c = refs(p, n);
    const cls = `ms-stage ms-${id === 'ai' ? 'showcase' : id} ${opts.paused ? 'paused' : ''} ${opts.mini ? 'mini' : ''} ${opts.thumb ? 'thumb' : ''}`;
    const vars = `--T:${dur}s;--acc:${accent}`;
    if (id === 'card') {
      return `<div class="${cls}" style="${vars}"><div class="ms-paper"></div><div class="ms-halo"></div>
        <div class="ms-c-left ms-in1"><div class="ms-c-kick">${L('为什么天空是蓝的', 'WHY THE SKY IS BLUE')}</div><div class="ms-c-big">${L('蓝光被散射得最多', 'Blue light scatters the most')}</div></div>
        <div class="ms-c-right ms-in1b"><div class="ms-c-num">5.5×</div><div class="ms-c-lab">${L('蓝光散射强度 vs 红光', 'blue vs red scattering')}</div><div class="ms-c-bars"><i style="--h:100%"></i><i style="--h:42%"></i><i style="--h:18%"></i></div></div></div>`;
    }
    if (id === 'explainer') return explainerStage(p, n, cls, vars, c);
    if (id === 'ref') {
      const img = c.image[0] || c.video[0];
      const ttl = c.text[0] ? tx(c.text[0].text).split('\n')[0] : '';
      return `<div class="${cls}" style="${vars}"><div class="ms-dark"></div>
        <div class="ms-r-frame ${img ? '' : 'empty'}">${img ? `<div class="ms-kb">${visual(img)}</div>` : `<span>${L('连一张图片或视频到这个节点', 'Connect an image or video')}</span>`}</div>
        <div class="ms-r-title ms-in1 ${ttl ? '' : 'empty'}">${ttl ? esc(ttl) : L('连一个文本节点作为标题', 'Connect a text node for the title')}</div>
        <div class="ms-r-sub ms-in2">${c.audio.length ? L('♪ 导出 MP4 时自动混入音轨', '♪ Audio is mixed in on export') : L('没有音频输入', 'No audio input')}</div></div>`;
    }
    const ai = id === 'ai';
    const head = ai ? esc((m.prompt || '').split(/[：:，,。.;；]/)[0].trim().slice(0, 22) || L('你的主题', 'Your topic')) : '2026';
    return `<div class="${cls}" style="${vars}"><div class="ms-bg"></div><div class="ms-orb"></div><div class="ms-grid"></div>
      <div class="ms-act a1"><div class="ms-eyebrow ms-in1">${ai ? esc(st ? st[1] : L('AI 编排', 'AI-DIRECTED')) : 'ANNUAL REPORT · SHOWCASE'}</div><div class="ms-year ms-wipe ${ai ? 'ai' : ''}">${head}</div><div class="ms-rule ms-wipeL"></div>
        <div class="ms-sub ms-blur">${ai ? L('由助手按你的描述编排三个节拍', 'Three beats directed from your brief') : 'Design, code-grade motion, and timeline direction in one unified studio'}</div></div>
      <div class="ms-act a2"><div class="ms-head ms-in2">${ai ? L('关键数据随节拍出现', 'Key numbers land on the beat') : 'Q4 Creative Velocity Reached 8.5×'}</div>
        <div class="ms-chart ms-in2"><svg viewBox="0 0 820 340" fill="none"><line x1="20" y1="280" x2="800" y2="280" stroke="rgba(255,255,255,.14)"/><path class="ms-line" d="M 40 260 C 170 250, 220 218, 300 198 C 410 170, 480 128, 560 96 C 650 60, 720 42, 780 32" stroke="var(--acc)" stroke-width="7" stroke-linecap="round"/></svg></div>
        <div class="ms-kpi ms-in2b"><span>TOTAL DELIVERED</span><b>114.2K</b></div></div>
      <div class="ms-act a3"><div class="ms-close ms-pop">${ai ? L('一处大胆，其余克制。', 'One bold move. Restraint elsewhere.') : 'Craft Motion at Web Scale.'}</div><div class="ms-pill ms-in3">${logoOf(c) ? `<span class="ms-pmark">${logoOf(c)}</span>` : ''}OPENDIRECTOR STUDIO · 2026</div>${ai && logoOf(c) ? `<div class="ms-cmark">${logoOf(c)}</div>` : ''}</div></div>`;
  }
  OD.motionThumb = (p, srcId) => { const b = G.B(p); const n = G.byId(b, srcId); return n && M(n).preset ? stage(p, n, { mini: true, paused: true, thumb: true }) : ''; };

  /* ---------- 画布上的节点卡片 ---------- */
  OD.motionCard = (p, n) => {
    const m = M(n);
    const c = refs(p, n);
    const gen = m.gen != null ? `<div class="gen-ov"><span class="row" style="gap:6px"><span class="dot run"></span>${L('AI 正在编排并编写动效代码…', 'AI is directing and writing the motion code…')}</span><div class="progress" style="width:70%"><i style="width:${m.gen}%;transition:width .3s"></i></div><span class="dim">${esc(S.ui.harness || 'Claude Code')} · ${L('不占显存', 'no GPU')}</span></div>` : '';
    const run = G.B(p).mrun; const autoBadge = m.auto && run && run.st === 'run' ? `<div class="ms-auto">${I.spark}${L(`Agent 编排中 · 第 ${run.i + 1}/${OD.motionSteps(run)} 步`, `Agent at work · step ${run.i + 1}/${OD.motionSteps(run)}`)}</div>` : n.byAgent ? `<div class="ms-auto done">${I.spark}${L('由助手编排', 'Directed by the assistant')}</div>` : '';
    if (!m.preset) {
      return `<div class="nbody" style="position:relative;aspect-ratio:16/9"><div class="gph ms-empty">${I.motion}<span>${L('双击进入动效编辑器，用 AI 生成或选择模板', 'Double-click to open the motion editor; generate with AI or pick a template')}</span>
        <div class="row" style="gap:6px;justify-content:center;flex-wrap:wrap">${TPLS.map((k) => `<button class="btn sm" data-act="gmotion-tpl" data-id="${n.id}" data-v="${k}">${PRESETS()[k].short}</button>`).join('')}</div></div>${gen}${autoBadge}</div>`;
    }
    return `<div class="nbody" style="position:relative;aspect-ratio:16/9;overflow:hidden">${stage(p, n, { mini: true })}
      <div class="ncap"><span class="lock" style="background:#2a2a2f;color:var(--text-2)">${D(n)}s · 1920×1080</span>${m.preset === 'explainer' ? `<button class="lock mx-snd" data-act="mx-listen" data-id="${n.id}" title="${L('带声音预览', 'Preview with sound')}">${SND}${L('听', 'Play')}</button>` : ''}${refCount(c) ? `<span class="lock" style="background:#2a2a2f;color:var(--text-2)">${L(`${refCount(c)} 个参考`, `${refCount(c)} refs`)}</span>` : ''}${m.out ? `<span class="lock">${L('已输出视频', 'Video exported')}</span>` : ''}</div>${gen}${autoBadge}</div>`;
  };

  /* ---------- 选中后的底部面板 ---------- */
  OD.motionComposer = (p, n, upIds) => {
    const m = M(n);
    const c = refs(p, n);
    const st = style(m.style);
    const chips = `<button class="chip-sel" data-act="gmotion-tplmenu" data-id="${n.id}">${I.layers}${m.preset ? PRESETS()[m.preset].short : L('模板', 'Templates')}${I.down}</button>`
      + `<button class="chip-sel" data-act="gmotion-style" data-id="${n.id}">${I.palette}${st ? st[1] : L('风格', 'Style')}${I.down}</button>`
      + `<button class="chip-sel" data-act="gmotion" data-id="${n.id}">${I.motion}${L('编辑动效', 'Edit motion')}</button>`;
    return {
      chips,
      hint: upIds.length ? refStats(c) : L('连入文本、图片、视频、音频会作为动效素材', 'Connected text, images, video and audio become motion inputs'),
      ph: L('描述想要的动效：主题、节奏、风格…', 'Describe the motion: topic, pacing, style…'),
      cost: L('助手编写 HTML 动效 · 不占显存', 'Assistant writes HTML motion · no GPU'),
    };
  };

  /* ---------- 生成（画布底部发送 / 编辑器对话） ---------- */
  const TOOLS = () => [L('读取上游素材', 'Read connected inputs'), L('写 Brief', 'Write the brief'), L('锁定视觉前提', 'Lock the visual premise'), L('编排 3 个节拍', 'Lay out 3 beats'), L('编写 HTML / CSS 动效', 'Write HTML / CSS motion')];
  function generate(p, n, text, fromEditor) {
    const m = M(n);
    if (m.gen != null) return;
    const prompt = text || m.prompt || '';
    m.prompt = prompt; m.gen = 0; m.tool = 0;
    if (prompt) m.chat.push({ r: 'user', text: prompt, style: m.style });
    G.say(p, 'user', T(prompt || '用这个节点生成动效', prompt || 'Generate motion for this node'));
    const msg = { r: 'ai', tools: [], text: '' }; m.chat.push(msg);
    OD.loop(`mgen-${n.id}`, 420, () => {
      m.gen = Math.min(100, m.gen + 20);
      if (msg.tools.length < TOOLS().length) msg.tools.push(msg.tools.length);
      if (m.gen >= 100) {
        m.gen = null; m.preset = prompt ? 'ai' : refCount(refs(p, n)) ? 'ref' : (m.preset || 'ai'); m.stage = 3; m.ver = (m.ver || 0) + 1;
        msg.done = true;
        G.say(p, 'tool', T(`${G.titleT(n).zh} 已生成动效（${PRESETS().ai.dur} 秒 · 3 个节拍），双击可以继续编辑`, `${G.titleT(n).en}: motion ready (12 s · 3 beats); double-click to keep editing`));
      }
      OD.refresh(true); if (studioOpen()) paintStudio();
      return m.gen != null;
    });
    OD.refresh(true); if (fromEditor) paintStudio();
  }

  const nodeOf = (el) => { const p = G.proj(); return [p, G.byId(G.B(p), el.dataset.id || studio.id)]; };
  OD.acts['gmotion-gen'] = (el) => { const [p, n] = nodeOf(el); const ta = document.getElementById('gPrompt'); const v = ta ? ta.value.trim() : ''; if (ta) ta.value = ''; n.prompt = ''; generate(p, n, v); };
  OD.acts['gmotion-tpl'] = (el) => { const [p, n] = nodeOf(el); M(n).preset = el.dataset.v; M(n).stage = Math.max(M(n).stage || 0, 3); OD.closePop(true); OD.toast(L('已切换模板预设', 'Template applied')); OD.refresh(true); if (studioOpen()) paintStudio(); };
  OD.acts['gmotion-tplmenu'] = (el) => {
    const [, n] = nodeOf(el); const m = M(n);
    OD.pop(el, `<div class="pop-sec">${L('模板', 'Templates')}</div>${TPLS.map((k) => { const P = PRESETS()[k]; return `<div class="pop-item ${m.preset === k ? 'cur' : ''}" data-act="gmotion-tpl" data-id="${n.id}" data-v="${k}"><span class="pi-ico">${I.motion}</span><div style="flex:1"><b>${P.name}</b><div class="dim">${P.desc}</div></div></div>`; }).join('')}`, { w: 340 });
  };
  OD.acts['gmotion-style'] = (el) => {
    const [, n] = nodeOf(el); const m = M(n);
    OD.pop(el, `<div class="pop-sec">${L('风格', 'Style')}</div>${STYLES().map(([k, nm, col]) => `<div class="pop-item ${m.style === k ? 'cur' : ''}" data-act="gmotion-style-set" data-id="${n.id}" data-v="${k}"><span class="pi-ico"><span style="width:12px;height:12px;border-radius:3px;background:${col};display:inline-block"></span></span><div style="flex:1"><b>${nm}</b></div></div>`).join('')}${m.style ? `<div class="pop-item" data-act="gmotion-style-set" data-id="${n.id}" data-v=""><span class="pi-ico">${I.x}</span><div style="flex:1"><b>${L('清除风格', 'Clear style')}</b></div></div>` : ''}`, { w: 240 });
  };
  OD.acts['gmotion-style-set'] = (el) => { const [, n] = nodeOf(el); M(n).style = el.dataset.v || null; OD.closePop(true); OD.refresh(true); if (studioOpen()) paintStudio(); };

  /* ---------- 动效编辑器 ---------- */
  const studio = { id: null, p: null, layer: 0, playing: true, t0: 0, exp: null };
  const studioOpen = () => !!document.getElementById('mstudio');
  const LAYERS = (id, d = 12) => ({
    explainer: [['Brand Backdrop', 'motion', 0, d, 1], ['Presenter · character card', 'video', 0, d], ['Lip-sync · from voice-over', 'motion', 0.3, d], ['Logo Corner', 'video', 0, d], ['Beat 1 · Product intro', 'text', 0.3, d / 4], ['Beat 2 · Point 01', 'text', d / 4, d / 2], ['Beat 3 · Points 02–03', 'text', d / 2, d * 3 / 4], ['Beat 4 · Call to action', 'text', d * 3 / 4, d], ['Subtitles · 4 lines', 'text', 0.3, d], ['Voice-over · MOSS-TTS-Nano', 'audio', 0.3, d - 0.4], ['SFX · whoosh ×3', 'audio', d / 4 - 0.2, d * 3 / 4 + 0.4], ['SFX · ding ×4', 'audio', d / 4 + 0.2, d * 3 / 4 + 0.6]].map((x) => [x[0], x[1], +x[2].toFixed(1), +x[3].toFixed(1), x[4]]),
    showcase: [['Ambient Glow A', 'motion', 0, 12, 1], ['Editorial Hairline Grid', 'motion', 0, 12, 1], ['Opening Eyebrow', 'text', 0.15, 3.85], ['Hero Year Display', 'text', 0.2, 3.85], ['Gold Accent Rule', 'motion', 0.45, 3.85], ['Opening Subtitle', 'text', 0.55, 3.85], ['Metrics Headline', 'text', 4.1, 7.85], ['Glass Growth Chart', 'motion', 4.25, 7.85], ['Hero KPI Glass Card', 'motion', 4.4, 7.85], ['Closing Statement', 'text', 8.15, 12], ['Brand Sign-off', 'text', 8.65, 12]],
    ai: [['Ambient Glow', 'motion', 0, 12, 1], ['Beat 1 · Title', 'text', 0.2, 3.85], ['Beat 1 · Accent Rule', 'motion', 0.45, 3.85], ['Beat 2 · Headline', 'text', 4.1, 7.85], ['Beat 2 · Data Line', 'motion', 4.25, 7.85], ['Beat 2 · KPI', 'motion', 4.4, 7.85], ['Beat 3 · Closing', 'text', 8.15, 12]],
    card: [['Paper Background', 'motion', 0, 6, 1], ['Particle Halo', 'motion', 0, 6], ['Headline Statement', 'text', 0.2, 6], ['Metric Readout', 'motion', 0.8, 6]],
    ref: [['Media Frame', 'video', 0, 10], ['Title', 'text', 0.3, 10], ['Captions', 'text', 1, 10], ['Audio Mix', 'audio', 0, 10]],
  }[id] || []);
  const TRACKS = () => [['text', L('文本', 'Text')], ['motion', L('动效', 'Motion')], ['video', L('画面', 'Media')], ['audio', L('音频', 'Audio')]];
  const ENTER = () => [L('遮罩上推', 'Wipe up'), L('轻柔淡入', 'Soft fade'), L('优雅上浮', 'Slide up'), L('柔焦显现', 'Blur in'), L('逐词弹入', 'Word pop'), L('3D 翻转入场', '3D flip'), L('无动效', 'None')];

  function chatHtml(p, n) {
    const m = M(n);
    const k = m.out ? 5 : m.preset ? (m.stage || 3) : 0;
    const strip = `<div class="ms-stages">${STAGES().map((t, i) => `<span class="${i < k ? 'done' : i === k ? 'on' : ''}">${i < k ? I.check : i + 1} ${t}</span>`).join('')}</div>`;
    const intro = `<div class="ms-msg ai">${L('告诉我要做什么动效：主题、受众、时长。我按 motion-director 的流程走：先写 Brief，锁定一个视觉前提，再编排节拍和动效，最后导出。也可以先在上面选一个模板。', 'Tell me what to make: topic, audience, length. I follow the motion-director flow: brief, one visual premise, beats and motion, then export. Or start from a template above.')}</div>`;
    const msgs = m.chat.map((x) => (x.r === 'user'
      ? `<div class="ms-msg user">${x.style && style(x.style) ? `<span class="ms-chip">${style(x.style)[1]}</span>` : ''}${esc(x.text)}</div>`
      : `<div class="ms-msg ai">${x.tools.map((i) => `<div class="ms-tool">${i < x.tools.length - 1 || x.done ? `<span class="dot ok"></span>` : '<span class="dot run"></span>'}${TOOLS()[i]}</div>`).join('')}${x.done ? `<div class="ms-upd">${I.check}${L('场景已更新 · 可以在右侧和时间线里逐段微调', 'Scene updated · fine-tune on the right and in the timeline')}</div>` : ''}</div>`)).join('');
    const c = refs(p, n);
    return `<div class="ms-chat">${strip}<div class="ms-msgs" id="msMsgs">${intro}${msgs}</div>
      <div class="ms-in"><div class="dim" style="font-size:11px;margin-bottom:6px">${refStats(c)}</div>
        <div class="ms-chips">${STYLES().slice(0, 4).map(([k, nm]) => `<button class="${m.style === k ? 'on' : ''}" data-act="gmotion-style-set" data-id="${n.id}" data-v="${m.style === k ? '' : k}">${nm}</button>`).join('')}</div>
        <textarea id="msPrompt" placeholder="${L('描述要改的地方，比如「第二幕换成柱状图」', 'Describe a change, e.g. “use a bar chart in act 2”')}"></textarea>
        <div class="row" style="gap:6px"><span class="dim" style="font-size:11px;flex:1">${L('生成模型（Agent）', 'Model (Agent)')}：${esc(S.ui.harness === 'Built-in' ? L('内置', 'Built-in') : (S.ui.harness || 'Claude Code'))} · ${L('思考：自动', 'Thinking: auto')}</span><button class="btn sm primary" data-act="ms-send" ${m.gen != null ? 'disabled' : ''}>${m.gen != null ? L('生成中…', 'Working…') : L('发送', 'Send')}</button></div></div></div>`;
  }
  function inspectorHtml(p, n) {
    const m = M(n);
    const ls = LAYERS(m.preset, D(n));
    const L0 = ls[studio.layer] || ls[0];
    const c = refs(p, n);
    const st = style(m.style);
    const sw = m.preset === 'card' ? ['#FAF9F5', '#EDE8DD', st ? st[2] : '#D97757', '#1F1E1C'] : ['#090E1A', '#131D35', st ? st[2] : '#E0B354', '#F4F7FC'];
    return `<div class="ms-insp">
      <div class="ms-sec"><b>${L(`参考输入 (${refCount(c)})`, `Inputs (${refCount(c)})`)}</b><div class="dim" style="font-size:11px">${refCount(c) ? refStats(c) : L('从画布连线到这个节点即可加入', 'Wire nodes into this one on the canvas')}${c.audio.length ? ` · ${L('导出 MP4 时自动混入音轨', 'audio mixed in on export')}` : ''}</div></div>
      <div class="ms-sec"><b>${L('页面底色与品牌主题', 'Background & brand theme')}</b><div class="row" style="gap:8px;margin-top:6px">${[L('主背景色', 'Background'), L('渐变辅色', 'Gradient'), L('品牌强调色', 'Accent'), L('默认文字色', 'Text')].map((t, i) => `<span class="ms-sw" title="${t}"><i style="background:${sw[i]}"></i>${t}</span>`).join('')}</div></div>
      <div class="ms-sec" style="flex:1;min-height:0;display:flex;flex-direction:column"><b>${L('图层列表', 'Layers')}</b>
        <div class="ms-layers">${ls.map(([nm, tr, , , lock], i) => `<div class="ms-layer ${i === studio.layer ? 'on' : ''}" data-act="ms-layer" data-v="${i}"><span class="ms-tt ${tr}">${{ text: L('文本', 'Text'), motion: L('动效', 'Motion'), video: L('画面', 'Media'), audio: L('音频', 'Audio') }[tr]}</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${nm}</span>${lock ? I.lock : ''}</div>`).join('')}</div></div>
      ${L0 ? `<div class="ms-sec"><b>${L0[0]}</b><div class="grid g2" style="gap:6px;margin-top:6px"><label class="ms-f">${L('入场动效', 'Enter effect')}<select class="input">${ENTER().map((e, i) => `<option ${i === (studio.layer % 5) ? 'selected' : ''}>${e}</option>`).join('')}</select></label><label class="ms-f">${L('入场时机 (s)', 'Enter at (s)')}<input class="input" value="${L0[2]}"></label><label class="ms-f">${L('退场时机 (s)', 'Exit at (s)')}<input class="input" value="${L0[3]}"></label><label class="ms-f">${L('不透明度', 'Opacity')}<input class="input" value="100%"></label></div></div>` : ''}
    </div>`;
  }
  function timelineHtml(n) {
    const m = M(n);
    const dur = D(n);
    const ls = LAYERS(m.preset, dur);
    const ticks = Array.from({ length: dur + 1 }, (_, i) => `<span style="left:${(i / dur) * 100}%">${i}s</span>`).join('');
    return `<div class="ms-tl"><div class="ms-tl-head"><button class="icon-btn" data-act="ms-play">${studio.playing ? I.pause : I.play}</button><span class="dim" id="msTime">00:00 / 00:${String(dur).padStart(2, '0')}</span><span class="spacer"></span><span class="dim" style="font-size:11px">${L('拖动片段改入场 / 退场时机；可拆分、重绘单段', 'Drag clips to retime; split or redraw a segment')}</span></div>
      <div class="ms-tl-body"><div class="ms-ruler">${ticks}</div>
        ${TRACKS().map(([k, nm]) => {
          /* 同一轨道里重叠的片段分到多条子轨，避免叠在一起 */
          const lanes = [];
          ls.forEach((x, i) => { if (x[1] !== k) return; let j = lanes.findIndex((ln) => ln.end <= x[2] + 0.01); if (j < 0) { lanes.push({ end: 0, items: [] }); j = lanes.length - 1; } lanes[j].end = x[3]; lanes[j].items.push([x, i]); });
          if (!lanes.length) lanes.push({ items: [] });
          return lanes.map((ln, li) => `<div class="ms-track">${li === 0 ? `<span class="ms-tn">${nm}</span>` : ''}<div class="ms-lane">${ln.items.map(([x, i]) => `<div class="ms-clip ${k} ${i === studio.layer ? 'on' : ''}" data-act="ms-layer" data-v="${i}" style="left:${(x[2] / dur) * 100}%;width:${((x[3] - x[2]) / dur) * 100}%">${x[0]}</div>`).join('')}</div></div>`).join('');
        }).join('')}
        <div class="ms-head-line ${studio.playing ? '' : 'paused'}" style="--T:${dur}s"></div></div></div>`;
  }
  function studioHtml() {
    const p = studio.p; const n = G.byId(G.B(p), studio.id); if (!n) return '';
    const m = M(n);
    const busy = studio.exp != null;
    return `<div class="ms-top"><button class="btn sm ghost" data-act="ms-close">← ${L('返回画布', 'Back to canvas')}</button><b>${L('动效动画编辑器', 'Motion editor')}</b><span class="dim">· ${esc(G.title(n))}</span>
        <button class="chip-sel" data-act="gmotion-tplmenu" data-id="${n.id}">${I.layers}${m.preset ? PRESETS()[m.preset].short : L('模板', 'Templates')}${I.down}</button><span class="spacer"></span>
        <button class="icon-btn" title="${L('撤销 (⌘Z)', 'Undo (⌘Z)')}" data-act="toast" data-msg="${L('已撤销上一步', 'Undone')}">↶</button><button class="icon-btn" title="${L('重做 (⇧⌘Z)', 'Redo (⇧⌘Z)')}" data-act="toast" data-msg="${L('已重做', 'Redone')}">↷</button>
        <button class="btn sm" data-act="toast" data-msg="${L('已保存', 'Saved')}" ${m.preset ? '' : 'disabled'}>${L('保存修改', 'Save')}</button>
        ${m.preset === 'explainer' ? `<button class="btn sm" data-act="mx-listen" data-id="${n.id}">${SND}${L('带声音预览', 'Preview with sound')}</button>` : ''}
        <button class="btn sm" data-act="ms-dl" ${m.preset && !busy ? '' : 'disabled'}>${I.export}${L('下载 MP4', 'Download MP4')}</button>
        <button class="btn sm primary" data-act="ms-export" ${m.preset && !busy ? '' : 'disabled'}>${busy ? L(`渲染中 ${studio.exp}%`, `Rendering ${studio.exp}%`) : `${I.video}${L('输出视频到画布', 'Export video to canvas')}`}</button></div>
      <div class="ms-body">${chatHtml(p, n)}
        <div class="ms-center"><div class="ms-stagewrap" style="position:relative">${m.preset ? stage(p, n, { paused: !studio.playing }) : `<div class="ms-blank">${I.motion}<b>${L('空白动效画布', 'Empty motion stage')}</b><span class="dim">${L('在左侧描述想要的动效，或从模板开始', 'Describe the motion on the left, or start from a template')}</span><div class="row" style="gap:6px">${TPLS.map((k) => `<button class="btn sm" data-act="gmotion-tpl" data-id="${n.id}" data-v="${k}">${PRESETS()[k].short}</button>`).join('')}</div></div>`}
          ${m.gen != null ? `<div class="gen-ov"><span class="row" style="gap:6px"><span class="dot run"></span>${L('AI 正在编排并编写动效代码…', 'AI is directing and writing the motion code…')}</span><div class="progress" style="width:50%"><i style="width:${m.gen}%"></i></div></div>` : ''}</div>
          ${m.preset ? timelineHtml(n) : ''}</div>
        ${m.preset ? inspectorHtml(p, n) : `<div class="ms-insp"><div class="ms-sec"><b>${L(`参考输入 (${refCount(refs(p, n))})`, `Inputs (${refCount(refs(p, n))})`)}</b><div class="dim" style="font-size:11px">${refStats(refs(p, n))}</div></div></div>`}</div>`;
  }
  function paintStudio() {
    const el = document.getElementById('mstudio'); if (!el) return;
    const ta = document.getElementById('msPrompt'); const keep = ta ? ta.value : '';
    el.innerHTML = studioHtml();
    const t2 = document.getElementById('msPrompt'); if (t2) t2.value = keep;
    const mm = document.getElementById('msMsgs'); if (mm) mm.scrollTop = mm.scrollHeight;
  }
  function openStudio(p, id) {
    studio.p = p; studio.id = id; studio.layer = 0; studio.playing = true; studio.exp = null; studio.t0 = performance.now();
    OD.closePop(true);
    let el = document.getElementById('mstudio');
    if (!el) { el = document.createElement('div'); el.id = 'mstudio'; el.className = 'mstudio'; document.body.appendChild(el); }
    paintStudio();
    clearInterval(studio.tick);
    studio.tick = setInterval(() => {
      const n = G.byId(G.B(studio.p), studio.id); const t = document.getElementById('msTime');
      if (!n || !t || !M(n).preset || !studio.playing) return;
      const dur = D(n); const s = ((performance.now() - studio.t0) / 1000) % dur;
      t.textContent = `00:${String(Math.floor(s)).padStart(2, '0')} / 00:${String(dur).padStart(2, '0')}`;
    }, 250);
  }
  function closeStudio() { clearInterval(studio.tick); const el = document.getElementById('mstudio'); if (el) el.remove(); OD.refresh(); }
  OD.acts.gmotion = (el) => { const p = G.proj(); openStudio(p, el.dataset.id); };
  OD.acts['ms-close'] = closeStudio;
  OD.acts['ms-layer'] = (el) => { studio.layer = Number(el.dataset.v); paintStudio(); };
  OD.acts['ms-play'] = () => { studio.playing = !studio.playing; studio.t0 = performance.now(); paintStudio(); };
  OD.acts['ms-send'] = () => { const ta = document.getElementById('msPrompt'); const v = ta ? ta.value.trim() : ''; if (!v) { OD.toast(L('先写一句想要的效果', 'Describe what you want first')); return; } ta.value = ''; const n = G.byId(G.B(studio.p), studio.id); generate(studio.p, n, v, true); };
  OD.acts['ms-dl'] = () => OD.toast(L('MP4 已导出下载', 'MP4 downloaded'));
  OD.acts['ms-export'] = () => {
    const p = studio.p; const b = G.B(p); const n = G.byId(b, studio.id); const m = M(n);
    studio.exp = 0; paintStudio();
    OD.loop(`mexp-${n.id}`, 260, () => {
      studio.exp = Math.min(100, studio.exp + 10);
      if (studio.exp >= 100) {
        studio.exp = null; m.out = true;
        const name = G.titleT(n);
        const existing = b.nodes.find((x) => x.motionSrc === n.id);
        if (existing) { existing.vers += 1; existing.st = 'cand'; }
        else G.add(p, 'video', { from: n.id, motionSrc: n.id, st: 'done', vers: 1, adopted: 1, dur: D(n), sc: 0, noSel: true, title: T(`${name.zh} · 动效成片`, `${name.en} · motion cut`) });
        G.say(p, 'tool', T(`已渲染并发布到画布：${name.zh} · 动效成片（${D(n)} 秒），可以接到时间线`, `Rendered to the canvas: ${name.en} · motion cut (${D(n)} s); add it to the timeline`));
        OD.toast(L('已渲染并发布到画布', 'Rendered and placed on the canvas'));
      }
      if (studioOpen()) paintStudio();
      return studio.exp != null;
    });
  };
  document.addEventListener('dblclick', (e) => {
    const el = e.target.closest && e.target.closest('.gnode'); if (!el || studioOpen()) return;
    const p = G.proj(); const n = G.byId(G.B(p), el.id);
    if (n && n.type === 'motion') openStudio(p, n.id);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && studioOpen() && !document.querySelector('#layer .modal') && !document.querySelector('.pop')) closeStudio(); });
  window.addEventListener('hashchange', () => { if (studioOpen()) { clearInterval(studio.tick); document.getElementById('mstudio').remove(); } });

  /* ---------- 自主编排：一句话 → 动效成片 ----------
     对齐主 agent 已有工具：motion_skills（读 motion-director）、画布节点操作、motion_inspect（检查渲染帧）、
     motion_render --publish（渲染并作为关联视频发布到画布）。每一步都是一次真实的项目操作，画布上看得到。
     两种编排：launch（发布动效）和 explainer（角色卡当主讲人 + 产品介绍 + 配音音效的讲解动画）。
     素材都作为上游节点连进动效节点，舞台直接用它们的画面。 */
  const DEF_Q = () => L('一句话出动效成片：OpenDirector 本地版发布，12 秒，突出不需要显存也能出片', 'One line to a motion cut: OpenDirector local launch, 12 s, show that it needs no GPU');
  const EXP_Q = () => L('产品讲解动画：生成一个主讲人，结合产品介绍，动效 + 配音和音效，20 秒', 'Product explainer: make a presenter, use the product notes, motion with voice-over and SFX, 20 s');
  OD.EXP_Q = EXP_Q;
  const isExplainer = (q) => /讲解|主讲|人物|presenter|explain|spokes|host/i.test(q);
  const kindOf = (q) => (/大字卡|数据卡|data card|headline card/i.test(q) ? 'card' : isExplainer(q) ? 'explainer' : 'launch');
  const topicOf = (q) => (q.replace(/^.*?[：:]/, '').split(/[，,。.;；]/)[0].trim() || q).slice(0, 22);
  const STEPS = (r) => (r && r.kind === 'explainer' ? [
    { k: 'brief', t: L('读画布，写 Brief 和讲解稿', 'Read the canvas, write the brief and script'), tool: 'motion_skills · motion-director', n: 3 },
    { k: 'assets', t: L('备齐主讲人、产品介绍和 logo', 'Gather presenter, product notes and logo'), tool: L('复用画布素材 · 缺的本地生成', 'reuse canvas assets · make what is missing'), n: 3 },
    { k: 'voice', t: L('本地配音，配上音效', 'Local voice-over plus sound effects'), tool: 'voice create · MOSS-TTS-Nano', n: 3 },
    { k: 'node', t: L('新建动效节点，连上全部素材', 'Create the motion node, wire every input'), tool: L('画布节点操作', 'canvas node ops'), n: 2 },
    { k: 'compose', t: L('按配音时长编排 4 个节拍', 'Lay out 4 beats on the voice-over timing'), tool: 'replace_composition', n: 4 },
    { k: 'inspect', t: L('逐帧自检：遮挡与字幕对齐', 'Inspect frames: overlap and subtitle sync'), tool: 'motion_inspect · patch_clips', n: 6 },
    { k: 'render', t: L('渲染成片（混入配音和音效）放回画布', 'Render with voice and SFX, publish to canvas'), tool: 'motion_render --publish', n: 5 },
  ] : [
    { k: 'brief', t: L('理解需求，写 Brief', 'Read the request, write the brief'), tool: 'motion_skills · motion-director', n: 3 },
    { k: 'assets', t: L('准备素材', 'Prepare inputs'), tool: L('本地图片模型 · MOSS-Image-SFT', 'local image model · MOSS-Image-SFT'), n: 4 },
    { k: 'node', t: L('新建动效节点并连上 Brief 与素材', 'Create the motion node and wire inputs'), tool: L('画布节点操作', 'canvas node ops'), n: 2 },
    { k: 'compose', t: L('锁定视觉前提，编排 3 个节拍', 'Lock the premise, lay out 3 beats'), tool: 'replace_composition', n: 4 },
    { k: 'inspect', t: L('逐帧自检并修正', 'Inspect frames and fix'), tool: 'motion_inspect · patch_clips', n: 6 },
    { k: 'render', t: L('渲染成片并放回画布', 'Render and publish to the canvas'), tool: 'motion_render --publish', n: 5 },
  ]);
  OD.motionSteps = (r) => STEPS(r).length;
  /* 画布上已有、可以直接用的素材（不是这次编排新建的） */
  const findAssets = (b, r) => {
    const free = (n) => !r.made.includes(n.id);
    const both = (n) => `${G.titleT(n).zh} ${G.titleT(n).en}`;
    return {
      host: b.nodes.find((n) => free(n) && n.type === 'char' && n.vers),
      prod: b.nodes.find((n) => free(n) && n.type === 'text' && (n.role === 'product' || /产品|product/i.test(both(n)))),
      logo: b.nodes.find((n) => free(n) && n.type === 'image' && n.vers && (n.art === 'logo' || /logo|标识|品牌|brand/i.test(both(n)))),
    };
  };
  const cOf = (b, r) => ({ text: [r.ids.prod].map((id) => id && G.byId(b, id)).filter(Boolean), image: [r.ids.host, r.ids.logo].map((id) => id && G.byId(b, id)).filter(Boolean), video: [], audio: [] });
  const queue = (p, type, o) => { const b = G.B(p); b.qc += 1; const n = G.add(p, type, { noSel: true, st: 'queue', qt: b.qc, pct: 0, ...o }); return n; };

  function explainerStart(p, r, s) {
    const b = G.B(p);
    if (s.k === 'brief') {
      const f = findAssets(b, r); r.ids.host = f.host && f.host.id; r.ids.prod = f.prod && f.prod.id; r.ids.logo = f.logo && f.logo.id;
      r.found = { host: !!f.host, prod: !!f.prod, logo: !!f.logo };
      const c = cOf(b, r); const pr = product(c); const nm = nameOf(f.host, T('小导', 'Dao'));
      const lines = scriptFrom(c);
      r.tz = pr.name;
      const has = (x, zh, en) => (x ? T(`「${G.titleT(x).zh}」（画布上已有）`, `“${G.titleT(x).en}” (already on the canvas)`) : T(zh, en));
      const hs = has(f.host, '画布上没有角色卡，本地生成一个', 'no character on the canvas; make one locally');
      const ps = has(f.prod, '画布上没有产品介绍，先按这句话起草，待你确认', 'no product notes; draft from your request for you to confirm');
      const t = G.add(p, 'text', { noSel: true, st: 'done', vers: 1, adopted: 1, title: T(`Brief · ${pr.name.zh} 讲解`, `Brief · ${pr.name.en} explainer`),
        text: T(`目标：${r.q}\n形式：${r.dur} 秒 · 16:9 · 主讲人 + 卖点卡片 + 配音 + 音效\n主讲人：${hs.zh}\n产品：${ps.zh}\n讲解稿（4 句，一句一个节拍，口型和字幕跟着配音）：\n${lines.map((l, i) => `${i + 1}. ${l.zh}`).join('\n')}`,
          `Goal: ${r.q}\nForm: ${r.dur} s · 16:9 · presenter + point cards + voice-over + SFX\nPresenter: ${hs.en}\nProduct: ${ps.en}\nScript (4 lines, one per beat; lips and subtitles follow the voice):\n${lines.map((l, i) => `${i + 1}. ${l.en}`).join('\n')}`) });
      r.ids.brief = t.id; r.nm = nm;
    }
    if (s.k === 'assets') {
      r.wait = [];
      if (!r.ids.host) { const h = queue(p, 'char', { art: 'presenter', title: T('主讲人 · 小导', 'Presenter · Dao') }); r.ids.host = h.id; r.made.push(h.id); r.wait.push(h.id); }
      if (!r.ids.prod) { const t = G.add(p, 'text', { noSel: true, st: 'done', vers: 1, adopted: 1, role: 'product', text: OD.PRODUCT_TEXT(), title: T('产品介绍 · 待确认', 'Product notes · to confirm') }); r.ids.prod = t.id; r.made.push(t.id); }
      if (!r.ids.logo) { const lg = queue(p, 'image', { art: 'logo', sc: 1, title: T('品牌标识 · AI 生成', 'Brand mark · AI generated') }); r.ids.logo = lg.id; r.made.push(lg.id); r.wait.push(lg.id); }
      const reuse = ['host', 'prod', 'logo'].filter((k) => r.found[k]).map((k) => G.titleT(G.byId(b, r.ids[k])));
      const made = ['host', 'prod', 'logo'].filter((k) => !r.found[k]);
      const nmz = { host: T('主讲人（本地生成 3 视图）', 'presenter (3 views, local)'), prod: T('产品介绍（起草，待确认）', 'product notes (draft to confirm)'), logo: T('logo（4 选 1 作占位）', 'logo (1 of 4 as placeholder)') };
      r.note.assets = L(`${reuse.length ? `复用：${reuse.map((x) => `「${x.zh}」`).join('')}` : ''}${reuse.length && made.length ? '；' : ''}${made.length ? `新建：${made.map((k) => nmz[k].zh).join('、')}` : ''}`,
        `${reuse.length ? `Reused ${reuse.map((x) => `“${x.en}”`).join(', ')}` : ''}${reuse.length && made.length ? '; ' : ''}${made.length ? `made ${made.map((k) => nmz[k].en).join(', ')}` : ''}`);
    }
    if (s.k === 'voice') {
      const vo = queue(p, 'audio', { from: r.ids.brief, title: T('配音 · 讲解稿 4 句', 'Voice-over · 4-line script') });
      const fx = queue(p, 'music', { len: r.dur, title: T('音效 · 转场与提示音', 'SFX · transitions and cues') });
      r.ids.vo = vo.id; r.ids.fx = fx.id; r.made.push(vo.id, fx.id); r.wait = [vo.id, fx.id];
    }
    if (s.k === 'node') {
      const m = G.add(p, 'motion', { from: r.ids.brief, noSel: true, title: T(`讲解动画 · ${r.tz.zh}`, `Explainer · ${r.tz.en}`), byAgent: true });
      ['prod', 'host', 'logo', 'vo', 'fx'].forEach((k) => { if (r.ids[k]) b.wires.push([r.ids[k], m.id]); });
      r.ids.m = m.id; M(m).auto = true;
    }
    if (s.k === 'compose') { const m = G.byId(b, r.ids.m); M(m).gen = 0; M(m).style = 'particles'; M(m).prompt = r.q; }
  }

  function runTick(p) {
    const b = G.B(p); const r = b.mrun; if (!r || r.st !== 'run') return false;
    const s = STEPS(r)[r.i];
    const ex = r.kind === 'explainer';
    r.sub += 1;
    const topic = r.topic;
    if (r.sub === 1) {
      if (ex) explainerStart(p, r, s);
      const cd = r.kind === 'card';
      if (cd && s.k === 'brief') {
        const t = G.add(p, 'text', { noSel: true, st: 'done', vers: 1, adopted: 1, title: T(`Brief · ${topic}`, `Brief · ${topic}`),
          text: T(`目标：${r.q}\n用途：科普短片的开场钩子\n时长：${r.dur} 秒 · 16:9 · 亮色纸面\n结论大字：蓝光被散射得最多\n数据：蓝光散射强度约为红光的 5.5 倍（瑞利散射，按波长四次方估算）\n视觉前提：读数从 0 跳到 5.5×，三根柱子对比落定`, `Goal: ${r.q}\nUse: the hook of an explainer\nLength: ${r.dur} s · 16:9 · bright paper\nHeadline: blue light scatters the most\nData: blue scatters ~5.5× more than red (Rayleigh, by wavelength to the fourth)\nPremise: the readout counts 0 → 5.5×, three bars settle`) });
        r.ids.brief = t.id;
      }
      if (cd && s.k === 'assets') r.note.assets = L('大字卡不需要图片：结论、读数和柱状对比都由动效代码画出，跳过生成，不占显存', 'A headline card needs no image: headline, readout and bars are drawn in code; nothing to generate, no GPU');
      if (cd && s.k === 'node') { const m = G.add(p, 'motion', { from: r.ids.brief, noSel: true, title: T(`大字卡 · ${topic}`, `Card · ${topic}`), byAgent: true }); r.ids.m = m.id; M(m).auto = true; }
      if (cd && s.k === 'compose') { const m = G.byId(b, r.ids.m); M(m).gen = 0; M(m).style = 'explainer'; M(m).prompt = topic; }
      if (!ex && !cd && s.k === 'brief') {
        const t = G.add(p, 'text', { noSel: true, st: 'done', vers: 1, adopted: 1, title: T(`Brief · ${topic}`, `Brief · ${topic}`),
          text: T(`目标：${r.q}\n受众：第一次听说 OpenDirector 的创作者\n时长：${r.dur} 秒 · 16:9 · 1920×1080\n基调：克制有力的商业发布质感\n必须出现：产品名、「不占显存」、一句收束语\n视觉前提：从第 0 帧起，视线跟着一条金色的线走`, `Goal: ${r.q}\nAudience: creators new to OpenDirector\nLength: ${r.dur} s · 16:9 · 1920×1080\nTone: restrained commercial launch\nMust show: product name, “no GPU”, a closing line\nPremise: from frame 0 the eye follows one gold line`) });
        r.ids.brief = t.id;
      }
      if (!ex && !cd && s.k === 'assets') {
        const has = b.nodes.find((n) => n.type === 'image' && n.vers && !r.made.includes(n.id));
        if (has) { r.ids.img = has.id; r.note.assets = L(`复用画布上已有的「${G.title(has)}」`, `Reused “${G.title(has)}” from the canvas`); }
        else { const im = queue(p, 'image', { art: 'logo', sc: 1, title: T('品牌标识 · AI 生成', 'Brand mark · AI generated') }); r.ids.img = im.id; r.made.push(im.id); r.wait = [im.id]; }
      }
      if (!ex && !cd && s.k === 'node') {
        const m = G.add(p, 'motion', { from: r.ids.brief, noSel: true, title: T(`动效 · ${topic}`, `Motion · ${topic}`), byAgent: true });
        b.wires.push([r.ids.img, m.id]); r.ids.m = m.id; M(m).auto = true;
      }
      if (!ex && !cd && s.k === 'compose') { const m = G.byId(b, r.ids.m); M(m).gen = 0; M(m).style = 'commercial'; M(m).prompt = topic; }
      if (s.k === 'inspect') r.frames = 0;
      if (s.k === 'render') r.exp = 0;
      b.fitNext = true;
    }
    /* 等本机队列里的素材生成完；出了多张候选的图片由助手显式采用第 1 张，再继续 */
    if (r.wait && r.wait.length) {
      const ws = r.wait.map((id) => G.byId(b, id)).filter(Boolean);
      if (ws.some((x) => x.st !== 'done')) r.sub = Math.min(r.sub, s.n - 1);
      else {
        ws.forEach((x) => { if (x.type === 'image' && x.pick == null) { x.pick = 0; G.say(p, 'tool', T(`助手采用了「${G.titleT(x).zh}」第 1 张候选（占位，待换成真实 logo）`, `The assistant adopted candidate #1 of “${G.titleT(x).en}” (placeholder for the real logo)`)); } });
        if (!ex && s.k === 'assets') { const img = G.byId(b, r.ids.img); r.note.assets = L(`画布上没有品牌素材：本地图片模型出了 ${img.cnt || 1} 张候选，采用第 1 张作占位，标为待替换`, `No brand asset on the canvas: the local image model made ${img.cnt || 1} candidates; adopted #1 as a placeholder to replace`); }
        if (ex && s.k === 'voice') r.note.voice = L(`配音实测 ${(r.dur - 0.6).toFixed(1)} 秒，节拍按它对齐；音效：转场 whoosh ×3、卖点提示音 ×4`, `Voice-over measures ${(r.dur - 0.6).toFixed(1)} s; beats follow it. SFX: 3 whooshes, 4 cue dings`);
        r.wait = [];
      }
    }
    if (s.k === 'compose') {
      const m = G.byId(b, r.ids.m); const mm = M(m); mm.gen = Math.min(100, (mm.gen || 0) + 30);
      if (r.sub >= s.n) { mm.gen = null; mm.preset = ex ? 'explainer' : r.kind === 'card' ? 'card' : 'ai'; mm.dur = r.dur; mm.stage = 3; mm.ver = 1; if (ex) mm.clash = true; }
    }
    if (s.k === 'inspect') {
      r.frames = Math.min(4, r.sub); if (r.sub === 4) r.finding = true;
      if (r.sub === 5) { r.fixed = true; if (ex) M(G.byId(b, r.ids.m)).clash = false; }
    }
    if (s.k === 'render') {
      r.exp = Math.min(100, Math.round((r.sub / s.n) * 100));
      if (r.sub >= s.n) {
        const m = G.byId(b, r.ids.m); M(m).out = true;
        const tt = ex ? T(`${r.tz.zh} · 讲解动画`, `${r.tz.en} · explainer`) : T(`${topic} · 动效成片`, `${topic} · motion cut`);
        const v = G.add(p, 'video', { from: m.id, motionSrc: m.id, st: 'done', vers: 1, adopted: 1, dur: r.dur, sc: 0, noSel: true, title: tt });
        let tl = b.nodes.find((n) => n.type === 'timeline');
        if (!tl) tl = G.add(p, 'timeline', { from: v.id, noSel: true, title: T('时间线 · 16:9', 'Timeline · 16:9') }); else b.wires.push([v.id, tl.id]);
        if (!tl.clips.includes(v.id)) tl.clips.push(v.id);
        r.ids.v = v.id; M(m).auto = false; b.fitNext = true;
      }
    }
    if (r.sub >= s.n) {
      r.done.push(r.i); r.i += 1; r.sub = 0;
      if (r.i >= STEPS(r).length || r.stopAfter) {
        r.st = r.i >= STEPS(r).length ? 'done' : 'stopped'; r.secs = Math.round((performance.now() - r.t0) / 1000);
        if (r.ids.m) { const m = G.byId(b, r.ids.m); if (m) M(m).auto = false; }
        if (r.st === 'stopped') G.say(p, 'bot', T('已停止后续编排。已经完成的步骤和节点都保留在画布上，你可以直接改，或者跟我说「继续」从下一步接着做。', 'Stopped the remaining steps. Everything done so far stays on the canvas; edit it, or say “continue” to resume from the next step.'));
      }
    }
    if (OD.route() === 'canvas' && G.proj() === p) OD.refresh(true);
    return r.st === 'run';
  }
  const durOf = (q, def) => { const m = String(q).match(/(\d{1,2})\s*(秒|s\b|sec|second)/i); return m ? Math.max(4, Math.min(60, +m[1])) : def; };
  const ts = (x) => `0:${String(Math.round(x)).padStart(2, '0')}`;
  OD.motionAuto = (p, q) => {
    const b = G.B(p);
    if (b.mrun && b.mrun.st === 'run') { OD.toast(L('上一个编排还在进行', 'The previous run is still going')); return; }
    if (location.hash !== '#/canvas/blank' && p === 'blank') location.hash = '#/canvas/blank';
    S.assistant = true;
    const query = q || DEF_Q();
    const kind = kindOf(query);
    G.say(p, 'user', query);
    b.mrun = { q: query, kind, topic: topicOf(query), dur: durOf(query, { explainer: 20, card: 6 }[kind] || 12), i: 0, sub: 0, st: 'run', ids: {}, made: [], note: {}, done: [], wait: [], found: {}, t0: performance.now(), calls: 0 };
    G.say(p, 'plan', T('动效成片 · 自主编排', 'Motion cut · autonomous run'));
    OD.refresh();
    OD.motionLoop(p);
  };
  OD.motionLoop = (p) => OD.loop(`mauto-${p}`, 520, () => runTick(p));
  OD.acts['motion-auto'] = (el) => OD.motionAuto('blank', el && el.dataset && el.dataset.q);
  OD.acts['motion-stop'] = () => { const r = G.B('blank').mrun; if (r && r.st === 'run') { r.stopAfter = true; OD.toast(L('当前这一步做完后停止', 'Stopping after the current step')); OD.refresh(true); } };
  OD.acts['motion-resume'] = () => { const p = 'blank'; const r = G.B(p).mrun; if (!r || r.st !== 'stopped') return; r.st = 'run'; r.stopAfter = false; G.say(p, 'user', T('继续', 'Continue')); OD.refresh(); OD.loop(`mauto-${p}`, 520, () => runTick(p)); };
  /* 示例素材：之前生成的角色卡 + 产品介绍 + logo，用来演示「复用画布素材」 */
  OD.acts['mx-seed'] = () => {
    const p = 'blank'; const b = G.B(p);
    G.say(p, 'user', T('先放示例素材：主讲人角色卡 + 产品介绍 + logo', 'Place sample assets: presenter, product notes, logo'));
    G.add(p, 'char', { noSel: true, art: 'presenter', st: 'done', vers: 1, adopted: 1, title: T('角色卡 · 小导', 'Character · Dao') });
    G.add(p, 'text', { noSel: true, role: 'product', st: 'done', vers: 1, adopted: 1, text: OD.PRODUCT_TEXT(), title: T('产品介绍 · OpenDirector 本地版', 'Product notes · OpenDirector Local') });
    G.add(p, 'image', { noSel: true, art: 'logo', st: 'done', vers: 1, adopted: 1, cnt: 1, pick: 0, title: T('品牌标识 · OpenDirector', 'Brand mark · OpenDirector') });
    G.say(p, 'bot', T('放好了：角色卡「小导」（之前生成并锁定的形象）、产品介绍和 logo，都是普通节点，可以直接改。现在可以让我用它们做讲解动画。', 'Placed: character “Dao” (a look generated and locked earlier), product notes and a logo; all ordinary, editable nodes. Now ask me to build the explainer from them.'));
    b.fitNext = true; OD.refresh();
  };

  /* 对话里的计划卡：每一步的状态、产出、自检帧和最后的交付说明 */
  const FR = [0.1, 0.42, 0.62, 0.9];
  OD.motionPlanMsg = (p, msg) => {
    const b = G.B(p); const r = b.mrun; if (!r) return '';
    const ex = r.kind === 'explainer'; const cd = r.kind === 'card';
    const chip = (id) => { const n = id && G.byId(b, id); return n ? `<span class="mp-chip">@${esc(G.title(n))}</span>` : ''; };
    const chips = (ks) => ks.map((k) => chip(r.ids[k])).join('');
    const m = r.ids.m && G.byId(b, r.ids.m);
    const q = (f) => Math.round(r.dur * f);
    const beats = cd
      ? [L(`0–${q(1 / 3)}s 结论大字从左侧推入`, `0–${q(1 / 3)}s headline pushes in from the left`), L(`${q(1 / 3)}–${q(2 / 3)}s 读数从 0 跳到 5.5×`, `${q(1 / 3)}–${q(2 / 3)}s readout counts 0 → 5.5×`), L(`${q(2 / 3)}–${r.dur}s 三根柱子对比落定`, `${q(2 / 3)}–${r.dur}s three bars settle`)]
      : ex
      ? [L(`0–${q(0.25)}s 主讲人入场，logo + 产品名`, `0–${q(0.25)}s presenter enters, logo + name`), L(`${q(0.25)}–${q(0.5)}s 卖点 01 卡片弹出 + 提示音`, `${q(0.25)}–${q(0.5)}s point 01 pops with a ding`), L(`${q(0.5)}–${q(0.75)}s 卖点 02、03`, `${q(0.5)}–${q(0.75)}s points 02 and 03`), L(`${q(0.75)}–${r.dur}s 收束 + 行动号召`, `${q(0.75)}–${r.dur}s close + call to action`), L('口型、字幕跟着配音时间戳；转场带 whoosh', 'Lips and subtitles follow voice timestamps; whoosh on cuts')]
      : [L(`0–${q(1 / 3)}s 大字产品名，金线从左划入`, `0–${q(1 / 3)}s product name, gold line sweeps in`), L(`${q(1 / 3)}–${q(2 / 3)}s 「不占显存」+ 数据线`, `${q(1 / 3)}–${q(2 / 3)}s “no GPU” + data line`), L(`${q(2 / 3)}–${r.dur}s 收束语落定`, `${q(2 / 3)}–${r.dur}s closing line lands`)];
    const fT = (FR[1] * r.dur).toFixed(1);
    const finding = cd
      ? (r.fixed ? L('已修正：读数块左移 64px，柱状图同步缩窄；复检通过', 'Fixed: readout block moved 64px left, bars narrowed; re-check passed') : L(`${fT}s：读数 5.5× 离右边缘只有 12px，低于 48px 安全边距`, `${fT}s: the 5.5× readout sits 12px from the right edge, inside the 48px safe margin`))
      : ex
      ? (r.fixed ? L('已修正：主讲人缩到 80% 并靠左，卖点卡不再被挡；字幕按配音时间戳重排；复检通过', 'Fixed: presenter scaled to 80% and moved left, cards clear; subtitles re-timed to the voice; re-check passed') : L(`${fT}s：主讲人挡住卖点卡左侧约 60px；第 2 句字幕比配音早 0.4 秒`, `${fT}s: presenter covers ~60px of the point card; line 2 subtitle leads the voice by 0.4 s`))
      : (r.fixed ? L('已修正：第 2 拍标题放大到 32px，指标卡下移 40px；复检通过', 'Fixed: beat 2 title to 32px, KPI card down 40px; re-check passed') : L(`${fT}s：第 2 拍标题 24px，低于 28px 下限，且和指标卡重叠`, `${fT}s: beat 2 title is 24px (below 28px) and overlaps the KPI card`));
    const gening = L('本地生成中（本机一次跑一个）…', 'Generating locally (one job at a time)…');
    const out = {
      brief: chip(r.ids.brief) + `<span class="dim">${cd ? L(`结论、数据和出处、${r.dur} 秒、视觉前提`, `headline, data and source, ${r.dur} s, premise`) : ex ? L(`讲解稿 4 句 · ${r.dur} 秒 · 一句一个节拍`, `4-line script · ${r.dur} s · one line per beat`) : L(`目标、受众、${r.dur} 秒、基调、必须出现的内容、视觉前提`, `goal, audience, ${r.dur} s, tone, must-haves, premise`)}</span>`,
      assets: cd ? `<span class="dim">${r.note.assets || ''}</span>` : ex ? `${chips(['host', 'prod', 'logo'])}<span class="dim">${r.note.assets || ''}${r.wait && r.wait.length ? ` · ${gening}` : ''}</span>` : `${chip(r.ids.img)}<span class="dim">${r.note.assets || (r.wait && r.wait.length ? gening : '')}</span>`,
      voice: `${chips(['vo', 'fx'])}<span class="dim">${r.note.voice || gening}</span>`,
      node: chip(r.ids.m) + `<span class="dim">${cd ? L('连上 Brief，结论和数据都从里面读', 'Brief wired in; headline and data read from it') : ex ? L('Brief、主讲人、产品介绍、logo、配音、音效都连进来，舞台直接用它们', 'Brief, presenter, product notes, logo, voice and SFX wired in; the stage uses them directly') : L('连上 Brief 和标识图，两者都作为动效素材', 'Brief and mark wired in as inputs')}</span>`,
      compose: `<div class="mp-beats">${beats.map((t) => `<span>${t}</span>`).join('')}</div>`,
      inspect: m && M(m).preset ? `<div class="mp-frames">${FR.slice(0, r.frames || 0).map((f, i) => `<div class="mp-fr ${i === 1 && r.finding && !r.fixed ? 'bad' : ''}"><div class="mp-frs" style="--dl:${f}">${stage(p, m, { mini: true, paused: true })}</div><span>${(f * r.dur).toFixed(1)}s</span></div>`).join('')}</div>
        ${r.finding ? `<div class="mp-find ${r.fixed ? 'ok' : ''}">${r.fixed ? I.check : I.warn}${finding}</div>` : ''}` : '',
      render: r.ids.v ? `${chip(r.ids.v)}<span class="dim">${cd ? L('已加入时间线，可以放在科普短片最前面当开场', 'Added to the timeline; put it first as the explainer hook') : ex ? L('配音和音效已混入（-14 LUFS），已加入时间线', 'Voice and SFX mixed (-14 LUFS); added to the timeline') : L('已加入时间线，可以继续接配音和配乐', 'Added to the timeline; voice-over and music can follow')}</span>` : r.exp != null && r.i === STEPS(r).length - 1 ? `<div class="progress" style="width:60%"><i style="width:${r.exp}%"></i></div>` : '',
    };
    const steps = STEPS(r).map((s, i) => {
      const st = r.done.includes(i) ? 'done' : i === r.i && r.st === 'run' ? 'run' : 'wait';
      return `<div class="mp-step ${st}"><span class="mp-ic">${st === 'done' ? I.check : st === 'run' ? '<span class="hxspin"></span>' : i + 1}</span><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><b>${s.t}</b><code>${s.tool}</code></div>${st !== 'wait' && out[s.k] ? `<div class="mp-out">${out[s.k]}</div>` : ''}</div></div>`;
    }).join('');
    const calls = 2 + r.done.length * 2 + (r.done.includes(STEPS(r).length - 2) ? 2 : 0);
    const metrics = `<div class="mp-metrics"><span>${L(`用时 ${r.secs} 秒`, `${r.secs} s total`)}</span><span>${L('你操作 1 次', '1 action from you')}</span><span>${L(`工具调用 ${calls} 次`, `${calls} tool calls`)}</span><span>${L('自检修正 1 处', '1 self-fix')}</span><span>${L('显存 0 GB（动效）', '0 GB VRAM (motion)')}</span></div>`;
    let fin = '';
    if (r.st === 'done' && ex) {
      const host = G.byId(b, r.ids.host); const hn = host ? G.titleT(host) : T('主讲人', 'presenter');
      const miss = [r.found.logo ? null : T('真实 logo（现在是 AI 占位）', 'the real logo (AI placeholder now)'), r.found.prod ? null : T('你确认过的产品介绍', 'product notes you have confirmed'), T('讲解稿措辞请过一遍', 'a read-through of the script wording')].filter(Boolean);
      fin = `<div class="mp-sum"><b>${L('交付说明', 'Delivery notes')}</b>
        <div>${L(`做了：${r.dur} 秒产品讲解动画。「${hn.zh}」当主讲人，口型跟着本地配音；3 张卖点卡随节拍弹出，logo 全程露出，转场和卖点各有音效。`, `Made: a ${r.dur} s product explainer. “${hn.en}” presents with lips on the local voice-over; 3 point cards pop on the beat, the logo stays on screen, cuts and points carry SFX.`)}</div>
        <div class="row" style="gap:4px;flex-wrap:wrap">${L('用到的素材：', 'Inputs used: ')}${chips(['host', 'prod', 'logo', 'vo', 'fx'])}</div>
        <div class="dim">${L('素材都连在动效节点上：换掉任何一个（比如换角色卡），重新渲染就会跟着变。', 'Every input is wired to the motion node: swap one (say, the character) and re-render to update.')}</div>
        <div>${L('最强的一拍：第 2 拍卖点卡弹出和提示音落在同一帧。', 'Strongest beat: beat 2, where the card pop and the ding land on the same frame.')}</div>
        <div>${L(`建议看：${ts(r.dur * 0.1)}（主讲人入场）、${ts(FR[1] * r.dur)}（修过的遮挡）、${ts(r.dur * 0.85)}（收束）。`, `Worth a look: ${ts(r.dur * 0.1)} (presenter enters), ${ts(FR[1] * r.dur)} (fixed overlap), ${ts(r.dur * 0.85)} (close).`)}</div>
        <div>${L(`已检查 4 帧像素和字幕 / 配音对齐。还需要：${miss.map((x) => x.zh).join('、')}。`, `Checked pixels on 4 frames and subtitle / voice sync. Still needed: ${miss.map((x) => x.en).join(', ')}.`)}</div>
        ${metrics}
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="mx-listen" data-id="${r.ids.m}">${SND}${L('带声音预览', 'Preview with sound')}</button><button class="btn sm" data-act="gmotion" data-id="${r.ids.m}">${I.motion}${L('打开动效编辑器', 'Open the motion editor')}</button><button class="btn sm" data-act="motion-more" data-v="script">${I.edit || ''}${L('改讲解稿', 'Edit the script')}</button>${r.found.logo ? '' : `<button class="btn sm" data-act="motion-more" data-v="logo">${I.upload}${L('换成真实 logo', 'Use the real logo')}</button>`}</div></div>`;
    } else if (r.st === 'done' && cd) {
      fin = `<div class="mp-sum"><b>${L('交付说明', 'Delivery notes')}</b>
        <div>${L(`做了：${r.dur} 秒亮色数据大字卡，已渲染成视频放回画布并加入时间线，可以直接当科普开场。`, `Made: a ${r.dur} s bright data card, rendered back to the canvas and on the timeline; ready as an explainer hook.`)}</div>
        <div>${L('最强的一拍：读数跳到 5.5× 落定的那一下。', 'Strongest beat: the readout landing on 5.5×.')}</div>
        <div>${L(`建议看：${ts(r.dur * 0.15)}（结论推入）、${ts(FR[1] * r.dur)}（修过的读数边距）、${ts(r.dur * 0.9)}（柱子落定）。`, `Worth a look: ${ts(r.dur * 0.15)} (headline in), ${ts(FR[1] * r.dur)} (fixed readout margin), ${ts(r.dur * 0.9)} (bars settle).`)}</div>
        <div>${L('已检查 4 帧像素。建议：角落加一行数据出处；配音可以接在后面。', 'Pixels inspected on 4 frames. Suggest: add a source line in a corner; a voice-over can follow.')}</div>
        ${metrics}
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="gmotion" data-id="${r.ids.m}">${I.motion}${L('打开动效编辑器', 'Open the motion editor')}</button><button class="btn sm" data-act="motion-more" data-v="vo">${I.mic}${L('补一段配音', 'Add a voice-over')}</button></div></div>`;
    } else if (r.st === 'done') {
      fin = `<div class="mp-sum"><b>${L('交付说明', 'Delivery notes')}</b>
        <div>${L(`做了：${r.dur} 秒 3 拍的发布动效，已渲染成视频放回画布并加入时间线。`, `Made: a ${r.dur} s, 3-beat launch film, rendered back to the canvas and added to the timeline.`)}</div>
        <div>${L('最强的一拍：第 1 拍金线划入、产品名落定。', 'Strongest beat: beat 1, the gold line and the landed name.')}</div>
        <div>${L(`建议看：${ts(r.dur * 0.17)}（主视觉落定）、${ts(FR[1] * r.dur)}（修过的第 2 拍）、${ts(r.dur * 0.85)}（收束，logo 落在品牌条上）。`, `Worth a look: ${ts(r.dur * 0.17)} (hero lands), ${ts(FR[1] * r.dur)} (fixed beat 2), ${ts(r.dur * 0.85)} (close, logo on the brand bar).`)}</div>
        <div>${L('已检查 4 帧像素。缺少：真实 logo（现在是 AI 生成的占位图）、配音和配乐。', 'Pixels inspected on 4 frames. Missing: a real logo (AI placeholder now), voice-over and music.')}</div>
        ${metrics}
        <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm primary" data-act="gmotion" data-id="${r.ids.m}">${I.motion}${L('打开动效编辑器', 'Open the motion editor')}</button><button class="btn sm" data-act="motion-more" data-v="vo">${I.mic}${L('补一段配音', 'Add a voice-over')}</button><button class="btn sm" data-act="motion-more" data-v="logo">${I.upload}${L('换成真实 logo', 'Use the real logo')}</button></div></div>`;
    } else if (r.st === 'stopped') fin = `<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm primary" data-act="motion-resume">${L('继续编排', 'Continue')}</button></div>`;
    const scope = cd
      ? L('授权范围：在本画布新建 Brief 和动效节点、渲染 1 段视频；不生成图片，不改动已有节点，结果都可以直接编辑。', 'Scope: create a brief and a motion node on this canvas, render 1 video; no image generation, existing nodes untouched, results stay editable.')
      : ex
      ? L('授权范围：复用画布上已有的角色卡、产品介绍和 logo，缺的本地生成；配音 1 段、音效 1 组、渲染 1 段视频；不改动已有节点，结果都可以直接编辑。', 'Scope: reuse the character, product notes and logo already on the canvas, make what is missing locally; 1 voice-over, 1 SFX set, 1 render; existing nodes untouched, results stay editable.')
      : L('授权范围：在本画布新建节点、本地生成 1 张图、渲染 1 段视频；不改动已有节点，结果都可以直接编辑。', 'Scope: create nodes on this canvas, generate 1 local image, render 1 video; existing nodes untouched, results stay editable.');
    return `<div class="mplan">
      <div class="mp-head">${I.motion}<b>${cd ? L('数据大字卡 · 自主编排', 'Data card · autonomous run') : ex ? L('讲解动画 · 自主编排', 'Explainer · autonomous run') : L('动效成片 · 自主编排', 'Motion cut · autonomous run')}</b><span class="spacer"></span>${r.st === 'run' ? `<button class="btn sm ghost" data-act="motion-stop">${r.stopAfter ? L('将在本步后停止', 'Stopping after this step') : L('停止后续编排', 'Stop remaining steps')}</button>` : r.st === 'done' ? `<span class="badge ok">${L('已完成', 'Done')}</span>` : `<span class="badge warn">${L('已停止', 'Stopped')}</span>`}</div>
      <div class="mp-scope dim">${scope}</div>
      ${steps}${fin}</div>`;
  };
  OD.acts['motion-more'] = (el) => {
    const p = 'blank'; const b = G.B(p); const r = b.mrun;
    if (el.dataset.v === 'vo') { const a = G.add(p, 'audio', { from: r.ids.brief, title: T('旁白 · 发布动效', 'Narration · launch film') }); const tl = b.nodes.find((n) => n.type === 'timeline'); if (tl) b.wires.push([a.id, tl.id]); G.say(p, 'bot', T(`放了一个配音节点，连着 Brief 和时间线。写好台词、选音色后点发送，本地 MOSS-TTS-Nano 生成；时长会按动效的 ${r.dur} 秒对齐。`, `Added a voice-over node wired to the brief and timeline. Write lines, pick a voice and send; it aligns to the ${r.dur} s film.`)); }
    else if (el.dataset.v === 'script') { b.gsel = r.ids.brief; b.focus = r.ids.brief; G.say(p, 'bot', T('讲解稿在 Brief 节点里，已经帮你选中。直接改字，改完跟我说「重新配音」：我会只重做配音这一段，再按新时长重排节拍和字幕，主讲人和 logo 不动。', 'The script lives in the brief node, now selected. Edit it, then say “redo the voice”: I will regenerate only the voice-over and re-time beats and subtitles; presenter and logo stay.')); }
    else G.say(p, 'bot', T('把真实 logo 拖到画布上，或用左侧「上传素材」，再连到动效节点；我会把占位图换掉并重新自检那一帧。', 'Drop the real logo on the canvas (or upload it) and wire it to the motion node; I will swap the placeholder and re-check that frame.'));
    OD.refresh();
  };

  /* ---------- 带声音预览：浏览器朗读讲解稿 + 合成音效，和舞台同一时钟 ---------- */
  let PL = null;
  function stopPlayer() {
    if (!PL) return;
    PL.timers.forEach(clearTimeout); clearInterval(PL.iv);
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    try { if (PL.ctx) PL.ctx.close(); } catch (e) { /* ignore */ }
    PL = null;
  }
  function sfx(ctx, t, kind) {
    if (kind === 'whoosh') {
      const len = 0.5; const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate); const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + len * 0.8);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      src.connect(f).connect(g).connect(ctx.destination); src.start(t); src.stop(t + len);
      return;
    }
    [880, 1320].forEach((fq, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fq * (kind === 'end' ? 0.75 : 1);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i ? 0.05 : 0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1);
    });
  }
  OD.acts['mx-listen'] = (el) => {
    stopPlayer();
    const p = el.dataset.p || (studioOpen() ? studio.p : G.proj()); const n = G.byId(G.B(p), el.dataset.id); if (!n || !M(n).preset) return;
    const d = D(n); const lines = scriptOf(p, n);
    const md = OD.modal(`${L('带声音预览', 'Preview with sound')} · ${esc(G.title(n))}`, `<div class="mx-player" id="mxPlayer"><div class="mx-pstage">${stage(p, n, {})}</div>
      <div class="row" style="gap:10px;margin-top:10px;font-size:12px;align-items:flex-start"><span class="mx-live" id="mxLive">${SND}<span id="mxClock">0:00 / ${ts(d)}</span></span><span class="dim" style="flex:1;line-height:1.5">${L('示意：用浏览器朗读代替本地 MOSS-TTS-Nano 配音，音效由浏览器合成；导出的 MP4 里是本地生成的配音和音效。', 'Sketch: browser speech stands in for the local MOSS-TTS-Nano voice and the browser synthesizes the SFX; the exported MP4 carries the locally generated audio.')}</span><button class="btn sm" data-act="mx-listen" data-id="${n.id}">${L('重播', 'Replay')}</button></div></div>`);
    if (md) md.style.width = 'min(980px, 94vw)';
    const t0 = performance.now(); PL = { timers: [], iv: 0, ctx: null };
    try { PL.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { PL.ctx = null; }
    const ctx = PL.ctx;
    if (ctx) { const a = ctx.currentTime + 0.05; [1, 2, 3].forEach((k) => sfx(ctx, a + (d * k) / 4 - 0.25, 'whoosh')); [d / 4 + 0.35, d / 2 + 0.35, d / 2 + 0.95, (d * 3) / 4 + 0.4].forEach((t, i) => sfx(ctx, a + t, i === 3 ? 'end' : 'ding')); }
    const speak = (txt) => { if (!window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = S.lang === 'en' ? 'en-US' : 'zh-CN'; u.rate = S.lang === 'en' ? 1.05 : 1.1; speechSynthesis.speak(u); };
    lines.forEach((l, i) => PL.timers.push(setTimeout(() => speak(tx(l)), ((d * i) / 4 + 0.35) * 1000)));
    PL.timers.push(setTimeout(() => { const st = document.querySelector('#mxPlayer .ms-stage'); if (st) st.classList.add('paused'); const lv = document.getElementById('mxLive'); if (lv) lv.classList.add('end'); }, d * 1000));
    PL.iv = setInterval(() => { if (!document.getElementById('mxPlayer')) { stopPlayer(); return; } const c = document.getElementById('mxClock'); const s = Math.min(d, (performance.now() - t0) / 1000); if (c) c.textContent = `${ts(Math.floor(s))} / ${ts(d)}`; }, 200);
  };

  /* ---------- 一句话出动效成片 · 示例库 ----------
     每个示例就是一句话 + 一个真实舞台预览。「让 Agent 跑一遍」把这句话交给上面的自主编排，
     在空白画布上完整跑一次；预览用一块不显示的示例画板，素材和舞台渲染与真实流程同一份代码。 */
  const EXAMPLES = () => [
    { id: 'explainer', feat: true, seed: true, dur: 20, steps: 7,
      t: L('产品讲解 · 主讲人 + 配音音效', 'Product explainer · presenter, voice, SFX'),
      q: L('让角色卡「小导」当主讲人，结合产品介绍做 20 秒讲解动画，带配音和音效', 'Have character “Dao” present a 20 s product explainer from the product notes, with voice-over and SFX'),
      uses: [L('角色卡', 'Character'), L('产品介绍', 'Product notes'), 'logo', L('本地配音', 'Local voice'), L('音效', 'SFX')],
      flow: L('读画布写讲解稿 → 复用素材 → 配音音效 → 连线 → 按配音编排 → 自检遮挡与字幕 → 渲染混音', 'script from the canvas → reuse inputs → voice + SFX → wire → time to voice → check overlap and subtitles → render with audio') },
    { id: 'launch', dur: 12, steps: 6,
      t: L('产品发布动效', 'Launch motion'),
      q: L('OpenDirector 本地版发布，12 秒，突出不需要显存也能出片', 'OpenDirector local launch, 12 s, show that it needs no GPU'),
      uses: [L('logo（缺就本地生成）', 'logo (made locally if missing)')],
      flow: L('写 Brief → 备 logo → 建节点连线 → 编排 3 拍 → 自检字号与重叠 → 渲染', 'brief → logo → node and wires → 3 beats → check type size and overlap → render') },
    { id: 'card', dur: 6, steps: 6,
      t: L('数据大字卡 · 科普开场', 'Data card · explainer hook'),
      q: L('科普开场：为什么天空是蓝的，做一张 6 秒数据大字卡', 'Explainer hook: why the sky is blue, a 6 s data headline card'),
      uses: [L('不需要素材', 'No inputs needed')],
      flow: L('写 Brief（结论 + 数据 + 出处）→ 不生成图片 → 编排 3 拍 → 自检安全边距 → 渲染', 'brief (headline, data, source) → no image → 3 beats → check safe margins → render') },
  ];
  const exOf = (id) => EXAMPLES().find((e) => e.id === id);
  function exBoard() {
    if (S.ui.boards['mx-ex']) return S.ui.boards['mx-ex'];
    const b = { nodes: [], wires: [], view: null, gsel: null, msgs: [], seq: 0, focus: null, fitNext: false, building: false, qc: 0 };
    S.ui.boards['mx-ex'] = b;
    const add = (type, o) => G.add('mx-ex', type, { pos: [0, 0], exact: true, noSel: true, ...o });
    const host = add('char', { art: 'presenter', st: 'done', vers: 1, adopted: 1, title: T('角色卡 · 小导', 'Character · Dao') });
    const prod = add('text', { role: 'product', st: 'done', vers: 1, adopted: 1, text: OD.PRODUCT_TEXT(), title: T('产品介绍 · OpenDirector 本地版', 'Product notes · OpenDirector Local') });
    const logo = add('image', { art: 'logo', st: 'done', vers: 1, adopted: 1, cnt: 1, pick: 0, title: T('品牌标识', 'Brand mark') });
    const mk = (preset, dur, sty, ins, prompt) => { const m = add('motion', { title: T('示例', 'Example') }); Object.assign(M(m), { preset, dur, style: sty, prompt }); ins.forEach((x) => b.wires.push([x.id, m.id])); return m.id; };
    b.ex = { explainer: mk('explainer', 20, 'particles', [host, prod, logo]), launch: mk('ai', 12, 'commercial', [logo], 'OpenDirector'), card: mk('card', 6, 'explainer', []) };
    return b;
  }
  OD.motionExamples = () => {
    const b = exBoard();
    return `<div class="mxe-grid">${EXAMPLES().map((e) => {
      const n = G.byId(b, b.ex[e.id]);
      return `<div class="mxe ${e.feat ? 'feat' : ''}">
        <div class="mxe-prev">${stage('mx-ex', n, { mini: true })}<span class="mxe-dur">${e.dur}s</span>${e.feat ? `<span class="mxe-new">${L('新', 'New')}</span>` : ''}${e.id === 'explainer' ? `<button class="mxe-snd" data-act="mx-listen" data-p="mx-ex" data-id="${n.id}">${SND}${L('听一下', 'Listen')}</button>` : ''}</div>
        <div class="mxe-b"><b>${e.t}</b><div class="mxe-q">“${e.q}”</div>
          <div class="mxe-uses">${e.uses.map((u) => `<span>${u}</span>`).join('')}</div>
          <div class="mxe-flow">${I.spark}<span>${L(`Agent 自动 ${e.steps} 步：`, `The agent runs ${e.steps} steps: `)}${e.flow}</span></div>
          <div class="row" style="gap:6px;margin-top:auto;padding-top:4px"><button class="btn sm primary" data-act="mxe-run" data-v="${e.id}">${I.play}${L('让 Agent 跑一遍', 'Let the agent run it')}</button><button class="btn sm ghost" data-act="mxe-edit" data-v="${e.id}">${L('改一句再发', 'Edit, then send')}</button></div></div></div>`;
    }).join('')}</div>`;
  };
  OD.acts['mxe-open'] = () => {
    const md = OD.modal(L('一句话出动效成片 · 示例', 'One line to a motion cut · examples'), `<p class="muted" style="margin:0 0 12px">${L('每个示例就是一句话。点「让 Agent 跑一遍」，助手在这块画布上自己走完：写 Brief、备素材、编排、逐帧自检、渲染放回画布。随时可以停，结果都是普通节点。', 'Each example is one sentence. “Let the agent run it” and the assistant does it all on this canvas: brief, inputs, composition, frame checks, render. Stop any time; results are ordinary nodes.')}</p>${OD.motionExamples()}`);
    if (md) md.style.width = 'min(1080px, 95vw)';
  };
  OD.acts['mxe-run'] = (el) => {
    const e = exOf(el.dataset.v); if (!e) return;
    const b = G.B('blank');
    if (b.mrun && b.mrun.st === 'run') { OD.toast(L('上一个编排还在进行', 'The previous run is still going')); return; }
    OD.closeModal();
    if (e.seed && !b.nodes.some((n) => n.type === 'char' && n.vers)) OD.acts['mx-seed']();
    OD.motionAuto('blank', e.q);
  };
  OD.acts['mxe-edit'] = (el) => {
    const e = exOf(el.dataset.v); if (!e) return;
    OD.closeModal(); S.assistant = true;
    if (location.hash !== '#/canvas/blank') location.hash = '#/canvas/blank'; else OD.refresh();
    setTimeout(() => { const ta = document.getElementById('asText'); if (ta) { ta.value = e.q; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 250);
  };
})();
