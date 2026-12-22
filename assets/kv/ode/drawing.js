// Calculo's coordinate transform and path builder, cropped to a 10 × 8 plot.
import { planeFrame, pathOf } from '../calc3d/intkit.js';
import { rendererChoice } from '../calc3d/explorer.js';
import { BOX } from './equations.js';
const W = 690, H = 540, dy = (W-H)/2;
const frame = planeFrame(BOX,W);
const T = p => { const [x,y] = frame.T(p); return [x,y-dy]; };
const colors = { A:'#60ead0', B:'#ffbf62', delay:'#f8a2e5', pole:'#ff9292', eq:'#c6b9fe',
  grid:'#2c445e', axis:'#91a7be', tick:'#c5d3e4', dash:'#829fba', paper:'#10263e' };
export function locate(el,x,y) {
  const r = el.getBoundingClientRect();
  const [a,b] = frame.inv([(x-r.left)*W/r.width,(y-r.top)*H/r.height+dy]);
  return [Math.min(5,Math.max(-5,Math.round(a*10)/10)),Math.min(4,Math.max(-4,Math.round(b*10)/10))];
}
function layers(scene,small) {
  const lines = [], captions = [];
  const path = (d,color,width=1,dash=[],fill='none') => lines.push({d,color,width,dash,fill});
  const line = (a,b,...args) => path(pathOf([a,b],T),...args);
  const text = (x,y,s,c=colors.tick,size=small?22:16) => captions.push({x,y,s,c,size});
  const dot = (p,r,c,width,fill) => {
    const [x,y] = T(p);
    path(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,c,width,[],fill);
  };
  for (let x=-5; x<=5; x++) {
    line([x,-4],[x,4],x ? colors.grid : colors.axis,x?1:1.5);
    text(T([x,0])[0],523,x);
  }
  for (let y=-4; y<=4; y++) {
    line([-5,y],[5,y],y ? colors.grid : colors.axis,y?1:1.5);
    text(21,T([0,y])[1],y);
  }
  text(666,269,'x'); text(345,13,'y');
  if (!scene) return { lines, captions };
  path(scene.ticks.map(t=>pathOf(t,T)).join(''),colors.dash,small ? 2.65 : 1.95);
  for (const v of scene.eq) line([-5,v],[5,v],colors.eq,2.5,[10,8]);
  for (const v of scene.vertical) line([v,-4],[v,4],colors.pole,3,[6,6]);
  for (const t of scene.traces) {
    if (t.points.length < 2) continue;
    const d = pathOf(t.points,T);
    const width = small?5.6:4.5;
    const dash = t.role==='delay' ? [7,8] : t.role==='B' ? [17,7] : [];
    path(d,colors.paper,width+3,dash);
    path(d,colors[t.role],width,dash);
  }
  if (scene.hole) {
    dot([0,0],8,colors.pole,3,colors.paper);
    const loop = Array.from({length:97},(_,i)=>[Math.cos(i*Math.PI/48),Math.sin(i*Math.PI/48)]);
    path(pathOf(loop,T),colors.B,3,[6,6]);
    path(pathOf([[.16,1.10],[0,1],[.16,.90]],T),colors.B,3);
  }
  if (scene.probe) {
    const [x,y] = T(scene.probe);
    path(`M${x} ${y-10}l10 10 -10 10 -10 -10z`,colors.paper,3,[],colors.B);
  }
  scene.seeds.forEach((p,i)=>{
    const id = i?'B':'A', color = colors[id], r = small?14:10;
    dot(p,r,color,4,colors.paper);
    dot(p,r*.45,color,1,color);
    const [x,y] = T(p);
    const offset = small?31:24;
    const tx = x+(p[0]>4.3?-offset:offset), ty = y+(p[1]>3.3 || (i && p[1]>-3.3)?offset:-offset);
    dot(frame.inv([tx,ty+dy]),r+3,colors.paper,1,color);
    text(tx,ty,id,colors.paper,small?23:17);
  });
  return { lines,captions };
}
export function draw(el,scene,description) {
  paint(el,layers(scene,el.clientWidth < 490),description);
}

// Shared rendering of numeric paths and internal graph annotations.
export function paint(el,{lines,captions},description) {
  el.setAttribute('aria-label',description);
  if (rendererChoice() === 'canvas') {
    const canvas = document.createElement('canvas');
    const g = canvas.getContext('2d');
    if (g && typeof Path2D === 'function') {
      canvas.width = W*2; canvas.height = H*2; g.scale(2,2);
      g.lineCap='round'; g.lineJoin='round';
      for (const {d,color,width,dash,fill} of lines) {
        const shape = new Path2D(d);
        if (fill !== 'none') { g.fillStyle=fill; g.fill(shape); }
        g.strokeStyle=color; g.lineWidth=width; g.setLineDash(dash); g.stroke(shape);
      }
      g.textAlign='center'; g.textBaseline='middle';
      for (const {x,y,s,c,size} of captions) {
        g.font=`600 ${size}px "Source Sans 3", sans-serif`; g.fillStyle=c; g.fillText(s,x,y);
      }
      el.replaceChildren(canvas);
      return;
    }
  }
  // Only numeric coordinates, palette values and internal axis labels enter SVG.
  const curves = lines.map(({d,color,width,dash,fill})=>`<path d="${d}" stroke="${color}" fill="${fill}" stroke-width="${width}" stroke-dasharray="${dash.join(' ')||'none'}"/>`).join('');
  const labels = captions.map(({x,y,s,c,size})=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}">${s}</text>`).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" text-anchor="middle" dominant-baseline="central" font-weight="600">${curves}${labels}</svg>`;
}
