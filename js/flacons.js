/**
 * Art Deco Geometric Ornaments & Crisp UI Icons
 * Zero emojis; purely geometric SVG rules, sunburst fans, and line icons.
 */

export const DECO_ORNAMENTS = {
  sunburstDivider: `
    <svg class="deco-divider-svg" viewBox="0 0 360 36" width="360" height="36" aria-hidden="true">
      <line class="deco-wing-left" x1="0" y1="22" x2="132" y2="22" stroke="currentColor" stroke-width="1" opacity="0.55"/>
      <line class="deco-wing-right" x1="228" y1="22" x2="360" y2="22" stroke="currentColor" stroke-width="1" opacity="0.55"/>
      <path class="deco-fan-line" d="M142 22 L180 6 L218 22" fill="none" stroke="currentColor" stroke-width="1.2"/>
      <path class="deco-fan-line" d="M156 22 L180 11 L204 22" fill="none" stroke="currentColor" stroke-width="1"/>
      <line class="deco-fan-line" x1="180" y1="2" x2="180" y2="22" stroke="currentColor" stroke-width="1.1"/>
      <line class="deco-fan-line" x1="168" y1="6" x2="180" y2="22" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
      <line class="deco-fan-line" x1="192" y1="6" x2="180" y2="22" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
      <polygon class="deco-diamond" points="180,24 186,29 180,34 174,29" fill="currentColor"/>
    </svg>
  `,
  crestMark: `
    <svg class="deco-crest-svg" viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
      <polygon points="18,2 34,18 18,34 2,18" fill="none" stroke="currentColor" stroke-width="1.3"/>
      <polygon points="18,7 29,18 18,29 7,18" fill="none" stroke="currentColor" stroke-width="1"/>
      <line x1="18" y1="2" x2="18" y2="34" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
      <line x1="2" y1="18" x2="34" y2="18" stroke="currentColor" stroke-width="0.9" opacity="0.7"/>
    </svg>
  `
};

export const ICONS = {
  search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>`,
  sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  moon: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  bookmark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  bookmarkFilled: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`,
  share: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  shuffle: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
  arrowUp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`
};
