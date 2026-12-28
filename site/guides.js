import {esc} from './shared.js';

export function guideHTML({id,guide:g}) {
  if (!g) return '';
  const src = 'figures/'+id+'.svg';
  // The build escapes the formula and emits only subscript and superscript tags.
  return `<section class="guide" lang="zh-CN"><p class="guide-lead">${esc(g.lead)}</p>
    <figure><a href="${src}" target="_blank" rel="noopener" aria-label="打开矢量原图">
    <img src="${src}" width="760" height="${g.height}" alt="${esc(g.heading)}"></a>
    <figcaption>${esc(g.reading)}</figcaption></figure>
    ${g.math ? `<div class="guide-math">${g.math}</div>` : ''}
    <p>${esc(g.detail)}</p><p>${esc(g.limit)}</p></section>`;
}
