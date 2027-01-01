// 저탄소 강재 글의 그림 네 개. 2026년 3분기 가격과 가정값으로 만든 계산이다.
import { C, svg, text, rect, line, circle, group } from './kit.js';

export const SAVED = (2.1 - 0.45) - (1.3 - 0.03) * 0.975; // 투입 톤당 인증서 0.41175
export const CEILING = SAVED * 82.32 * 0.8; // 약 27.12. 표시용 반올림값을 식에 다시 넣지 않는다
export const net = (v) => v * (CEILING - 25) - 5000;
const eur = (v, d = 2) => `${v < 0 ? '−' : ''}€${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`;

const margin = {
  draw: () => {
    const k = 10.4;
    return svg(172,
      text(12, 18, '줄어드는 탄소비용'), rect(12, 26, CEILING * k, 28, C.green, { rx: 3 }), text(20, 45, '€27.12', { bold: true, fill: '#fff', size: 14 }),
      text(12, 82, '더 내는 소재비'), rect(12, 90, 25 * k, 28, C.gray, { rx: 3 }), text(20, 109, '€25', { bold: true, size: 14 }),
      line(12 + 25 * k, 20, 12 + 25 * k, 140, C.line, { 'stroke-dasharray': '4 3' }), line(12 + CEILING * k, 20, 12 + CEILING * k, 140, C.line, { 'stroke-dasharray': '4 3' }),
      rect(12 + 25 * k, 126, (CEILING - 25) * k, 10, C.green), text(12 + 25 * k - 6, 136, '남는 차액 약 €2.12', { at: 'end', bold: true }),
      text(348, 164, '투입 소재 1톤 기준. 관리비와 승인비 제외', { at: 'end', size: 11, fill: C.sub }));
  },
};

