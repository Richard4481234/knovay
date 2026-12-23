import { readFileSync } from 'node:fs';
import { activities } from '../content/study/activities.mjs';
import { experiments } from '../content/study/experiments.mjs';
import { bridges, courses, collections } from '../content/study/routes.mjs';

export const coursePaths = Object.keys(courses).map(k => '/courses/' + k + '/');
const words = s => s.split(' ');
export function studyData(reg, lessons) {
  const prompts = new Map();
  for (const file of ['prompts', 'physics', 'math']) {
    const rows = readFileSync(new URL('../content/study/' + file + '.txt', import.meta.url), 'utf8');
    for (const line of rows.trim().split(/\r?\n/)) {
      if (line.startsWith('#')) continue;
      const [id, q] = line.split('|');
      if (!q || prompts.has(id)) throw new Error('Invalid or duplicate investigation ' + id);
      prompts.set(id, q);
    }
  }
  const sims = reg.items.filter(i => i.type === 'simulation');
  const ids = new Set(sims.map(i => i.id));
  const requireId = id => { if (!ids.has(id)) throw new Error('Unknown simulation ' + id); };
  for (const id of [...prompts.keys(), ...Object.keys(activities)]) requireId(id);
  for (const [, group] of [...collections, ...bridges, ...Object.values(courses).flatMap(c => c[2])]) words(group).forEach(requireId);
  for (const [id, a] of Object.entries(activities)) {
    if (a[1].length !== 2 || !a[2] || !a[5] || a.slice(3,5).some(q => q.length !== 5 || new Set(q.slice(1,4)).size !== 3 || ![0,1,2].includes(q[4]))) throw new Error('Invalid activity ' + id);
  }
  return sims.map(it => {
    const {id,title,url,product,subjects,topic,level,description,thumbnail} = it;
    const u = new URL(url);
    if (!prompts.has(id) || !['https://knovay.com','https://physica.knovay.com','https://calculo.knovay.com','https://geoproof.knovay.com'].includes(u.origin)) throw new Error('Missing guide or invalid origin ' + id);
    const bridge = bridges.find(b => words(b[1]).includes(id));
    const adjacent = sims.filter(t => t.subjects[0] === subjects[0]).sort((x,y) => Number(y.topic === topic) - Number(x.topic === topic));
    const next = [...new Set([...(bridge ? words(bridge[1]) : []), ...adjacent.map(x => x.id)])].filter(x => x !== id).slice(0,3);
    return {id,title,url,level,description:it.summary || description,thumbnail,theme:subjects[0] === 'multivariable-calculus' ? '3d' : product,
      subject:reg.subjects.find(s => s.slug === subjects[0]).name, prompt:prompts.get(id), activity:activities[id],
      next, connection:bridge?.[0],
      lessons:lessons.filter(l => l.related?.includes(id)).map(l => [l.id,l.title.replace(/\$/g,''),l.minutes])};
  });
}

