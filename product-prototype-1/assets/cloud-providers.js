/* 云端模型接入：按能力分「对话 / 图片 / 视频 / 音频」，每类有各自的接口格式（protocol）。
   结构对齐仓库 src/canvas/ModelSettings.tsx + ModelServiceForm.tsx：选类别 → 服务连接列表 → 添加服务（提供商 → 接口协议 → 地址 / Key → 模型）。
   提供商、地址、协议和预设模型取自 src/canvas/providerPresets.ts。纯前端模拟。 */
(function () {
  const S = ODState;
  const P = OD.pages;
  const pin = OD.pin;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  /* 类别：与 MODEL_KINDS 一致 */
  const KINDS = () => [
    { id: 'agent', name: L('对话 Agent', 'Chat agent'), short: L('对话', 'Chat'), icon: 'chat', use: L('助手「内置」引擎', 'Assistant · Built-in engine') },
    { id: 'image', name: L('图片生成', 'Image generation'), short: L('图片', 'Image'), icon: 'image', use: L('画布图片节点的模型菜单', 'Image node model menu') },
    { id: 'video', name: L('视频生成', 'Video generation'), short: L('视频', 'Video'), icon: 'video', use: L('画布视频节点的模型菜单', 'Video node model menu') },
    { id: 'audio', name: L('音频生成', 'Audio generation'), short: L('音频', 'Audio'), icon: 'audio', use: L('画布配音 / 音频节点的模型菜单', 'Voice / audio node model menu') },
  ];
  const kindOf = (id) => KINDS().find((k) => k.id === id);

  /* 每类可选的接口协议：与 ModelServiceForm.tsx 的 PROTOCOLS 一致；local 表示自部署（vLLM-Omni），在本地模型中心管理 */
  const PROTO = () => ({
    openai_agent: L('OpenAI 兼容接口（含 vLLM）', 'OpenAI-compatible API (including vLLM)'),
    openai_image: L('OpenAI 兼容接口（含 gpt-image、vLLM-Omni Z-Image-Turbo）', 'OpenAI-compatible API (including gpt-image and vLLM-Omni Z-Image-Turbo)'),
    volcengine: L('火山方舟 / Agent Plan', 'Volcengine Ark / Agent Plan'),
    segmentation: L('vLLM-Omni 分割接口（SAM 3）', 'vLLM-Omni segmentation API (SAM 3)'),
    videos: L('异步 /videos 接口（含 vLLM-Omni）', 'Async /videos API (including vLLM-Omni)'),
    minimax_video_v2: L('MiniMax 官方视频 V2', 'MiniMax official video V2'),
    kling_video: L('可灵官方视频接口', 'Kling official video API'),
    higgsfield_open: L('Higgsfield Open 接口', 'Higgsfield Open API'),
    bigmodel_video: L('智谱 BigModel 视频接口（CogVideoX-3）', 'Zhipu BigModel video API (CogVideoX-3)'),
    depth: L('vLLM-Omni 深度接口（Video Depth Anything、Depth Anything 3）', 'vLLM-Omni depth API (Video Depth Anything, Depth Anything 3)'),
    bodies: L('vLLM-Omni 三维人体接口（SAM 3D Body）', 'vLLM-Omni 3D body API (SAM 3D Body)'),
    tts: L('OpenAI 兼容语音合成（含 vLLM-Omni TTS）', 'OpenAI-compatible speech synthesis (including vLLM-Omni TTS)'),
    volcengine_audio: L('火山引擎语音 / Agent Plan', 'Volcengine Speech / Agent Plan'),
    music: L('vLLM-Omni 音乐生成（MiniMax Music 3、YuE2）', 'vLLM-Omni music generation (MiniMax Music 3, YuE2)'),
    score: L('vLLM-Omni 扒谱接口（SheetSage2）', 'vLLM-Omni transcription API (SheetSage2)'),
  });
  const PROTOCOLS = {
    agent: [['openai_agent']],
    image: [['openai_image'], ['volcengine'], ['segmentation', 'local']],
    video: [['videos', 'local'], ['minimax_video_v2'], ['kling_video'], ['higgsfield_open'], ['bigmodel_video'], ['volcengine'], ['segmentation', 'local'], ['depth', 'local'], ['bodies', 'local']],
    audio: [['tts'], ['volcengine_audio'], ['music', 'local'], ['score', 'local']],
  };

  /* 提供商预设（只列 connectionType: api 的；vLLM-Omni 自部署在本地模型中心）。同一家在不同类别是不同的预设、不同的地址和协议 */
  const ARK_NOTE = () => L('模型名以方舟控制台为准', 'names as listed in the Ark console');
  const PRESETS = () => [
    // 对话
    { id: 'minimax-agent', kind: 'agent', name: L('MiniMax（中国站）', 'MiniMax (China)'), mark: 'M', color: '#f2556b', url: 'https://api.minimax.cn/v1', proto: 'openai_agent', models: ['MiniMax-M4', 'MiniMax-M3.1-Flash'] },
    { id: 'minimax-agent-global', kind: 'agent', name: L('MiniMax（国际站）', 'MiniMax (Global)'), mark: 'M', color: '#f2556b', url: 'https://api.minimax.io/v1', proto: 'openai_agent', models: ['MiniMax-M4', 'MiniMax-M3.1-Flash'] },
    { id: 'zhipu', kind: 'agent', name: L('智谱 BigModel', 'Zhipu BigModel'), mark: 'Z', color: '#4f7cff', url: 'https://open.bigmodel.cn/api/paas/v4', proto: 'openai_agent', models: ['glm-5.3', 'glm-5.3-flash', 'glm-5.2'] },
    { id: 'deepseek', kind: 'agent', name: 'DeepSeek', mark: 'D', color: '#4d6bfe', url: 'https://api.deepseek.com/v1', proto: 'openai_agent', models: [], discover: true },
    { id: 'bailian-beijing', kind: 'agent', name: L('阿里云百炼（北京）', 'Alibaba Cloud Model Studio (Beijing)'), mark: 'Q', color: '#7a5af8', url: 'https://dashscope.aliyuncs.com/compatible-mode/v1', proto: 'openai_agent', models: ['qwen3.8-max'], tip: L('也可以填工作空间专属地址（*.cn-beijing.maas.aliyuncs.com）', 'A workspace URL (*.cn-beijing.maas.aliyuncs.com) also works') },
    { id: 'kimi', kind: 'agent', name: L('月之暗面 Kimi 开放平台', 'Moonshot Kimi Open Platform'), mark: 'K', color: '#9aa0ff', url: 'https://api.moonshot.cn/v1', proto: 'openai_agent', models: [], discover: true, tip: L('按 token 计费，Key 来自 platform.kimi.com', 'Token billing; key from platform.kimi.com') },
    { id: 'kimi-coding', kind: 'agent', name: L('月之暗面 Kimi Code 订阅', 'Moonshot Kimi Code subscription'), mark: 'K', color: '#9aa0ff', url: 'https://api.kimi.com/coding/v1', proto: 'openai_agent', models: [], discover: true, tip: L('订阅额度，和开放平台是两把不同的 Key', 'Subscription quota; a different key from the open platform') },
    { id: 'atlascloud', kind: 'agent', name: 'Atlas Cloud', mark: 'AC', color: '#46b3a6', url: 'https://api.atlascloud.ai/v1', proto: 'openai_agent', models: [], discover: true },
    // 图片
    { id: 'minimax-image', kind: 'image', name: L('MiniMax 官方图片', 'MiniMax Official Images'), mark: 'M', color: '#f2556b', url: 'https://api.minimax.cn/v1', proto: 'openai_image', models: ['MiniMax-H3-Image', 'MiniMax-H3-Image-Highspeed'] },
    { id: 'bigmodel', kind: 'image', name: L('智谱 BigModel', 'Zhipu BigModel'), mark: 'Z', color: '#4f7cff', url: 'https://open.bigmodel.cn/api/paas/v4', proto: 'openai_image', models: ['glm-image'] },
    { id: 'moss', kind: 'image', name: L('MOSS 开放平台', 'MOSS Open Platform'), mark: 'MO', color: '#8a7cf0', url: 'https://api.mosi.cn/v1', proto: 'openai_image', models: ['moss-image-sft-1.0', 'moss-image-base-1.0'], tip: L('和本地 MOSS-Image-SFT 同一家，本机跑不动时可以切过来', 'Same family as local MOSS-Image-SFT') },
    { id: 'ark', kind: 'image', name: L('火山方舟 / Agent Plan', 'Volcano Ark / Agent Plan'), mark: 'A', color: '#3aa0ff', url: 'https://ark.cn-beijing.volces.com/api/plan/v3', proto: 'volcengine', models: [1, 2, 3], hide: true },
    // 视频
    { id: 'minimax-video', kind: 'video', name: L('MiniMax 官方视频', 'MiniMax official video'), mark: 'M', color: '#f2556b', url: 'https://api.minimax.cn/v2', proto: 'minimax_video_v2', models: ['MiniMax-H3', 'MiniMax-H3-Highspeed', 'MiniMax-H3-Lite', 'MiniMax-H3-Max'] },
    { id: 'kling-video', kind: 'video', name: L('可灵官方视频', 'Kling official video'), mark: 'K', color: '#57c785', url: 'https://api-beijing.klingai.com', proto: 'kling_video', models: ['kling-4.0', 'kling-4.0-flash'] },
    { id: 'bigmodel-video', kind: 'video', name: L('智谱 BigModel 视频', 'Zhipu BigModel video'), mark: 'Z', color: '#4f7cff', url: 'https://open.bigmodel.cn/api/paas/v4', proto: 'bigmodel_video', models: ['cogvideox-3'] },
    { id: 'higgsfield-open', kind: 'video', name: 'Higgsfield Open', mark: 'H', color: '#e0a646', url: 'https://api.higgsfield.ai', proto: 'higgsfield_open', models: ['sand/magi-2'], keyHint: 'KEY_ID:KEY_SECRET', tip: L('文生视频 / 首尾帧 / 图片、视频和音频参考', 'Text-to-video / first-last frames / image, video and audio references') },
    { id: 'ark', kind: 'video', name: L('火山方舟 / Agent Plan', 'Volcano Ark / Agent Plan'), mark: 'A', color: '#3aa0ff', url: 'https://ark.cn-beijing.volces.com/api/plan/v3', proto: 'volcengine', models: [1, 2, 3, 4, 5], hide: true },
    // 音频
    { id: 'minimax-speech', kind: 'audio', name: L('MiniMax 官方语音', 'MiniMax Official Speech'), mark: 'M', color: '#f2556b', url: 'https://api.minimax.cn/v1', proto: 'tts', models: ['speech-2.8-hd', 'speech-2.8-turbo'] },
    { id: 'zhipu', kind: 'audio', name: L('智谱 BigModel', 'Zhipu BigModel'), mark: 'Z', color: '#4f7cff', url: 'https://open.bigmodel.cn/api/paas/v4', proto: 'tts', models: ['glm-tts'] },
    { id: 'moss', kind: 'audio', name: L('MOSS 开放平台', 'MOSS Open Platform'), mark: 'MO', color: '#8a7cf0', url: 'https://api.mosi.cn/v1', proto: 'tts', models: ['moss-tts-1.5-flash', 'moss-tts-1.0-pro'] },
    { id: 'ark', kind: 'audio', name: L('火山方舟 / Agent Plan', 'Volcano Ark / Agent Plan'), mark: 'A', color: '#3aa0ff', url: 'https://ark.cn-beijing.volces.com/api/plan/v3', proto: 'volcengine_audio', models: [1], hide: true },
    { id: 'ark-content', kind: 'audio', name: L('火山方舟 / 内容生成', 'Volcano Ark / Content Generation'), mark: 'A', color: '#3aa0ff', url: 'https://ark.cn-beijing.volces.com/api/v3', proto: 'volcengine_audio', models: [1], hide: true, storage: true },
  ];
  /* 每类都有一个「OpenAI 兼容（自定义）」入口：自己选协议、填地址和 Model ID */
  const CUSTOM = (kind) => ({ id: 'custom', kind, name: L('自定义 API', 'Custom API'), mark: '{ }', color: '#9a9aa3', url: 'https://api.openai.com/v1', proto: PROTOCOLS[kind].find((x) => !x[1])[0], models: [], custom: true });
  /* 代码里「OpenAI 兼容」自定义预设只覆盖对话、图片、音频；视频的通用 /videos 接口属于自部署 */
  const presetsOf = (kind) => [...PRESETS().filter((p) => p.kind === kind), ...(kind === 'video' ? [] : [CUSTOM(kind)])];
  const preset = (kind, id) => presetsOf(kind).find((p) => p.id === id);

  /* 状态：S.ui.cloud = { [serviceId]: { kind, pid, proto, url, models:[{pid, kind, id, raw, j}] } }
     （agent-picker.js 读其中 kind === 'agent' 的模型） */
  const conn = () => (S.ui.cloud = S.ui.cloud || {});
  const services = (kind) => Object.entries(conn()).filter(([, s]) => !kind || s.kind === kind);
  const nameOf = (m) => {
    const p = preset(m.kind, m.pid);
    if (!p || p.custom) return m.raw || L('自定义模型', 'Custom model');
    if (!m.raw) return `${p.name} · ${L('账号默认模型', 'account default model')}`;
    return p.hide ? `${p.name} · ${kindOf(m.kind).short} ${m.j + 1}` : m.raw;
  };
  OD.cloudName = nameOf;
  const host = (u) => { try { return new URL(u).host; } catch (e) { return u; } };
  OD.cloudCount = () => services().length;

  /* ---------- 页面 #/cloud：API 接入 ---------- */
  const cur = () => S.ui.cloudKind || 'video';
  const sidOf = (kind, pid) => `${kind}:${pid}`;
  const modelPreview = (p) => (p.hide ? L(`${p.models.length} 个模型 · ${ARK_NOTE()}`, `${p.models.length} models · ${ARK_NOTE()}`) : p.custom ? L('任意 OpenAI 兼容服务，自己填地址和 Model ID', 'Any OpenAI-compatible service; enter the URL and model ID') : p.discover && !p.models.length ? L('测试时读取账号可用的模型', 'Models are read from your account') : p.models.join(' · '));
  function provRow(p) {
    const s = p.custom ? null : conn()[sidOf(p.kind, p.id)];
    const n = s ? s.models.length : 0;
    return `<div class="aprov ${s ? 'on' : ''} ${p.custom ? 'custom' : ''}">
      <span class="cmark" style="background:${p.color}22;color:${p.color}">${p.mark}</span>
      <div class="aprov-main"><div class="row" style="gap:8px"><b>${p.name}</b>${s ? `<span class="aprov-ok"><span class="dot ok"></span>${L(`已接入 · ${n} 个模型`, `Connected · ${n} model${n === 1 ? '' : 's'}`)}</span>` : ''}</div>
        <div class="aprov-sub">${s ? s.models.map((m) => esc(nameOf(m))).join(' · ') : modelPreview(p)}</div></div>
      <span class="aprov-proto" title="${L('接口协议', 'API protocol')}">${PROTO()[p.proto].replace(/（.*）|\s\(.*\)/, '')}</span>
      ${s ? `<button class="btn sm" data-act="cloud-edit" data-sid="${sidOf(p.kind, p.id)}">${L('管理', 'Manage')}</button>` : `<button class="btn sm ${p.custom ? '' : 'primary'}" data-act="cloud-add" data-k="${p.kind}" data-p="${p.id}">${p.custom ? I.plus + L('添加', 'Add') : L('接入', 'Connect')}</button>`}</div>`;
  }
  function customRow([sid, s]) {
    return `<div class="aprov on"><span class="cmark" style="background:#9a9aa322;color:#9a9aa3">{ }</span>
      <div class="aprov-main"><div class="row" style="gap:8px"><b>${esc(host(s.url))}</b><span class="aprov-ok"><span class="dot ok"></span>${L('自定义', 'Custom')}</span></div><div class="aprov-sub">${s.models.map((m) => esc(nameOf(m))).join(' · ')}</div></div>
      <span class="aprov-proto">${PROTO()[s.proto].replace(/（.*）|\s\(.*\)/, '')}</span>
      <button class="btn sm" data-act="cloud-edit" data-sid="${sid}">${L('管理', 'Manage')}</button></div>`;
  }
  P.cloud = function () {
    const k = kindOf(cur());
    const list = presetsOf(k.id);
    const customs = services(k.id).filter(([, s]) => s.pid === 'custom');
    const local = PROTOCOLS[k.id].filter((x) => x[1]).map(([id]) => PROTO()[id].replace(/（.*）|\s\(.*\)/, '').replace(/^vLLM-Omni /, ''));
    const html = `
      <div class="apage">
      <div class="ahead" style="position:relative">
        <div><h2 style="margin:0">${L('API 接入', 'API access')}</h2>
          <div class="dim" style="font-size:12.5px;margin-top:4px">${L('用提供商的 API Key 接入模型，按提供商价格计费。Key 只保存在本机，不写进工程文件。', 'Connect models with a provider API key, billed by the provider. Keys stay on this computer, never in project files.')}</div></div>
        ${pin('keep', L('按能力分类，沿用现有「模型接入」', 'By capability, as in Model access'), L('和代码一致：先选对话 / 图片 / 视频 / 音频，每类有自己的提供商预设（providerPresets.ts）和接口协议（ModelServiceForm.tsx 的 PROTOCOLS）。同一家在不同能力下地址和协议不同，比如 MiniMax 视频走 /v2 官方视频 V2，图片和语音走 /v1 OpenAI 兼容接口。每行右侧标出接口协议。', 'As in code: pick chat / image / video / audio; each has its own presets (providerPresets.ts) and protocols (PROTOCOLS in ModelServiceForm.tsx). One vendor can use different URLs and protocols per capability; each row shows its protocol.'), 'right:0;top:0')}
      </div>
      <div class="atabs">${KINDS().map((x) => { const n = services(x.id).length; return `<button class="atab ${x.id === k.id ? 'on' : ''}" data-act="cloud-kindtab" data-k="${x.id}">${I[x.icon]}${x.short}${n ? `<span class="atab-n">${n}</span>` : ''}</button>`; }).join('')}</div>
      <div class="dim" style="font-size:12px;margin:14px 2px 8px">${L(`${k.name}：接入后出现在${k.use}`, `${k.name}: shows up in the ${k.use}`)}</div>
      <div class="alist">${list.filter((p) => !p.custom).map(provRow).join('')}${customs.map(customRow).join('')}${list.filter((p) => p.custom).map(provRow).join('')}</div>
      ${local.length ? `<div class="alocal">${I.chip}<span>${L(`自部署的 vLLM-Omni 服务（${local.join('、')}）在`, `Self-hosted vLLM-Omni services (${local.join(', ')}) live in `)}<a href="#/models">${L('本地模型中心', 'Local models')}</a>${L('管理，启动后自动登记。', ' and register automatically once started.')}</span></div>` : ''}
      </div>`;
    return { html };
  };
  OD.acts['cloud-kindtab'] = (el) => { S.ui.cloudKind = el.dataset.k; OD.refresh(true); };

  /* ---------- 接入 / 管理（字段顺序同 ModelServiceForm：协议 → Key → 模型 → 高级连接设置） ---------- */
  const form = { kind: null, pid: null, proto: null, url: '', sel: {}, sid: null, custom: '', adv: false };
  function sameHost() {
    if (form.sid || form.reused) return null;
    return services().find(([, s]) => s.url === form.url && s.kind !== form.kind) || null;
  }
  function modalBody() {
    const k = kindOf(form.kind);
    const p = preset(form.kind, form.pid);
    const reuse = sameHost();
    const ms = p.models;
    const free = p.custom || (p.discover && !ms.length);
    const adv = form.adv || p.custom;
    return `<div class="col" style="gap:14px" id="cloudBox">
      <div class="row" style="gap:10px;margin-top:-4px"><span class="cmark" style="background:${p.color}22;color:${p.color}">${p.mark}</span><div><b>${p.custom && form.sid ? esc(host(form.url)) : p.name}</b><div class="dim" style="font-size:12px">${k.name}${p.tip ? ' · ' + p.tip : ''}</div></div></div>
      ${reuse ? `<div class="callout info">${I.link}<div>${L(`${host(reuse[1].url)} 已在「${kindOf(reuse[1].kind).short}」里接入过。`, `${host(reuse[1].url)} is already connected under ${kindOf(reuse[1].kind).short}. `)}<a data-act="cloud-reuse">${L('复用这把 Key', 'Reuse that key')}</a></div></div>` : ''}
      ${p.custom ? `<div><span class="label">${L('接口协议', 'API protocol')}</span><select class="input" id="cloudProto">${PROTOCOLS[form.kind].filter((x) => !x[1]).map(([id]) => `<option value="${id}" ${id === form.proto ? 'selected' : ''}>${PROTO()[id]}</option>`).join('')}</select></div>` : ''}
      <div><span class="label">API Key</span><input class="input" id="cloudKey" type="password" placeholder="${p.keyHint ? L(`填写 Higgsfield Open 的 ${p.keyHint}`, `Enter ${p.keyHint} from Higgsfield Open`) : L('粘贴提供商控制台里的 API Key', 'Paste the API key from the provider console')}" value="${form.sid || form.reused ? '••••••••••••' : ''}"></div>
      ${p.storage ? `<div><span class="label">${L('对象存储（TOS）', 'Object storage (TOS)')} <span class="dim" style="font-weight:400">· ${L('参考素材要先上传到 TOS', 'references are uploaded to TOS first')}</span></span><div class="grid g2"><input class="input" placeholder="${L('存储桶', 'Bucket')}"><input class="input" type="password" placeholder="AK / SK"></div></div>` : ''}
      <div><span class="label">${L('模型', 'Models')}${p.hide ? `<span class="dim" style="font-weight:400"> · ${ARK_NOTE()}</span>` : ''}</span>
        ${free
          ? `<input class="input" id="cloudModel" placeholder="${p.custom ? L('Model ID，例如 gpt-image-2', 'Model ID, e.g. gpt-image-2') : L('留空则测试时读取账号可用的模型', 'Leave empty to read models from your account')}" value="${esc(form.custom)}">`
          : `<div class="amodels">${ms.map((m, j) => { const on = form.sel[j]; return `<label class="ckind ${on ? 'on' : ''}" data-act="cloud-msel" data-j="${j}"><span class="ck">${on ? I.check : ''}</span>${esc(p.hide ? `${k.short} ${j + 1}` : m)}</label>`; }).join('')}</div>`}</div>
      <div class="aadv">
        <button class="aadv-h" data-act="cloud-adv">${L('高级连接设置', 'Advanced connection')}<span class="dim">${adv ? '' : esc(form.url)}</span><span class="aadv-c">${adv ? '▴' : '▾'}</span></button>
        ${adv ? `<div class="col" style="gap:10px;padding:10px 0 2px">
          ${p.custom ? '' : `<div><span class="label">${L('接口协议', 'API protocol')}</span><div class="input" style="display:flex;align-items:center;color:var(--text-2)">${PROTO()[form.proto]}</div></div>`}
          <div><span class="label">${L('服务地址（Base URL）', 'Service URL (Base URL)')}</span><input class="input" id="cloudUrl" value="${esc(form.url)}" ${p.custom || p.id === 'bailian-beijing' ? '' : 'readonly'}></div></div>` : ''}
      </div>
      <div class="row"><button class="btn primary" data-act="cloud-test">${I.check}${form.sid ? L('重新检测并保存', 'Re-check & save') : L('测试并保存', 'Test & save')}</button>
        <button class="btn sm ghost" data-act="cloud-test" data-fail="1">${L('模拟 Key 无效', 'Simulate a bad key')}</button><span style="flex:1"></span>
        ${form.sid ? `<button class="btn sm ghost" data-act="cloud-remove">${L('移除', 'Remove')}</button>` : ''}</div>
      <div id="cloudRun"></div></div>`;
  }
  const repaint = () => {
    const u = document.querySelector('#layer #cloudUrl'); if (u) form.url = u.value;
    const m = document.querySelector('#layer #cloudModel'); if (m) form.custom = m.value;
    const pr = document.querySelector('#layer #cloudProto'); if (pr) form.proto = pr.value;
    const b = document.querySelector('#layer #cloudBox'); if (b) b.outerHTML = modalBody();
  };
  function choose(pid) {
    const p = preset(form.kind, pid);
    form.pid = p.id; form.proto = p.proto; form.url = p.url; form.custom = ''; form.reused = false; form.adv = false;
    form.sel = {}; p.models.forEach((_, j) => { form.sel[j] = true; });
  }
  OD.acts['cloud-add'] = (el) => {
    form.kind = el.dataset.k; form.sid = null;
    choose(el.dataset.p || presetsOf(form.kind)[0].id);
    const p = preset(form.kind, form.pid);
    OD.modal(p.custom ? L('添加自定义 API', 'Add a custom API') : L(`接入 ${p.name}`, `Connect ${p.name}`), modalBody());
  };
  OD.acts['cloud-edit'] = (el) => {
    const s = conn()[el.dataset.sid]; if (!s) return;
    form.kind = s.kind; form.sid = el.dataset.sid; form.pid = s.pid; form.proto = s.proto; form.url = s.url; form.reused = false; form.adv = false;
    form.sel = {}; s.models.forEach((m) => { form.sel[m.j] = true; }); form.custom = preset(s.kind, s.pid).custom && s.models[0] ? s.models[0].raw || '' : '';
    OD.modal(L('管理接入', 'Manage connection'), modalBody());
  };
  OD.acts['cloud-adv'] = () => { repaint(); form.adv = !form.adv; repaint(); };
  OD.acts['cloud-msel'] = (el) => { form.sel[el.dataset.j] = !form.sel[el.dataset.j]; repaint(); };
  OD.acts['cloud-reuse'] = () => { repaint(); form.reused = true; repaint(); OD.toast(L('已复用已保存连接的 Key', 'Reusing the saved key')); };
  OD.acts['cloud-test'] = (el) => {
    const p = preset(form.kind, form.pid);
    const box = document.querySelector('#layer #cloudRun'); if (!box) return;
    const key = document.querySelector('#layer #cloudKey');
    const pe = document.querySelector('#layer #cloudProto'); if (pe) form.proto = pe.value;
    const u = document.querySelector('#layer #cloudUrl'); if (u) form.url = u.value.trim();
    const mi = document.querySelector('#layer #cloudModel'); if (mi) form.custom = mi.value.trim();
    const picked = p.custom || (p.discover && !p.models.length) ? (form.custom || (p.discover ? 'auto' : '')) : p.models.filter((_, j) => form.sel[j]).length;
    if (!picked) { box.innerHTML = `<div class="callout warn">${I.warn}<div>${p.custom ? L('请填写 Model ID', 'Enter a model ID') : L('至少选一个模型', 'Pick at least one model')}</div></div>`; return; }
    if (key && !key.value.trim()) { box.innerHTML = `<div class="callout warn">${I.warn}<div>${L('请先填写 API Key', 'Enter the API key first')}</div></div>`; key.focus(); return; }
    const fail = !!el.dataset.fail;
    const steps = [L('校验 API Key', 'Verify API key'), L('读取账号可用的模型', 'List models available to this key'), form.kind === 'video' ? L('探测能力（视频模式、时长、参考数量）', 'Probe capabilities (video modes, duration, references)') : form.kind === 'agent' ? L('探测能力（工具调用、上下文长度）', 'Probe capabilities (tool calls, context length)') : L('探测能力（尺寸、参考数量）', 'Probe capabilities (sizes, references)'), L('保存到「模型接入」', 'Save to Model access')];
    box.innerHTML = `<div class="col" style="gap:8px" id="crp">${steps.map((t) => `<div class="row"><span class="dot"></span>${t}</div>`).join('')}</div>`;
    let i = 0;
    const t = setInterval(() => {
      const rows = box.querySelectorAll('#crp .row'); if (!rows.length) { clearInterval(t); return; }
      if (fail && i === 1) {
        clearInterval(t); rows[0].querySelector('.dot').className = 'dot err';
        box.insertAdjacentHTML('beforeend', `<div class="callout err">${I.warn}<div>${L('401：API Key 无效或已过期。没有保存任何配置，原有服务不受影响。', '401: the API key is invalid or expired. Nothing was saved; existing services are unchanged.')}</div></div>`);
        return;
      }
      if (i > 0) rows[i - 1].querySelector('.dot').className = 'dot ok';
      if (i < rows.length) { rows[i].querySelector('.dot').className = 'dot run'; i += 1; return; }
      clearInterval(t);
      const sid = form.sid || (p.custom ? `${form.kind}:custom:${Date.now().toString(36)}` : sidOf(form.kind, p.id));
      const raw = p.custom || (p.discover && !p.models.length)
        ? [form.custom || null]
        : p.models.map((m, j) => (form.sel[j] ? [m, j] : null)).filter(Boolean);
      const models = raw.map((x, n) => (Array.isArray(x) ? { pid: p.id, kind: form.kind, id: `${sid}:${x[1]}`, raw: x[0], j: x[1] } : { pid: p.id, kind: form.kind, id: `${sid}:${n}`, raw: x, j: n }));
      conn()[sid] = { kind: form.kind, pid: p.id, proto: form.proto, url: form.url, models };
      form.sid = sid;
      const k = kindOf(form.kind);
      box.insertAdjacentHTML('beforeend', `<div class="callout ok">${I.check}<div>${L(`已保存 ${models.length} 个模型，现在可以在${k.use}里选。`, `Saved ${models.length} model${models.length === 1 ? '' : 's'}; pick ${models.length === 1 ? 'it' : 'them'} in the ${k.use}.`)}
        <div class="row" style="margin-top:8px">${form.kind === 'agent' ? '' : `<a class="btn sm primary" data-act="go" data-href="#/canvas/blank">${L('去空白画布试试', 'Try it on a blank canvas')}</a>`}<button class="btn sm" data-act="close">${L('完成', 'Done')}</button></div></div></div>`);
      OD.refresh(true);
    }, 450);
  };
  OD.acts['cloud-remove'] = () => {
    const sid = form.sid; delete conn()[sid];
    const cp = S.ui.cv && S.ui.cv.comp;
    if (cp && cp.model) Object.keys(cp.model).forEach((k) => { if (String(cp.model[k]).startsWith(`cloud:${sid}:`)) cp.model[k] = { video: 'fasth3', image: 'moss-image', voice: 'moss-tts', music: 'music3' }[k]; });
    OD.closeModal(); OD.toast(L('已移除；用它生成过的素材和历史记录都保留', 'Removed; assets and history it produced are kept')); OD.refresh();
  };

  /* ---------- 接入后的模型并进画布的模型菜单 ---------- */
  const baseModels = OD.MODELS;
  OD.MODELS = () => {
    const m = baseModels();
    const map = { image: 'image', video: 'video', audio: 'voice' };
    services().forEach(([, s]) => {
      const k = map[s.kind]; if (!k) return;
      const p = preset(s.kind, s.pid);
      s.models.forEach((x) => m[k].push({ id: `cloud:${x.id}`, name: nameOf(x), sub: L(`${p.name} · 按量计费`, `${p.name} · billed per use`), st: 'cloud' }));
    });
    return m;
  };

  /* 旧链接 #/models/cloud 跳到新页 */
  const baseModelsPage = P.models;
  P.models = function (rest) {
    if (rest[0] === 'cloud') { setTimeout(() => { location.replace('#/cloud'); }, 0); return P.cloud(); }
    return baseModelsPage(rest);
  };
  OD.pageReset.push(() => { S.ui.cloud = {}; S.ui.cloudKind = 'video'; });
})();
