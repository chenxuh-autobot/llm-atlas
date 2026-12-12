import {llmChartLinks} from './loss-charts.js';
import {esc, external, exportPlot, topic} from './shared.js';

const formatDate = date => new Date(date).toLocaleDateString('en',{dateStyle:'medium',timeZone:'UTC'});
const formatScore = new Intl.NumberFormat('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const integer = new Intl.NumberFormat('en-US');
const day = 86400000;
const blue = '#315e9e';
const lightBlue = '#92aac9';

function drawPoint(point, rail, width) {
  const {x,y,low,high,release,labelY} = point;
  const rating = formatScore.format(release.arena.rating);
  const confidence = [release.arena.lower,release.arena.upper].map(n=>formatScore.format(n)).join('–');
  const label = `${release.arena.model} · ${formatDate(release.date)} · ${rating} · 95% CI ${confidence}`;
  const hasCallout = labelY!==undefined;
  const nameX = hasCallout ? rail : x+19;
  const nameY = (hasCallout ? labelY : y)+5;
  return `<a class="gemini-release" href="${esc(release.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}">
    <title>${esc(label)}</title>
    <path d="${hasCallout ? `M${x+5} ${y}H${rail-24}L${rail-8} ${labelY}` : `M${x+6} ${y}h9`}" fill="none" stroke="${lightBlue}"/>
    <path d="M${x} ${high}V${low} M${x-4} ${high}h8 M${x-4} ${low}h8" fill="none" stroke="${blue}" stroke-width="1.15"/>
    <circle class="gemini-ring" cx="${x}" cy="${y}" r="9" fill="none" stroke="${blue}" opacity="0"/>
    <circle cx="${x}" cy="${y}" r="4.5" fill="${blue}" stroke="#ffffff" stroke-width="1"/>
    <text class="gemini-model-label" x="${nameX}" y="${nameY}" font-size="15" font-weight="650" fill="#233649">${esc(release.label)}${hasCallout?'':`<tspan dx="8" font-size="13" fill="${blue}">${rating}</tspan>`}</text>
    <text class="point-date" x="${hasCallout?width-124:nameX}" y="${hasCallout?nameY:nameY+16}" text-anchor="${hasCallout?'end':'start'}" font-size="12" font-family="ui-monospace,monospace" fill="#536175">${release.date.slice(0,7)}</text>
    ${hasCallout?`<text x="${width-40}" y="${nameY}" text-anchor="end" fill="${blue}" font-size="13" font-family="ui-monospace,monospace">${rating}</text>`:''}
  </a>`;
}

function drawChart(releases, benchmark) {
  const width = 1230, height = 725;
  const left = 110, right = 806, top = 121, bottom = 618, rail = 841;
  const first = Date.parse(releases[0].date), last = Date.parse(releases.at(-1).date);
  const start = first-35*day, end = last+19*day;
  const x = time => left+(time-start)/(end-start)*(right-left);
  const lower = Math.floor(Math.min(...releases.map(r=>r.arena.lower))/50)*50;
  const upper = Math.ceil(Math.max(...releases.map(r=>r.arena.upper))/50)*50;
  const y = score => bottom-(score-lower)/(upper-lower)*(bottom-top);
  const points = releases.map(release=>({
    release, x:x(Date.parse(release.date)), y:y(release.arena.rating),
    low:y(release.arena.lower), high:y(release.arena.upper)
  }));
  const crowded = points.filter(p=>p.x>left+(right-left)*.54).sort((a,b)=>a.y-b.y);
  let nextLabel = top;
  for (const point of crowded) {
    point.labelY = Math.max(point.y,nextLabel);
    nextLabel = point.labelY+26;
  }
  let best = -Infinity;
  const highs = points.filter(({release})=>{
    if(release.arena.rating<=best) return false;
    best = release.arena.rating;
    return true;
  });
  const curve = highs.map(p=>`${p.x},${p.y}`).join(' ');
  const horizontal = Array.from({length:(upper-lower)/50+1},(_,i)=>{
    const score = lower+i*50, py = y(score);
    return `<path d="M${left} ${py}H${right}" stroke="#dfe7ec" stroke-dasharray="3 5"/>
      <text x="${left-14}" y="${py+4}" text-anchor="end">${integer.format(score)}</text>`;
  }).join('');
  const firstYear = new Date(start).getUTCFullYear();
  const lastYear = new Date(last).getUTCFullYear();
  const vertical = Array.from({length:lastYear-firstYear+1},(_,i)=>{
    const year = firstYear+i;
    const px = i ? x(Date.UTC(year,0,1)) : left;
    return `<path d="M${px} ${top}V${bottom}" stroke="#e5ebee"/>
      <text class="gemini-year-label" x="${px}" y="${bottom+25}" text-anchor="${i?'middle':'end'}">${year}</text>`;
  }).join('');

  return `<svg class="loss-svg" id="plot-gemini" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"
    xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Gemini Text Arena scores by model release date" font-family="system-ui,sans-serif">
    <title>Gemini releases · Text Arena scores</title>
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <image class="brand-mark" x="${width-76}" y="26" width="32" height="32" href="./timeline-logos/google-color.svg" aria-hidden="true"/>
    <text x="${left}" y="46" font-family="Georgia,serif" font-size="30" font-weight="600" fill="#151f31">Text Arena score</text>
    <text x="${left}" y="71" font-size="13" fill="#556176">Google DeepMind · Style-controlled overall ratings · ${formatDate(benchmark.snapshot)} snapshot</text>
    <g font-size="12" fill="#556176">
      <path d="M${left} 98h25" stroke="${blue}" stroke-width="2"/>
      <text x="${left+33}" y="102">New highs among shown releases</text>
      <path d="M${left+250} 92v12 m-4 -12h8 m-8 12h8" stroke="${blue}" fill="none"/>
      <text x="${left+262}" y="102">95% confidence interval</text>
    </g>
    <g font-family="ui-monospace,monospace" font-size="12" fill="#556176">${horizontal}${vertical}</g>
    <path d="M${left} ${top}V${bottom}H${right}" stroke="#8197ab" fill="none"/>
    <text x="${(top+bottom)/-2}" y="31" transform="rotate(-90)" text-anchor="middle" font-size="13" fill="#556176">Text Arena score</text>
    <polyline points="${curve}" fill="none" stroke="${blue}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".66"/>
    ${points.map(point=>drawPoint(point,rail,width)).join('')}
    <text x="${(left+right)/2}" y="${bottom+52}" text-anchor="middle" font-size="13" fill="#556176">Tested version’s public release date</text>
    <path d="M${left} 683H${width-40}" stroke="#dfe7ec"/>
    <a href="${esc(benchmark.url)}" target="_blank" rel="noopener noreferrer"><text x="${left}" y="705" fill="#556176" font-size="12">Source · Arena Leaderboard Dataset (CC BY 4.0)</text></a>
    <text x="${width-40}" y="705" text-anchor="end" fill="#556176" font-size="12">Pairwise human preference · Higher is better</text>
  </svg>`;
}

export function geminiChartPage(main, entry, models) {
  const benchmark = entry.arenaBenchmark;
  const releases = Object.values(entry.releaseHistory).flat().map(release=>{
    const source = entry.sources[release.source];
    const model = models.find(model=>model.name===release.name);
    const arena = benchmark.scores[release.name];
    return {...release, source, parametersB:model?.parametersB, modelId:model?.id, arena,
      date:arena?.date || release.date,
      label:release.name==='Gemini 1.0 Pro' ? 'Gemini 1.0 Pro (Dev API)' : arena?.model,
      href:arena?.dateUrl || release.announcement || source.url};
  }).sort((a,b)=>a.date.localeCompare(b.date) || (b.arena?.rating ?? 0)-(a.arena?.rating ?? 0));
  const scored = releases.filter(release=>release.arena);
  const rows = releases.map(release=>{
    const rating = release.arena;
    const name = release.modelId
      ? `<a href="#/models/LLM/${esc(release.modelId)}">${esc(release.name)}</a>`
      : esc(release.name);
    return `<tr><td><time datetime="${release.date}">${formatDate(release.date)}</time></td>
      <td>${name}${rating && rating.model!==release.name ? `<br><small>${esc(rating.model)}</small>` : ''}</td>
      <td>${rating ? `${formatScore.format(rating.rating)}<br><small>${formatScore.format(rating.lower)}–${formatScore.format(rating.upper)} CI · ${integer.format(rating.votes)} votes</small>` : 'No score in snapshot'}</td>
      <td>${release.parametersB ? release.parametersB+' B' : 'Undisclosed'}</td>
      <td>${rating?.dateUrl ? external(rating.dateUrl,'Version release','textlink') : release.announcement ? external(release.announcement,'Announcement','textlink') : ''}
        ${external(release.source.url,release.source.title,'textlink')}
        ${release.source.pdf ? external(release.source.pdf,'Read PDF','textlink') : ''}</td></tr>`;
  }).join('');
  main.innerHTML = `<div class="breadcrumb"><a href="#/charts/LLM">LLM Model Timeline</a><span>/</span><span>Gemini</span></div>
    <header class="hero loss-hero"><h1>Gemini Model Timeline</h1>${llmChartLinks('gemini')}</header>
    <figure class="chartbox loss-figure" aria-label="Gemini model timeline">
      <div class="loss-tools">
        <a class="source-btn" href="${topic(entry.id)}">Read release history</a>
        <button class="source-btn" type="button" id="gemini-download">Download SVG</button>
      </div>
      <p class="loss-scroll-hint">Scroll horizontally to see the full chart.</p>
      <div class="loss-scroll" tabindex="0" aria-label="Scrollable Gemini model timeline">${drawChart(scored,benchmark)}</div>
      <p class="timeline-export-status" role="alert" hidden></p>
      <figcaption class="loss-caption"><p>Arena estimates human preference from pairwise text responses to live prompts. All points use the same overall, style-controlled snapshot and retain Arena’s tested model versions and reasoning settings. ${external(benchmark.method,'Evaluation method','textlink')}</p></figcaption>
      <details class="data-table timeline-data"><summary>Data and sources for ${releases.length} models</summary>
        <div class="timeline-table"><table><thead><tr><th>Release date</th><th>Model</th><th>Arena rating</th><th>Total parameters</th><th>Sources</th></tr></thead><tbody>${rows}</tbody></table></div>
      </details>
    </figure>`;
  const button = main.querySelector('#gemini-download');
  const message = main.querySelector('[role="alert"]');
  const svg = main.querySelector('#plot-gemini');
  button.onclick = async()=>{
    button.disabled = true;
    message.hidden = true;
    try {
      await exportPlot(svg,'gemini-timeline');
    } catch {
      message.textContent = 'The SVG could not be downloaded. Try again.';
      message.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}
