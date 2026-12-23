/* All five Pages origins serve identical, cache-busted, self-hosted assets.
   The English keys in messages.js also serve as the untranslated fallback. */
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
export const languageFiles=['language.css','messages.js','language.js'].map(f=>'assets/kv/i18n/'+f);
// The three inputs are immutable during one build. Hash once per invocation.
let cachedHead;
export function languageHead(){
  return cachedHead ??= languageFiles.map(f=>{
    const bytes=fs.readFileSync(fileURLToPath(new URL('../'+f,import.meta.url)));
    const url='/'+f+'?v='+createHash('sha256').update(bytes).digest('hex').slice(0,10);
    return f.endsWith('.css')?`<link rel="stylesheet" href="${url}">`:`<script defer src="${url}"></script>`;
  }).join('\n')+'\n';
}
export const standalone={
  knovay:['games/index.html','settings/index.html','inbox/index.html','privacy.html'],
  geoproof:['about.html','login.html','paths.html','quiz.html','responses.html'],
  physica:['404.html','experiments.html','heat_transfer_modes.html'],
  calculo:['login.html','quiz.html'],uil:[]
};
export function attachLanguage(html){
  const plain=html.replace(/<!--kv-language-->[\s\S]*?<!--\/kv-language-->\r?\n/g,'');
  if(plain.split('</head>').length!==2)throw Error('Expected exactly one head');
  const anchor=plain.includes('<h2 id="cookies">')?'<style id="kv-dark">':'</head>';
  if(!plain.includes(anchor))throw Error('Missing language asset anchor');
  return plain.replace(anchor,()=>'<!--kv-language-->'+languageHead()+'<!--/kv-language-->\n'+anchor);
}
