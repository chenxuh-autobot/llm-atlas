import {glyph} from './illustrations.js';
export const tracks = {
  LLM: {name:'Language Models', color:'#2052b6', description:'Follow a token through attention, pretraining, alignment and inference.', question:'How does context shape the next token?', start:'transformer',
    route:['lstm','transformer','gpt3','instructgpt']},
  VLM: {name:'Vision-Language Models', color:'#ad285d', description:'Connect image features to words, regions and evidence in video.', question:'Which part of the image supports an answer?', start:'clip',
    route:['vit','clip','blip2','llava']},
  VLA: {name:'Vision-Language-Action Models', color:'#ad480b', description:'Trace a robot command from demonstration to closed-loop control.', question:'How does an instruction become a movement?', start:'openvla',
    route:['rt1','rt2','openvla','openvla-oft']},
  WM: {name:'World Models', color:'#6741ae', description:'Compare ways to forecast how a scene changes after an action.', question:'What changes if we take a different action?', start:'world-models',
    route:['world-models','planet','dreamer','dreamerv3']},
  Agent: {name:'Agents', color:'#007398', description:'Study how tools, memory and feedback shape a sequence of decisions.', question:'How should the next step change after feedback?', start:'agent-loop',
    route:['agent-loop','react','reflexion','lats']}
};

export function esc(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
}

export function marker(track) {
  return `<span class="track" data-track="${track}" style="--track:${tracks[track].color}">${glyph(track)}${track}</span>`;
}

export function symbol(track, color) {
  return `<g color="${color}" transform="translate(-9 -9)">${glyph(track)}</g>`;
}

const urls = new Map();
export function registerEntries(entries) {
  for (const n of entries) urls.set(n.id, n.track.toLowerCase() + '/' + n.id + '/');
}
export function topic(id) { return urls.get(id) || '#/entry/' + encodeURIComponent(id); }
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
  clone.querySelectorAll('a').forEach(link=>link.setAttribute('href',new URL(link.getAttribute('href'),document.baseURI).href));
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
