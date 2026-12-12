import {esc, external, exportPlot} from './shared.js';
import {lossSeries} from './loss-data.js';

const svgFont = 'system-ui,sans-serif';
const mono = 'ui-monospace,SFMono-Regular,Consolas,monospace';
const monthFormat = new Intl.DateTimeFormat('en',{month:'short',year:'numeric',timeZone:'UTC'});
const formatMonth = month => monthFormat.format(new Date(month+'-01T00:00:00Z'));

export const lossRoute = id => '#/charts/LLM/'+id;
export const lossPageTitle = id => lossSeries[id]?.name+' Pretraining Loss';
export const isLossSeries = id => Object.hasOwn(lossSeries,id);

export function llmChartLinks(current) {
  const links = [...Object.entries(lossSeries).map(([id,series])=>[id,series.name]), ['gemini','Gemini']];
  return `<nav class="loss-links" aria-label="LLM developer charts">
    <span>Developer charts</span>${links.map(([id,name])=>
    `<a class="tab ${id===current?'on':''}" href="${lossRoute(id)}" ${id===current?'aria-current="page"':''}>${name}</a>`).join('')}
  </nav>`;
}

function statusLabels(series) {
  return {
    line: series===lossSeries.anthropic ? 'Released, lowest loss so far' : 'Released models',
    other: 'Other released models',
    internal: 'Unreleased checkpoints'
  };
}

function pointSymbol(type,x,y,series,r) {
  if (type==='internal') {
    return `<path d="M${x} ${y-r-1}l${r+1} ${r+1} ${-r-1} ${r+1} ${-r-1} ${-r-1}Z" fill="${series.color}" stroke="#ffffff" stroke-width="1.5"/>`;
  }
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${type==='other'?'#ffffff':series.color}" stroke="${type==='other'?series.color:'#ffffff'}" stroke-width="1.5"/>`;
}

function railLabels(markers, top, bottom) {
  const ordered = markers.filter(point=>point.labelOffset===undefined).sort((a,b)=>a.y-b.y || a.x-b.x);
  let next = top+16, lane = top;
  for (const point of ordered) {
    point.labelY = Math.max(point.y,next);
    point.laneY = Math.max(point.y,lane);
    next = point.labelY+27;
    lane = point.laneY+2.5;
  }
  let limit = bottom-10;
  for (const point of ordered.slice().reverse()) {
    point.labelY = Math.min(point.labelY,limit);
    limit = point.labelY-27;
  }
  return ordered;
}

