// 검사성적서 글의 그림 두 개. 판정은 assets/code/inspection_rules.py 와 같은 규칙이다.
import { C, svg, text, rect, line, box } from './kit.js';

const MARK = { P: ['통과', C.green], H: ['보류', C.yellow], R: ['반려 검토', C.red] };

// 시편 1은 늘 C1이고 측정값은 둘 다 합격이다. 값만 보면 언제나 통과한다
export function judge({ s2, l2, rev }) {
  const fill = s2 || l2;
  const A = { rev: rev === 'B', scope: s2 === 'C2' };
  const B = { rev: rev !== 'A', scope: fill === 'C2', ledger: fill === l2 };
  const verdict = (o) => (Object.values(o).every(Boolean) ? 'P' : 'H');
  return { A, B, a: verdict(A), b: verdict(B), restored: !s2 && Boolean(l2) };
}

const cert = {
  inputs: [
    { key: 's2', type: 'choice', label: '성적서에 적힌 시편 2의 캐비티', value: 'C2', options: [['C2', 'C2'], ['C1', 'C1'], ['', '빈칸']] },
    { key: 'l2', type: 'choice', label: '시편 원장에 적힌 시편 2의 캐비티', value: 'C2', options: [['C2', 'C2'], ['C1', 'C1'], ['', '기록 없음']] },
    { key: 'rev', type: 'choice', label: '성적서의 도면 개정 (현재 기준은 B)', value: 'B', options: [['B', 'B'], ['A', 'A, 승인 없음'], ['AX', 'A, 승인 있음']] },
  ],
  draw(v) {
    const { A, B, a, b, restored } = judge(v);
    const card = (x, title, color, rows) => rect(x, 8, 166, 92, '#fff', { rx: 8, stroke: color, 'stroke-width': 2 }) + text(x + 12, 28, title, { bold: true, size: 13 }) +
      rows.map(([k, s, bad], i) => text(x + 12, 50 + i * 19, k, { fill: C.sub }) + text(x + 154, 50 + i * 19, s, { at: 'end', bold: true, fill: bad ? C.red : C.ink })).join('');
    const cell = (x, y, ok) => text(x, y, typeof ok === 'string' ? ok : ok === undefined ? '보지 않음' : ok ? '맞음' : '확인 필요', { at: 'middle', fill: typeof ok === 'string' ? C.purple : ok === undefined ? C.gray : ok ? C.green : C.red, bold: ok !== undefined });
    const X = [150, 226, 308];
    const row = (i, name, ...oks) => { const y = 148 + i * 24; return line(10, y - 16, 350, y - 16, C.grid) + text(10, y, name) + oks.map((ok, k) => cell(X[k], y, ok)).join(''); };
    const end = (x, r) => box(x - 35, 236, 70, 28, MARK[r][0], { stroke: MARK[r][1], color: C.ink, bold: true });
    return svg(272,
      card(8, '협력사 성적서', C.blue, [['시편 1', 'C1, 합격'], ['시편 2', `${v.s2 || '빈칸'}, 합격`, v.s2 !== 'C2'], ['도면 개정', v.rev === 'B' ? 'B' : 'A', v.rev !== 'B']]),
      card(186, '시편 원장', C.purple, [['시편 1', 'C1'], ['시편 2', v.l2 || '기록 없음', v.l2 !== 'C2'], ['개정 승인', v.rev === 'AX' ? 'A 사용 승인' : '없음']]),
      text(X[0], 122, '값만 확인', { at: 'middle', fill: C.sub }), text(X[1], 122, 'A 성적서만', { at: 'middle', fill: C.sub }), text(X[2], 122, 'B 원장까지', { at: 'middle', fill: C.sub }),
      row(0, '측정값', true, true, true), row(1, '도면 개정', undefined, A.rev, B.rev), row(2, '캐비티 구성', undefined, A.scope, restored && B.scope ? '복원해 맞음' : B.scope), row(3, '원장과 일치', undefined, undefined, v.s2 ? B.ledger : '비교 불가'),
      text(10, 254, '판정', { bold: true }), end(X[0], 'P'), end(X[1], a), end(X[2], b));
  },
  say(v) {
    const { a, b, restored, B } = judge(v);
    if (!v.s2 && !v.l2) return '번호가 비었고 채울 기록도 없습니다. 측정값은 합격이지만 시편 2가 어느 캐비티인지 말할 수 없습니다.';
    if (restored && v.l2 === 'C1') return '원장으로 빈칸을 채우면 두 시편이 모두 C1입니다. C2를 검사한 기록이 없으므로 추가 검사가 필요합니다.';
    if (restored && B.rev) return 'B는 원장의 C2로 빈칸을 채워 통과시킵니다. 이때 번호의 근거는 원장 하나뿐입니다. 원장이 독립 기록인지가 중요해집니다.';
    if (v.s2 === 'C1' && v.l2 === 'C1') return '합격값은 두 개지만 둘 다 C1에서 나왔습니다. C2는 검사하지 않았습니다.';
    if (v.s2 !== v.l2 && v.s2) return v.l2 ? '성적서와 원장의 번호가 다릅니다. 어느 쪽이 맞는지 문서만으로는 정할 수 없어 B는 보류합니다.' : `원장에 시편 2가 없습니다. ${a === 'P' ? 'A는 이 사실을 모르고 통과시킵니다.' : 'B도 번호를 뒷받침할 기록이 없어 보류합니다.'}`;
    if (v.rev === 'A') return '이전 개정으로 검사했고 승인도 없습니다. 값이 합격이어도 어느 기준에 합격했는지부터 확인해야 합니다.';
    if (v.rev === 'AX' && a !== b) return '이전 개정을 써도 된다는 승인이 있습니다. 승인 기록을 보지 않는 A만 보류합니다.';
    return '측정값, 개정, 캐비티, 원장이 모두 맞습니다. 세 방식이 같은 답을 냅니다. 두 문서가 똑같이 틀린 경우도 화면에는 이렇게 보입니다.';
  },
};

