// 디스크 두 장을 겹쳐 보는 개념도. cycloid.js와 같은 비율을 쓰며 실제 설계 좌표가 아니다.
import { eccentricity, profile } from './cycloid.js';

const LOBES = 15;
const R = 100; // 핀 중심원 반지름
const PIN = 8; // 롤러 반지름
const HOLE_R = 54; // 출력 핀 원 반지름
const OUT = 9; // 출력 핀 반지름
const e = eccentricity(LOBES);
const rad = Math.PI / 180;
const shape = profile(LOBES);
const path = 'M' + shape.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + 'Z';
const ring = (count, r) =>
  Array.from({ length: count }, (_, i) => [r * Math.cos((i / count) * 2 * Math.PI), r * Math.sin((i / count) * 2 * Math.PI)]);
const rollers = ring(LOBES + 1, R);
const pins = ring(6, HOLE_R);
const rotate = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const radius = shape.map((p) => Math.hypot(...p));
const direction = shape.map((p) => Math.atan2(p[1], p[0]));

// 디스크 2는 중심이 (-e, 0)이고 turn도 돌아 있다. 롤러와 겹치면 true
export function hitsRoller(turn, roller) {
  const [x, y] = rotate([roller[0] + e, roller[1]], -turn * rad);
  let near = Infinity;
  let at = 0;
  let closest = 9;
  const a = Math.atan2(y, x);
  shape.forEach((p, i) => {
    near = Math.min(near, Math.hypot(p[0] - x, p[1] - y));
    const gap = Math.abs(Math.atan2(Math.sin(direction[i] - a), Math.cos(direction[i] - a)));
    if (gap < closest) [closest, at] = [gap, i];
  });
  return Math.hypot(x, y) < radius[at] || near < PIN - 0.3;
}

// 출력 핀이 디스크 2의 구멍 안에 들어가지 못하면 true
export function hitsHole(turn, pin) {
  return !pins.some((h) => {
    const [x, y] = rotate(h, turn * rad);
    return Math.hypot(x - e - pin[0], y - pin[1]) <= e + 0.01;
  });
}

const circle = ([x, y], r, attrs) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" ${attrs}/>`;
const line = 'stroke="#3d4450" stroke-width="1.2"';

export default {
  sliders: [{ key: 'turn', label: '디스크 2 회전', min: 0, max: 180, step: 4, value: 0, unit: '°' }],
  draw({ turn }) {
    const badRollers = rollers.map((p) => hitsRoller(turn, p));
    const badPins = pins.map((p) => hitsHole(turn, p));
    const holes = pins.map((p) => circle(p, OUT + e, `fill="#fff" fill-opacity=".55" ${line}`)).join('');
    let s = circle([0, 0], 118, `fill="#e3e8ef" ${line}`) + circle([0, 0], 108, `fill="#fff" ${line}`);
    s += `<g transform="translate(${e} 0)"><path d="${path}" fill="#f6c95c" ${line}/></g>`;
    s += `<g transform="translate(${-e} 0) rotate(${turn})"><path d="${path}" fill="#7fb2e0" fill-opacity=".72" ${line}/>${holes}`;
    s += `<path d="M72 0l12-6v12z" fill="#1f3a5f"/></g>`;
    s += rollers.map((p, i) => circle(p, PIN, `fill="${badRollers[i] ? '#d9483b' : '#8fa3bd'}" ${line}`)).join('');
    s += pins.map((p, i) => circle(p, OUT, `fill="${badPins[i] ? '#d9483b' : '#6bab75'}" ${line}`)).join('');
    s += circle([0, 0], 9, `fill="#fff" ${line}`);
    const teeth = badRollers.some(Boolean) ? '겹침' : '맞음';
    const hole = badPins.some(Boolean) ? '어긋남' : '맞음';
    return `<svg viewBox="-170 -124 340 276">${s}<text y="142" text-anchor="middle" font-size="12" fill="#34343c">이빨과 롤러: ${teeth}, 핀 구멍: ${hole}</text></svg>`;
  },
};
