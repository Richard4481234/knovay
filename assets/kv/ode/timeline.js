// Coordinates and clipped paths for the two time-domain plots. All labels
// are generated internally. Text entered in a form never enters SVG markup.
import { pathOf } from '../calc3d/intkit.js';
import { paint } from './drawing.js';

const mint='#60ead0', gold='#ffbf62', purple='#c6b9fe', rose='#f8a2e5', white='#f6fbff', light='#cedbea';
const palette=[gold,purple,rose];
const L=86, R=663;
const round=n=>Number(n.toPrecision(3));
const label=n=>Math.abs(n)>=1e4 || (n!==0 && Math.abs(n)<.001) ? n.toExponential(1):String(round(n));
const nice=n=>{
  if(n===0)return 1;
  const unit=10**Math.floor(Math.log10(n));
  return Math.ceil(n/unit*2)*unit/2;
};
const empty=()=>({lines:[],captions:[]});
export { empty, tools, nice, label };
function tools(layer,small) {
  const path=(d,color,width=1.5,dash=[],fill='none')=>layer.lines.push({d,color,width,dash,fill});
  const line=(x,y,u,v,...args)=>path(`M${x} ${y}L${u} ${v}`,...args);
  const dot=(x,y,color,r=5)=>path(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,'#10263e',2,[],color);
  const text=(x,y,s,c=light,size=small?22:17)=>layer.captions.push({x,y,s,c,size});
  return {path,line,dot,text};
}

