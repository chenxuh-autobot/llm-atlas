import {tracks, esc, topic, external} from './shared.js';

export const timelineTracks = ['LLM', 'VLM', 'VLA'];
const utcDate = date => Date.parse(date.length === 7 ? date + '-01' : date);
const monthText = new Intl.DateTimeFormat('en', {month:'short', year:'numeric', timeZone:'UTC'});
const dayText = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const formatDate = date => (date.length === 7 ? monthText : dayText).format(utcDate(date));
const size = value => value >= 1000 ? (value/1000)+' T' : value < 1 ? Math.round(value*1000)+' M' : value+' B';
const modelRoute = (track, model) => '#/models/'+track+'/'+model.id;
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g,'');

const marks = new Map(Object.entries({
  '01.AI':'zeroone-color.svg', 'Alibaba Qwen':'qwen-color.svg', 'Allen Institute for AI':'ai2-color.svg',
  'Baidu':'baidu-color.svg', 'BigScience':'bigscience.png', 'ByteDance Seed':'bytedance-color.svg',
  'DeepSeek':'deepseek-color.svg', 'EleutherAI':'eleutherai.png', 'Google':'google-color.svg',
  'Google DeepMind':'deepmind-color.svg', 'Hugging Face':'huggingface-color.svg', 'Meta':'meta-color.svg',
  'Microsoft':'microsoft-color.svg', 'MiniMax':'minimax-color.svg', 'Mistral AI':'mistral-color.svg',
  'Moonshot AI':'moonshot.svg', 'NVIDIA':'nvidia-color.svg', 'OpenAI':'openai.svg',
  'Physical Intelligence':'physical-intelligence.png', 'Salesforce':'salesforce.svg',
  'Technology Innovation Institute':'tii-color.svg', 'Tencent Hunyuan':'hunyuan-color.svg',
  'Z.ai':'zai.svg', 'xAI':'xai.svg'
}));
const serif = 'Georgia,serif';
const mono = 'ui-monospace,SFMono-Regular,Consolas,monospace';

function releaseGroups(models) {
  const years = new Map();
  for (const model of models) {
    const year = model.date.slice(0,4);
    if (!years.has(year)) years.set(year,[]);
    years.get(year).push(model);
  }
  return [...years].map(([year, releases])=>{
    if (releases.length <= 4) return {year,periods:[{models:releases}]};
    const quarters = new Map();
    for (const model of releases) {
      const quarter = Math.ceil(Number(model.date.slice(5,7))/3);
      if (!quarters.has(quarter)) quarters.set(quarter,[]);
      quarters.get(quarter).push(model);
    }
    return {year,periods:[...quarters].map(([quarter, models])=>({quarter,models}))};
  });
}

function brandMark(organization, x, y) {
  const file = marks.get(organization);
  const base = `x="${x}" y="${y}" width="26" height="26"`;
  if (file) return `<image class="brand-mark" ${base} href="./timeline-logos/${file}" aria-hidden="true"/>`;
  const initials = organization==='Stanford and collaborators' ? 'OV' : organization.split(/\s+/).slice(0,2).map(word=>word[0]).join('');
  return `<g class="brand-initials" aria-hidden="true"><rect ${base} rx="5" fill="#e8eee6"/>
    <text x="${x+13}" y="${y+17}" text-anchor="middle" font-weight="700" font-size="10" fill="#3c5a4d">${esc(initials)}</text></g>`;
}

