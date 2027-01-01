// 과검 글의 그림 네 개. 모두 가상 조건의 계산이며 실제 검사 결과가 아니다.
import { C, svg, text, rect, line, path, circle, group } from './kit.js';

export const upper = (n) => (1 - Math.pow(0.05, 1 / n)) * 1e6; // 0건일 때 단측 95% 상한, ppm
export const EDGE = (407.76 / (294 * 30000)) * 1e6; // 약 46.2313ppm
export const scrapCost = (ppm) => (294 * 30000 * ppm) / 1e6;

const zero = {
  draw: () => {
    const k = 3.9;
    return svg(166,
      text(12, 18, '양품 42,000개에서 과검 0건이라고 가정'), circle(20, 42, 7, '#fff', { stroke: C.navy, 'stroke-width': 2 }), text(34, 46, '관측한 과검률 0 ppm', { bold: true }),
      line(12, 62, 12, 122), rect(12, 72, upper(42000) * k, 34, C.navy, { opacity: 0.25, rx: 3 }), text(20, 94, '아직 배제하지 못한 범위'),
      text(12 + upper(42000) * k, 66, '71.32', { at: 'middle', bold: true }), line(12 + upper(42000) * k, 72, 12 + upper(42000) * k, 112, C.navy, { 'stroke-width': 2.5 }),
      line(12 + 46 * k, 66, 12 + 46 * k, 116, C.green, { 'stroke-width': 2.5 }), text(12 + 46 * k, 131, '목표 46', { at: 'middle', bold: true }),
      text(348, 158, '과검률, ppm (백만 개 중 개수)', { at: 'end', size: 11, fill: C.sub }));
  },
};

const errors = {
  inputs: [{ key: 'e', type: 'choice', label: '어떤 오류의 비율을 볼까', value: 'fr', options: [['fr', '과검률'], ['miss', '미검출률']] }],
  geo: ({ e }) => ({ y: e === 'fr' ? 52 : 118 }),
  draw({ e }, { y }) {
    const cell = (x, y0, a, b, bad) => rect(x, y0, 122, 56, bad ? '#fdeceb' : '#fff', { stroke: C.gray }) + text(x + 61, y0 + (b ? 26 : 33), a, { at: 'middle', bold: bad }) + (b ? text(x + 61, y0 + 43, b, { at: 'middle', size: 11, fill: C.sub }) : '');
    const fr = e === 'fr';
    return svg(236,
      text(149, 40, '양품 판정', { at: 'middle', bold: true }), text(277, 40, '불량 판정', { at: 'middle', bold: true }), text(213, 18, '검사가 내린 판정', { at: 'middle', size: 11, fill: C.sub }),
      text(74, 84, '실제 양품', { at: 'end', bold: true }), text(74, 150, '실제 불량', { at: 'end', bold: true }),
      cell(88, 52, '바르게 통과'), cell(216, 52, '과검', '양품을 버립니다', true), cell(88, 118, '미검출', '불량을 놓칩니다', true), cell(216, 118, '바르게 걸러냄'),
      rect(84, y - 4, 258, 64, 'none', { rx: 8, stroke: C.navy, 'stroke-width': 3 }),
      text(112, 212, fr ? '과검률' : '미검출률', { at: 'end', bold: true, size: 14 }), text(124, 212, '='),
      text(224, 204, fr ? '양품인데 불량으로 판정한 수' : '불량인데 양품으로 판정한 수', { at: 'middle' }), line(140, 210, 308, 210), text(224, 226, fr ? '실제 양품 전체' : '실제 불량 전체', { at: 'middle' }));
  },
  say: ({ e }) => e === 'fr' ? '분모는 실제 양품입니다. 아무리 작아도 불량을 얼마나 놓치는지는 말해 주지 않습니다.' : '분모는 실제 불량입니다. 양품만 모아 시험하면 이 비율은 알 수 없습니다.',
};

