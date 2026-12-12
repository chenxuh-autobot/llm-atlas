import {tracks, esc, marker, topic} from './shared.js';

export const locate = id => '#/focus/' + id;
export const trackUrl = track => '#/track/' + track;
export const trackTopicUrl = (track, group) => trackUrl(track) + '/' + group;
const aliases = {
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
    const text=normalize([n.subtitle,n.track,tracks[n.track].name,n.summary,...n.sources.map(s=>s.title),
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
        words.every(word=>word.length<=3?(' '+text+' ').includes(' '+word+' '):text.includes(word)) ? 4 : -1;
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

export function createLibrary(byId, paths) {
  const key='model-atlas:library:'+location.pathname;
  const state={saved:[],recent:[],resume:{},lastPath:null};
  let permanent=true;
  try {
    const saved=JSON.parse(localStorage.getItem(key)) || {};
    for(const name of ['saved','recent']) if(Array.isArray(saved[name]))
      state[name]=saved[name].filter(id=>byId.has(id));
    for(const [path,id] of Object.entries(saved.resume || {}))
      if(Object.hasOwn(paths,path) && paths[path].steps.some(step=>step[0]===id)) state.resume[path]=id;
    if(state.recent.length && state.resume[saved.lastPath]===state.recent[0])state.lastPath=saved.lastPath;
  } catch {permanent=false;}
  function persist() {
    try {localStorage.setItem(key,JSON.stringify(state));} catch {permanent=false;}
  }
  function saveButton(id) {
    const on=state.saved.includes(id);
    return `<button class="save-entry" data-save="${id}" aria-pressed="${on}" aria-label="${on?'Unsave':'Save'} ${esc(byId.get(id).title)}"><svg width="15" height="17" viewBox="0 0 16 18" aria-hidden="true"><path d="M2 2h12v14l-6-4-6 4z" stroke="currentColor" stroke-width="1.5" fill="${on?'currentColor':'none'}"/></svg>${on?'Saved':'Save'}</button>`;
  }
  function remember(id,path) {
    state.recent=[id,...state.recent.filter(key=>key!==id)].slice(0,24);
    state.lastPath=path || null;
    if(path) state.resume[path]=id;
    persist();
  }
  function resumeLink(key) {
    const id=state.resume[key];
    return '#/path/'+key+'/'+(id || paths[key].steps[0][0]);
  }
  function guides() {
    return `<section class="guides"><h2>Across tracks</h2>${Object.entries(paths).map(([key,path])=>{
      const step=path.steps.findIndex(([id])=>state.resume[key]===id);
      return `<a href="${resumeLink(key)}"><strong>${esc(path.title)}</strong>
        <span class="guide-stops">${path.steps.map(([id],i)=>`<i style="--color:${tracks[byId.get(id).track].color}" class="${i===step?'current':''}"></i>`).join('')}</span>
        <span>${step<0?path.steps.length+' steps':'Resume '+(step+1)+' / '+path.steps.length} →</span></a>`;
    }).join('')}</section>`;
  }
  function guide(key,id) {
    const path=paths[key], steps=path.steps, index=steps.findIndex(step=>step[0]===id);
    const [,label,note]=steps[index];
    return `<section class="guide"><details><summary>${esc(path.title)}</summary>
      <ol>${steps.map(([step],i)=>`<li><a ${i===index?'aria-current="step"':''} href="#/path/${key}/${step}">${esc(byId.get(step).title)}</a></li>`).join('')}</ol></details>
      ${index===0?`<p>${esc(path.intro)}</p>`:''}
      <strong>${index+1} / ${steps.length} · ${esc(label)}</strong><p>${esc(note)}</p>
      <div class="guide-nav">${index?`<a href="#/path/${key}/${steps[index-1][0]}">← Previous</a>`:''}
      ${index+1<steps.length?`<a href="#/path/${key}/${steps[index+1][0]}">Next · ${esc(byId.get(steps[index+1][0]).title)} →</a>`:'<a href="#/library">Back to library →</a>'}</div></section>`;
  }
  function page(main) {
    const rows=(ids,empty)=>ids.map(id=>{
      const n=byId.get(id);
      return `<div class="shelf-row"><a href="${topic(id)}">${marker(n.track)}<strong>${esc(n.title)}</strong></a>
        <a class="textlink" href="${locate(id)}">Map</a>${saveButton(id)}</div>`;
    }).join('') || `<p class="locator">${empty}</p>`;
    main.innerHTML=`<header class="hero"><div><h1>Library</h1><p>${permanent?'Saved entries and reading history stay in this browser.':'Browser storage is unavailable. Changes last until you reload.'}</p></div></header>
    <div class="shelves"><section><h2>Saved · ${state.saved.length}</h2>${rows(state.saved,'Use Save on an entry or its map to keep it here.')}</section>
    <section><h2>Recently opened</h2>${rows(state.recent,'Open an entry to start your reading history.')}
    ${state.recent.length?'<button class="plain-btn" id="forget">Clear history and reading positions</button>':''}</section></div>${guides()}`;
    main.querySelector('#forget')?.addEventListener('click',()=>{
      state.recent=[]; state.resume={};state.lastPath=null;persist();page(main);
    });
  }
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-save]');
    if(!button)return;
    const id=button.dataset.save;
    state.saved=state.saved.includes(id)?state.saved.filter(k=>k!==id):[id,...state.saved];
    persist();
    if(location.hash==='#/library') page(document.querySelector('main'));
    else {
      button.outerHTML=saveButton(id);
      document.querySelector('[data-save]')?.focus({preventScroll:true});
    }
  });
  return {state,saveButton,remember,page,guides,guide,resumeLink};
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
    if(dialog.open||e.isComposing)return;
    if(((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')||
      (e.key==='/'&&!e.target.closest('input,textarea,select,[contenteditable]'))){
      e.preventDefault();open();
    }
  });
}
