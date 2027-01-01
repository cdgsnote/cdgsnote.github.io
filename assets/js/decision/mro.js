// 마지막 예비품 글의 그림 네 개. 비용과 확률은 원고의 결과표 값을 그대로 쓴다. 세 결정 사이의 중간값은 없다.
import { C, svg, text, rect, line, path, circle, group, arrow, gear } from './kit.js';

// 단위 백만원, 요청 후 120일. total은 원본 반올림값이라 구성합과 0.01 차이가 날 수 있다
export const PLAN = {
  refuse: { name: '반출 거절', total: 188.61, a: 3.46, b: 185.15, ship: 0 },
  aFirst: { name: 'A 먼저 보충', total: 57.11, a: 4.47, b: 51.64, ship: 1 },
  bFirst: { name: 'B 먼저 보충', total: 201.42, a: 178.14, b: 22.28, ship: 1 },
};
const keys = Object.keys(PLAN);
const pick = { key: 'plan', type: 'choice', label: '결정', value: 'refuse', shared: true, options: keys.map((k) => [k, PLAN[k].name]) };

const factory = (x, y, color, name) =>
  path(`M${x} ${y + 62}V${y + 18}l18 -12v12l18 -12v12l18 -12v12h22v44z`, { fill: '#fff', stroke: color, 'stroke-width': 2 }) + text(x + 38, y + 79, name, { at: 'middle', bold: true });

