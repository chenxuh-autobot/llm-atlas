import {tracks, esc, marker, topic, external, bibliography} from './shared.js';
import {renderGraph} from './graph.js';
import {chartsPage, timelineModelPage, timelineTracks} from './charts.js';
import {isLossSeries, lossChartsPage, lossPageTitle} from './loss-charts.js';
import {geminiChartPage} from './gemini-chart.js';

const main = document.querySelector('main');
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
};
const survey = 'https://arxiv.org/abs/2303.18223v19';
const glass = '<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>';
const trackUrl = t=>t==='all'?'#/':'#/track/'+t;
const llmTopics = {
  basics: {label:'Basic Concepts', entries:[
    'kneser-ney', 'nplm', 'word2vec', 'bpe', 'sentencepiece', 'lm-head', 'attention',
    'attention-masks', 'causal-lm', 'decoding', 'kv-cache', 'cot', 'zero-shot-cot',
    'mmlu', 'helm', 'gpqa', 'pass-at-k'
  ]},
  architecture: {label:'Model Architecture', entries:[
    'rnn', 'bptt', 'recurrent-gradients', 'lstm', 'bidirectional-rnn', 'lstm-forget-gate',
    'rnn-language-model', 'lstm-language-model', 'gru', 'seq2seq', 'alignment', 'awd-lstm',
    'ulmfit', 'elmo', 'transformer', 'rnn-to-transformer', 'rwkv', 'ffn', 'moe', 'transformer-xl',
    'rmsnorm', 'mqa', 'swiglu', 'longformer', 'rope', 'gqa', 'mla', 'switch', 'mixtral',
    'transformer-normalization', 'mamba', 'gemini', 'deepseek-v3', 'llama4', 'gemma4',
    'qwen3-5', 'deepseek-v4'
  ]},
  'recurrent-models': {label:'RNNs to Transformers', entries:[
    'nplm', 'rnn', 'bptt', 'recurrent-gradients', 'lstm', 'bidirectional-rnn',
    'lstm-forget-gate', 'rnn-language-model', 'lstm-language-model', 'gru', 'seq2seq',
    'alignment', 'transformer', 'awd-lstm', 'ulmfit', 'elmo', 'rnn-to-transformer', 'gpt1',
    'rwkv', 'mamba'
  ]},
  pretraining: {label:'Pretraining', entries:[
    'gpt1', 'bert', 'gpt2', 't5', 'gpt3', 'scaling-laws', 'chinchilla', 'palm', 'llama', 'olmo',
    'dclm', 'gpt4', 'llama3', 'megatron-lm', 'zero', 'gshard', 'adamw', 'mixed-precision',
    'pipeline-parallelism', 'deduplication', 'learning-rate-schedules', 'muon',
    'grok1', 'hunyuan-large', 'seed-oss', 'minimax-m4'
  ]},
  'mid-training': {label:'Mid-Training', entries:[
    'adaptive-pretraining', 'mid-training', 'olmo2-mid-training',
    'glm-4-5-mid-training', 'glm-5-mid-training', 'yarn'
  ]},
  'post-training': {label:'Post-Training', entries:[
    'lora', 'flan', 'rlhf-summarization', 'instructgpt', 'dpo', 'qlora', 'deepseekmath',
    'sft', 'on-policy-distillation', 'galore', 'deepseek-r1', 'qwen3', 'rlvr', 'ppo', 'star',
    'process-supervision', 'gpt-oss', 'kimi-k2'
  ]},
  inference: {label:'Model Inference', entries:[
    'prefill-decode', 'flashattention', 'speculative-decoding', 'eagle',
    'continuous-batching', 'pagedattention', 'prefix-caching', 'chunked-prefill',
    'disaggregated-serving', 'inference-parallelism', 'gptq', 'awq', 'kv-cache-quantization',
    'self-consistency', 'self-refine', 'plan-and-solve', 'tree-of-thoughts', 'test-time-compute',
    'constrained-decoding'
  ]}
};
const vlmTopics = {
  basics: {label:'Visual Foundations', entries:[
    'show-and-tell', 'vqa', 'bottom-up-attention', 'visual-grounding', 'vit'
  ]},
  alignment: {label:'Image–Text Alignment and Pretraining', entries:[
    'visualbert', 'uniter', 'clip', 'align', 'albef', 'blip', 'siglip', 'datacomp', 'siglip2'
  ]},
  architecture: {label:'Model Architecture and Fusion', entries:[
    'flamingo', 'pali', 'blip2', 'qwen-vl', 'chameleon', 'idefics2', 'paligemma', 'deepseek-vl2', 'qwen3-vl'
  ]},
  'post-training': {label:'Instruction Tuning and Reasoning', entries:[
    'llava', 'llava-rlhf', 'llava-1-5', 'sharegpt4v', 'visual-cot', 'r1-vl'
  ]},
  inference: {label:'Visual Inference', entries:[
    'video-llava', 'gemini-1-5', 'fastv', 'internvl-1-5', 'llava-onevision', 'qwen2-vl', 'deepseek-ocr2'
  ]},
  evaluation: {label:'Evaluation and Reliability', entries:[
    'vqa-v2', 'textvqa', 'docvqa', 'chartqa', 'pope', 'mmbench', 'ocrbench', 'mathvista', 'mmmu'
  ]}
};
const agentTopics = {
  fundamentals: {label:'Agent Fundamentals', entries:[
    'mrkl', 'agent-loop', 'pal', 'agent-workflows'
  ]},
  planning: {label:'Reasoning, Planning, and Feedback', entries:[
    'saycan', 'react', 'reflexion', 'llm-plus-p', 'rap', 'critic', 'lats', 'adapt', 'webdancer'
  ]},
  memory: {label:'Memory and Retrieval', entries:[
    'rag', 'generative-agents', 'memgpt', 'voyager'
  ]},
  tools: {label:'Tools and Protocols', entries:[
    'toolformer', 'gorilla', 'rewoo', 'function-calling', 'mcp', 'agent-skills'
  ]},
  harness: {label:'Harness and Runtime', entries:[
    'agent-harness', 'durable-agent-execution', 'agent-tracing', 'sandbox-and-approvals',
    'context-engineering', 'context-compaction', 'long-running-agents', 'eval-harness',
    'harness-engineering', 'managed-agent-runtime'
  ]},
  'multi-agent': {label:'Multi-Agent Systems', entries:[
    'camel', 'autogen', 'magentic-one', 'a2a'
  ]},
  evaluation: {label:'Environments and Evaluation', entries:[
    'webarena', 'agentbench', 'swe-bench', 'gaia', 'osworld', 'swe-agent', 'tau-bench', 'browsecomp'
  ]}
};
const topicsByTrack = {LLM: llmTopics, VLM: vlmTopics, Agent: agentTopics};
const trackTopicUrl = (track, id) => trackUrl(track) + '/' + id;
let entries, timelines, byId, repo, branch, papers, stopPage;

