import {tracks, topic, esc} from './shared.js';
import {plate} from './illustrations.js';

const ns='http://www.w3.org/2000/svg';
const home=()=>new URL('./',document.baseURI);

function download(blob,name) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='model-atlas-'+name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

function svgBlob(svg) {
  return new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'});
}

async function png(svg) {
  const image=new Image();
  image.src=URL.createObjectURL(svgBlob(svg));
  try{
    await image.decode();
    const {width,height}=svg.viewBox.baseVal;
    const factor=Math.min(2,12000/Math.max(width,height),Math.sqrt(15000000/(width*height)));
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(width*factor);
    canvas.height=Math.ceil(height*factor);
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('PNG conversion failed'))));
  }finally{URL.revokeObjectURL(image.src);}
}

function lines(text, font, width) {
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.font=font;
  const result=[];
  let line='';
  for(const word of text.split(/\s+/)){
    const next=line?line+' '+word:word;
    if(line && ctx.measureText(next).width>width){result.push(line);line=word;}
    else line=next;
  }
  return [...result,line];
}

// The exported card is composed only from public fields. Private annotations never enter it.
function entryCard(n,url) {
  const area=tracks[n.track];
  const title=lines(n.title,'bold 55px Georgia',796);
  const summary=lines(n.summary,'29px Arial',1030);
  const citation=lines(n.citations[0].title,'italic 23px Georgia',1020);
  const y=Math.max(264,160+title.length*65);
  const rule=y+summary.length*40+6;
  const height=rule+156+31*citation.length;
  const block=(rows,start,step)=>rows.map((s,i)=>`<tspan x="58" y="${start+i*step}">${esc(s)}</tspan>`).join('');
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 1200 '+height);
  svg.setAttribute('width',1200);
  svg.setAttribute('height',height);
  svg.setAttribute('aria-label','Preview of the public entry card');
  svg.setAttribute('role','img');
  svg.innerHTML=`<rect width="1200" height="${height}" fill="white"/>
  <rect width="1200" height="8" fill="${area.color}"/>
  <g color="${area.color}" transform="translate(930 48) scale(1.28)">${plate(n.track).replace('viewBox=', 'width="160" height="120" viewBox=')}</g>
  <g font-family="Arial,sans-serif" fill="#19263b">
    <text x="58" y="79" fill="${area.color}" font-size="23" font-weight="bold">${n.track}  ·  ${area.name}  /  ${n.date}</text>
    <text font-size="55" font-family="Georgia,serif" font-weight="bold">${block(title,165,65)}</text>
    <text font-size="29" fill="#3f4c61">${block(summary,y,40)}</text>
    <path d="M58 ${rule}H1142" stroke="#c4ccda" stroke-width="2"/>
    <text x="58" y="${rule+44}" font-size="19" font-weight="bold" fill="${area.color}">SOURCE</text>
    <text font-family="Georgia,serif" font-size="23" font-style="italic">${block(citation,rule+80,31)}</text>
    <text x="58" y="${height-36}" font-family="Georgia,serif" font-weight="bold" font-size="28">Model Atlas</text>
    <text x="1142" y="${height-36}" text-anchor="end" font-size="20" fill="#465570">${esc(url.host+url.pathname)}</text>
  </g>`;
  return svg;
}

export function installShare(entry) {
  const url=new URL(topic(entry.id),home());
  const dialog=document.querySelector('#share-dialog');
  document.querySelector('[data-share]').onclick=()=>{
    dialog.innerHTML=`<div class="share-head"><h2 id="share-title">Share entry</h2><button type="button" aria-label="Close">×</button></div>
      <div class="card-preview"></div>
      <div class="share-actions"><input readonly aria-label="Entry link" value="${esc(url.href)}">
        <button class="source-btn" data-copy>Copy link</button>
        <button class="source-btn" data-png>Download PNG</button></div>
      <p role="status">Only public content appears on this card.</p>`;
    const svg=entryCard(entry,url);
    dialog.querySelector('.card-preview').append(svg);
    const status=dialog.querySelector('[role=status]');
    dialog.querySelector('.share-head button').onclick=()=>dialog.close();
    dialog.querySelector('[data-copy]').onclick=async()=>{
      try{await navigator.clipboard.writeText(url.href);status.textContent='Link copied.';}
      catch{dialog.querySelector('input').select();status.textContent='Link selected. Press Ctrl+C or ⌘C to copy.';}
    };
    dialog.querySelector('[data-png]').onclick=async()=>{
      try{download(await png(svg),entry.id+'.png');}
      catch{status.textContent='Image export failed. You can still copy the link.';}
    };
    dialog.showModal();
  };
}

// Export the entire layout independently of hover state, pan and zoom.
function mapFigure(svg,track) {
  const clone=svg.cloneNode(true);
  const {x,y,width,height}=svg.viewBox.baseVal;
  const title=tracks[track]?.name || 'Connected overview';
  const w=Math.max(width,720), h=height+110;
  clone.removeAttribute('style');
  clone.setAttribute('viewBox',`${x} ${y-66} ${w} ${h}`);
  clone.setAttribute('width',w);
  clone.setAttribute('height',h);
  clone.querySelectorAll('a').forEach(a=>a.setAttribute('href',new URL(a.getAttribute('href'),home()).href));
  clone.insertAdjacentHTML('afterbegin',`<title>Model Atlas · ${title}</title>
    <style>.node-card{fill:white;stroke-width:1.3}.node-title{font:bold 17px Georgia,serif;fill:#151f31}
    .node-date{font:12px monospace;fill:#556176}.edge{fill:none}.edge-line{stroke-width:1.6}.edge-gap{stroke:white;stroke-width:7}</style>
    <rect x="${x}" y="${y-66}" width="${w}" height="${h}" fill="white"/>
    <text x="30" y="${y-20}" font-family="Georgia,serif" font-size="26" fill="#151f31">Model Atlas · ${title}</text>
    <text x="30" y="${height+y+18}" font-family="Arial,sans-serif" font-size="16" fill="#556176">${esc(home().href)} · Arrows lead from prerequisites to related ideas.</text>`);
  return clone;
}

export function mapDownloads(svg,track) {
  const controls=document.createElement('div');
  controls.className='map-export';
  controls.innerHTML='<button class="source-btn" data-format="svg">SVG</button><button class="source-btn" data-format="png">PNG</button><button class="source-btn" data-format="print">Print / PDF</button>';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Export full map');
  controls.onclick=async event=>{
    const format=event.target.dataset.format;
    if(!format)return;
    const figure=mapFigure(svg,track);
    if(format==='print'){
      const sheet=document.createElement('div');
      sheet.className='map-print';
      sheet.append(figure);
      document.body.append(sheet);
      window.addEventListener('afterprint',()=>sheet.remove(),{once:true});
      window.print();
      return;
    }
    try{
      download(format==='png'?await png(figure):svgBlob(figure),track+'-map.'+format);
    }catch{
      controls.querySelector('[data-format=png]').textContent='PNG failed. Use SVG';
    }
  };
  return controls;
}