function modelNode(track, model, {x,y,width,stacked}, measure) {
  const parameters = size(model.parametersB);
  const fontSize = stacked ? 15 : 17;
  const maxText = width-(stacked ? 57 : 133);
  const showText = (text, font, limit)=>{
    measure.font = font;
    return measure.measureText(text).width > limit ? ` textLength="${limit}" lengthAdjust="spacingAndGlyphs"` : '';
  };
  const titleFit = showText(model.name,`650 ${fontSize}px system-ui`,maxText);
  const orgFit = showText(model.organization,'500 11px system-ui',maxText);
  const barWidth = 48;
  const barX = stacked ? 110 : width-62;
  const barY = stacked ? 52 : 38;
  const bar = Math.max(2,Math.min(barWidth,barWidth*(Math.log10(model.parametersB)+2)/6));
  const summary = `${model.organization} · ${model.name} · ${parameters} total parameters · ${formatDate(model.date)}`;
  return `<a class="chart-label" href="${modelRoute(track,model)}" aria-label="${esc(summary)}" transform="translate(${x} ${y})">
    <title>${esc(summary)}</title>
    <rect class="label-hit" width="${width}" height="${stacked?65:56}" rx="7" fill="#fcfcf7" stroke="#dde4d8"/>
    ${brandMark(model.organization,12,stacked?18:15)}
    <text x="49" y="${stacked?16:19}" class="point-developer" font-size="11" font-weight="500" fill="#53685c"${orgFit}>${esc(model.organization)}</text>
    <text x="49" y="${stacked?35:40}" class="point-name" font-size="${fontSize}" font-weight="650" fill="#233c30"${titleFit}>${esc(model.name)}</text>
    <text x="${stacked?49:width-14}" y="${stacked?55:29}" class="point-parameters" ${stacked?'':'text-anchor="end"'}
      font-family="${mono}" font-size="${stacked?12:16}" font-weight="600" fill="#254f40">${parameters}</text>
    <rect x="${barX}" y="${barY}" width="${barWidth}" height="3" rx="1.5" fill="#e2e9dc"/>
    <rect class="parameter-bar" x="${barX}" y="${barY}" width="${bar}" height="3" rx="1.5" fill="#589077"/>
  </a>`;
}

function plot(track, models, width) {
  const compact = width < 820;
  const stacked = width < 460;
  const measure = document.createElement('canvas').getContext('2d');
  const center = compact ? 26 : width/2;
  const inset = compact ? 51 : Math.max(126,width*.12);
  const cardWidth = compact ? width-inset-12 : Math.min(432,Math.round(center-inset/2-30));
  const row = stacked ? 76 : 70;
  const nodeCenter = stacked ? 32 : 28;
  const markers = [], branches = [], nodes = [];
  let top = compact ? 39 : 48;

  for (const [yearIndex,{year,periods}] of releaseGroups(models).entries()) {
    const yearStart = compact ? 49 : 22;
    if (!compact) markers.push(`<path d="M${yearStart} ${top}H${width-yearStart}" stroke="#e4e9de"/>`);
    markers.push(`<g class="timeline-year" data-year="${year}">
      <rect x="${compact?43:center-52}" y="${top-21}" width="${compact?76:104}" height="40" rx="4" fill="#f5f7ee"/>
      ${compact?`<circle cx="${center}" cy="${top}" r="4.5" fill="#225848"/>`:''}
      <text x="${compact?52:center}" y="${top+10}" ${compact?'':'text-anchor="middle"'} font-family="${serif}" font-size="31" fill="#243f33">${year}</text>
    </g>`);
    top += compact ? 35 : 43;
    for (const {quarter,models:releases} of periods) {
      const stemY = top+nodeCenter;
      const stemOffset = compact ? 13 : 44;
      const sideStart = yearIndex%2===0 ? 1 : -1;
      releases.forEach((model,index)=>{
        const side = compact ? 1 : (index%2===0 ? sideStart : -sideStart);
        const x = compact ? inset : center+side*inset/2-(side<0?cardWidth:0);
        const y = top+(compact?index:Math.floor(index/2))*row;
        const nodeY = y+nodeCenter;
        const stemX = center+side*stemOffset;
        const endX = x+(side<0?cardWidth:0);
        branches.push(`<path d="M${center} ${stemY}H${stemX}V${nodeY}H${endX}" fill="none" stroke="#a7b9ad" stroke-width="1.2" stroke-linejoin="round"/>`);
        nodes.push(modelNode(track,model,{x,y,width:cardWidth,stacked},measure));
      });
      markers.push(quarter ? `<g class="timeline-period" data-quarter="${quarter}">
        <rect x="${center-16}" y="${stemY-10}" width="32" height="20" rx="10" fill="#e4ede0"/>
        <text x="${center}" y="${stemY+4}" text-anchor="middle" font-size="10" font-weight="700" font-family="${mono}" fill="#335b47">Q${quarter}</text>
      </g>` : `<circle cx="${center}" cy="${stemY}" r="4" fill="#547e6b" stroke="#f5f7ee" stroke-width="2"/>`);
      top += Math.ceil(releases.length/(compact?1:2))*row+8;
    }
    top += compact ? 21 : 27;
  }
  const bottom = top-8;
  return `<svg class="chart-svg" id="plot-${track}" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${bottom+26}" viewBox="0 0 ${width} ${bottom+26}" role="group" aria-label="${track} model timeline by release year and total parameters" font-family="system-ui,sans-serif">
    <title>${track} Model Timeline</title>
    <rect width="100%" height="100%" fill="#f5f7ee"/>
    <path class="timeline-spine" d="M${center} 23V${bottom}" fill="none" stroke="#608474" stroke-width="1.6"/>
    <path d="M${center-4} ${bottom-5}l4 5 4-5" fill="none" stroke="#608474" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${branches.join('')}
    ${markers.join('')}
    ${nodes.join('')}
  </svg>`;
}

