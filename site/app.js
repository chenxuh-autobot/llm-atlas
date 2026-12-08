import {tracks, esc, marker, topic, external} from './shared.js';
import {renderGraph} from './graph.js';
import {chartsPage} from './charts.js';

const main = document.querySelector('main');
document.querySelector('.skip').onclick = event => {
  event.preventDefault();
  main.focus();
};
const survey = 'https://arxiv.org/abs/2303.18223v19';
const glass = '<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>';
const trackUrl = t=>t==='all'?'#/':'#/track/'+t;
let entries, byId, repo, branch, papers, stopGraph;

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
  return `<div class="tabs" role="group" aria-label="筛选路线">${['all',...Object.keys(tracks)].map(t=>
    `<a class="tab ${t===track?'on':''}" href="${trackUrl(t)}" ${t===track?'aria-current="true"':''}>${t==='all'?'总览':t}</a>`).join('')}</div>`;
}
function showMap(track) {
  const subset = entries.filter(n=>track==='all'||n.track===track);
  main.innerHTML=`<header class="hero"><div><h1>大模型知识图谱</h1><p>沿论文读懂语言模型的演进，追踪它如何连接视觉、动作与工具。</p></div>
    <div class="stats"><div><strong>${entries.length}</strong><span>知识条目</span></div><div><strong>${Object.keys(tracks).length}</strong><span>学习路线</span></div><div><strong>${papers.length}</strong><span>文献记录</span></div></div></header>
    <section class="workspace" aria-label="知识图谱与条目索引"><div class="map-panel"><div class="maphead"><h2>${track==='all'?'知识网络':tracks[track].name}</h2>${tabs(track)}</div>
    <div class="graph-area"></div><div class="mapfoot"><div class="legend">${Object.keys(tracks).map(marker).join('')}</div><small>${track==='all'?'从左向右先修 · 虚线含中间条目':'从左向右先修 · 显示路线内关系'}</small></div></div>
    <aside class="index-panel"><div class="indexhead"><h2>条目索引</h2><span class="count" id="matches" aria-live="polite"></span></div>
    ${searchField('查找概念、模型或论文','entry-search')}<div class="index-list"></div></aside></section>
    <section class="routes"><h2>按路线研读</h2><div class="route-grid">${Object.entries(tracks).map(([key,t])=>
      `<a class="route-card" href="${trackUrl(key)}">${marker(key)}<strong>${t.name}</strong><small>${t.detail}</small></a>`).join('')}</div></section>`;
  stopGraph=renderGraph(main.querySelector('.graph-area'),entries,track);
  const input=document.getElementById('entry-search');
  const list=main.querySelector('.index-list');
  const update=()=>{
    const q=input.value.toLocaleLowerCase().trim();
    const results=subset.filter(n=>[n.id,n.title,n.subtitle,n.track,n.summary,...n.sources.map(s=>s.title)].join(' ').toLowerCase().includes(q));
    document.getElementById('matches').textContent=results.length+' 条';
    list.innerHTML=results.map(n=>`<a class="index-link" href="${topic(n.id)}"><div class="index-meta">${marker(n.track)}<span class="date">${n.date.replace('-','.')}</span></div><strong>${esc(n.title)}</strong><small>${esc(n.subtitle)}</small></a>`).join('')||'<p class="empty">没有匹配的条目。可以试试英文模型名。</p>';
    list.scrollTop=0;
  };
  input.oninput=update;update();
}

