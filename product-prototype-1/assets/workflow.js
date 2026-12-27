/* Prototype only. The canvas and assistant edit the same in-memory nodes.
   Template copy is assembled locally; no generation service is invoked. */
(function () {
  const G = OD.G, S = ODState, A = OD.acts;
  const T = (zh, en) => ({ zh, en });
  const tx = value => typeof value === 'string' ? value : value?.[S.lang] || '';
  const safe = v => G.esc(tx(v));
  const current = () => G.B('blank');
  const film = b => OD.homeState().films.find(f => f.board === b);
  const role = (b, k) => b.nodes.find(n => n.role === k);
  const msg = (text, k = 'bot') => G.say('blank', k, text);
  const button = (act, name, icon = '', cls = '') => `<button class="btn sm ${cls}" data-act="wf-${act}">${icon}${name}</button>`;
  const labels = {
    asset: T('参考素材', 'Reference'), brief: T('创意简报', 'Creative brief'),
    script: T('脚本', 'Script'), shots: T('分镜表', 'Storyboard'), track: T('时间线草案', 'Timeline draft'),
  };
  const spec = {
    ad: {
      subject: T('山野冷萃', 'Alpine Cold Brew'), detail: T('低糖不苦', 'Low sugar, smooth finish'),
      asset: T('商品素材', 'Product reference'),
      ask: T('先告诉我产品名和一个卖点，例如「山野冷萃，低糖不苦」。', 'Tell me the product and one selling point. Try “Alpine Cold Brew, low sugar, smooth finish”.'),
      input: T('产品名、卖点，或想修改的镜头…', 'Product, selling point, or a shot to revise…'),
      times: [0, 3, 10, 15],
      beats: [T('抓住注意力', 'Hook'), T('展示卖点', 'Benefit'), T('品牌落版', 'Brand reveal')],
    },
    travel: {
      subject: T('海岸公路', 'The coastal road'), detail: T('夏日自驾，看海风吹过小镇', 'Summer drive through a breezy seaside town'),
      asset: T('风景参考', 'Location reference'),
      ask: T('想带大家去哪里？告诉我地点和一个难忘的瞬间，例如「海岸公路，夏日自驾」。', 'Where are we going? Give me a place and a memory, like “The coastal road, a summer drive”.'),
      input: T('目的地、沿途故事，或想修改的镜头…', 'Destination, memory, or a shot to revise…'),
      times: [0, 6, 20, 30],
      beats: [T('抵达', 'Arrival'), T('沿途见闻', 'On the road'), T('告别', 'Farewell')],
    },
    story: {
      subject: T('守灯人', 'The lighthouse keeper'), detail: T('收到一封来自明天的信', 'Finds a letter from tomorrow'),
      asset: T('氛围参考', 'Mood reference'),
      ask: T('主角是谁，遇到了什么？例如「守灯人，收到一封来自明天的信」。', 'Who is the hero and what happens to them? Try “The lighthouse keeper, finds a letter from tomorrow”.'),
      input: T('主角、故事转折，或想修改的镜头…', 'Hero, plot twist, or a shot to revise…'),
      times: [0, 10, 32, 45],
      beats: [T('开场', 'Opening'), T('转折', 'Twist'), T('悬念', 'Cliffhanger')],
    },
  };
  function outline(kind, subject, detail) {
    const z = subject.zh, e = subject.en, d = detail.zh, a = detail.en;
    if (kind === 'travel') return {
      script: T(`这一站，${z}。\n${d}。\n下次，换你带路。`, `Next stop, ${e}.\n${a}.\nNext time, you lead.`),
      shots: [T(`远景揭开${z}的全貌`, `Wide view of ${e}`), T(`主观跟拍 · ${d}`, `POV tracking shot · ${a}`), T(`回望${z}，画面渐暗`, `Look back at ${e} and fade`)],
    };
    if (kind === 'story') return {
      script: T(`${z}又走上那条熟悉的路。\n${d}。\n身后传来脚步声。`, `${e} takes a familiar path.\n${a}.\nFootsteps approach.`),
      shots: [T(`背后跟拍${z}`, `Follow ${e} from behind`), T(`缓慢推近 · ${d}`, `Slow push in · ${a}`), T('主角突然转头，切黑', 'The hero turns. Cut to black.')],
    };
    const product = z === e ? z : z + '\n' + e;
    if (/(?:气泡水|苏打水|可乐|sparkling water|soda)\s*$/im.test(product)) {
      const lime = /青柠|lime/i.test(d);
      const fruit = lime ? T('青柠', 'lime') : T('气泡', 'bubble');
      return {
        script: T(`嘶——听，夏天开了。\n${d}。\n${z}，一口入夏。`, `Psst. Summer just opened.\n${a}.\n${e}. A sip of summer.`),
        shots: [
          T('开罐声响起，定格一颗升起的气泡', 'A can hisses open. Freeze one rising bubble.'),
          T(`穿过气泡，登上${fruit.zh}小岛 · ${d}`, `Dive into a tiny ${fruit.en} island · ${a}`),
          T(`小岛化为${z}罐身图案`, `The island shrinks into the ${e} label`),
        ],
      };
    }
    // Prefer specific non-drink matches (e.g. a coffee maker or waterproof shoes).
    const scenes = [
      [/耳机|音箱|head(?:phones?|sets?)|earbuds?|speaker/i,
        T('静下来，听见更多。', 'Hear the difference.'),
        T(`特写 · ${z}的声学结构`, `Macro · ${e} in detail`),
        T('随节拍切换使用场景', 'Cut to the beat')],
      [/手机|电脑|相机|手表|咖啡机|智能|数码|机器人|laptop|phone|camera|watch|machine|robot/i,
        T('轻轻一触，精彩开启。', 'One touch to begin.'),
        T(`侧光扫过${z}的机身`, `Light sweeps over ${e}`),
        T('特写操作过程', 'Show it in action')],
      [/服装|衬衫|外套|夹克|鞋|裙|裤|背包|sneaker|shirt|jacket|dress|shoe|bag/i,
        T('风格，藏在每一个细节里。', 'Style in every detail.'),
        T(`微距 · ${z}的纹理与走线`, `Macro · ${e} textures`),
        T('街头跟拍穿搭', 'Track the look on the street')],
      [/香水|精华|面霜|护肤|美妆|口红|serum|perfume|lipstick|skincare/i,
        T('给自己，片刻仪式感。', 'A moment of your own.'),
        T(`晨光落在${z}的包装上`, `Morning light on ${e}`),
        T('梳妆台前试用特写', 'Close-up at the vanity')],
      [/(?:矿泉水|纯净水|果汁|饮料|饮品|咖啡|冷萃|啤酒|奶茶|冰茶|\bdrink|\bbrew|\bcoffee|\btea)\s*$/im,
        T('听，清爽开场。', 'Hear the freshness.'),
        T(`微距 · ${z}表面水珠滑落`, `Macro · drops on ${e}`),
        T('冰杯慢倒', 'Pour over ice')],
      [/饼干|零食|蛋糕|面包|巧克力|甜点|snack|cookie|cake|bread|chocolate/i,
        T('第一口，从香气开始。', 'It starts with the aroma.'),
        T(`微距 · ${z}的切面`, `Macro · inside ${e}`),
        T('慢动作捕捉第一口', 'First bite in slow motion')],
      [/.*/, T('把目光留给细节。', 'Look closer.'),
        T(`逆光勾勒${z}的轮廓`, `Backlight silhouettes ${e}`),
        T('近景展示使用场景', 'Show it in use')],
    ];
    const [, hook, opening, benefit] = scenes.find(([test]) => test.test(product));
    return {
      script: T(`${hook.zh}\n${d}。\n试试${z}。`, `${hook.en}\n${a}.\nTry ${e}.`),
      shots: [
        opening,
        T(`${benefit.zh} · ${d}`, `${benefit.en} · ${a}`),
        T(`拉远 · ${z}与品牌名定格`, `Pull out to ${e} and its logo`),
      ],
    };
  }
  function makeCopy(b, subject, detail) {
    const type = b.workflow.kind, s = spec[type];
    const {script, shots} = outline(type, subject, detail);
    role(b, 'brief').text = T(`${subject.zh}\n${detail.zh}`, `${subject.en}\n${detail.en}`);
    role(b, 'script').text = script;
    role(b, 'shots').rows = shots.map((t, i) => ({ t, cam: s.beats[i], dur: s.times[i+1] - s.times[i], sc: i }));
    b.workflow.subject = subject;
  }
  OD.initWorkflow = function (f, t) {
    const b = f.board, s = spec[t.id];
    b.name = f.name;
    b.workflow = { kind: t.id, sample: true, originalTitle: tx(b.name) };
    b.mine = b.fitNext = S.assistant = true;
    const put = (type, key, x, y, w, opts = {}) => G.add('blank', type, {
      role: key, title: labels[key], pos: [x, y], width: w, exact: true, noSel: true,
      st: 'done', vers: 1, adopted: 1, ...opts,
    });
    const asset = put('image', 'asset', 50, 247, 230, { title: s.asset, sampleUrl: t.image });
    const brief = put('text', 'brief', 50, 50, 230);
    const script = put('text', 'script', 338, 50, 308);
    const shots = put('board', 'shots', 338, 247, 308);
    const track = put('timeline', 'track', 704, 102, 225);
    b.wires.push([brief.id, script.id], [asset.id, shots.id], [script.id, shots.id], [shots.id, track.id]);
    makeCopy(b, s.subject, s.detail);
    msg(s.ask);
  };

  // Keep production instructions in chat. Only the advertised qualities belong
  // in the copy. Explicit shot and script revisions bypass this parser.
  function parseBrief(kind, text) {
    const clauses = text.split(/[，,。；;：:!?！？\n]|\.(?:\s+|$)|(?:主打|卖点是|突出|强调| featuring | with )/i)
      .map(x => x.trim()).filter(Boolean);
    const label = /^(?:产品名?|品牌名?|商品名?|名称|产品卖点|卖点|产品特点|product|brand|features?|benefits?|目的地|主角)$/i;
    const task = /^(?:我想|想要|希望|需要|请|帮我|能否|能不能|可以帮|做一|拍一|交付|麻烦|能帮|明天|今天|后天|下周|给.+看|用于|用来|要求|时长|\d+\s*秒|一[条支个]\s*\d+|please\b|could you\b|can you\b|i (?:need|want|would)\b|make (?:a|it)\b|tomorrow\b|for (?:the |my )?(?:client|boss|manager)\b|\d+[ -]?(?:sec|s\b))|老板|汇报|提案|推广视频|推广片|广告视频|脚本|分镜|创意|截止|交稿|deadline|presentation|pitch deck|\b(?:my|our|the) (?:boss|manager|client|team)\b|\b(?:today|tomorrow|tonight)\b|\b(?:need|create|write|draft) (?:a|an|the|me)\b/i;
    const unquote = x => x.replace(/[「“《"」”》]/g, '').trim();
    let name;
    const facts = [];
    for (const clause of clauses) {
      if (label.test(clause)) continue;
      if (!name) {
        const quoted = clause.match(/[「“《"]([^」”》"]{1,50})[」”》"]/);
        const value = unquote(quoted?.[1] || clause)
          .replace(/^(?:请|帮我|我想要?|给|为|制作?|拍|一[支个条]|广告|产品名?(?:是|叫)?|品牌名?(?:是|叫)?|\d+\s*秒的?|make |create |a |an |(?:\d+[ -]?(?:s|second)s? )?(?:ad|video|commercial) for |for )+/i, '')
          .replace(/(?:做[一支条个]*|拍[一支条个]*|的?\d+\s*秒|的?新品推广|的?广告片).*$/, '').trim();
        if (value && !task.test(value) && !label.test(value)) name = value;
      } else if (!task.test(clause)) {
        facts.push(unquote(clause));
      }
    }
    if (!name) return null;
    const detail = facts.join(/[\u3400-\u9fff]/.test(text) ? '，' : ', ') || (kind === 'ad' ? L('聚焦产品细节', 'A closer look') : L('一次意外的相遇', 'An unexpected encounter'));
    return [T(name, name), T(detail, detail)];
  }
  function edit(b, text, sample) {
    const w = b.workflow, s = spec[w.kind];
    const target = text.match(/(?:第|镜头|shot\s*)([一二三123])(?:个?镜头?|[.、:：])?\s*(.*)/i);
    const copy = text.match(/(?:文案|脚本|旁白|台词|copy|script|voiceover)\s*(?:改成|改为|换成|[：:]|to)\s*([\s\S]+)/i);
    if (target && target[2]) {
      const index = Number(target[1]) || '零一二三'.indexOf(target[1]);
      role(b, 'shots').rows[index-1].t = target[2].replace(/^(?:改成|改为|换成|用|to |show )/, '');
      msg(T(`已更新第 ${index} 镜，其他镜头保持原样。`, `Updated shot ${index}. The other shots are unchanged.`));
    } else if (copy) {
      role(b, 'script').text = copy[1];
      msg(T('脚本已替换，分镜保持原样。', 'Replaced the script and kept the shots.'));
    } else {
      const brief = sample ? [s.subject, s.detail] : parseBrief(w.kind, text);
      if (!brief) { msg(s.ask); OD.refresh(); return; }
      const [subject, detail] = brief;
      makeCopy(b, subject, detail);
      if (w.sample && [b.name.zh, b.name.en].includes(w.originalTitle)) {
        const f = film(b);
        if (f && !f.renamed) b.name = f.name = T(`${subject.zh.slice(0, 22)} · ${s.times[3]} 秒`, `${subject.en.slice(0, 36)} · ${s.times[3]}s`);
      }
      if (needsPhoto(b)) msg(T('已按产品卖点写好 3 个镜头。下一步，换成自己的产品图，再预览分镜。', 'Three shots drafted. Add your product image, then preview the storyboard.'));
      else msg(T('简报、脚本和 3 个镜头已同步到画布。预览分镜，或告诉我「第二镜改成……」。', 'The brief, script and 3 shots are on the canvas. Review them or say “Shot 2: …”.'));
    }
    w.sample = false;
    w.flash = true; w.frame = 1;
    b.fitNext = true;
    OD.refresh();
    document.getElementById('asText')?.focus();
  }
  function send(b, text, sample = false) {
    const w = b.workflow;
    if (w.pending) return;
    const request = sample ? L('使用示例', 'Use example') : text;
    msg(request, 'user');
    if (/^(预览|看分镜|preview)/i.test(text)) { OD.refresh(); A['wf-preview'](); return; }
    if (/^(?:换素材|替换素材|replace (?:image|asset|reference))$/i.test(text)) {
      OD.refresh();
      choose(b, role(b, 'asset'));
      return;
    }
    if (/^(?:改文案|修改文案|改脚本|修改脚本|edit (?:copy|script))$/i.test(text)) {
      msg(T('试试「文案改成……」，或者点下方的按钮手动改字。','Try “Script: …” or edit the text directly.'));
      OD.refresh();
      return;
    }
    if (!sample && !w.sample && !/(?:第|镜头|shot\s*)[一二三123]|(?:文案|脚本|旁白|台词|copy|script|voiceover)\s*(?:改成|改为|换成|[：:]|to)|[，,。；;：:\n]|主打|卖点是|突出|强调| featuring | with /i.test(text)) {
      msg(T('这个演示只识别指定镜头或直接换稿。试试「第二镜改成手持产品特写」或「文案改成……」。','This demo supports direct edits. Try “Shot 2: handheld close-up” or “Script: …”.'));
      OD.refresh();
      return;
    }
    if (!w.sample || w.manual) {
      w.pending = { text, sample };
      OD.refresh();
    } else edit(b, text, sample);
  }
  A['wf-sample'] = () => send(current(), '', true);
  A['wf-apply'] = () => {
    const b = current(), pending = b.workflow.pending;
    delete b.workflow.pending;
    edit(b, pending.text, pending.sample);
  };
  A['wf-cancel'] = () => {
    delete current().workflow.pending;
    msg(T('保留了原稿。', 'Kept your current draft.'));
    OD.refresh();
  };

  function assetView(n) {
    if (n.filename && !n.localUrl) return `<p class="wf-lost">${L('请重新选择本地文件', 'Select the local file again')}</p>`;
    if (n.type === 'audio' || n.type === 'video') return `<${n.type} src="${safe(n.localUrl)}" controls preload="metadata"></${n.type}>`;
    return `<img src="${safe(n.localUrl || n.sampleUrl)}" alt="${safe(n.filename || n.title)}" draggable="false">`;
  }
  const replace = (n) => `<button class="btn sm" data-act="wf-replace" data-id="${n.id}">${I.upload}${L('换素材', 'Replace')}</button>`;
  function needsPhoto(b) {
    return b.workflow?.kind === 'ad' && b.workflow.subject.zh !== spec.ad.subject.zh && !role(b, 'asset').filename;
  }
  function media(n) {
    if (n.role === 'asset' && needsPhoto(current())) {
      return `<button class="wf-missing" data-act="wf-replace" data-id="${n.id}">${I.image}
        <strong>${L('待换产品图', 'Product image needed')}</strong>${L('换成自己的产品图', 'Add your product image')}</button>`;
    }
    return `<div class="wf-media">${assetView(n)}${n.filename ? '' : `<span>${L('示例', 'Sample')}</span>`}</div>
      <div class="wf-file"><small title="${safe(n.filename)}">${safe(n.filename) || L('示例图', 'Sample image')}</small>${replace(n)}</div>`;
  }
  const area = (n, text, index = '') => `<textarea class="wf-input" aria-label="${safe(n.title)} ${index === '' ? '' : index+1}" data-id="${n.id}" data-row="${index}">${safe(text)}</textarea>`;
  function content(b, n) {
    if (n.role === 'asset' || n.role === 'file') return media(n);
    if (n.role === 'shots') return n.rows.map((r, i) =>
      `<div class="wf-shot"><strong>0${i+1}</strong>${area(n, r.t, i)}<small>${r.dur}s</small></div>`).join('');
    if (n.role === 'track') {
      const s = spec[b.workflow.kind];
      return `<div class="wf-track"><strong>${s.times[3]}s</strong><div class="wf-trackbar">${s.beats.map((_, i) => `<i style="flex:${s.times[i+1]-s.times[i]}"></i>`).join('')}</div>
        ${s.beats.map((label, i) => `<div class="wf-cut"><small>${s.times[i]}–${s.times[i+1]}s</small>${safe(label)}</div>`).join('')}
        ${button('preview', L('预览分镜', 'Preview shots'), I.table)}</div>`;
    }
    return area(n, n.text);
  }
  function node(b, n, icon) {
    return `<div class="node gnode wf-node wf-${['file','track'].includes(n.role) ? n.role + '-node' : n.role} ${b.workflow?.flash ? 'wf-flash' : ''}" id="${n.id}" style="left:${n.x}px;top:${n.y}px;width:${n.width}px">
      <div class="nlabel">${icon}${safe(n.title)}${['brief','script','shots'].includes(n.role) ? `<button class="wf-expand" data-act="wf-expand" data-id="${n.id}">${L('展开编辑','Expand')}</button>` : ''}${n.role === 'file' ? `<button data-act="gdel" data-id="${n.id}" title="${L('移除', 'Remove')}">${I.x}</button>` : ''}</div>
      <div class="nbody">${content(b, n)}</div></div>`;
  }

  function assistant(b) {
    const w = b.workflow, s = spec[w.kind];
    return `<aside class="assistant wf-assistant ${S.assistant ? '' : 'hidden'}" id="assistant">
      <div class="as-head"><span class="who">${I.spark}${L('AI 助手', 'AI assistant')}</span><span class="badge">${L('本地演示', 'Local demo')}</span>
        <button class="icon-btn" id="closeAs" aria-label="${L('关闭助手，返回画布', 'Close assistant and show canvas')}"><span>${L('画布','Canvas')}</span>${I.x}</button></div>
      <div class="as-body" aria-live="polite">
        <div class="wf-intro">${I.canvas}<div><strong>${safe(OD.templates.find(t => t.id === w.kind).name)}</strong><small>${L('已布置 5 个节点 · 可直接改字', '5 editable nodes ready')}</small></div></div>
        ${b.msgs.map(m => `<div class="msg ${m.k === 'user' ? 'user' : 'bot'}">${safe(m.text)}</div>`).join('')}
        ${w.pending ? `<div class="wf-confirm">${L('这会改写现有草稿，可能替换手动编辑的文字。继续吗？', 'Revising the draft may replace your edits. Continue?')}
          <div>${button('cancel', L('保留原稿', 'Keep draft'))}${button('apply', L('应用修改', 'Apply edits'), '', 'primary')}</div></div>`
          : `<div class="wf-actions">${w.sample ? button('sample', L('使用示例', 'Use example'), I.spark) : button('preview', L('预览分镜', 'Preview shots'), I.table)}
          ${needsPhoto(b) ? button('replace', L('换成自己的产品图', 'Add your product image'), I.upload) : replace(role(b, 'asset'))}${w.sample ? '' : button('edit', L('改文案', 'Edit copy'), I.text)}</div>`}
      </div>
      <div class="as-input">
        <div class="box"><textarea id="asText" ${w.pending ? 'disabled' : ''} aria-label="${L('给助手发送消息', 'Message assistant')}" placeholder="${safe(s.input)}"></textarea>
          <div class="wf-send"><small>${L('仅模拟改稿，不生成成片', 'Draft demo · no video rendering')}</small>
          <button data-act="as-send" ${w.pending ? 'disabled' : ''} aria-label="${L('发送', 'Send')}">${I.chev}</button></div>
        </div>
      </div>
    </aside>`;
  }

  // On phones the full graph fits at ~30%. Keep the real graph pannable,
  // but offer one-tap framing of each pair of nodes at a legible scale.
  const groups = [['brief', 'asset'], ['script', 'shots'], ['track']];
  const narrow = window.matchMedia('(max-width:820px)');
  function navigation(b) {
    const names = [L('简报与素材', 'Brief & media'), L('脚本与分镜', 'Script & shots'), L('时间线', 'Timeline')];
    return `<nav class="wf-nav">${names.map((name, i) =>
      `<button data-act="wf-frame" data-index="${i}">${name}</button>`).join('')}</nav>`;
  }
  function frame(b, a) {
    if (!b.workflow || !narrow.matches) return false;
    const index = b.workflow.frame ?? 1;
    const cells = groups[index].map(k => document.getElementById(role(b, k).id));
    const left = Math.min(...cells.map(el => el.offsetLeft)), top = Math.min(...cells.map(el => el.offsetTop));
    const w = Math.max(...cells.map(el => el.offsetLeft + el.offsetWidth)) - left;
    const h = Math.max(...cells.map(el => el.offsetTop + el.offsetHeight)) - top;
    const z = Math.max(.3, Math.min(1.1, a.w / w, (a.h - 44) / h));
    b.view = { x: a.l + (a.w - w*z)/2 - left*z, y: a.t + 44 + (a.h - 44 - h*z)/2 - top*z, z };
    document.querySelectorAll('.wf-nav button').forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    return true;
  }
  A['wf-frame'] = el => {
    const b = current();
    b.workflow.frame = Number(el.dataset.index);
    b.fitNext = true;
    b.gsel = b.focus = null;
    OD.refresh();
  };
  narrow.addEventListener('change', () => {
    if (document.querySelector('.wf-nav')) { current().fitNext = true; OD.refresh(true); }
  });

  function after(main, b) {
    if (b.workflow) b.workflow.flash = false;
    for (const field of main.querySelectorAll('.wf-input')) {
      const n = G.byId(b, field.dataset.id);
      field.addEventListener('input', () => {
        if (field.dataset.row === '') n.text = field.value;
        else n.rows[Number(field.dataset.row)].t = field.value;
        b.workflow.manual = true;
      });
    }
    main.querySelector('#cv').addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
    main.querySelector('#cv').addEventListener('drop', e => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault();
      addFiles(b, e.dataTransfer.files);
      OD.refresh();
    });
  }
  A['wf-edit'] = () => {
    const b = current();
    if (innerWidth <= 820) return expand(role(b, 'script'));
    b.fitNext = true;
    OD.refresh();
    document.querySelector('.wf-script textarea').select();
  };
  function expand(n) {
    const values = n.rows ? n.rows.map(r => r.t) : [n.text];
    const m = OD.modal(safe(n.title), `<div class="wf-expanded" data-id="${n.id}">
      ${values.map((value, i) => `<label>${n.rows ? safe(n.rows[i].cam) : safe(n.title)}
        <textarea class="wf-mobile-script">${safe(value)}</textarea></label>`).join('')}
      </div><div class="mbtn"><button class="btn" data-act="close">${L('取消', 'Cancel')}</button>${button('save', L('保存', 'Save'), '', 'primary')}</div>`);
    m.querySelector('textarea').focus();
  }
  A['wf-expand'] = el => expand(G.byId(current(), el.dataset.id));
  A['wf-save'] = () => {
    const b = current();
    const form = document.querySelector('.wf-expanded');
    const n = G.byId(b, form.dataset.id);
    form.querySelectorAll('textarea').forEach((field, i) => {
      if (n.rows) n.rows[i].t = field.value;
      else n.text = field.value;
    });
    b.workflow.manual = true;
    OD.closeModal();
    OD.refresh();
  };
  function outlineData(b) {
    const supplied = !!b.scriptBoard;
    const board = supplied ? G.byId(b, b.scriptBoard) : role(b, 'shots');
    const source = supplied ? G.byId(b, b.draftId) : role(b, 'script');
    let time = 0;
    const shots = board.rows.map((r, i) => {
      const start = time;
      time += r.dur;
      const label = supplied ? L(`第 ${i+1} 镜`, `Shot ${i+1}`) : tx(r.cam);
      return [`${start}–${time}s`, label, tx(r.t)];
    });
    const brief = supplied ? L(`${shots.length} 个镜头 · ${time} 秒`, `${shots.length} ${shots.length === 1 ? 'shot' : 'shots'} · ${time}s`) : tx(role(b, 'brief').text);
    const label = supplied ? L('原剧本', 'Original script') : tx(labels.script);
    return { shots, brief, label, text: tx(source?.text) };
  }
  function outlineMedia(b) {
    if (!b.workflow) return '';
    const asset = role(b, 'asset');
    const custom = b.workflow.subject.zh !== spec[b.workflow.kind].subject.zh;
    return custom && !asset.filename
      ? `<div class="wf-poster"><strong>${safe(b.workflow.subject)}</strong></div>`
      : `<div class="wf-media">${assetView(asset)}<span>${asset.filename ? L('参考素材', 'Reference') : L('示例图', 'Sample image')}</span></div>`;
  }
  A['wf-preview'] = () => {
    const b = current();
    const outline = outlineData(b);
    const media = outlineMedia(b);
    const rows = outline.shots.map(([range, cam, text]) => `<li><small>${range} · ${safe(cam)}</small>${safe(text)}</li>`).join('');
    const m = OD.modal(L('分镜预览', 'Storyboard preview'), `<div class="wf-preview"><div class="${media ? 'wf-summary' : ''}">
      ${media}
      <div><h3>${safe(b.name)}</h3><p>${safe(outline.brief)}</p></div></div>
      ${outline.text ? `<h4>${safe(outline.label)}</h4><p>${safe(outline.text)}</p>` : ''}
      <h4>${safe(labels.shots)}</h4><ol>${rows}</ol>
      </div>`, button('download', L('下载分镜稿', 'Download outline'), I.download, 'primary'));
    m.querySelector('[data-act="wf-download"]').focus({preventScroll:true});
  };
  A['wf-download'] = () => {
    const b = current();
    const d = outlineData(b);
    const text = [tx(b.name), d.brief, ...(d.text ? [d.label, d.text] : []),
      tx(labels.shots), ...d.shots.map(parts => parts.join('   '))].join('\n\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF', text], {type:'text/plain;charset=utf-8'}));
    const a = document.createElement('a');
    a.download = tx(b.name).replace(/[\\/:*?"<>|]/g, '_') + '.txt';
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  };

  // Browser object URLs only live for this page. Restore the filename on reload.
  const fileType = file => file.type.split('/')[0];
  const mediaFile = f => ['video','image','audio'].includes(fileType(f));
  const textFile = f => /\.(txt|md)$/i.test(f.name) && f.size < 200000;
  function addFiles(b, files, withBrief = false) {
    const allowed = Array.from(files).filter(f => withBrief || mediaFile(f) || textFile(f));
    if (allowed.length < files.length) OD.toast(L('支持图片、视频、音频及 200 KB 以下的 TXT、MD 文件', 'Choose media or a TXT or MD file under 200 KB.'));
    // Keep the first row clear for the idea, its future draft and storyboard.
    const start = withBrief || !b.nodes.length;
    const cols = withBrief ? 2 : 3;
    const top = b.scriptBoard ? 478 : withBrief ? 320 : 70;
    allowed.forEach((file, i) => {
      const pos = start ? [60 + i % cols * 350, top + Math.floor(i / cols) * 280] : null;
      const title = file.name.length > 20 ? file.name.slice(0, 11) + '…' + file.name.slice(-8) : file.name;
      const opts = { pos, exact: start, noSel: true, title, st: 'done', vers: 1, adopted: 1 };
      if (textFile(file)) {
        const n = G.add('blank', 'text', { ...opts, text: '' });
        file.text().then(value => {
          if (n.text === '') n.text = value;
          if (b === current() && OD.route() === 'canvas') OD.refresh(true);
        }).catch(() => OD.toast(L('未能读取文本，请重新选择。', 'Cannot read the text. Select it again.')));
      } else if (mediaFile(file)) {
        G.add('blank', fileType(file), { ...opts, role: 'file', width: 286, filename: file.name, localUrl: URL.createObjectURL(file) });
      } else {
        G.add('blank', 'text', { ...opts, title: T('文档 · 仅文件名', 'Document · Name only'),
          text: T(`${file.name}\n\n仅保留文件名，未解析文档内容。`, `${file.name}\n\nFile name only. Contents have not been read.`) });
      }
    });
    if (allowed.length) { b.fitNext = b.mine = b.imported = true; b.gsel = null; }
  }
  OD.initImport = function (f, files) {
    const b = f.board;
    b.name = f.name;
    addFiles(b, files);
    S.assistant = true;
    msg(T('文件已放到画布上。描述你想做的内容，我会按文字起草脚本。演示不会分析素材，刷新后需重选媒体。', 'Your files are on the canvas. Describe the idea for a text draft. This demo does not analyze media. Reselect files after a refresh.'));
  };
  OD.initCanvasBrief = function (f, { text = '', files = [], skill = null }) {
    const b = f.board;
    b.name = f.name;
    b.mine = b.fitNext = S.assistant = true;
    const idea = G.add('blank', 'text', { title: T('创意想法', 'Creative idea'), text,
      pos: [60, 70], noSel: true, exact: true, st: 'done', vers: 1, adopted: 1 });
    b.ideaId = idea.id;
    addFiles(b, files, true);
    // Placement is a canvas operation, not an assistant conversation.
    b.canvasBrief = { skill, fileCount: files.length, hasMedia: files.some(mediaFile) };
  };
  // The supplied script is already written. Its source and per-shot edits are
  // independent, and only an explicit resplit re-reads the source.
  OD.initScriptBoard = function (f, { text, files = [], skill = null }) {
    const b = f.board;
    b.name = f.name;
    b.mine = b.fitNext = b.drafted = f.script = S.assistant = true;
    b.brief = text;
    const defaults = { noSel: true, exact: true, st: 'done', vers: 1, adopted: 1 };
    const source = G.add('blank', 'text', { ...defaults, pos: [60, 70], title: T('原剧本', 'Original script'), text });
    b.draftId = source.id;
    const rows = OD.drafts.scriptRows(text);
    const board = G.add('blank', 'board', { ...defaults, pos: [405, 70], title: labels.shots, from: source.id, rows });
    b.scriptBoard = board.id;
    b.canvasBrief = { skill, fileCount: files.length, hasMedia: files.some(mediaFile) };
    f.stage = T(`已拆成 ${rows.length} 镜`, `${rows.length} shots planned`);
    addFiles(b, files, true);
    msg(T(`已按原剧本拆成 ${rows.length} 镜。可以直接修改每镜文字，或修改原剧本后重新拆镜。`,
      `Split the script into ${rows.length} shot${rows.length === 1 ? '' : 's'}. Edit individual shots or revise the original script and split again.`));
    if (files.length) msg(T('附件单独放在画布上，未用于拆镜。刷新后需重选媒体。', 'Attachments are on the canvas and were not used to split the script. Reselect media after a refresh.'));
    if (skill) msg(T(`技能「${G.esc(skill.zh)}」尚未执行。`, `The skill “${G.esc(skill.en)}” has not run.`));
  };
  A['brief-draft'] = () => {
    const b = current();
    if (G.byId(b, b.draftId)) return;
    const source = G.byId(b, b.ideaId);
    const value = tx(source?.text).trim();
    if (!value) {
      OD.toast(L('请先写下创意想法。', 'Write your idea first.'));
      const field = document.querySelector(`.gta[data-id="${b.ideaId}"]`);
      field?.focus();
      return;
    }
    draft(b, value, source, T('按这份想法起草', 'Draft from this idea'));
  };
  function draftFromChat(b, value) {
    const source = G.byId(b, b.ideaId);
    if (!source) return draft(b, value);
    const idea = tx(source.text).trim();
    if (!idea) source.text = value;
    const command = /^(?:请|帮我)?(?:按这份想法|按想法|根据想法)?(?:起草|写)(?:一份)?(?:脚本|剧本)?[。！]?$|^draft(?: from this idea)?[.!]?$/i;
    const text = !idea ? value : command.test(value) ? idea : `${idea}\n${value}`;
    draft(b, text, source, value);
  }
  const choose = (b, n, folder = false) => {
    const el = document.createElement('input');
    el.type = 'file';
    el.accept = n ? 'image/*,video/*,audio/*' : 'image/*,video/*,audio/*,.txt,.md';
    el.multiple = !n;
    el.webkitdirectory = folder;
    el.addEventListener('change', () => {
      if (current() !== b || !el.files.length) return;
      if (n) {
        const file = el.files[0];
        if (!mediaFile(file)) return OD.toast(L('请选择媒体文件。', 'Choose a media file.'));
        if (n.localUrl) URL.revokeObjectURL(n.localUrl);
        n.localUrl = URL.createObjectURL(file);
        n.type = fileType(file);
        n.filename = file.name;
        if (n.role === 'file') n.title = file.name;
        if (b.canvasBrief && !b.drafted) OD.toast(L('素材已替换，刷新后需重选。', 'File replaced. Reselect it after a refresh.'));
        else msg(T('素材已替换，脚本和分镜未改动。刷新后需重选本地文件。', 'Reference replaced. Your script and shots are unchanged. Reselect the local file after a refresh.'));
      } else addFiles(b, el.files);
      OD.refresh();
    });
    el.click();
  };
  A['wf-replace'] = el => choose(current(), el.dataset.id ? G.byId(current(), el.dataset.id) : role(current(), 'asset'));
  A['wf-chat'] = () => {
    S.assistant = true;
    OD.render();
    document.querySelector('#asText')?.focus();
  };
  function draft(b, value, source, request = value) {
    const f = film(b);
    b.mine = true;
    b.brief = value;
    msg(request, 'user');
    b.gsel = b.focus = null;
    const n = G.add('blank', 'text', { from: source?.id, title: T('脚本草稿', 'Script draft'), text: OD.drafts.draft(value), noSel: true, st: 'done', vers: 1, adopted: 1 });
    b.draftId = n.id;
    b.drafted = true;
    b.fitNext = true;
    if (source && f) {
      f.stage = T('脚本草稿', 'Script draft');
      f.script = true;
    }
    if (f?.blank) {
      f.blank = false;
      f.idea = value;
      f.script = true;
      f.stage = T('脚本草稿', 'Script draft');
      const title = value.slice(0, 24);
      f.name = b.name = T(title, title);
    }
    msg(T('已按文字写成演示脚本。直接在画布上修改，每行一镜，再点「按草稿拆成分镜表」。', 'Drafted from your text. Edit it on the canvas, one shot per line, then choose “Turn draft into shots”.'));
    OD.refresh();
  }
  function beats(id) {
    const template = spec[id];
    if (!template) return [];
    return template.beats.map((label, i) => ({
      label: tx(label), duration: template.times[i + 1] - template.times[i],
    }));
  }
  OD.workflow = { beats, node, assistant, after, send, choose, draft, draftFromChat, navigation, frame };
})();
