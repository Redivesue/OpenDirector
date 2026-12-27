/* Local prototype only. Turn the supplied copy into editable beats without
   sending the brief or pretending to have inspected any attached media. */
(function () {
  const pair = (zh, en) => ({ zh, en });
  const cameras = [pair('远景', 'Wide'), pair('跟拍', 'Tracking'), pair('特写', 'Close-up')];
  function lines(idea) {
    let beats = idea.split(/(?:\r?\n|[。；;！!?]|\.\s+|[，,、])/).map(s => s.trim()).filter(Boolean);
    // A duration or format describes the brief. Keep it on the idea node.
    if (beats.length > 2) {
      const header = beats.findIndex(s => /\d+\s*[-–]?\s*(?:秒|s(?:ec(?:onds?)?)?\b)/i.test(s));
      if (header >= 0 && header <= 1 && beats.length - header > 2) beats.splice(0, header + 1);
    }
    if (beats.length > 1) {
      beats = beats.filter(s => !/^\d+\s*[-–]?\s*(?:秒|s(?:ec(?:onds?)?)?)$/i.test(s));
      const scenes = beats.filter(s => !/^(?:不需要|不要|不加|无需|无|no |without )(?:配音|旁白|音乐|字幕|voice[- ]?over|music|captions?)$/i.test(s));
      if (scenes.length) beats = scenes;
    }
    if (beats.length > 1) return beats;
    const label = beats[0] || idea;
    return [
      L('远景交代环境', 'Establish the setting'),
      label,
      L('停在一个细节上，淡出', 'Hold on a detail and fade out'),
    ];
  }
  function draft(idea) {
    return lines(idea).join('\n');
  }
  function storyboard(text, idea, instruction = '') {
    let beats = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (beats.length < 2) beats = lines(text);
    const request = instruction.match(/([1-9一二两三四五六七八九])\s*(?:个?镜头|镜|shots?)/i)?.[1];
    const count = !request ? 0 : Number(request) || '零一二三四五六七八九'.indexOf(request === '两' ? '二' : request);
    const seconds = Number((instruction + ' ' + idea).match(/(?:^|[^\d.])(\d{1,3})\s*[-–]?\s*(?:秒|s(?:ec(?:onds?)?)?\b)/i)?.[1]);
    const size = Math.min(seconds || Infinity, count > 0 ? count : Math.min(beats.length, 6));
    const total = seconds || size * 5;
    return Array.from({ length: size }, (_, index) => {
      const at = i => Math.ceil(i * beats.length / size);
      const part = beats.slice(at(index), at(index + 1)).join(L('，', ', ')) || L('换角度，延续上一镜', 'Continue from another angle');
      return { t: pair(part, part), cam: cameras[index % cameras.length], dur: Math.floor(total / size) + Number(index < total % size), sc: index % 6 };
    });
  }
  // Unlike an idea, a supplied script never gets filler shots or a shot cap.
  function scriptRows(text) {
    let parts = text.split(/\r\n?|\n/).filter(line => line.trim());
    if (parts.length === 1) {
      const line = parts[0];
      parts = typeof Intl.Segmenter === 'function'
        ? Array.from(new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(line), item => item.segment)
        : line.split(/(?<=[。！？])|(?<=[.!?])\s+/);
    }
    return parts.map(x => x.trim()).filter(Boolean).map((part, i) => ({
      t: pair(part, part), cam: pair('未指定', 'Unspecified'), dur: 5, sc: i % 6,
    }));
  }
  OD.drafts = { draft, storyboard, scriptRows };
})();
