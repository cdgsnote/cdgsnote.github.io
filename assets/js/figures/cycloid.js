// 사이클로이드 감속기 개념도. 치수는 보기 좋게 정한 값이며 실제 설계값이 아니다.
const R = 100; // 핀 중심원 반지름
const PIN = 8; // 핀 반지름
const deg = Math.PI / 180;

export const eccentricity = (lobes) => (0.6 * R) / (lobes + 1);

// 디스크 윤곽: 핀 수는 이의 수보다 1개 많다
export function profile(lobes, count = 720) {
  const n = lobes + 1;
  const e = eccentricity(lobes);
  return Array.from({ length: count }, (_, i) => {
    const t = (i / count) * 2 * Math.PI;
    const psi = Math.atan2(Math.sin((1 - n) * t), R / (e * n) - Math.cos((1 - n) * t));
    return [
      R * Math.cos(t) - PIN * Math.cos(t + psi) - e * Math.cos(n * t),
      -R * Math.sin(t) + PIN * Math.sin(t + psi) + e * Math.sin(n * t),
    ];
  });
}

// 입력축이 a도 돌았을 때 디스크 중심과 자세
export function pose(lobes, a) {
  const e = eccentricity(lobes);
  return { x: e * Math.cos(a * deg), y: e * Math.sin(a * deg), rot: -a / lobes };
}

const cache = {};
const path = (lobes) =>
  (cache[lobes] ??= 'M' + profile(lobes).map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z');
const around = (count, r, f) =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / count) * 2 * Math.PI;
    return f(r * Math.cos(t), r * Math.sin(t));
  }).join('');
const circle = (x, y, r, attrs) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" ${attrs}/>`;

export default {
  play: { key: 'angle', perSecond: 120 },
  sliders: [
    { key: 'angle', label: '입력축 회전', min: 0, max: 5400, step: 1, value: 0, unit: '°' },
    { key: 'lobes', label: '디스크 이의 수', min: 7, max: 21, step: 2, value: 15, unit: '개' },
  ],
  draw({ angle, lobes }, show) {
    const has = (part) => !show.length || show.includes(part);
    const e = eccentricity(lobes);
    const p = pose(lobes, angle);
    const line = 'stroke="#3d4450" stroke-width="1.2"';
    let s = '';
    if (has('ring')) {
      s += circle(0, 0, 118, `fill="#e3e8ef" ${line}`) + circle(0, 0, 108, `fill="#fff" ${line}`);
      s += around(lobes + 1, R, (x, y) => circle(x, y, PIN, `fill="#8fa3bd" ${line}`));
    }
    if (has('disc')) {
      s += `<g transform="translate(${p.x.toFixed(3)} ${p.y.toFixed(3)}) rotate(${p.rot.toFixed(3)})">`;
      s += `<path d="${path(lobes)}" fill="#f6c95c" ${line}/>`;
      if (has('output')) s += around(6, 54, (x, y) => circle(x, y, 9 + e, `fill="#fff" ${line}`));
      s += '<path d="M72 0l12-6v12z" fill="#3d4450"/></g>';
    }
    if (has('output')) {
      s += `<g transform="rotate(${p.rot.toFixed(3)})">${around(6, 54, (x, y) => circle(x, y, 9, `fill="#6bab75" ${line}`))}</g>`;
    }
    if (has('input')) {
      s += circle(p.x, p.y, 24, `fill="#5b9bd5" ${line}`) + circle(0, 0, 9, `fill="#fff" ${line}`);
      s += `<path d="M13 0l7-4v8z" fill="#fff" transform="rotate(${angle.toFixed(2)})"/>`;
    }
    const turn = (v) => (v / 360).toFixed(2);
    return `<svg viewBox="-170 -124 340 276">${s}<text y="142" text-anchor="middle" font-size="11" fill="#34343c">입력 ${turn(angle)}바퀴${has('disc') ? `, 출력 ${turn(-p.rot)}바퀴 (반대 방향)` : ''}</text></svg>`;
  },
};