const adjust = {
  inputs: [{ key: 'after', type: 'choice', label: '무상할당 조정', value: 0, options: [[0, '조정 전'], [1, '조정 후']] }],
  geo: ({ after }) => ({ cut: after ? 1.23825 : 0 }),
  draw({ after }, { cut }) {
    const k = 200;
    const end = 15 + 1.65 * k;
    return svg(172,
      text(15, 20, '소재를 바꿔 줄어드는 직접배출 1.65'), rect(15, 28, 1.65 * k, 30, C.gray, { opacity: 0.55, rx: 3 }),
      text(15, 90, after ? '인증서로 남는 몫 0.41175' : '조정을 빼기 전 1.65', { bold: true }),
      rect(15, 98, (1.65 - cut) * k, 30, C.green, { rx: 3 }),
      rect(end - cut * k, 98, cut * k, 30, C.pale, { stroke: C.gray, 'stroke-dasharray': '4 3', opacity: cut > 0.01 ? 1 : 0 }),
      after ? text(end - 1.23825 * k / 2, 117.5, '조정 차이 1.23825', { at: 'middle' }) : '',
      line(end, 24, end, 134, C.line, { 'stroke-dasharray': '4 3' }),
      text(348, 160, '투입 소재 1톤당 인증서 상당량', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ after }) => after
    ? '기존 강재는 무상할당 조정도 많이 받고 있었습니다. 그 차이를 빼면 인증서는 0.41175만 줄어듭니다.'
    : '배출량만 보면 1톤당 1.65가 줄어듭니다. 이 값 전부가 비용 절감이 되는지 조정 후와 비교하면 드러납니다.',
};

const volume = {
  inputs: [{ key: 'v', type: 'range', label: '연간 투입 물량', min: 500, max: 4000, step: 1, value: 1000, unit: '톤', jumps: [500, 2362, 2363, 2500, 4000] }],
  geo: ({ v }) => ({ v }),
  draw({ v }, g) {
    const x = (t) => 52 + (t - 500) * (290 / 3500);
    const y = (e) => 108 - e * 0.0185;
    const now = net(v);
    const ok = now >= 0;
    const even = 5000 / (CEILING - 25);
    return svg(252,
      [-4000, -2000, 2000, 4000].map((e) => line(52, y(e), 342, y(e), C.grid) + text(46, y(e) + 4, e.toLocaleString('en-US').replace('-', '−'), { at: 'end', size: 11, fill: C.sub })),
      text(46, y(0) + 4, '€0', { at: 'end', size: 11, bold: true }), line(52, y(0), 342, y(0), C.line, { 'stroke-width': 1.6 }),
      [500, 1000, 2000, 3000, 4000].map((t) => text(x(t), 200, t.toLocaleString('en-US'), { at: 'middle', size: 11, fill: C.sub })), text(342, 215, '연간 투입 톤', { at: 'end', size: 11, fill: C.sub }),
      line(x(500), y(net(500)), x(4000), y(net(4000)), C.navy, { 'stroke-width': 2.5 }),
      line(x(even), 28, x(even), 186, C.green, { 'stroke-dasharray': '4 3', 'stroke-width': 1.6 }), text(x(even) + 4, 22, '약 2,362.72톤', { at: 'end', bold: true }),
      line(x(g.v), y(0), x(g.v), y(net(g.v)), ok ? C.green : C.red, { 'stroke-width': 5, opacity: 0.55 }), circle(x(g.v), y(net(g.v)), 6, ok ? C.green : C.red, { stroke: '#fff', 'stroke-width': 2 }),
      text(180, 240, `${eur(now)} ${ok ? '남음' : '부족'}`.replace('−', ''), { at: 'middle', size: 15, bold: true }));
  },
  say: ({ v }) => `1톤마다 약 €2.12가 쌓여 ${eur(v * (CEILING - 25))}가 됩니다. 여기서 연간 관리비 €5,000를 뺍니다.`,
};

// 기존 강재 €800/톤. 수율 78%이면 같은 양품을 만드는 기존 소재는 0.78/0.80 = 0.975톤이다
export const ceilingAt = (scrap) => {
  const r = 0.78 / 0.8;
  const carbon = ((2.1 * r - 0.45) - (1.3 * r - 0.03) * 0.975) * 82.32 * 0.8;
  return { carbon, loss: 800 * (1 - r), back: scrap * (0.22 - 0.2 * r) };
};
const CASES = { keep: [80, 27.12], s0: [78, 5.75, 0], s320: [78, 13.75, 320], s400: [78, 15.75, 400] };
const yields = {
  inputs: [{ key: 'c', type: 'choice', label: '저탄소 소재의 수율과 스크랩 순매각가', value: 'keep', options: [['keep', '80% 유지'], ['s0', '78%, €0 (수익 없음)'], ['s320', '78%, €320'], ['s400', '78%, €400']] }],
  geo: ({ c }) => ({ good: CASES[c][0], top: c === 'keep' ? CEILING : ceilingAt(CASES[c][2]).carbon + ceilingAt(CASES[c][2]).back - 20 }),
  draw({ c }, g) {
    const [good, top] = CASES[c];
    const k = 10.4;
    const w = 3.3;
    return svg(232,
      text(15, 18, '투입 소재 1톤에서 나오는 양품'),
      rect(15, 26, g.good * w, 26, C.blue), rect(16.5 + g.good * w, 26, (100 - g.good) * w - 1.5, 26, C.gray),
      text(23, 43.5, `양품 ${good}%`, { bold: true, fill: '#fff' }), text(341, 43.5, `스크랩 ${100 - good}%`, { bold: true, at: 'end', size: 11 }),
      line(15 + 80 * w, 22, 15 + 80 * w, 58, C.line, { 'stroke-dasharray': '3 2' }),
      text(15, 92, '더 낼 수 있는 소재비 상한'), rect(15, 104, g.top * k, 32, top >= 25 ? C.green : C.red, { rx: 3 }),
      text(top > 10 ? 23 : 21 + top * k, 125, `€${top.toFixed(2)}`, { bold: true, size: 15, fill: top > 10 ? '#fff' : C.ink }),
      line(15 + 25 * k, 98, 15 + 25 * k, 146, C.line, { 'stroke-width': 2.5 }), text(15 + 25 * k, 162, '추가 견적 €25', { at: 'middle', bold: true }),
      text(180, 196, top >= 25 ? '견적을 감당합니다' : '견적을 감당하지 못합니다', { at: 'middle', size: 15, bold: true }),
      text(345, 224, '투입 톤당, 관리비와 승인비 차감 전', { at: 'end', size: 11, fill: C.sub }));
  },
  say: ({ c }) => ({
    keep: '수율이 그대로면 상한은 €27.12입니다. €25 견적보다 조금 높습니다.',
    s0: '스크랩 순매각 수익이 0이라는 가정입니다. 같은 양품을 만들려고 소재를 더 쓰면서 상한이 €5.75로 내려갑니다.',
    s320: '늘어난 스크랩을 톤당 €320에 팔아도 상한은 €13.75입니다.',
    s400: '톤당 €400에 팔아도 상한은 €15.75입니다. €25에 닿지 못합니다.',
  })[c],
};

export default { margin, adjust, volume, yields };
