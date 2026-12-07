/* 科普短片示例画面：自绘 SVG，避免使用任何外部或竞品素材 */
(function () {
  const sky = [
    ['#8fd3ff', '#2d6fc4'], ['#ffd59a', '#e76f51'], ['#a7c5ff', '#4361ee'],
    ['#0f1a3a', '#30306b'], ['#9be7ff', '#3a86ff'], ['#ffb4a2', '#6d597a'],
  ];
  const caption = [
    ['阳光其实包含所有颜色', 'Sunlight holds every colour'],
    ['日落时光要穿过更厚的大气', 'At sunset light crosses more air'],
    ['蓝光更容易被空气分子散射', 'Blue light scatters more easily'],
    ['太空里没有大气，所以是黑的', 'No air in space, so it is black'],
    ['所以我们看到蓝色的天空', 'So the sky looks blue'],
    ['小蓝：下次抬头时想一想', 'Next time, look up and think'],
  ];
  window.scene = function (i, opts = {}) {
    const [a, b] = sky[i % sky.length];
    const id = `g${i}${Math.random().toString(36).slice(2, 6)}`;
    const night = i === 3;
    const sun = i === 1 ? '<circle cx="250" cy="128" r="26" fill="#ffd166"/>' : night ? '<circle cx="250" cy="40" r="14" fill="#e9ecf5" opacity=".9"/>' : '<circle cx="262" cy="34" r="16" fill="#fff6c9"/>';
    const stars = night ? Array.from({ length: 22 }, (_, k) => `<circle cx="${(k * 53) % 320}" cy="${(k * 29) % 110}" r="${k % 3 ? .8 : 1.3}" fill="#fff" opacity=".8"/>`).join('') : '';
    const dots = i === 2 ? Array.from({ length: 26 }, (_, k) => `<circle cx="${30 + (k * 37) % 260}" cy="${18 + (k * 23) % 90}" r="2.2" fill="${k % 3 ? '#cfe2ff' : '#4cc9f0'}" opacity=".9"/>`).join('') + '<path d="M10 40 L300 100" stroke="#fff" stroke-width="2" stroke-dasharray="4 5" opacity=".7"/>' : '';
    const prism = i === 0 ? '<path d="M140 120 L175 60 L210 120Z" fill="#ffffff22" stroke="#fff" stroke-width="1.5"/><path d="M40 92 L150 92" stroke="#fff" stroke-width="3"/>' + ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'].map((c, k) => `<path d="M196 96 L320 ${70 + k * 14}" stroke="${c}" stroke-width="3"/>`).join('') : '';
    const host = i === 5 || i === 4 ? `<g transform="translate(${i === 5 ? 120 : 30} 70)"><circle cx="40" cy="30" r="18" fill="#f1c7a8"/><path d="M22 26 q18 -26 36 0" fill="#3d5a80"/><rect x="18" y="50" width="44" height="60" rx="16" fill="#3a86ff"/><circle cx="34" cy="31" r="2" fill="#222"/><circle cx="46" cy="31" r="2" fill="#222"/></g>` : '';
    const ground = `<path d="M0 150 Q80 130 160 146 T320 140 V180 H0Z" fill="${night ? '#1a1f3a' : '#2b4c3f'}" opacity=".9"/>`;
    const cap = opts.caption !== false ? `<rect x="40" y="152" width="240" height="20" rx="4" fill="#0008"/><text x="160" y="166" text-anchor="middle" font-size="10" fill="#fff" font-family="PingFang SC, sans-serif">${caption[i % 6][window.ODState.lang === 'en' ? 1 : 0]}</text>` : '';
    return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="180" fill="url(#${id})"/>${stars}${sun}${prism}${dots}${ground}${host}${cap}</svg>`;
  };
  window.sceneThumb = (i, inner = '', opts) => `<div class="thumb">${window.scene(i, opts)}${inner}</div>`;
})();
