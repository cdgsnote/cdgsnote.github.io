// 디스크가 한 장일 때와 두 장일 때 쏠리는 방향을 비교하는 개념도. cycloid.js와 같은 비율을 쓰며 화살표 길이는 힘의 크기가 아니다.
import { profile, pose } from './cycloid.js';

const LOBES = 15;
const line = 'stroke="#3d4450" stroke-width="1.2"';
const path = 'M' + profile(LOBES).map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
const circle = (x, y, r, attrs) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" ${attrs}/>`;
const rollers = Array.from({ length: LOBES + 1 }, (_, i) => {
  const t = (i / (LOBES + 1)) * 2 * Math.PI;
  return circle(100 * Math.cos(t), 100 * Math.sin(t), 8, `fill="#8fa3bd" ${line}`);
}).join('');
const disc = (p, turn, fill) =>
  `<g transform="translate(${p.x.toFixed(3)} ${p.y.toFixed(3)}) rotate(${(p.rot + turn).toFixed(3)})"><path d="${path}" ${fill} ${line}/></g>`;
const arrow = (a, color) =>
  `<g transform="rotate(${a.toFixed(2)})"><path d="M9 0H52" stroke="${color}" stroke-width="6"/><path d="M68 0L50-10V10z" fill="${color}"/></g>`;

export default {
  play: { key: 'angle', perSecond: 60 },
  sliders: [
    { key: 'pair', label: '디스크', min: 0, max: 1, step: 1, value: 0, names: ['한 장', '두 장'] },
    { key: 'angle', label: '입력축 회전', min: 0, max: 720, step: 1, value: 0, unit: '°' },
  ],
  draw({ pair, angle }) {
    const p = pose(LOBES, angle);
    let s = circle(0, 0, 118, `fill="#e3e8ef" ${line}`) + circle(0, 0, 108, `fill="#fff" ${line}`) + rollers;
    s += disc(p, 0, 'fill="#f6c95c"');
    // 디스크 2는 반대쪽으로 치우치고 60도 돌아 있다
    if (pair) s += disc({ x: -p.x, y: -p.y, rot: p.rot }, 60, 'fill="#7fb2e0" fill-opacity=".72"');
    s += arrow(angle, '#a35f00');
    if (pair) s += arrow(angle + 180, '#1f3a5f');
    s += circle(0, 0, 9, `fill="#fff" ${line}`);
    const note = pair ? '두 장이 서로 반대쪽으로 쏠립니다' : '한쪽으로 쏠린 채 돕니다';
    return `<svg viewBox="-170 -124 340 276">${s}<text y="142" text-anchor="middle" font-size="12" fill="#34343c">${note}</text></svg>`;
  },
};
