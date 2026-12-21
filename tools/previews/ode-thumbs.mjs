// Run with node tools/previews/ode-thumbs.mjs. All geometry uses the
// indicated analytic curves, so the tiny previews need no image service.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const dir = new URL('../../assets/kv/thumbs/calculo-ode/', import.meta.url);
mkdirSync(dir, {recursive:true});
const {explorers} = JSON.parse(readFileSync(new URL('../../content/calculo-ode/lab.json', import.meta.url)));
const ink='#102e4b', green='#008368', gold='#f6b83f', blue='#3470a8';
const round = x => Math.round(x*10)/10;
const point = (x,y) => round(x)+' '+round(y);
function curve(color, fn, start=0, end=1, steps=64, width=4, attr='') {
  const path = Array.from({length:steps+1}, (_,i) => point(...fn(start+(end-start)*i/steps))).join(' ');
  return `<path d="M${path}" stroke="${color}" stroke-width="${width}" ${attr}/>`;
}
const dot = (x,y,r=6) => `<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${gold}" stroke="${ink}" stroke-width="2"/>`;
const axes = (x,y) => `<path d="M14 ${y}H306M${x} 10V150" stroke="#869fb0" stroke-width="1.5"/>`;
function draw(slug) {
  switch (slug) {
    case 'direction-fields': { // y' = (y − 80) / (x + 40) in screen coordinates
      let field='';
      for (let x=24; x<=300; x+=34) for (let y=20; y<=140; y+=24) {
        const a=Math.atan2(y-80,x+40);
        field+=curve('#7d9da3', t=>[x+t*Math.cos(a),y+t*Math.sin(a)], -9,9,1,2);
      }
      return field+curve(green,x=>[x,80-.18*(x+40)],12,308,1)+curve(blue,x=>[x,80+.145*(x+40)],12,308,1)+dot(92,56.24)+dot(194,113.93);
    }
    case 'first-order-equations': { // Two members of a family of exponential solutions
      const exp=(k,x)=>143-k*Math.exp((x-30)/92);
      return axes(30,143)+[3.5,7].map((k,i)=>curve(i?green:blue,x=>[x,exp(k,x)],15,298)+dot(184,exp(k,184))).join('');
    }
    case 'exact-equations': { // A potential with elliptical level sets
      return axes(160,80)+[1,2,3,4].map(i=>`<ellipse cx="160" cy="80" rx="${32*i}" ry="${16*i}" stroke="${i===3?green:blue}" stroke-width="${i===3?5:2}" opacity="${i===3?1:.55}"/>`).join('')+dot(160,32)+dot(256,80);
    }
    case 'numerical-methods': { // Euler polylines for y' = -y, h = 0.6
      const euler=i=>[28+i*44,140-118*.4**i];
      return axes(28,140)+curve(green,t=>[28+44*t,140-118*Math.exp(-.6*t)],0,6)+curve(blue,euler,0,6,6,3)+[0,1,2,3,4,5,6].map(i=>dot(...euler(i),4.5)).join('');
    }
    case 'second-order-equations': {
      const envelope=t=>65*Math.exp(-.12*t);
      return axes(24,80)+[-1,1].map(s=>curve(blue,t=>[24+17*t,80+s*envelope(t)],0,16,48,2,'stroke-dasharray="5 6"')).join('')+
        curve(green,t=>[24+17*t,80-envelope(t)*Math.cos(1.5*t)],0,16,160)+dot(24,15);
    }
    case 'series-solutions': // sin(x) and its first and third-order approximations
      return axes(160,80)+curve(blue,t=>[160+34*t,80-37*t],-1.8,1.8,1,2.5,'stroke-dasharray="6 5"')+
        curve(ink,t=>[160+34*t,80-37*(t-t**3/6)],-3.075,3.075,60,2.5)+curve(green,t=>[160+34*t,80-37*Math.sin(t)],-4.2,4.2,92)+dot(160,80);
    case 'laplace-transforms': // e^(-t) maps to 1/(s+1), s >= 0
      return '<path d="M24 124H133M24 22V124M188 124H300M188 22V124" stroke="#869fb0" stroke-width="1.5"/>'+
        curve(green,t=>[24+21*t,124-96*Math.exp(-t)],0,5)+curve(blue,s=>[188+21*s,124-96/(s+1)],0,5)+
        `<path d="M140 75H174M163 64L174 75L163 86" stroke="${ink}" stroke-width="4"/>`+dot(24,28)+dot(188,28);
    case 'systems-phase-portraits': {
      const spiral=(s,t)=>[160+s*139*Math.exp(-.17*t)*Math.cos(t),80-s*79*Math.exp(-.17*t)*Math.sin(t)];
      return axes(160,80)+[-1,1].map(s=>curve(s>0?green:blue,t=>spiral(s,t),0,18,170,3.6)+dot(...spiral(s,0))).join('')+dot(160,80,4);
    }
    default: throw Error('No diagram for '+slug);
  }
}
for (const {slug} of explorers) {
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20V0H20" fill="none" stroke="#dae9e8"/></pattern></defs><rect width="320" height="160" fill="#f4faf8"/><rect width="320" height="160" fill="url(#grid)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${draw(slug)}</g></svg>`;
  writeFileSync(new URL(slug+'.svg', dir), svg+'\n');
}

// E1 opens at x = -1 with y = 3 and y = 1/2 for y' = y(1 - y/2).
// The two solutions approach y = 2 from opposite sides.
const yPixel = y => 231-61*y;
// Stop at x = 3 so the two strokes never overlap at thumbnail scale.
const scale = 415/4;
const solution = (c,t) => [39+scale*t, yPixel(2/(1+c*Math.exp(-t)))];
let field = '';
for (let x = 39; x<=455; x+=26) {
  for (let y=0; y<=3.5; y+=.5) {
    const angle = Math.atan(-61/scale*y*(1-y/2));
    field += curve('#658da3', t=>[x+t*Math.cos(angle),yPixel(y)+t*Math.sin(angle)], -6,6,1,1.7);
  }
}
const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="260" viewBox="0 0 480 260">
<rect width="480" height="260" fill="#10263e"/>
<g stroke-linecap="round" fill="none">
<g opacity=".62">${field}</g>
<path d="M39 15V231H459" stroke="#9bb9cb" stroke-width="1.5"/>
<path d="M39 109H459" stroke="#b3cad6" stroke-width="1.4" stroke-dasharray="4 6"/>
${curve('#ffc157',t=>solution(-1/3,t),0,4,75,4)}
${curve('#54e4ce',t=>solution(3,t),0,4,75,4)}
<circle cx="39" cy="48" r="6" fill="#ffc157" stroke="#fff" stroke-width="2"/>
<circle cx="39" cy="200.5" r="6" fill="#54e4ce" stroke="#fff" stroke-width="2"/>
</g>
<g font-family="Arial,sans-serif" font-size="16" fill="#e3f0fa">
<text x="16" y="53">3</text><text x="16" y="115">2</text><text x="16" y="176">1</text>
<text x="30" y="250">−1</text><text x="138" y="250">0</text><text x="450" y="250">3</text>
</g></svg>`;
writeFileSync(new URL('growth.svg',dir),hero+'\n');
