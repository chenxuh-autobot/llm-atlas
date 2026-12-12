import {mapDownloads} from './share.js';
import {locate} from './discovery.js';
import {tracks, esc, symbol} from './shared.js';
import {Graph, layout} from './vendor/dagre/dagre.esm.js';

// Layout uses the same prerequisite relations as the entry pages.
const overview = [
  'moe', 'ffn', 'switch', 'mixtral', 'transformer', 'gpt3', 'rag', 'react',
  'vit', 'clip', 'pali', 'paligemma', 'rt1', 'rt2', 'pi0', 'droid', 'dinov2',
  'world-models', 'learned-dynamics', 'mpc', 'planet', 'dreamer', 'muzero', 'rap', 'dino-wm', 'v-jepa-2'
];
const shortNames = {
  moe:'Sparse MoE', ffn:'Feed-Forward Network', mixtral:'Mixtral',
  rnn:'Recurrent Networks (RNNs)', bptt:'BPTT', gru:'GRU',
  'recurrent-gradients':'Vanishing / Exploding Gradients', 'lstm-forget-gate':'LSTM Forget Gate',
  'rnn-to-transformer':'RNN → Transformer',
  vqa:'VQA', vit:'Vision Transformer (ViT)',
  'bottom-up-attention':'Bottom-Up Attention', 'visual-cot':'Visual CoT'
};
const cardHeight = 54;

function readingGraph(entries, track, allLinks, byId) {
  const full = track === 'all';
  const visible = full ? overview.filter(id => byId.has(id))
                       : entries.filter(item => item.track === track).map(item => item.id).sort();
  const graph = new Graph().setGraph({
    rankdir:'LR', align:'DR', nodesep:66, ranksep:92, edgesep:28, marginx:30, marginy:38
  });
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = '600 17px ' + getComputedStyle(document.documentElement).getPropertyValue('--serif');
  for (const id of visible) {
    const item = byId.get(id);
    const name = shortNames[id] || item.title;
    const width = Math.max(100, Math.ceil(measure.measureText(name).width) + 46);
    graph.setNode(id, {item, name, width, height:cardHeight});
  }
  for (const id of visible) {
    // Stop at the closest visible ancestors on each path through folded entries.
    const visited = new Set();
    function connect(parent, indirect) {
      if (graph.hasNode(parent)) {
        const previous = graph.edge(parent, id);
        graph.setEdge(parent, id, {indirect:indirect && (previous?.indirect ?? true)});
      } else if (byId.has(parent) && !visited.has(parent)) {
        visited.add(parent);
        byId.get(parent).prereqs.forEach(p => connect(p, true));
      }
    }
    byId.get(id).prereqs.forEach(parent => connect(parent, false));
  }
  // Keep every reachable topic on the main paths; optional shortcut edges can
  // span many ranks and compete for space with adjacent steps.
  if (!allLinks) {
    const ancestors = new Map();
    function parentsOf(id) {
      if (!ancestors.has(id)) {
        const result = new Set();
        for (const parent of graph.predecessors(id)) {
          result.add(parent);
          for (const ancestor of parentsOf(parent)) result.add(ancestor);
        }
        ancestors.set(id, result);
      }
      return ancestors.get(id);
    }
    visible.forEach(parentsOf);
    const shortcuts = graph.edges().filter(({v,w}) =>
      graph.predecessors(w).some(parent => parent !== v && parentsOf(parent).has(v))
    );
    for (const edge of shortcuts) graph.removeEdge(edge);
  }
  layout(graph);
  return graph;
}

