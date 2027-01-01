// 그림에서 함께 쓰는 색과 도형. 모든 그림은 가로 360을 기준으로 그린다.
export const C = {
  ink: '#34343c', sub: '#5d6675', line: '#3d4450', grid: '#dfe4eb', pale: '#eef2f7', navy: '#1f3a5f',
  yellow: '#d9a021', blue: '#3f86c9', green: '#3f9a5b', purple: '#8b62b5', gray: '#8fa3bd', red: '#d9483b',
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${v}"`).join('');
const n = (v) => Number(v.toFixed(2));

export const svg = (height, ...parts) => `<svg viewBox="0 0 360 ${height}" aria-hidden="true">${parts.flat(Infinity).join('')}</svg>`;
export const text = (x, y, s, o = {}) => {
  const { size = 12, at = 'start', bold, fill = C.ink, ...rest } = o;
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" text-anchor="${at}" fill="${fill}"${bold ? ' font-weight="700"' : ''}${attrs(rest)}>${esc(s)}</text>`;
};
export const rect = (x, y, w, h, fill, o = {}) => `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(w, 0))}" height="${n(Math.max(h, 0))}" fill="${fill}"${attrs(o)}/>`;
export const line = (x1, y1, x2, y2, stroke = C.line, o = {}) => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${stroke}" fill="none"${attrs({ 'stroke-width': 1.2, ...o })}/>`;
export const path = (d, o = {}) => `<path d="${d}"${attrs({ fill: 'none', stroke: C.line, 'stroke-width': 1.2, ...o })}/>`;
export const circle = (x, y, r, fill, o = {}) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${attrs(o)}/>`;
export const group = (o, ...parts) => `<g${attrs(o)}>${parts.flat(Infinity).join('')}</g>`;
export const arrow = (x1, y1, x2, y2, stroke = C.line, o = {}) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (d) => `${n(x2 - 7 * Math.cos(a + d))} ${n(y2 - 7 * Math.sin(a + d))}`;
  return line(x1, y1, x2, y2, stroke, { 'stroke-width': 1.5, ...o }) + `<path d="M${p(0.45)}L${n(x2)} ${n(y2)}L${p(-0.45)}" fill="none" stroke="${stroke}" stroke-width="1.5"/>`;
};
export const box = (x, y, w, h, label, o = {}) => {
  const { fill = '#fff', stroke = C.line, dash, color = C.ink, bold, size = 12 } = o;
  const rows = [].concat(label);
  return rect(x, y, w, h, fill, { rx: 6, stroke, 'stroke-width': 1.2, ...(dash ? { 'stroke-dasharray': '4 3' } : {}) }) +
    rows.map((s, i) => text(x + w / 2, y + h / 2 + 4.3 + (i - (rows.length - 1) / 2) * 15, s, { at: 'middle', fill: color, bold, size })).join('');
};
// 창고나 공장에 놓이는 예비품 하나
export const gear = (x, y, r, fill) =>
  Array.from({ length: 8 }, (_, i) => `<rect x="${n(x - r * 0.18)}" y="${n(y - r)}" width="${n(r * 0.36)}" height="${n(r * 2)}" fill="${fill}" transform="rotate(${i * 22.5} ${n(x)} ${n(y)})"/>`).join('') +
  circle(x, y, r * 0.8, fill) + circle(x, y, r * 0.35, '#fff');