function indexPapers() {
  const index = new Map();
  for (const item of entries) {
    for (const source of item.sources) {
      if (!index.has(source.url)) index.set(source.url,{...source,items:[]});
      index.get(source.url).items.push(item);
    }
  }
  return [...index.values()];
}

function searchField(label,id) {
  return `<label class="searchbar">${glass}<input id="${id}" type="search" placeholder="${label}" aria-label="${label}"></label>`;
}
function tabs(track) {
  return `<div class="tabs" role="group" aria-label="Filter by track">${['all',...Object.keys(tracks)].map(t=>
    `<a class="tab ${t===track?'on':''}" href="${trackUrl(t)}" ${t===track?'aria-current="true"':''}>${t==='all'?'Overview':t}</a>`).join('')}</div>`;
}
function showMap(track, topicId) {
  const trackEntries = entries.filter(entry=>track==='all'||entry.track===track);
  const groups = topicsByTrack[track] ?? {};
  const filterId = track.toLowerCase() + '-topic';
  const selected = Object.hasOwn(groups, topicId) ? topicId : '';
  function entriesForTopic(id) {
    const topicEntries = groups[id]?.entries;
    return topicEntries ? trackEntries.filter(entry=>topicEntries.includes(entry.id)) : trackEntries;
  }
  function mapTitle(id) {
    return groups[id]?.label ?? (track === 'all' ? 'Knowledge Map' : tracks[track].name);
  }
  let subset = entriesForTopic(selected);
  const topicFilter = Object.hasOwn(topicsByTrack, track) ? `<label class="topic-filter">Topic
    <select id="${filterId}"><option value="">All ${track} topics</option>
    ${Object.entries(groups).map(([id, group])=>
      `<option value="${id}" ${id===selected?'selected':''}>${esc(group.label)}</option>`
    ).join('')}</select></label>` : '';
  main.innerHTML=`<header class="hero"><div><h1>Foundation Model Atlas</h1><p>Trace how language models evolved and how they came to work with images, actions, and tools.</p></div>
    <div class="stats"><div><strong>${entries.length}</strong><span>Entries</span></div><div><strong>${Object.keys(tracks).length}</strong><span>Tracks</span></div><div><strong>${papers.length}</strong><span>References</span></div></div></header>
    ${topicFilter}
    <section class="workspace" aria-label="Knowledge map and entry index"><div class="map-panel"><div class="maphead"><h2 id="map-heading">${esc(mapTitle(selected))}</h2>${tabs(track)}</div>
    <div class="graph-area"></div><div class="mapfoot"><div class="legend">${Object.keys(tracks).map(marker).join('')}</div><small>${track==='all'?'Drag to pan. Dashed links span other entries.':'Drag to pan. Arrows point to follow-on topics.'}</small></div></div>
    <aside class="index-panel"><div class="indexhead"><h2>Entry Index</h2><span class="count" id="matches" aria-live="polite"></span></div>
    ${searchField('Search entries or papers','entry-search')}<div class="index-list"></div></aside></section>
    <section class="routes"><h2>Explore by Track</h2><div class="route-grid">${Object.entries(tracks).map(([key,t])=>
      `<a class="route-card" href="${trackUrl(key)}">${marker(key)}<strong>${t.name}</strong><small>${t.detail}</small></a>`).join('')}</div></section>`;
  const graphArea = main.querySelector('.graph-area');
  stopPage = renderGraph(graphArea, subset, track);
  const input=document.getElementById('entry-search');
  const list=main.querySelector('.index-list');
  const update=()=>{
    const q=input.value.toLocaleLowerCase().trim();
    const results=subset.filter(n=>[n.id,n.title,n.subtitle,n.track,n.summary,...n.sources.map(s=>s.title)].join(' ').toLowerCase().includes(q));
    document.getElementById('matches').textContent=results.length + (results.length === 1 ? ' entry' : ' entries');
    list.innerHTML=results.map(n=>`<a class="index-link" href="${topic(n.id)}"><div class="index-meta">${marker(n.track)}<span class="date">${n.date.replace('-','.')}</span></div><strong>${esc(n.title)}</strong><small>${esc(n.subtitle)}</small></a>`).join('')||'<p class="empty">No matching entries.</p>';
    list.scrollTop=0;
  };
  input.oninput=update;update();
  const filter = document.getElementById(filterId);
  if (filter) {
    filter.onchange = () => {
      subset = entriesForTopic(filter.value);
      document.getElementById('map-heading').textContent = mapTitle(filter.value);
      const url = filter.value ? trackTopicUrl(track, filter.value) : trackUrl(track);
      history.replaceState(history.state, '', url);
      stopPage?.();
      stopPage = renderGraph(graphArea, subset, track);
      update();
    };
  }
}

