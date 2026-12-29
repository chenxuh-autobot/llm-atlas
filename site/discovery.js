import {tracks, esc, marker, topic} from './shared.js';

export const locate = id => '#/focus/' + id;
export const trackUrl = track => '#/track/' + track;
export const trackTopicUrl = (track, group) => trackUrl(track) + '/' + group;
const aliases = {
  'adaptive-computation-time':'act 自适应计算时间 动态停止',
  'universal-transformer':'ut 通用变换器 通用 transformer',
  albert:'轻量 bert 跨层参数共享', 'looped-transformer':'loop transformer 循环 transformer 循环深度',
  huginn:'隐空间推理 latent reasoning recurrent depth',
  'mixture-of-recursions':'mor 混合递归 逐词路由',
  'rnn-language-model':'rnn lm rnnlm', 'lstm-language-model':'lstm lm',
  lstm:'long short term memory', 'agent-loop':'agent loop', 'pi0':'pi zero π0 π₀', pi05:'pi0.5 π0.5 π₀.₅',
  'world-models':'world model wm', 'v-jepa-2':'vjepa2 jepa2', 'open-x':'oxe open x embodiment rt x',
  'kv-cache':'key value cache', 'rnn':'recurrent neural network', cot:'chain of thought',
  'attention':'self attention', 'imitation-learning':'bc behavior cloning dagger', 'openvla-oft':'oft'
};
export function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replaceAll('π','pi').replace(/[^\p{L}\d]+/gu,' ').trim();
}
const compact = s => s.replaceAll(' ','');
export function makeSearch(entries) {
  const index = entries.map(n=>{
    const title=normalize(n.title), id=normalize(n.id);
    const headings=[id,title,normalize(aliases[n.id] || '')].filter(Boolean);
    const text=normalize([n.subtitle,n.track,tracks[n.track].name,n.summary,n.guide?.heading,n.guide?.lead,n.guide?.detail,n.guide?.trace?.question,n.guide?.trace?.result,n.guide?.trace?.explain,...n.sources.map(s=>s.title),
      ...n.sections.flatMap(s=>[s.heading,s.body])].join(' '));
    return {n, headings, paper:normalize(n.sources[0].title), text:headings.join(' ')+' '+text};
  });
  return (query,scope=entries)=>{
    const q=normalize(query);
    if (!q) return query.trim()?[]:scope;
    const words=q.split(' '), ids=new Set(scope.map(n=>n.id));
    const hits=[];
    for(const {n,headings,paper,text} of index) {
      if(!ids.has(n.id)) continue;
      const exact=headings.some(h=>compact(h)===compact(q));
      const rank=exact ? 0 : paper===q ? 0.5 : headings.some(h=>h.startsWith(q)) ? 1 :
        headings.some(h=>compact(h).includes(compact(q))) ? 2 :
        (' '+text+' ').includes(' '+q+' ') ? 3 :
        words.every(word=>word.length<=3&&!/\p{Script=Han}/u.test(word)?(' '+text+' ').includes(' '+word+' '):text.includes(word)) ? 4 : -1;
      if(rank>=0) hits.push({n,rank});
    }
    return hits.sort((a,b)=>a.rank-b.rank).map(hit=>hit.n);
  };
}

// Prefer a directed learning sequence. For sibling concepts show each edge's true direction.
export function findPath(start, end, byId, next) {
  function walk(mode) {
    const previous=new Map([[start,null]]), queue=[start];
    for(const id of queue) {
      if(id===end) {
        const path=[];
        for(let at=id; at; at=previous.get(at)) path.unshift(at);
        return path;
      }
      const neighbors=[...(mode==='up'?[]:next.get(id)),...(mode==='down'?[]:byId.get(id).prereqs)];
      for(const neighbor of neighbors) if(!previous.has(neighbor)){
        previous.set(neighbor,id);
        queue.push(neighbor);
      }
    }
  }
  return walk('down') || walk('up') || walk('both') || [];
}

