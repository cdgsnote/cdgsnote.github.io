// 수주 글의 그림 네 개. 자금과 이익은 원고에 있는 값만 쓴다. 선수금 비율 사이의 값은 만들지 않는다.
import { C, svg, text, rect, line, path, circle, group } from './kit.js';

const LIMIT = 6;
const pair = {
  draw: () => {
    const row = (y, name, value, w, label, color) => text(12, y + 15, name, { bold: true }) + rect(74, y, w, 22, color, { rx: 3 }) + text(80 + w, y + 15.5, label, { bold: true });
    const f = 33;
    const e = 0.0108;
    return svg(238,
      text(12, 16, '가장 많이 필요한 자금, 억원', { size: 11, fill: C.sub }),
      row(34, 'A+D', 0, 5.66 * f, '', C.gray), text(68 + 5.66 * f, 49.5, '5.66', { at: 'end', bold: true }),
      row(64, 'B+C+D', 0, 4.22 * f, '4.22', C.navy),
      line(74, 28, 74, 92), line(74 + LIMIT * f, 24, 74 + LIMIT * f, 92, C.red, { 'stroke-width': 2.5 }), text(80 + LIMIT * f, 32, '한도 6억원', { bold: true }),
      line(12, 112, 348, 112, C.grid),
      text(12, 136, '금융비를 뺀 공헌이익, 만원', { size: 11, fill: C.sub }),
      row(150, 'A+D', 0, 15289 * e, '15,289', C.gray), row(180, 'B+C+D', 0, 18914 * e, '18,914', C.navy), line(74, 144, 74, 208),
      text(348, 232, '견적 시점의 가격이 그대로라고 가정', { at: 'end', size: 11, fill: C.sub }));
  },
};

// 2025년 11월이 0. pay는 소재값을 내는 달, deliver는 납품하고 잔금을 받는 달이다. 기본 납품월, 가공 여유, 외상 기간에서 나온다
const ORDER = {
  A: { pay: [1, 2, 3], deliver: 5, color: C.yellow },
  B: { pay: [1, 2, 3], deliver: 3, color: C.blue },
  C: { pay: [3, 4, 5], deliver: 6, color: C.green },
  D: { pay: [7, 8, 9], deliver: 8, color: C.purple },
};
const SET = {
  AB: { orders: 'AB', peak: '2월에 8.77억원', over: true, say: 'A의 잔금이 들어오기 전에 B의 소재값도 냅니다. 2월에 8.77억원이 필요해 한도를 넘습니다.' },
  AC: { orders: 'AC', peak: '4월에 9.30억원', over: true, say: 'A의 잔금을 기다리는 동안 C의 소재값이 겹칩니다. 4월에 9.30억원이 필요해 한도를 넘습니다.' },
  AD: { orders: 'AD', peak: '최대 5.66억원', over: false, say: 'A의 잔금이 4월에 들어온 뒤 D의 지급이 시작됩니다. 겹치지 않아 한도를 지킵니다.' },
  BCD: { orders: 'BCD', peak: '최대 4.22억원', over: false, say: 'B의 잔금이 2월에 들어오고 C의 잔금은 5월에 들어옵니다. 앞 주문이 비운 자리를 다음 주문이 씁니다.' },
};
const overlap = {
  inputs: [{ key: 'set', type: 'choice', label: '함께 받을 주문', value: 'AB', options: [['AB', 'A+B'], ['AC', 'A+C'], ['AD', 'A+D'], ['BCD', 'B+C+D']] }],
  geo: ({ set }) => Object.fromEntries(Object.keys(ORDER).map((k) => [k, SET[set].orders.includes(k) ? 1 : 0.13])),
  draw({ set }, g) {
    const x = (m) => 42 + m * 31;
    const s = SET[set];
    return svg(262,
      ['11', '12', '1', '2', '3', '4', '5', '6', '7', '8'].map((m, i) => text(x(i) + 15, 32, m, { at: 'middle', size: 11, fill: C.sub }) + line(x(i), 38, x(i), 206, C.grid)), line(x(10), 38, x(10), 206, C.grid),
      text(42, 14, '2025년', { size: 11, fill: C.sub }), text(x(2), 14, '2026년 (월)', { size: 11, fill: C.sub }),
      Object.entries(ORDER).map(([k, o], i) => {
        const y = 44 + i * 41;
        return group({ opacity: g[k].toFixed(3) },
          text(14, y + 22, k, { size: 16, bold: true }),
          rect(x(o.pay[0]) + 2, y + 6, (Math.max(o.deliver, o.pay[0]) - o.pay[0]) * 31 + 27, 22, o.color, { rx: 11, opacity: 0.28 }),
          o.pay.map((m) => circle(x(m) + (m === o.deliver ? 9 : 15), y + 17, 5.5, o.color)),
          rect(x(o.deliver) + (o.pay.includes(o.deliver) ? 17 : 10), y + 12, 10, 10, '#fff', { stroke: C.line, 'stroke-width': 2, transform: `rotate(45 ${x(o.deliver) + (o.pay.includes(o.deliver) ? 22 : 15)} ${y + 17})` }));
      }),
      circle(48, 222, 5, C.sub), text(58, 226, '소재값 지급', { size: 11 }), rect(140, 217, 9, 9, '#fff', { stroke: C.line, 'stroke-width': 2, transform: 'rotate(45 144.5 221.5)' }), text(156, 226, '납품하고 잔금 받음', { size: 11 }),
      text(180, 254, `${s.peak}, ${s.over ? '한도 초과' : '한도 안'}`, { at: 'middle', size: 15, bold: true }));
  },
  say: ({ set }) => SET[set].say,
};