const budget = {
  inputs: [{ key: 'p', type: 'range', label: '추가 과검률', min: 10, max: 46, step: 1, value: 10, unit: ' ppm', jumps: [10, 30, 46] }],
  geo: ({ p }) => ({ p }),
  draw({ p }, g) {
    const k = 0.78;
    const used = scrapCost(p);
    const x = (ppm) => 15 + scrapCost(ppm) * k;
    return svg(236,
      text(15, 18, '차량 한 대에서 추가로 피하는 비용 6,407.76원'), rect(15, 26, 309, 20, C.pale, { stroke: C.gray }), rect(324, 26, 21, 20, C.green),
      text(168, 40.5, '추가 검사비 6,000원', { at: 'middle', size: 11 }),
      path('M324 46L15 84M345 46L333 84', { stroke: C.green, 'stroke-dasharray': '3 3' }),
      text(252, 78, '남는 407.76원을 확대', { at: 'middle', size: 11, fill: C.sub }),
      rect(15, 86, 407.76 * k, 38, '#e3f1e7', { stroke: C.green }), rect(15, 86, scrapCost(g.p) * k, 38, C.red, { opacity: 0.85 }),
      text(p < 20 ? x(p) + 6 : 23, 109.5, `과검 비용 ${used.toFixed(2)}원`, { bold: true, fill: p < 20 ? C.ink : '#fff' }),
      [10, 20, 30, 40].map((v) => line(x(v), 124, x(v), 130) + text(x(v), 143, v, { at: 'middle', size: 11, fill: C.sub })),
      line(x(EDGE), 80, x(EDGE), 150, C.line, { 'stroke-width': 2.5 }), text(348, 164, '경계 약 46.2313 ppm', { at: 'end', bold: true }), text(15, 164, '과검률, ppm', { size: 11, fill: C.sub }),
      text(180, 200, `${(407.76 - used).toFixed(2)}원 남음`, { at: 'middle', size: 15, bold: true }), text(345, 228, '차량 한 대 기준, 가상 조건', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ p }) => p === 46 ? '검토 기준인 46 ppm에서는 아직 조금 남습니다. 경계는 46.2313 ppm이며 이 슬라이더의 바깥에 있습니다.' : '과검이 늘수록 버리는 양품의 값이 남는 돈을 채워 갑니다.',
};

const sample = {
  inputs: [{ key: 'n', type: 'range', label: '양품 표본 수', min: 42000, max: 65124, step: 1, value: 42000, unit: '개', jumps: [42000, 65123, 65124] }],
  geo: ({ n }) => ({ n }),
  draw({ n }, g) {
    const x = (v) => 42 + (v - 42000) * 0.0127;
    const y = (ppm) => 176 - (ppm - 40) * 4.4;
    const u = upper(n);
    const ok = u <= 46; // 반올림하기 전 값으로 판정한다
    const near = Math.abs(u - 46) < 0.01;
    const curve = Array.from({ length: 48 }, (_, i) => 42000 + (23124 * i) / 47).map((v) => `${x(v).toFixed(1)} ${y(upper(v)).toFixed(1)}`).join('L');
    return svg(244,
      [40, 50, 60, 70].map((v) => line(42, y(v), 346, y(v), C.grid) + text(36, y(v) + 4, v, { at: 'end', size: 11, fill: C.sub })),
      text(42, 18, '배제하지 못한 과검률의 상한, ppm', { size: 11, fill: C.sub }),
      [45000, 50000, 55000, 60000, 65000].map((v) => text(x(v), 192, v.toLocaleString('en-US'), { at: 'middle', size: 11, fill: C.sub })), text(346, 207, '표본 수 (세로축은 40부터)', { at: 'end', size: 11, fill: C.sub }),
      path(`M42 ${y(46)}H346`, { stroke: C.green, 'stroke-width': 2.5 }), text(48, y(46) + 15, '목표 46', { bold: true }),
      path(`M${curve}`, { stroke: C.navy, 'stroke-width': 2.5 }),
      line(x(g.n), y(upper(g.n)), x(g.n), 176, C.navy, { 'stroke-dasharray': '3 3' }), circle(x(g.n), y(upper(g.n)), 6.5, ok ? C.green : C.red, { stroke: '#fff', 'stroke-width': 2 }),
      text(180, 234, `상한 ${u.toFixed(near ? 6 : 2)} ppm, ${ok ? '기준 충족' : '기준 미충족'}`, { at: 'middle', size: 15, bold: true }));
  },
  say: ({ n }) => upper(n) <= 46
    ? '모두 과검 0건이고 표본이 서로 독립이라는 조건에서 처음으로 46 ppm 아래로 내려왔습니다.'
    : '과검은 여전히 0건입니다. 그래도 이 표본 수로는 46 ppm보다 큰 과검률을 배제하지 못합니다.',
};

export default { zero, errors, budget, sample };