export function createLibrary(byId) {
  const key='model-atlas:library:'+new URL(document.baseURI).pathname;
  const state={saved:[],recent:[],read:[],notes:{}};
  const badge=document.getElementById('saved-count');
  let permanent=true;
  try {
    const saved=JSON.parse(localStorage.getItem(key)) || {};
    for(const name of ['saved','recent','read']) if(Array.isArray(saved[name]))
      state[name]=[...new Set(saved[name].filter(id=>byId.has(id)))];
    for(const [id,text] of Object.entries(saved.notes || {}))
      if(byId.has(id)&&typeof text==='string') state.notes[id]=text;
  } catch {permanent=false;}
  badge.textContent=state.saved.length;
  function persist() {
    badge.textContent=state.saved.length;
    try {localStorage.setItem(key,JSON.stringify(state));} catch {permanent=false;}
    const privacy=document.querySelector('#privacy');
    if(privacy&&!permanent)privacy.textContent='Storage unavailable. Export your notes before reloading.';
  }
  function saveButton(id) {
    const on=state.saved.includes(id);
    return `<button class="save-entry" data-save="${id}" aria-pressed="${on}" aria-label="${on?'Unsave':'Save'} ${esc(byId.get(id).title)}"><svg width="15" height="17" viewBox="0 0 16 18" aria-hidden="true"><path d="M2 2h12v14l-6-4-6 4z" stroke="currentColor" stroke-width="1.5" fill="${on?'currentColor':'none'}"/></svg>${on?'Saved':'Save'}</button>`;
  }
  function readButton(id) {
    const on=state.read.includes(id);
    return `<button class="read-toggle" data-read="${id}" aria-pressed="${on}" aria-label="${on?'Mark unread':'Mark read'} · ${esc(byId.get(id).title)}">${on?'✓ Read':'Mark read'}</button>`;
  }
  function remember(id) {
    state.recent=[id,...state.recent.filter(key=>key!==id)].slice(0,24);
    persist();
  }
  function note(id) {
    return `<details class="note"><summary>My notes${state.notes[id]?' · Saved':''}</summary>
      <textarea aria-label="Notes on ${esc(byId.get(id).title)}" rows="5" data-note="${id}" placeholder="Record an idea or a question…">${esc(state.notes[id]||'')}</textarea>
      <small role="status">${permanent?'Edits save in this browser.':'Changes last until you reload.'}</small></details>`;
  }
  function download() {
    const ids=new Set([...state.saved,...state.read,...Object.keys(state.notes)]);
    const blocks=['# Model Atlas Library'];
    for(const id of ids){
      const n=byId.get(id);
      blocks.push(`## [${n.title}](${new URL(topic(id),document.baseURI)})\n\n${n.track} · ${n.date} · ${state.read.includes(id)?'Read':'Unread'}${state.saved.includes(id)?' · Saved':''}`,
        state.notes[id] || '',...n.citations.map(c=>`- [${c.title}](${c.url})`));
    }
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([blocks.filter(Boolean).join('\n\n')],{type:'text/markdown;charset=utf-8'}));
    link.download='model-atlas-library.md';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),10000);
  }
  let refresh;
  function page(main) {
    const latest=byId.get(state.recent[0]);
    let view=state.saved.length?'Saved':state.recent.length?'Recent':Object.keys(state.notes).length?'Notes':state.read.length?'Read':'Saved';
    main.innerHTML=`<header class="hero"><div><h1>Library</h1><p id="privacy">${permanent?'Your reading list and notes stay in this browser.':'Storage unavailable. Export your notes before reloading.'}</p></div>
    <button class="source-btn" id="export-library">Export Markdown ↓</button></header>
    ${latest?`<a class="resume" href="${topic(latest.id)}">Continue reading <b>${esc(latest.title)}</b> <span>→</span></a>`:''}
    <div class="library-tools"><div class="shelf-tabs" aria-label="Library views" role="group"></div>
    <div class="shelf-filters"><select aria-label="Research area"><option value="">All areas</option>${Object.keys(tracks).map(k=>`<option>${k}</option>`).join('')}</select>
    <input type="search" placeholder="Search titles or notes" aria-label="Search library"></div></div>
    <div class="books"></div><button class="plain-btn" id="forget" hidden>Clear recent history</button>`;
    const input=main.querySelector('input'),area=main.querySelector('select'),tabs=main.querySelector('.shelf-tabs');
    const forget=main.querySelector('#forget'),exporter=main.querySelector('#export-library');
    exporter.onclick=download;
    refresh=()=>{
      const sets={Saved:state.saved,'To read':state.saved.filter(id=>!state.read.includes(id)),
        Read:state.read,Notes:Object.keys(state.notes),Recent:state.recent};
      tabs.innerHTML=Object.entries(sets).map(([name,ids])=>`<button data-view="${name}" aria-pressed="${view===name}">${name} <small>${ids.length}</small></button>`).join('');
      exporter.disabled=!(state.saved.length||state.read.length||sets.Notes.length);
      forget.hidden=view!=='Recent'||!state.recent.length;
      const q=normalize(input.value);
      const rows=sets[view].map(id=>byId.get(id)).filter(n=>(!area.value||area.value===n.track)&&
        normalize([n.id,n.title,n.subtitle,state.notes[n.id]].join(' ')).includes(q));
      const messages={Saved:'Save entries from the map or an article to build a reading list.',
        'To read':'Unread entries you save will appear here.',Read:'Use “Mark read” to keep a record of finished articles.',
        Notes:'Open “My notes” on an article to write a note.',Recent:'Recently opened articles will appear here.'};
      main.querySelector('.books').innerHTML=rows.map(n=>`<article class="book">
        ${marker(n.track)}<div><h2><a href="${topic(n.id)}">${esc(n.title)}</a></h2><p>${esc(n.subtitle)}</p>
        ${state.notes[n.id]?`<p class="excerpt">${esc(state.notes[n.id])}</p>`:''}</div>
        <div class="book-tools"><a href="${locate(n.id)}">Map</a>${readButton(n.id)}${saveButton(n.id)}</div></article>`).join('')||
        `<div class="shelf-empty"><p>${q||area.value?'No matches in this view.':messages[view]}</p><button class="source-btn" data-search>Find an entry</button></div>`;
    };
    tabs.onclick=e=>{
      const chosen=e.target.closest('[data-view]');
      if(!chosen)return;
      view=chosen.dataset.view;refresh();tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    input.oninput=area.onchange=refresh;
    forget.onclick=()=>{state.recent=[];persist();main.querySelector('.resume')?.remove();refresh();};
    refresh();
  }
  document.addEventListener('input',e=>{
    const id=e.target.dataset.note;
    if(!id)return;
    const text=e.target.value;
    if(text.trim())state.notes[id]=text;
    else delete state.notes[id];
    persist();
    e.target.previousElementSibling.textContent=text.trim()?'My notes · Saved':'My notes';
    e.target.nextElementSibling.textContent=permanent?'Saved in this browser.':'Changes last until you reload.';
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-save],[data-read]');
    if(!button)return;
    const id=button.dataset.save||button.dataset.read;
    const list=button.dataset.save?'saved':'read';
    state[list]=state[list].includes(id)?state[list].filter(k=>k!==id):[id,...state[list]];
    persist();
    const onShelf=!!button.closest('.books');
    if(onShelf)refresh();
    else button.outerHTML=list==='saved'?saveButton(id):readButton(id);
    const action=list==='saved'?'save':'read';
    (document.querySelector(`[data-${action}="${id}"]`)||document.querySelector('.shelf-tabs [aria-pressed=true]'))?.focus({preventScroll:true});
  });
  return {state,saveButton,readButton,remember,page,note};
}