// 합성 성적서 22건을 규칙 네 단계로 판정한 결과. 순서는 사례 1번부터 22번까지다
export const STEPS = {
  a: 'PPRRHHHHHHHHHHHPPPRPHP',
  rev: 'PPRRHHHHHHHHHPRPPPRPHP',
  fill: 'PPRRHHHHHHPPRPRPPPRPHP',
  b: 'PPRRHHHHHHPPRPRHHHHPHP',
};
const NORMAL = [1, 2, 11, 12, 14, 20];
export const tally = (key) => {
  const g = { good: [], bad: [], hand: [] };
  [...STEPS[key]].forEach((r, i) => g[r !== 'P' ? 'hand' : NORMAL.includes(i + 1) ? 'good' : 'bad'].push(i + 1));
  return g;
};
const steps = {
  inputs: [{ key: 'step', type: 'choice', label: '규칙을 하나씩 더합니다', value: 'a', options: [['a', 'A 성적서만'], ['rev', '+ 승인된 개정'], ['fill', '+ 빈 번호 복원'], ['b', '+ 원장 대조 = B']] }],
  geo({ step }) {
    const g = tally(step);
    const out = {};
    const put = (ids, x, y, cols) => ids.forEach((id, i) => { out[`x${id}`] = x + (i % cols) * 27; out[`y${id}`] = y + Math.floor(i / cols) * 27; });
    put(g.good, 16, 42, 6); put(g.bad, 214, 42, 5); put(g.hand, 16, 122, 12);
    return out;
  },
  draw({ step }, p) {
    const g = tally(step);
    const wrong = new Set(g.bad);
    return svg(190,
      rect(8, 6, 180, 68, '#f2f8f4', { rx: 8 }), rect(206, 6, 146, 68, '#fdf1f0', { rx: 8 }), rect(8, 86, 344, 96, C.pale, { rx: 8 }),
      text(16, 26, `맞게 통과 ${g.good.length}건`, { bold: true }), text(214, 26, `잘못 통과 ${g.bad.length}건`, { bold: true }), text(16, 108, `사람이 확인 ${g.hand.length}건`, { bold: true }),
      Array.from({ length: 22 }, (_, i) => i + 1).map((id) => {
        const color = NORMAL.includes(id) ? C.green : wrong.has(id) ? C.red : '#66758c';
        return rect(p[`x${id}`], p[`y${id}`], 23, 23, color, { rx: 4 }) + text(p[`x${id}`] + 11.5, p[`y${id}`] + 15.5, id, { at: 'middle', size: 11, fill: '#fff', bold: true });
      }));
  },
  say: ({ step }) => ({
    a: '성적서만 보면 정상 6건 중 3건을 붙잡고 잘못된 4건을 통과시킵니다. 사람이 볼 문서는 15건입니다.',
    rev: '승인된 이전 개정을 인정하면 14번이 통과합니다. 사람이 볼 문서는 14건으로 줍니다. 잘못된 통과는 그대로 4건입니다.',
    fill: '빈 번호를 원장으로 채우면 11번과 12번이 통과합니다. 사람이 볼 문서는 12건까지 줄지만 잘못된 통과는 여전히 4건입니다.',
    b: '원장과 대조하자 16번, 17번, 18번이 통과에서 보류로 옮겨 갑니다. 잘못된 통과는 1건이 되고 사람이 볼 문서는 다시 15건입니다.',
  })[step],
};

export default { cert, steps };
