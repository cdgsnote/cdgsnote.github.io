// 글 안의 움직이는 그림을 켠다. 그림 하나는 figures/<이름>.js 모듈 하나다.
// 모듈 형식: export default { play, sliders: [{ key, label, min, max, step, value, unit, names }], draw(values, show) => SVG 문자열 }
// names: 숫자 대신 보여 줄 이름 목록(선택). 값 0, 1, 2 순서다.
// play: { key, perSecond } 는 재생할 때 움직일 슬라이더와 초당 변화량이다.

for (const fig of document.querySelectorAll('[data-steps]')) {
  const steps = fig.querySelectorAll('.step');
  fig.querySelector('input').addEventListener('input', (e) => {
    steps.forEach((s, i) => (s.hidden = i !== Number(e.target.value)));
  });
}

for (const fig of document.querySelectorAll('[data-figure]')) {
  start(fig).catch((err) => {
    console.error(err);
    fig.querySelector('.fig-stage').textContent = '그림을 불러오지 못했습니다.';
  });
}

async function start(fig) {
  const { default: model } = await import(`./figures/${fig.dataset.figure}.js`);
  const stage = fig.querySelector('.fig-stage');
  const controls = fig.querySelector('.fig-controls');
  const show = fig.dataset.show.split(' ').filter(Boolean);
  const picked = fig.dataset.controls.split(' ').filter(Boolean);
  const values = Object.fromEntries(model.sliders.map((s) => [s.key, s.value]));
  const inputs = {};
  const draw = () => (stage.innerHTML = model.draw(values, show));

  for (const s of model.sliders.filter((s) => !picked.length || picked.includes(s.key))) {
    const label = document.createElement('label');
    const name = document.createElement('span');
    const input = document.createElement('input');
    const out = document.createElement('output');
    name.textContent = s.label;
    Object.assign(input, { type: 'range', min: s.min, max: s.max, step: s.step, value: s.value });
    const update = () => (out.textContent = s.names?.[values[s.key]] ?? `${Number((Math.round(values[s.key] / s.step) * s.step).toFixed(4))}${s.unit ?? ''}`);
    input.addEventListener('input', () => {
      values[s.key] = Number(input.value);
      update();
      draw();
    });
    update();
    label.append(name, input, out);
    controls.append(label);
    inputs[s.key] = { input, update };
  }

  draw();
  if (!model.play) return;

  const { key, perSecond } = model.play;
  const { min, max } = model.sliders.find((s) => s.key === key);
  const button = document.createElement('button');
  button.type = 'button';
  controls.prepend(button);
  let playing = false;
  let visible = false;
  let last = 0;
  let frame = 0;

  const tick = (now) => {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    values[key] += perSecond * dt;
    if (values[key] > max) values[key] = min + (values[key] - max);
    if (inputs[key]) {
      inputs[key].input.value = values[key];
      inputs[key].update();
    }
    draw();
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    button.textContent = playing ? '멈춤' : '재생';
    cancelAnimationFrame(frame);
    if (playing && visible) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  };
  button.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  // 화면에 보일 때만 움직인다
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    sync();
  }).observe(fig);
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  sync();
}
