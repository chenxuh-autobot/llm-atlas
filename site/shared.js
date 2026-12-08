export const tracks = {
  LLM: {name:'语言模型', color:'#28634e', detail:'从注意力到稀疏专家与推理'},
  VLM: {name:'视觉语言模型', color:'#3766a0', detail:'连接图像表示与语言生成'},
  VLA: {name:'视觉语言动作模型', color:'#ac5b2c', detail:'从视觉指令到机器人动作'},
  Agent: {name:'智能体应用', color:'#865187', detail:'检索、工具调用与环境反馈'}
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
