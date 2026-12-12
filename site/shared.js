export const tracks = {
  LLM: {name:'Language Models', color:'#18604f', question:'How does context shape the next token?', start:'transformer',
    route:['lstm','transformer','gpt3','instructgpt']},
  VLM: {name:'Vision-Language Models', color:'#285f9d', question:'Which part of the image supports an answer?', start:'clip',
    route:['vit','clip','blip2','llava']},
  VLA: {name:'Vision-Language-Action Models', color:'#a24b1e', question:'How does an instruction become a movement?', start:'openvla',
    route:['rt1','rt2','openvla','openvla-oft']},
  WM: {name:'World Models', color:'#006d79', question:'What changes if we take a different action?', start:'world-models',
    route:['world-models','planet','dreamer','dreamerv3']},
  Agent: {name:'Agents', color:'#91435b', question:'How should the next step change after feedback?', start:'agent-loop',
    route:['agent-loop','react','reflexion','lats']}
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
  if (track === 'WM') return `<circle r="${r}" fill="none" stroke="${color}" stroke-width="2"/>`;
  if (track === 'Agent') return `<path d="M0 ${-r*1.3} L${r*1.22} ${r} ${-r*1.22} ${r}Z" fill="${color}"/>`;
  return `<circle r="${r}" fill="${color}"/>`;
}

export function topic(id) { return '#/entry/' + encodeURIComponent(id); }
export function external(url, label, className = 'source-btn') {
  return `<a class="${className}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} <span aria-hidden="true">↗</span></a>`;
}

export function bibliography(title, citations) {
  return `<section class="bibliography"><h2>${esc(title)}</h2>${citations.map(citation=>
    `<div class="paper-item">${external(citation.url,citation.title,'paper-title')}${citation.pdf?' <span class="locator">PDF</span>':''}${citation.notes.map(note=>
      `<p class="locator">${esc(note)}</p>`).join('')}</div>`).join('')}</section>`;
}

export async function exportPlot(svg,name) {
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
