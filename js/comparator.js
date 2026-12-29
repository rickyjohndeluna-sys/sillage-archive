/**
 * Head-to-Head OG vs. Dupe Comparator
 * - Art Deco Visual Bottle Pickers with real bottle photos & live filtering
 * - Interactive 3D Orbital Clone Carousel (rotating concentric Art Deco rings + live 3D arc)
 * - Side-by-side diagnostic plinths, closeness gauge & shared botanical matrix
 */

import { getClosenessTier } from './data/fragrances.js';
import { getNoteImageUrl } from './notes-media.js';
import { animateNumber, debounce, isReducedMotion } from './motion.js';
import { createDupeMatcher } from './dupe-matcher.js';

export function normalizeDupeCopy(str) {
  return String(str ?? '').replace(/\bclone(s)?\b/gi, (_, plural) => (plural ? 'dupes' : 'dupe'));
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function flattenNotes(item) {
  return [...item.notes.top, ...item.notes.heart, ...item.notes.base];
}

function normalizeNoteName(note) {
  return note.toLowerCase().replace(/\(.*?\)/g, '').trim();
}

const CHEVRON_SVG = `
  <svg class="visual-picker-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
    <path d="M4 6l4 4 4-4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
`;

const ORBITAL_SVG_BACKDROP = `
  <svg viewBox="0 0 360 360" fill="none" aria-hidden="true">
    <g class="orbital-ring-outer">
      <circle cx="180" cy="180" r="168" stroke="currentColor" stroke-width="1.2" stroke-dasharray="6 6" />
      <circle cx="180" cy="180" r="154" stroke="currentColor" stroke-width="1.4" />
      <line x1="180" y1="6" x2="180" y2="26" stroke="currentColor" stroke-width="1.5" />
      <line x1="180" y1="334" x2="180" y2="354" stroke="currentColor" stroke-width="1.5" />
      <line x1="6" y1="180" x2="26" y2="180" stroke="currentColor" stroke-width="1.5" />
      <line x1="334" y1="180" x2="354" y2="180" stroke="currentColor" stroke-width="1.5" />
      <polygon points="180,2 185,12 175,12" fill="currentColor" />
      <polygon points="180,358 185,348 175,348" fill="currentColor" />
    </g>
    <g class="orbital-ring-inner">
      <circle cx="180" cy="180" r="118" stroke="currentColor" stroke-width="1.1" stroke-dasharray="3 7" />
      <circle cx="180" cy="180" r="92" stroke="currentColor" stroke-width="1" />
      <polygon points="180,62 298,180 180,298 62,180" stroke="currentColor" stroke-width="0.9" opacity="0.55" />
    </g>
  </svg>
`;

const TURNTABLE_RING_SVG = `
  <svg class="turntable-ring-svg" viewBox="0 0 160 160" fill="none" aria-hidden="true">
    <circle cx="80" cy="80" r="72" stroke="currentColor" stroke-width="1.2" stroke-dasharray="5 5" />
    <circle cx="80" cy="80" r="56" stroke="currentColor" stroke-width="1.1" />
    <polygon points="80,8 152,80 80,152 8,80" stroke="currentColor" stroke-width="0.9" opacity="0.55" />
  </svg>
`;

const CORNER_ORNAMENT_SVG = `
  <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M2 34 V6 H34" stroke="currentColor" stroke-width="1.4" />
    <path d="M8 34 V12 H34" stroke="currentColor" stroke-width="1" opacity="0.6" />
    <polygon points="8,8 12,8 8,12" fill="currentColor" />
  </svg>
`;

function renderAstrolabeMedallion({ startCloseness, startDashOffset, circumference, radius, tierLabel }) {
  const rays = Array.from({ length: 24 }, (_, idx) => {
    const a = (idx * Math.PI * 2) / 24;
    const isMajor = idx % 2 === 0;
    const rInner = isMajor ? 84 : 88;
    const rOuter = isMajor ? 105 : 98;
    const x1 = (110 + Math.cos(a) * rInner).toFixed(1);
    const y1 = (110 + Math.sin(a) * rInner).toFixed(1);
    const x2 = (110 + Math.cos(a) * rOuter).toFixed(1);
    const y2 = (110 + Math.sin(a) * rOuter).toFixed(1);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--astrolabe-ray)" stroke-width="${isMajor ? '1.3' : '0.9'}" />`;
  }).join('');

  return `
    <div class="astrolabe-wrap">
      <svg class="astrolabe-svg" viewBox="0 0 220 220" fill="none" aria-hidden="true">
        <g class="astrolabe-sunburst">
          <circle cx="110" cy="110" r="95" stroke="var(--deco-gold-rule)" stroke-width="0.9" stroke-dasharray="3 5" opacity="0.65" />
          <circle cx="110" cy="110" r="84" stroke="var(--deco-gold-rule)" stroke-width="1.1" opacity="0.7" />
          ${rays}
          <polygon points="110,12 115,20 105,20" fill="var(--deco-gold)" />
          <polygon points="208,110 200,115 200,105" fill="var(--deco-gold)" />
          <polygon points="110,208 115,200 105,200" fill="var(--deco-gold)" />
          <polygon points="12,110 20,115 20,105" fill="var(--deco-gold)" />
        </g>
        <circle class="gauge-track" cx="110" cy="110" r="${radius}" />
        <circle
          class="gauge-ring-progress"
          cx="110"
          cy="110"
          r="${radius}"
          stroke-dasharray="${circumference.toFixed(2)}"
          stroke-dashoffset="${startDashOffset.toFixed(2)}"
        />
      </svg>
      <div class="astrolabe-center-label">
        <span class="gauge-percent" data-num-val="${startCloseness}">${startCloseness}%</span>
        <span class="gauge-caption">${escapeHtml(tierLabel)}</span>
      </div>
    </div>
  `;
}

