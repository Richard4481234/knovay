import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { languageHead, standalone } from '../../tools/languages.mjs';

const read=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const context={window:{}};
const source=read('assets/kv/i18n/messages.js');
vm.runInNewContext(source,context);
const messages=context.window.KvMessages;

test('every resource, prompt and classroom activity has six translations',()=>{
  const items=JSON.parse(read('data/registry.json')).items;
  const study=JSON.parse(read('study/index.html').match(/id="ks-data">([^<]+)<\/script>/)[1]);
  const activities=study.flatMap(item=>item.activity||[]).flat(2)
    .filter(value=>typeof value==='string' && /[a-z]{2}/i.test(value));
  const strings=[...items.flatMap(item=>[item.title,item.description]),...study.map(item=>item.prompt),...activities];
  for(const text of strings){
    assert.ok(Object.hasOwn(messages,text),'Missing translation: '+text);
  }
  const seen=new Set();
  for(const row of source.split('\n').filter(s=>s.startsWith('  "'))){
    const key=Object.keys(JSON.parse('{'+row.trim().slice(0,-1)+'}'))[0];
    assert.ok(!seen.has(key),'Repeated key: '+key);
    seen.add(key);
  }
  for(const [key,values] of Object.entries(messages)){
    assert.equal(values.length,6,key);
    for(const item of values)assert.ok(typeof item==='string' && item.trim() && !/<[A-Za-z]/.test(item),key);
    for(const latin of values.slice(2,5))assert.doesNotMatch(latin,/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u,key);
  }
});
test('all main entry points include the same self-hosted, versioned language assets exactly once',()=>{
  for(const file of ['index.html','explore/index.html','study/index.html','notebook/index.html',
    'learn/index.html','dashboard/index.html','teachers/index.html','courses/index.html',...standalone.knovay]){
    const html=read(file);
    assert.equal(html.split(languageHead()).length,2,file);
    assert.ok(html.indexOf(languageHead())<html.indexOf('</head>'),file);
  }
});
