import {tracks, esc, topic, symbol} from './shared.js';

// The overview is a curated reading map. Links always come from the entries.
const overview = {
  moe:[100,49], ffn:[302,104], switch:[503,49], mixtral:[778,49],
  transformer:[95,183], gpt3:[456,172], react:[803,170], rag:[660,104],
  clip:[276,251], pali:[490,259], paligemma:[716,255],
  rt1:[192,351], rt2:[568,351], pi0:[818,350]
};
const shortNames = {moe:'稀疏 MoE',ffn:'前馈网络',switch:'Switch Transformer', mixtral:'Mixtral', 'speculative-decoding':'推测解码'};

function trackLayout(items) {
  const ids = new Set(items.map(x => x.id));
  const ranks = new Map();
  const byId = new Map(items.map(x => [x.id,x]));
  function rank(id) {
    if (!ranks.has(id)) {
      const deps = byId.get(id).prereqs.filter(p => ids.has(p));
      ranks.set(id, deps.length ? 1 + Math.max(...deps.map(rank)) : 0);
    }
    return ranks.get(id);
  }
  const columns = [];
  for (const item of items) (columns[rank(item.id)] ??= []).push(item);
  const width = Math.max(930,columns.length * 173);
  const height = Math.max(408,Math.max(...columns.map(c => c.length)) * 86 + 45);
  const positions = {};
  columns.forEach((column,i) => column.forEach((entry,j) => {
    const x = columns.length === 1 ? width/2 : 96 + i*(width-192)/(columns.length-1);
    positions[entry.id] = [x, (j+1)*(height-40)/(column.length+1)];
  }));
  return {positions,width,height};
}

function links(entries, positions, folded) {
  const result = [];
  const byId = new Map(entries.map(x => [x.id,x]));
  for (const id of Object.keys(positions)) {
    const ancestors = new Map();
    function collect(parent,through) {
      if (positions[parent]) {
        ancestors.set(parent, (ancestors.get(parent) ?? true) && through);
      } else if (folded) {
        byId.get(parent)?.prereqs.forEach(p => collect(p,true));
      }
    }
    byId.get(id).prereqs.forEach(p => collect(p,false));
    for (const [parent, indirect] of ancestors) {
      result.push({parent,id,indirect});
    }
  }
  return result;
}

export function renderGraph(container, entries, track) {
  const byId = new Map(entries.map(x => [x.id,x]));
  const full = track === 'all';
  const layout = full ? {positions:Object.fromEntries(Object.entries(overview).filter(([id])=>byId.has(id))),width:930,height:411}
                      : trackLayout(entries.filter(x=>x.track===track));
  const {positions,width,height} = layout;
  const edges = links(entries,positions,full).map(({parent,id,indirect}) => {
    const [x1,y1] = positions[parent], [x2,y2] = positions[id];
    const color = tracks[byId.get(id).track].color;
    // Leave the labels below the markers unobstructed when paths diverge.
    const span = (x2-x1)*.49;
    return `<path d="M${x1},${y1} C${x1+span},${y1} ${x2-span},${y2} ${x2},${y2}" fill="none" stroke="${color}" stroke-width="1.55" opacity=".56" ${indirect?'stroke-dasharray="4 4"':''}/>`;
  }).join('');
  const nodes = Object.entries(positions).map(([id,[x,y]])=>{
    const item = byId.get(id), color = tracks[item.track].color, core = id==='transformer';
    return `<a href="${topic(id)}" class="node" aria-label="${esc(item.title)}，${item.date}，打开条目"><g transform="translate(${x} ${y})">
      <title>${esc(item.title+' · '+item.subtitle)}</title>
      <rect x="-48" y="-18" width="96" height="62" fill="transparent"/>
      ${core?`<circle r="24" fill="#e6ede0" stroke="${color}" stroke-opacity=".22"/><circle r="31" fill="none" stroke="${color}" stroke-opacity=".17" stroke-dasharray="2 5"/>`:''}
      <circle class="halo" r="${core?17:12}" fill="${color}" opacity=".13"/>
      <circle r="${core?12:8.5}" fill="#f6f7ef" stroke="${color}" stroke-opacity=".65"/>
      ${symbol(item.track,core?7:4.8,color)}
      <text text-anchor="middle" y="${core?41:28}" class="node-title">${esc(shortNames[id]||item.title)}</text>
      <text text-anchor="middle" y="${core?57:44}" class="node-date">${item.date.replace('-','.')}</text>
    </g></a>`;
  }).join('');
  container.innerHTML = `<div class="graph-scroll" tabindex="0" aria-label="可滚动的知识网络"><svg class="canvas-svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="由左至右的先修知识网络">${edges}${nodes}</svg></div>
    <div class="graph-tools"><button type="button" data-zoom="out" aria-label="缩小">−</button><button type="button" data-zoom="in" aria-label="放大">+</button><button type="button" data-zoom="fit">全图</button></div>`;
  const viewport = container.querySelector('.graph-scroll'), svg = viewport.firstElementChild;
  let zoom = 1, fit = false;
  function scale() {
    const base = fit ? viewport.clientWidth : Math.max(viewport.clientWidth, full?750:width*.87);
    svg.style.width = Math.round(base*zoom)+'px';
    const fitHeight = fit || (full && viewport.clientWidth >= 750);
    const baseHeight = fitHeight ? viewport.clientHeight : Math.max(viewport.clientHeight,base*height/width);
    svg.style.height = Math.max(viewport.clientHeight,Math.round(baseHeight*zoom))+'px';
  }
  container.querySelectorAll('[data-zoom]').forEach(button=>button.onclick=()=>{
    const action = button.dataset.zoom;
    if(action==='fit'){fit=true;zoom=1;} else {zoom=Math.min(3,Math.max(.5,zoom*(action==='in'?1.25:.8)));}
    scale();
  });
  let start;
  viewport.onpointerdown = e=>{
    if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('a'))return;
    start=[e.clientX,e.clientY,viewport.scrollLeft,viewport.scrollTop];
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove = e=>{
    if(start){viewport.scrollLeft=start[2]+start[0]-e.clientX;viewport.scrollTop=start[3]+start[1]-e.clientY;}
  };
  viewport.onpointerup=viewport.onpointercancel=()=>{start=null;};
  const resize = new ResizeObserver(scale);
  resize.observe(viewport);
  scale();
  return ()=>resize.disconnect();
}
