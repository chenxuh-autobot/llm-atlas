import {tracks, esc, topic, external} from './shared.js';

export const timelineTracks = ['LLM', 'VLM', 'VLA'];
const palette = ['#236957', '#3d60a1', '#a85331', '#795489', '#a38119', '#3e8090', '#a24765',
  '#53673a', '#674c36', '#57599c', '#b23f32', '#426956', '#8a5e1b', '#426278', '#9b5079', '#697535'];
const labelSpacing = 33;
const utcDate = date => Date.parse(date.length === 7 ? date + '-01' : date);
const monthText = new Intl.DateTimeFormat('en', {month:'short', year:'numeric', timeZone:'UTC'});
const dayText = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const formatDate = date => (date.length === 7 ? monthText : dayText).format(utcDate(date));
const size = value => value >= 1000 ? (value/1000)+' T' : value < 1 ? Math.round(value*1000)+' M' : value+' B';
const modelRoute = (track, model) => '#/models/'+track+'/'+model.id;
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g,'');

function dateTicks(first, last, x, axis) {
  const span = last-first;
  const startYear = new Date(first).getUTCFullYear();
  const endYear = new Date(last).getUTCFullYear();
  if (span <= 370*86400000) {
    const ticks = [];
    for (let year = startYear; year <= endYear; year++) {
      for (let month = 0; month < 12; month++) {
        const time = Date.UTC(year,month,1);
        if (time >= first && time <= last) ticks.push([time,monthText.format(time)]);
      }
    }
    return ticks.filter((_,index) => span <= 185*86400000 || index%2 === 0);
  }
  return Array.from({length:endYear-startYear+1}, (_,index)=>startYear+index)
    .filter((year,index)=>index % Math.max(1,Math.ceil((endYear-startYear)/12)) === 0)
    .map(year=>[Date.UTC(year,0),year])
    .filter(([time])=>time < last && x(time) >= axis);
}

function spaceLabels(items, top, bottom) {
  const ordered = items.sort((a,b)=>a.point.y-b.point.y || a.point.x-b.point.x || a.model.name.localeCompare(b.model.name));
  const labels = [];
  let next = top;
  let nextLeader = -Infinity;
  for (const item of ordered) {
    const y = Math.max(item.point.y, next);
    const leaderY = Math.max(item.point.y, nextLeader);
    labels.push({...item,y,leaderY});
    next = y+labelSpacing;
    nextLeader = leaderY+3.5;
  }
  let previous = bottom;
  for (const label of labels.slice().reverse()) {
    label.y = Math.min(label.y,previous);
    previous = label.y-labelSpacing;
  }
  return labels;
}

function modelLabel(track, label, leftSide, left, right, paletteByLab, keyByModel) {
  const {point, model, y, leaderY} = label;
  const edge = leftSide ? left : right;
  const end = edge + (leftSide ? -68 : 85);
  const textX = end + (leftSide ? -9 : 9);
  const anchor = leftSide ? 'end' : 'start';
  const labelLeft = leftSide ? 16 : textX-6;
  const bend = point.x+Math.sign(edge-point.x)*Math.min(18,Math.abs(edge-point.x));
  const mid = (edge+end)/2;
  const color = paletteByLab.get(model.organization);
  const summary = model.name+' · '+model.organization+' · '+size(model.parametersB)+' · '+formatDate(model.date);
  return `<a class="chart-label" href="${modelRoute(track,model)}" data-models="${keyByModel.get(model)}" aria-label="${esc(summary)}" data-side="${leftSide?'left':'right'}">
    <title>${esc(summary)}</title>
    <path class="point-leader" d="M${point.x} ${point.y}L${bend} ${leaderY}H${edge}C${mid} ${leaderY} ${mid} ${y} ${end} ${y}" fill="none" stroke="${color}" stroke-opacity=".38" pointer-events="none"/>
    <circle class="point-ring" cx="${point.x}" cy="${point.y}" r="${point.items.length>1?12:8}" fill="none" stroke="${color}" stroke-width="2" opacity="0" pointer-events="none"/>
    <rect class="label-hit" x="${labelLeft}" y="${y-17}" width="253" height="31" rx="3" fill="transparent"/>
    <text x="${textX}" y="${y-3}" text-anchor="${anchor}" font-size="15" font-weight="650" class="point-name" fill="#263830">${esc(model.name)}</text>
    <text x="${textX}" y="${y+12}" text-anchor="${anchor}" font-size="13" class="point-developer" fill="${color}">${esc(model.organization)}</text>
  </a>`;
}

