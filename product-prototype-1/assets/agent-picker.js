/* 助手输入框下方的 Agent 选择器：切换 harness（外部 CLI 或内置）、选模型、调 Effort。
   结构沿用现有产品的 AgentPicker：Harnesses 列表 → Edit 进入模型与 Effort → 未就绪的进入配置页。纯前端模拟。 */
(function () {
  const S = ODState;
  const T = (zh, en) => ({ zh, en });
  const tx = (v) => (v && typeof v === 'object' && 'zh' in v ? L(v.zh, v.en) : (v || ''));
  const LOCAL = () => ({ id: 'local-chat', label: L('本机对话模型', 'Local chat model'), sub: 'vLLM · 8192 ctx' });

  /* label 与「Agent 与集成」页的 S.ui.harness 取值一致，两处切换互相同步 */
  /* 状态由「Agent 与集成」的检测结果决定（agent-auth.js），两处一致 */
  const withSt = (a) => a.map((h) => (OD.hxSt ? { ...h, st: OD.hxSt(h.id, h.st) } : h));
  const HARNESS = () => withSt([
    { id: 'claude', label: 'Claude Code', src: 'cli', st: 'ready', effort: ['auto', 'low', 'medium', 'high'],
      models: [{ id: 'claude-sonnet-5-5', label: 'Sonnet 5.5', def: true }, { id: 'claude-opus-5-5', label: 'Opus 5.5' }, { id: 'claude-haiku-5-5', label: 'Haiku 5.5' }] },
    { id: 'codex', label: 'Codex', src: 'cli', st: 'ready', effort: ['auto', 'low', 'medium', 'high'],
      models: [{ id: 'gpt-5.5-codex', label: 'gpt-5.5-codex', def: true }, { id: 'gpt-5.5', label: 'gpt-5.5' }, { id: 'gpt-5.5-mini', label: 'gpt-5.5-mini' }] },
    { id: 'opencode', label: 'OpenCode', src: 'settings', st: 'ready', effort: ['auto', 'low', 'medium', 'high'] },
    { id: 'antigravity', label: 'Antigravity', src: 'cli', st: 'ready', effort: ['auto', 'high'],
      models: [{ id: 'gemini-3-pro', label: 'Gemini 3 Pro', def: true }, { id: 'gemini-3-flash', label: 'Gemini 3 Flash' }] },
    { id: 'pi', label: 'Pi', src: 'settings', st: 'ready', effort: ['auto'] },
    { id: 'deepseek', label: 'DeepSeek Harness', src: 'cli', st: S.ui.agentInstalled ? 'ready' : 'notInstalled', effort: ['auto'],
      models: [{ id: 'deepseek-chat', label: 'deepseek-chat', def: true }] },
    { id: 'jiuwenswarm', label: 'JiuwenSwarm', src: 'settings', st: 'notInstalled', effort: ['auto'] },
  ]);
  const BUILTIN = 'Built-in';
  const EFF = () => ({ auto: L('默认', 'Default'), low: 'Low', medium: 'Medium', high: 'High' });
  const STATUS = () => ({ notInstalled: L('尚未安装', 'Not installed'), needsLogin: L('尚未登录', 'Not signed in'), checking: L('检查中…', 'Checking…'), needsConnect: L('尚未连接', 'Not connected yet') });

  const cur = () => S.ui.harness || 'Claude Code';
  const spec = (label) => HARNESS().find((h) => h.label === label);
  const pick = () => (S.ui.agentModel = S.ui.agentModel || {});
  const eff = () => (S.ui.agentEff = S.ui.agentEff || {});
  /* 当前选中的模型显示名；没选过就跟随 CLI 默认 */
  const modelOf = (label) => {
    if (label === BUILTIN) { const c = cloudChat().find((x) => x.id === pick().builtin); return c ? OD.cloudName(c) : LOCAL().label; }
    const h = spec(label);
    if (!h) return '';
    if (h.src === 'settings') return LOCAL().label;
    const m = h.models.find((x) => x.id === pick()[h.id]) || h.models.find((x) => x.def);
    return m.label;
  };
  const effOf = (label) => eff()[label] || 'auto';
  /* 「API 接入」里登记的对话模型，给内置引擎选 */
  const cloudChat = () => Object.values(S.ui.cloud || {}).flatMap((c) => c.models.filter((m) => m.kind === 'agent'));

  OD.agentBadge = () => (cur() === BUILTIN ? L('内置 · 本机对话模型', 'Built-in · local chat') : L(`${cur()} · 外部 CLI`, `${cur()} · external CLI`));
  OD.agentChip = () => {
    const e = effOf(cur());
    return `<div class="agp-row"><button class="chip-sel agp" id="agpBtn" data-act="agp" title="${L('切换 Agent 引擎和模型', 'Switch agent engine and model')}">${I.agent}<b>${cur() === BUILTIN ? L('内置', 'Built-in') : cur()}</b><span class="agp-m">${modelOf(cur())}</span>${e !== 'auto' ? `<span class="agp-e">${EFF()[e]}</span>` : ''}${I.down}</button>
      <span class="dim agp-hint">${L('切换后从下一条消息生效', 'Applies from the next message')}</span></div>`;
  };

  /* ---------- 弹层：main / models:<id> / setup:<id> ---------- */
  let popEl = null;
  const tick = `<span class="agp-tick">${I.check}</span>`;
  function view(v) {
    if (v.startsWith('models:')) return modelsView(v.slice(7));
    if (v.startsWith('setup:')) return setupView(v.slice(6));
    return mainView();
  }
  function mainView() {
    const c = cur();
    const rows = HARNESS().map((h) => {
      const ready = h.st === 'ready';
      const on = c === h.label;
      const detail = ready ? `${modelOf(h.label)}${effOf(h.label) !== 'auto' ? ` · ${EFF()[effOf(h.label)]}` : ''}` : STATUS()[h.st];
      return `<div class="pop-item ${on ? 'cur' : ''} ${ready ? '' : 'off'}" data-act="${ready ? 'agp-use' : 'agp-view'}" data-v="${ready ? h.label : `setup:${h.id}`}">
        <span class="pi-ico">${I.agent}</span><div style="flex:1;min-width:0"><b>${h.label}</b><div class="dim">${detail}</div></div>
        ${ready ? `<button class="btn sm ghost agp-edit" data-act="agp-view" data-v="models:${h.id}">${L('编辑', 'Edit')}</button>` : `<span class="badge">${L('配置', 'Set up')}</span>`}${on ? tick : ''}</div>`;
    }).join('');
    const lc = LOCAL();
    return `<div class="pop-sec">${L('外部 CLI（Harnesses）', 'External CLIs (Harnesses)')}</div>${rows}
      <div class="pop-sec" style="margin-top:4px">${L('内置 · 本机模型', 'Built-in · local models')}</div>
      <div class="pop-item ${c === BUILTIN ? 'cur' : ''}" data-act="agp-use" data-v="${BUILTIN}"><span class="pi-ico">${I.chip}</span><div style="flex:1"><b>${lc.label}</b><div class="dim">${lc.sub}${effOf(BUILTIN) !== 'auto' ? ` · ${EFF()[effOf(BUILTIN)]}` : ''}</div></div>
        <button class="btn sm ghost agp-edit" data-act="agp-view" data-v="models:builtin">${L('编辑', 'Edit')}</button>${c === BUILTIN ? tick : ''}</div>
      <div class="pop-foot"><a data-act="go" data-href="#/integrations">${I.gear}${L('管理 Agent 与集成', 'Manage agents')}</a><span class="dim">${L('对话、技能和工程状态保留', 'Chat, skills and project stay')}</span></div>`;
  }
  function modelsView(id) {
    const label = id === 'builtin' ? BUILTIN : HARNESS().find((h) => h.id === id).label;
    const h = spec(label);
    const name = id === 'builtin' ? L('内置', 'Built-in') : label;
    let models;
    if (!h && cloudChat().length) {
      const lc = LOCAL(); const sel = pick().builtin || null;
      models = `<div class="pop-item ${!sel ? 'cur' : ''}" data-act="agp-bmodel" data-v=""><span class="pi-ico">${I.chip}</span><div style="flex:1"><b>${lc.label}</b><div class="dim">${lc.sub}</div></div>${!sel ? tick : ''}</div>
        ${cloudChat().map((m) => `<div class="pop-item ${sel === m.id ? 'cur' : ''}" data-act="agp-bmodel" data-v="${m.id}"><span class="pi-ico">${I.globe}</span><div style="flex:1"><b>${OD.cloudName(m)}</b><div class="dim">${L('API 接入 · 按量计费', 'Via API · billed')}</div></div>${sel === m.id ? tick : ''}</div>`).join('')}`;
    } else if (!h || h.src === 'settings') {
      const lc = LOCAL();
      models = `<div class="pop-item cur"><span class="pi-ico">${I.chip}</span><div style="flex:1"><b>${lc.label}</b><div class="dim">${id === 'builtin' ? lc.sub : L('跟随「模型接入」里配置的对话模型', 'Uses the chat model set in Model access')}</div></div>${tick}</div>
        <div class="pop-link" style="padding:2px 8px 6px"><a data-act="go" data-href="${id === 'builtin' ? '#/cloud' : '#/models'}">${id === 'builtin' ? L('通过 API 接入对话模型 →', 'Add a chat model via API →') : L('管理模型 →', 'Manage models →')}</a></div>`;
    } else {
      const sel = pick()[h.id];
      const def = h.models.find((x) => x.def);
      models = `<div class="pop-item ${!sel ? 'cur' : ''}" data-act="agp-model" data-h="${h.id}" data-v=""><div style="flex:1"><b>${L('跟随 CLI 默认', 'Follow CLI default')}</b><div class="dim">${def.label}</div></div>${!sel ? tick : ''}</div>
        ${h.models.map((m) => `<div class="pop-item ${sel === m.id ? 'cur' : ''}" data-act="agp-model" data-h="${h.id}" data-v="${m.id}"><div style="flex:1"><b>${m.label}</b>${m.label !== m.id ? `<div class="dim"><code>${m.id}</code></div>` : ''}</div>${sel === m.id ? tick : ''}</div>`).join('')}
        <div class="dim" style="padding:2px 8px 6px;font-size:11px">${L('列表由该 CLI 自己提供（原型里是示意）', 'The list comes from the CLI itself (sample values here)')}</div>`;
    }
    const efforts = h ? h.effort : ['auto', 'low', 'medium', 'high'];
    const e = effOf(label);
    return `<div class="pop-item agp-back" data-act="agp-view" data-v="main">← ${name}</div>
      <div class="pop-sec">${L('模型', 'Model')}</div>${models}
      <div class="pop-sec">Effort</div>
      <div class="agp-effs">${efforts.map((k) => `<button class="chip-sel ${e === k ? 'open' : ''}" data-act="agp-eff" data-h="${label}" data-v="${k}">${EFF()[k]}</button>`).join('')}</div>
      ${efforts.length === 1 ? `<div class="dim" style="padding:2px 8px 6px;font-size:11px">${L('这个 CLI 不提供可调的 Effort', 'This CLI has no adjustable effort')}</div>` : ''}
      ${cur() !== label ? `<div style="padding:8px 6px 2px"><button class="btn sm primary" data-act="agp-use" data-v="${label}">${L(`使用 ${name}`, `Use ${name}`)}</button></div>` : ''}`;
  }
  function setupView(id) {
    const h = HARNESS().find((x) => x.id === id);
    const checking = S.ui.agentChecking === id;
    const ready = h.st === 'ready';
    return `<div class="pop-item agp-back" data-act="agp-view" data-v="main">← ${L('返回', 'Back')}</div>
      <div style="padding:4px 8px 8px"><b style="font-size:13px">${L(`配置 ${h.label}`, `Set up ${h.label}`)}</b>
        <div class="row" style="margin:6px 0">${ready ? `<span class="badge ok">${L('已就绪', 'Ready')}</span>` : `<span class="badge">${checking ? STATUS().checking : STATUS()[h.st]}</span>`}</div>
        <div class="dim" style="font-size:11.5px;line-height:1.6">${h.st === 'needsLogin' ? L('已检测到这个 CLI，但还没有登录。登录走它自己的命令和浏览器授权，OpenDirector 不经手凭据。', 'This CLI is installed but not signed in. Sign-in uses its own command and browser authorization; OpenDirector never handles credentials.') : h.st === 'needsConnect' ? L('已检测到并已登录，还没有在 OpenDirector 里用过；先做一次连接测试。', 'Installed and signed in, but not used in OpenDirector yet; run a connection test first.') : L('在启动 OpenDirector 的机器上安装并登录这个 CLI，再点「重新检查」。检测通过后才能选它。', 'Install and sign in to this CLI on the machine running OpenDirector, then re-check. It becomes selectable once detected.')}</div>
        <div class="row" style="margin-top:10px;gap:6px">
          <button class="btn sm" data-act="toast" data-msg="${L('原型：这里打开该 CLI 的安装指南', 'Prototype: opens the install guide')}">${L('查看安装指南 ↗', 'Install guide ↗')}</button>
          ${ready ? `<button class="btn sm primary" data-act="agp-use" data-v="${h.label}">${L(`使用 ${h.label}`, `Use ${h.label}`)}</button>` : h.st === 'needsLogin' || h.st === 'needsConnect' ? `<button class="btn sm primary" data-act="hx-login" data-id="${id}">${h.st === 'needsLogin' ? L('登录授权', 'Sign in') : L('连接', 'Connect')}</button>` : `<button class="btn sm primary" data-act="agp-check" data-v="${id}" ${checking ? 'disabled' : ''}>${I.refresh}${L('重新检查', 'Re-check')}</button>`}
        </div>
        ${id === 'deepseek' && !ready ? `<div class="dim" style="margin-top:8px;font-size:11px">${L('原型：点「重新检查」会模拟检测到已安装', 'Prototype: re-check simulates a successful install')}</div>` : ''}</div>`;
  }
  const paint = (v) => {
    S.ui.agpView = v;
    if (popEl && popEl.isConnected) popEl.innerHTML = view(v);
  };

  /* 把切换写进当前画布的对话，能看到「从下一条消息生效」 */
  const say = (text) => {
    const blank = location.hash.split('/')[2] === 'blank';
    const msgs = blank ? (S.ui.boards && S.ui.boards.blank.msgs) : (S.ui.cv && S.ui.cv.msgs);
    if (msgs) { msgs.push({ k: 'tool', text }); OD._scrollChat = true; }
  };
  const desc = (label) => {
    const n = label === BUILTIN ? T('内置', 'Built-in') : T(label, label);
    const bc = label === BUILTIN && cloudChat().find((x) => x.id === pick().builtin);
    const m = bc ? T(OD.cloudName(bc), OD.cloudName(bc)) : label === BUILTIN || (spec(label) && spec(label).src === 'settings') ? T('本机对话模型', 'local chat model') : T(modelOf(label), modelOf(label));
    const e = effOf(label);
    const ez = { auto: '默认', low: 'Low', medium: 'Medium', high: 'High' }[e];
    const ee = { auto: 'Default', low: 'Low', medium: 'Medium', high: 'High' }[e];
    return { zh: `${n.zh} · ${m.zh} · Effort ${ez}`, en: `${n.en} · ${m.en} · effort ${ee}` };
  };

  OD.acts.agp = (el) => {
    popEl = OD.pop(el, view('main'), { w: 340 });
    S.ui.agpView = 'main';
  };
  OD.acts['agp-view'] = (el, e) => { if (e) e.stopPropagation(); paint(el.dataset.v); };
  OD.acts['agp-use'] = (el) => {
    const label = el.dataset.v;
    const changed = label !== cur();
    S.ui.harness = label;
    OD.closePop();
    if (changed) {
      const d = desc(label);
      say({ zh: `助手引擎已切换为 ${d.zh}。从下一条消息生效；对话、技能和工程状态保留，已提交的生成任务不受影响。`, en: `Assistant engine switched to ${d.en}. Applies from the next message; chat, skills and project stay, submitted jobs are unaffected.` });
    }
    OD.refresh();
  };
  OD.acts['agp-model'] = (el) => {
    const h = HARNESS().find((x) => x.id === el.dataset.h);
    pick()[h.id] = el.dataset.v || null;
    if (cur() === h.label) { const d = desc(h.label); say({ zh: `模型已改为 ${d.zh}，下一条消息生效`, en: `Model changed to ${d.en}; applies from the next message` }); }
    paint(`models:${h.id}`);
  };
  OD.acts['agp-bmodel'] = (el) => {
    pick().builtin = el.dataset.v || null;
    if (cur() === BUILTIN) { const d = desc(BUILTIN); say({ zh: `模型已改为 ${d.zh}，下一条消息生效`, en: `Model changed to ${d.en}; applies from the next message` }); }
    paint('models:builtin');
  };
  OD.acts['agp-eff'] = (el) => {
    const label = el.dataset.h;
    eff()[label] = el.dataset.v;
    if (cur() === label) { const d = desc(label); say({ zh: `Effort 已改为 ${d.zh}，下一条消息生效`, en: `Effort changed: ${d.en}; applies from the next message` }); }
    const h = spec(label);
    paint(`models:${h ? h.id : 'builtin'}`);
  };
  OD.acts['agp-check'] = (el) => {
    const id = el.dataset.v;
    S.ui.agentChecking = id;
    paint(`setup:${id}`);
    setTimeout(() => {
      S.ui.agentChecking = null;
      if (id === 'deepseek') S.ui.agentInstalled = true;
      else OD.toast(L('仍未检测到，请确认已安装并登录', 'Still not detected; check the install and sign-in'));
      if (popEl && popEl.isConnected && S.ui.agpView === `setup:${id}`) paint(`setup:${id}`);
    }, 1100);
  };
  OD.pageReset.push(() => { S.ui.agentModel = {}; S.ui.agentEff = {}; S.ui.agentInstalled = false; S.ui.agentChecking = null; });
})();