function related(items) {
  return items.map(n=>`<a class="textlink" href="${topic(n.id)}">${esc(n.title)}</a>`).join('');
}
function showEntry(n) {
  const before=n.prereqs.map(id=>byId.get(id)), after=entries.filter(item=>item.prereqs.includes(n.id));
  const path='content/'+n.track.toLowerCase()+'/'+n.id+'.json';
  const edit=repo+'/edit/'+branch+'/'+path;
  const group = Object.entries(topicsByTrack[n.track] ?? {}).find(([, group])=>group.entries.includes(n.id));
  const groupLink = group ? `<a href="${trackTopicUrl(n.track, group[0])}">${esc(group[1].label)}</a><span>/</span>` : '';
  main.innerHTML=`<div class="breadcrumb"><a href="#/">Knowledge Map</a><span>/</span><a href="${trackUrl(n.track)}">${n.track} · ${tracks[n.track].name}</a><span>/</span>${groupLink}<span>${esc(n.title)}</span></div>
    <div class="detail-layout"><article><header class="article-head"><div class="meta">${marker(n.track)}<span class="date">First released · ${n.date}</span></div>
    <h1>${esc(n.title)}</h1><p class="subtitle">${esc(n.subtitle)}</p><p class="lede">${esc(n.summary)}</p></header>
    ${n.sections.map(s=>`<section class="body-section"><h2>${esc(s.heading)}</h2>
      <p>${esc(s.body)}</p>${s.formula?`<pre class="formula">${esc(s.formula)}</pre>`:''}</section>`).join('')}
    ${bibliography('Papers and Reading Guide',n.citations)}</article>
    <aside class="aside"><section class="side-card"><h2>Reading Path</h2><h3>Prerequisites</h3>${related(before)||'<p>You can start here.</p>'}
    ${after.length?`<h3>Read Next</h3>${related(after)}`:''}</section>
    ${n.model?`<section class="side-card"><h2>Timeline Data</h2><strong>${esc(n.model.name)} · ${n.model.parametersB} B</strong><p class="locator">${esc(n.model.note)}</p></section>`:''}
    <section class="side-card"><h2>Contribute to This Entry</h2><p class="locator">Edit the explanation or sources in your fork, then commit your changes.</p>${external(edit,'Edit on GitHub')}</section></aside></div>`;
}
function showHistory() {
  const years = [...new Set(entries.map(n=>n.date.slice(0,4)))];
  main.innerHTML=`<header class="hero"><div><h1>Milestones</h1><p>Browse milestones by first release month. Each entry explains the contribution and points to its sources.</p></div></header>
    <div class="history">${years.map(year=>`<section class="epoch"><h2>${year}</h2><div>
      ${entries.filter(n=>n.date.startsWith(year)).map(n=>`<a class="event" href="${topic(n.id)}"><span class="date">${new Date(n.date + '-01T00:00:00Z').toLocaleString('en', {month:'short', timeZone:'UTC'})}</span>${marker(n.track)}<span><b>${esc(n.title)}</b><small>${esc(n.subtitle)}</small></span></a>`).join('')}
    </div></section>`).join('')}</div>`;
}
function showPapers() {
  main.innerHTML=`<header class="hero"><div><h1>Paper Index</h1><p>Find the original papers and specifications. Each entry points to relevant sections, figures, tables, or pages.</p></div></header>
    <section class="surveybox"><div><h2>A Survey of Large Language Models</h2><p>Zhao et al., version 19. Figure 2 traces four stages of language modeling. Sections 4–7 cover pretraining, adaptation, utilization, and evaluation.</p></div>${external('https://arxiv.org/pdf/2303.18223v19','Read Survey')}</section>
    <div class="section-tools"><h2 class="panel-title">Cited Sources</h2>${searchField('Search by source or entry','paper-search')}</div><div class="paper-list"></div>`;
  const input=main.querySelector('input'), list=main.querySelector('.paper-list');
  const update=()=>{
    const q=input.value.trim().toLowerCase();
    list.innerHTML=papers.filter(s=>s.url!==survey&&[s.title,...s.items.map(n=>n.title)].join(' ').toLowerCase().includes(q)).map(s=>
      `<div class="paper-row">${external(s.url,s.title,'paper-title')}<div>${related(s.items)}</div>${external(s.pdf || s.url,s.pdf?'PDF':'Source')}</div>`).join('')||'<p class="empty">No matching sources.</p>';
  };
  input.oninput=update;update();
}

