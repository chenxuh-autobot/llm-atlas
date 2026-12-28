import {guideHTML} from './guides.js';
import {installShare} from './share.js';
import {registerEntries, tracks, esc, marker, topic, external, bibliography} from './shared.js';
import {introduction, overview, showMap, trace, network} from './map.js';
import {makeSearch, installFinder, createLibrary, locate, trackUrl, trackTopicUrl} from './discovery.js';
import {chartsPage, timelineModelPage, timelineTracks} from './charts.js';
import {isLossSeries, lossChartsPage, lossPageTitle} from './loss-charts.js';
import {geminiChartPage} from './gemini-chart.js';

const initialTitle=document.title;
const main = document.querySelector('main');
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  const heading=main.querySelector('h1') || main;
  heading.tabIndex=-1;
  heading.focus();
};
const survey = 'https://arxiv.org/abs/2303.18223v19';
const glass = '<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>';
let ctx, topicsByTrack;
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
function related(items) {
  return items.map(n=>`<a class="textlink" href="${topic(n.id)}">${esc(n.title)}</a>`).join('');
}
function showEntry(n) {
  const {library}=ctx;
  library.remember(n.id);
  const before=n.prereqs.map(id=>byId.get(id)), after=entries.filter(item=>item.prereqs.includes(n.id));
  const path='content/'+n.track.toLowerCase()+'/'+n.id+'.json';
  const edit=repo+'/edit/'+branch+'/'+path;
  const group = Object.entries(topicsByTrack[n.track] ?? {}).find(([, group])=>group.entries.includes(n.id));
  const groupLink = group ? `<a href="${trackTopicUrl(n.track, group[0])}">${esc(group[1].label)}</a><span>/</span>` : '';
  main.innerHTML=`<div class="breadcrumb"><a href="#/map">Knowledge Map</a><span>/</span><a href="${trackUrl(n.track)}">${n.track} · ${tracks[n.track].name}</a><span>/</span>${groupLink}<span>${esc(n.title)}</span></div>
    <div class="detail-layout"><article><header class="article-head"><div class="meta">${marker(n.track)}<span class="date">${n.date}</span></div>
    <div class="article-tools"><a href="${locate(n.id)}">Show on map</a><button data-search="${n.id}">Trace a path</button><button data-share>Share ↗</button>${library.readButton(n.id)}${library.saveButton(n.id)}</div>
    <h1>${esc(n.title)}</h1><p class="subtitle">${esc(n.subtitle)}</p><p class="lede">${esc(n.summary)}</p></header>
    ${guideHTML(n)}
    ${library.note(n.id)}
    ${n.sections.map(s=>`<section class="body-section"><h2>${esc(s.heading)}</h2>
      <p>${esc(s.body)}</p>${s.formula?`<pre class="formula">${esc(s.formula)}</pre>`:''}</section>`).join('')}
    ${bibliography('Papers and Reading Guide',n.citations)}</article>
    <aside class="aside">
    <section class="side-card"><h2>Reading Path</h2><h3>Prerequisites</h3>${related(before)||'<p>You can start here.</p>'}
    ${after.length?`<h3>Read Next</h3>${related(after)}`:''}</section>
    ${n.model?`<section class="side-card"><h2>Timeline Data</h2><strong>${esc(n.model.name)} · ${n.model.parametersB} B</strong><p class="locator">${esc(n.model.note)}</p></section>`:''}
    <section class="side-card"><h2>Contribute to This Entry</h2><p class="locator">Edit the explanation or sources in your fork, then commit your changes.</p>${external(edit,'Edit on GitHub')}${n.guide ? external(repo+'/edit/'+branch+'/'+n.guide.path,'Edit visual guide') : ''}</section></aside></div>`;
  installShare(n);
}
function showHistory() {
  const years = [...new Set(entries.map(n=>n.date.slice(0,4)))];
  main.innerHTML=`<header class="hero"><div><h1>Milestones</h1><p>Browse milestones by first release month. Each entry explains the contribution and points to its sources.</p></div></header>
    <div class="history">${years.map(year=>`<section class="epoch"><h2>${year}</h2><div>
      ${entries.filter(n=>n.date.startsWith(year)).map(n=>`<a class="event" href="${topic(n.id)}"><span class="date">${new Date(n.date + '-01T00:00:00Z').toLocaleString('en', {month:'short', timeZone:'UTC'})}</span>${marker(n.track)}<span><b>${esc(n.title)}</b><small>${esc(n.subtitle)}</small></span></a>`).join('')}
    </div></section>`).join('')}<p class="continued">To be continued…</p></div>`;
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
  document.getElementById('finder').close();
  document.getElementById('share-dialog').close();
  if(document.body.hasAttribute('data-directory'))return;
  const direct = document.body.dataset.entry;
  const [page,arg,topicId,id,view] = direct && !location.hash.startsWith('#/')
    ? ['entry',direct] : location.hash.slice(1).split('/').filter(Boolean);
  let tab='map',label='Foundation Model Atlas';
  if(!page)ctx.trail=[];
  if (!page){tab='guide'; introduction(main,ctx,papers.length);}
  else if(page==='map'){label='Knowledge Map';overview(main,ctx);}
  else if(page==='track' && Object.hasOwn(tracks,arg)){
    label=tracks[arg].name;
    stopPage=showMap(main,ctx,arg,topicId,id,view==='graph');
  }
  else if(page==='focus' && byId.has(arg)){
    label=byId.get(arg).title+' on the map';
    stopPage=showMap(main,ctx,byId.get(arg).track,'',arg,false);
  }
  else if(page==='network'){label='Connected overview';stopPage=network(main,ctx);}
  else if(page==='trace' && byId.has(arg) && byId.has(topicId)){
    label='Connection path';trace(main,ctx,arg,topicId);
  }
  else if(page==='library'){tab='library';label='Library';ctx.library.page(main);}
  else if(page==='path' && byId.has(topicId)){
    label=byId.get(topicId).title;showEntry(byId.get(topicId));
  }
  else if(page==='entry' && byId.has(arg)){label=byId.get(arg).title;showEntry(byId.get(arg));}
  else if(page==='history'){tab='history';label='Milestones';showHistory();}
  else if(page==='charts' && arg==='LLM' && topicId==='gemini'){
    tab='charts'; label='Gemini Model Timeline'; geminiChartPage(main,byId.get('gemini'),timelines.LLM);
  }
  else if(page==='charts' && arg==='LLM' && isLossSeries(topicId)){
    tab='charts'; label=lossPageTitle(topicId); lossChartsPage(main,topicId);
  }
  else if(page==='charts'){
    const track = timelineTracks.find(id=>id.toLowerCase() === arg?.toLowerCase()) || 'LLM';
    tab='charts'; label=track==='Agent'?'Agent Framework Timeline':track+' Model Timeline'; stopPage=chartsPage(main,timelines,track);
  }
  else if(page==='models' && timelineTracks.includes(arg) && timelines[arg].some(record=>record.id===topicId)){
    const model = timelines[arg].find(record=>record.id===topicId);
    tab='charts'; label=model.name; timelineModelPage(main,arg,model,byId.get(model.entry));
  }
  else if(page==='papers'){tab='papers';label='Paper Index';showPapers();}
  else {main.innerHTML='<div class="hero"><div><h1>Entry Not Found</h1><p><a class="textlink" href="#/map">Back to Knowledge Map</a></p></div></div>';}
  if (page && !direct) document.title=label+' · Model Atlas';
  else document.title=initialTitle;
  document.querySelectorAll('[data-nav]').forEach(link=>{
    link.classList.toggle('active',link.dataset.nav===tab);
    if(link.dataset.nav===tab)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
}
try {
  const response=await fetch('./atlas.json');
  if(!response.ok) throw new Error('atlas.json '+response.status);
  const data=await response.json();
  registerEntries(data.entries);
  entries=data.entries;timelines=data.timelines;byId=new Map(entries.map(n=>[n.id,n]));
  repo='https://github.com/'+data.repository;branch=encodeURIComponent(data.branch);
  papers=indexPapers();document.getElementById('repository').href=repo;
  topicsByTrack=data.topics;
  const next=new Map(entries.map(n=>[n.id,[]]));
  for(const n of entries)for(const parent of n.prereqs)next.get(parent).push(n.id);
  ctx={entries,byId,next,trail:[],topics:data.topics,search:makeSearch(entries),library:createLibrary(byId)};
  installFinder(ctx);
  route();
  if(!document.body.hasAttribute('data-directory'))window.addEventListener('hashchange',()=>{route();main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});
} catch(err) {
  console.error(err);
  main.insertAdjacentHTML('afterbegin','<p class="empty">Interactive tools could not load. Refresh to try again.</p>');
}