function plot(track, models, paletteByLab, keyByModel) {
  const WIDTH=1480, LEFT=340, RIGHT=1110, TOP=55;
  const BASE=Math.max(565, TOP+44+(Math.ceil(models.length/2)-1)*labelSpacing);
  const HEIGHT=BASE+52;
  const times = models.map(m=>utcDate(m.date));
  const sizes = models.map(m=>Math.log10(m.parametersB));
  const min = Math.min(...times), max = Math.max(...times);
  const span = max-min;
  const day = 86400000;
  const first = span > 400*day ? Date.UTC(new Date(min).getUTCFullYear(),0) : min-Math.max(16*day,span*.05);
  const last = span > 400*day ? Date.UTC(new Date(max).getUTCFullYear()+1,0) : max+Math.max(16*day,span*.05);
  const lower = Math.floor((Math.min(...sizes)-.14)*2)/2;
  const upper = Math.ceil((Math.max(...sizes)+.14)*2)/2;
  const x = time => LEFT+(time-first)/(last-first)*(RIGHT-LEFT);
  const y = amount => BASE-(Math.log10(amount)-lower)/(upper-lower)*(BASE-TOP);
  const tickSvg = dateTicks(first,last,x,LEFT).map(([time,label])=>{
    const px = x(time);
    return `<path d="M${px} ${TOP}V${BASE}" stroke="#e7e9e0"/><text x="${px}" y="${BASE+23}" text-anchor="middle">${label}</text>`;
  }).join('');
  const guides = [], yTicks = [];
  for (let power=Math.floor(lower); power<=Math.ceil(upper); power++) {
    for (const factor of (upper-lower>3?[1]:[1,2,5])) {
      const v=factor*10**power, py=y(v);
      if(py>BASE || py<TOP) continue;
      guides.push(`<path d="M${LEFT} ${py}H${RIGHT}" stroke="#dce2d8" stroke-dasharray="4 5"/>`);
      yTicks.push(`<text x="${LEFT-10}" y="${py+5}" text-anchor="end">${size(Number(v.toPrecision(3)))}</text>`);
    }
  }
  const locations = new Map();
  for (const m of models) {
    const px = x(utcDate(m.date));
    const py = y(m.parametersB);
    const key = m.date+':'+m.parametersB;
    if (!locations.has(key)) locations.set(key,{x:px,y:py,items:[]});
    locations.get(key).items.push(m);
  }
  const positions = [...locations.values()];
  const points = positions.map(point=>{
    const model=point.items[0], count=point.items.length;
    const color=paletteByLab.get(model.organization);
    const radius=count>1 ? 9 : 5;
    const summary = count>1 ? point.items.map(m=>m.name).join(', ') : model.name+' · '+size(model.parametersB)+' · '+formatDate(model.date);
    const href = modelRoute(track, model);
    return `<a class="chart-point" href="${esc(href)}" data-models="${point.items.map(m=>keyByModel.get(m)).join(',')}" aria-label="${esc(summary)}" tabindex="-1">
      <title>${esc(summary)}</title>
      <circle class="point-hit" cx="${point.x}" cy="${point.y}" r="12" fill="transparent"/>
      <circle class="point-mark" cx="${point.x}" cy="${point.y}" r="${radius}" fill="${color}" stroke="#fff" stroke-width="1.25"/>
      ${count>1?`<text x="${point.x}" y="${point.y+3.4}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${count}</text>`:''}
    </a>`;
  }).join('');
  const labeled = positions.flatMap(point=>point.items.map(model=>({point,model})));
  const rightStart = Math.ceil(labeled.length/2);
  const leftLabels = spaceLabels(labeled.slice(0,rightStart),TOP+18,BASE-18);
  const rightLabels = spaceLabels(labeled.slice(rightStart),TOP+18,BASE-18);
  const labels = leftLabels.map(label=>modelLabel(track,label,true,LEFT,RIGHT,paletteByLab,keyByModel)).join('')+
    rightLabels.map(label=>modelLabel(track,label,false,LEFT,RIGHT,paletteByLab,keyByModel)).join('');
  return `<svg class="chart-svg" id="plot-${track}" xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="group" aria-label="${track} model release dates and total parameters" font-family="system-ui,sans-serif" font-size="14">
    <title>${track} Model Timeline</title><rect width="${WIDTH}" height="${HEIGHT}" fill="#fdfdf8"/>
    <g fill="#526056">${tickSvg}${guides.join('')}</g>
    <path d="M${LEFT} ${TOP}V${BASE}H${RIGHT}" stroke="#9ba99c" fill="none"/>
    <text x="${LEFT}" y="28" fill="#263830" font-weight="600">Total parameters · log scale</text>
    <text x="${RIGHT}" y="28" fill="#526056" text-anchor="end">${track} · Model dates</text>
    ${labels}
    <g fill="#526056" paint-order="stroke" stroke="#fdfdf8" stroke-width="5" stroke-linejoin="round">${yTicks.join('')}</g>
    ${points}
  </svg>`;
}

function sourceLinks(model) {
  return external(model.url,model.dateBasis,'textlink')+
    (model.sizeUrl && model.sizeUrl!==model.url ? external(model.sizeUrl,'Parameter source','textlink') : '');
}

function exportPlot(svg,name) {
  const clone=svg.cloneNode(true);
  clone.querySelectorAll('a').forEach(link=>link.setAttribute('href',new URL(link.getAttribute('href'),location.href).href));
  const file=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
  const anchor=document.createElement('a');
  anchor.href=file;
  anchor.download='model-atlas-'+name+'.svg';
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(file),10000);
}

export function chartsPage(main, modelsByTrack, track) {
  const models = modelsByTrack[track].filter(model=>track!=='LLM' || model.representative);
  const labs = [...new Set(models.map(m=>m.organization))].sort((a,b)=>a.localeCompare(b));
  const paletteByLab = new Map(labs.map((lab,index)=>[lab,palette[index%palette.length]]));
  const keyByModel = new Map(models.map((m,index)=>[m,index]));
  const years = [...new Set(models.map(m=>m.date.slice(0,4)))].reverse();
  main.innerHTML = `<header class="hero timeline-hero"><div><h1>${track} Model Timeline</h1><p>${track==='LLM'?'Representative language models':esc(tracks[track].name)} by release date and total parameter count.</p></div>
    <nav class="timeline-tabs tabs" aria-label="Model timelines">${timelineTracks.map(id=>`<a class="tab ${id===track?'on':''}" href="#/charts/${id}" ${id===track?'aria-current="page"':''}>${id}</a>`).join('')}</nav></header>
    <figure class="chartbox timeline" id="chart-${track}" aria-label="${track} model timeline">
      <div class="timeline-toolbar">
        <label>Developer<select id="timeline-lab" aria-label="Developer"><option value="">All developers</option>${labs.map(lab=>`<option>${esc(lab)}</option>`).join('')}</select></label>
        <label>Year<select id="timeline-year" aria-label="Year"><option value="">All years</option>${years.map(year=>`<option>${year}</option>`).join('')}</select></label>
        <label class="timeline-search">Model<input type="search" id="timeline-query" placeholder="Search models"></label>
        <button class="source-btn" type="button" data-export="${track}">Download SVG</button>
      </div>
      <div class="timeline-key"><p role="status"></p></div>
      <p class="timeline-scroll-hint">Scroll horizontally to see the full timeline.</p>
      <div class="chart-scroll" tabindex="0" aria-label="Scrollable timeline plot"></div>
      <section class="timeline-inspector" aria-label="Selected models" hidden></section>
      <details class="data-table timeline-data"><summary></summary><div class="timeline-table"></div></details>
    </figure>`;
  const lab = main.querySelector('#timeline-lab');
  const year = main.querySelector('#timeline-year');
  const search = main.querySelector('#timeline-query');
  const chart = main.querySelector('.chart-scroll');
  const inspector = main.querySelector('.timeline-inspector');
  const count = main.querySelector('.timeline-key p');
  const table = main.querySelector('.timeline-table');
  const data = main.querySelector('.timeline-data');
  const exportButton = main.querySelector('[data-export]');
  let selected = null;
  let current = [];

  function inspect(items, anchor) {
    selected?.classList.remove('selected');
    selected = anchor;
    selected?.classList.add('selected');
    inspector.hidden = false;
    inspector.innerHTML = `<div class="inspected-models">${items.map(m=>`<article>
      <h2>${esc(m.name)}</h2><p>${esc(m.organization)} · ${formatDate(m.date)} · <strong>${size(m.parametersB)}</strong>${m.activeB?` · ${size(m.activeB)} active`:''}</p>
      ${m.note?`<p>${esc(m.note)}</p>`:''}<div><a class="textlink" href="${modelRoute(track,m)}">Model details</a>${sourceLinks(m)}</div>
    </article>`).join('')}</div><button class="source-btn" type="button">Close details</button>`;
    inspector.querySelector('button').onclick = () => {
      inspector.hidden = true;
      selected?.classList.remove('selected');
      selected?.focus({preventScroll:true});
      selected = null;
    };
    inspector.scrollIntoView({block:'nearest',behavior:'instant'});
  }

  function renderTable() {
    if (!data.open) return;
    const rows = current.map(m=>`<tr><td>${formatDate(m.date)}</td><td>${esc(m.organization)}</td>
      <td><a href="${modelRoute(track,m)}">${esc(m.name)}</a></td>
      <td>${size(m.parametersB)}${m.activeB?`<br><small>${size(m.activeB)} active</small>`:''}</td>
      <td>${m.note?esc(m.note):''}<div>${sourceLinks(m)}</div></td></tr>`).join('');
    table.innerHTML = `<table><thead><tr><th>Date</th><th>Developer</th><th>Model</th><th>Total</th><th>Sources</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function update() {
    selected = null;
    inspector.hidden = true;
    const query=normalize(search.value);
    current=models.filter(m=>(!lab.value || m.organization===lab.value) &&
      (!year.value || m.date.startsWith(year.value)) && (!query || normalize(m.name+' '+m.family+' '+m.organization).includes(query)));
    const developerCount = new Set(current.map(model=>model.organization)).size;
    const modelCount = `${current.length} ${current.length===1?'model':'models'}`;
    count.textContent=`${modelCount} · ${developerCount} ${developerCount===1?'developer':'developers'}`;
    chart.innerHTML=current.length?plot(track,current,paletteByLab,keyByModel):'<p class="empty">No models match these filters.</p>';
    exportButton.disabled=!current.length;
    data.querySelector('summary').textContent=`Data and sources for ${modelCount}`;
    renderTable();
  }
  data.ontoggle=renderTable;
  chart.onclick=event=>{
    const button=event.target.closest('[data-models]');
    if (!button) return;
    event.preventDefault();
    inspect(button.dataset.models.split(',').map(key=>models[Number(key)]),button);
  };
  lab.onchange=year.onchange=search.oninput=update;
  exportButton.onclick=()=>exportPlot(chart.querySelector('svg'),track);
  update();
}

export function timelineModelPage(main, track, model, entry) {
  main.innerHTML = `<div class="breadcrumb"><a href="#/charts/${track}">${track} Model Timeline</a><span>/</span><span>${esc(model.name)}</span></div>
    <div class="detail-layout"><article>
      <header class="article-head"><p class="subtitle">${esc(model.organization)} · ${esc(model.family)}</p><h1>${esc(model.name)}</h1></header>
      <section class="body-section"><h2>Model record</h2>
        <p><strong>${size(model.parametersB)}</strong> total parameters${model.activeB?` · ${size(model.activeB)} active per token`:''}</p>
        <p>${formatDate(model.date)} · ${esc(model.dateBasis)}</p>
        ${model.note?`<p>${esc(model.note)}</p>`:''}
      </section>
      ${model.report?`<section class="bibliography"><h2>Technical report</h2>
        <div class="paper-item">${external(model.report,model.reportTitle || 'Open technical report','paper-title')}
        ${model.pdf?external(model.pdf,'Read PDF'):''}</div></section>`:''}
      <section class="bibliography"><h2>Model sources</h2><div class="paper-item">${sourceLinks(model)}</div></section>
    </article>
    ${entry?`<aside class="aside"><section class="side-card"><h2>Knowledge entry</h2><p>${esc(entry.summary)}</p>
      <a class="textlink" href="${topic(entry.id)}">${esc(entry.title)}</a></section></aside>`:''}</div>`;
}