function route() {
  stopPage?.();stopPage=null;
  const [page,arg,topicId]=location.hash.slice(1).split('/').filter(Boolean);
  let tab='map',label='Foundation Model Atlas';
  if (!page || (page==='track' && Object.hasOwn(tracks,arg))) showMap(page?arg:'all',topicId);
  else if(page==='entry' && byId.has(arg)){label=byId.get(arg).title;showEntry(byId.get(arg));}
  else if(page==='history'){tab='history';label='Milestones';showHistory();}
  else if(page==='charts' && arg==='LLM' && topicId==='gemini'){
    tab='charts'; label='Gemini Model Timeline'; geminiChartPage(main,byId.get('gemini'),timelines.LLM);
  }
  else if(page==='charts' && arg==='LLM' && isLossSeries(topicId)){
    tab='charts'; label=lossPageTitle(topicId); lossChartsPage(main,topicId);
  }
  else if(page==='charts'){
    const track = timelineTracks.find(id=>id === arg?.toUpperCase()) || 'LLM';
    tab='charts'; label=track+' Model Timeline'; stopPage=chartsPage(main,timelines,track);
  }
  else if(page==='models' && timelineTracks.includes(arg) && timelines[arg].some(record=>record.id===topicId)){
    const model = timelines[arg].find(record=>record.id===topicId);
    tab='charts'; label=model.name; timelineModelPage(main,arg,model,byId.get(model.entry));
  }
  else if(page==='papers'){tab='papers';label='Paper Index';showPapers();}
  else {main.innerHTML='<div class="hero"><div><h1>Entry Not Found</h1><p><a class="textlink" href="#/">Back to Knowledge Map</a></p></div></div>';}
  document.title=label+' · Model Atlas';
  document.querySelectorAll('[data-nav]').forEach(link=>{
    link.classList.toggle('active',link.dataset.nav===tab);
    if(link.dataset.nav===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
}
try {
  const response=await fetch('./atlas.json');
  if(!response.ok) throw new Error('atlas.json '+response.status);
  const data=await response.json();
  entries=data.entries;timelines=data.timelines;byId=new Map(entries.map(n=>[n.id,n]));
  repo='https://github.com/'+data.repository;branch=encodeURIComponent(data.branch);
  papers=indexPapers();document.getElementById('repository').href=repo;
  route();
  window.addEventListener('hashchange',()=>{route();main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});
} catch(err) {
  console.error(err);
  main.innerHTML='<p class="empty">The atlas could not load. Refresh to try again. For a local preview, run the build script and serve the dist directory over HTTP.</p>';
}