// Dagre reserves lanes at intermediate ranks. Route the diagonal portions
// only in the clear space between columns, keeping every label unobstructed.
function routeEdges(graph) {
  const columns = new Map();
  for (const id of graph.nodes()) {
    const {x, width} = graph.node(id);
    columns.set(x, Math.max(columns.get(x) || 0, width/2));
  }
  const ranks = [...columns.keys()].sort((a,b) => a-b);
  for (const edge of graph.edges()) {
    const source = graph.node(edge.v), target = graph.node(edge.w);
    const route = graph.edge(edge);
    const stops = [{x:source.x, y:source.y}];
    for (const x of ranks.filter(x => source.x < x && x < target.x)) {
      const next = route.points.findIndex(p => p.x >= x);
      const a = route.points[next-1], b = route.points[next];
      const y = a.y + (b.y-a.y)*(x-a.x)/(b.x-a.x);
      stops.push({x,y});
    }
    stops.push({x:target.x, y:target.y});
    route.stops = stops;
  }
  // Separate the arrowheads and fan the ports in the order of the next lanes.
  for (const id of graph.nodes()) {
    for (const incoming of [false,true]) {
      const edges = incoming ? graph.inEdges(id) : graph.outEdges(id);
      const lane = edge => graph.edge(edge).stops.at(incoming ? -2 : 1).y;
      edges.sort((a,b) => lane(a)-lane(b));
      const spread = Math.min(cardHeight-18, 12*(edges.length-1));
      edges.forEach((edge,index) => {
        const offset = edges.length === 1 ? 0 : spread*(index/(edges.length-1)-.5);
        graph.edge(edge).stops.at(incoming ? -1 : 0).y = graph.node(id).y + offset;
      });
    }
  }
  for (const edge of graph.edges()) {
    const source = graph.node(edge.v), target = graph.node(edge.w);
    const route = graph.edge(edge), stops = route.stops;
    let path = `M ${source.x+source.width/2} ${stops[0].y}`;
    for (let i=1; i<stops.length; i++) {
      const a=stops[i-1], b=stops[i];
      const left=a.x+columns.get(a.x)+10, right=b.x-columns.get(b.x)-10;
      const mid=(left+right)/2;
      path += ` H ${left} C ${mid} ${a.y} ${mid} ${b.y} ${right} ${b.y}`;
    }
    route.path = path + ` H ${target.x-target.width/2-1}`;
  }
}

export function renderGraph(container, entries, track, selected, byId, focusUrl=locate) {
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'link-toggle';
  toggle.setAttribute('aria-pressed','false');
  toggle.textContent = 'All Links';
  toggle.title = 'Include shortcuts between topics already connected by a longer path';
  let dispose;
  function draw() {
    dispose?.();
    const allLinks = toggle.getAttribute('aria-pressed') === 'true';
    dispose = drawGraph(container, readingGraph(entries, track, allLinks, byId), selected, focusUrl);
    const tools = container.querySelector('.graph-tools');
    const footer = container.parentElement.querySelector('.mapfoot');
    footer.querySelectorAll('.graph-tools,.map-export').forEach(el=>el.remove());
    if (tools) {
      tools.prepend(toggle);
      footer.append(tools,mapDownloads(container.querySelector('.canvas-svg'),track));
    }
  }
  toggle.onclick = () => {
    toggle.setAttribute('aria-pressed', String(toggle.getAttribute('aria-pressed') !== 'true'));
    draw();
    toggle.focus({preventScroll:true});
  };
  draw();
  return () => dispose();
}

