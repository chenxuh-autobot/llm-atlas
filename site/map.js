import {plate} from './illustrations.js';
import {tracks, esc, marker, topic} from './shared.js';
import {renderGraph} from './graph.js';
import {findPath, locate, trackUrl, trackTopicUrl} from './discovery.js';

const short={lstm:'LSTM',vit:'ViT',lats:'LATS','agent-loop':'Agent loop'};
const arrow='<span aria-hidden="true">→</span>';
function tabs(track) {
  return `<div class="tabs" role="group" aria-label="Research areas"><a class="tab" href="#/map">All</a>${Object.keys(tracks).map(t=>
    `<a class="tab ${t===track?'on':''}" href="${trackUrl(t)}" ${t===track?'aria-current="true"':''}>${marker(t)}</a>`).join('')}</div>`;
}

export function introduction(main,{entries,byId,library,topics},count) {
  const recent=byId.get(library.state.recent[0]);
  main.innerHTML=`<header class="intro" data-enter>
    <div><h1>Foundation Model Atlas</h1><p>Trace how AI models evolved, explore the ideas behind them and read the original papers.</p></div>
    <div class="totals"><a href="entries/">${entries.length} entries</a><span>·</span><a href="#/papers">${count} sources</a><span>·</span><a class="project-link" href="${esc(document.getElementById('repository').href)}">GitHub ↗</a></div>
  </header>
  <section class="plates" aria-label="Research areas">${Object.entries(tracks).map(([key,t],i)=>`
    <article class="area" style="--color:${t.color}">
      <a class="area-cover" href="${trackUrl(key)}">
        <span class="area-index"><span>0${i+1}</span><b>${key}</b></span>
        ${plate(key)}<h2>${t.name}</h2><p>${t.description}</p>
        <span class="area-count">${entries.filter(n=>n.track===key).length} entries <span>·</span> ${Object.keys(topics[key]).length} topics</span>
        <strong>Open map ${arrow}</strong></a>
      <a class="area-timeline" href="#/charts/${key}">${key==='Agent'?'Frameworks':'Model timeline'} ${arrow}</a>
    </article>`).join('')}</section>
    <section class="desk"><h2>Reading desk</h2><div>
    ${recent?`<a href="${topic(recent.id)}">Continue reading <strong>${esc(recent.title)}</strong> ${arrow}</a>`:
      `<a href="${topic('rnn-to-transformer')}">Start with a question <strong>Why did Transformers replace RNNs?</strong> →</a>`}
      <a href="#/library">Library <strong>${library.state.saved.length} saved</strong> ${arrow}</a></div></section>`;
}
export function overview(main,{entries,byId}) {
  main.innerHTML=`<header class="hero home"><div><h1>Knowledge Map</h1>
    <p>Choose a field or a milestone to explore its prerequisites and related research.</p></div>
    <a class="textlink" href="#/network">Connected overview ${arrow}</a></header>
    <section class="overview app-frame" aria-label="Knowledge map">
      ${Object.entries(tracks).map(([t,info])=>`<div class="lane" style="--color:${info.color}">
        <a class="lane-title" href="${trackUrl(t)}"><span>${marker(t)}<small>${entries.filter(n=>n.track===t).length} entries</small></span>
        <strong>${info.name}</strong><span>${info.question}</span></a>
        <div class="lane-nodes">${info.route.map(id=>{
          const n=byId.get(id);
          return `<a class="stop" href="${locate(id)}" title="${esc(n.subtitle)}"><span>${n.date.slice(0,4)}</span><b>${esc(short[id]||n.title)}</b></a>`;
        }).join('')}</div>
        <a class="open-track" aria-label="Browse ${t}" href="${trackUrl(t)}">${arrow}</a></div>`).join('')}
    </section>`;
}

function graphPanel() {
  return `<div class="graph-area"></div><div class="mapfoot"><small>Drag to pan. Select a node to focus. Dashed arrows skip steps.</small></div>`;
}

export function network(main,ctx) {
  main.innerHTML=`<header class="hero"><div><h1>Connected overview</h1><p>Selected connections across all five areas. Arrows lead from prerequisites to later concepts.</p></div>${tabs('all')}</header>
    <section class="map-panel network"><div class="maphead"><div class="legend">${Object.keys(tracks).map(marker).join('')}</div></div>${graphPanel()}</section>`;
  return renderGraph(main.querySelector('.graph-area'),ctx.entries,'all','transformer',ctx.byId);
}

