import {llmChartLinks} from './loss-charts.js';
import {esc, external, exportPlot, topic} from './shared.js';

const dateLabel = new Intl.DateTimeFormat('en', {dateStyle:'medium', timeZone:'UTC'});
const day = 86400000;

function drawChart(groups) {
  const width = 1230, left = 110, right = 978, top = 102;
  const rowHeight = 27, padding = 13;
  const dates = groups.flatMap(([, releases])=>releases.map(release=>Date.parse(release.date)));
  const first = Math.min(...dates), last = Math.max(...dates);
  const start = first-42*day, end = last+31*day;
  const x = time => left+(right-left)*(time-start)/(end-start);
  const firstYear = new Date(first).getUTCFullYear();
  const lastYear = new Date(last).getUTCFullYear();
  const bottom = top+groups.reduce((sum,[, releases])=>sum+releases.length*rowHeight+2*padding,0);
  const height = bottom+75;
  const blue = '#315e9e';

  let bandTop = top;
  const bands = groups.map(([generation,releases],index)=>{
    const bandHeight = releases.length*rowHeight+2*padding;
    const fill = index%2===0 ? '#f0f4f8' : '#f8f9f9';
    const points = releases.map((release,i)=>{
      const px = x(Date.parse(release.date));
      const py = bandTop+padding+rowHeight*(i+.5);
      const size = release.parametersB ? `${release.parametersB} B` : '';
      const label = [release.name,dateLabel.format(new Date(release.date)),size].filter(Boolean).join(' · ');
      return `<a class="gemini-release" href="${esc(release.href)}" ${release.parametersB?'':'target="_blank" rel="noopener noreferrer"'} aria-label="${esc(label)}">
        <title>${esc(label)}</title>
        <circle class="gemini-ring" cx="${px}" cy="${py}" r="9" fill="none" stroke="${blue}" opacity="0"/>
        <circle cx="${px}" cy="${py}" r="4.5" fill="${blue}"/>
        <path d="M${px+6} ${py}h12" stroke="#93acca"/>
        <text x="${px+23}" y="${py+5}" font-size="15" font-weight="650" fill="#233649">${esc(release.name)}${size ? `<tspan dx="10" fill="${blue}" font-size="13" font-weight="550">${size}</tspan>` : ''}</text>
      </a>`;
    }).join('');
    const band = {
      background: `<rect x="${left}" y="${bandTop}" width="${width-left-35}" height="${bandHeight}" fill="${fill}"/>`,
      labels: `<text x="${left-19}" y="${bandTop+bandHeight/2+5}" text-anchor="end" font-size="15" font-weight="600" fill="#3f5971">${esc(generation)}</text>${points}`
    };
    bandTop += bandHeight;
    return band;
  });
  const years = Array.from({length:lastYear-firstYear+1},(_,i)=>{
    const year = firstYear+i;
    const px = i ? x(Date.UTC(year,0,1)) : left;
    return `<path d="M${px} ${top}V${bottom+6}" stroke="${i?'#d3deea':'#8197ab'}"/>
      <text x="${px}" y="${bottom+26}" text-anchor="${i?'middle':'start'}">${year}</text>`;
  }).join('');

  return `<svg class="loss-svg" id="plot-gemini" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"
    xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Gemini releases by generation and date" font-family="system-ui,sans-serif">
    <title>Gemini Model Timeline</title>
    <rect width="${width}" height="${height}" fill="#fdfdf9"/>
    <image class="brand-mark" x="${width-76}" y="26" width="32" height="32" href="./timeline-logos/google-color.svg" aria-hidden="true"/>
    <text x="${left}" y="46" font-family="Georgia,serif" font-size="30" font-weight="600" fill="#20372e">Google DeepMind</text>
    <text x="${left}" y="71" font-size="13" fill="#53685d">Selected Gemini model announcements and public releases</text>
    ${bands.map(band=>band.background).join('')}
    <g font-family="ui-monospace,monospace" font-size="12" fill="#51635b">${years}</g>
    <path d="M${left} ${bottom}H${width-35}" stroke="#8197ab"/>
    <text x="${(top+bottom)/-2}" y="30" transform="rotate(-90)" text-anchor="middle" font-size="13" fill="#435951">Model generation</text>
    ${bands.map(band=>band.labels).join('')}
    <text x="${(left+right)/2}" y="${bottom+53}" text-anchor="middle" font-size="13" fill="#435951">Announcement or public release date</text>
  </svg>`;
}

export function geminiChartPage(main, entry, models) {
  const generations = Object.entries(entry.releaseHistory)
    .sort(([a],[b])=>b.localeCompare(a, 'en', {numeric:true}))
    .map(([generation,releases])=>[
      generation,
      releases.map(release=>{
        const source = entry.sources[release.source];
        const model = models.find(model=>model.name===release.name);
        return {...release, source, parametersB:model?.parametersB,
          href:model ? '#/models/LLM/'+model.id : release.announcement || source.url};
      }).sort((a,b)=>a.date.localeCompare(b.date))
    ]);
  const releases = generations.flatMap(([,group])=>group).sort((a,b)=>a.date.localeCompare(b.date));
  const rows = releases.map(release=>`<tr><td><time datetime="${release.date}">${dateLabel.format(new Date(release.date))}</time></td>
    <td>${esc(release.name)}</td><td>${release.parametersB ? release.parametersB+' B' : 'Undisclosed'}</td>
    <td>${release.announcement ? external(release.announcement,'Announcement','textlink') : ''}
      ${external(release.source.url,release.source.title,'textlink')}
      ${release.source.pdf ? external(release.source.pdf,'Read PDF','textlink') : ''}</td></tr>`).join('');
  main.innerHTML = `<div class="breadcrumb"><a href="#/charts/LLM">LLM Model Timeline</a><span>/</span><span>Gemini</span></div>
    <header class="hero loss-hero"><h1>Gemini Model Timeline</h1>${llmChartLinks('gemini')}</header>
    <figure class="chartbox loss-figure" aria-label="Gemini model timeline">
      <div class="loss-tools">
        <a class="source-btn" href="${topic(entry.id)}">Read release history</a>
        <button class="source-btn" type="button" id="gemini-download">Download SVG</button>
      </div>
      <p class="loss-scroll-hint">Scroll horizontally to see the full chart.</p>
      <div class="loss-scroll" tabindex="0" aria-label="Scrollable Gemini model timeline">${drawChart(generations)}</div>
      <p class="timeline-export-status" role="alert" hidden></p>
      <details class="data-table timeline-data"><summary>Data and sources for ${releases.length} models</summary>
        <div class="timeline-table"><table><thead><tr><th>Date</th><th>Model</th><th>Total parameters</th><th>Sources</th></tr></thead><tbody>${rows}</tbody></table></div>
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
