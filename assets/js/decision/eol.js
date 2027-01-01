// 단종 릴레이 글의 그림 네 개. 1, 2, 3은 개념도이고 4는 모의 일정 계산이다.
import { C, svg, text, rect, line, path, circle, group, arrow, box } from './kit.js';

// 조달 10일, 승인 8일, 입고검사 2일, 재고 15일분. 승인 시작이 s일 늦어질 때
export const schedule = (s) => {
  const ready = Math.max(10, s + 8);
  return { approvalEnd: s + 8, ready, done: ready + 2, slack: 15 - (ready + 2) };
};

const flow = {
  draw: () => svg(344,
    box(110, 6, 140, 32, '기존품 단종 공지', { fill: C.pale, bold: true }),
    path('M180 38V52H85V66M180 52H265V66'),
    box(15, 66, 140, 44, ['남은 정품', '재고 조사'], { stroke: C.yellow, fill: '#fdf6e3' }),
    box(195, 66, 140, 44, ['기존 회로를 유지할', '후보 찾기'], { stroke: C.blue, fill: '#eaf3fb' }),
    text(175, 92, '동시에', { at: 'middle', size: 11, fill: C.sub }),
    arrow(265, 110, 265, 132),
    ['기계', '전기', '공급'].map((s, i) => box(195 + i * 48, 134, 44, 30, s, { stroke: C.blue })),
    text(335, 180, '세 가지 모두 확인', { at: 'end', size: 11, fill: C.sub }),
    arrow(265, 184, 265, 206),
    rect(195, 208, 140, 34, C.navy, { rx: 6 }), text(265, 229, '변경 승인', { at: 'middle', bold: true, fill: '#fff' }),
    arrow(85, 110, 85, 284), text(77, 197, '버틸 수 있는 기간', { at: 'middle', size: 11, fill: C.sub, transform: 'rotate(-90 77 197)' }),
    arrow(265, 242, 265, 284),
    line(195, 264, 335, 264, C.red, { 'stroke-width': 3 }), text(190, 268, '승인 전 적용 안 함', { at: 'end', size: 11, fill: C.ink }),
    box(15, 286, 140, 32, '기존품으로 생산', { fill: '#fdf6e3', stroke: C.yellow, bold: true }),
    arrow(157, 302, 193, 302),
    box(195, 286, 140, 32, '새 부품 적용', { fill: '#e8f4eb', stroke: C.green, bold: true }),
    path('M335 149H350V334H334', { 'stroke-dasharray': '4 3' }),
    text(330, 338, '회로 유지가 안 되면 회로 변경, 납기 재협상', { at: 'end', size: 11, fill: C.sub })),
};

const wave = (x, y, ac, color) =>
  ac ? path(`M${x} ${y}q7 -17 14 0t14 0t14 0t14 0`, { stroke: color, 'stroke-width': 2.5 }) : line(x, y, x + 56, y, color, { 'stroke-width': 2.5 });

const coil = {
  inputs: [
    { key: 'type', type: 'choice', label: '회로에 꽂을 릴레이의 코일', value: 'AC', options: [['AC', '기존품 AC12'], ['DC', '권장품 DC12']] },
    { key: 'on', type: 'choice', label: '코일 신호', value: 0, options: [[0, '끔'], [1, '켬']] },
  ],
  geo: ({ type, on }) => ({ arm: type === 'AC' && on ? 1 : 0 }),
  draw({ type, on }, { arm }) {
    const ac = type === 'AC';
    const live = ac && on;
    const c = ac ? C.blue : C.red;
    const tipY = 82 + arm * 36;
    return svg(212,
      box(8, 62, 84, 74, [], { fill: C.pale }), text(50, 82, '기존 회로', { at: 'middle', bold: true }), text(50, 99, 'AC 12 V', { at: 'middle' }), wave(22, 120, true, C.blue),
      path('M92 84H120M92 116H120', { stroke: on ? C.line : C.gray, 'stroke-width': 2, ...(on ? {} : { 'stroke-dasharray': '3 3' }) }),
      rect(112, 40, 236, 126, 'none', { rx: 8, stroke: C.gray, 'stroke-dasharray': '5 4' }), text(230, 30, '릴레이 하나', { at: 'middle', fill: C.sub }),
      box(122, 62, 84, 74, [], { stroke: c, fill: ac ? '#eaf3fb' : '#fdeceb' }), text(164, 82, '코일', { at: 'middle', bold: true }), text(164, 99, `${type} 12 V`, { at: 'middle' }), wave(136, 120, ac, c),
      text(164, 155, '전원을 받는 쪽', { at: 'middle', size: 11, fill: C.sub }),
      live ? arrow(209, 100, 233, 100, C.blue, { 'stroke-dasharray': '3 2' }) : '',
      circle(248, 100, 4, C.line), line(248, 100, 300, tipY, C.line, { 'stroke-width': 4, 'stroke-linecap': 'round', ...(ac ? {} : { opacity: 0.25 }) }),
      circle(306, 80, 5, ac && !on ? C.green : '#fff', { stroke: C.line }), circle(306, 120, 5, live ? C.green : '#fff', { stroke: C.line }),
      line(311, 80, 338, 80), line(311, 120, 338, 120),
      ac ? '' : text(276, 106, '?', { at: 'middle', size: 26, bold: true, fill: C.red }),
      text(288, 155, '부하를 잇는 접점', { at: 'middle', size: 11, fill: C.sub }),
      text(180, 198, ac ? '전원 종류가 같습니다' : '숫자는 같아도 전원 종류가 다릅니다', { at: 'middle', size: 14, bold: true }));
  },
  say: ({ type, on }) => type === 'AC'
    ? (on ? '코일에 신호가 들어가면 접점이 다른 쪽으로 옮겨 갑니다. 코일과 접점은 서로 다른 회로입니다.' : '신호가 없으면 접점은 처음 자리에 있습니다. 신호를 켜면 접점이 움직입니다.')
    : '이 회로는 AC 코일에 맞춰져 있습니다. DC 코일이 어떻게 움직일지는 그리지 않습니다. 바로 바꿔 꽂을 수 있는 후보가 아닙니다.',
};