function sourceLinks(model) {
  return external(model.url,model.dateBasis,'textlink')+
    (model.sizeUrl && model.sizeUrl!==model.url ? external(model.sizeUrl,'Parameter source','textlink') : '');
}

async function exportPlot(svg,name) {
  const clone=svg.cloneNode(true);
  clone.querySelectorAll('a').forEach(link=>link.setAttribute('href',new URL(link.getAttribute('href'),location.href).href));
  const images = [...clone.querySelectorAll('.brand-mark')];
  const logos = new Map();
  for (const image of images) {
    const url = image.getAttribute('href');
    if (!logos.has(url)) logos.set(url,fetch(url).then(async response=>{
      if (!response.ok) throw new Error('Could not load '+url);
      const blob = await response.blob();
      return new Promise((resolve,reject)=>{
        const reader = new FileReader();
        reader.onload = ()=>resolve(reader.result);
        reader.onerror = ()=>reject(reader.error);
        reader.readAsDataURL(blob);
      });
    }));
  }
  await Promise.all(images.map(async image=>image.setAttribute('href',await logos.get(image.getAttribute('href')))));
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
      <div class="timeline-key"><p role="status"></p><p class="parameter-key"><span aria-hidden="true"></span>Total parameters · log-scale bars</p></div>
      <div class="chart-canvas"></div>
      <p class="timeline-export-status" role="alert" hidden></p>
      <details class="data-table timeline-data"><summary></summary><div class="timeline-table"></div></details>
    </figure>`;
  const lab = main.querySelector('#timeline-lab');
  const year = main.querySelector('#timeline-year');
  const search = main.querySelector('#timeline-query');
  const chart = main.querySelector('.chart-canvas');
  const count = main.querySelector('.timeline-key [role="status"]');
  const table = main.querySelector('.timeline-table');
  const data = main.querySelector('.timeline-data');
  const exportButton = main.querySelector('[data-export]');
  const exportStatus = main.querySelector('.timeline-export-status');
  let current = [];
  let renderedWidth = 0;
  let exporting = false;

  function renderChart() {
    renderedWidth = Math.min(1240,chart.clientWidth);
    chart.innerHTML = current.length ? plot(track,current,renderedWidth) : '<p class="empty">No models match these filters.</p>';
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
    const query=normalize(search.value);
    current=models.filter(m=>(!lab.value || m.organization===lab.value) &&
      (!year.value || m.date.startsWith(year.value)) && (!query || normalize(m.name+' '+m.family+' '+m.organization).includes(query)));
    const developerCount = new Set(current.map(model=>model.organization)).size;
    const modelCount = `${current.length} ${current.length===1?'model':'models'}`;
    count.textContent=`${modelCount} · ${developerCount} ${developerCount===1?'developer':'developers'}`;
    renderChart();
    exportStatus.hidden = true;
    exportButton.disabled=exporting || !current.length;
    data.querySelector('summary').textContent=`Data and sources for ${modelCount}`;
    renderTable();
  }
  data.ontoggle=renderTable;
  lab.onchange=year.onchange=search.oninput=update;
  exportButton.onclick=async()=>{
    exporting = exportButton.disabled = true;
    exportStatus.hidden = true;
    try {
      await exportPlot(chart.querySelector('svg'),track);
    } catch {
      exportStatus.textContent = 'The SVG could not be downloaded. Try again.';
      exportStatus.hidden = false;
    } finally {
      exporting = false;
      exportButton.disabled = !current.length;
    }
  };
  update();
  const observer = new ResizeObserver(()=>{
    if (Math.min(1240,chart.clientWidth)!==renderedWidth) renderChart();
  });
  observer.observe(chart);
  return ()=>observer.disconnect();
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
