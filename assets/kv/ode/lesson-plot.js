import { SIMS } from '../learn/sims/manifest.js';
import { h, s, numberControl, readouts, adapter } from '../learn/sims/common.js';
import { val } from './dynamics-guide.js';

const colors=['#ffbf62','#60ead0','#c6b9fe'];
function draw(svg,st,desc){
  const [left,right,low,high]=st.domain;
  const w=st.portrait?265:382, x0=st.portrait?102:68;
  const X=x=>x0+w*(x-left)/(right-left),Y=y=>313-265*(y-low)/(high-low);
  svg.replaceChildren();svg.setAttribute('aria-label',desc);
  const caption=(x,y,text,size=16)=>{s('text',{x,y,fill:'#f5faff','text-anchor':'middle','font-size':size},svg).textContent=text;};
  caption(240,26,st.title,19);
  for(let i=0;i<=4;i++){
    const x=left+(right-left)*i/4,y=low+(high-low)*i/4;
    s('path',{d:`M${X(x)} 48V313M${x0} ${Y(y)}h${w}`,fill:'none',stroke:'#36506c'},svg);
    caption(X(x),337,val(x));
    caption(x0-34,Y(y)+5,String(Number(y.toPrecision(3))),14);
  }
  s('path',{d:`M${X(0)} 48V313M${x0} ${Y(0)}h${w}`,fill:'none',stroke:'#92afc8'},svg);
  if('slope' in st){
    // Tangents in screen coordinates. Changing the initial value leaves the
    // direction at any fixed population unchanged.
    let segments='';
    for(let y=.25;y<high-.1;y+=.25){
      const slope=st.rate*y*(1-y/3), theta=Math.atan2(-265*slope/(high-low),w/(right-left));
      const u=6*Math.cos(theta), v=6*Math.sin(theta);
      for(let x=.125;x<4;x+=.25){
        segments+='M'+(X(x)-u)+' '+(Y(y)-v)+'l'+(2*u)+' '+(2*v);
      }
    }
    s('path',{d:segments,stroke:'#7c9cb6','stroke-width':1.7,fill:'none'},svg);
  }
  st.curves.forEach((c,i)=>{
    if(!c.length)return;
    const d=c.map(([x,y],j)=>(j?'L':'M')+X(x).toFixed(2)+' '+Y(y).toFixed(2)).join('');
    s('path',{d,stroke:colors[i],'stroke-width':i===2?3:3.6,'stroke-dasharray':['10 6','none','2 6'][i],fill:'none','stroke-linejoin':'round','stroke-linecap':'round'},svg);
  });
  const c=st.curves[1];
  for(const [i,[x,y]] of [c[0],c.at(-1)].entries())s('circle',{cx:X(x),cy:Y(y),r:6,fill:i?'white':'#ffbf62',stroke:'#10263e','stroke-width':2},svg);
  if(st.portrait){
    const [x,y]=c[24], [u,v]=c[25];
    const angle=Math.atan2(Y(v)-Y(y),X(u)-X(x))*180/Math.PI;
    s('path',{d:'M-8 -6L0 0L-8 6',transform:`translate(${X(x)} ${Y(y)}) rotate(${angle})`,fill:'none',stroke:'white','stroke-width':3},svg);
  }
}
export function mountInvestigation(parent,key,defaults,compute,labels,hint){
  const spec=SIMS[key], values={...defaults}, controls={};
  const root=h('div',{class:'kl-sim kl-sim--ode'});
  const svg=s('svg',{class:'kl-sim-svg',viewBox:'0 0 480 352',role:'img'});
  const ro=readouts(Object.entries(labels),'Measured values');
  for(const [k,ctl] of Object.entries(spec.controls)){
    controls[k]=numberControl(k,ctl,values[k],v=>{
      const snapped=Math.round(v/ctl.step)*ctl.step;
      controls[k].set(snapped);
      controls[k].onInput(snapped);
    });
  }
  const formats=Object.fromEntries(Object.keys(labels).map(k=>[k,v=>val(v[k])]));
  const describe=st=>hint+' '+Object.entries(labels).map(([k,l])=>l+' '+val(st[k])).join('. ');
  root.append(h('div',{class:'kl-sim-stage'},h('figure',{class:'kl-sim-fig'},svg,h('p',{class:'kl-sim-caption',text:hint}))),
    h('div',{class:'kl-sim-panel'},h('div',{class:'kl-sim-controls'},...Object.values(controls).map(c=>c.el)),ro.el,
    h('p',{class:'kl-sim-live kl-vh','aria-live':'polite'})));
  parent.append(root);
  const api=adapter({root,controls,values,compute,ro,describe,draw:st=>draw(svg,st,describe(st)),readout:st=>ro.update(st,formats)});
  api.update(false);
  return api;
}
