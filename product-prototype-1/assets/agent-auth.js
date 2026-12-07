/* 「Agent 与集成」：Harness 检测动画 + 首次登录授权 / 首次连接流程。纯前端模拟。
   检测与登录状态对齐仓库 packages/core/src/opendirector/agent/runtime.py（runtime_readiness）
   与 src/canvas/AgentPicker.tsx（状态文案、登录命令）。登录由 CLI 自己完成，OpenDirector 不经手账号和凭据。 */
(function () {
  const S = ODState;
  const P = OD.pages;
  const pin = OD.pin;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* id 与 agent-picker.js 一致；label 与 S.ui.harness 取值一致 */
  const HX = () => [
    { id: 'builtin', label: 'Built-in', name: L('OpenDirector 内置', 'OpenDirector built-in'), bin: null, probe: null, init: 'ready', ver: 'vLLM 0.12' },
    { id: 'claude', label: 'Claude Code', bin: 'claude', probe: 'claude auth status --json', login: 'claude auth login', init: 'ready', ver: '2.4.1', out: '{"loggedIn": true}' },
    { id: 'codex', label: 'Codex', bin: 'codex', probe: 'codex login status', login: 'codex login', init: 'needsLogin', ver: '0.98.0', out: 'Not logged in' },
    { id: 'opencode', label: 'OpenCode', bin: 'opencode', probe: null, login: 'opencode', init: 'new', ver: '1.3.2' },
    { id: 'antigravity', label: 'Antigravity', bin: 'agy', probe: L('读取模型目录', 'read model catalog'), login: 'agy', init: 'needsLogin', ver: '1.1.0', out: '401 Unauthorized' },
    { id: 'pi', label: 'Pi', bin: 'pi', probe: 'pi auth status', login: 'pi auth login <provider>', init: 'ready', ver: '0.7.3', out: 'ok' },
    { id: 'deepseek', label: 'DeepSeek Harness', bin: 'dsh', probe: null, login: 'dsh --profile acp', init: 'notInstalled' },
    { id: 'jiuwenswarm', label: 'JiuwenSwarm', bin: 'jiuwenswarm', probe: null, login: 'jiuwenswarm-init', init: 'notInstalled' },
  ];
  const hx = (id) => HX().find((h) => h.id === id);
  const st = () => (S.ui.hx = S.ui.hx || {});
  const status = (h) => (h.id === 'deepseek' && S.ui.agentInstalled ? (st().deepseek || 'new') : st()[h.id] || h.init);
  /* 给 agent-picker.js 用：选择器里同样显示「尚未登录 / 尚未连接」 */
  OD.hxSt = (id, def) => { const h = hx(id); return h ? (status(h) === 'new' ? 'needsConnect' : status(h)) : def; };
  OD.hxLabel = () => ({ needsLogin: L('尚未登录', 'Not signed in'), needsConnect: L('尚未连接', 'Not connected yet'), notInstalled: L('尚未安装', 'Not installed'), checking: L('检查中…', 'Checking…') });

  /* ---------- 页面 ---------- */
  const BADGE = () => ({
    ready: `<span class="badge ok">${L('就绪', 'Ready')}</span>`,
    needsLogin: `<span class="badge warn">${L('已安装 · 尚未登录', 'Installed · not signed in')}</span>`,
    new: `<span class="badge info">${L('已安装 · 尚未连接', 'Installed · not connected yet')}</span>`,
    notInstalled: `<span class="badge">${L('尚未安装', 'Not installed')}</span>`,
  });
  function row(h, i) {
    const s = status(h);
    const cur = (S.ui.harness || 'Claude Code') === h.label;
    const scanning = !S.ui.hxScanned;
    const action = s === 'ready'
      ? (cur ? `<span class="badge accent">${L('当前', 'Current')}</span>` : `<button class="btn sm ghost" data-act="harness" data-v="${h.label}">${L('设为当前', 'Use')}</button>`)
      : s === 'needsLogin' ? `<button class="btn sm primary" data-act="hx-login" data-id="${h.id}">${L('登录授权', 'Sign in')}</button>`
      : s === 'new' ? `<button class="btn sm primary" data-act="hx-login" data-id="${h.id}">${L('连接', 'Connect')}</button>`
      : `<button class="btn sm" data-act="hx-install" data-id="${h.id}">${L('安装说明', 'Install guide')}</button>`;
    return `<div class="hxrow ${cur ? 'cur' : ''} ${scanning ? 'scan' : ''}" data-i="${i}" style="--d:${i * 380}ms">
      <span class="hxico">${I.agent}</span>
      <div class="hxmain"><b>${h.name || h.label}</b><div class="hxsub"><span class="hxwait">${h.bin ? `which ${h.bin}` : L('本机模型服务', 'local model service')} …</span><span class="hxdone">${s === 'notInstalled' ? L(`未找到 ${h.bin}`, `${h.bin} not found`) : `${h.bin ? h.bin + ' ' : ''}${h.ver}${h.probe ? ` · ${esc(h.probe)}` : ''}`}</span></div></div>
      <span class="hxstate"><span class="hxspin"></span><span class="hxdone">${BADGE()[s]}</span></span>
      <span class="hxact"><span class="hxdone">${action}</span></span></div>`;
  }
  P.integrations = function () {
    const list = HX();
    const mcp = [['Blender', L('3D 场景布置、白模、相机路径', '3D layout, blockout, camera paths'), 'ask'], [L('本地文件夹', 'Local folder'), L('素材随取随用', 'Use assets in place'), 'keep'], ['Figma', L('导入品牌素材给 Motion', 'Brand assets for Motion'), 'ask'], [L('浏览器', 'Browser'), L('从网页链接导入参考视频（video-link-import）', 'Import reference videos (video-link-import)'), 'keep']];
    const counts = list.reduce((a, h) => { const s = status(h); a[s] = (a[s] || 0) + 1; return a; }, {});
    const html = `<h1 class="hero">${L('Agent 与集成', 'Agents & integrations')}</h1><p class="hero-sub">${L('用你喜欢的 agent 驱动 OpenDirector；也让 OpenDirector 调用外部工具', 'Drive OpenDirector from your agent; let it call external tools')}</p>
      <div class="grid g2" style="gap:16px;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)">
        <div class="card" style="position:relative" id="hxCard">
          ${pin('keep', L('检测沿用现有探测', 'Detection reuses existing probes'), L('检测顺序对齐 runtime.py 的 runtime_readiness：先找可执行文件，再按 CLI 探测登录状态（Claude Code 读 auth status --json 的 loggedIn，Codex 用 login status，Antigravity 读模型目录遇 401 判为未登录，OpenCode 免探测）。状态文案沿用 AgentPicker：尚未安装 / 尚未登录 / 检查中。这里只把过程做成可见的动画。', 'Order follows runtime_readiness in runtime.py: find the executable, then probe sign-in per CLI. Status copy follows AgentPicker. The page only makes the process visible.'), 'right:10px;top:10px')}
          <div class="row between" style="margin-bottom:4px;padding-right:26px"><h3 style="margin:0">${L('助手引擎', 'Assistant engines')}</h3>
            <button class="btn sm ghost" data-act="hx-scan" ${S.ui.hxScanned ? '' : 'disabled'}>${I.refresh}${L('重新检测', 'Re-detect')}</button></div>
          <div class="hxsum dim">${S.ui.hxScanned
            ? L(`检测到 ${list.length - (counts.notInstalled || 0)} 个，${counts.ready || 0} 个就绪${counts.needsLogin ? `，${counts.needsLogin} 个需要登录` : ''}${counts.new ? `，${counts.new} 个尚未连接` : ''}`, `${list.length - (counts.notInstalled || 0)} detected, ${counts.ready || 0} ready${counts.needsLogin ? `, ${counts.needsLogin} need sign-in` : ''}${counts.new ? `, ${counts.new} not connected yet` : ''}`)
            : `<span class="hxspin" style="display:inline-block;vertical-align:-2px;margin-right:6px"></span>${L('正在检测本机的 CLI 与登录状态…', 'Detecting CLIs and sign-in state on this machine…')}`}</div>
          <div class="hxlist">${list.map(row).join('')}</div>
          <div class="dim" style="font-size:11.5px;margin-top:10px">${L('登录在各 CLI 自己的流程里完成，账号和凭据由 CLI 保存；OpenDirector 只读取登录状态。', 'Sign-in happens in each CLI’s own flow, which keeps the account and credentials; OpenDirector only reads the sign-in state.')}</div></div>
        <div class="col" style="gap:16px">
          <div class="card" style="position:relative">${pin('new', L('外部工具（MCP）', 'External tools (MCP)'), L('让助手调用外部 MCP 或 CLI，例如 Blender 做 3D 白模和相机路径，再作为结构控制或参考视频回到画布（清单 F2 第 4 条）。需要先定权限边界，标为规划中。', 'Let the assistant call MCP tools like Blender; permission model TBD.'), 'right:10px;top:10px')}
            <h3>${L('外部工具', 'External tools')}</h3>
            ${mcp.map(([a, b, k]) => `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">${I.plug}<div style="flex:1"><b style="font-weight:500">${a}</b><div class="dim" style="font-size:11.5px">${b}</div></div>${k === 'keep' ? `<span class="badge">${L('已有', 'Existing')}</span>` : `<span class="badge warn">${L('规划中', 'Planned')}</span>`}</div>`).join('')}
            <button class="btn sm" style="margin-top:10px" data-act="mcp-add">${I.plus}${L('添加 MCP 服务', 'Add MCP server')}</button><button class="btn sm ghost" style="margin-top:10px" data-act="mcp-ask">${I.eye}${L('看看授权请求长什么样', 'Preview a permission request')}</button></div>
          <div class="card"><h3>${L('在终端里使用', 'From the terminal')}</h3><div class="log" style="height:auto;white-space:pre-wrap">$ opendirector model list
$ opendirector video create --model fasth3-omni --duration 6.583333 …
$ opendirector video blockout …
# ${L('外部 agent 读取同一份 SKILL.md：', 'External agents read the same SKILL.md:')} science-explainer, motion-director …</div></div>
        </div></div>`;
    return {
      html, title: L('Agent 与集成', 'Agents & integrations'),
      after() { if (!S.ui.hxScanned) { clearTimeout(OD._hxT); OD._hxT = setTimeout(() => { S.ui.hxScanned = true; if (location.hash.startsWith('#/integrations')) OD.refresh(true); }, list.length * 380 + 500); } },
    };
  };
  OD.acts['hx-scan'] = () => { S.ui.hxScanned = false; OD.refresh(true); };
  OD.acts['hx-install'] = (el) => { const h = hx(el.dataset.id); OD.toast(L(`原型：打开 ${h.label} 的安装指南；装好后点「重新检测」`, `Prototype: opens the ${h.label} install guide; re-detect after installing`)); };

  /* ---------- 登录授权 / 首次连接 ---------- */
  const F = { id: null, step: 0, sub: '', fail: false };
  const steps = (h) => (status(h) === 'needsLogin' || F.login
    ? [L('运行登录命令', 'Run sign-in'), L('浏览器授权', 'Authorize in browser'), L('确认登录状态', 'Confirm sign-in'), L('首次连接', 'First connection')]
    : [L('首次连接', 'First connection')]);
  const term = (lines) => `<div class="hxterm"><div class="hxterm-bar"><i></i><i></i><i></i><span>${L('终端', 'Terminal')}</span></div><div class="hxterm-body">${lines.join('')}</div></div>`;
  const tl = (t, cls = '', delay = 0) => `<div class="tl ${cls}" style="animation-delay:${delay}ms">${t}</div>`;
  function body() {
    const h = hx(F.id);
    const ss = steps(h);
    const k = ss.length === 1 ? 3 : F.step;
    const head = `<div class="hxsteps">${ss.map((t, i) => { const n = ss.length === 1 ? 3 : i; return `<div class="hxstep ${n < k ? 'done' : n === k ? 'on' : ''}"><span>${n < k ? I.check : i + 1}</span>${t}</div>`; }).join('')}</div>`;
    let main = '';
    if (k === 0) {
      main = `<div class="dim" style="font-size:12.5px">${L(`检测到 ${h.label} 已安装，但还没有登录。登录用的是 ${h.label} 自己的命令，账号和凭据由它保存，OpenDirector 不经手。`, `${h.label} is installed but not signed in. Sign-in uses ${h.label}’s own command, which keeps the credentials; OpenDirector never handles them.`)}</div>
        ${term(F.sub === 'run'
          ? [tl(`<span class="pr">$</span> ${esc(h.login)}`, 'typed'), tl(L('正在打开浏览器完成登录…', 'Opening the browser to finish sign-in…'), 'dim', 900), tl(L('等待浏览器回调 <span class="hxspin"></span>', 'Waiting for the browser callback <span class="hxspin"></span>'), 'dim', 1500)]
          : [tl(`<span class="pr">$</span> ${esc(h.login)}<span class="caret"></span>`)])}
        <div class="row">${F.sub === 'run' ? `<span class="dim" style="font-size:12px">${L('浏览器窗口打开中…', 'Opening a browser window…')}</span>` : `<button class="btn primary" data-act="hx-run">${I.terminal}${L('在终端中运行', 'Run in terminal')}</button><button class="btn sm ghost" data-act="toast" data-msg="${L('已复制命令', 'Command copied')}">${L('复制命令', 'Copy command')}</button>`}</div>`;
    } else if (k === 1) {
      main = `<div class="hxbrowser"><div class="hxb-bar"><i></i><i></i><i></i><span class="hxb-url">${I.lock || ''}${L(`${h.label} 的登录页（示意）`, `${h.label} sign-in page (illustration)`)}</span></div>
        <div class="hxb-body">${F.sub === 'auth'
          ? `<div class="hxb-ok">${I.check}<b>${L('已授权', 'Authorized')}</b><div class="dim">${L('可以关闭此页，回到 OpenDirector', 'You can close this page and return to OpenDirector')}</div></div>`
          : F.fail ? `<div class="hxb-ok err">${I.warn}<b>${L('已取消授权', 'Authorization cancelled')}</b><div class="dim">${L(`${h.label} 仍为未登录状态；什么都没有改动`, `${h.label} is still signed out; nothing changed`)}</div></div>`
          : `<div class="hxb-card"><div class="hxb-logo">${I.agent}</div><b>${L(`登录 ${h.label}`, `Sign in to ${h.label}`)}</b>
            <div class="dim" style="font-size:12px;margin:4px 0 12px">${L(`${h.label} CLI 请求访问你的账号`, `${h.label} CLI is requesting access to your account`)}</div>
            <div class="hxb-acct"><span class="hxb-av"></span>${L('你的账号', 'Your account')}<span class="spacer"></span><span class="dim">${L('切换', 'Switch')}</span></div>
            <button class="btn primary hxb-go" data-act="hx-auth">${L('授权', 'Authorize')}</button><button class="btn sm ghost" data-act="hx-cancel">${L('取消', 'Cancel')}</button></div>`}</div></div>
        ${F.fail ? `<div class="row"><button class="btn" data-act="hx-retry">${I.refresh}${L('重新登录', 'Try again')}</button></div>` : `<div class="dim" style="font-size:11.5px">${L('原型：这是浏览器里的示意，不是真实登录页。', 'Prototype: an illustration of the browser step, not a real sign-in page.')}</div>`}`;
    } else if (k === 2) {
      main = `${term([tl(`<span class="pr">$</span> ${esc(h.login)}`), tl(L('✓ 登录成功', '✓ Successfully logged in'), 'ok'), tl(`<span class="pr od">OpenDirector</span> ${esc(h.probe && h.probe.includes(' ') ? h.probe : `${h.bin} …`)}`, 'od', 500), tl(h.id === 'claude' ? '{"loggedIn": true}' : L('已登录', 'Logged in'), 'ok', 1100)])}
        <div class="dim" style="font-size:12px">${L('OpenDirector 重新读取登录状态，不读取凭据本身。', 'OpenDirector re-reads the sign-in state, never the credentials.')}</div>`;
    } else {
      const items = [L(`启动 ${h.label}（${h.bin} ${h.ver}）`, `Start ${h.label} (${h.bin} ${h.ver})`), L('协议握手', 'Protocol handshake'), L('读取模型目录', 'Read the model catalog'), L('挂载 OpenDirector 工具与技能', 'Attach OpenDirector tools and skills'), L('发送一条测试消息', 'Send a test message')];
      const done = F.sub === 'done';
      main = `<div class="dim" style="font-size:12.5px">${F.login ? L('登录完成。第一次在 OpenDirector 里使用它，先做一次连接测试：', 'Signed in. First time in OpenDirector, so run a connection test:') : L(`${h.label} 已安装，但还没有在 OpenDirector 里用过。先做一次连接测试：`, `${h.label} is installed but has not been used in OpenDirector. Run a connection test first:`)}</div>
        <div class="col hxconn ${F.sub}" style="gap:8px">${items.map((t, i) => `<div class="row hxci" style="--d:${i * 520}ms"><span class="dot ${done ? 'ok' : ''}"></span>${t}</div>`).join('')}</div>
        ${done ? `<div class="callout ok">${I.check}<div>${L(`${h.label} 已就绪，技能、工具和工程状态与其他引擎相同。`, `${h.label} is ready, with the same skills, tools and project state as other engines.`)}<div class="row" style="margin-top:8px"><button class="btn sm primary" data-act="hx-use">${L(`设为当前引擎`, 'Use as current engine')}</button><button class="btn sm" data-act="close">${L('完成', 'Done')}</button></div></div></div>`
          : F.sub === 'conn' ? '' : `<div class="row"><button class="btn primary" data-act="hx-conn">${I.play}${L('开始连接测试', 'Start connection test')}</button></div>`}`;
    }
    return `<div class="col" style="gap:14px" id="hxBox">${head}${main}</div>`;
  }
  const paint = () => { const b = document.querySelector('#layer #hxBox'); if (b) b.outerHTML = body(); };
  const later = (fn, ms) => setTimeout(() => { if (document.querySelector('#layer #hxBox')) fn(); }, ms);
  OD.acts['hx-login'] = (el) => {
    if (OD.closePop) OD.closePop(true);
    const h = hx(el.dataset.id);
    F.id = h.id; F.login = status(h) === 'needsLogin'; F.step = F.login ? 0 : 3; F.sub = ''; F.fail = false;
    OD.modal(F.login ? L(`登录 ${h.label}`, `Sign in to ${h.label}`) : L(`连接 ${h.label}`, `Connect ${h.label}`), body());
  };
  OD.acts['hx-run'] = () => { F.sub = 'run'; paint(); later(() => { F.step = 1; F.sub = ''; paint(); }, 2600); };
  OD.acts['hx-auth'] = () => {
    const b = document.querySelector('#layer .hxb-go'); if (b) { b.disabled = true; b.innerHTML = `<span class="hxspin"></span>${L('授权中…', 'Authorizing…')}`; }
    later(() => { F.sub = 'auth'; paint(); later(() => { F.step = 2; F.sub = ''; paint(); later(() => { st()[F.id] = 'new'; F.step = 3; paint(); OD.refresh(true); }, 2200); }, 1300); }, 900);
  };
  OD.acts['hx-cancel'] = () => { F.fail = true; paint(); };
  OD.acts['hx-retry'] = () => { F.fail = false; F.step = 0; F.sub = ''; paint(); };
  OD.acts['hx-conn'] = () => { F.sub = 'conn'; paint(); later(() => { F.sub = 'done'; st()[F.id] = 'ready'; paint(); OD.refresh(true); }, 5 * 520 + 400); };
  OD.acts['hx-use'] = () => { const h = hx(F.id); OD.closeModal(); OD.acts.harness({ dataset: { v: h.label } }); };
  OD.pageReset.push(() => { S.ui.hx = {}; S.ui.hxScanned = false; });
})();
