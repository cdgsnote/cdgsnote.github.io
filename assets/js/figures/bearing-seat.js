// 축 방향 단면. 두께, 베어링, 어깨, 틈은 설계 치수의 비율이다. 중심이 1 mm 치우친 것과 끼움 틈은 그리지 않았다.
// show="disc"는 디스크 한 장만, 비워 두면 축과 두 장을 모두 그린다.
const MM = 8; // 1 mm를 8로 그린다
const T = 8; // 디스크 두께
const SEAT = 5; // 베어링 자리 깊이 = 베어링 폭
const GAP = 1; // 디스크 사이, 디스크와 하우징 사이
const [NECK, JOURNAL, SHOULDER, LIP, BEARING, OUTER] = [6.5, 7.5, 8.5, 11, 12, 14.5]; // 반지름. OUTER는 그리는 범위
const line = 'stroke="#3d4450" stroke-width="1.2"';
const RED = '#d9483b';

const text = (x, y, s, more = '') => `<text x="${x * MM}" y="${y}" text-anchor="middle" font-size="11" fill="#34343c" ${more}>${s}</text>`;
const rect = (x, y, w, h, attrs) => `<rect x="${x * MM}" y="${y * MM}" width="${w * MM}" height="${h * MM}" ${attrs}/>`;
const both = (r1, r2, x, w, attrs) => rect(x, -r2, w, r2 - r1, attrs) + rect(x, r1, w, r2 - r1, attrs);
const shape = (points, attrs) => `<path d="M${points.map(([a, b]) => `${a * MM} ${b * MM}`).join('L')}Z" ${attrs}/>`;
const size = (x, w, label, color = '#3d4450') =>
  `<path d="M${x * MM} 121v8M${(x + w) * MM} 121v8M${x * MM} 125h${w * MM}" stroke="${color}" stroke-width="1.4" fill="none"/>` +
  text(x + w / 2, 142, label, `style="fill:${color};font-weight:600"`);

// 디스크 왼쪽 면이 x에 있다. 뒤집으면 턱이 왼쪽(모터 쪽)으로 온다
function disc(x, flipped, fill) {
  const lip = T - SEAT;
  return [1, -1]
    .map((s) => {
      const p = flipped
        ? [[0, LIP], [lip, LIP], [lip, BEARING], [T, BEARING], [T, OUTER], [0, OUTER]]
        : [[0, BEARING], [SEAT, BEARING], [SEAT, LIP], [T, LIP], [T, OUTER], [0, OUTER]];
      return shape(p.map(([a, b]) => [x + a, s * b]), `fill="${fill}" ${line}`);
    })
    .join('');
}
const bearing = (x) => both(JOURNAL, BEARING, x, SEAT, `fill="#6bab75" ${line}`);

function single(put) {
  const x = -T / 2;
  const b = put ? x : x - 9; // 뺐을 때는 자리 왼쪽에 떨어져 있다
  // 옅은 색은 자른 면 뒤로 보이는 구멍 안쪽이다
  let s = rect(x, -BEARING, SEAT, BEARING * 2, `fill="#e4eff9" ${line}`) + rect(x + SEAT, -LIP, T - SEAT, LIP * 2, `fill="#d3e4f4" ${line}`);
  s += disc(x, false, '#7fb2e0');
  s += rect(b, -JOURNAL, SEAT, JOURNAL * 2, `fill="#dcebdf" ${line}`) + bearing(b) + text(b + SEAT / 2, 4, '베어링');
  s += text(x + T / 2, -121, '디스크') + text(x + T + 3.5, -91, '턱');
  s += `<path d="M${(x + T + 2.5) * MM} -95H${(x + T) * MM + 2}" ${line}/>`;
  s += size(x, SEAT, '5 mm') + size(x + SEAT, T - SEAT, '3 mm');
  return s + text(0, 164, put ? '베어링이 턱에 닿아 멈춥니다' : '자리는 왼쪽 면에서만 파여 있습니다', 'style="font-size:12px"');
}

function assembly(flipped) {
  const x2 = -8.5;
  const x1 = x2 + T + GAP;
  const half = [[x2 - 5, 2.5], [x2, 2.5], [x2, JOURNAL], [x2 + 5, JOURNAL], [x2 + 5, SHOULDER], [x2 + 9, SHOULDER], [x2 + 9, JOURNAL], [x2 + 14, JOURNAL], [x2 + 14, NECK], [x2 + 18.5, NECK]];
  let s = both(LIP, OUTER, x2 - GAP - 3, 3, `fill="#c9d0da" ${line}`);
  s += shape([...half, ...half.map(([a, b]) => [a, -b]).reverse()], `fill="#e3e8ef" ${line}`);
  s += rect(x2 + 5, -SHOULDER, 4, SHOULDER * 2, `fill="#f0c9a0" ${line}`);
  s += disc(x2, flipped, '#7fb2e0') + disc(x1, false, '#f6c95c') + bearing(x2) + bearing(x1);
  s += text(x2 + 7, 4, '어깨') + text(x2 + 11.5, 4, '축') + text(x2 - 7.5, 4, '← 모터');
  s += text(x2 - 5.6, -121, '하우징') + text(x2 + T / 2, -121, '디스크 2') + text(x1 + T / 2, -121, '디스크 1');
  if (flipped) s += both(LIP, BEARING, x2, T - SEAT, `fill="${RED}"`) + size(x2, T - SEAT, '3 mm', '#b8382c');
  return s + text(0, 164, flipped ? '턱이 베어링과 3 mm 겹칩니다' : '두 베어링이 모두 어깨에 닿고 자리에도 맞습니다', 'style="font-size:12px"');
}

export default {
  sliders: [
    { key: 'put', label: '베어링', min: 0, max: 1, step: 1, value: 0, names: ['빼기', '넣기'] },
    { key: 'flip', label: '디스크 2', min: 0, max: 1, step: 1, value: 0, names: ['그대로', '뒤집음'] },
  ],
  draw({ put, flip }, show) {
    return `<svg viewBox="-170 -136 340 308">${show.includes('disc') ? single(put === 1) : assembly(flip === 1)}</svg>`;
  },
};