export function trace(main,ctx,start,end) {
  const {byId,next}=ctx;
  const path=findPath(start,end,byId,next);
  main.innerHTML=`<header class="hero"><div><h1>Connection path</h1>
    <p>${esc(byId.get(start).title)} → ${esc(byId.get(end).title)}</p></div>
    <button class="source-btn" data-search="${start}">Change destination</button></header>
    <div class="trace">${path.map((key,i)=>{
      const n=byId.get(key), prev=byId.get(path[i-1]);
      return `${i?`<div class="direction">${n.prereqs.includes(prev.id)?'↓ Builds on the previous entry':'↑ Prerequisite of the previous entry'}</div>`:''}
        <div class="trace-node">${marker(n.track)}<a href="${locate(key)}"><b>${esc(n.title)}</b><span>${esc(n.subtitle)}</span></a><a class="textlink" href="${topic(key)}">Read ${arrow}</a></div>`;
    }).join('')||'<p>No prerequisite path connects these entries yet. Choose a different destination.</p>'}</div>`;
}

// Draw connectors in the gaps only. HTML nodes wrap and remain usable at any zoom.
function connect(panel) {
  const svg=panel.querySelector('svg.branches'), center=panel.querySelector('.center');
  function draw() {
    const frame=panel.getBoundingClientRect(), box=center.getBoundingClientRect();
    let lines='';
    for(const node of panel.querySelectorAll('.neighbor')) {
      const b=node.getBoundingClientRect(), incoming=node.closest('.prior');
      if(!b.width)continue;
      const x=(incoming?b.right:box.right)-frame.left;
      const u=(incoming?box.left:b.left)-frame.left;
      const y=(incoming?b.top+b.height/2:box.top+box.height/2)-frame.top;
      const v=(incoming?box.top+box.height/2:b.top+b.height/2)-frame.top;
      const m=(x+u)/2;
      lines+=`<path d="M${x} ${y} C${m} ${y} ${m} ${v} ${u} ${v}" stroke="${tracks[node.dataset.track].color}" />`;
    }
    svg.innerHTML=lines;
  }
  const observer=new ResizeObserver(draw);
  observer.observe(panel);
  observer.observe(center);
  for(const column of panel.querySelectorAll(".branches-list"))observer.observe(column);
  draw();
  return ()=>observer.disconnect();
}

function focusView(ctx,n,url,scope) {
  const {byId,next,library}=ctx;
  function column(ids,side,label) {
    const priority=item=>scope.has(item.id)?0:item.track===n.track?1:2;
    const ordered=ids.map(key=>byId.get(key)).sort((a,b)=>priority(a)-priority(b));
    return `<section class="branches-list ${side}"><h3>${label} · ${ids.length}</h3>
      ${ordered.map((item,i)=>`<a class="neighbor" ${i>=4?'hidden':''} data-track="${item.track}" href="${url(item.id)}" title="${esc(item.subtitle)}">
        <span>${marker(item.track)}<small>${item.date.slice(0,4)}</small></span><b>${esc(item.title)}</b></a>`).join('')||`<p class="locator">${side==='prior'?'Start here.':'No later links yet.'}</p>`}
      ${ids.length>4?`<div class="branch-pages"><button aria-label="Previous connections" data-turn="-1">←</button>
      <span aria-live="polite">1–4 of ${ids.length}</span><button aria-label="Next connections" data-turn="1">→</button></div>`:''}</section>`;
  }
  return `<div class="focus-net"><svg class="branches" aria-hidden="true"></svg>
    ${column(n.prereqs,'prior','Read first')}
    <article class="center" style="--color:${tracks[n.track].color}">
      <div class="meta">${marker(n.track)}<span class="date">${n.date}</span></div>
      <h2><a href="${topic(n.id)}">${esc(n.title)}</a></h2><p>${esc(n.summary)}</p>
      <div class="center-actions"><a href="${topic(n.id)}">Read entry ${arrow}</a>${library.saveButton(n.id)}</div>
    </article>
    ${column(next.get(n.id),'after','Read next')}</div>`;
}

function depthDemo(main) {
  main.insertAdjacentHTML('beforeend', `<section class="depth-demo" lang="zh-CN" aria-labelledby="depth-title">
    <div><h2 id="depth-title">循环深度与隐空间推理</h2>
      <p>从 <a href="${topic('looped-transformer')}">Looped Transformer</a> 的回路出发，试着调整 <a href="${topic('huginn')}">Huginn</a> 的轮数。每个蓝格代表执行一次相同的四层核心。</p>
      <label>循环轮数 <input type="range" min="1" max="32" value="8"></label>
    </div>
    <div><div class="depth-path" aria-hidden="true"><span>读入<br>2 层</span>
      <div>${'<i></i>'.repeat(32)}</div><span>读出<br>2 层</span></div>
      <output aria-live="polite"></output>
      <p>始终只有 8 个不同的 Transformer 层。想让部分词提前退出？看 <a href="${topic('mixture-of-recursions')}">MoR 的路由图</a>。</p>
    </div></section>`);
  const slider=main.querySelector('.depth-demo input');
  const cells=main.querySelectorAll('.depth-path i');
  const result=main.querySelector('.depth-demo output');
  slider.oninput=()=>{
    const rounds=slider.valueAsNumber;
    cells.forEach((cell,i)=>cell.classList.toggle('active',i<rounds));
    result.textContent=`执行层数  2 ＋ 4 × ${rounds} ＋ 2 ＝ ${4*rounds+4}`;
  };
  slider.oninput();
}

