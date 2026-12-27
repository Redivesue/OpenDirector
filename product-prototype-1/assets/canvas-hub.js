/* The canvas workspace links to existing projects. Opening it never creates a project. */
(function () {
  const tx = value => typeof value === 'string' ? value : L(value.zh, value.en);
  const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

  /* Small read-only map. Use actual node positions and references, with a cap for large boards. */
  function overview(board) {
    if (!board?.nodes.length) return '';
    const nodes = board.nodes.slice(0, 24).map(n => ({
      ...n, w: n.width || 250, h: n.role === 'shots' ? 194 : 148,
    }));
    const left = Math.min(...nodes.map(n => n.x));
    const top = Math.min(...nodes.map(n => n.y));
    const width = Math.max(...nodes.map(n => n.x + n.w)) - left;
    const height = Math.max(...nodes.map(n => n.y + n.h)) - top;
    const index = new Map(nodes.map(n => [n.id, n]));
    const edges = board.wires.slice(0, 48).map(([from, to]) => {
      const a = index.get(from), b = index.get(to);
      if (!a || !b) return '';
      const x1 = a.x + a.w/2, y1 = a.y + a.h/2, x2 = b.x + b.w/2, y2 = b.y + b.h/2;
      const mid = (x1 + x2) / 2;
      return `<path d="M${x1} ${y1}C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}" />`;
    });
    const cards = nodes.map(n => {
      const image = n.type === 'image' && n.localUrl?.startsWith('blob:') ? n.localUrl :
        n.img ? `assets/img/home/${n.img}.webp` : board.workflow?.sample && n.sampleUrl;
      const preview = image
        ? `<image x="9" y="9" width="${n.w-18}" height="${n.h-18}" preserveAspectRatio="xMidYMid slice" href="${esc(image)}"/>`
        : n.type === 'timeline'
          ? `<path d="M20 60H${n.w-20}" stroke-width="28" stroke="currentColor"/>`
          : `<path d="M22 35H${n.w*.56} M22 70H${n.w-26} M22 103H${n.w*.74}" stroke-width="11" stroke="currentColor"/>`;
      return `<g transform="translate(${n.x} ${n.y})">
        <rect width="${n.w}" height="${n.h}" rx="14"/>${preview}</g>`;
    });
    return `<svg class="hub-map" aria-hidden="true" viewBox="${left-10} ${top-10} ${width+20} ${height+20}">
      <g class="hub-wires">${edges.join('')}</g>${cards.join('')}</svg>`;
  }

  function resume(film) {
    const count = film.board?.nodes.length;
    const detail = count ? L(`${count} 个节点`, `${count} ${count === 1 ? 'node' : 'nodes'}`) : tx(film.at);
    const name = esc(tx(film.name));
    const status = [detail, OD.draftStamp(film)].filter(Boolean).join(' · ');
    return `<button class="hub-panel hub-resume" data-act="hm-open" data-id="${esc(film.id)}" title="${name}">
      <span class="hub-info"><span>${L('继续编辑', 'Continue editing')}${I.chev}</span>
        <strong>${name}</strong><small>${esc(status)}</small></span>
      ${overview(film.board)}
    </button>`;
  }

  function canvases() {
    const h = OD.homeState();
    const recent = h.scene === 'first' ? [] : OD.homeCards.films().filter(f =>
      f.board || f.savedAt || f.id === h.last || OD.tabs.includes(f.id) || f.id.startsWith('d-'));
    const last = recent.find(f => f.id === h.last) || recent[0];
    return { last, others: recent.filter(f => f !== last).slice(0, 4) };
  }
  const thumbnails = others => others.map(OD.homeCards.card).join('');
  OD.refreshHub = () => {
    const grid = document.getElementById('hubRecent');
    if (!grid) return;
    const markup = thumbnails(canvases().others);
    if (grid.innerHTML !== markup) grid.innerHTML = markup;
  };
  OD.pages.canvases = () => {
    const title = L('画布', 'Canvas');
    const { last, others } = canvases();
    return {
      title, wide: true, after: OD.homeCards.after,
      html: `<div class="hm hub">
        <section>
          <header><h1>${title}</h1>
            <button class="hub-import" data-act="studio-import">${I.upload}${L('从本地导入', 'Import from device')}</button>
          </header>
          <div class="hub-start">
            <button class="hub-panel hub-new" data-act="hm-blank">
              <span class="hub-plus">${I.plus}</span>
              <strong>${L('新建空白画布', 'New blank canvas')}</strong>
            </button>
            ${last ? resume(last) : ''}
          </div>
        </section>
        <section class="recent">
          <header><h2>${L('最近画布', 'Recent canvases')}</h2>
            <a href="#/projects" class="more" data-act="hub-all">${L('全部项目', 'All projects')}${I.chev}</a></header>
          <div class="hm-grid" id="hubRecent">${thumbnails(others)}</div>
          ${others.length ? '' : `<p class="hub-empty">${last
            ? L('其他最近编辑的画布会显示在这里。', 'Other recent canvases will appear here.')
            : L('新建画布或打开已有项目，之后可以在这里继续。', 'Create a canvas or open a project to pick it up here later.')}</p>`}
        </section>
        <section class="hm-templates">
          <header><h2>${L('画布模板', 'Canvas templates')}</h2>
          <span>${L('选择模板，在新画布中展开', 'Open a template in a new canvas')}</span></header>
          <div class="hm-designs">${OD.templates.map(OD.homeCards.templateCard).join('')}</div>
        </section>
      </div>`,
    };
  };
  OD.acts['hub-all'] = () => {
    const h = OD.homeState();
    h.filter = 'all';
    h.q = '';
    location.hash = '#/projects';
  };
})();
