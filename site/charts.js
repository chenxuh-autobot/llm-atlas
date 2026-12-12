import {tracks, marker, esc, topic, external, exportPlot, bibliography} from './shared.js';
import {llmChartLinks} from './loss-charts.js';

export const timelineTracks = Object.keys(tracks);
const heading = track=>track==='Agent'?'Agent Framework Timeline':track+' Model Timeline';
const utcDate = date => Date.parse(date.length === 7 ? date + '-01' : date);
const monthText = new Intl.DateTimeFormat('en', {month:'short', year:'numeric', timeZone:'UTC'});
const dayText = new Intl.DateTimeFormat('en', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'});
const formatDate = date => (date.length === 7 ? monthText : dayText).format(utcDate(date));
const size = value => value >= 1000 ? (value/1000)+' T' : value < 1 ? Number((value*1000).toFixed(2))+' M' : value+' B';
const modelRoute = (track, model) => '#/models/'+track+'/'+model.id;
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g,'');

const marks = new Map(Object.entries({
  '01.AI':'zeroone-color.svg', 'Alibaba Qwen':'qwen-color.svg', 'Allen Institute for AI':'ai2-color.svg',
  'Baidu':'baidu-color.svg', 'BigScience':'bigscience.png', 'ByteDance Seed':'bytedance-color.svg',
  'Cohere Labs':'cohere-color.svg',
  'DeepSeek':'deepseek-color.svg', 'EleutherAI':'eleutherai.png', 'Google':'google-color.svg', 'Google Brain and IDSIA':'google-color.svg',
  'Google DeepMind':'deepmind-color.svg', 'Hugging Face':'huggingface-color.svg', 'IBM':'ibm.svg',
  'IPEC at Shanghai AI Laboratory':'ipec.png', 'LLaVA Team':'llava-color.svg', 'Liquid AI':'liquid.svg',
  'Meta':'meta-color.svg',
  'Microsoft':'microsoft-color.svg', 'MiniMax':'minimax-color.svg', 'Mistral AI':'mistral-color.svg',
  'Moonshot AI':'moonshot.svg', 'NVIDIA':'nvidia-color.svg', 'OpenAI':'openai.svg',
  'OpenBMB':'openbmb.png', 'OpenGVLab':'opengvlab.png', 'Physical Intelligence':'physical-intelligence.png',
  'Reflection AI':'reflection-color.svg', 'Robbyant':'robbyant.png', 'Salesforce':'salesforce.svg', 'StepFun':'stepfun-color.svg',
  'Technology Innovation Institute':'tii-color.svg', 'Tencent Hunyuan':'hunyuan-color.svg',
  'Thinking Machines Lab':'thinking-machines-lab.png',
  'X Square Robot':'x-square-robot.png', 'Xiaomi MiMo':'xiaomimimo.svg', 'Xiaomi Robotics':'xiaomi-robotics.png',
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
  return `<g class="brand-initials" aria-hidden="true"><rect ${base} rx="5" fill="#e2e7ef"/>
    <text x="${x+13}" y="${y+17}" text-anchor="middle" font-weight="700" font-size="10" fill="#556176">${esc(initials)}</text></g>`;
}

function modelNode(track, model, {x,y,width,stacked}, measure) {
  const software=track==='Agent';
  const parameters=software?model.kind:size(model.parametersB);
  const fontSize = stacked ? 15 : 17;
  const maxText = width-61;
  const showText = (text, font, limit)=>{
    measure.font = font;
    return measure.measureText(text).width > limit ? ` textLength="${limit}" lengthAdjust="spacingAndGlyphs"` : '';
  };
  const titleFit = showText(model.name,`650 ${fontSize}px system-ui`,maxText);
  const orgFit = showText(model.organization,'500 11px system-ui',maxText);
  const barWidth = 40;
  const bar = software?0:Math.max(2,Math.min(barWidth,barWidth*(Math.log10(model.parametersB)+3)/7));
  const summary = `${model.organization} · ${model.name} · ${parameters}${software?'':' '+(model.parameterScope || 'total parameters')} · ${formatDate(model.date)}`;
  return `<a class="chart-label" href="${modelRoute(track,model)}" aria-label="${esc(summary)}" transform="translate(${x} ${y})">
    <title>${esc(summary)}</title>
    <rect class="label-hit" width="${width}" height="78" rx="5" fill="#ffffff" stroke="#d6dce6"/>
    ${brandMark(model.organization,12,14)}
    <text x="49" y="19" class="point-developer" font-size="11" font-weight="500" fill="#566174"${orgFit}>${esc(model.organization)}</text>
    <text x="49" y="41" class="point-name" font-size="${fontSize}" font-weight="650" fill="#172338"${titleFit}>${esc(model.name)}</text>
    <text class="point-date" x="49" y="64" font-size="12" font-family="${mono}" fill="#475569">${model.date.slice(0,7)}</text>
    <text x="${width-13}" y="64" class="${software?'project-kind':'point-parameters'}" text-anchor="end"
      font-family="${mono}" font-size="${stacked?12:14}" font-weight="600" fill="${tracks[track].color}">${esc(parameters)}</text>
    ${software||width<260?'':`<rect x="116" y="58" width="${barWidth}" height="3" rx="1.5" fill="#e2e8f0"/>
    <rect class="parameter-bar" x="116" y="58" width="${bar}" height="3" rx="1.5" fill="${tracks[track].color}"/>`}
  </a>`;
}

function plot(track, models, width) {
  const compact = width < 820;
  const stacked = width < 460;
  const measure = document.createElement('canvas').getContext('2d');
  const center = compact ? 26 : width/2;
  const inset = compact ? 51 : Math.max(126,width*.12);
  const cardWidth = compact ? width-inset-12 : Math.min(432,Math.round(center-inset/2-30));
  const row = 90;
  const nodeCenter = 39;
  const markers = [], branches = [], nodes = [];
  let top = compact ? 39 : 48;

  for (const [yearIndex,{year,periods}] of releaseGroups(models).entries()) {
    const yearStart = compact ? 49 : 22;
    if (!compact) markers.push(`<path d="M${yearStart} ${top}H${width-yearStart}" stroke="#e2e7ef"/>`);
    markers.push(`<g class="timeline-year" data-year="${year}">
      <rect x="${compact?43:center-52}" y="${top-21}" width="${compact?76:104}" height="40" rx="4" fill="#f8f9fc"/>
      ${compact?`<circle cx="${center}" cy="${top}" r="4.5" fill="#151f31"/>`:''}
      <text x="${compact?52:center}" y="${top+10}" ${compact?'':'text-anchor="middle"'} font-family="${serif}" font-size="31" fill="#151f31">${year}</text>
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
        branches.push(`<path d="M${center} ${stemY}H${stemX}V${nodeY}H${endX}" fill="none" stroke="#b2bdce" stroke-width="1.2" stroke-linejoin="round"/>`);
        nodes.push(modelNode(track,model,{x,y,width:cardWidth,stacked},measure));
      });
      markers.push(quarter ? `<g class="timeline-period" data-quarter="${quarter}">
        <rect x="${center-16}" y="${stemY-10}" width="32" height="20" rx="10" fill="#e2e7ef"/>
        <text x="${center}" y="${stemY+4}" text-anchor="middle" font-size="10" font-weight="700" font-family="${mono}" fill="#556176">Q${quarter}</text>
      </g>` : `<circle cx="${center}" cy="${stemY}" r="4" fill="#556176" stroke="#f8f9fc" stroke-width="2"/>`);
      top += Math.ceil(releases.length/(compact?1:2))*row+8;
    }
    top += compact ? 21 : 27;
  }
  const bottom = top-8;
  return `<svg class="chart-svg" id="plot-${track}" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${bottom+26}" viewBox="0 0 ${width} ${bottom+26}" role="group" aria-label="${heading(track)} by month" font-family="system-ui,sans-serif">
    <title>${heading(track)}</title>
    <rect width="100%" height="100%" fill="#f8f9fc"/>
    <path class="timeline-spine" d="M${center} 23V${bottom}" fill="none" stroke="#71819e" stroke-width="1.6"/>
    <path d="M${center-4} ${bottom-5}l4 5 4-5" fill="none" stroke="#71819e" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    ${branches.join('')}
    ${markers.join('')}
    ${nodes.join('')}
  </svg>`;
}

function sourceLinks(model) {
  return model.citations.map(c=>external(c.url,c.title,'textlink')).join(' ');
}

export function chartsPage(main, modelsByTrack, track) {
  const software=track==='Agent';
  const models = modelsByTrack[track].filter(model=>software || model.listed);
  const noun=software?'project':'model';
  const description=software?'Open-source frameworks, SDKs and assistants by documented milestone. Select a project for its repository and date source.':
    track==='WM'?'World models from leading labs. Each record explains whether the count covers a generator, an agent or a complete system.':
    (track==='LLM'?'Representative language models':tracks[track].name)+' by release month and '+(track==='VLA'?'reported':'total')+' parameter count.';
  const labs = [...new Set(models.map(m=>m.organization))].sort((a,b)=>a.localeCompare(b));
  const years = [...new Set(models.map(m=>m.date.slice(0,4)))].reverse();
  main.innerHTML = `<header class="hero timeline-hero"><div><h1>${heading(track)}</h1><p>${esc(description)}</p></div>
    <nav class="timeline-tabs tabs" aria-label="Model timelines">${timelineTracks.map(id=>`<a class="tab ${id===track?'on':''}" href="#/charts/${id}" ${id===track?'aria-current="page"':''}>${marker(id)}</a>`).join('')}</nav></header>
    ${track==='LLM'?llmChartLinks():''}
    <figure class="chartbox timeline" id="chart-${track}" aria-label="${heading(track)}">
      <div class="timeline-toolbar">
        <label>Developer<select id="timeline-lab" aria-label="Developer"><option value="">All developers</option>${labs.map(lab=>`<option>${esc(lab)}</option>`).join('')}</select></label>
        <label>Year<select id="timeline-year" aria-label="Year"><option value="">All years</option>${years.map(year=>`<option>${year}</option>`).join('')}</select></label>
        <label class="timeline-search">${software?'Project':'Model'}<input type="search" id="timeline-query" placeholder="Search ${noun}s"></label>
        <button class="source-btn" type="button" data-export="${track}">Download SVG</button>
      </div>
      <div class="timeline-key"><p role="status"></p><p class="parameter-key" style="--color:${tracks[track].color}">${software?'Year–month · Project type':`<span aria-hidden="true"></span>Year–month · ${['VLA','WM'].includes(track)?'Reported':'Total'} parameters · log scale`}</p></div>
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
    chart.innerHTML = current.length ? plot(track,current,renderedWidth) : `<p class="empty">No ${noun}s match these filters.</p>`;
  }

  function renderTable() {
    if (!data.open) return;
    const rows = current.map(m=>`<tr><td>${formatDate(m.date)}</td><td>${esc(m.organization)}</td>
      <td><a href="${modelRoute(track,m)}">${esc(m.name)}</a></td>
      <td>${software?esc(m.kind):size(m.parametersB)}${m.activeB?`<br><small>${size(m.activeB)} active</small>`:''}</td>
      <td>${m.note?esc(m.note):''}<div>${sourceLinks(m)}</div></td></tr>`).join('');
    table.innerHTML = `<table><thead><tr><th>Date</th><th>Developer</th><th>${software?'Project':'Model'}</th><th>${software?'Type':'Parameters'}</th><th>Sources</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  function update() {
    const query=normalize(search.value);
    current=models.filter(m=>(!lab.value || m.organization===lab.value) &&
      (!year.value || m.date.startsWith(year.value)) && (!query || normalize([m.name,m.family,m.kind,m.organization].join(' ')).includes(query)));
    const developerCount = new Set(current.map(model=>model.organization)).size;
    const modelCount = `${current.length} ${noun}${current.length===1?'':'s'}`;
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
  const software=track==='Agent';
  main.innerHTML = `<div class="breadcrumb"><a href="#/charts/${track}">${heading(track)}</a><span>/</span><span>${esc(model.name)}</span></div>
    <div class="detail-layout"><article>
      <header class="article-head"><p class="subtitle">${esc(model.organization)} · ${esc(software?model.kind:model.family)}</p><h1>${esc(model.name)}</h1></header>
      <section class="body-section"><h2>${software?'Project':'Model'} record</h2>
        ${software?'':`<p><strong>${size(model.parametersB)}</strong> ${esc(model.parameterScope || 'total parameters')}${model.activeB?` · ${size(model.activeB)} active per token`:''}</p>`}
        <p>${formatDate(model.date)} · ${esc(model.dateBasis)}</p>
        ${model.note?`<p>${esc(model.note)}</p>`:''}
      </section>
      ${bibliography(software?'Project and repository':'Model sources',model.citations)}
    </article>
    ${entry?`<aside class="aside"><section class="side-card"><h2>Knowledge entry</h2><p>${esc(entry.summary)}</p>
      <a class="textlink" href="${topic(entry.id)}">${esc(entry.title)}</a></section></aside>`:''}</div>`;
}
