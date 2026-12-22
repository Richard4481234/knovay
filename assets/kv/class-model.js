// One calculation per run. Lines, points and annotations are expressed in model
// units. The same code is serialized into the portable single-lesson file.
export function measure(kind, values) {
  const [a,b,c]=values;
  const rad=Math.PI/180, g=9.81;
  const {sqrt,cos,sin,hypot,abs}=Math;
  const shapes=[];
  const path=(role,...points)=>shapes.push({role,points});
  const mark=(x,y,text='')=>shapes.push({role:'point',points:[[x,y]],text});
  const plot=(fn,start,end,role='line')=>{
    const points=Array.from({length:101},(_,i)=>fn(start+(end-start)*i/100));
    path(role,...points);
    return points;
  };
  const origin=[0,0];
  const vector=(role,p,q=origin)=>path(role,q,p);
  function result(numbers,x,y,caption,equal=false) {
    if (numbers.length!==3 || !numbers.every(n=>n===null||Number.isFinite(n))) throw new Error('Invalid measurement');
    return {numbers,x,y,caption,equal,shapes};
  }
  switch(kind) {
    case 'squares': {
      path('fill',origin,[a,0],[a,b],origin);
      path('aux',origin,[0,-a],[a,-a],[a,0]);
      path('aux',[a,0],[a+b,0],[a+b,b],[a,b]);
      const z=-c-1;
      path('alt',[z,0],[z,c],[-1,c],[-1,0],[z,0]);
      mark(z+c/2,c/2,'c²');
      return result([a*a+b*b,c*c,a*a+b*b-c*c],'x','y','The separate square tests c against the two leg squares.',true);
    }
    case 'similar':
      path('fill',origin,[a*c,0],[0,b*c],origin);
      path('alt',origin,[a,0],[0,b],origin);
      return result([a*c,b*c,a*b*c*c/2],'x','y','The dashed triangle is the reference. Both share a right angle.',true);
    case 'cosine': {
      const u=b*cos(c*rad),v=b*sin(c*rad),d=a*a+b*b-2*a*b*cos(c*rad);
      path('fill',origin,[a,0],[u,v],origin);
      path('aux',[u,0],[u,v]);path('alt',[a,0],[u,v]);
      mark(0,0,'C');
      return result([sqrt(d),d,d-a*a-b*b],'x','y','The dashed side is opposite the included angle C.',true);
    }
    case 'euler': {
      const oy=(b*b-a*b+c*c)/(2*c),o=[a/2,oy],h=[b,c-2*oy],cent=[(a+b)/3,c/3];
      const d=hypot(o[0]-cent[0],o[1]-cent[1]);
      path('fill',origin,[a,0],[b,c],origin);path('alt',o,h);
      mark(...o,'O');mark(...cent,'G');mark(...h,'H');
      return result([d,2*d,3*d],'x','y','O circumcenter · G centroid · H orthocenter',true);
    }
    case 'launch': {
      const vx=a*cos(b*rad),vy=a*sin(b*rad),t=(vy+sqrt(vy*vy+2*g*c))/g;
      plot(s=>[vx*s,Math.max(0,c+vy*s-g*s*s/2)],0,t);
      mark(vx*t,0);mark(vx*vy/g,c+vy*vy/(2*g));
      return result([t,c+vy*vy/(2*g),vx*t],'Distance (m)','Height (m)','The markers show the apex and landing point.',true);
    }
    case 'force': {
      const acc=a/b;
      plot(t=>[t,acc*t*t/2],0,c);
      mark(c,acc*c*c/2);
      return result([acc,acc*c,acc*c*c/2],'Time (s)','Position (m)','A flat line means the cart remains at rest.');
    }
    case 'energy': {
      const e=a*g*b,k=e*c/100;
      path('line',[0,e],[100,0]);path('alt',[0,0],[100,e]);
      path('aux',[c,0],[c,e]);mark(c,k);mark(c,e-k);
      return result([e-k,k,sqrt(2*k/a)],'Drop (%)','Energy (J)','Solid is potential. Dashed is kinetic. The markers track your drop.');
    }
    case 'impact': {
      const u=4*(a-b*c)/(a+b),v=4*a*(1+c)/(a+b);
      path('line',[0,-4],[1,0],[2,u]);path('alt',[0,0],[1,0],[2,v]);mark(1,0);
      return result([u,v,Math.max(0,8*a-(a*u*u+b*v*v)/2)],'Time (s)','Position (m)','Cart 1 is solid. Cart 2 is dashed. They collide at 1 s.');
    }
    case 'charge': {
      const k=.00899,force=k*a*b/(c*c);
      plot(d=>[d,k*a*b/(d*d)],Math.max(.1,c*.5),c*1.65);
      mark(c,force);
      return result([force,8990*(a-b)*4/(c*c),k*a*b/c],'Gap (m)','Force (N)','Positive force pushes the right particle to the right.');
    }
    case 'plates': {
      const cap=8.8541878128*c*.1/b;
      path('line',origin,[b,a]);
      mark(b,a);path('alt',[b,0],[b,a]);
      return result([a*1000/b,cap,cap*a],'Distance (mm)','Potential (V)','The absolute slope in V/m is the field magnitude.');
    }
    case 'circuit': {
      const r=[b,2*b,b/2][c];
      path('alt',origin,[24,24/b]);path('line',origin,[24,24/r]);mark(a,a/r);
      return result([r,a/r,a*a/r],'Voltage (V)','Current (A)','Dashed is one resistor. The dot is your battery operating point.');
    }
    case 'tangent': {
      const l=Math.min(-2,a-1,a+b-1),r=Math.max(2,a+1,a+b+1);
      plot(t=>[t,t*t],l,r);
      path('alt',[l,2*a*l-a*a],[r,2*a*r-a*a]);
      if(b!==0){path('aux',[l,a*a+(2*a+b)*(l-a)],[r,a*a+(2*a+b)*(r-a)]);mark(a+b,(a+b)**2);}
      mark(a,a*a);
      return result([a*a,b===0?null:2*a+b,2*a],'x','f(x)','Dashed is the tangent. A zero step makes the secant undefined.');
    }
    case 'integral': {
      const pts=Array.from({length:81},(_,i)=>a+i*(b-a)/80);
      path('fill',[a,0],...pts.map(t=>[t,sin(t)]),[b,0]);
      plot(t=>[t,sin(t)],-Math.PI,Math.PI);
      plot(t=>[t,cos(a)-cos(t)],-Math.PI,Math.PI,'alt');mark(b,cos(a)-cos(b));
      return result([cos(a)-cos(b),sin(b),b-a],'x (radians)','Value','Solid is sin x. Dashed is accumulated area from a to x.');
    }
    case 'extrema': {
      const f=t=>t**3-3*t,l=a-b,r=a+b;
      const xs=[l,...[-1,1].filter(t=>l<t&&t<r),r],ys=xs.map(f);
      const min=Math.min(...ys),max=Math.max(...ys);
      plot(t=>[t,f(t)],l,r);
      for(const t of xs)mark(t,f(t));
      return result([min,max,xs[ys.indexOf(max)]],'x','f(x)','Dots show endpoints and all interior stationary points.');
    }
    case 'taylor': {
      const exact=a?sin:Math.exp;
      function poly(t) {
        let s=0,m=1;
        for(let k=0;k<=b;k++){if(k)m*=t/k;s+=m*(a?[0,1,0,-1][k%4]:1);}
        return s;
      }
      const l=Math.min(-1,c-.3),r=Math.max(1,c+.3);
      plot(t=>[t,exact(t)],l,r);plot(t=>[t,poly(t)],l,r,'alt');
      mark(c,poly(c));mark(c,exact(c));
      return result([exact(c),poly(c),abs(exact(c)-poly(c))],'x','Value','Solid is the function. Dashed is the Taylor polynomial.');
    }
    case 'matrix':
      path('fill',origin,[a,0],[a+c,b],[c,b],origin);
      path('alt',origin,[1,0],[1,1],[0,1],origin);
      vector('arrow',[a+c,b]);
      return result([a*b,abs(a*b),hypot(a+c,b)],'x','y','The arrow is the transformed diagonal. Dashed is the unit square.',true);
    case 'eigen': {
      const x=cos(rad*c),y=sin(rad*c),vx=x*a,vy=y*b;
      vector('arrow',[vx,vy]);vector('second',[x,y]);mark(vx,vy);
      return result([x*vx+y*vy,x*vy-y*vx,hypot(vx,vy)],'x','y','Orange shows the unit input. Blue shows its image under A.',true);
    }
    case 'projection': {
      const x=cos(rad*c),y=sin(rad*c),p=a*x+b*y,u=p*x,v=p*y;
      path('aux',[-6*x,-6*y],[6*x,6*y]);path('alt',[u,v],[a,b]);
      vector('arrow',[a,b]);mark(u,v);
      return result([u,v,hypot(a-u,b-v)],'x','y','The point is the projection. The dashed segment is the residual.',true);
    }
    case 'gradient': {
      const x=cos(rad*c),y=sin(rad*c),r=hypot(a,b);
      plot(t=>[r*cos(t),r*sin(t)],0,2*Math.PI,'aux');
      vector('arrow',[a+2*a,b+2*b],[a,b]);vector('second',[a+x,b+y],[a,b]);mark(a,b);
      return result([2*a,2*b,2*a*x+2*b*y],'x','y','The gradient is blue. A unit step is orange. The circle is a contour.',true);
    }
    case 'field': {
      const scale=.18/Math.max(1,hypot(a,b));
      for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++){
        if((x||y)&&(a||b))vector('arrow',[x+scale*(a*x-b*y),y+scale*(b*x+a*y)],[x,y]);
        else mark(x,y);
      }
      mark(c,1,'P');
      return result([2*a,2*b,hypot(a*c-b,b*c+a)],'x','y','P is the probe. Use the readings for magnitudes. Arrows show directions.',true);
    }
    default: throw new RangeError('Unknown classroom model');
  }
}
