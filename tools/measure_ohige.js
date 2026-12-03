const fs = require('fs');
const path = require('path');

global.window = global;
global.window.addEventListener = () => {};
global.window.removeEventListener = () => {};
require('../app/data.js');
require('../app/guides.js');
require('../app/tier_data.js');
require('../app/weapons_data.js');

const mockLocalStorageData = {};
global.localStorage = {
  getItem: (k) => mockLocalStorageData[k] !== undefined ? mockLocalStorageData[k] : null,
  setItem: (k, v) => { mockLocalStorageData[k] = String(v); },
  removeItem: (k) => { delete mockLocalStorageData[k]; },
  clear: () => {}
};

const makeMockElement = () => ({
  style: {},
  classList: { add: () => {}, remove: () => {}, toggle: () => {}, contains: () => false },
  addEventListener: () => {},
  appendChild: () => {},
  setAttribute: () => {},
  removeAttribute: () => {},
  getAttribute: () => '',
  dataset: {},
  children: [],
  childNodes: [],
  querySelectorAll: () => [],
  querySelector: () => null,
  value: '',
  textContent: '',
  innerHTML: ''
});

global.document = {
  getElementById: (id) => makeMockElement(),
  querySelector: () => makeMockElement(),
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => makeMockElement(),
  body: makeMockElement(),
  documentElement: makeMockElement()
};
global.location = { href: 'http://localhost/', search: '', hash: '', pathname: '/' };
global.history = { replaceState: () => {} };

require('../app/app.js');

function measure() {
  const scores = window.computeOhigeScores(true);
  const video2026 = window.SCRE_OHIGE_2026;
  if (!video2026 || !Array.isArray(video2026.weapons)) {
    console.error('SCRE_OHIGE_2026 not found');
    process.exit(1);
  }

  let top1Match = 0;
  let top1InTop3 = 0;
  let top1InTop5 = 0;
  let top5Overlap = 0;
  let top5Total = 0;

  console.log(`=== おひげチャンネル 2026年総決算 全${video2026.weapons.length}武器種 一致率測定 ===`);
  video2026.weapons.forEach((w) => {
    const byWeapon = scores
      .filter(s => !s.isKabuto && s.weapon === w.weapon)
      .sort((a, b) => b.ohigeScore - a.ohigeScore || (b.rarity || 0) - (a.rarity || 0));
    const top1 = byWeapon[0];
    const top5Names = byWeapon.slice(0, 5).map(s => s.name);

    const videoTop1Names = w.rankings.filter(r => r.rank === 1).map(r => r.name);
    const videoAllNames = w.rankings.map(r => r.name);

    const isMatch = top1 && videoTop1Names.includes(top1.name);
    const ranks = videoTop1Names.map(n => {
      const idx = byWeapon.findIndex(s => s.name === n);
      return `${n}(#${idx + 1}, ${idx >= 0 ? byWeapon[idx].ohigeScore.toFixed(1) : 'N/A'}pt)`;
    });
    if (isMatch) top1Match++;
    if (videoTop1Names.some(n => { const i = byWeapon.findIndex(s => s.name === n); return i >= 0 && i < 3; })) top1InTop3++;
    if (videoTop1Names.some(n => { const i = byWeapon.findIndex(s => s.name === n); return i >= 0 && i < 5; })) top1InTop5++;

    const ov = videoAllNames.filter(n => top5Names.includes(n)).length;
    top5Overlap += ov;
    top5Total += videoAllNames.length;

    const mark = isMatch ? '○ 一致' : '× 不一致';
    console.log(`[${w.weapon} ${'★'.repeat(w.stars)}] ${mark}: 実測1位=${top1 ? top1.name : 'N/A'} (${top1 ? top1.ohigeScore.toFixed(1) : '0'}pt) | 動画1位=${ranks.join(' / ')} | TOP5一致=${ov}/${videoAllNames.length}`);
  });

  const totalW = video2026.weapons.length;
  console.log(`\n1位完全一致: ${top1Match} / ${totalW} (${(top1Match / totalW * 100).toFixed(1)}%)`);
  console.log(`動画1位が実測TOP3以内: ${top1InTop3} / ${totalW} (${(top1InTop3 / totalW * 100).toFixed(1)}%)`);
  console.log(`動画1位が実測TOP5以内: ${top1InTop5} / ${totalW} (${(top1InTop5 / totalW * 100).toFixed(1)}%)`);
  console.log(`動画ランクイン勢の実測TOP5内一致: ${top5Overlap} / ${top5Total} (${(top5Overlap / top5Total * 100).toFixed(1)}%)`);
}

measure();
