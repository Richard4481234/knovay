/* Atlas homepage. The surface viewer only builds its mesh when opened. The
   existing triangle, area and launch experiments live in hero-lab.js. */
(function () {
  'use strict';
  const get = id => document.getElementById('at-' + id);
  // Leave study records on this device. Only Study reads their contents.
  const quick = document.querySelector('.at-try');
  const first = quick.getAttribute('href');
  function refresh() {
    let resume = false;
    try { resume = Object.keys(localStorage).some(key => key.startsWith('knovay.study.v1:')); }
    catch { /* Browsers can block storage. The quick lab is always available. */ }
    quick.href = resume ? '/study/?resume=1' : first;
    quick.lastChild.nodeValue = resume ? ' Resume lab' : ' Try a quick lab';
  }
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage',refresh);
  const toggle = get('switch'), surface = get('surface'), mesh = get('mesh');
  const shape = get('shape'), phase = get('phase');
  const radius = Math.PI;
  const plots = {
    wave: ['z = sin(x + φ) cos(y)', (x,y,t) => Math.sin(x+t)*Math.cos(y)],
    saddle: ['z = [(x² − y²) cos φ + 2xy sin φ] / (2π²)',
      (x,y,t) => ((x*x-y*y)*Math.cos(t) + 2*x*y*Math.sin(t))/(2*radius*radius)],
    ripple: ['z = 0.86 cos(1.66r − φ), r = √(x² + y²)',
      (x,y,t) => 0.86*Math.cos(1.66*Math.hypot(x,y)-t)]
  };
  const divisions = 30, faces = [];
  let frame = 0;

  function draw() {
    frame = 0;
    const [formula, z] = plots[shape.value];
    const t = Number(phase.value)*radius/180;
    const points = [];
    for (let i=0; i<=divisions; i++) {
      const row = [];
      for (let j=0; j<=divisions; j++) {
        const a = i/divisions, b = j/divisions;
        const h = z((2*a-1)*radius,(2*b-1)*radius,t);
        row.push({xy:(295+265*(a-b)).toFixed(1)+','+(177+99*(a+b-1)-73*h).toFixed(1), h});
      }
      points.push(row);
    }
    // Increasing both indices steps towards the viewer in this projection.
    let index = 0;
    for (let i=0; i<divisions; i++) {
      for (let j=0; j<divisions; j++,index++) {
        const corners = [points[i][j],points[i][j+1],points[i+1][j+1],points[i+1][j]];
        if (!faces[index]) {
          faces[index] = document.createElementNS('http://www.w3.org/2000/svg','path');
          mesh.appendChild(faces[index]);
        }
        const v = (corners.reduce((sum, p) => sum+p.h,0)/4+1)/2;
        faces[index].setAttribute('d','M'+corners.map(p => p.xy).join('L')+'Z');
        faces[index].setAttribute('fill',`hsl(${227-43*v},91%,${45+48*v}%)`);
      }
    }
    if (get('formula').textContent !== formula) get('formula').textContent = formula;
    get('angle').textContent = phase.value+'°';
    phase.setAttribute('aria-valuetext', phase.value+' degrees');
    mesh.setAttribute('aria-label',shape.selectedOptions[0].text+' on [−π, π] × [−π, π], phase '+phase.value+' degrees');
  }
  function display(open) {
    surface.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('span').textContent = open ? 'Back to planet' : 'Try 3D graph';
    if (open) draw();
    (open ? shape : toggle).focus({preventScroll:true});
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => display(surface.hidden));
  surface.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); display(false); }
  });
  shape.addEventListener('change', draw);
  phase.addEventListener('input', () => { if (!frame) frame = requestAnimationFrame(draw); });
})();
