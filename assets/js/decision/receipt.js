// 입고 전표 글의 그림 세 개. 분기 수치는 assets/data/receipt-cancel-by-quarter.csv 와 같다.
import { C, svg, text, rect, line, box } from './kit.js';

const slip = (x, y, label) => box(x, y, 50, 24, label, { fill: '#eaf3fb', stroke: C.blue, size: 11 });
const unit = {
  inputs: [{ key: 'by', type: 'choice', label: '무엇을 한 건으로 셀까', value: 'po', options: [['po', '발주 문서'], ['line', '품목 행']] }],
  draw({ by }) {
    const po = by === 'po';
    const hit = (x, y, w, h, on) => rect(x, y, w, h, on ? '#fdf1f0' : '#f6f8fb', { rx: 6, stroke: on ? C.red : C.gray, 'stroke-width': on ? 2 : 1 });
    const count = (y, n) => text(346, y, `입고 ${n}회`, { at: 'end', bold: true, fill: n > 1 ? C.red : C.ink });
    return svg(232,
      text(10, 18, '발주 1', { bold: true }), po ? hit(8, 26, 344, 68, true) + count(65, 2) : hit(8, 26, 344, 32) + hit(8, 62, 344, 32) + count(46, 1) + count(82, 1),
      text(20, 46, '볼트 행'), slip(90, 30, '입고'), text(20, 82, '너트 행'), slip(90, 66, '입고'),
      text(10, 126, '발주 2', { bold: true }), hit(8, 134, 344, 32, true) + count(154, 2),
      text(20, 154, '볼트 행'), slip(90, 138, '입고'), slip(148, 138, '입고'),
      text(180, 198, po ? '반복 입고로 잡힌 것: 발주 1과 발주 2' : '반복 입고로 잡힌 것: 발주 2의 볼트 행', { at: 'middle', bold: true, size: 13 }),
      text(180, 218, '빨간 테두리가 입고 2회 이상입니다', { at: 'middle', size: 11, fill: C.sub }));
  },
  say: ({ by }) => by === 'po'
    ? '발주 1은 볼트와 너트를 한 번씩 받았을 뿐인데 문서로 묶으면 입고 2회가 됩니다.'
    : '품목 행으로 나누면 발주 1은 각각 1회입니다. 같은 품목에서 입고가 반복된 것은 발주 2뿐입니다.',
};

// 분기별 [검토 대상, 검토 행, 후속 취소, 입고 횟수 우선, 취소 이력 우선]
export const Q = { '2분기': [2535, 206, 31, 1, 21], '3분기': [6163, 500, 32, 19, 17], '4분기': [9418, 782, 49, 17, 21] };
// 4분기를 구매 유형 안에서 같은 수만 비교한 값 [검토 행, 입고 횟수 우선, 취소 이력 우선]
export const T = { '서비스': [178, 3, 19], '표준 품목': [477, 0, 1] };
const METRIC = {
  hit: { top: 24, unit: '건', f: ([n, k, y, a, b]) => [a, b, (k * y) / n], d: 0 },
  precision: { top: 12, unit: '%', f: ([n, k, y, a, b]) => [(a / k) * 100, (b / k) * 100, (y / n) * 100], d: 1 },
  recall: { top: 75, unit: '%', f: ([n, k, y, a, b]) => [(a / y) * 100, (b / y) * 100, (k / n) * 100], d: 0 },
  type: { top: 24, unit: '건', d: 0 },
};
const BLUE = '#257de0';
const ORANGE = '#f47230';
export const bars = (m) => m === 'type' ? Object.entries(T).map(([name, [k, a, b]]) => [name, k, a, b]) : Object.entries(Q).map(([name, r]) => [name, r[1], ...METRIC[m].f(r)]);
const quarter = {
  inputs: [{ key: 'm', type: 'choice', label: '무엇으로 비교할까', value: 'hit', options: [['hit', '찾은 건수'], ['precision', '적중률'], ['recall', '발견 비율'], ['type', '4분기 유형별']] }],
  geo({ m }) {
    const h = (v) => (v / METRIC[m].top) * 130;
    return Object.fromEntries([0, 1, 2].flatMap((i) => { const r = bars(m)[i]; return [[`a${i}`, r ? h(r[2]) : 0], [`b${i}`, r ? h(r[3]) : 0], [`c${i}`, r?.[4] ? h(r[4]) : 0]]; }));
  },
  draw({ m }, g) {
    const rows = bars(m);
    const wide = 320 / rows.length;
    const base = 186;
    const f = (v) => v.toFixed(METRIC[m].d) + (METRIC[m].unit === '%' ? '%' : '');
    return svg(228,
      rect(20, 8, 11, 11, BLUE, { rx: 2 }), text(36, 18, '입고 횟수 우선'), rect(128, 8, 11, 11, ORANGE, { rx: 2 }), text(144, 18, '취소 이력 우선'),
      m === 'type' ? '' : line(236, 14, 256, 14, C.sub, { 'stroke-dasharray': '4 3', 'stroke-width': 1.6 }) + text(262, 18, '무작위 기대값'),
      line(20, base, 340, base),
      rows.map(([name, k, a, b, c], i) => {
        const x = 20 + wide * (i + 0.5);
        return rect(x - 33, base - g[`a${i}`], 30, g[`a${i}`], BLUE, { rx: 2 }) + rect(x + 3, base - g[`b${i}`], 30, g[`b${i}`], ORANGE, { rx: 2 }) +
          (c === undefined ? '' : line(x - 42, base - g[`c${i}`], x + 42, base - g[`c${i}`], C.ink, { 'stroke-dasharray': '4 3', 'stroke-width': 1.6 })) +
          text(x - 18, base - Math.max(g[`a${i}`], g[`c${i}`] ?? 0) - 5, f(a), { at: 'middle', bold: true }) + text(x + 18, base - Math.max(g[`b${i}`], g[`c${i}`] ?? 0) - 5, f(b), { at: 'middle', bold: true }) +
          text(x, base + 17, name, { at: 'middle', bold: true }) + text(x, base + 33, `방식마다 ${k}행`, { at: 'middle', size: 11, fill: C.sub });
      }));
  },
  say: ({ m }) => ({
    hit: '2분기와 4분기는 취소 이력 우선이, 3분기는 입고 횟수 우선이 더 많이 찾았습니다. 어느 쪽도 계속 이기지 못했습니다.',
    precision: '검토한 행 중 후속 취소가 나온 비율입니다. 가장 높은 2분기도 10.2%이고 4분기는 2.7%입니다. 나머지는 열어 봐도 후속 취소가 없습니다.',
    recall: '그 분기에 나온 후속 취소 중 찾아낸 비율입니다. 4분기에는 취소 이력 우선도 절반 넘게 놓쳤습니다.',
    type: '4분기의 차이는 거의 서비스에서 나왔습니다. 표준 품목 477행에서는 0건과 1건입니다.',
  })[m],
};

