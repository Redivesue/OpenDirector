/* Prototype only. Automatic checkpoints are tab-scoped. A user can also
   explicitly save a draft to the same browser, without files or credentials. */
(function () {
  const key = 'opendirector.studio-demo.v3' + (OD.homeState().scene === 'first' ? '.first' : '');
  const prefix = key + '.draft.';
  const fields = ['n', 'last', 'scene', 'base', 'text', 'skill', 'splitScript', 'mac', 'crew', 'have',
    'homeQuery', 'q', 'filter', 'view', 'sort', 'folders'];
  const pick = (obj, keys) => Object.fromEntries(keys.map(k => [k, obj[k]]));
  const encode = obj => JSON.stringify(obj, (k, v) => k === 'localUrl' || (typeof v === 'string' && v.startsWith('blob:')) ? undefined : v);
  const home = OD.homeState;
  const film = b => home().films.find(f => f.board === b);
  const canSave = f => f?.id.startsWith('d-');
  function checkpoint(f) {
    const data = pick(f, ['id', 'name', 'at', 'idea', 'blank', 'extra', 'files', 'shots', 'stills',
      'say', 'stage', 'why', 'favorite', 'folder', 'cover', 'template', 'chatDraft', 'chatOpen',
      'script', 'renamed', 'savedAt', 'revision']);
    if (canSave(f) && f.board && !f.board.building && (!f.idea || f.board.drafted)) data.board = f.board;
    if (f.idea) data.script = true;
    return data;
  }
  const stamp = n => new Date(n).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  OD.draftStamp = f => f?.savedAt ? L('上次保存 ', 'Last saved ') + stamp(f.savedAt)
    : canSave(f) ? L('仅当前标签页', 'This tab only') : '';
  OD.draftStatus = b => {
    const txt = OD.draftStamp(film(b)) || L('示例项目', 'Sample project');
    return `<span class="meta st-stamp">${txt}</span>`;
  };
  OD.saveButton = b => canSave(film(b)) ? `<button class="btn sm" data-act="save-draft" title="${L('保存到此浏览器，不含媒体文件', 'Save to this browser without media files')}">${L('保存草稿', 'Save draft')}</button>` : '';
  function save(f, metadataOnly) {
    try {
      const previous = JSON.parse(localStorage.getItem(prefix + f.id));
      if (previous?.film.revision !== f.revision) {
        OD.toast(L('其他标签页已更新草稿。本次未保存，当前编辑仍保留。', 'Another tab changed this draft. Not saved. Your edits remain here.'));
        return false;
      }
      const revision = OD.draftId();
      const savedAt = metadataOnly ? f.savedAt : Date.now();
      const data = metadataOnly ? { ...previous.film, ...pick(f, ['name', 'favorite', 'folder', 'renamed']) } : checkpoint(f);
      const folder = home().folders.find(group => group.id === f.folder);
      localStorage.setItem(prefix + f.id, encode({ film:{ ...data, savedAt, revision }, folder, trash:home().trash.includes(f) }));
      Object.assign(f, { savedAt, revision });
      return true;
    } catch {
      OD.toast(L('浏览器存储不可用或空间不足，编辑仍在本页。可从分镜预览下载文字稿。', 'Storage unavailable or full. Your edits remain here. Download the outline from the storyboard preview.'));
      return false;
    }
  }
  OD.updateDraft = f => { if (f.savedAt) save(f, true); };
  OD.acts['save-draft'] = () => {
    const f = film(ODState.ui.boards.blank);
    if (!canSave(f)) return;
    if (f.board.building || (f.idea && !f.board.drafted)) return OD.toast(L('请在起草完成后再保存。', 'Finish drafting before saving.'));
    const write = () => {
      OD.saveComposer();
      if (!save(f, false)) return;
      OD.closeModal();
      const label = document.querySelector('.st-stamp');
      if (label) label.outerHTML = OD.draftStatus(f.board);
      OD.toast(L('草稿已保存到此浏览器', 'Draft saved to this browser'));
    };
    if (f.savedAt) return write();
    const m = OD.modal(L('将草稿保存到此浏览器？', 'Save this draft to this browser?'),
      `<p>${L('下次在同一浏览器打开这个网址，可从项目页继续。保留画布文字、对话和文件名，本地媒体需要重新选择。请勿在公用电脑保存敏感内容。', 'Reopen this address in the same browser to resume in Projects. Text, chats and file names are stored here. Reselect media next time. Avoid saving sensitive work on shared devices.')}</p>
       <div class="mbtn"><button class="btn" data-act="close">${L('取消', 'Cancel')}</button><button id="stSave" class="btn primary">${L('保存到此浏览器','Save to browser')}</button></div>`);
    m.querySelector('#stSave').onclick = write;
    m.querySelector('#stSave').focus();
  };
  window.addEventListener('pagehide', () => {
    OD.saveComposer();
    const h = home();
    const data = { ...pick(h, fields), active:film(ODState.ui.boards.blank)?.id, films:h.films.map(checkpoint),
      trash:h.trash.map(checkpoint), tabs:OD.tabs, harness:ODState.ui.harness, reselect:!!h.files.length };
    try { sessionStorage.setItem(key, encode(data)); } catch { /* Tab-only storage might be disabled. */ }
  });
  const h = home();
  let data;
  try {
    data = JSON.parse(sessionStorage.getItem(key));
    if (data) {
      const seed = new Map(h.films.map(f => [f.id, f]));
      const restore = f => ({ ...seed.get(f.id), ...f, say:f.say });
      Object.assign(h, pick(data, fields), { films:data.films.map(restore), trash:data.trash.map(restore) });
      ODState.ui.harness = data.harness;
      OD.tabs.push(...data.tabs.filter(id => h.films.some(f => f.id === id)));
      if (data.reselect) OD.toast(L('刷新后，请重新选择尚未提交的素材。', 'Reselect unsent attachments after refreshing.'));
    }
  } catch { /* Start with the sample catalog. */ }
  try {
    const existing = new Set([...h.films, ...h.trash].map(f => f.id));
    const stored = Object.keys(localStorage).filter(k => k.startsWith(prefix))
      .map(k => JSON.parse(localStorage.getItem(k))).filter(x => !existing.has(x.film.id))
      .sort((a,b) => a.film.savedAt - b.film.savedAt);
    for (const {film:f, folder, trash} of stored) {
      if (folder && !h.folders.some(g => g.id === folder.id)) h.folders.push(folder);
      f.at = { zh:'已保存 ' + stamp(f.savedAt), en:'Saved ' + stamp(f.savedAt) };
      (trash ? h.trash : h.films).unshift(f);
      if (!trash && !data) {
        if (h.scene === 'first') { h.scene = 'back'; h.films = [f]; }
        h.last = f.id;
      }
    }
  } catch { /* Browser storage is optional. */ }
  const id = location.hash === '#/canvas/blank' ? history.state?.film || data?.active :
    (!location.hash && OD.startPref() === 'last' ? h.last : null);
  const f = h.films.find(v => v.id === id);
  if (f) {
    OD.openFilm(f.name, f.shots, f);
    if (!location.hash) history.replaceState({film:id}, '', '#/canvas/blank');
  }
})();
