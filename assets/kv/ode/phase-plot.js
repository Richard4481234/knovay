import { paint } from './drawing.js';
import { empty, tools } from './timeline.js';
import { planeFrame } from '../calc3d/intkit.js';
import { BOX } from './equations.js';

const frame=planeFrame(BOX,690);
const map=p=>{const [x,y]=frame.T(p);return [x,y-75];};
const xy=p=>map(p).map(x=>+x.toFixed(2)).join(' ');
const mint='#60ead0', gold='#ffbf62', purple='#c6b9fe', pink='#ff9292', blue='#85caff';
export const inside=([x,y])=>Math.abs(x)<=5&&Math.abs(y)<=4;
// Clip a segment in world coordinates. Never glue two visible branches across
// the edge when a rotating orbit leaves the viewing window and returns later.
export function segments(points){
  let path='',open=false;
  for(let i=1;i<points.length;i++){
    const p=points[i-1],q=points[i];
    let a=0,b=1;
    for(const k of [0,1]){
      const bound=5-k, delta=q[k]-p[k];
      if(!delta){if(Math.abs(p[k])>bound)b=-1;continue;}
      const u=(-bound-p[k])/delta,v=(bound-p[k])/delta;
      a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));
    }
    if(a>b){open=false;continue;}
    const at=f=>p.map((x,k)=>x+(q[k]-x)*f);
    if(!open||a>0)path+='M'+xy(at(a));
    path+='L'+xy(at(b));open=b===1;
  }
  return path;
}
export function phasePlot(el,d,settings) {
  const small=el.clientWidth<485;
  const layer=empty(),g=tools(layer,small);
  const line=(p,q,color,width=1,dash=[])=>g.line(...map(p),...map(q),color,width,dash);
  const across=(u,c,w,dash)=>{
    const r=1/Math.max(Math.abs(u[0])/5,Math.abs(u[1])/4);
    line(u.map(x=>-x*r),u.map(x=>x*r),c,w,dash);
  };
  for(let x=-5;x<=5;x++){
    line([x,-4],[x,4],x?'#29425c':'#8299af',x?1:1.6);
    g.text(map([x,0])[0],522,x);
  }
  for(let y=-4;y<=4;y++){
    line([-5,y],[5,y],y?'#29425c':'#8299af',y?1:1.6);
    g.text(21,map([0,y])[1],y);
  }
  g.text(666,270,'x');g.text(345,13,'y');
  if(settings.neighbors)for(const path of d.background){
    const s=segments(path);
    if(s)g.path(s,'#326c79',small?2.6:2);
  }
  if(settings.arrows){
    let arrows='';
    for(const {p,u:[x,y]} of d.field){
      const offset=(w,h)=>xy([p[0]+w*x-y*h,p[1]+w*y+x*h]);
      arrows+='M'+offset(-.117,0)+'L'+offset(.117,0)+'M'+offset(.044,.058)+'L'+offset(.117,0)+'L'+offset(.044,-.058);
    }
    if(arrows)g.path(arrows,'#89a7c2',small?2.45:1.7);
  }
  if(settings.clines)d.nullclines.forEach((u,i)=>{
    if(u)across(u,i?pink:blue,settings.eigen?6:3.2,i?[3,7]:[13,6]);
  });
  if(settings.eigen&&!d.scalar)for(const u of d.dirs)across(u.vector,purple,3,[10,6]);
  if(d.rank===1){
    const v=d.nullclines.find(Boolean);
    across(v,'#10263e',8);
    across(v,'#f8e6b4',3.6);
  }
  if(d.rank===2)g.dot(...map([0,0]),'#f7faff',small?8:6);
  if(!d.fixed){
    const path=segments(d.rows.map(r=>r.point));
    if(path){
      g.path(path,'#10263e',small?9:7);
      g.path(path,mint,small?5.8:4.3);
    }
    // Travel arrows are separated by screen distance, even at low speed.
    let dist=0,last=d.seed,count=0;
    for(const {point:p} of d.rows){
      dist+=Math.hypot(p[0]-last[0],p[1]-last[1]); last=p;
      if(dist<1.15||Math.abs(p[0])>4.75||Math.abs(p[1])>3.75||count>=7||Math.hypot(...p)<.22)continue;
      const [x,y]=d.A.map(([a,b])=>a*p[0]+b*p[1]);
      const norm=Math.hypot(x,y);
      if(!norm)continue;
      const h=sign=>[p[0]-(.17*x+sign*.11*y)/norm,p[1]-(.17*y-sign*.11*x)/norm];
      g.path('M'+xy(h(-1))+'L'+xy(p)+'L'+xy(h(1)),mint,4);
      count++;dist=0;
    }
  }
  const [x,y]=map(d.seed);
  g.dot(x,y,gold,small?13:10);g.dot(x,y,'#10263e',small?5:4);
  paint(el,layer,'Phase portrait');
  // The marker is separate from the static paths on both rendering backends.
  const cursor=document.createElement('span');
  cursor.className='ph-marker';cursor.setAttribute('aria-hidden','true');el.append(cursor);
  return (point,desc)=>{
    cursor.hidden=!inside(point);
    if(!cursor.hidden){
      const [cx,cy]=map(point);
      cursor.style.left=(100*cx/690)+'%';cursor.style.top=(100*cy/540)+'%';
    }
    el.setAttribute('aria-label',desc);
  };
}
