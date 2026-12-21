// Display geometry only. Each backend receives the same curves, discontinuities,
// cursor and labels. Values outside the viewing window stay in the readout.
import { empty, tools, nice, label } from './timeline.js';
import { paint } from './drawing.js';

const L=86,R=663, jade='#60ead0', amber='#ffbf62', lilac='#c6b9fe', rose='#ff9292';
const X=i=>L+(R-L)*i;
const round=x=>+x.toFixed(2);
const extent=values=>nice(Math.max(0,...values.filter(Number.isFinite).map(Math.abs))*1.04)||1;
function plotBase(el,d){
  const small=el.clientWidth<500, base=empty(), g=tools(base,small);
  const markers=[],tracks=[], span=d.rows.length-1, x=i=>X(i/span);
  let clipped=false;
  function axes(title,top,bottom,lo,hi,log=false){
    const y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
    const y0=y(Math.max(lo,Math.min(0,hi)));
    tracks.push([top,bottom]);
    g.text((L+R)/2,top-25,title,'#f6fbff',small?24:19);
    const n=d.mode==='e6'?4:2;
    for(let i=0;i<=n;i++){
      const v=lo+(hi-lo)*i/n, pos=y(v);
      g.line(L,pos,R,pos,v===0?'#88a0b8':'#314c68',v===0?1.8:1.2);
      const name=log?'1e'+v:label(v);
      g.text(41,pos,name,'#cedbea',Math.min(small?21:17,Math.floor(124/name.length)));
    }
    const ticks=d.mode==='e6'?4:8;
    for(let i=0;i<=ticks;i++){
      const j=i*span/ticks;
      g.line(x(j),top,x(j),bottom,'#314c68');
      if(bottom>450)g.text(x(j),bottom+30,label(d.rows[j].x??d.rows[j].t),'#cedbea',small?21:17);
    }
    function trace(values,color,dash=[],area=false){
      let path='',open=false,positive='',negative='';
      for(let i=0;i<values.length;i++){
        const v=values[i];
        if(v===null){open=false;continue;}
        const jump=d.delay>0 && d.rows[i].t===d.delay;
        if(jump){
          open=false;
          g.line(x(i),top,x(i),bottom,lilac,2,[6,6]);
          if(v!==0)g.dot(x(i),y(v),color,5);
        }
        if(area){
          const line='M'+round(x(i))+' '+round(y0)+'V'+round(y(v));
          if(v>0)positive+=line;
          if(v<0)negative+=line;
        }
        const bound=u=>Math.max(lo,Math.min(hi,u));
        if(v!==bound(v))clipped=true;
        const u=values[i-1];
        if(jump||!Number.isFinite(u))continue;
        if(Math.min(u,v)>hi||Math.max(u,v)<lo){open=false;continue;}
        const a=bound(u),b=bound(v);
        if(!open||u!==a)path+='M'+round(x(i-1+(u===a?0:(a-u)/(v-u))))+' '+round(y(a));
        path+='L'+round(x(i-(b===v?0:(v-b)/(v-u))))+' '+round(y(b));
        open=v===b;
      }
      if(positive)g.path(positive,'#275b60',1.5);
      if(negative)g.path(negative,'#633f56',1.5);
      if(path)g.path(path,color,small?5:3.8,dash);
      markers.push((p,i)=>{
        const v=values[i];
        if(v!==null&&v>=lo&&v<=hi)p.dot(x(i),y(v),color,small?9:7);
      });
    }
    return trace;
  }
  function finish(){
    return {clipped,draw(i,desc){
      const overlay=empty(), p=tools(overlay,small);
      for(const [top,bottom] of tracks)p.line(x(i),top,x(i),bottom,'#f1f8ff',2,[4,5]);
      markers.forEach(mark=>mark(p,i));
      paint(el,{lines:base.lines.concat(overlay.lines),captions:base.captions},desc);
    }};
  }
  return {axes,g,finish};
}
export function analysisPlot(el,d,errorMode) {
  const {axes,g,finish}=plotBase(el,d);
  const {rows}=d;
  if(d.mode==='e7'){
    for(const [key,title,top,bottom,color] of [
      ['y','Signal · g(t)',55,211,jade],['weighted','Weighted signal · e^(−st) g(t)',306,479,amber]
    ]){
      const data=rows.map(r=>r[key]), cap=extent(data);
      const trace=axes(title,top,bottom,data.some(x=>x<0)?-cap:0,data.some(x=>x>0)||data.every(x=>x===0)?cap:0);
      trace(data,color,[],key==='weighted');
    }
  }else{
    const {center,span,conv}=d, top=58,bottom=479;
    const pos=u=>X(.5+(u-center)/(2*span));
    if(conv.radius!==null){
      const a=pos(center-Math.min(span,conv.radius)),b=pos(center+Math.min(span,conv.radius));
      g.path(`M${a} ${top}H${b}V${bottom}H${a}Z`,'#153747',1,[],'#153747');
    }
    if(errorMode){
      const values=rows.map(r=>r.error===null?null:Math.log10(Math.max(1e-14,r.error)));
      const high=Math.max(2,4*Math.ceil((Math.max(...values)+14)/4)-14);
      axes('Absolute difference · log scale',top,bottom,-14,high,true)(values,amber);
    }else{
      const values=rows.map(r=>r.y), sorted=values.filter(Number.isFinite).map(Math.abs).sort((a,b)=>a-b);
      const scale=nice(1.65*sorted[Math.floor((sorted.length-1)*.94)]);
      const trace=axes('Solution and partial sum · x',top,bottom,-scale,scale);
      trace(values,jade);
      trace(rows.map(r=>r.sum),amber,[14,8]);
    }
    for(const a of [center,...d.singular]){
      if(Math.abs(a-center)<=span)g.line(pos(a),top,pos(a),bottom,a===center?lilac:rose,2.5,[7,7]);
    }
    if(conv.radius!==null&&conv.radius<span)for(const u of [center-conv.radius,center+conv.radius]){
      if(!d.singular.includes(u))g.line(pos(u),top,pos(u),bottom,jade,2,[3,7]);
    }
  }
  return finish();
}