function drawLossChart(series) {
  const width = 1230, height = 730;
  const left = 93, right = 810, top = 138, bottom = 617;
  const rail = 835;
  const [first,last] = series.xDomain;
  const low = series.yTicks[0], high = series.yTicks.at(-1);
  const x = time => left+(time-first)/(last-first)*(right-left);
  const y = loss => bottom-(loss-low)/(high-low)*(bottom-top);
  const valueText = loss => loss.toFixed(series.decimals);
  const labels = statusLabels(series);
  const points = series.rows.map(([month,time,value,name,type,labelOffset])=>(
    {month, value, name, type, labelOffset, x:x(time), y:y(value)}
  ));
  const keys = [...new Set(points.map(point=>point.type))];
  let legendX = left;
  const legend = keys.map(type=>{
    const pos = legendX;
    legendX += labels[type].length*6.4+53;
    return `<g transform="translate(${pos} 107)">${type==='line'?`<path d="M0 0h22" stroke="${series.color}" stroke-width="2"/>`:''}
      ${pointSymbol(type,11,0,series,5)}<text x="28" y="4" font-size="12" fill="#556176">${labels[type]}</text></g>`;
  }).join('');
  const horizontal = series.yTicks.map(value=>{
    const py = y(value);
    return `<path d="M${left} ${py}H${right}" stroke="#d6dce5" stroke-dasharray="3 5"/>
      <text x="${left-13}" y="${py+4}" text-anchor="end">${value.toFixed(2)}</text>`;
  }).join('');
  const vertical = Array.from({length:Math.floor(last)-first},(_,i)=>i+first).map(year=>{
    const px = x(year);
    return `<path d="M${px} ${top}V${bottom}" stroke="#eef2f8"/>
      <text x="${px}" y="${bottom+26}" text-anchor="${year===first?'start':'middle'}">${year}</text>`;
  }).join('');
  const dots = points.map(point=>{
    const {name,value,month,type,x:px,y:py} = point;
    const label = `${name} · ${formatMonth(month)} · ${valueText(value)} · ${labels[type]}`;
    return `<g class="loss-point" role="img" tabindex="0" aria-label="${esc(label)}" data-model="${esc(name)}" data-value="${valueText(value)}">
      <title>${esc(label)}</title>
      <circle class="loss-ring" cx="${px}" cy="${py}" r="10" fill="none" stroke="${series.color}" opacity="0"/>
      ${pointSymbol(type,px,py,series,6)}
    </g>`;
  }).join('');
  const local = points.filter(point=>point.labelOffset!==undefined).map(point=>{
    const labelY = point.y+point.labelOffset;
    return `<g class="loss-label" data-model="${esc(point.name)}">
      <path d="M${point.x} ${point.y}V${labelY+(point.labelOffset>0?-16:20)}" fill="none" stroke="${series.pale}"/>
      <g text-anchor="middle" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">
        <text x="${point.x}" y="${labelY}" font-size="13.5" font-weight="650" fill="#151f31">${esc(point.name)}</text>
        <text x="${point.x}" y="${labelY+16}" font-family="${mono}" font-size="12" fill="${series.color}">${valueText(point.value)}</text>
        <text x="${point.x}" y="${labelY+(point.labelOffset>0?31:-15)}" class="point-date" font-family="${mono}" font-size="11.5" fill="#536175">${point.month}</text>
      </g></g>`;
  }).join('');
  const calls = railLabels(points,top,bottom).map(point=>`<g class="loss-label" data-model="${esc(point.name)}">
    <path d="M${point.x} ${point.y}L${point.x+9} ${point.laneY}H${right+8}L${rail-9} ${point.labelY}" fill="none" stroke="${series.pale}" stroke-width="1.1"/>
    <text x="${rail}" y="${point.labelY+4}" font-size="14" font-weight="650" fill="#151f31">${esc(point.name)}</text>
    <text class="point-date" x="${width-132}" y="${point.labelY+4}" text-anchor="end" font-size="12" font-family="${mono}" fill="#536175">${point.month}</text>
    <text x="${width-46}" y="${point.labelY+4}" text-anchor="end" font-family="${mono}" font-size="13" fill="${series.color}">${valueText(point.value)}</text>
  </g>`).join('');
  const trajectory = points.filter(point=>point.type==='line').map(point=>`${point.x},${point.y}`).join(' ');
  return `<svg class="loss-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"
    role="group" aria-label="${series.name} ${series.metric} trend" font-family="${svgFont}">
    <title>${series.name} · ${series.metric}</title>
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <image class="brand-mark" x="${width-78}" y="31" width="32" height="32" href="./timeline-logos/${series.logo}" aria-hidden="true"/>
    <text x="${left}" y="51" font-family="Georgia,serif" font-weight="600" font-size="32" fill="#151f31">${series.metric}</text>
    <text x="${left}" y="76" font-size="13" fill="#556176">${series.name} internal codebase · Lower values indicate better next-token prediction</text>
    ${legend}
    <g font-family="${mono}" font-size="12" fill="#556176">${horizontal}${vertical}</g>
    <path d="M${left} ${top}V${bottom}H${right}" stroke="#556176" fill="none"/>
    <text x="31" y="${(top+bottom)/2}" transform="rotate(-90 31 ${(top+bottom)/2})" text-anchor="middle" font-size="13" fill="#556176">${series===lossSeries.openai?'Log-perplexity':'Pretraining loss'}</text>
    <text x="${(left+right)/2}" y="672" text-anchor="middle" font-size="13" fill="#556176">Release or evaluation date</text>
    ${calls}
    <polyline class="loss-trajectory" points="${trajectory}" fill="none" stroke="${series.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${local}${dots}
    <path d="M${left} 687H${width-46}" stroke="#d6dce5"/>
    <a href="${series.source}" target="_blank" rel="noopener noreferrer"><text x="${left}" y="710" font-size="12" fill="#556176">Data · ${series.name}, ${formatMonth(series.published.slice(0,7))}</text></a>
    <text x="${width-46}" y="710" text-anchor="end" font-size="12" fill="#556176">Each lab uses its own test set and scale.</text>
  </svg>`;
}

export function lossChartsPage(main, id) {
  const series = lossSeries[id];
  const statuses = statusLabels(series);
  const table = series.rows.map(([month,,value,name,type])=>`<tr><td>${formatMonth(month)}</td><td>${esc(name)}</td>
    <td>${value.toFixed(series.decimals)}</td><td>${statuses[type]}</td></tr>`).join('');
  main.innerHTML = `<div class="breadcrumb"><a href="#/charts/LLM">LLM Model Timeline</a><span>/</span><span>Pretraining Loss</span></div>
    <header class="hero loss-hero"><h1>${lossPageTitle(id)}</h1>${llmChartLinks(id)}</header>
    <figure class="chartbox loss-figure" aria-label="${series.name} pretraining loss">
      <div class="loss-tools">
        ${external(series.source,'Original research')}
        <button class="source-btn" type="button" id="loss-download">Download SVG</button>
      </div>
      <p class="loss-scroll-hint">Scroll horizontally to see the full chart.</p>
      <div class="loss-scroll" tabindex="0" aria-label="Scrollable loss chart">${drawLossChart(series)}</div>
      <p class="timeline-export-status" role="alert" hidden></p>
      <figcaption class="loss-caption"><p>${esc(series.notes)}</p></figcaption>
      <details class="data-table timeline-data"><summary>Data for ${series.rows.length} checkpoints</summary>
        <div class="timeline-table"><table><thead><tr><th>Date in source</th><th>Model</th><th>Loss</th><th>Series</th></tr></thead><tbody>${table}</tbody></table></div>
      </details>
    </figure>`;
  const button = main.querySelector('#loss-download');
  const message = main.querySelector('[role="alert"]');
  const svg = main.querySelector('.loss-svg');
  button.onclick = async()=>{
    button.disabled = true;
    message.hidden = true;
    try {
      await exportPlot(svg,id+'-pretraining-loss');
    } catch {
      message.textContent = 'The SVG could not be downloaded. Try again.';
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}