function renderElixirVessel({ key, label, windowLabel, pct, reduced }) {
  const crownArt =
    key === 'opening'
      ? `<path d="M40 16 L56 6 L72 16" stroke="var(--deco-gold)" stroke-width="1.3" fill="none"/><line x1="56" y1="3" x2="56" y2="16" stroke="var(--deco-gold)" stroke-width="1.2"/>`
      : key === 'heart'
        ? `<polygon points="56,3 63,11 56,19 49,11" stroke="var(--deco-gold)" stroke-width="1.2" fill="var(--deco-gold-tint)"/><line x1="36" y1="11" x2="76" y2="11" stroke="var(--deco-gold-rule)" stroke-width="1"/>`
        : `<path d="M38 14 L56 6 L74 14 L56 20 Z" stroke="var(--deco-gold)" stroke-width="1.2" fill="none"/>`;

  const gradId = `elixir-grad-${key}`;
  const clipId = `flacon-clip-${key}`;

  return `
    <div class="triptych-chamber${key === 'heart' ? ' triptych-chamber--heart' : ''}">
      <svg class="triptych-svg" viewBox="0 0 112 152" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--elixir-${key}-top)" />
            <stop offset="100%" stop-color="var(--elixir-${key}-bot)" />
          </linearGradient>
          <clipPath id="${clipId}">
            <path d="M45 46 H67 L84 62 V132 L78 138 H34 L28 132 V62 Z" />
          </clipPath>
        </defs>

        <!-- Stepped Art Deco Brass Arch Frame -->
        <path d="M14 144 V58 Q14 22 56 16 Q98 22 98 58 V144 Z" stroke="var(--deco-gold-rule)" stroke-width="1.3" />
        <path d="M20 144 V60 Q20 28 56 23 Q92 28 92 60 V144" stroke="var(--deco-gold-rule)" stroke-width="0.9" opacity="0.55" />
        ${crownArt}

        <!-- Crystal Stopper & Collar -->
        <polygon points="48,25 64,25 62,38 50,38" fill="var(--bg-bottle-stage)" stroke="var(--deco-gold)" stroke-width="1.15" />
        <rect x="44" y="38" width="24" height="6" rx="1" fill="var(--deco-gold-rule)" />

        <!-- Faceted Crystal Flacon Body -->
        <path d="M44 45 H68 L86 62 V133 L79 140 H33 L26 133 V62 Z" fill="var(--elixir-glass)" stroke="var(--deco-gold-rule)" stroke-width="1.25" />

        <!-- Proportional Rising Perfume Elixir -->
        <g clip-path="url(#${clipId})">
          <g class="elixir-liquid" data-target-scale="${(pct / 100).toFixed(3)}" style="transform: scaleY(${reduced ? (pct / 100).toFixed(3) : '0'});">
            <rect x="24" y="46" width="64" height="92" fill="url(#${gradId})" />
            <rect x="24" y="46" width="64" height="3.5" fill="var(--deco-gold-rule)" opacity="0.88" />
          </g>
        </g>

        <!-- Specular Glass Bevel & Stepped Base Plinth -->
        <line x1="34" y1="64" x2="34" y2="128" stroke="var(--bg-surface)" stroke-width="1.6" opacity="0.65" />
        <rect x="20" y="140" width="72" height="5" rx="1" fill="var(--deco-gold-rule)" opacity="0.65" />
      </svg>
      <span class="triptych-pct mono-figure">${pct}%</span>
      <span class="triptych-label">${escapeHtml(label)}</span>
      <span class="triptych-window">${escapeHtml(windowLabel)}</span>
    </div>
  `;
}

function renderSavingsCartouche({ savingsHeadline, savingsSub }) {
  return `
    <div class="comp-savings-cartouche">
      <svg class="cartouche-finial" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" stroke-width="1.3" />
        <polygon points="12,8 16,12 12,16 8,12" fill="currentColor" />
      </svg>
      <div class="cartouche-copy">
        <span class="cartouche-main flap-update mono-figure">${escapeHtml(savingsHeadline)}</span>
        ${savingsSub ? `<span class="cartouche-sub mono-figure">${escapeHtml(savingsSub)}</span>` : ''}
      </div>
      <svg class="cartouche-finial" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,3 21,12 12,21 3,12" stroke="currentColor" stroke-width="1.3" />
        <polygon points="12,8 16,12 12,16 8,12" fill="currentColor" />
      </svg>
    </div>
  `;
}