function related(items) {
  return items.map(n=>`<a class="textlink" href="${topic(n.id)}">${esc(n.title)}</a>`).join('');
}
function showEntry(n) {
  const before=n.prereqs.map(id=>byId.get(id)), after=entries.filter(item=>item.prereqs.includes(n.id));
  const path='content/'+n.track.toLowerCase()+'/'+n.id+'.json';
  const edit=repo+'/edit/'+branch+'/'+path;
  main.innerHTML=`<div class="breadcrumb"><a href="#/">知识图谱</a><span>/</span><a href="${trackUrl(n.track)}">${n.track} · ${tracks[n.track].name}</a><span>/</span><span>${esc(n.title)}</span></div>
    <div class="detail-layout"><article><header class="article-head"><div class="meta">${marker(n.track)}<span class="date">论文首发 · ${n.date}</span></div>
    <h1>${esc(n.title)}</h1><p class="subtitle">${esc(n.subtitle)}</p><p class="lede">${esc(n.summary)}</p></header>
    ${n.sections.map(s=>`<section class="body-section"><h2>${esc(s.heading)}</h2><p>${esc(s.body)}</p></section>`).join('')}
    <section class="quiz"><h2>合上论文，试着回答</h2><p>${esc(n.question)}</p><details><summary>查看参考答案</summary><p>${esc(n.answer)}</p></details></section>
    <section class="bibliography"><h2>论文与阅读位置</h2>${n.sources.map(s=>
      `<div class="paper-item">${external(s.url,s.title,'paper-title')}<p class="locator">${esc(s.locator)}</p>${external(s.pdf,'在线阅读 PDF')}</div>`).join('')}</section></article>
    <aside class="aside"><section class="side-card"><h2>阅读路径</h2><h3>建议先读</h3>${related(before)||'<p>本条目可作为起点。</p>'}
    ${after.length?`<h3>接下来读</h3>${related(after)}`:''}</section>
    ${n.model?`<section class="side-card"><h2>时间线数据</h2><strong>${esc(n.model.name)} · ${n.model.parametersB} B</strong><p class="locator">${esc(n.model.note)}</p>${external(n.sources[n.model.source].pdf,'核对参数出处','textlink')}</section>`:''}
    <section class="side-card"><h2>补充这个条目</h2><p class="locator">在自己的 fork 中修改正文、添加论文或更新自测题，然后提交保存。</p>${external(edit,'在 GitHub 编辑')}</section></aside></div>`;
}
function showHistory() {
  const years = [...new Set(entries.map(n=>n.date.slice(0,4)))];
  main.innerHTML=`<header class="hero"><div><h1>技术年表</h1><p>按所引论文首次公开的年月阅读。每个条目记录当时的问题、方法与后续联系。</p></div></header>
    <div class="history">${years.map(year=>`<section class="epoch"><h2>${year}</h2><div>
      ${entries.filter(n=>n.date.startsWith(year)).map(n=>`<a class="event" href="${topic(n.id)}"><span class="date">${n.date.slice(5)} 月</span>${marker(n.track)}<span><b>${esc(n.title)}</b><small>${esc(n.subtitle)}</small></span></a>`).join('')}
    </div></section>`).join('')}</div>`;
}
function showPapers() {
  main.innerHTML=`<header class="hero"><div><h1>文献索引</h1><p>从知识条目回到原始论文。条目内附有对应章节、图表或页码。</p></div></header>
    <section class="surveybox"><div><h2>A Survey of Large Language Models</h2><p>Zhao 等 · v19。图 2 梳理语言模型的四个阶段，第 4–7 节覆盖预训练、适配、使用与评估。</p></div>${external('https://arxiv.org/pdf/2303.18223v19','阅读参考综述')}</section>
    <div class="section-tools"><h2 class="panel-title">条目引用的文献</h2>${searchField('按论文或条目名称查找','paper-search')}</div><div class="paper-list"></div>`;
  const input=main.querySelector('input'), list=main.querySelector('.paper-list');
  const update=()=>{
    const q=input.value.trim().toLowerCase();
    list.innerHTML=papers.filter(s=>s.url!==survey&&[s.title,...s.items.map(n=>n.title)].join(' ').toLowerCase().includes(q)).map(s=>
      `<div class="paper-row">${external(s.url,s.title,'paper-title')}<div>${related(s.items)}</div>${external(s.pdf,'PDF')}</div>`).join('')||'<p class="empty">没有匹配的文献。</p>';
  };
  input.oninput=update;update();
}

function route() {
  stopGraph?.();stopGraph=null;
  const [page,arg]=location.hash.slice(1).split('/').filter(Boolean);
  let tab='map',label='大模型知识图谱';
  if (!page || (page==='track' && Object.hasOwn(tracks,arg))) showMap(page?arg:'all');
  else if(page==='entry' && byId.has(arg)){label=byId.get(arg).title;showEntry(byId.get(arg));}
  else if(page==='history'){tab='history';label='技术年表';showHistory();}
  else if(page==='charts'){tab='charts';label='模型时间线';chartsPage(main,entries);}
  else if(page==='papers'){tab='papers';label='文献索引';showPapers();}
  else {main.innerHTML='<div class="hero"><div><h1>找不到这个条目</h1><p><a class="textlink" href="#/">返回知识图谱</a></p></div></div>';}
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
  entries=data.entries;byId=new Map(entries.map(n=>[n.id,n]));
  repo='https://github.com/'+data.repository;branch=encodeURIComponent(data.branch);
  papers=indexPapers();document.getElementById('repository').href=repo;
  route();
  window.addEventListener('hashchange',()=>{route();main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});});
} catch(err) {
  console.error(err);
  main.innerHTML='<p class="empty">知识库载入失败。请刷新页面。本地预览请先运行构建脚本，并通过 HTTP 打开 dist 目录。</p>';
}
