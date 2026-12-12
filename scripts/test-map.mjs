// Run after scripts/build.py with Node 22.12+.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeSearch, findPath} from '../site/discovery.js';
import {tracks} from '../site/shared.js';

const {entries,topics,paths}=JSON.parse(readFileSync(new URL('../dist/atlas.json',import.meta.url)));
const byId=new Map(entries.map(n=>[n.id,n]));
const next=new Map(entries.map(n=>[n.id,[]]));
for(const n of entries) for(const key of n.prereqs)next.get(key).push(n.id);

const search=makeSearch(entries);
for(const [query,expected] of Object.entries({
  'LSTM':'lstm','RNN LM':'rnn-language-model','KV Cache':'kv-cache',
  'Attention Is All You Need':'transformer','π₀.₅':'pi05','V-JEPA 2':'v-jepa-2',
  'react':'react','OpenVLA OFT':'openvla-oft','DINOv2':'dinov2'
})) assert.equal(search(query)[0]?.id,expected,query);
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
assert.deepEqual(new Set(paths.cup.steps.map(([id])=>byId.get(id).track)),new Set(Object.keys(tracks)));
console.log(`Checked search, path direction, track membership and connectivity for ${entries.length} entries.`);
