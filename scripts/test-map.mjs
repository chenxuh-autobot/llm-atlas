import {guideHTML} from '../site/guides.js';
// Run after scripts/build.py with Node 22.12+.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSearch, findPath} from '../site/discovery.js';
import {tracks} from '../site/shared.js';

const {entries,topics,timelines}=JSON.parse(readFileSync(new URL('../dist/atlas.json',import.meta.url)));
const byId=new Map(entries.map(n=>[n.id,n]));
const next=new Map(entries.map(n=>[n.id,[]]));
for(const n of entries) for(const key of n.prereqs)next.get(key).push(n.id);

const search=makeSearch(entries);
for(const [query,expected] of Object.entries({
  'LSTM':'lstm','RNN LM':'rnn-language-model','KV Cache':'kv-cache',
  'Attention Is All You Need':'transformer','π₀.₅':'pi05','V-JEPA 2':'v-jepa-2',
  'react':'react','OpenVLA OFT':'openvla-oft','DINOv2':'dinov2'
})) assert.equal(search(query)[0]?.id,expected,query);
const depth=topics.LLM['recurrent-depth'];
assert.equal(depth.start,'looped-transformer');
const depthEntries=depth.entries.map(id=>byId.get(id));
assert.equal(depthEntries.length,6);
for(const [query,id] of Object.entries({
  ACT:'adaptive-computation-time',UT:'universal-transformer',ALBERT:'albert',
  'loop transformer':'looped-transformer','循环 Transformer':'looped-transformer',
  '隐空间推理':'huginn',MoR:'mixture-of-recursions'
})) assert.equal(search(query,depthEntries)[0]?.id,id,query);
assert.equal(search('ACT')[0]?.id,'act'); // Preserve the existing VLA acronym.
for(const entry of entries){
  assert.ok(search(entry.id).some(n=>n.id===entry.id),entry.id);
  const path=findPath('transformer',entry.id,byId,next);
  assert.equal(path.at(-1),entry.id,`Disconnected entry: ${entry.id}`);
  for(const [i,id] of path.entries()) if(i>0){
    const prev=path[i-1];
    assert.ok(next.get(prev).includes(id)||next.get(id).includes(prev));
  }
}
for(const [track,config] of Object.entries(tracks)){
  for(const key of [config.start,...config.route])assert.equal(byId.get(key)?.track,track,key);
  for(const group of Object.values(topics[track])){
    const subset=group.entries.map(id=>byId.get(id));
    assert.equal(search('',subset).length,subset.length);
    assert.ok(search('model',subset).every(n=>group.entries.includes(n.id)));
  }
}
for(const [a,b] of [['lstm','transformer'],['transformer','v-jepa-2'],['rt1','openvla-oft']]){
  const path=findPath(a,b,byId,next);
  assert.ok(path.length>1 && path.every((id,i)=>!i||next.get(path[i-1]).includes(id)));
  assert.deepEqual(findPath(b,a,byId,next),path.reverse());
}
assert.deepEqual(findPath('llava','dreamer',byId,new Map(entries.map(n=>[n.id,[]]))),[]);
const labs=JSON.parse(readFileSync(new URL('../content/timeline-labs.json',import.meta.url)));
assert.deepEqual(new Set(Object.keys(timelines)),new Set(Object.keys(tracks)));
for(const [area,records] of Object.entries(timelines)){
  assert.ok(records.length);
  for(const row of records){
    assert.match(row.date,/^\d{4}-\d{2}(-\d{2})?$/);
    assert.ok(row.citations.length);
    assert.equal(new Set(row.citations.map(c=>c.url)).size,row.citations.length);
    if(area==='Agent'){
      assert.ok(row.citations.some(c=>c.url===row.repository));
      assert.ok(row.kind&&!('parametersB' in row));
    }else{
      const eligible=labs[area].includes(row.organization)&&(area!=='LLM'||row.representative===true);
      assert.equal(row.listed,eligible,row.name);
      assert.ok(row.parametersB>0);
      if(row.pdf)assert.ok(row.citations.some(c=>c.pdf&&c.title),row.name);
    }
  }
  console.log(area,records.filter(row=>area==='Agent'||row.listed).length,'timeline records displayed');
}
console.log(`Checked search, path direction, track membership and connectivity for ${entries.length} entries.`);

const guides=entries.filter(n=>n.track==='LLM');
const compactHTML=s=>s.replace(/>\s+</g,'><').replaceAll('&#x27;','&#39;');
for (const n of entries) {
  const section=guideHTML(n);
  if(n.track!=='LLM') {
    assert.equal(section,'');
    continue;
  }
  assert.ok(n.guide && section.includes('figures/'+n.id+'.svg'), n.id);
  assert.ok(section.includes('figures/'+n.id+'-trace.svg'),n.id);
  const page=readFileSync(new URL('../dist/llm/'+n.id+'/index.html',import.meta.url),'utf8');
  assert.ok(compactHTML(page).includes(compactHTML(section)), 'Static and map guides differ for '+n.id);
}
for (const [q,id] of [['遗忘门','lstm-forget-gate'],['键和值','mqa'],['预填充','prefill-decode'],['目录和查询','attention'],['四份独立草稿','test-time-compute']]) {
  assert.ok(search(q).some(n=>n.id===id),q);
}
console.log('Checked '+guides.length+' static and interactive guides and Chinese search.');
