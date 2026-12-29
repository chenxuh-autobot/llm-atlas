import {esc} from './shared.js';

export function guideHTML({id,guide:g}) {
  if (!g) return '';
  const src = 'figures/'+id+'.svg';
  const t = g.trace, trace = 'figures/'+id+'-trace.svg';
  // The build escapes the formula and emits only subscript and superscript tags.
  return `<section class="guide" lang="zh-CN"><p class="guide-lead">${esc(g.lead)}</p>
    <figure><a href="${src}" target="_blank" rel="noopener" aria-label="打开矢量原图">
    <img src="${src}" width="760" height="${g.height}" alt="${esc(g.heading)}"></a>
    <figcaption>${esc(g.reading)}</figcaption></figure>
    ${g.math ? `<div class="guide-math">${g.math}</div>` : ''}
    <p>${esc(g.detail)}</p>
    ${t ? `<figure class="guide-trace"><a href="${trace}" target="_blank" rel="noopener" aria-label="放大推演图">
    <img src="${trace}" width="640" height="${t.height}" alt="${esc(t.question)} ${esc(t.result)}"></a>
    <figcaption>${esc(t.explain)}</figcaption></figure>` : ''}
    <p class="guide-limit">${esc(g.limit)}</p></section>`;
}
