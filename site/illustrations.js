// Original vector plates for the five research areas. Each miniature reuses the same motif.
const plots = {
  LLM: `<g stroke-width="1.25">
    <path d="M20 89Q20 -39 140 89M20 89Q80 -39 140 89M20 89Q140 -39 140 89" opacity=".36"/>
    <path d="M20 89C20 -8 140 -8 140 89M20 89Q20 21 100 89M60 89Q140 7 140 89M60 89Q60 42 100 89"/>
    <path d="M20 89Q40 48 60 89M100 89Q120 46 140 89M20 89H140" opacity=".6"/>
    ${[20,60,100,140].map((x,i)=>`<rect x="${x-13}" y="82" width="26" height="21" rx="3" fill="white"/><text x="${x}" y="96" text-anchor="middle" stroke="none" fill="currentColor" font-family="Georgia,serif" font-style="italic" font-size="14">x<tspan dy="3" font-size="9">${i+1}</tspan></text>`).join('')}
    <circle class="accent" cx="80" cy="16.25" r="3" fill="currentColor"/></g>`,
  VLM: `<g><rect x="17" y="18" width="126" height="84" rx="2" opacity=".4"/>
    <path d="M38 18v84M59 18v84M80 18v84M101 18v84M122 18v84M17 39h126M17 60h126M17 81h126" opacity=".26"/>
    <path d="M17 35V18h17M126 18h17v17M17 85v17h17M126 102h17V85" stroke-width="2"/>
    <path d="M27 60Q80 2 133 60Q80 118 27 60Z" stroke-width="1.8"/>
    <circle cx="80" cy="60" r="22" stroke-width="1.6"/><circle cx="80" cy="60" r="17" stroke-dasharray="1 3"/>
    <circle class="accent" cx="80" cy="60" r="10" fill="currentColor"/><circle cx="84" cy="56" r="3" fill="white" stroke="none"/></g>`,
  VLA: `<path d="M12 102h136M39 102V18M39 18h92M131 18v84" opacity=".45" stroke-dasharray="2 4"/>
    <path d="M20 102h42l-4-9H24zM29 93l5-32 14 1 4 31M35 54l38-34 10 10-35 37M86 17l40 23-6 12-42-19" fill="white" stroke-width="1.9"/>
    <g fill="white" stroke-width="2"><circle cx="41" cy="60" r="12"/><circle cx="80" cy="25" r="11"/><circle cx="123" cy="46" r="9"/>
    <path d="M118 54v8h10v-8M118 62l-7 7 3 8M128 62l7 7-3 8"/></g>
    <g fill="currentColor"><circle cx="41" cy="60" r="4"/><circle cx="80" cy="25" r="3.5"/><circle cx="123" cy="46" r="2.5"/></g>
    <g class="accent"><path d="M113 86l10-5 10 5v11l-10 5-10-5z" fill="currentColor" fill-opacity=".12"/><path d="M113 86l10 5 10-5m-10 5v11"/></g>`,
  WM: `<g transform="rotate(-22 80 60)"><circle cx="80" cy="60" r="43" stroke-width="1.8"/>
    ${[16,31].map(r=>`<ellipse cx="80" cy="60" rx="${r}" ry="43"/>`).join('')}
    <path d="M37 60h86M40 44q40 19 80 0M40 76q40-19 80 0M47 32q33 15 66 0M47 88q33-15 66 0" opacity=".7"/>
    <ellipse cx="80" cy="60" rx="43" ry="10" opacity=".8"/>
    <ellipse cx="80" cy="60" rx="73" ry="18" stroke-dasharray="2 3" opacity=".6"/>
    <path d="M7 60a73 18 0 0 0 146 0" stroke-width="1.8"/>
    <circle class="accent" cx="144" cy="68.6" r="4" fill="currentColor"/></g>`,
  Agent: `<path d="M34 48a48 48 0 0 1 89-10M126 72a48 48 0 0 1-89 10" stroke-dasharray="3 4"/>
    <path d="M113 35l11 5 1-12M47 85l-11-5-1 12M30 60h39m22 0h39M80 49V26m0 45v24" stroke-width="1.8"/>
    <path d="M43 60Q80 60 80 26M117 60Q80 60 80 94" opacity=".5"/>
    <g stroke-width="1.7" fill="white"><circle cx="80" cy="18" r="9"/><circle cx="80" cy="102" r="9"/>
    <rect x="12" y="50" width="20" height="20" rx="3"/><rect x="128" y="50" width="20" height="20" rx="3"/>
    <path d="M80 42l18 18-18 18-18-18z"/></g><circle class="accent" cx="80" cy="60" r="6" fill="currentColor"/>`
};
const glyphs={
  LLM:'M3 5h18M3 10h12M3 15h18M3 20h9',
  VLM:'M2 12Q12-2 22 12Q12 26 2 12ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  VLA:'M3 21h9M6 20v-6M9 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 9l5-6 6 5v3m-3 4v-2l3-2 3 2v2',
  WM:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  Agent:'M9 3h6v6H9zM2 16h6v5H2zM16 16h6v5h-6zM12 9v3M5 16v-4h14v4'
};
export function plate(id){
  return `<svg class="plate" viewBox="0 0 160 120" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${plots[id]}</svg>`;
}
export function glyph(id,size=18){
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[id]}"/></svg>`;
}