export const stock = ({ got, back, link }) => {
  const returned = Math.min(back, got);
  return { returned, net: got - returned, shown: got - (link === 'y' ? returned : 0) };
};
const SIDE = 20;
const returns = {
  inputs: [
    { key: 'got', type: 'range', label: '완료된 입고', value: 10, min: 0, max: 10, step: 1, unit: '개' },
    { key: 'back', type: 'range', label: '완료된 반품', value: 2, min: 0, max: 10, step: 1, unit: '개' },
    { key: 'link', type: 'choice', label: '반품할 때 발주서 수량에 반영', value: 'n', options: [['n', '반영 안 함'], ['y', '반영함']] },
  ],
  draw(v) {
    const { returned, net, shown } = stock(v);
    const pile = (x, filled, out, color) => Array.from({ length: 10 }, (_, i) => {
      const [px, py] = [x + (i % 5) * (SIDE + 5), 62 + Math.floor(i / 5) * (SIDE + 5)];
      return i < filled ? rect(px, py, SIDE, SIDE, color, { rx: 3 }) : rect(px, py, SIDE, SIDE, '#fff', { rx: 3, stroke: i < filled + out ? C.red : C.grid, 'stroke-width': 1.4, 'stroke-dasharray': '3 2' });
    }).join('');
    const card = (x, title, n, color) => rect(x, 8, 160, 142, '#fff', { rx: 8, stroke: color, 'stroke-width': 2 }) + text(x + 12, 28, title, { bold: true, size: 13 }) + text(x + 12, 47, `${n}개`, { bold: true, size: 15 });
    const gap = shown - net;
    return svg(184,
      card(8, '창고의 순이동량', net, C.green), pile(28, net, returned, C.green),
      card(192, '발주서의 입고량', shown, C.navy), pile(212, shown, 0, C.navy),
      text(88, 138, returned ? `빨간 점선 ${returned}개는 나간 수량` : '나간 수량 없음', { at: 'middle', size: 11, fill: C.sub }),
      text(272, 138, '발주 수량 10개', { at: 'middle', size: 11, fill: C.sub }),
      text(180, 174, gap ? `두 숫자의 차이 ${gap}개` : '두 숫자가 같습니다', { at: 'middle', bold: true, size: 14, fill: gap ? C.red : C.ink }));
  },
  say(v) {
    const { returned, net, shown } = stock(v);
    const cut = v.back > v.got ? '받은 것보다 많이 돌려보낼 수는 없어 반품은 입고량까지만 계산했습니다. ' : '';
    if (!returned) return `${cut}반품이 없으면 설정과 관계없이 두 숫자가 같습니다.`;
    return cut + (v.link === 'y'
      ? `반품 ${returned}개를 발주서에도 반영했습니다. 창고와 발주서가 모두 ${net}개입니다.`
      : `창고에서는 ${returned}개가 나가 순이동량이 ${net}개입니다. 발주서에는 ${shown}개가 그대로 남습니다. 발주서만 보면 부족분 ${returned}개가 보이지 않습니다.`);
  },
};

export default { unit, quarter, returns };
