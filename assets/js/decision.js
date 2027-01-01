// 의사결정 글의 그림을 켠다. data-decision="편/그림" 이면 decision/<편>.js 가 내보내는 객체에서 그 그림을 찾는다.
// 그림 형식: {
//   inputs: [{ key, type: 'choice' | 'range', label, value, options: [[값, 이름]], min, max, step, unit, jumps: [값], shared }],
//   geo(v) => { 이름: 숫자 }   화면에서 부드럽게 옮길 위치와 길이. 글자로 보이는 숫자는 여기서 만들지 않는다
//   draw(v, g) => SVG 문자열,  say(v) => 지금 상태를 설명하는 문장
// }
// shared인 입력은 같은 글의 다른 그림과 값을 함께 쓴다.

const shared = new Map();
const still = matchMedia('(prefers-reduced-motion: reduce)');
let serial = 0;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

for (const fig of document.querySelectorAll('[data-decision]')) {
  start(fig).catch((err) => {
    console.error(err);
    fig.querySelector('.d-stage').textContent = '그림을 불러오지 못했습니다.';
  });
}

async function start(fig) {
  const [file, name] = fig.dataset.decision.split('/');
  const model = (await import(`./decision/${file}.js`)).default[name];
  const stage = fig.querySelector('.d-stage');
  const controls = fig.querySelector('.d-controls');
  const say = fig.querySelector('.d-say');
  const caption = stage.getAttribute('aria-label');
  const inputs = model.inputs ?? [];
  const values = {};
  const refresh = {};
  let shown = null;
  let frame = 0;

  const geo = () => model.geo?.(values) ?? {};
  const paint = (g) => (stage.innerHTML = model.draw(values, g));
  const render = () => {
    const target = geo();
    const text = model.say?.(values) ?? '';
    say.textContent = text;
    stage.setAttribute('aria-label', text ? `${caption}. ${text}` : caption);
    cancelAnimationFrame(frame);
    if (!shown || still.matches) return paint((shown = target));
    const from = shown;
    const began = performance.now();
    const tick = (now) => {
      const t = Math.min(Math.max((now - began) / 450, 0), 1);
      const k = 1 - Math.pow(1 - t, 3);
      shown = Object.fromEntries(Object.entries(target).map(([n, to]) => [n, t === 1 ? to : from[n] + (to - from[n]) * k]));
      paint(shown);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  const set = (input, value) => {
    if (!input.shared) {
      values[input.key] = value;
      refresh[input.key]();
      return render();
    }
    const group = shared.get(`${file}/${input.key}`);
    group.value = value;
    group.listeners.forEach((listen) => listen(value));
  };

  for (const input of inputs) {
    values[input.key] = input.value;
    if (input.shared) {
      const id = `${file}/${input.key}`;
      if (!shared.has(id)) shared.set(id, { value: input.value, listeners: [] });
      const group = shared.get(id);
      values[input.key] = group.value;
      group.listeners.push((value) => {
        values[input.key] = value;
        refresh[input.key]();
        render();
      });
    }
    controls.append((input.type === 'range' ? range : choice)(input, values, refresh, (value) => set(input, value)));
  }
  // 슬라이더는 값을 스스로 읽어 주므로 버튼으로 고르는 그림만 바뀐 문장을 알린다
  if (inputs.length && inputs.every((i) => i.type !== 'range')) say.setAttribute('aria-live', 'polite');
  render();
  fig.dataset.ready = '';
}

function choice(input, values, refresh, set) {
  const group = `d-${++serial}`;
  const radios = input.options.map(([value, label]) => {
    const radio = el('input', { type: 'radio', name: group, value });
    radio.addEventListener('change', () => set(value));
    return [value, radio, el('label', {}, radio, el('span', { textContent: label }))];
  });
  refresh[input.key] = () => radios.forEach(([value, radio]) => (radio.checked = value === values[input.key]));
  refresh[input.key]();
  return el('fieldset', { className: 'd-choice' }, el('legend', { textContent: input.label }), el('div', {}, ...radios.map((r) => r[2])));
}

function range(input, values, refresh, set) {
  const slider = el('input', { type: 'range', min: input.min, max: input.max, step: input.step, value: input.value });
  const out = el('output');
  const box = el('div', { className: 'd-range' }, el('label', {}, el('span', { textContent: input.label }), slider, out));
  const jumps = (input.jumps ?? []).map((value) => {
    const button = el('button', { type: 'button', textContent: value.toLocaleString('en-US') + input.unit });
    button.addEventListener('click', () => set(value));
    return button;
  });
  if (jumps.length) box.append(el('div', { className: 'd-jumps' }, ...jumps));
  slider.addEventListener('input', () => set(Number(slider.value)));
  refresh[input.key] = () => {
    const value = values[input.key];
    slider.value = value;
    out.textContent = value.toLocaleString('en-US') + input.unit;
    slider.setAttribute('aria-valuetext', out.textContent);
    jumps.forEach((b, i) => b.setAttribute('aria-pressed', input.jumps[i] === value));
  };
  refresh[input.key]();
  return box;
}