export function installFinder({search,byId,library}) {
  const dialog=document.getElementById('finder');
  function open(start) {
    const from=byId.get(start);
    dialog.innerHTML=`<div class="find-title"><h2 id="find-title">${from?'Trace a path from '+esc(from.title):'Find an entry'}</h2><button class="plain-btn" aria-label="Close search">Esc</button></div>
      <input type="search" autocomplete="off" aria-labelledby="find-title" placeholder="${from?'Choose a destination':'Search titles, concepts or papers'}">
      <div class="find-status" role="status"></div><div class="find-results"></div>`;
    const input=dialog.querySelector('input'),list=dialog.querySelector('.find-results');
    dialog.querySelector('button').onclick=()=>dialog.close();
    let selected;
    function update() {
      const q=input.value.trim();
      const defaults=[...new Set([...library.state.recent,...Object.values(tracks).map(t=>t.start), 'lstm','pi0','v-jepa-2','react'])];
      const results=(q?search(q):defaults.map(id=>byId.get(id))).filter(n=>n!==from);
      dialog.querySelector('.find-status').textContent=q?`${results.length} matches`:'Recent entries and starting points';
      list.innerHTML=results.map(n=>`<div class="find-row"><a class="hit" href="${from?'#/trace/'+start+'/'+n.id:locate(n.id)}">${marker(n.track)}<span><b>${esc(n.title)}</b><small>${esc(n.subtitle)}</small></span></a>
        ${from?'':`<a class="read-hit" href="${topic(n.id)}" aria-label="Read ${esc(n.title)}">Read ↗</a>`}</div>`).join('')||'<p class="empty">Try a shorter name or a paper title.</p>';
      selected=0;
      list.firstElementChild?.classList.add('chosen');
      list.scrollTop=0;
    }
    input.oninput=update;
    input.onkeydown=e=>{
      if(e.isComposing || !list.querySelector('.hit'))return;
      if(e.key==='Enter'){e.preventDefault();list.children[selected].querySelector('.hit').click();}
      if(['ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();
        list.children[selected].classList.remove('chosen');
        selected=(selected+(e.key==='ArrowUp'?-1:1)+list.children.length)%list.children.length;
        list.children[selected].classList.add('chosen');
        list.children[selected].scrollIntoView({block:'nearest'});
      }
    };
    update();
    dialog.showModal();input.focus();
  }
  dialog.onclick=e=>{if(e.target.closest('a') || e.target===dialog)dialog.close();};
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-search]');
    if(button)open(button.dataset.search);
  });
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.isComposing)return;
    if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||
      (e.key==='/'&&!e.target.closest('input,textarea,select,[contenteditable]'))){
      e.preventDefault();open();
    }
  });
}
