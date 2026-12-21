// Study links carry experiment settings and an optional public prompt. No notebook state.
export const data = JSON.parse(document.getElementById('ks-data').textContent);
export const find = id => data.find(item => item.id === id);
export const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const $ = id => document.getElementById(id);
export const launchId = 'physica/projectile';
export function launch(raw) {
  if (typeof raw !== 'string' || raw.length > 100) return '';
  const parts = raw.split(',');
  if (parts.length !== 5 || !['ball','rocket','comet','dart'].includes(parts[4])) return '';
  const bounds = [[1,80],[1,89],[0,60],[0.01,100]];
  if (!bounds.every(([lo,hi],i) => parts[i].trim() && Number(parts[i]) >= lo && Number(parts[i]) <= hi)) return '';
  return [...parts.slice(0,4).map(Number),parts[4]].join(',');
}
export const validMode = m => ['learn','explore','challenge'].includes(m) ? m : 'learn';
export const clean = (s,len=320) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').slice(0,len) : '';
export function link(id,{mode,compare,left,right,task}={}) {
  if (!find(id)) return '/explore/';
  const hash = new URLSearchParams();
  if (id === launchId && launch(left)) hash.set('left',launch(left));
  if (compare && id === launchId && launch(right)) hash.set('right',launch(right));
  if (clean(task).trim()) hash.set('task',clean(task).trim());
  return '/study/?lab='+id+'&mode='+validMode(mode)+(compare ? '&compare=1' : '')+(hash.size ? '#'+hash : '');
}
export function choices(check) { return check.slice(1,4).map(esc).join('  ·  '); }
export function answer(check) { return check[check[4]+1]; }
export async function share(path, output) {
  const url = new URL(path,location.origin).href;
  output.hidden = false;
  output.value = url;
  try {
    await navigator.clipboard.writeText(url);
    return 'Link copied.';
  } catch {
    output.focus(); output.select();
    return 'Copy the selected link.';
  }
}
export function download(name, text, type='text/plain') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], {type:type+';charset=utf-8'}));
  a.download = name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