const cost = {
  inputs: [pick],
  geo: ({ plan }) => ({ x: plan === 'refuse' ? 78 : 282, ...Object.fromEntries(keys.map((k) => [k, k === plan ? 1 : 0.32])) }),
  draw({ plan }, g) {
    const sent = plan !== 'refuse';
    return svg(268,
      factory(40, 12, C.yellow, 'A 공장'), factory(244, 12, C.blue, 'B 공장'),
      line(118, 60, 240, 60, C.gray, { 'stroke-dasharray': '4 4' }), text(180, 50, sent ? '24시간' : '보내지 않음', { at: 'middle', size: 11, fill: C.sub }),
      gear(g.x, 52, 12, C.navy),
      text(180, 88, sent ? 'A의 마지막 한 개' : 'B는 기다립니다', { at: 'middle', size: 11, fill: C.sub }),
      keys.map((k, i) => {
        const y = 118 + i * 44;
        return text(12, y + 12, PLAN[k].name, { bold: k === plan }) + line(12, y + 16, 12, y + 34) +
          group({ opacity: g[k].toFixed(3) }, rect(12, y + 18, PLAN[k].total * 1.28, 14, C.navy, { rx: 3 })) +
          text(18 + PLAN[k].total * 1.28, y + 30, PLAN[k].total.toFixed(2), { bold: k === plan });
      }),
      text(348, 262, '회사 기대비용, 백만원 (가상 120일)', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ plan }) => ({
    refuse: 'B가 첫 보충품이 올 때까지 멈춥니다. 회사 전체의 기대비용은 188.61백만원입니다.',
    aFirst: '보내고 A부터 채우면 57.11백만원입니다. 거절할 때보다 131.50백만원 작습니다.',
    bFirst: '똑같이 보냈는데 201.42백만원입니다. 거절할 때보다 12.81백만원 큽니다.',
  })[plan],
};

// 0, 1, 7, 120일은 간격이 너무 달라 같은 폭으로 놓는다
const DAYS = [0, 1, 7, 120];
const DX = [70, 150, 230, 325];
export const stock = (plan, day) => {
  const sent = plan !== 'refuse';
  const first = plan === 'aFirst' ? 'A' : 'B';
  const second = plan === 'bFirst' ? 'A' : 'B';
  const at = { old: !sent ? 'A' : day >= 1 ? 'B' : 'move', first: day >= 7 ? first : 'way', second: day >= 120 ? second : 'way' };
  const empty = sent && !(first === 'A' && day >= 7) && !(second === 'A' && day >= 120);
  const waiting = !sent && day < 7 ? true : sent && day < 1;
  return { ...at, empty, waiting };
};
const Y = { A: 78, B: 158, way: 222 };
const route = {
  inputs: [pick, { key: 'day', type: 'choice', label: '요청 후 지난 날', value: 0, options: DAYS.map((d) => [d, d ? `${d}일` : '요청한 날']) }],
  geo({ plan, day }) {
    const s = stock(plan, day);
    const slot = { A: 0, B: 0, way: 0 };
    const put = (where) => where === 'move' ? { x: 318, y: 118 } : ({ x: where === 'way' ? 250 + 44 * slot.way++ : 306 + 24 * slot[where]++, y: Y[where] });
    const [o, f, t] = [put(s.old), put(s.first), put(s.second)];
    return { now: DX[DAYS.indexOf(day)], ox: o.x, oy: o.y, fx: f.x, fy: f.y, tx: t.x, ty: t.y };
  },
  draw({ plan, day }, g) {
    // 시간축은 왼쪽 250까지, 오른쪽 칸은 그 시점에 공장이 가진 예비품이다
    const tx = (x) => 46 + (x - 70) * 0.76;
    const s = stock(plan, day);
    const sent = plan !== 'refuse';
    const aBack = plan === 'aFirst' ? 230 : 325;
    const bBack = sent ? 150 : 230;
    const lane = (y, name, color) => text(10, y + 5, name, { bold: true, size: 15 }) + rect(tx(70), y - 11, tx(325) - tx(70), 22, color, { opacity: 0.35, rx: 3 });
    const gap = (from, to, y, label) => rect(tx(from), y - 11, tx(to) - tx(from), 22, C.red, { opacity: 0.85 }) + text((tx(from) + tx(to)) / 2, y + 4, label, { at: 'middle', size: 11, fill: '#fff', bold: true });
    return svg(246,
      text(tx(70), 20, '요청 후 시간 (간격은 실제 비율이 아님)', { size: 11, fill: C.sub }),
      DAYS.map((d, i) => text(tx(DX[i]), 40, `${d}일`, { at: 'middle', size: 11, bold: d === day }) + line(tx(DX[i]), 50, tx(DX[i]), 190, C.grid)),
      line(tx(g.now), 50, tx(g.now), 196, C.navy, { 'stroke-width': 2.5 }), circle(tx(g.now), 50, 4, C.navy),
      lane(Y.A, 'A', C.yellow), lane(Y.B, 'B', C.blue),
      sent ? gap(70, aBack, Y.A, '재고 없음') : '',
      gap(70, bBack, Y.B, sent ? '대기' : '예비품 대기'),
      sent ? arrow(tx(70) + 3, Y.A + 13, tx(150), Y.B - 13, C.navy) : '',
      text(318, 40, '지금 있는 곳', { at: 'middle', size: 11, fill: C.sub }),
      rect(290, Y.A - 20, 62, 40, s.empty ? '#fdeceb' : '#fdf6e3', { rx: 6, stroke: s.empty ? C.red : C.yellow }), rect(290, Y.B - 20, 62, 40, s.waiting ? '#fdeceb' : '#eaf3fb', { rx: 6, stroke: s.waiting ? C.red : C.blue }),
      text(226, 226, '오는 중', { at: 'end', size: 11, fill: C.sub }),
      gear(g.tx, g.ty, 11, C.gray), gear(g.fx, g.fy, 11, C.green), gear(g.ox, g.oy, 11, C.navy));
  },
  say({ plan, day }) {
    if (plan === 'refuse') return day < 7 ? 'A는 한 개를 지킵니다. B는 7일 뒤 오는 첫 보충품을 기다립니다.' : '두 보충품은 모두 B로 갑니다. A의 재고는 줄지 않습니다.';
    const end = plan === 'aFirst' ? 7 : 120;
    if (day === 0) return `A가 예비품을 내보냈습니다. B는 내일 받습니다. A의 선반은 예정대로면 ${end}일째에 다시 찹니다.`;
    return day >= end ? `A의 선반이 ${end}일째에 다시 찼습니다.` : `B는 예비품을 받았지만 A의 선반은 비어 있습니다. ${end}일째에 채워질 예정입니다.`;
  },
};

const split = {
  inputs: [pick],
  geo: ({ plan }) => ({ a: PLAN[plan].a, b: PLAN[plan].b, ship: PLAN[plan].ship }),
  draw({ plan }, g) {
    const k = 1.62;
    const p = PLAN[plan];
    const row = (y, name, value, now, color) =>
      text(12, y + 13, name) + line(12, y + 18, 12, y + 42) + rect(12, y + 20, now * k, 20, color, { rx: 3 }) + text(18 + now * k, y + 35, name === '운임' ? value : value.toFixed(2), { bold: true });
    return svg(216,
      row(4, 'A 공장이 떠안는 비용', p.a, g.a, C.yellow), row(58, 'B 공장이 떠안는 비용', p.b, g.b, C.blue), row(112, '운임', p.ship, g.ship, C.gray),
      text(12, 190, `합계 ${p.total.toFixed(2)}백만원`, { size: 15, bold: true }), text(348, 208, '기대비용, 백만원 (가상 120일)', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ plan }) => ({
    refuse: '비용 대부분을 B가 떠안습니다. B는 이미 멈춰 있기 때문입니다.',
    aFirst: 'B의 비용이 크게 줄고 A의 비용은 조금만 늡니다. A가 비어 있는 기간이 짧습니다.',
    bFirst: '비용이 B에서 A로 옮겨 갔습니다. A가 오래 비어 있는 동안 고장이 나면 손실이 큽니다.',
  })[plan],
};

// 손실이 5억원을 넘을 확률, %. 100만 경로 모의실험
const RISK = { refuse: { a: 0.251, b: 3.191 }, aFirst: { a: 0.254, b: 3.015 }, bFirst: { a: 9.641, b: 0.02 } };
const tail = {
  inputs: [pick],
  geo: ({ plan }) => RISK[plan],
  draw({ plan }, g) {
    const x = (v) => 40 + v * 25.5;
    const row = (y, name, value, now, color) => text(30, y + 18, name, { at: 'end', bold: true, size: 15 }) + rect(40, y, now * 25.5, 26, color, { rx: 3 })
      + (value > 8 ? text(x(value) - 6, y + 18, `${value.toFixed(3)}%`, { at: 'end', bold: true }) : text(Math.max(x(value), x(1)) + 7, y + 18, `${value.toFixed(3)}%`, { bold: true }));
    return svg(190,
      [0, 2, 4, 6, 8, 10].map((v) => line(x(v), 24, x(v), 124, C.grid) + text(x(v), 140, `${v}%`, { at: 'middle', size: 11, fill: C.sub })),
      row(38, 'A', RISK[plan].a, g.a, C.yellow), row(84, 'B', RISK[plan].b, g.b, C.blue),
      line(x(1), 20, x(1), 126, C.red, { 'stroke-width': 2.5 }), text(x(1) - 20, 14, '예시 한도 1%', { bold: true }),
      text(180, 164, `${plan === 'bFirst' ? 'A' : 'B'} 공장이 한도를 넘습니다`, { at: 'middle', size: 15, bold: true }),
      text(348, 184, '120일 손실이 5억원을 넘을 확률', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ plan }) => ({
    refuse: '보내지 않아도 안전한 것은 아닙니다. 이미 멈춰 있는 B의 큰 손실 확률이 3.191%입니다.',
    aFirst: '평균 비용은 가장 작았지만 B는 3.015%로 여전히 한도를 넘습니다.',
    bFirst: 'B의 위험은 거의 사라졌습니다. 그 대신 A가 9.641%를 떠안습니다.',
  })[plan],
};

export default { cost, route, split, tail };