const hole = {
  inputs: [{ key: 'd', type: 'choice', label: '도면의 권장 홀 지름', value: 1.3, options: [[1.3, '기존품 1.3 mm'], [1.5, '후보 1.5 mm']] }],
  geo: ({ d }) => ({ r: d * 60 }),
  draw({ d }, { r }) {
    const M = 120;
    const cy = 104;
    return svg(216,
      rect(8, 8, 200, 192, '#dcebdf', { rx: 8 }), text(18, 26, '기판', { size: 11, fill: C.sub }),
      circle(108, cy, r, '#fff', { stroke: C.navy, 'stroke-width': 3 }),
      circle(108, cy, (d === 1.3 ? 1.5 : 1.3) * 60, 'none', { stroke: C.gray, 'stroke-dasharray': '4 4', 'stroke-width': 1.5 }),
      rect(108 - M / 2, cy - 0.2 * M, M, 0.4 * M, C.yellow, { stroke: C.line }),
      line(108 - M / 2, cy + 0.2 * M, 108 + M / 2, cy - 0.2 * M, C.line, { 'stroke-dasharray': '4 3' }),
      text(108, cy - 32, '1.077 mm', { at: 'middle', size: 12, bold: true }),
      circle(108, cy, 2.5, C.line),
      text(222, 46, '권장 홀', { size: 11, fill: C.sub }), text(222, 66, `지름 ${d.toFixed(1)} mm`, { size: 15, bold: true }),
      text(222, 96, '후보 핀의 공칭 단면', { size: 11, fill: C.sub }), text(222, 114, '1.0 × 0.4 mm', { bold: true }),
      text(222, 144, '점선 원', { size: 11, fill: C.sub }), text(222, 162, `${d === 1.3 ? '후보 1.5' : '기존품 1.3'} mm`, { bold: true }),
      text(222, 192, '실물 조립 미확인', { bold: true, fill: '#b5342a' }));
  },
  say: ({ d }) => d === 1.3
    ? '기존품의 권장 홀 1.3 mm에 후보 핀의 공칭 단면을 겹쳤습니다. 그림에서는 들어가지만 공차와 납땜 여유가 빠져 있습니다.'
    : '후보의 권장 홀은 1.5 mm로 더 큽니다. 두 권장값이 다르다는 사실까지만 확인했습니다.',
};

const X = (day) => 72 + day * 13;
const plan = {
  inputs: [{ key: 's', type: 'range', label: '승인 시작 지연', min: 0, max: 10, step: 1, value: 0, unit: '일', jumps: [0, 5, 10] }],
  geo: ({ s }) => {
    const p = schedule(s);
    return { s, end: p.approvalEnd, ready: p.ready, done: p.done };
  },
  draw({ s }, g) {
    const p = schedule(s);
    const late = p.slack < 0;
    const bar = (y, from, to, color, label, days) =>
      text(64, y + 16, label, { at: 'end' }) + rect(X(from), y, (to - from) * 13, 24, color, { rx: 4 }) + text(X((from + to) / 2), y + 16.5, days, { at: 'middle', bold: true, fill: color === C.yellow ? C.ink : '#fff', size: to - from < 3 ? 11 : 12 });
    return svg(228,
      [0, 5, 10, 15, 20].map((d) => line(X(d), 24, X(d), 176, C.grid) + text(X(d), 192, d, { at: 'middle', size: 11, fill: C.sub })),
      text(352, 207, '영업일', { at: 'end', size: 11, fill: C.sub }),
      bar(30, 0, 15, C.gray, '남은 재고', '15일분'),
      bar(66, 0, 10, C.yellow, '조달', '10일'),
      bar(102, g.s, g.end, C.blue, '승인', '8일'),
      bar(138, g.ready, g.done, C.purple, '검사', '2일'),
      line(X(15), 18, X(15), 178, C.red, { 'stroke-width': 2 }), text(X(15), 13, '재고가 끝나는 날', { at: 'middle', size: 11 }),
      late ? rect(X(15), 66, (g.done - 15) * 13, 96, C.red, { opacity: 0.12 }) : rect(X(g.done), 66, (15 - g.done) * 13, 96, C.green, { opacity: 0.15 }),
      text(180, 222, late ? `${-p.slack}일 부족` : p.slack ? `${p.slack}일 여유` : '여유 없음', { at: 'middle', size: 15, bold: true }));
  },
  say({ s }) {
    const p = schedule(s);
    const why = p.approvalEnd > 10 ? '승인이 조달보다 늦게 끝나 검사를 미룹니다.' : p.approvalEnd === 10 ? '승인과 조달이 같은 날 끝납니다.' : '조달이 승인보다 늦게 끝나므로 승인 지연이 아직 드러나지 않습니다.';
    return `${why} 전환은 ${p.done}영업일에 끝납니다.`;
  },
};

export default { flow, coil, hole, plan };