export function showMap(main,ctx,track,group,id,full) {
  const {byId,entries,topics,search}=ctx;
  const groups=topics[track];
  if(!Object.hasOwn(groups,group))group='';
  const subset=entries.filter(n=>n.track===track&&(!group||groups[group].entries.includes(n.id)));
  const scope=new Set(subset.map(n=>n.id));
  const n=byId.get(scope.has(id)?id:group?groups[group].start:tracks[track].start);
  const url=(key,graph=false)=>scope.has(key)?
    trackTopicUrl(track,group||'all')+'/'+key+(graph?'/graph':''):locate(key);
  const trail=ctx.trail.filter(key=>key!==n.id).slice(-2);
  ctx.trail=[...trail,n.id];
  const historyLinks=trail.map(key=>`<a href="${url(key)}">${esc(short[key]||byId.get(key).title)}</a><i>›</i>`).join('');
  main.innerHTML=`<header class="hero track-head" data-enter><div><h1>${tracks[track].name}</h1><p>${esc(groups[group]?.question || tracks[track].question)}</p></div>${tabs(track)}</header>
    <section class="workspace" aria-label="Knowledge map and entry index">
      <div class="map-panel">
        <div class="maphead"><label class="topic-filter"><select id="${track.toLowerCase()}-topic" aria-label="Topic">
          <option value="">All ${track} topics</option>${Object.entries(groups).map(([key,g])=>
            `<option value="${key}" ${group===key?'selected':''}>${esc(g.label)} (${g.entries.length})</option>`).join('')}</select></label>
          <div class="views"><a href="${url(n.id)}" ${full?'':'aria-current="true"'}>Focus</a><a href="${url(n.id,true)}" ${full?'aria-current="true"':''}>Full map</a></div></div>
        <div class="map-context"><div class="trail" aria-label="Recently explored">${historyLinks}<span>${esc(n.title)}</span></div><button data-search="${n.id}">Trace a path ${arrow}</button></div>
        ${full?graphPanel():focusView(ctx,n,url,scope)}
      </div>
      <aside class="index-panel"><div class="indexhead"><h2>Entry index</h2><span class="count" id="matches" aria-live="polite"></span></div>
        <label class="searchbar"><input type="search" id="entry-search" aria-label="Search these entries" placeholder="Search ${subset.length} entries"></label>
        <div class="index-list"></div></aside>
    </section>
    <div class="track-foot"><p>${full?'Use Focus to inspect direct connections.':'Select a neighbor to follow its connections across all areas.'}</p><a href="#/network">Connected overview →</a></div>`;
  if(track==='LLM'&&group==='recurrent-depth')depthDemo(main);
  main.querySelector('select').onchange=e=>{
    const key=e.target.value;
    const entry=key?groups[key].start:tracks[track].start;
    location.hash=(key?trackTopicUrl(track,key):trackUrl(track))+(full?(key?'':'/all')+'/'+entry+'/graph':'');
  };
  const input=main.querySelector('#entry-search'),list=main.querySelector('.index-list');
  function update(){
    const results=search(input.value,subset);
    main.querySelector('#matches').textContent=results.length+' / '+subset.length;
    list.innerHTML=results.map(item=>`<a class="index-link" href="${url(item.id,full)}" ${n.id===item.id?'aria-current="true"':''}><small>${item.date.slice(0,4)}</small><strong>${esc(item.title)}</strong></a>`).join('')||
      '<p class="empty">No matches here. <button class="plain-btn" data-search>Search all areas</button></p>';
    const active=list.querySelector('[aria-current]');
    const items=[...list.children],index=items.indexOf(active);
    list.scrollTop=input.value||index<1?0:items[Math.max(0,index-3)].offsetTop;
  }
  input.oninput=update;
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)list.querySelector('a')?.click();};
  update();
  if(full)return renderGraph(main.querySelector('.graph-area'),subset,track,n.id,byId,url);
  const panel=main.querySelector('.focus-net');
  let stop=connect(panel);
  for(const controls of panel.querySelectorAll('.branch-pages')){
    const neighbors=controls.parentElement.querySelectorAll('.neighbor');
    const pages=Math.ceil(neighbors.length/4);
    let page=0;
    for(const button of controls.querySelectorAll('button'))button.onclick=()=>{
      page=(page+Number(button.dataset.turn)+pages)%pages;
      neighbors.forEach((node,i)=>{node.hidden=Math.floor(i/4)!==page;});
      controls.querySelector('span').textContent=(page*4+1)+'–'+Math.min(page*4+4,neighbors.length)+' of '+neighbors.length;
      stop();
      stop=connect(panel);
    };
  }
  return ()=>stop();
}