// Intersect each line segment with the plot range. Never project an offscale
// point onto the border or join two sides of a missing interval.
function clipped(points,min,max,X,Y){
  let d='';
  for(let i=1;i<points.length;i++) {
    const [t,a]=points[i-1],[u,b]=points[i];
    if(!Number.isFinite(a)||!Number.isFinite(b)||Math.min(a,b)>max||Math.max(a,b)<min)continue;
    const bound=v=>Math.max(min,Math.min(max,v));
    const p=bound(a),q=bound(b);
    const x=p===a?t:t+(u-t)*(p-a)/(b-a),y=q===b?u:t+(u-t)*(q-a)/(b-a);
    d+=`M${X(x).toFixed(2)} ${Y(p).toFixed(2)}L${X(y).toFixed(2)} ${Y(q).toFixed(2)}`;
  }
  return d;
}
const xPos=(t,T)=>L+(R-L)*t/T;
export function timeAt(element,x,T){
  const b=element.getBoundingClientRect();
  return T*Math.min(1,Math.max(0,((x-b.left)*690/b.width-L)/(R-L)));
}
export function timeline(el,d,view,focus) {
  const small=el.clientWidth<500, base=empty();
  const {line,text,path,dot}=tools(base,small), X=t=>xPos(t,d.T);
  const ticks=d.mode==='e4'?4:6;
  const guides=[];
  function axes(name,top,bottom,low,high,n,log=false){
    const Y=v=>bottom-(v-low)/(high-low)*(bottom-top);
    text((L+R)/2,top-23,name,white,small?24:19);
    for(let i=0;i<=n;i++){
      const v=low+(high-low)*i/n, y=Y(v);
      line(L,y,R,y,Math.abs(v)<1e-12?'#718ca6':'#324d68');
      text(41,y,log?'1e'+v:label(v),light,small?19:16);
    }
    for(let i=0;i<=ticks;i++){
      const x=X(i*d.T/ticks);
      line(x,top,x,bottom,'#324d68');
      if (bottom>=465) text(x,bottom+28,i*d.T/ticks);
    }
    guides.push([top,bottom]);
    return Y;
  }
  let markers, clipCount=0;
  if(d.mode==='e4'){
    const log=view!=='value';
    const convert=v=>v===null?null:log?Math.log10(Math.max(1e-15,v)):v;
    const samples=d.rows.flatMap(r=>r.values.map(a=>convert(a[view]))).filter(Number.isFinite);
    const reference=d.exact.map(p=>p[1]);
    const cap=nice(Math.max(.1,...reference.map(Math.abs))*1.6);
    let low,high;
    if(log) {low=-15;high=Math.max(0,Math.ceil(Math.max(0,...samples)/5)*5);}
    else {
      high=nice(Math.max(.1,...reference,...samples));
      low=Math.min(0,...reference,...samples)<0?-nice(Math.abs(Math.min(...samples,...reference))):0;
      if(focus){low=Math.max(low,-cap); high=Math.min(high,cap);}
    }
    const Y=axes(log?view==='global'?'Absolute global error · log scale':'One-step error · log scale':'Solution y(t)',53,480,low,high,log?5:4,log);
    if(!log && low<0)line(L,Y(0),R,Y(0),'#91a7be',2,[5,5]);
    if(!log)path(clipped(d.exact,low,high,X,Y),mint,small?6:4.5);
    for(let k=0;k<3;k++){
      const points=d.rows.map(r=>[r.t,convert(r.values[k][view])]);
      const inside=points.every(([,v])=>v===null||(v>=low && v<=high));
      if(!inside)clipCount++;
      const dash=[[13,8],[4,7],[]][k];
      if(inside) {
        const p=points.filter(([,v])=>v!==null);
        if(p.length>1)path(pathOf(p,([x,y])=>[X(x),Y(y)]),palette[k],k===2?2.8:3.6,dash);
      } else path(clipped(points,low,high,X,Y),palette[k],3.6,dash);
      if(d.rows.length<=33)for(const [t,y] of points)if(y!==null&&y>=low&&y<=high)dot(X(t),Y(y),palette[k],small?5:4);
    }
    if(d.pole!==null && d.pole<=d.T)line(X(d.pole),53,X(d.pole),480,'#ff9292',3,[8,6]);
    markers=(row,g)=>{
      if(!log && row.y>=low&&row.y<=high)g.dot(X(row.t),Y(row.y),mint,8);
      row.values.forEach((v,k)=>{
        const y=convert(v[view]);
        if(y!==null&&y>=low&&y<=high)g.dot(X(row.t),Y(y),palette[k],6);
      });
    };
  } else {
    const basis=d.general?['y(t)','y′(t)']:['Position x · m','Velocity v · m/s'];
    const yMaps=['x','v'].map((key,i)=>{
      const scale=nice(i?d.maxV:d.maxX);
      const Y=axes(basis[i],i?335:119,i?480:266,-scale,scale,2);
      path(pathOf(d.rows.map(r=>[r.t,r[key]]),([x,y])=>[X(x),Y(y)]),i?gold:mint,small?4.5:3.5,i?[10,5]:[]);
      return Y;
    });
    markers=(r,g)=>{
      for(const [i,v] of [r.x,r.v].entries())g.dot(X(r.t),yMaps[i](v),i?gold:mint,7);
      const center=(L+R)/2, bx=center+Math.min(208,Math.max(-208,208*r.x/(d.maxX||1)));
      if(d.general){
        g.line(L,47,R,47,'#718ca6',3);
        g.dot(bx,47,mint,10);
        g.text(center,17,'Relative position');
        return;
      }
      g.line(L,70,R,70,'#718ca6',2);
      g.line(L,21,L,70,light,4);
      g.line(center,16,center,72,'#718ca6',2,[4,6]);
      const coil=Array.from({length:25},(_,i)=>[L+8+(bx-L-36)*i/24,i===0||i===24?46:46+(i%2?12:-12)]);
      g.path(pathOf([[L,46],...coil,[bx-23,46]],p=>p),light,2.5);
      g.path(`M${bx-23} 23h46v46h-46z`,white,2,[],mint);
      g.text(bx,46,'m','#10263e',21);
      if(d.F>0 && Math.abs(r.drive/d.F)>.04){
        const pos=bx+60*r.drive/d.F, side=Math.sign(r.drive);
        g.line(bx,12,pos,12,gold,3);
        g.path(`M${pos-7*side} 5L${pos} 12L${pos-7*side} 19`,gold,3);
      }
    };
  }
  text((L+R)/2,530,d.mode==='e4'||d.general?'Time t':'Time t · s',light,small?20:16);
  return {clipCount,draw(row,description){
    const live=empty(), g=tools(live,small);
    for(const [a,b] of guides)g.line(X(row.t),a,X(row.t),b,white,2,[5,4]);
    markers(row,g);
    paint(el,{lines:base.lines.concat(live.lines),captions:base.captions.concat(live.captions)},description);
  }};
}
