/* A tab is a view of an existing film. The plus action always makes a fresh one. */
(function () {
  const S = ODState;
  const T = (zh, en) => ({ zh, en });
  const tx = v => L(v.zh, v.en);
  const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const home = () => OD.homeState();
  const film = id => home().films.find(f => f.id === id);
  const current = () => home().films.find(f => f.board && f.board === S.ui.boards.blank);
  const onCanvas = () => location.hash === '#/canvas/blank';
  const tabs = OD.tabs = [];
  const show = id => OD.acts['hm-open']({ dataset: { id } });
  let painted, opening;
  OD.pageReset.push(() => { tabs.length = 0; painted = opening = null; });
  OD.draftId = () => 'd-' + (crypto.randomUUID?.() || Date.now() + '-' + Math.random().toString(36).slice(2));
  OD.templates = [
    { id: 'ad', name: T('商品广告', 'Product ad'), duration: 15, image: 'assets/img/home/coffee.webp' },
    { id: 'travel', name: T('旅行短片', 'Travel film'), duration: 30, image: 'assets/img/home/travel.webp' },
    { id: 'story', name: T('故事分镜', 'Story scenes'), duration: 45, image: 'assets/img/home/story.webp' }
  ];
  OD.acts['studio-template'] = el => {
    const t = OD.templates.find(v => v.id === el.dataset.id);
    if (!t) return;
    const f = OD.newFilm();
    const count = home().films.filter(v => v.template === t.id).length;
    const suffix = count ? ' ' + (count + 1) : '';
    Object.assign(f, { blank: false, template: t.id, cover: t.image,
      name: T(t.name.zh + ' · 未命名' + suffix, t.name.en + ' · Untitled' + suffix),
      stage: T('分镜草案', 'Storyboard draft') });
    f.board.name = f.name;
    S.assistant = true;
    OD.initWorkflow(f, t);
  };
  OD.acts['studio-import'] = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*,video/*,audio/*,.txt,.md';
    input.onchange = () => {
      const files = Array.from(input.files);
      if (!files.length) return;
      if (files.some(x => !/^(image|video|audio)\//.test(x.type) && !/\.(md|txt)$/i.test(x.name))) {
        OD.toast(L('请选择图片、音频、视频或文本文件。', 'Choose images, audio, video or text files.'));
        return;
      }
      const f = OD.newFilm();
      const title = files[0].name.replace(/\.[^.]+$/, '') || files[0].name;
      Object.assign(f, { blank: false, name: T(title, title), stage: T('已导入素材', 'Imported media') });
      f.board.name = f.name;
      S.assistant = true;
      OD.initImport(f, files);
    };
    input.click();
  };
  function remember() {
    if (!painted) return;
    const input = document.getElementById('asText');
    if (input) painted.chatDraft = input.value;
    painted.chatOpen = S.assistant;
  }
  OD.saveComposer = remember;
  const load = OD.openFilm;
  OD.openFilm = (name, shots, f = {}) => {
    remember();
    painted = null;
    S.assistant = f.chatOpen ?? !f.blank;
    load(name, shots, f);
    if (f.id) {
      opening = f.id;
      home().last = f.id;
    }
  };
  OD.syncCanvas = () => {
    remember();
    if (!onCanvas()) { painted = null; return; }
    // Keep browser Back/Forward tied to the right canvas, even with a shared hash.
    const id = opening || history.state?.film;
    if (!opening && id && !film(id)) {
      history.replaceState(null, '', '#/home');
      OD.render();
      return false;
    }
    const f = film(id);
    if (f && current() !== f) {
      OD.openFilm(f.name, f.shots, f);
    }
    opening = null;
  };
  OD.restoreComposer = () => {
    painted = onCanvas() ? current() : null;
    const input = painted && document.getElementById('asText');
    if (input && painted.chatDraft && !input.value) input.value = painted.chatDraft;
  };
  OD.forgetTab = id => {
    const i = tabs.indexOf(id);
    if (i >= 0) tabs.splice(i, 1);
  };
  OD.acts['studio-list'] = () => {
    const rows = tabs.map(film).filter(Boolean).map(p => `<button class="st-row" data-act="studio-tab" data-id="${p.id}">${I.canvas}${esc(tx(p.name))}</button>`).join('');
    OD.modal(L('已打开的项目', 'Open projects'), rows);
  };
  OD.acts['studio-tab'] = el => {
    OD.closeModal();
    if (!onCanvas() || current()?.id !== el.dataset.id) show(el.dataset.id);
  };
  OD.acts['studio-close'] = el => {
    const id = el.dataset.id;
    const index = tabs.indexOf(id);
    const active = onCanvas() && current()?.id === id;
    OD.forgetTab(id);
    if (active) {
      const next = tabs[index] || tabs[index - 1];
      if (next) show(next);
      else location.hash = '#/home';
    } else OD.renderTabs(OD.route());
  };
  OD.renderTabs = page => {
    const bar = document.getElementById('tabbar');
    const f = onCanvas() ? current() : null;
    if (f) {
      if (!tabs.includes(f.id)) tabs.push(f.id);
      if (history.state?.film !== f.id) history.replaceState({ film: f.id }, '');
    }
    const title = L('新建空白画布', 'New blank canvas');
    const menu = L('展开或收起导航', 'Toggle navigation');
    const label = L('首页', 'Home');
    const active = page === 'home';
    bar.innerHTML = `
      ${['canvas', 'timeline'].includes(page) ? '' : `<button class="st-menu" data-act="hm-side" aria-label="${menu}">${I.panel}</button>`}
      <a href="#/home" class="st-home ${active ? 'st-current' : ''}">${I.home}<span>${label}</span></a>
      <div class="st-strip">${tabs.map(film).filter(Boolean).map(p => {
        const name = esc(tx(p.name));
        return `<div class="st-tab ${p === f ? 'st-current' : ''}">
          <button data-act="studio-tab" data-id="${p.id}" title="${name}" ${p === f ? 'aria-current="page"' : ''}>${I.canvas}<span>${name}</span></button>
          <button data-act="studio-close" data-id="${p.id}" title="${L('关闭标签', 'Close tab')}" aria-label="${L('关闭', 'Close')} ${name}">${I.x}</button></div>`;
      }).join('')}</div>
      ${tabs.length > 1 ? `<button class="st-list" data-act="studio-list" aria-label="${L('已打开的项目','Open projects')}">${I.down}</button>` : ''}
      <button data-act="hm-blank" class="st-new"  title="${title}" aria-label="${title}">${I.plus}<span>${L('空白画布', 'Blank canvas')}</span></button>
      ${active ? `<button data-act="studio-import" class="st-new st-import" aria-label="${L('从本地导入', 'Import from device')}" title="${L('将素材放到新画布', 'Import files into a new canvas')}">${I.upload}<span>${L('从本地导入', 'Import from device')}</span></button>` : ''}
      <div class="st-platform">${document.body.dataset.shell === 'web' ? L('本地 Web', 'Local web') : L('桌面端', 'Desktop')} · ${L('交互原型', 'Prototype')}</div>`;
    const strip = bar.querySelector('.st-strip');
    const node = strip.querySelector('.st-current');
    if (node && strip.scrollWidth > strip.clientWidth) strip.scrollLeft = node.offsetLeft + node.offsetWidth - strip.clientWidth;
  };
})();
