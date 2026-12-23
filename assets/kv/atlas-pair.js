/* Plot Physica's two reported trajectories on shared axes. This view has
   no independent solver or storage. Edits use Study's existing launch route. */
(function () {
  'use strict';
  const sides = ['left','right'];
  const scale = n => {
    const decade = Math.pow(10, Math.floor(Math.log10(n)));
    return Math.ceil(n / decade * 2) * decade / 2;
  };
  const format = n => String(Number(n.toPrecision(3)));
  function draw(stats, params) {
    const xmax = scale(Math.max(...stats.map(s => s[0])));
    const ymax = scale(Math.max(...stats.map(s => s[1])));
    const x = d => 73 + 565 * d / xmax, y = h => 295 - 237 * h / ymax;
    let grid = '';
    for (let j = 0; j <= 4; j++) {
      const d = xmax*j/4, h = ymax*j/4;
      grid += `<path d="M${x(d)} 58V295M73 ${y(h)}H638"/>
        <text x="${x(d)}" y="320" text-anchor="middle">${format(d)}</text>
        <text x="62" y="${y(h)+6}" text-anchor="end">${format(h)}</text>`;
    }
    return `<svg role="img" aria-label="A solid, B dashed. Both trajectories share the same axes. Measurements are in the table below." viewBox="0 0 680 359">
      <g class="at-pair-grid">${grid}</g><text x="20" y="30">Height (m)</text><text x="352" y="350" text-anchor="middle">Distance (m)</text>
      ${stats.map(([range,,duration],j) => {
        // For a quadratic Bézier with linear time, the first control
        // ordinate equals initial height + half the initial slope times range.
        const [speed,angle,height] = params[j];
        const control = height + speed * Math.sin(angle*Math.PI/180) * duration / 2;
        return `<g class="at-trace-${j}"><path d="M73 ${y(height)} Q${x(range/2)} ${y(control)} ${x(range)} 295" stroke-width="4" stroke="currentColor" fill="none" ${j?'stroke-dasharray="12 8"':''}/>
          <circle cx="${x(range)}" cy="295" r="${j?5:10}" fill="currentColor" stroke="white" stroke-width="2"/></g>`;
      }).join('')}</svg>`;
  }

  function setup(root, onEdit) {
    root.innerHTML = `<div id="at-traces"></div><div class="at-tuning">${sides.map((side,j) =>
      `<fieldset class="at-trace-${j}"><legend>Launch ${j?'B':'A'}</legend>
       <label>Angle <output for="at-${side}-1"></output><input id="at-${side}-1" type="range" aria-label="Launch ${j?'B':'A'} angle" min="1" max="89"></label>
       <label>Start height <output for="at-${side}-2"></output><input id="at-${side}-2" type="range" aria-label="Launch ${j?'B':'A'} start height" min="0" max="60"></label></fieldset>`).join('')}
       <small>Adjust speed and gravity in the full labs below.</small></div>`;
    const fields = Array.from(root.querySelectorAll('input'));
    function show(el, n) {
      const txt = n + (el.max==='89' ? '°' : ' m');
      el.previousElementSibling.textContent = txt;
      el.setAttribute('aria-valuetext',txt);
    }
    for (const el of fields) {
      el.oninput = () => show(el, el.value);
      el.onchange = () => {
        const [,side,column] = el.id.split('-');
        onEdit(side,Number(column),el.value);
      };
    }
    return function update(state, flights) {
      root.hidden = !state.compare || state.mode!=='explore';
      if (root.hidden) return;
      const params = sides.map(k => state[k].split(',').slice(0,4).map(Number));
      fields.forEach((el,i) => {
        const n = params[Math.floor(i/2)][1+i%2];
        el.value = n;
        show(el,n);
      });
      const stats = sides.map(side => flights.get(side));
      const panel = root.querySelector('#at-traces');
      if (stats.every(s => s && s.every(v => Number.isFinite(v) && v>0))) panel.innerHTML = draw(stats,params);
      else panel.textContent = 'Waiting for both Physica launches…';
    };
  }
  window.KvAtlasPair = { setup };
})();
