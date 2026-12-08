import {tracks, esc, topic, external, symbol} from './shared.js';

function makeChart(track, entries) {
  const width=1060, height=295, left=77, right=120, top=33, bottom=242;
  const data=entries.map(item=>({...item.model,id:item.id,date:item.date,time:Date.parse(item.date+'-01T00:00:00Z')}));
  const first=new Date(Math.min(...data.map(p=>p.time))).getUTCFullYear();
  const last=new Date(Math.max(...data.map(p=>p.time))).getUTCFullYear();
  const start=Date.UTC(first,0), end=Date.UTC(last+1,0);
  const logs=data.map(p=>Math.log10(p.parametersB));
  const lower=Math.floor((Math.min(...logs)-.12)*2)/2;
  const upper=Math.ceil((Math.max(...logs)+.12)*2)/2;
  const x=time=>left+(time-start)/(end-start)*(width-left-right);
  const y=value=>bottom-(Math.log10(value)-lower)/(upper-lower)*(bottom-top);
  const color=tracks[track].color;
  const markup=[];
  for(let power=Math.floor(lower);power<=Math.ceil(upper);power++){
    for(const factor of (upper-lower>3?[1]:[1,2,5])){
      const value=factor*10**power, yy=y(value);
      if(yy<top || yy>bottom)continue;
      markup.push(`<line x1="${left}" x2="${width-25}" y1="${yy}" y2="${yy}" stroke="#d2d9ce" stroke-dasharray="3 5"/><text x="${left-10}" y="${yy+4}" text-anchor="end" fill="#586760">${Number(value.toPrecision(3))} B</text>`);
    }
  }
  markup.push(`<path d="M${left} ${top}V${bottom}H${width-25}" fill="none" stroke="#9eada0"/>`);
  for(let year=first;year<=last;year+=Math.max(1,Math.ceil((last-first+1)/12))){
    const xx=x(Date.UTC(year,0));
    markup.push(`<path d="M${xx} ${bottom}v5" stroke="#9eada0"/><text x="${xx}" y="${bottom+21}" fill="#586760" text-anchor="middle">${year}</text>`);
  }
  const placements=data.map(p=>({p,px:x(p.time),py:y(p.parametersB)}));
  const used=placements.map(({px,py})=>({x:px-10,y:py-10,w:20,h:20}));
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '600 15px system-ui, sans-serif';
  function overlap(a,b){return a.x<b.x+b.w && b.x<a.x+a.w && a.y<b.y+b.h && b.y<a.y+a.h;}
  for(const {p,px,py} of placements){
    const w=Math.ceil(measure.measureText(p.name).width)+8;
    const options=[
      [12,-10], [12,23], [-w-6,-10], [-w-6,23],
      [12,-30], [-w-6,41], [12,42], [-w-6,-31],
      [-w/2,-18], [-w/2,30], [12,-42], [28,36], [28,55], [12,82], [12,108]
    ];
    const [dx,dy]=options.find(([dx,dy])=>{
      const box={x:px+dx,y:py+dy-14,w,h:18};
      return box.x>=left&&box.x+box.w<width-7&&box.y>=2&&box.y+box.h<bottom&&!used.some(b=>overlap(box,b));
    })||options[0];
    const labelX = px+dx, labelY = py+dy;
    used.push({x:labelX,y:labelY-14,w,h:18});
    const leader = Math.abs(dy)>29
      ? `<line x1="${px}" y1="${py}" x2="${dx < 0 ? labelX+w-8 : labelX}" y2="${labelY-6}" stroke="${color}" stroke-opacity=".45"/>`
      : '';
    markup.push(`<a href="${topic(p.id)}" aria-label="${esc(p.name)}, ${p.parametersB} B, ${p.date}"><title>${esc(p.name)} · ${p.date} · ${p.parametersB} B</title>
      ${leader}<g transform="translate(${px} ${py})"><circle r="10" fill="${color}" opacity=".14"/>${symbol(track,5,color)}</g>
      <text x="${labelX}" y="${labelY}" font-size="15" fill="#263830" font-weight="600" stroke="#fdfdf8" stroke-width="3" paint-order="stroke">${esc(p.name)}</text></a>`);
  }
  return `<svg class="chart-svg" id="plot-${track}" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="group" aria-label="${track} paper dates and total parameters on a logarithmic scale" font-family="system-ui,sans-serif" font-size="13"><title>${track} · Total Parameters (billions, log scale)</title><rect width="100%" height="100%" fill="#fdfdf8"/>${markup.join('')}<text x="${width-25}" y="${bottom+32}" text-anchor="end" fill="#586760">Paper release date</text></svg>`;
}

export function chartsPage(main,entries) {
  const measured=entries.filter(n=>n.model);
  const names=['LLM','VLM','VLA'];
  main.innerHTML=`<header class="hero"><div><h1>Model Timelines</h1><p>Track model size by the month each paper first appeared. Select a point to open its entry.</p></div></header>
  <div class="chart-index" aria-label="Jump to a chart">${names.map(t=>`<button class="source-btn" data-jump="${t}">${t} · ${tracks[t].name}</button>`).join('')}</div>
  ${names.map(track=>{
    const items=measured.filter(x=>x.track===track);
    const rows=items.map(n=>{
      const m=n.model, s=n.sources[m.source];
      return `<tr><td>${n.date}</td><td><a href="${topic(n.id)}">${esc(m.name)}</a></td><td>${m.parametersB} B</td><td>${esc(m.note)} ${external(s.pdf || s.url,s.pdf?'Paper':'Source','textlink')}</td></tr>`;
    }).join('');
    return `<section class="chartbox" id="chart-${track}"><div class="chart-head"><div><h2>${track} · ${tracks[track].name}</h2><small>Total parameters (billions, log₁₀)</small></div><button class="source-btn" data-export="${track}">Download SVG</button></div>
      ${items.length?`<div class="chart-scroll">${makeChart(track,items)}</div>`:'<p class="empty">No entries in this track report a total parameter count.</p>'}
      <p class="chartnote">Each point represents a specific model variant. B denotes billions of parameters. Each chart uses its own scale.</p>
      <details class="data-table"><summary>Data and sources for ${items.length} models</summary><table><thead><tr><th>Paper date</th><th>Model variant</th><th>Total parameters</th><th>Counting method and source</th></tr></thead><tbody>${rows}</tbody></table></details></section>`;
  }).join('')}`;
  main.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>document.getElementById('chart-'+b.dataset.jump).scrollIntoView({block:'start'}));
  main.querySelectorAll('[data-export]').forEach(b=>b.onclick=()=>{
    const svg=document.getElementById('plot-'+b.dataset.export)?.cloneNode(true);
    if(!svg)return;
    const label=document.createElementNS('http://www.w3.org/2000/svg','text');
    label.setAttribute('x','17');label.setAttribute('y','21');
    label.setAttribute('fill','#263830');
    label.textContent=b.dataset.export+' · Total Parameters (billions, log scale)';
    svg.append(label);
    svg.querySelectorAll('a').forEach(link=>link.setAttribute('href',new URL(link.getAttribute('href'),location.href).href));
    const file=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
    const anchor=document.createElement('a');
    anchor.href=file;anchor.download='model-atlas-'+b.dataset.export+'.svg';anchor.click();
    setTimeout(()=>URL.revokeObjectURL(file),10000);
  });
}
