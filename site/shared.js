export const tracks = {
  LLM: {name:'Language Models', color:'#28634e', detail:'Attention, sparse experts, and reasoning'},
  VLM: {name:'Vision-Language Models', color:'#3766a0', detail:'Image representations and text generation'},
  VLA: {name:'Vision-Language-Action Models', color:'#ac5b2c', detail:'From visual instructions to robot actions'},
  Agent: {name:'Agent Applications', color:'#865187', detail:'Planning, memory, tools, and evaluation'}
};

export function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}

export function marker(track) {
  return `<span class="track" data-track="${track}" style="--track:${tracks[track].color}"><i></i>${track}</span>`;
}

export function symbol(track, r, color) {
  if (track === 'VLM') return `<rect x="${-r}" y="${-r}" width="${2*r}" height="${2*r}" rx="1" fill="${color}"/>`;
  if (track === 'VLA') return `<path d="M0 ${-r*1.3} L${r*1.3} 0 0 ${r*1.3} ${-r*1.3} 0Z" fill="${color}"/>`;
  if (track === 'Agent') return `<path d="M0 ${-r*1.3} L${r*1.22} ${r} ${-r*1.22} ${r}Z" fill="${color}"/>`;
  return `<circle r="${r}" fill="${color}"/>`;
}

export function topic(id) { return '#/entry/' + encodeURIComponent(id); }
export function external(url, label, className = 'source-btn') {
  return `<a class="${className}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
}