function drawGraph(container, graph, selected, focusUrl) {
  routeEdges(graph);
  if (!graph.nodeCount()) {
    container.innerHTML = '<p class="empty">No entries in this view.</p>';
    return () => {};
  }
  const laneYs = graph.edges().flatMap(edge => graph.edge(edge).stops.map(p => p.y));
  const top = Math.min(0, ...laneYs.map(y => y-22));
  const width = graph.graph().width;
  const height = Math.max(graph.graph().height, ...laneYs.map(y => y+22)) - top;
  const arrows = Object.entries(tracks).map(([key, t]) =>
    `<marker id="to-${key}" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" refX="8.5" refY="5" orient="auto"><path d="M1 1 L9 5 L1 9Z" fill="${t.color}"/></marker>`
  ).join('');
  const edges = graph.edges().map(edge => {
    const {path, indirect} = graph.edge(edge);
    const t = graph.node(edge.w).item.track;
    return `<g class="edge" data-from="${edge.v}" data-to="${edge.w}" aria-hidden="true">
      <path class="edge-gap" d="${path}"/>
      <path class="edge-line" d="${path}" stroke="${tracks[t].color}" marker-end="url(#to-${t})" ${indirect?'stroke-dasharray="6 5"':''}/>
    </g>`;
  }).join('');
  const nodes = graph.nodes().map(id => {
    const {item, name, x, y, width} = graph.node(id);
    const color = tracks[item.track].color;
    return `<a href="${focusUrl(id)}" class="node ${id===selected?'selected':''}" data-id="${id}" aria-label="${esc(item.title)}, ${item.date}, focus on map">
      <title>${esc(item.title+' · '+item.subtitle)}</title>
      <g transform="translate(${x-width/2} ${y-cardHeight/2})">
        <rect class="node-card" width="${width}" height="${cardHeight}" rx="6" stroke="${color}"/>
        <g transform="translate(17 20)">${symbol(item.track,color)}</g>
        <text x="30" y="26" class="node-title">${esc(name)}</text>
        <text x="30" y="43" class="node-date">${item.date.replace('-','.')}</text>
      </g></a>`;
  }).join('');
  container.innerHTML = `<div class="graph-scroll" tabindex="0" aria-label="Pannable prerequisite map"><svg class="canvas-svg" viewBox="0 ${top} ${width} ${height}" role="group" aria-label="Prerequisite map, ordered from left to right"><defs>${arrows}</defs>${edges}${nodes}</svg></div>
    <div class="graph-tools"><button type="button" data-zoom="out" aria-label="Zoom out">−</button><button type="button" data-zoom="in" aria-label="Zoom in">+</button><button type="button" data-zoom="fit">Fit Map</button></div>`;
  const viewport = container.querySelector('.graph-scroll'), svg = viewport.firstElementChild;
  const lines = [...svg.querySelectorAll('.edge')], cards = [...svg.querySelectorAll('.node')];
  let active = null;
  function highlight(id) {
    if (id === active) return;
    active = id;
    const neighbors = new Set([id]);
    for (const line of lines) {
      const {from, to} = line.dataset;
      const incident = from === id || to === id;
      line.classList.toggle('incident', incident);
      if (incident) {neighbors.add(from); neighbors.add(to);}
    }
    for (const card of cards) card.classList.toggle('near', neighbors.has(card.dataset.id));
    svg.classList.toggle('reading-node', Boolean(id));
  }
  let hovered = null, focused = null;
  for (const card of cards) {
    card.onpointerenter = event => {
      if (event.pointerType !== 'touch') {hovered = card.dataset.id; highlight(hovered);}
    };
    card.onpointerleave = () => {hovered = null; highlight(focused);};
    card.onfocus = () => {focused = card.dataset.id; highlight(focused);};
    card.onblur = () => {focused = null; highlight(hovered);};
  }

  viewport.style.setProperty('--drawing-height', height + 'px');
  let zoom = null, fit = false;
  function scale() {
    const fitScale = Math.min(viewport.clientWidth/width, viewport.clientHeight/height);
    const factor = fit ? fitScale : (zoom ?? Math.max(.91, Math.min(1.05, fitScale)));
    svg.style.width = Math.round(width*factor)+'px';
    svg.style.height = Math.max(viewport.clientHeight, Math.round(height*factor))+'px';
    return factor;
  }
  container.querySelectorAll('[data-zoom]').forEach(button => button.onclick = () => {
    const current = scale(), action = button.dataset.zoom;
    const cx=(viewport.scrollLeft+viewport.clientWidth/2)/current;
    const cy=(viewport.scrollTop+viewport.clientHeight/2)/current;
    fit = action === 'fit';
    zoom = fit ? null : Math.max(.25, Math.min(3, current * (action === 'in' ? 1.25 : .8)));
    const factor=scale();
    viewport.scrollTo(cx*factor-viewport.clientWidth/2,cy*factor-viewport.clientHeight/2);
  });
  let start;
  viewport.onpointerdown = event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('a')) return;
    start = [event.clientX, event.clientY, viewport.scrollLeft, viewport.scrollTop];
    viewport.setPointerCapture(event.pointerId);
  };
  viewport.onpointermove = event => {
    if (start) {
      viewport.scrollLeft = start[2] + start[0] - event.clientX;
      viewport.scrollTop = start[3] + start[1] - event.clientY;
    }
  };
  viewport.onpointerup = viewport.onpointercancel = () => {start = null;};
  const resize = new ResizeObserver(scale);
  resize.observe(viewport);
  const factor=scale(), point=graph.node(selected);
  if(point)viewport.scrollTo(point.x*factor-viewport.clientWidth/2,(point.y-top)*factor-viewport.clientHeight/2);
  return () => resize.disconnect();
}
