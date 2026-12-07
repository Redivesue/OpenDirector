/* 把刚刚完成的「产品讲解动画」编排沉淀成一个 skill 草稿，交给用户审核。
   助手对话栏的快捷回复触发；沉淀过程逐步展示（回看记录 → 抽出槽位 → 去重 → 写 SKILL.md → 干跑校验 → 存草稿），
   最后给出审核卡：可查看 / 下载完整 SKILL.md、通过并启用、修改或放弃。草稿在审核通过前不会被助手使用。 */
(function () {
  const G = OD.G;
  const T = (zh, en) => ({ zh, en });
  const esc = G.esc;
  const SK = () => OD.SKILL_EXPLAINER;
  const lang = () => (ODState.lang === 'en' ? 'en' : 'zh');
  const DSTEPS = () => [
    { k: 'read', t: L('回看本次编排记录', 'Review the run record'), tool: L('编排记录 · 只读', 'run record · read-only'), n: 3 },
    { k: 'split', t: L('分开可复用的做法和这次的具体内容', 'Separate the reusable method from this run'), tool: L('对比 Brief 与产出', 'compare brief and outputs'), n: 4 },
    { k: 'dedupe', t: L('对照已有 skill，去掉重复', 'Check existing skills for overlap'), tool: 'motion-director · science-explainer', n: 3 },
    { k: 'write', t: L('写 SKILL.md', 'Write SKILL.md'), tool: 'skills/drafts/motion-product-explainer', n: 8 },
    { k: 'dry', t: L('用 3 句示例干跑校验（不生成）', 'Dry-run 3 example lines (no generation)'), tool: L('只读 · 不调用模型', 'read-only · no models'), n: 4 },
    { k: 'save', t: L('存为草稿，等你审核', 'Save as a draft for your review'), tool: L('未启用', 'not enabled'), n: 2 },
  ];

  /* SKILL.md 简单着色：标题、表格、frontmatter、清单、引用、行内代码 */
  const hl = (text) => text.split('\n').map((l) => {
    const e = esc(l).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    const c = /^#/.test(l) ? 'h' : /^\s*\|/.test(l) ? 't' : /^(---|name:|description:)/.test(l) ? 'f' : /^\s*- \[ \]/.test(l) ? 'k' : /^>/.test(l) ? 'q' : '';
    return `<div class="sl ${c}">${e || '&nbsp;'}</div>`;
  }).join('');
  const lines = () => SK().md(lang()).split('\n');

  function tick(p) {
    const b = G.B(p); const k = b.skill; if (!k || k.st !== 'run') return false;
    const s = DSTEPS()[k.i];
    k.sub += 1;
    if (k.sub >= s.n) {
      k.done.push(k.i); k.i += 1; k.sub = 0;
      if (k.i >= DSTEPS().length) {
        k.st = 'done'; k.secs = Math.max(1, Math.round((performance.now() - k.t0) / 1000));
        G.say(p, 'tool', T('skill 草稿已保存：motion-product-explainer v0.1（未启用，等你审核）', 'Skill draft saved: motion-product-explainer v0.1 (not enabled; awaiting your review)'));
      }
    }
    if (OD.route() === 'canvas' && G.proj() === p) OD.refresh(true);
    return k.st === 'run';
  }

  OD.skillReady = (b) => !!(b.mrun && b.mrun.st === 'done' && b.mrun.kind === 'explainer' && !b.skill);
  OD.acts['skill-distill'] = () => {
    const p = 'blank'; const b = G.B(p);
    if (!OD.skillReady(b)) { if (b.skill && b.skill.st === 'run') OD.toast(L('正在沉淀，请稍等', 'Already distilling')); return; }
    G.say(p, 'user', T('将刚刚的流程沉淀成一个供我审核的 skill', 'Turn that run into a skill for me to review'));
    b.skill = { i: 0, sub: 0, st: 'run', done: [], t0: performance.now(), decision: null };
    G.say(p, 'skill', T('沉淀 skill', 'Distil a skill'));
    OD.refresh();
    OD.loop(`skill-${p}`, 450, () => tick(p));
  };

  OD.skillMsg = (p) => {
    const b = G.B(p); const k = b.skill; const r = b.mrun; if (!k || !r) return '';
    const tt = (id) => { const n = id && G.byId(b, id); return n ? G.title(n) : ''; };
    const steps = OD.motionSteps ? OD.motionSteps(r) : 7;
    const ls = lines();
    const out = {
      read: `<div class="mp-metrics"><span>${L(`${steps} 步编排`, `${steps} steps`)}</span><span>${L('18 次工具调用', '18 tool calls')}</span><span>${L('1 处自检修正', '1 self-fix')}</span><span>${L('6 个素材', '6 assets')}</span><span>${L(`${r.dur} 秒成片`, `${r.dur} s film`)}</span></div>`,
      split: `<div class="sk-split"><div><b>${L('沉淀为做法', 'Keep as method')}</b>${[L('素材来源顺序和缺失时怎么办', 'Where each asset comes from, and what to do if missing'), L('先配音，再按配音时长编排', 'Voice first, then time beats to it'), L('4 拍版式，logo 全程露出', '4-beat layout, logo always on'), L('6 条验收清单', '6-item acceptance list'), L('交付说明格式', 'Delivery notes format')].slice(0, k.i > 1 ? 5 : Math.min(5, k.sub + 1)).map((t) => `<span>${t}</span>`).join('')}</div>
        <div><b>${L('换成槽位', 'Turn into slots')}</b>${[[tt(r.ids.host), L('主讲人', 'Presenter')], [tt(r.ids.prod), L('品牌名 · 卖点 ×3', 'Brand name · points ×3')], [tt(r.ids.logo), 'logo'], [L(`${r.dur} 秒`, `${r.dur} s`), L('时长', 'Length')], [tt(r.ids.vo), L('音色', 'Voice')]].filter((x) => x[0]).slice(0, k.i > 1 ? 5 : Math.min(5, k.sub + 1)).map(([a, s]) => `<span><i>${esc(a)}</i> → <em>${s}</em></span>`).join('')}</div></div>`,
      dedupe: `<div class="mp-beats">${[L('动效手法、节拍三态、逐帧检查 → 引用 motion-director，不重复写', 'Motion craft, beat states, frame checks → cite motion-director, do not repeat'), L('先配音、后定时长 → 与 science-explainer 一致', 'Voice before timing → consistent with science-explainer'), L('新增：素材复用规则、讲解 4 拍版式、音效对位、验收清单', 'New: asset reuse rules, 4-beat explainer layout, SFX sync, acceptance list')].slice(0, k.i > 2 ? 3 : k.sub).map((t) => `<span>${t}</span>`).join('')}</div>`,
      write: (() => { const n = k.i > 3 ? ls.length : Math.round((ls.length * k.sub) / DSTEPS()[3].n); const vis = ls.slice(Math.max(0, n - 12), n); return `<div class="sk-code ${k.i > 3 ? '' : 'typing'}">${hl(vis.join('\n'))}</div><span class="dim">${L(`${n} / ${ls.length} 行`, `${n} / ${ls.length} lines`)}</span>`; })(),
      dry: `<div class="sk-dry">${[[L('让角色卡「小导」当主讲人，做 20 秒讲解动画，带配音和音效', 'Have “Dao” present a 20 s explainer with voice and SFX'), 'ok', L('槽位全部命中，复用 3 个素材', 'All slots filled; 3 assets reused')], [L('用画布上的 logo 做 15 秒卖点动画，主讲人新生成', 'A 15 s points film with the canvas logo and a new presenter'), 'ok', L('走「主讲人缺失 → 本地生成 3 视图」分支', 'Takes the “no presenter → make 3 views” branch')], [L('给「产品介绍 · 咖啡机」做 30 秒讲解', 'A 30 s explainer for “Product notes · Coffee maker”'), 'ask', L('画布上没有这份产品介绍：按规则停下来问品牌名', 'Those notes are not on the canvas: stops to ask for the brand name, as written')]].slice(0, k.i > 4 ? 3 : k.sub).map(([q, st, t]) => `<div class="sk-dr"><span class="mp-ic ${st}">${st === 'ok' ? I.check : '?'}</span><div><div>“${q}”</div><div class="dim">${t}</div></div></div>`).join('')}</div>`,
      save: `<span class="mp-chip">skills/drafts/motion-product-explainer/</span><span class="dim">${L('未启用：审核通过前，助手不会用它', 'Not enabled: the assistant will not use it until you approve')}</span>`,
    };
    const stepsHtml = DSTEPS().map((s, i) => {
      const st = k.done.includes(i) ? 'done' : i === k.i && k.st === 'run' ? 'run' : 'wait';
      return `<div class="mp-step ${st}"><span class="mp-ic">${st === 'done' ? I.check : st === 'run' ? '<span class="hxspin"></span>' : i + 1}</span><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><b>${s.t}</b><code>${s.tool}</code></div>${st !== 'wait' ? `<div class="mp-out">${out[s.k]}</div>` : ''}</div></div>`;
    }).join('');
    const badge = k.decision === 'on' ? `<span class="badge ok">${L('已启用', 'Enabled')}</span>` : k.decision === 'off' ? `<span class="badge">${L('已放弃', 'Discarded')}</span>` : `<span class="badge warn">${L('待审核', 'Needs review')}</span>`;
    const card = k.st !== 'done' ? '' : `<div class="skc ${k.decision === 'off' ? 'off' : ''}">
      <div class="skc-head"><span class="skc-ic">${I.spark}</span><div style="flex:1;min-width:0"><div class="row" style="gap:6px"><b class="mono">${SK().name}</b><span class="badge">${SK().version} · ${L('草稿', 'draft')}</span>${badge}</div>
        <div class="dim" style="font-size:11.5px;margin-top:2px">${L('一句话做产品讲解动效：角色卡当主讲人，logo 和品牌名全程露出，卖点卡 + 本地配音音效，按配音时长编排，逐帧自检后出片。', 'One-line product explainer motion: a character card presents, logo and brand name stay on, point cards plus local voice and SFX, timed to the voice, frame-checked, rendered.')}</div></div></div>
      <div class="skc-meta">
        <span class="lb">${L('槽位', 'Slots')}</span><div class="mxe-uses">${[L('主讲人', 'Presenter'), L('品牌名', 'Brand name'), 'logo', L('卖点 ×3', 'Points ×3'), L('时长', 'Length'), L('音色', 'Voice')].map((x) => `<span>${x}</span>`).join('')}</div>
        <span class="lb">${L('文件', 'Files')}</span><div class="dim">SKILL.md · ${L(`${ls.length} 行`, `${ls.length} lines`)}　references/SKILL.en.md</div>
        <span class="lb">${L('依赖', 'Depends on')}</span><div class="dim">motion-director</div>
        <span class="lb">${L('来源', 'Source')}</span><div class="dim">${L(`本次编排 · ${steps} 步 · 1 处自检修正 · 沉淀用时 ${k.secs} 秒`, `this run · ${steps} steps · 1 self-fix · distilled in ${k.secs} s`)}</div>
      </div>
      <div class="sk-code preview">${hl(ls.slice(Math.max(0, ls.findIndex((l) => /^# /.test(l))), Math.max(0, ls.findIndex((l) => /^# /.test(l))) + 24).join('\n'))}</div>
      <div class="skc-rev"><b>${L('建议你重点看', 'Worth your attention')}</b>${[L('品牌名缺失时是停下来问，而不是编一个', 'A missing brand name makes it stop and ask, not invent one'), L('AI 生成的 logo 只作占位，并在交付说明里点名', 'An AI logo is only a placeholder and is named in the delivery notes'), L('-14 LUFS 和 0.6 秒收尾来自这一次实测，建议再用几支片子确认', '-14 LUFS and the 0.6 s tail come from this one run; confirm on a few more films')].map((t) => `<span>${t}</span>`).join('')}</div>
      ${k.decision === 'on' ? `<div class="callout ok" style="margin-top:8px">${I.check}<div>${L('已启用。在助手里说「讲解动画」或输入 /motion-product-explainer 就会用它；画布配方、CLI 和外部 agent 读同一份 SKILL.md。', 'Enabled. Say “explainer” in the assistant or type /motion-product-explainer; canvas recipes, the CLI and external agents read the same SKILL.md.')}</div></div>` : ''}
      <div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-act="skill-view">${I.eye || ''}${L('查看完整 SKILL.md', 'View full SKILL.md')}</button>${k.decision ? '' : `<button class="btn sm primary" data-act="skill-ok">${I.check}${L('通过并启用', 'Approve and enable')}</button><button class="btn sm" data-act="skill-edit">${L('我改一改', 'Let me edit')}</button><button class="btn sm ghost" data-act="skill-drop">${L('放弃', 'Discard')}</button>`}</div></div>`;
    return `<div class="mplan sk-run">
      <div class="mp-head">${I.spark}<b>${L('沉淀 skill · 从刚刚的编排', 'Distil a skill · from that run')}</b><span class="spacer"></span>${k.st === 'run' ? `<span class="badge info">${L(`第 ${k.i + 1}/${DSTEPS().length} 步`, `Step ${k.i + 1}/${DSTEPS().length}`)}</span>` : `<span class="badge ok">${L('草稿已生成', 'Draft ready')}</span>`}</div>
      <div class="mp-scope dim">${L('只读本次编排记录和画布，不调用生成模型，不改动任何节点；草稿审核通过前不会启用。', 'Reads only this run and the canvas; no generation models, no node changes; the draft stays off until you approve.')}</div>
      ${stepsHtml}${card}</div>`;
  };

  /* 审核卡上的操作 */
  const viewBody = (edit) => {
    const k = G.B('blank').skill; const text = (k && k.edited && k.edited[lang()]) || SK().md(lang());
    return `${edit ? `<textarea id="skEdit" class="sk-edit">${esc(text)}</textarea>` : `<div class="sk-code full">${hl(text)}</div>`}
      <div class="row" style="gap:6px;margin-top:10px"><span class="dim" style="flex:1;font-size:11.5px">skills/drafts/motion-product-explainer/SKILL.md</span>${edit ? `<button class="btn sm primary" data-act="skill-save">${L('保存修改', 'Save changes')}</button>` : `<button class="btn sm" data-act="skill-copy">${L('复制', 'Copy')}</button><button class="btn sm" data-act="skill-dl">${I.export}${L('下载 SKILL.md', 'Download SKILL.md')}</button>`}</div>`;
  };
  const open = (edit) => { const md = OD.modal(`${SK().name} · ${SK().version}${edit ? ` · ${L('编辑', 'edit')}` : ''}`, viewBody(edit)); if (md) md.style.width = 'min(860px, 94vw)'; };
  OD.acts['skill-view'] = () => open(false);
  OD.acts['skill-edit'] = () => open(true);
  OD.acts['skill-save'] = () => {
    const k = G.B('blank').skill; const ta = document.getElementById('skEdit'); if (!k || !ta) return;
    k.edited = { ...(k.edited || {}), [lang()]: ta.value };
    OD.closeModal(); OD.toast(L('已保存到草稿，仍待审核', 'Saved to the draft; still awaiting review')); OD.refresh(true);
  };
  const current = () => { const k = G.B('blank').skill; return (k && k.edited && k.edited[lang()]) || SK().md(lang()); };
  OD.acts['skill-copy'] = () => { try { navigator.clipboard.writeText(current()); OD.toast(L('已复制 SKILL.md', 'SKILL.md copied')); } catch (e) { OD.toast(L('复制失败，请手动选择文本', 'Copy failed; select the text manually')); } };
  OD.acts['skill-dl'] = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([current()], { type: 'text/markdown' })); a.download = 'SKILL.md';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  OD.acts['skill-ok'] = () => {
    const p = 'blank'; const k = G.B(p).skill; if (!k) return; k.decision = 'on';
    G.say(p, 'user', T('通过并启用', 'Approve and enable'));
    G.say(p, 'tool', T('已启用 skill：motion-product-explainer v0.1（助手、画布配方、CLI 共用）', 'Enabled skill: motion-product-explainer v0.1 (shared by assistant, canvas recipes and CLI)'));
    OD.refresh();
  };
  OD.acts['skill-drop'] = () => {
    const p = 'blank'; const k = G.B(p).skill; if (!k) return; k.decision = 'off';
    G.say(p, 'user', T('放弃这个草稿', 'Discard this draft'));
    G.say(p, 'bot', T('草稿已删除。刚才做出的节点和成片都不受影响。', 'Draft deleted. The nodes and the film from the run are untouched.'));
    OD.refresh();
  };
})();