export function studyPages(reg, year, data, shell, esc, labs = [], guided = []) {
  const out = [], find = id => data.find(x => x.id === id);
  const link = (id, mode='learn') => '/study/?lab=' + id + '&amp;mode=' + mode;
  const panel = (label, title, body) => `<section class="ks-section"><p class="ks-tag">${esc(label)}</p><h2>${esc(title)}</h2>${body}</section>`;
  function add(slug, heading, desc, body, current, js, noindex=false) {
    const top = slug === 'study' ? '' : `<div class="kv-pagehead"><div class="kv-wrap"><p class="ks-tag"><a href="${slug.startsWith('courses/') ? '/courses/' : '/learn/'}">${slug.startsWith('courses/') ? 'All courses' : 'Learn'}</a> / Knovay</p><h1>${esc(heading)}</h1><p class="kv-lede">${esc(desc)}</p></div></div>`;
    let html = shell({reg, year, title:heading + ' | Knovay', description:desc, canonical:'https://knovay.com/'+slug+'/', current:slug==='notebook'?'notebook':current, noindex,
      body:top + `<div class="ks ${slug === 'study' ? 'ks-wide' : 'kv-wrap'}" data-ks="${slug}">${body}</div>`,
      styles:['assets/kv/study.css', ...(slug==='teachers'?['assets/kv/projectile-class.css']:[])],
      scripts:slug==='study' ? ['assets/kv/atlas-pair.js'] : [], modules:js ? ['assets/kv/'+js+'.js'] : []});
    if (slug === 'study') {
      // Only this page embeds other labs. No user-supplied frame URLs.
      html = html.replace("frame-src 'none'", "frame-src 'self' https://geoproof.knovay.com https://physica.knovay.com https://calculo.knovay.com");
    }
    out.push([slug+'/index.html',html]);
  }
  function list(ids, mode='learn') {
    return '<div class="ks-grid">' + ids.map(id => {
      const i = find(id);
      return `<a class="ks-unit" data-ks-theme="${i.theme}" href="${link(id,mode)}"><img src="${i.thumbnail}" alt="" width="160" height="80" loading="lazy"><span><small>${esc(i.subject)} · ${i.activity ? '5 min' : esc(i.level)}</small><b>${esc(i.title)}</b></span></a>`;
    }).join('') + '</div>';
  }
  const desc = 'Choose a topic and run an experiment. These selections cover parts of each course and are independent of any exam board.';
  add('courses','Browse by course',desc, ['School','AP','University'].map((group,j) =>
    panel(['01','02','03'][j],group === 'AP' ? 'Advanced Placement' : group,'<div class="ks-grid">'+Object.entries(courses).filter(([,c])=>c[1]===group).map(([slug,[name,,units]])=>
      `<a class="ks-unit ks-course" href="/courses/${slug}/"><span><small>${units.length} topics · ${units.reduce((n,u)=>n+words(u[1]).length,0)} experiments</small><b>${esc(name)}</b></span><span aria-hidden="true">↗</span></a>`).join('')+'</div>')).join(''), 'courses');
  for (const [slug,[name,,units]] of Object.entries(courses)) {
    const lab = labs.find(l => l.pages.course === slug);
    const activities = lab?.pathway.filter(step => step.lesson).map(step => {
      const lesson = guided.find(l => l.lab === lab.dir && l.id === step.lesson);
      if (!lesson) throw Error('Unknown course activity ' + step.lesson);
      return `<a class="ks-unit" data-ks-theme="${lab.product}" href="/learn/${lesson.id}/"><span><small>Step ${lab.pathway.indexOf(step)+1} · ${lesson.minutes} min</small><b>${esc(lesson.title)}</b></span></a>`;
    }).join('');
    const path = lab ? `<nav class="ks-ways" aria-label="Course links"><a href="${lab.path}">Follow the ${lab.pathway.length}-step pathway →</a><a href="#course-activities">Guided activities</a><a href="/subjects/${lab.pages.subject}/">Browse the subject</a></nav>` : '';
    const practice = activities ? `<section class="ks-section" id="course-activities"><h2>Guided activities</h2><div class="ks-grid">${activities}</div></section>` : '';
    add('courses/'+slug, name, 'Selected '+name+' investigations, from '+units[0][0].toLowerCase()+' to '+units.at(-1)[0].toLowerCase()+'. Use these alongside your course.',
      path+units.map(([unit,ids],i)=>panel('Topic '+(i+1),unit,list(words(ids)))).join('')+practice,'courses');
  }
  const short = Object.keys(activities);
  if (new Set(experiments.map(e=>e.id)).size!==short.length || experiments.some(e=>!activities[e.id])) throw new Error('Missing classroom activity');
  const lessons=experiments.map(e=>{
    const {subject,theme,activity}=find(e.id);
    return {...e,subject,theme,activity};
  });
  const css=readFileSync(new URL('../assets/kv/classroom.css',import.meta.url),'utf8');
  const groups=[['Geometry','geoproof'],['Motion and electricity','physica'],['Calculus','calculo'],['Linear algebra','linear-algebra'],['Multivariable calculus','3d']];
  const index=groups.map(([name,group],idx)=>{
    const cards=lessons.filter(l=>l.theme===group || (group==='linear-algebra'&&l.theme==='linearia')).map(l=>
      `<a class="ks-unit" href="/classroom/?lab=${l.id}" data-ks-theme="${l.theme}"><img src="${esc(find(l.id).thumbnail)}" alt="" loading="lazy" width="160" height="80"><span><small>${esc(find(l.id).title)}</small><b>${esc(l.title)}</b></span></a>`).join('');
    if(!cards)throw Error('Missing classroom topic '+name);
    return panel('0'+(idx+1),name,'<div class="ks-grid">'+cards+'</div>');
  }).join('');
  const payload=JSON.stringify({experiments:lessons,css}).replaceAll('<','\\u003c');
  out.push(['classroom/index.html',shell({reg,year,title:'20 classroom experiments | Knovay',description:'Run paired experiments, record the data and take a full activity offline.',canonical:'https://knovay.com/classroom/',current:'learn',
    body:`<div id="cx-list"><div class="kv-pagehead"><div class="kv-wrap"><h1>Classroom experiments</h1><p class="kv-lede">Predict a result, compare two setups and take your measurements home. Each lab includes a worksheet, a teacher key and an offline copy.</p></div></div><div class="ks kv-wrap">${index}</div></div>
    <div id="cx-app" class="cx" hidden></div><script type="application/json" id="cx-data">${payload}</script><noscript>Turn on JavaScript to run a lab.</noscript>`,
    styles:['assets/kv/study.css','assets/kv/classroom.css'],modules:['assets/kv/classroom.js']})]);
  add('collections', 'Experiment collections', 'Start with a question or follow an idea from one subject into another. Each experiment has its own challenge.',
    collections.map(([title,ids],i) => panel('Collection 0'+(i+1),title,list(words(ids),'challenge'))).join('')+
    panel('Guided activities','Five-minute discoveries',list(short)),'explore');
  const json = d => `<script type="application/json" id="ks-data">${JSON.stringify(d).replaceAll('<','\\u003c')}</script>`;
  add('study','Study a simulation','Investigate a question, compare two experiments and keep a private notebook using Knovay’s interactive mathematics and physics simulations.',
    `<div id="ks-app"><h1>Study a simulation</h1><p>Choose a simulation from <a href="/courses/">Courses</a> or <a href="/explore/">Explore</a>.</p><noscript>Turn on JavaScript to use the study tools.</noscript></div>${json(data)}`,'learn','study',true);
  const mapData=data.map(({id,title,url,subject,prompt,thumbnail,next,level,connection,lessons,activity})=>{
    const native=labs.find(l=>url.startsWith('https://knovay.com'+l.path));
    return {id,title,subject,prompt,thumbnail,next,level,connection,lessons,check:activity?.[4][4],
      challenge:activity?.[0],native:native?.dir,path:native&&new URL(url).pathname};
  });
  const curriculum=guided.map(({id,title,lab})=>[id,title.replace(/\$/g,''),lab]);
  out.push(['dashboard/index.html',shell({reg,year,current:'dashboard',noindex:true,
    title:'My dashboard | Knovay',canonical:'https://knovay.com/dashboard/',
    description:'Resume a study session, check your progress and follow connections between experiments on this device.',
    styles:['assets/kv/dashboard.css'],modules:['assets/kv/dashboard.js'],
    body:`<div class="kv-wrap kd" id="kd-app"><h1>My dashboard</h1><noscript>Enable JavaScript to view local progress and the learning map. <a href="/explore/">Explore all labs</a></noscript></div><script type="application/json" id="kd-lessons">${JSON.stringify(curriculum).replaceAll('<','\\u003c')}</script>${json(mapData)}`})]);
  add('notebook','My notebook','Revisit saved experiments, your first answers and the next idea to try. These records stay in this browser on this device.',
    `<div id="ks-app"></div><noscript>Turn on JavaScript to read local notes.</noscript>${json(data.map(({id,title,subject,activity,next,theme,thumbnail}) =>
      ({id,title,subject,check:!!activity,next,theme,thumbnail,question:activity?.[0]})))}`,'learn','study',true);
  add('teachers','For teachers','Plan a five-minute warm-up, print a worksheet or set a challenge. Students can open the activity without an account.',
    `<div class="ks-noprint"><a href="/classroom/">Browse 20 classroom experiments</a></div><div id="ks-teacher"></div><noscript>Turn on JavaScript to customize a worksheet.</noscript>${json(data.map(({id,title,subject,prompt,activity,theme})=>({id,title,subject,prompt,activity,theme})))}
    <div class="ks-noprint">${panel('Ready to teach','Five-minute investigations',list(short))}<p><a href="/courses/">Browse by course</a> · <a href="/#teachers">More classroom tools</a> · <a href="/learn/">Full guided lessons</a></p></div>`,'teachers','teachers');
  return out;
}

export function lessonsIntro(data,esc) {
  return `<nav class="ks-ways" aria-label="Learning options"><a href="/classroom/">20 classroom experiments</a><a href="/courses/">By course</a><a href="/notebook/">My notebook</a><a href="/#paths">Geometry paths</a><a href="/linear-algebra/#la-path-h">Linear algebra path</a><a href="/teachers/">For teachers</a></nav>
  <section class="ks-shorts" id="shorts"><h2>Five-minute investigations</h2><p>Make a prediction, test it in the lab and try a second question.</p><div class="ks-grid">${data.filter(x=>x.activity).map(x=>`<a class="ks-unit" data-ks-theme="${x.theme}" href="/study/?lab=${x.id}&amp;mode=learn"><img alt="" loading="lazy" width="105" height="52" src="${esc(x.thumbnail)}"><span><small>${esc(x.subject)}</small><b>${esc(x.activity[0])}</b></span></a>`).join('')}</div></section>
  <h2 id="full-lessons">Full guided lessons</h2>`;
}