export function createComparator({ fragrances, ogPickerEl, dupePickerEl, orbitalStageEl, stageEl, onOpenDossier, onSelectNote }) {
  const byId = new Map(fragrances.map((f) => [f.id, f]));
  const dupeMatcher = createDupeMatcher(fragrances);
  const ogIdsWithDupes = new Set(fragrances.filter((f) => f.ogId).map((f) => f.ogId));

  const ogsPrimary = fragrances.filter((f) => (f.category === 'niche' || f.category === 'designer') && ogIdsWithDupes.has(f.id));
  const ogsExtended = fragrances.filter((f) => (f.category === 'niche' || f.category === 'designer') && !ogIdsWithDupes.has(f.id));
  const dupes = fragrances.filter((f) => Boolean(f.ogId));
  const otherContenders = fragrances.filter((f) => !f.ogId && (f.category === 'me-dupe' || f.category === 'mykonos' || f.category === 'velixir'));

  let currentOgId = byId.has('kilian-angels-share') ? 'kilian-angels-share' : ogsPrimary[0]?.id;
  let currentDupeId = byId.has('french-avenue-royal-blend') ? 'french-avenue-royal-blend' : dupes[0]?.id;

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  let autoOrbitEnabled = !prefersReducedMotion;
  let orbitalTrackKey = '';
  let orbitalItems = [];
  let orbitalTimerId = null;
  let lastDisplayedCloseness = 0;

  // Precompute lowercase searchable text once per bottle
  const searchKeyCache = new Map();
  function getSearchKey(item) {
    let key = searchKeyCache.get(item.id);
    if (!key) {
      key = `${item.house} ${item.name} ${item.family} ${item.notes.top.join(' ')} ${item.notes.heart.join(' ')} ${item.notes.base.join(' ')}`.toLowerCase();
      searchKeyCache.set(item.id, key);
    }
    return key;
  }

  function formatDupeBadge(item) {
    if (item.ogId && item.ogId === currentOgId) {
      return { text: `${item.closeness}% match`, isMatch: true };
    }
    const dnaMatch = dupeMatcher.getDupesForOg(currentOgId, { limit: 14 }).find((m) => m.item.id === item.id);
    if (dnaMatch) {
      return { text: `${dnaMatch.score}% DNA`, isMatch: false };
    }
    if (item.ogId) {
      return { text: `${item.closeness}% vs ${byId.get(item.ogId)?.name || 'OG'}`, isMatch: false };
    }
    return { text: `\$${item.priceUsd}`, isMatch: false };
  }

  // Reusable Searchable Visual Picker factory
  function mountPicker(containerEl, { placeholder, getSelectedId, getGroups, onSelect }) {
    if (!containerEl) {
      return {
        syncTrigger() {},
        close() {},
        contains() { return false; }
      };
    }

    containerEl.dataset.open = 'false';
    containerEl.innerHTML = `
      <button type="button" class="visual-picker-trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="visual-picker-trigger-main"></span>
        <span class="visual-picker-right">
          <span class="visual-picker-badge"></span>
          ${CHEVRON_SVG}
        </span>
      </button>
      <div class="visual-picker-panel" role="region" aria-label="Search bottles">
        <div class="visual-picker-search-wrap">
          <input type="search" class="visual-picker-search" placeholder="${escapeHtml(placeholder)}" aria-label="${escapeHtml(placeholder)}">
        </div>
        <div class="visual-picker-list" role="listbox"></div>
      </div>
    `;

    const triggerBtn = containerEl.querySelector('.visual-picker-trigger');
    const triggerMainEl = containerEl.querySelector('.visual-picker-trigger-main');
    const triggerBadgeEl = containerEl.querySelector('.visual-picker-badge');
    const searchInput = containerEl.querySelector('.visual-picker-search');
    const listEl = containerEl.querySelector('.visual-picker-list');

    function syncTrigger() {
      const selected = byId.get(getSelectedId());
      if (!selected) return;
      triggerMainEl.innerHTML = `
        <span class="visual-picker-thumb">
          <img src="${escapeHtml(selected.image)}" alt="" width="40" height="48">
        </span>
        <span class="visual-picker-copy">
          <span class="visual-picker-house">${escapeHtml(selected.house)}</span>
          <span class="visual-picker-name">${escapeHtml(selected.name)}</span>
        </span>
      `;
      const badge = getGroups().formatBadge(selected);
      triggerBadgeEl.textContent = badge.text;
      triggerBadgeEl.classList.toggle('visual-picker-badge--match', Boolean(badge.isMatch));
    }

    function renderOptions() {
      const q = searchInput.value.trim().toLowerCase();
      const { groups, formatBadge } = getGroups();
      const selectedId = getSelectedId();
      const chunks = [];

      for (const group of groups) {
        const filtered = q
          ? group.items.filter((item) => getSearchKey(item).includes(q))
          : group.items;
        const limited = filtered.slice(0, 75);
        if (limited.length === 0) continue;

        chunks.push(`<div class="visual-picker-group">${escapeHtml(group.label)} (${filtered.length.toLocaleString()})</div>`);
        for (const item of limited) {
          const badge = formatBadge(item);
          const isSelected = item.id === selectedId;
          chunks.push(`
            <button
              type="button"
              class="visual-picker-option"
              role="option"
              aria-selected="${String(isSelected)}"
              data-picker-id="${escapeHtml(item.id)}"
            >
              <span class="visual-picker-trigger-main">
                <span class="visual-picker-thumb">
                  <img src="${escapeHtml(item.image)}" alt="" width="38" height="46" loading="lazy" decoding="async">
                </span>
                <span class="visual-picker-copy">
                  <span class="visual-picker-house">${escapeHtml(item.house)}</span>
                  <span class="visual-picker-name">${escapeHtml(item.name)}</span>
                  <span class="visual-picker-option-meta">${escapeHtml(item.concentration)} · ${item.volumeMl}ml · \$${item.priceUsd}</span>
                </span>
              </span>
              <span class="visual-picker-badge${badge.isMatch ? ' visual-picker-badge--match' : ''}">${escapeHtml(badge.text)}</span>
            </button>
          `);
        }
      }

      listEl.innerHTML =
        chunks.length > 0
          ? chunks.join('')
          : '<div class="visual-picker-empty">No bottles match that search.</div>';
    }

    function setOpen(nextOpen) {
      if (nextOpen) {
        closeAllPickers(containerEl);
        searchInput.value = '';
        renderOptions();
      }
      containerEl.dataset.open = String(nextOpen);
      triggerBtn.setAttribute('aria-expanded', String(nextOpen));
      if (nextOpen) {
        searchInput.focus();
      }
    }

    triggerBtn.addEventListener('click', () => {
      const currentlyOpen = containerEl.dataset.open === 'true';
      setOpen(!currentlyOpen);
    });

    const onPickerSearch = debounce(renderOptions, 140);
    searchInput.addEventListener('input', onPickerSearch);

    listEl.addEventListener('click', (event) => {
      const optBtn = event.target.closest('[data-picker-id]');
      if (!optBtn) return;
      const pickedId = optBtn.dataset.pickerId;
      setOpen(false);
      triggerBtn.focus();
      onSelect(pickedId);
    });

    return {
      syncTrigger,
      close() {
        if (containerEl.dataset.open === 'true') {
          setOpen(false);
        }
      },
      contains(target) {
        return containerEl.contains(target);
      }
    };
  }

  let ogPickerApi;
  let dupePickerApi;

  function closeAllPickers(exceptEl = null) {
    if (ogPickerEl && ogPickerEl !== exceptEl) ogPickerApi?.close();
    if (dupePickerEl && dupePickerEl !== exceptEl) dupePickerApi?.close();
  }

  ogPickerApi = mountPicker(ogPickerEl, {
    placeholder: 'Search niche or designer benchmark...',
    getSelectedId: () => currentOgId,
    getGroups: () => ({
      groups: [
        { label: 'Benchmarks with verified dupes', items: ogsPrimary },
        { label: 'All Niche & Designer releases (DNA-matched)', items: ogsExtended }
      ],
      formatBadge: (item) => ({ text: `\$${item.priceUsd}`, isMatch: false })
    }),
    onSelect: (pickedOgId) => {
      currentOgId = pickedOgId;
      syncDupeForCurrentOg();
      ogPickerApi.syncTrigger();
      dupePickerApi.syncTrigger();
      renderOrbitalStage();
      renderDiagnosticStage();
    }
  });

  dupePickerApi = mountPicker(dupePickerEl, {
    placeholder: 'Search Middle Eastern or Indonesian dupes...',
    getSelectedId: () => currentDupeId,
    getGroups: () => {
      const matchedEntries = dupeMatcher.getDupesForOg(currentOgId, { limit: 14 });
      const verified = matchedEntries.filter((e) => e.isVerified).map((e) => e.item);
      const dnaMatched = matchedEntries.filter((e) => !e.isVerified).map((e) => e.item);
      const shownIds = new Set(matchedEntries.map((e) => e.item.id));
      const others = [...dupes, ...otherContenders].filter((d) => !shownIds.has(d.id));
      const ogName = byId.get(currentOgId)?.name || 'benchmark';
      return {
        groups: [
          ...(verified.length > 0 ? [{ label: `Verified dupes of ${ogName}`, items: verified }] : []),
          ...(dnaMatched.length > 0 ? [{ label: `Closest Olfactory DNA dupes for ${ogName}`, items: dnaMatched }] : []),
          { label: 'Other dupes & inspired releases', items: others }
        ],
        formatBadge: formatDupeBadge
      };
    },
    onSelect: (pickedDupeId) => {
      currentDupeId = pickedDupeId;
      dupePickerApi.syncTrigger();
      renderOrbitalStage();
      renderDiagnosticStage();
    }
  });

  function syncDupeForCurrentOg() {
    const topMatches = dupeMatcher.getDupesForOg(currentOgId, { limit: 6 });
    if (topMatches.length > 0 && !topMatches.some((m) => m.item.id === currentDupeId)) {
      currentDupeId = topMatches[0].item.id;
    }
  }

  function buildOrbitalItems() {
    const matches = dupeMatcher.getDupesForOg(currentOgId, { limit: 7 });
    const list = matches.map((m) => m.item);
    const seen = new Set(list.map((i) => i.id));

    if (currentDupeId && !seen.has(currentDupeId) && byId.has(currentDupeId)) {
      list.unshift(byId.get(currentDupeId));
    }

    return list;
  }

  function computeNoteCloseness(og, candidate) {
    if (candidate.ogId === og.id) return candidate.closeness;
    const cachedMatch = dupeMatcher.getDupesForOg(og.id, { limit: 14 }).find((m) => m.item.id === candidate.id);
    if (cachedMatch) return cachedMatch.score;
    const ogNorm = new Set(flattenNotes(og).map(normalizeNoteName));
    const dupeNorm = new Set(flattenNotes(candidate).map(normalizeNoteName));
    const shared = [...ogNorm].filter((n) => dupeNorm.has(n)).length;
    const union = new Set([...ogNorm, ...dupeNorm]).size || 1;
    return Math.max(58, Math.min(82, Math.round((shared / union) * 100) + 28));
  }

  function updateOrbitalGeometry() {
    if (!orbitalStageEl || orbitalItems.length === 0) return;

    const total = orbitalItems.length;
    let centerIdx = orbitalItems.findIndex((i) => i.id === currentDupeId);
    if (centerIdx < 0) centerIdx = 0;

    const isNarrow = window.innerWidth <= 640;
    const cards = orbitalStageEl.querySelectorAll('.orbital-card');
    cards.forEach((cardEl, idx) => {
      let diff = idx - centerIdx;
      if (total > 2) {
        if (diff > total / 2) diff -= total;
        if (diff < -total / 2) diff += total;
      }

      const abs = Math.abs(diff);
      const sign = diff === 0 ? 0 : diff > 0 ? 1 : -1;

      let ox = 0;
      let oy = -6;
      let oz = 46;
      let ory = 0;
      let oscale = 1.04;
      let oopacity = 1;
      let ozindex = 10;

      if (abs === 1) {
        ox = sign * (isNarrow ? 128 : 208);
        oy = 12;
        oz = -90;
        ory = -sign * 20;
        oscale = 0.85;
        oopacity = 0.88;
        ozindex = 6;
      } else if (abs === 2) {
        ox = sign * (isNarrow ? 210 : 368);
        oy = 28;
        oz = -195;
        ory = -sign * 34;
        oscale = 0.68;
        oopacity = 0.56;
        ozindex = 3;
      } else if (abs >= 3) {
        ox = sign * (isNarrow ? 260 : 440);
        oy = 40;
        oz = -280;
        ory = -sign * 44;
        oscale = 0.52;
        oopacity = 0;
        ozindex = 1;
      }

      cardEl.style.setProperty('--ox', `${ox}px`);
      cardEl.style.setProperty('--oy', `${oy}px`);
      cardEl.style.setProperty('--oz', `${oz}px`);
      cardEl.style.setProperty('--ory', `${ory}deg`);
      cardEl.style.setProperty('--oscale', String(oscale));
      cardEl.style.setProperty('--oopacity', String(oopacity));
      cardEl.style.setProperty('--ozindex', String(ozindex));
      cardEl.style.pointerEvents = abs >= 3 ? 'none' : 'auto';

      const isCenter = idx === centerIdx;
      cardEl.classList.toggle('is-center', isCenter);
      cardEl.setAttribute('aria-current', String(isCenter));
    });

    const counterEl = orbitalStageEl.querySelector('#orbital-counter-el');
    if (counterEl) {
      const nextText = `${centerIdx + 1} / ${total}`;
      if (counterEl.textContent !== nextText) {
        counterEl.textContent = nextText;
        counterEl.classList.remove('flap-update');
        void counterEl.offsetWidth;
        counterEl.classList.add('flap-update');
      }
    }
  }

  function renderOrbitalStage() {
    if (!orbitalStageEl) return;

    const nextItems = buildOrbitalItems();
    const nextKey = `${currentOgId}::${nextItems.map((i) => i.id).join('|')}`;
    const og = byId.get(currentOgId);
    const verifiedCount = dupes.filter((d) => d.ogId === currentOgId).length;

    orbitalItems = nextItems;

    if (orbitalTrackKey === nextKey && orbitalStageEl.querySelector('.orbital-track')) {
      updateOrbitalGeometry();
      return;
    }

    orbitalTrackKey = nextKey;
    orbitalStageEl.dataset.paused = String(!autoOrbitEnabled);

    const cardsHtml = orbitalItems
      .map((item) => {
        const score = og ? computeNoteCloseness(og, item) : item.closeness || 0;
        const badgeText = item.ogId === currentOgId ? `${score}% match` : `${score}% DNA`;
        return `
          <button type="button" class="orbital-card" data-orbital-id="${escapeHtml(item.id)}">
            <div class="orbital-bottle-well">
              <img
                src="${escapeHtml(item.image)}"
                alt="${escapeHtml(`${item.house} ${item.name} perfume bottle`)}"
                class="orbital-bottle-img"
                width="120"
                height="136"
                loading="lazy"
                decoding="async"
              >
            </div>
            <span class="orbital-card-score">${escapeHtml(badgeText)}</span>
            <span class="orbital-card-house">${escapeHtml(item.house)}</span>
            <span class="orbital-card-name">${escapeHtml(item.name)}</span>
            <span class="orbital-card-price">\$${item.priceUsd} · ${item.volumeMl}ml</span>
          </button>
        `;
      })
      .join('');

    orbitalStageEl.innerHTML = `
      <div class="orbital-stage-head">
        <div>
          <h3 class="orbital-stage-title">Orbital Dupe Carousel</h3>
          <p class="orbital-stage-sub">
            ${verifiedCount > 0 ? `${verifiedCount} verified ${verifiedCount === 1 ? 'dupe' : 'dupes'} matched` : `${orbitalItems.length} olfactory DNA dupes matched`} against ${escapeHtml(og?.house || '')} ${escapeHtml(og?.name || '')}. Click any orbiting flacon to bring it front and center.
          </p>
        </div>
        <div class="orbital-controls">
          <button type="button" class="orbital-nav-btn" data-orbital-step="-1" aria-label="Previous orbiting dupe">
            Prev
          </button>
          <span class="orbital-counter" id="orbital-counter-el">1 / ${orbitalItems.length}</span>
          <button type="button" class="orbital-nav-btn" data-orbital-step="1" aria-label="Next orbiting dupe">
            Next
          </button>
          <button
            type="button"
            class="orbital-orbit-toggle"
            id="orbital-auto-btn"
            aria-pressed="${String(autoOrbitEnabled)}"
          >
            ${autoOrbitEnabled ? 'Auto-orbit: On' : 'Auto-orbit: Paused'}
          </button>
        </div>
      </div>
      <div class="orbital-viewport" tabindex="0" aria-label="Orbital dupe carousel, use left and right arrow keys to rotate">
        <div class="orbital-ring-backdrop">${ORBITAL_SVG_BACKDROP}</div>
        <div class="orbital-track">${cardsHtml}</div>
      </div>
    `;

    updateOrbitalGeometry();
  }

  function stepOrbital(delta) {
    if (orbitalItems.length < 2) return;
    const currentIdx = Math.max(0, orbitalItems.findIndex((i) => i.id === currentDupeId));
    const nextIdx = (currentIdx + delta + orbitalItems.length) % orbitalItems.length;
    currentDupeId = orbitalItems[nextIdx].id;
    dupePickerApi.syncTrigger();
    updateOrbitalGeometry();
    renderDiagnosticStage();
  }

  function renderColumn(item, sharedSet, roleLabel) {
    const allNotes = flattenNotes(item);
    const chipsHtml = allNotes
      .map((note) => {
        const isShared = sharedSet.has(normalizeNoteName(note));
        const imgUrl = getNoteImageUrl(note);
        return `
          <button type="button" class="note-chip note-chip--interactive${isShared ? ' note-chip--shared' : ''}" data-quick-note="${escapeHtml(note)}" title="Filter catalog by ${escapeHtml(note)}">
            <img src="${escapeHtml(imgUrl)}" alt="" class="mini-note-thumb" width="18" height="18" loading="lazy">
            <span>${escapeHtml(note)}</span>
          </button>
        `;
      })
      .join('');

    const pricePerMl = (item.priceUsd / item.volumeMl).toFixed(2);

    return `
      <article class="comp-column">
        <div class="comp-fragrance-head">
          <div class="comp-bottle-plinth">
            ${TURNTABLE_RING_SVG}
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(`${item.house} ${item.name} perfume bottle`)}" class="bottle-photo" width="160" height="160" loading="lazy">
          </div>
          <div>
            <p class="comp-house">${escapeHtml(roleLabel)}: ${escapeHtml(item.house)}</p>
            <h3 class="comp-title">${escapeHtml(item.name)}</h3>
          </div>
        </div>

        <dl class="comp-metrics-list">
          <div class="comp-metric-row">
            <dt class="comp-metric-key">Concentration</dt>
            <dd class="comp-metric-val">${escapeHtml(item.concentration)}</dd>
          </div>
          <div class="comp-metric-row">
            <dt class="comp-metric-key">Street price</dt>
            <dd class="comp-metric-val mono-figure">\$${item.priceUsd} (${item.volumeMl}ml, \$${pricePerMl}/ml)</dd>
          </div>
          <div class="comp-metric-row">
            <dt class="comp-metric-key">Skin longevity</dt>
            <dd class="comp-metric-val mono-figure">${item.longevityHours} hrs</dd>
          </div>
          <div class="comp-metric-row">
            <dt class="comp-metric-key">Sillage</dt>
            <dd class="comp-metric-val">${escapeHtml(item.sillage)}</dd>
          </div>
        </dl>

        <p class="drawer-section-title" style="margin-bottom: var(--space-2);">Ingredients &amp; pyramid (highlighted = shared)</p>
        <div class="note-diff-chips">${chipsHtml}</div>

        <div style="margin-top: var(--space-4);">
          <button type="button" class="btn btn-secondary" data-open-dossier="${escapeHtml(item.id)}">
            Inspect full dossier
          </button>
        </div>
      </article>
    `;
  }

  function renderDiagnosticStage() {
    const og = byId.get(currentOgId);
    const dupe = byId.get(currentDupeId);
    if (!og || !dupe || !stageEl) return;

    const isDirectPair = dupe.ogId === og.id;
    const ogNormNotes = new Set(flattenNotes(og).map(normalizeNoteName));
    const dupeNormNotes = new Set(flattenNotes(dupe).map(normalizeNoteName));
    const sharedSet = new Set([...ogNormNotes].filter((n) => dupeNormNotes.has(n)));

    const unionSize = new Set([...ogNormNotes, ...dupeNormNotes]).size || 1;
    const noteOverlapPct = Math.round((sharedSet.size / unionSize) * 100);
    const displayedCloseness = computeNoteCloseness(og, dupe);
    const stages = isDirectPair
      ? dupe.closenessStages
      : {
          opening: Math.max(32, displayedCloseness - 6),
          heart: displayedCloseness,
          drydown: Math.min(82, displayedCloseness + 4)
        };

    const tier = getClosenessTier(displayedCloseness);
    const radius = 74;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - displayedCloseness / 100);
    const reduced = isReducedMotion();
    const startCloseness = reduced ? displayedCloseness : lastDisplayedCloseness;
    const startDashOffset = circumference * (1 - startCloseness / 100);

    const savings = og.priceUsd - dupe.priceUsd;
    const savingsHeadline =
      savings > 0
        ? `Save \$${savings} per bottle`
        : `Retails \$${Math.abs(savings)} above benchmark`;
    const savingsSub =
      savings > 0
        ? `${Math.round((savings / og.priceUsd) * 100)}% less than retail`
        : '';

    const verdictText = normalizeDupeCopy(
      isDirectPair
        ? dupe.verdict
        : `Cross-archive comparison: ${dupe.name} mirrors ${sharedSet.size} core notes (${noteOverlapPct}% botanical overlap) with ${og.name}.`
    );

    stageEl.innerHTML = `
      <div class="comparator-grid">
        ${renderColumn(og, sharedSet, 'Benchmark OG')}

        <div class="comp-center-panel" aria-live="polite">
          <span class="deco-corner deco-corner--tl">${CORNER_ORNAMENT_SVG}</span>
          <span class="deco-corner deco-corner--tr">${CORNER_ORNAMENT_SVG}</span>
          <span class="deco-corner deco-corner--bl">${CORNER_ORNAMENT_SVG}</span>
          <span class="deco-corner deco-corner--br">${CORNER_ORNAMENT_SVG}</span>

          ${renderAstrolabeMedallion({
            startCloseness,
            startDashOffset,
            circumference,
            radius,
            tierLabel: tier.label
          })}

          <div class="olfactory-triptych" aria-label="Olfactory closeness by wear stage">
            ${renderElixirVessel({
              key: 'opening',
              label: 'Opening',
              windowLabel: '0–15 min',
              pct: stages.opening,
              reduced
            })}
            ${renderElixirVessel({
              key: 'heart',
              label: 'Heart',
              windowLabel: '15m–3h',
              pct: stages.heart,
              reduced
            })}
            ${renderElixirVessel({
              key: 'drydown',
              label: 'Drydown',
              windowLabel: '3+ hrs',
              pct: stages.drydown,
              reduced
            })}
          </div>

          ${renderSavingsCartouche({ savingsHeadline, savingsSub })}
          <p class="comp-verdict">${escapeHtml(verdictText)}</p>
        </div>

        ${renderColumn(
          dupe,
          sharedSet,
          dupe.category === 'mykonos' || dupe.category === 'velixir'
            ? 'Indonesian House'
            : dupe.category === 'me-dupe'
              ? 'Middle Eastern Dupe'
              : `${dupe.house} Inspired`
        )}
      </div>
    `;

    lastDisplayedCloseness = displayedCloseness;
    const gaugeNumEl = stageEl.querySelector('.gauge-percent');
    animateNumber(gaugeNumEl, displayedCloseness, { suffix: '%', duration: 480 });

    if (!reduced) {
      const ringEl = stageEl.querySelector('.gauge-ring-progress');
      const vessels = stageEl.querySelectorAll('.elixir-liquid[data-target-scale]');
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (ringEl) ringEl.style.strokeDashoffset = dashOffset.toFixed(2);
          vessels.forEach((vessel) => {
            vessel.style.transform = `scaleY(${vessel.dataset.targetScale})`;
          });
        });
      });
    }
  }

  // Event wiring
  let pointerHoveringOrbital = false;
  let focusWithinOrbital = false;

  const onOrbitalClick = (event) => {
    const stepBtn = event.target.closest('[data-orbital-step]');
    if (stepBtn) {
      stepOrbital(Number(stepBtn.dataset.orbitalStep));
      return;
    }

    const autoBtn = event.target.closest('#orbital-auto-btn');
    if (autoBtn) {
      autoOrbitEnabled = !autoOrbitEnabled;
      autoBtn.setAttribute('aria-pressed', String(autoOrbitEnabled));
      autoBtn.textContent = autoOrbitEnabled ? 'Auto-orbit: On' : 'Auto-orbit: Paused';
      orbitalStageEl.dataset.paused = String(!autoOrbitEnabled);
      return;
    }

    const cardBtn = event.target.closest('[data-orbital-id]');
    if (cardBtn && cardBtn.dataset.orbitalId !== currentDupeId) {
      currentDupeId = cardBtn.dataset.orbitalId;
      dupePickerApi.syncTrigger();
      updateOrbitalGeometry();
      renderDiagnosticStage();
    }
  };

  const onOrbitalMouseEnter = () => { pointerHoveringOrbital = true; };
  const onOrbitalMouseLeave = () => { pointerHoveringOrbital = false; };
  const onOrbitalFocusIn = () => { focusWithinOrbital = true; };
  const onOrbitalFocusOut = () => {
    focusWithinOrbital = orbitalStageEl?.contains(document.activeElement) ?? false;
  };

  const onOrbitalKeydown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepOrbital(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepOrbital(1);
    }
  };

  orbitalStageEl?.addEventListener('click', onOrbitalClick);
  orbitalStageEl?.addEventListener('keydown', onOrbitalKeydown);
  orbitalStageEl?.addEventListener('mouseenter', onOrbitalMouseEnter);
  orbitalStageEl?.addEventListener('mouseleave', onOrbitalMouseLeave);
  orbitalStageEl?.addEventListener('focusin', onOrbitalFocusIn);
  orbitalStageEl?.addEventListener('focusout', onOrbitalFocusOut);

  const onStageClick = (event) => {
    const btn = event.target.closest('[data-open-dossier]');
    if (btn && onOpenDossier) {
      onOpenDossier(btn.dataset.openDossier);
      return;
    }
    const noteBtn = event.target.closest('[data-quick-note]');
    if (noteBtn && onSelectNote) {
      onSelectNote(noteBtn.dataset.quickNote);
    }
  };
  stageEl?.addEventListener('click', onStageClick);

  const onDocClick = (event) => {
    if (!ogPickerApi.contains(event.target) && !dupePickerApi.contains(event.target)) {
      closeAllPickers();
    }
  };

  const onDocKeydown = (event) => {
    if (event.key === 'Escape') {
      closeAllPickers();
    }
  };

  const onResize = () => updateOrbitalGeometry();

  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onDocKeydown);
  window.addEventListener('resize', onResize);

  orbitalTimerId = window.setInterval(() => {
    if (!autoOrbitEnabled || pointerHoveringOrbital || focusWithinOrbital || document.hidden) return;
    if (ogPickerEl?.dataset.open === 'true' || dupePickerEl?.dataset.open === 'true') return;
    stepOrbital(1);
  }, 4200);

  // Initial paint
  ogPickerApi.syncTrigger();
  dupePickerApi.syncTrigger();
  renderOrbitalStage();
  renderDiagnosticStage();

  return {
    getCurrentPair() {
      return { ogId: currentOgId, dupeId: currentDupeId };
    },
    pickRandomVerifiedPair() {
      const highTier = dupes.filter((d) => d.closeness >= 88 && d.ogId !== currentOgId);
      const pool = highTier.length > 0 ? highTier : dupes.filter((d) => d.ogId !== currentOgId);
      const source = pool.length > 0 ? pool : dupes;
      if (source.length === 0) return null;
      const picked = source[Math.floor(Math.random() * source.length)];
      this.comparePair(picked.ogId, picked.id, { scroll: false });
      return { ogId: picked.ogId, dupeId: picked.id };
    },
    comparePair(ogId, dupeId, { scroll = true } = {}) {
      if (byId.has(ogId)) {
        currentOgId = ogId;
      }
      syncDupeForCurrentOg();
      if (dupeId && byId.has(dupeId)) {
        currentDupeId = dupeId;
      }
      ogPickerApi.syncTrigger();
      dupePickerApi.syncTrigger();
      renderOrbitalStage();
      renderDiagnosticStage();
      if (scroll) {
        document.getElementById('comparator')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    destroy() {
      if (orbitalTimerId !== null) {
        window.clearInterval(orbitalTimerId);
        orbitalTimerId = null;
      }
      orbitalStageEl?.removeEventListener('click', onOrbitalClick);
      orbitalStageEl?.removeEventListener('keydown', onOrbitalKeydown);
      orbitalStageEl?.removeEventListener('mouseenter', onOrbitalMouseEnter);
      orbitalStageEl?.removeEventListener('mouseleave', onOrbitalMouseLeave);
      orbitalStageEl?.removeEventListener('focusin', onOrbitalFocusIn);
      orbitalStageEl?.removeEventListener('focusout', onOrbitalFocusOut);
      stageEl?.removeEventListener('click', onStageClick);
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onDocKeydown);
      window.removeEventListener('resize', onResize);
    }
  };
}