// 2025-11부터 2026-09까지 B+C+D의 월별 필요자금, 억원
const CASE = {
  normal: [0.0, 0.0, 3.327, 5.252, 2.18, 4.531, 4.552, 2.319, 4.771, 0.0, 0.0],
  late: [0.0, 0.0, 3.327, 5.252, 7.427, 9.777, 4.552, 6.871, 9.322, 7.267, 7.267],
  shock: [0.0, 0.0, 3.694, 5.655, 7.963, 10.269, 4.734, 6.95, 9.184, 6.662, 6.662],
};
const months = {
  inputs: [{ key: 'c', type: 'choice', label: '가격과 회수 조건', value: 'normal', options: [['normal', '관측 가격, 정상 회수'], ['late', '관측 가격, 2개월 지연'], ['shock', '급등 가정, 2개월 지연']] }],
  geo: ({ c }) => Object.fromEntries(CASE[c].map((v, i) => [`m${i}`, v])),
  draw({ c }, g) {
    const y = (v) => 196 - v * 15.5;
    const top = Math.max(...CASE[c]);
    return svg(234,
      [0, 2, 4, 8, 10].map((v) => line(28, y(v), 350, y(v), C.grid) + text(22, y(v) + 4, v, { at: 'end', size: 11, fill: C.sub })),
      text(28, 14, '필요자금, 억원', { size: 11, fill: C.sub }),
      CASE[c].map((v, i) => rect(33 + i * 29, y(g[`m${i}`]), 22, g[`m${i}`] * 15.5, v > LIMIT ? C.red : C.navy, { rx: 2 })
        + text(44 + i * 29, 212, [11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9][i], { at: 'middle', size: 11, fill: C.sub })
        + (v === top ? text(44 + i * 29, y(v) - (v > LIMIT ? 5 : 1.5), v.toFixed(3), { at: 'middle', bold: true, size: v > LIMIT ? 12 : 10 }) : '')),
      line(28, y(6), 350, y(6), C.red, { 'stroke-width': 2.5 }), text(32, y(6) - 6, '한도 6억원', { bold: true }), line(28, y(0), 350, y(0)),
      text(348, 228, '월 (2025년 11월~2026년 9월)', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ c }) => ({
    normal: '가장 많이 필요한 달은 2월이고 5.252억원입니다. 한도 안에 있습니다.',
    late: '가격은 그대로인데 잔금만 두 달 늦어졌습니다. B의 잔금을 기다리는 동안 C의 소재값까지 나가 4월에 9.777억원이 됩니다.',
    shock: '금속 달러 가격 20% 상승과 환율 10% 상승까지 겹치면 4월에 10.269억원이 필요합니다.',
  })[c],
};

const ADVANCE = {
  30: { v: 6.118, label: '6.118억원', gap: '약 1,180만원 부족', ok: false },
  31.42: { v: 5.99985, label: '6억원 바로 아래', gap: '여유 약 1.5만원', ok: true },
  32: { v: 5.952, label: '5.952억원', gap: '여유 약 484만원', ok: true },
  35: { v: 5.702, label: '5.702억원', gap: '여유 약 0.298억원', ok: true },
};
const advance = {
  inputs: [{ key: 'p', type: 'choice', label: 'D 주문의 선수금', value: 30, options: [30, 31.42, 32, 35].map((p) => [p, `${p}%`]) }],
  geo: ({ p }) => ({ v: ADVANCE[p].v }),
  draw({ p }, g) {
    const a = ADVANCE[p];
    const y = (v) => 190 - (v - 5.6) * 270;
    return svg(232,
      [5.6, 5.8, 6.2].map((v) => line(52, y(v), 196, y(v), C.grid) + text(46, y(v) + 4, v.toFixed(1), { at: 'end', size: 11, fill: C.sub })),
      rect(84, y(g.v), 76, 190 - y(g.v), a.ok ? C.navy : C.red, { rx: 3 }),
      path('M80 182l10 -5l10 10l10 -10l10 10l10 -10l10 10l10 -10l14 7', { stroke: '#fff', 'stroke-width': 4 }),
      line(52, y(6), 196, y(6), C.red, { 'stroke-width': 2 }), text(46, y(6) + 4, '6.0', { at: 'end', size: 11, bold: true }), text(200, y(6) + 4, '한도', { bold: true }),
      text(122, 208, '세로축은 5.6억원부터', { at: 'middle', size: 11, fill: C.sub }),
      text(222, 118, '필요자금', { size: 11, fill: C.sub }), text(222, 138, a.label, { size: 15, bold: true }),
      text(222, 166, a.ok ? '한도 충족' : '한도 초과', { size: 13, bold: true, fill: a.ok ? '#2c7443' : '#b5342a' }), text(222, 186, a.gap));
  },
  say: ({ p }) => ({
    30: '최초 견적의 선수금입니다. 가장 불리한 경로에서 한도를 넘습니다.',
    31.42: '막대가 한도선에 닿은 것처럼 보이지만 약 1.5만원 아래입니다. 작은 비용 하나에도 깨집니다.',
    32: '검토한 여덟 경로에서 모두 한도를 지킵니다. 가장 불리한 경우의 여유는 약 484만원입니다.',
    35: '여유가 더 커집니다. 고객이 이 비율을 받아들일지는 확인하지 않았습니다.',
  })[p],
};

export default { pair, overlap, months, advance };
