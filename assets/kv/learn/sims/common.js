// Shared parts of the lesson simulations: labelled controls (a slider with a number box), readout tables,
// a polite live region, SVG helpers, and the adapter every simulation returns to the lesson runtime.
//
// Adapter: { el, get() -> state, set(values), lock(keys), unlock(keys), hide(readouts), show(readouts), onChange(fn) }
// "state" holds every value listed for the simulation in manifest.js; lessons read it, never the drawing.
export const NS = 'http://www.w3.org/2000/svg';
export const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;
export const nextId = (p) => `${p}-${++uid}`;

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const k of kids) if (k != null) e.append(k);
  return e;
}
export function s(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}
export function fmt(v, d = 2) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return '–';
  const t = v.toFixed(d);
  return (t.startsWith('-') && Number(t) === 0 ? t.slice(1) : t).replace('-', '−');
}

// A number control: <label> + range + number input, kept in step. Keyboard: arrows/PageUp/PageDown/Home/End on the slider.
export function numberControl(key, ctl, value, onInput) {
  const id = nextId(`kl-${key}`);
  const range = h('input', { type: 'range', id, min: ctl.min, max: ctl.max, step: ctl.step, value, 'aria-describedby': `${id}-u` });
  const box = h('input', { type: 'number', min: ctl.min, max: ctl.boxMax || ctl.max, step: ctl.step, value, 'aria-label': `${ctl.label}, exact value`, class: 'kl-num' });
  const wrap = h('div', { class: 'kl-ctl', 'data-ctl': key },
    h('label', { for: id, text: ctl.label }), range, box, h('span', { class: 'kl-unit', id: `${id}-u`, text: ctl.unit || '' }));
  const clamp = (v) => Math.min(ctl.boxMax || ctl.max, Math.max(ctl.min, v));
  range.addEventListener('input', () => { box.value = range.value; onInput(+range.value); });
  box.addEventListener('change', () => { const v = clamp(+box.value); if (Number.isFinite(v)) { box.value = v; range.value = v; onInput(v); } else box.value = range.value; });
  return {
    el: wrap,
    set(v) { range.value = v; box.value = +(+v).toFixed(6); range.setAttribute('aria-valuetext', `${(+v).toFixed(ctl.step < 1 ? 1 : 0)}${ctl.unit ? ' ' + ctl.unit : ''}`); },
    lock(on) { range.disabled = box.disabled = on; wrap.classList.toggle('is-locked', on); },
  };
}
export function flagControl(key, ctl, value, onInput) {
  const id = nextId(`kl-${key}`);
  const box = h('input', { type: 'checkbox', id });
  box.checked = !!value;
  box.addEventListener('change', () => onInput(box.checked));
  return { el: h('div', { class: 'kl-ctl kl-ctl--flag', 'data-ctl': key }, box, h('label', { for: id, text: ctl.label })), set(v) { box.checked = !!v; }, lock(on) { box.disabled = on; } };
}
export function choiceControl(key, ctl, value, onInput, labels) {
  const name = nextId(`kl-${key}`);
  const fs = h('fieldset', { class: 'kl-ctl kl-ctl--choice', 'data-ctl': key }, h('legend', { text: ctl.label }));
  const inputs = ctl.values.map((v) => {
    const i = h('input', { type: 'radio', name, value: v }); if (v === value) i.checked = true;
    i.addEventListener('change', () => { if (i.checked) onInput(v); });
    fs.append(h('label', { class: 'kl-radio' }, i, document.createTextNode(' ' + (labels[v] || v))));
    return i;
  });
  return { el: fs, set(v) { inputs.forEach((i) => { i.checked = i.value === v; }); }, lock(on) { inputs.forEach((i) => { i.disabled = on; }); } };
}

// A readout table: rows of [key, label, format(state)]. Hidden rows stay out of the table and out of announcements.
export function readouts(rows, caption) {
  const tbody = h('tbody');
  const cells = {};
  for (const [key, label] of rows) {
    const td = h('td', { class: 'kl-val' });
    const tr = h('tr', { 'data-readout': key }, h('th', { scope: 'row', text: label }), td);
    cells[key] = { tr, td }; tbody.append(tr);
  }
  const table = h('table', { class: 'kl-readouts' }, h('caption', { text: caption }), tbody);
  return {
    el: table,
    update(state, formats) { for (const [key] of rows) cells[key].td.innerHTML = formats[key](state); },
    hide(keys) { keys.forEach((k) => { if (cells[k]) cells[k].tr.hidden = true; }); },
    show(keys) { keys.forEach((k) => { if (cells[k]) cells[k].tr.hidden = false; }); },
    visible: (k) => cells[k] && !cells[k].tr.hidden,
  };
}

// One polite announcement after the learner pauses (not on every slider step).
export function announcer(el) {
  let t = 0;
  return (msg) => { clearTimeout(t); t = setTimeout(() => { el.textContent = msg; }, 700); };
}

// The common adapter: the simulation supplies its controls, compute(values) -> state, and draw(state).
export function adapter({ root, controls, values, compute, draw, describe, readout, ro }) {
  const listeners = new Set();
  let state = compute(values), changes = 0;
  const say = announcer(root.querySelector('.kl-sim-live'));
  function update(fromUser) {
    if (fromUser) changes++;
    state = { ...compute(values), changes };
    for (const [k, c] of Object.entries(controls)) c.set(values[k]);
    draw(state, values);
    readout(state, values);
    if (fromUser) say(describe(state, values));
    listeners.forEach((f) => f(state));
  }
  for (const [k, c] of Object.entries(controls)) c.onInput = (v) => { values[k] = v; update(true); };
  return {
    el: root,
    update,
    get: () => ({ ...state }),
    set(vals, fromUser = false) { Object.assign(values, vals); update(fromUser); },
    lock(keys) { keys.forEach((k) => controls[k] && controls[k].lock(true)); },
    unlock(keys) { keys.forEach((k) => controls[k] && controls[k].lock(false)); },
    onChange(f) { listeners.add(f); return () => listeners.delete(f); },
    hide(keys) { if (ro) ro.hide(keys); },
    show(keys) { if (ro) ro.show(keys); },
  };
}
// Pointer position in SVG user units.
export function svgPoint(svg, evt) {
  const p = svg.createSVGPoint(); p.x = evt.clientX; p.y = evt.clientY;
  return p.matrixTransform(svg.getScreenCTM().inverse());
}
export function niceStep(span, target = 6) {
  const raw = span / target, mag = Math.pow(10, Math.floor(Math.log10(raw))), r = raw / mag;
  return (r < 1.5 ? 1 : r < 3.5 ? 2 : r < 7.5 ? 5 : 10) * mag;
}
