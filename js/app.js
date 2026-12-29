/**
 * SILLAGE Main Application Controller (Full Multi-Brand Art Deco Showcase)
 * - Loads full 6,253-bottle catalog via loadCatalog() (fallback to bundled 233)
 * - Features 5 Ceremonial Realm Tabs + Visual Art Deco Maison Showcase Cards
 *   with flagship bottle portraits, inline house filter, and Active Maison Banner
 * - Supports By-House grouped display with per-house expansion & Flat Grid pagination
 * - Always-visible header search bar (No Ctrl+K)
 */

import { BUNDLED_FRAGRANCES, loadCatalog, getClosenessTier } from './data/fragrances.js';
import { DECO_ORNAMENTS, ICONS } from './flacons.js';
import { NOTE_GALLERY, getNoteImageUrl } from './notes-media.js';
import { initSillageCanvas } from './sillage-canvas.js';
import { createComparator, escapeHtml, normalizeDupeCopy } from './comparator.js';
import { createDupeMatcher } from './dupe-matcher.js';
import {
  animateNumber,
  debounce,
  initDecoDividers,
  initHeroScrollParallax,
  initMagneticButtons,
  initPointerTilt,
  initScrollChoreography,
  isReducedMotion,
  triggerStaggerEntrance
} from './motion.js';

let FRAGRANCES = BUNDLED_FRAGRANCES;
let byId = new Map();
let dupesByOg = new Map();
let SEARCH_INDEX = [];
let noteCountsMap = new Map();
let dupeMatcher = null;

const HERO_CYCLE_MS = 4500;

const SPOTLIGHT_PAIRS = [
  {
    ogId: 'pdm-althair',
    dupeId: 'french-avenue-liquid-brun',
    noteSummary: 'Bourbon vanilla, cinnamon, orange blossom, praline'
  },
  {
    ogId: 'lv-imagination',
    dupeId: 'mykonos-inception',
    noteSummary: 'Citron, ginger, Tunisian neroli, black tea'
  },
  {
    ogId: 'ex-nihilo-blue-talisman',
    dupeId: 'velixir-icarus',
    noteSummary: 'Pear, Calabrian bergamot, ginger, Akigalawood'
  },
  {
    ogId: 'creed-aventus',
    dupeId: 'armaf-cdnim-le',
    noteSummary: 'Pineapple, bergamot, smoky birch, ambergris'
  },
  {
    ogId: 'kilian-angels-share',
    dupeId: 'french-avenue-royal-blend',
    noteSummary: 'Cognac, cinnamon, praline, oak, vanilla'
  },
  {
    ogId: 'mfk-br540-extrait',
    dupeId: 'armaf-cdn-untold',
    noteSummary: 'Saffron, bitter almond, cedar, ambergris'
  },
  {
    ogId: 'pdm-layton',
    dupeId: 'al-haramain-detour-noir',
    noteSummary: 'Crisp apple, lavender, cardamom, vanilla'
  },
  {
    ogId: 'dior-sauvage-elixir',
    dupeId: 'lattafa-asad',
    noteSummary: 'Nutmeg, cinnamon, lavender, amber, sandalwood'
  }
];

const SHELF_STORAGE_KEY = 'sillage-shelf-v1';

function loadSavedShelf() {
  try {
    const raw = localStorage.getItem(SHELF_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((id) => typeof id === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

const state = {
  category: 'all',
  house: 'all',
  maisonQuery: '',
  showAllMaisons: false,
  showAllHouseGroups: false,
  includeLinkedClones: true,
  shelfOnly: false,
  savedIds: loadSavedShelf(),
  viewMode: 'by-house',
  expandedHouses: new Set(),
  gridLimit: 24,
  season: 'all',
  minCloseness: '0',
  sortBy: 'featured',
  searchQuery: '',
  activeNote: '',
  activeSpotlight: 0,
  theme: 'ivory'
};

// DOM References
const rootEl = document.documentElement;
const brandCrestSlot = document.getElementById('brand-crest-slot');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIconSlot = document.getElementById('theme-icon-slot');
const themeLabelSlot = document.getElementById('theme-label-slot');

const headerSearchInput = document.getElementById('header-search-input');
const headerSearchIcon = document.getElementById('header-search-icon');
const headerSearchPopover = document.getElementById('header-search-popover');

const heroVisualStageEl = document.querySelector('.hero-visual-stage');
const heroCycleFillEl = document.getElementById('hero-cycle-fill');
const heroMatchMetaEl = document.querySelector('.hero-match-meta');
const heroOgImgEl = document.getElementById('hero-og-img');
const heroOgCaptionEl = document.getElementById('hero-og-caption');
const heroDupeImgEl = document.getElementById('hero-dupe-img');
const heroDupeRoleEl = document.getElementById('hero-dupe-role');
const heroDupeCaptionEl = document.getElementById('hero-dupe-caption');
const heroDualBottlesEl = document.getElementById('hero-dual-bottles');
const heroMatchPairEl = document.getElementById('hero-match-pair');
const heroMatchSubEl = document.getElementById('hero-match-sub');
const heroMatchScoreEl = document.getElementById('hero-match-score');
const heroCompareBtn = document.getElementById('hero-compare-btn');
const heroLedeCopyEl = document.getElementById('hero-lede-copy');

const categoryBarEl = document.getElementById('category-segmented-bar');
const categoryGliderEl = document.getElementById('category-glider');
const maisonShowcaseGridEl = document.getElementById('maison-showcase-grid');
const maisonSearchInputEl = document.getElementById('maison-search-input');
const maisonDirectoryMetaEl = document.getElementById('maison-directory-meta');
const toggleAllMaisonsBtn = document.getElementById('toggle-all-maisons-btn');
const activeMaisonBannerSlot = document.getElementById('active-maison-banner-slot');

const includeClonesCheckbox = document.getElementById('include-clones-checkbox');
const shelfFilterBtn = document.getElementById('shelf-filter-btn');
const shelfIconSlot = document.getElementById('shelf-icon-slot');
const shelfLabelSlot = document.getElementById('shelf-label-slot');
const viewByHouseBtn = document.getElementById('view-by-house-btn');
const viewGridBtn = document.getElementById('view-grid-btn');

const comparatorSurpriseBtn = document.getElementById('comparator-surprise-btn');
const comparatorShareBtn = document.getElementById('comparator-share-btn');
const surpriseIconSlot = document.getElementById('surprise-icon-slot');
const shareIconSlot = document.getElementById('share-icon-slot');
const backToTopBtn = document.getElementById('back-to-top-btn');
const sillageToastEl = document.getElementById('sillage-toast');

const archiveSearchInput = document.getElementById('archive-search-input');
const archiveSearchIcon = document.getElementById('archive-search-icon');
const seasonFilterEl = document.getElementById('season-filter');
const closenessFilterEl = document.getElementById('closeness-filter');
const sortSelectEl = document.getElementById('sort-select');
const resultsCountEl = document.getElementById('results-count');
const activeNoteChipSlot = document.getElementById('active-note-chip-slot');
const concordanceStageEl = document.getElementById('concordance-stage');

const noteGalleryGridEl = document.getElementById('note-gallery-grid');

const dossierDrawerEl = document.getElementById('dossier-drawer');
const dossierBodyEl = document.getElementById('dossier-body');
const dossierCloseBtn = document.getElementById('dossier-close-btn');

let lastFocusedBeforeModal = null;
let comparatorApi = null;
let toastTimerId = null;
let popoverHighlightIdx = -1;

function showToast(message) {
  if (!sillageToastEl) return;
  if (toastTimerId !== null) window.clearTimeout(toastTimerId);
  sillageToastEl.textContent = message;
  sillageToastEl.dataset.open = 'true';
  toastTimerId = window.setTimeout(() => {
    sillageToastEl.dataset.open = 'false';
    toastTimerId = null;
  }, 2400);
}

async function copyShareUrl(url, successMsg) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(successMsg);
  } catch {
    showToast('Unable to copy link');
  }
}

function saveShelfToStorage() {
  try {
    localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify([...state.savedIds]));
  } catch {
    // ignore storage quota/privacy restrictions
  }
}

function renderSaveBtnContents(btn, isSaved) {
  const icon = isSaved ? ICONS.bookmarkFilled : ICONS.bookmark;
  btn.setAttribute('aria-pressed', String(isSaved));
  btn.setAttribute('aria-label', isSaved ? 'Remove from saved shelf' : 'Save to shelf');
  if (btn.classList.contains('drawer-save-btn')) {
    btn.innerHTML = `${icon}<span>${isSaved ? 'Saved' : 'Save to Shelf'}</span>`;
  } else {
    btn.innerHTML = icon;
  }
}

function syncShelfToggleButton() {
  if (!shelfFilterBtn) return;
  shelfFilterBtn.setAttribute('aria-pressed', String(state.shelfOnly));
  if (shelfIconSlot) shelfIconSlot.innerHTML = state.shelfOnly ? ICONS.bookmarkFilled : ICONS.bookmark;
  if (shelfLabelSlot) shelfLabelSlot.textContent = `Saved Shelf (${state.savedIds.size})`;
}

function toggleSaveBottle(id) {
  if (!id) return;
  let saved = false;
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    saved = false;
  } else {
    state.savedIds.add(id);
    saved = true;
  }
  saveShelfToStorage();
  syncShelfToggleButton();
  document.querySelectorAll(`[data-toggle-save="${CSS.escape(id)}"]`).forEach((btn) => {
    renderSaveBtnContents(btn, saved);
  });
  if (state.shelfOnly) {
    renderArchive({ instant: true });
  }
  showToast(saved ? 'Saved to your shelf' : 'Removed from your shelf');
}

function syncHouseUrlParam(houseName) {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('og');
    url.searchParams.delete('dupe');
    url.searchParams.delete('bottle');
    if (houseName && houseName !== 'all') {
      url.searchParams.set('house', houseName);
    } else {
      url.searchParams.delete('house');
    }
    window.history.replaceState(null, '', url.pathname + (url.search || '') + url.hash);
  } catch {
    // ignore history errors
  }
}

function rebuildIndexes(list) {
  FRAGRANCES = list;
  byId = new Map(FRAGRANCES.map((f) => [f.id, f]));
  dupesByOg = new Map();
  for (const item of FRAGRANCES) {
    if (item.ogId) {
      const arr = dupesByOg.get(item.ogId) || [];
      arr.push(item);
      dupesByOg.set(item.ogId, arr);
    }
  }
  SEARCH_INDEX = FRAGRANCES.map((item) => {
    const og = item.ogId ? byId.get(item.ogId) : null;
    const allNotes = [...item.notes.top, ...item.notes.heart, ...item.notes.base];
    return {
      id: item.id,
      blob: [
        item.name,
        item.house,
        item.origin,
        item.family,
        item.summary,
        og ? `${og.name} ${og.house}` : '',
        ...allNotes
      ]
        .join(' ')
        .toLowerCase(),
      allNotesLower: allNotes.map((n) => n.toLowerCase())
    };
  });

  // Precompute all 42 Note Gallery counts once per catalog load (O(1) lookup on render)
  noteCountsMap = new Map();
  for (const item of NOTE_GALLERY) {
    const target = item.key.toLowerCase().replace(/\(.*?\)/g, '').trim();
    const count = SEARCH_INDEX.filter((entry) => entry.allNotesLower.some((n) => n.includes(target))).length;
    noteCountsMap.set(item.key.toLowerCase(), count);
  }
  dupeMatcher = createDupeMatcher(FRAGRANCES);
}

function matchesRealm(item, realm) {
  if (realm === 'all') return true;
  if (realm === 'indonesian') return item.category === 'mykonos' || item.category === 'velixir';
  return item.category === realm;
}

// =========================================================================
// Theme Handling
// =========================================================================

function applyTheme(themeName, canvasApi) {
  state.theme = themeName === 'noir' ? 'noir' : 'ivory';
  if (state.theme === 'noir') {
    rootEl.setAttribute('data-theme', 'noir');
    if (themeIconSlot) themeIconSlot.innerHTML = ICONS.sun;
    if (themeLabelSlot) themeLabelSlot.textContent = 'Ivory Deco';
  } else {
    rootEl.removeAttribute('data-theme');
    if (themeIconSlot) themeIconSlot.innerHTML = ICONS.moon;
    if (themeLabelSlot) themeLabelSlot.textContent = 'Midnight Deco';
  }
  try {
    localStorage.setItem('sillage-theme-v2', state.theme);
  } catch {
    // ignore
  }
  canvasApi?.redrawTheme();
}

// =========================================================================
// Hero Dual-Bottle Spotlight
// =========================================================================

function preloadSpotlightPair(idx) {
  const pair = SPOTLIGHT_PAIRS[idx % SPOTLIGHT_PAIRS.length];
  if (!pair) return;
  const og = byId.get(pair.ogId);
  const dupe = byId.get(pair.dupeId);
  if (og?.image) {
    const img = new Image();
    img.src = og.image;
  }
  if (dupe?.image) {
    const img = new Image();
    img.src = dupe.image;
  }
}

function restartHeroCycleBar() {
  if (!heroCycleFillEl) return;
  heroCycleFillEl.classList.remove('is-running');
  if (isReducedMotion()) return;
  void heroCycleFillEl.offsetWidth;
  heroCycleFillEl.classList.add('is-running');
}

function renderHeroSpotlight(idx) {
  const safeIdx = ((idx % SPOTLIGHT_PAIRS.length) + SPOTLIGHT_PAIRS.length) % SPOTLIGHT_PAIRS.length;
  state.activeSpotlight = safeIdx;
  const pair = SPOTLIGHT_PAIRS[safeIdx];
  const og = byId.get(pair.ogId);
  const dupe = byId.get(pair.dupeId);
  if (!og || !dupe) return;

  heroOgImgEl.src = og.image;
  heroOgImgEl.alt = `${og.house} ${og.name} original bottle`;
  heroOgCaptionEl.textContent = `${og.house} ${og.name}`;
  heroOgImgEl.closest('[data-hero-dossier]')?.setAttribute('aria-label', `Inspect ${og.house} ${og.name} dossier`);

  heroDupeImgEl.src = dupe.image;
  heroDupeImgEl.alt = `${dupe.house} ${dupe.name} bottle`;
  if (heroDupeRoleEl) {
    heroDupeRoleEl.textContent =
      dupe.category === 'mykonos' || dupe.category === 'velixir' || dupe.origin === 'Indonesia'
        ? 'Indonesian House'
        : dupe.category === 'me-dupe'
          ? 'Middle Eastern Dupe'
          : dupe.origin || 'Inspired Release';
  }
  heroDupeCaptionEl.textContent = `${dupe.house} ${dupe.name}`;
  heroDupeImgEl.closest('[data-hero-dossier]')?.setAttribute('aria-label', `Inspect ${dupe.house} ${dupe.name} dossier`);

  if (!isReducedMotion()) {
    heroDualBottlesEl.classList.remove('bottle-swap-anim');
    void heroDualBottlesEl.offsetWidth;
    heroDualBottlesEl.classList.add('bottle-swap-anim');
    if (heroMatchMetaEl) {
      heroMatchMetaEl.classList.remove('bottle-swap-anim');
      void heroMatchMetaEl.offsetWidth;
      heroMatchMetaEl.classList.add('bottle-swap-anim');
    }
  }

  heroMatchPairEl.textContent = `${og.house} ${og.name} vs. ${dupe.house} ${dupe.name}`;
  heroMatchSubEl.textContent = `Key notes: ${pair.noteSummary} (Retail \$${og.priceUsd} vs. \$${dupe.priceUsd})`;
  animateNumber(heroMatchScoreEl, dupe.closeness, { suffix: '%', duration: 480 });

  restartHeroCycleBar();
  preloadSpotlightPair(safeIdx + 1);
}

// =========================================================================
// Header Search Bar + Live Bottle Popover (No Ctrl+K)
// =========================================================================

function renderHeaderSearchPopover(query) {
  popoverHighlightIdx = -1;
  const q = query.trim().toLowerCase();
  if (!q) {
    headerSearchPopover.dataset.open = 'false';
    headerSearchPopover.innerHTML = '';
    return;
  }

  const matchedIds = new Set(SEARCH_INDEX.filter((e) => e.blob.includes(q)).map((e) => e.id));
  const matches = FRAGRANCES.filter((f) => matchedIds.has(f.id)).slice(0, 10);

  if (matches.length === 0) {
    headerSearchPopover.innerHTML = `<p style="padding: var(--space-3); font-size: var(--text-sm); color: var(--ink-muted);">No matching fragrances or notes.</p>`;
  } else {
    headerSearchPopover.innerHTML = matches
      .map((item) => {
        const rightMeta = item.closeness ? `${item.closeness}% match` : `${item.house}`;
        return `
          <button type="button" class="search-popover-item" data-popover-id="${escapeHtml(item.id)}" aria-selected="false">
            <img src="${escapeHtml(item.image)}" alt="" class="search-popover-thumb" width="36" height="40">
            <div style="min-width: 0; flex: 1 1 auto;">
              <div style="font-weight: 600; color: var(--ink-primary); font-size: var(--text-sm);">${escapeHtml(item.house)} ${escapeHtml(item.name)}</div>
              <div style="font-size: var(--text-xs); color: var(--ink-muted);">${escapeHtml(item.notes.top.slice(0, 3).join(', '))}</div>
            </div>
            <span class="mono-figure" style="font-size: var(--text-xs); color: var(--deco-gold-ink); flex-shrink: 0;">${escapeHtml(rightMeta)}</span>
          </button>
        `;
      })
      .join('');
  }
  headerSearchPopover.dataset.open = 'true';
}

function updatePopoverHighlight(nextIdx) {
  const items = [...headerSearchPopover.querySelectorAll('.search-popover-item')];
  if (items.length === 0) {
    popoverHighlightIdx = -1;
    return;
  }
  popoverHighlightIdx = ((nextIdx % items.length) + items.length) % items.length;
  items.forEach((btn, i) => {
    const active = i === popoverHighlightIdx;
    btn.classList.toggle('is-highlighted', active);
    btn.setAttribute('aria-selected', String(active));
    if (active) btn.scrollIntoView({ block: 'nearest' });
  });
}

function syncSearchInputs(val, sourceEl, { instant = true } = {}) {
  state.searchQuery = val;
  state.gridLimit = 24;
  if (sourceEl !== headerSearchInput && headerSearchInput.value !== val) headerSearchInput.value = val;
  if (sourceEl !== archiveSearchInput && archiveSearchInput.value !== val) archiveSearchInput.value = val;
  renderArchive({ instant });
}

// =========================================================================
// Ceremonial Realm Tabs & Visual Art Deco Maison Showcase
// =========================================================================

function syncCategoryCounts() {
  const counts = { all: FRAGRANCES.length, niche: 0, indonesian: 0, designer: 0, 'me-dupe': 0 };
  const houses = new Set();
  for (const item of FRAGRANCES) {
    houses.add(item.house);
    if (item.category === 'mykonos' || item.category === 'velixir') counts.indonesian += 1;
    else if (counts[item.category] !== undefined) counts[item.category] += 1;
  }
  const labels = {
    all: `All Realms (${counts.all})`,
    niche: `Niche Maisons (${counts.niche})`,
    indonesian: `Indonesian: Mykonos & Velixir (${counts.indonesian})`,
    designer: `Designer Icons (${counts.designer})`,
    'me-dupe': `Middle Eastern (${counts['me-dupe']})`
  };
  categoryBarEl.querySelectorAll('[data-category]').forEach((btn) => {
    const key = btn.dataset.category;
    if (labels[key]) btn.textContent = labels[key];
  });
  if (heroLedeCopyEl) {
    heroLedeCopyEl.textContent = `Explore ${counts.all.toLocaleString()} real-photo bottles across ${houses.size} perfume houses and dupes.`;
  }
}

function updateCategoryGlider() {
  const activeBtn = categoryBarEl?.querySelector('[aria-pressed="true"]');
  if (!activeBtn || !categoryGliderEl) return;
  categoryGliderEl.style.width = `${activeBtn.offsetWidth}px`;
  categoryGliderEl.style.height = `${activeBtn.offsetHeight}px`;
  categoryGliderEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
}

function renderMaisonShowcase() {
  const pool = FRAGRANCES.filter((f) => matchesRealm(f, state.category));
  const houseMap = new Map();

  for (const item of pool) {
    if (!houseMap.has(item.house)) {
      houseMap.set(item.house, {
        house: item.house,
        origin: item.origin,
        count: 0,
        flagshipImage: item.image
      });
    }
    const entry = houseMap.get(item.house);
    entry.count += 1;
    // Prefer local curated bottle image as flagship portrait if available
    if (item.image.startsWith('./assets/bottles/') && !entry.flagshipImage.startsWith('./assets/bottles/')) {
      entry.flagshipImage = item.image;
    }
  }

  if (state.house !== 'all' && !houseMap.has(state.house)) {
    state.house = 'all';
  }

  let houses = [...houseMap.values()].sort((a, b) => b.count - a.count || a.house.localeCompare(b.house));

  const q = state.maisonQuery.trim().toLowerCase();
  if (q) {
    houses = houses.filter((h) => h.house.toLowerCase().includes(q) || h.origin.toLowerCase().includes(q));
  }

  const totalHouses = houseMap.size;
  const limit = state.showAllMaisons || q ? houses.length : 12;
  const visibleHouses = houses.slice(0, limit);

  if (maisonDirectoryMetaEl) {
    maisonDirectoryMetaEl.textContent = `${totalHouses} ${totalHouses === 1 ? 'house' : 'houses'} in this realm (${pool.length.toLocaleString()} bottles)`;
  }

  if (toggleAllMaisonsBtn) {
    if (houses.length <= 12 && !state.showAllMaisons) {
      toggleAllMaisonsBtn.style.display = 'none';
    } else {
      toggleAllMaisonsBtn.style.display = 'inline-flex';
      toggleAllMaisonsBtn.textContent = state.showAllMaisons ? 'Show top 12 houses' : `Show all ${totalHouses} houses`;
    }
  }

  const allCard = !q
    ? `
    <button type="button" class="maison-card" data-house="all" aria-pressed="${String(state.house === 'all')}">
      <div class="maison-card-pedestal">
        <img src="${escapeHtml(pool[0]?.image || './assets/bottles/creed-aventus.jpg')}" alt="" class="maison-card-img" width="56" height="64">
      </div>
      <span class="maison-card-title">All Maisons</span>
      <span class="maison-card-meta">
        <span>Full Realm</span>
        <span class="maison-card-count">${pool.length.toLocaleString()}</span>
      </span>
    </button>
  `
    : '';

  const houseCards = visibleHouses
    .map(
      (h) => `
      <button type="button" class="maison-card" data-house="${escapeHtml(h.house)}" aria-pressed="${String(state.house === h.house)}">
        <div class="maison-card-pedestal">
          <img src="${escapeHtml(h.flagshipImage)}" alt="${escapeHtml(h.house)} flagship bottle" class="maison-card-img" width="56" height="64">
        </div>
        <span class="maison-card-title">${escapeHtml(h.house)}</span>
        <span class="maison-card-meta">
          <span>${escapeHtml(h.origin)}</span>
          <span class="maison-card-count">${h.count}</span>
        </span>
      </button>
    `
    )
    .join('');

  if (!allCard && !houseCards) {
    maisonShowcaseGridEl.innerHTML = `<p style="grid-column: 1 / -1; color: var(--ink-muted); font-size: var(--text-sm);">No houses match "${escapeHtml(state.maisonQuery)}".</p>`;
  } else {
    maisonShowcaseGridEl.innerHTML = allCard + houseCards;
    triggerStaggerEntrance(maisonShowcaseGridEl, '.maison-card');
  }

  renderActiveMaisonBanner(houseMap);
}

function renderActiveMaisonBanner(houseMap) {
  if (state.house === 'all') {
    activeMaisonBannerSlot.innerHTML = '';
    return;
  }
  const info = houseMap.get(state.house);
  if (!info) {
    activeMaisonBannerSlot.innerHTML = '';
    return;
  }

  const houseBottles = FRAGRANCES.filter((f) => f.house === state.house);
  const noteFreq = new Map();
  for (const b of houseBottles) {
    for (const n of [...b.notes.top, ...b.notes.heart, ...b.notes.base]) {
      noteFreq.set(n, (noteFreq.get(n) || 0) + 1);
    }
  }
  const topNotes = [...noteFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n]) => n);

  activeMaisonBannerSlot.innerHTML = `
    <div class="active-maison-banner">
      <div class="active-maison-lead">
        <div class="active-maison-bottle">
          <img src="${escapeHtml(info.flagshipImage)}" alt="${escapeHtml(info.house)}" class="bottle-photo" width="56" height="64">
        </div>
        <div>
          <span class="card-house">${escapeHtml(info.origin)} Maison Showcase</span>
          <h3 class="active-maison-name">${escapeHtml(info.house)}</h3>
          <span class="maison-card-count">${info.count} cataloged releases</span>
        </div>
      </div>

      <div class="active-maison-notes">
        ${topNotes
          .map(
            (n) => `
          <button type="button" class="mini-note-pill mini-note-pill--interactive" data-quick-note="${escapeHtml(n)}" title="Filter catalog by ${escapeHtml(n)}">
            <img src="${escapeHtml(getNoteImageUrl(n))}" alt="" class="mini-note-thumb" width="18" height="18">
            <span>${escapeHtml(n)}</span>
          </button>
        `
          )
          .join('')}
        <button type="button" class="btn btn-secondary" id="jump-to-maisons-btn">Switch house</button>
        <button type="button" class="btn btn-secondary" id="clear-selected-house-btn">All Maisons</button>
      </div>
    </div>
  `;
}

// =========================================================================
// Filtering & Rendering Concordance
// =========================================================================

function getFilteredFragrances() {
  const q = state.searchQuery.trim().toLowerCase();
  const noteFilter = state.activeNote.trim().toLowerCase().replace(/\(.*?\)/g, '').trim();
  const minClose = Number(state.minCloseness) || 0;

  const matchingIds = new Set();
  for (const entry of SEARCH_INDEX) {
    if (q && !entry.blob.includes(q)) continue;
    if (noteFilter && !entry.allNotesLower.some((n) => n.includes(noteFilter))) continue;
    matchingIds.add(entry.id);
  }

  const selectedHouseOgIds = new Set();
  if (state.house !== 'all') {
    for (const f of FRAGRANCES) {
      if (f.house === state.house) selectedHouseOgIds.add(f.id);
    }
  }

  const filtered = FRAGRANCES.filter((item) => {
    if (!matchingIds.has(item.id)) return false;

    if (state.shelfOnly) {
      if (!state.savedIds.has(item.id)) return false;
    } else if (state.house !== 'all') {
      const isDirectHouse = item.house === state.house;
      const isLinkedClone = state.includeLinkedClones && item.ogId && selectedHouseOgIds.has(item.ogId);
      if (!isDirectHouse && !isLinkedClone) return false;
      if (isDirectHouse && !matchesRealm(item, state.category)) return false;
    } else if (!matchesRealm(item, state.category)) {
      return false;
    }

    if (state.season !== 'all' && !item.seasons.includes(state.season)) return false;
    if (minClose > 0 && (!item.closeness || item.closeness < minClose)) return false;
    return true;
  });

  if (state.sortBy === 'closeness-desc') {
    filtered.sort((a, b) => (b.closeness || 0) - (a.closeness || 0));
  } else if (state.sortBy === 'price-asc') {
    filtered.sort((a, b) => a.priceUsd - b.priceUsd);
  } else if (state.sortBy === 'longevity-desc') {
    filtered.sort((a, b) => b.longevityHours - a.longevityHours);
  }

  return filtered;
}

function originLabel(category) {
  if (category === 'niche') return { cls: 'origin-badge--niche', text: 'Niche Maison' };
  if (category === 'designer') return { cls: 'origin-badge--designer', text: 'Designer Icon' };
  if (category === 'mykonos') return { cls: 'origin-badge--mykonos', text: 'Indonesian · Mykonos' };
  if (category === 'velixir') return { cls: 'origin-badge--velixir', text: 'Indonesian · Velixir' };
  return { cls: 'origin-badge--me-dupe', text: 'Middle Eastern' };
}

function renderCard(item) {
  const badge = originLabel(item.category);
  let matchBlockHtml = '';

  if (item.ogId && item.closeness) {
    const og = byId.get(item.ogId);
    const tier = getClosenessTier(item.closeness);
    matchBlockHtml = `
      <div class="card-match-row">
        <div class="match-header">
          <span class="match-target-label">
            Dupes <span class="match-target-name">${escapeHtml(og ? `${og.house} ${og.name}` : '')}</span>
          </span>
          <span class="match-percent match-percent--${tier.key}">${item.closeness}%</span>
        </div>
        <div class="meter-track">
          <div class="meter-fill meter-fill--${tier.key}" data-target-scale="${(item.closeness / 100).toFixed(3)}" style="transform: scaleX(0);"></div>
        </div>
      </div>
    `;
  } else if (item.category === 'niche' || item.category === 'designer') {
    const dupes = dupesByOg.get(item.id) || [];
    const topVerified = [...dupes].sort((a, b) => b.closeness - a.closeness)[0];
    const bestMatch = topVerified
      ? { item: topVerified, score: topVerified.closeness, isVerified: true }
      : dupeMatcher?.getBestDupeForOg(item.id);
    const labelText = dupes.length > 0
      ? `${dupes.length} verified ${dupes.length === 1 ? 'dupe' : 'dupes'}`
      : bestMatch
        ? `Closest DNA dupe: ${bestMatch.item.house} ${bestMatch.item.name}`
        : 'Maison Edition';
    const scoreText = topVerified
      ? `Up to ${topVerified.closeness}%`
      : bestMatch
        ? `${bestMatch.score}% DNA`
        : escapeHtml(item.family);
    const targetScale = ((bestMatch?.score || 100) / 100).toFixed(3);
    matchBlockHtml = `
      <div class="card-match-row">
        <div class="match-header">
          <span class="match-target-label">${escapeHtml(labelText)}</span>
          <span class="match-percent match-percent--close">${scoreText}</span>
        </div>
        <div class="meter-track">
          <div class="meter-fill meter-fill--close" data-target-scale="${targetScale}" style="transform: scaleX(0);"></div>
        </div>
      </div>
    `;
  } else {
    matchBlockHtml = `
      <div class="card-match-row">
        <div class="match-header">
          <span class="match-target-label">Signature Accord</span>
          <span class="match-percent match-percent--close">${escapeHtml(item.family)}</span>
        </div>
        <div class="meter-track">
          <div class="meter-fill meter-fill--close" data-target-scale="0.85" style="transform: scaleX(0);"></div>
        </div>
      </div>
    `;
  }

  const keyIngredients = [...new Set([item.notes.top[0], item.notes.heart[0], item.notes.base[0]].filter(Boolean))];
  const keyChipsHtml = keyIngredients
    .map(
      (n) => `
      <button type="button" class="mini-note-pill mini-note-pill--interactive" data-quick-note="${escapeHtml(n)}" title="Filter catalog by ${escapeHtml(n)}">
        <img src="${escapeHtml(getNoteImageUrl(n))}" alt="" class="mini-note-thumb" width="18" height="18" loading="lazy">
        <span>${escapeHtml(n)}</span>
      </button>
    `
    )
    .join('');

  const isSaved = state.savedIds.has(item.id);

  let compareAction = `<button type="button" class="btn btn-secondary" data-open-dossier="${escapeHtml(item.id)}">Notes</button>`;
  if (item.ogId) {
    compareAction = `<button type="button" class="btn btn-secondary" data-compare-og="${escapeHtml(item.ogId)}" data-compare-dupe="${escapeHtml(item.id)}">Compare to OG</button>`;
  } else if (item.category === 'niche' || item.category === 'designer') {
    const topDupe = dupeMatcher?.getBestDupeForOg(item.id);
    if (topDupe) {
      compareAction = `<button type="button" class="btn btn-secondary" data-compare-og="${escapeHtml(item.id)}" data-compare-dupe="${escapeHtml(topDupe.item.id)}">Compare dupes</button>`;
    } else {
      compareAction = `<button type="button" class="btn btn-secondary" data-compare-og="${escapeHtml(item.id)}">Compare dupes</button>`;
    }
  }

  return `
    <article class="concordance-card reveal-item is-visible" data-card-id="${escapeHtml(item.id)}">
      <div>
        <div class="card-bottle-stage">
          <button
            type="button"
            class="card-save-btn"
            data-toggle-save="${escapeHtml(item.id)}"
            aria-pressed="${String(isSaved)}"
            aria-label="${isSaved ? 'Remove from saved shelf' : 'Save to shelf'}"
          >
            ${isSaved ? ICONS.bookmarkFilled : ICONS.bookmark}
          </button>
          <img
            src="${escapeHtml(item.image)}"
            alt="${escapeHtml(`${item.house} ${item.name} original bottle`)}"
            class="bottle-photo"
            width="160"
            height="160"
            loading="lazy"
            decoding="async"
          >
        </div>

        <div class="card-identity-block" style="margin-top: var(--space-4);">
          <p class="card-house">${escapeHtml(item.house)}</p>
          <h3 class="card-name">${escapeHtml(item.name)}</h3>
          <div class="card-tag-row">
            <span class="origin-badge ${badge.cls}">${badge.text}</span>
            <span class="concentration-text">${escapeHtml(item.concentration)}</span>
          </div>
        </div>
      </div>

      ${matchBlockHtml}

      <div class="card-ingredients-strip">${keyChipsHtml}</div>

      <div class="card-notes-list">
        <div class="note-tier-row">
          <span class="note-tier-label">Top</span>
          <span class="note-tier-items">${escapeHtml(item.notes.top.join(', '))}</span>
        </div>
        <div class="note-tier-row">
          <span class="note-tier-label">Heart</span>
          <span class="note-tier-items">${escapeHtml(item.notes.heart.join(', '))}</span>
        </div>
        <div class="note-tier-row">
          <span class="note-tier-label">Base</span>
          <span class="note-tier-items">${escapeHtml(item.notes.base.join(', '))}</span>
        </div>
      </div>

      <div>
        <div class="card-footer-stats" style="margin-bottom: var(--space-3);">
          <div class="card-stat-pair">
            <span class="mono-figure">\$${item.priceUsd} / ${item.volumeMl}ml</span>
            <span class="mono-figure">${item.longevityHours}h wear</span>
          </div>
          <span>${escapeHtml(item.sillage)}</span>
        </div>

        <div class="card-actions-row">
          <button type="button" class="btn btn-primary" data-open-dossier="${escapeHtml(item.id)}">
            Dossier
          </button>
          ${compareAction}
        </div>
      </div>
    </article>
  `;
}

function renderArchive({ instant = false } = {}) {
  const list = getFilteredFragrances();
  resultsCountEl.textContent = `Showing ${list.length.toLocaleString()} of ${FRAGRANCES.length.toLocaleString()} cataloged fragrances`;

  const hasAnyFilter =
    state.category !== 'all' ||
    state.house !== 'all' ||
    Boolean(state.searchQuery.trim()) ||
    Boolean(state.activeNote) ||
    state.season !== 'all' ||
    state.minCloseness !== '0' ||
    state.shelfOnly;

  const chips = [];
  if (state.shelfOnly) {
    chips.push(`<button type="button" class="active-note-pill" id="clear-shelf-filter-btn">Saved Shelf (exit)</button>`);
  }
  if (state.activeNote) {
    chips.push(`<button type="button" class="active-note-pill" id="clear-note-filter-btn">Ingredient: ${escapeHtml(state.activeNote)} (clear)</button>`);
  }
  if (hasAnyFilter) {
    chips.push(`<button type="button" class="clear-filters-pill" id="inline-clear-filters-btn">Reset filters</button>`);
  }
  activeNoteChipSlot.innerHTML = chips.join('');

  if (list.length === 0) {
    if (state.shelfOnly && state.savedIds.size === 0) {
      concordanceStageEl.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state-title">Your collector shelf is empty</h3>
          <p class="empty-state-copy">Bookmark bottles across any maison or dossier to build your personal comparison shelf.</p>
          <button type="button" class="btn btn-primary" id="reset-all-filters-btn">Browse full catalog</button>
        </div>
      `;
    } else {
      concordanceStageEl.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-state-title">No bottles match those filters</h3>
          <p class="empty-state-copy">Try clearing the house or ingredient filter to inspect all ${FRAGRANCES.length.toLocaleString()} fragrances.</p>
          <button type="button" class="btn btn-primary" id="reset-all-filters-btn">Reset all filters</button>
        </div>
      `;
    }
    return;
  }

  if (state.viewMode === 'by-house' && state.sortBy === 'featured') {
    const groups = new Map();
    for (const item of list) {
      const groupKey =
        state.house !== 'all' && item.house !== state.house
          ? `Verified Dupes of ${state.house}`
          : item.house;
      const arr = groups.get(groupKey) || [];
      arr.push(item);
      groups.set(groupKey, arr);
    }

    const groupEntries = [...groups.entries()];
    const capHouses =
      state.house === 'all' &&
      !state.searchQuery.trim() &&
      !state.activeNote &&
      !state.showAllHouseGroups &&
      groupEntries.length > 12;
    const visibleGroups = capHouses ? groupEntries.slice(0, 12) : groupEntries;
    const remainingHouses = groupEntries.length - visibleGroups.length;

    const sectionsHtml = visibleGroups
      .map(([groupName, items]) => {
        const defaultCap = state.house !== 'all' || state.category === 'indonesian' ? 24 : 4;
        const isExpanded = state.expandedHouses.has(groupName) || items.length <= defaultCap;
        const visibleItems = isExpanded ? items : items.slice(0, defaultCap);
        const remaining = items.length - visibleItems.length;
        const originTag = items[0]?.origin || '';

        return `
          <section class="maison-group" aria-label="${escapeHtml(groupName)}">
            <div class="maison-group-header">
              <div class="maison-group-title-wrap">
                <h3 class="maison-group-title">${escapeHtml(groupName)}</h3>
                <span class="maison-group-meta">${escapeHtml(originTag)}</span>
              </div>
              <span class="house-chip-count">${items.length.toLocaleString()} ${items.length === 1 ? 'bottle' : 'bottles'}</span>
            </div>

            <div class="concordance-grid">
              ${visibleItems.map(renderCard).join('')}
            </div>

            ${
              remaining > 0
                ? `
              <div class="maison-expand-bar">
                <button type="button" class="btn btn-secondary" data-expand-house="${escapeHtml(groupName)}">
                  Show all ${items.length.toLocaleString()} ${escapeHtml(groupName)} bottles
                </button>
              </div>
            `
                : ''
            }
          </section>
        `;
      })
      .join('');

    concordanceStageEl.innerHTML = `
      <div class="house-sections-stack">${sectionsHtml}</div>
      ${
        remainingHouses > 0
          ? `
        <div class="maison-expand-bar" style="margin-top: var(--space-8);">
          <button type="button" class="btn btn-secondary" id="show-all-house-groups-btn">
            Show all ${groupEntries.length} houses (${remainingHouses} more)
          </button>
        </div>
      `
          : ''
      }
    `;
    triggerStaggerEntrance(concordanceStageEl, '.concordance-card', { instant });
    return;
  }

  const shown = list.slice(0, state.gridLimit);
  const remaining = list.length - shown.length;
  concordanceStageEl.innerHTML = `
    <div class="concordance-grid">
      ${shown.map(renderCard).join('')}
    </div>
    ${
      remaining > 0
        ? `
      <div class="maison-expand-bar" style="margin-top: var(--space-8);">
        <button type="button" class="btn btn-secondary" id="load-more-grid-btn">
          Show ${Math.min(24, remaining)} more bottles (${remaining.toLocaleString()} remaining)
        </button>
      </div>
    `
        : ''
    }
  `;
  triggerStaggerEntrance(concordanceStageEl, '.concordance-card', { instant });
}

// =========================================================================
// Botanical Note Gallery
// =========================================================================

function renderNoteGallery() {
  noteGalleryGridEl.innerHTML = NOTE_GALLERY.map((item) => {
    const isPressed = state.activeNote.toLowerCase() === item.key.toLowerCase();
    const count = noteCountsMap.get(item.key.toLowerCase()) || 0;
    return `
      <button
        type="button"
        class="note-photo-card"
        data-note-filter="${escapeHtml(item.key)}"
        aria-pressed="${String(isPressed)}"
      >
        <div class="note-photo-frame">
          <img
            src="./assets/notes/${escapeHtml(item.slug)}.jpg"
            alt="${escapeHtml(item.key)} perfumery ingredient"
            class="note-photo-img"
            width="320"
            height="200"
            loading="lazy"
            decoding="async"
          >
        </div>
        <div class="note-photo-body">
          <div class="note-photo-top">
            <span class="note-photo-title">${escapeHtml(item.key)}</span>
            <span class="note-count-num">${count.toLocaleString()}</span>
          </div>
          <span class="note-photo-origin">${escapeHtml(item.originNote)}</span>
        </div>
      </button>
    `;
  }).join('');
  triggerStaggerEntrance(noteGalleryGridEl, '.note-photo-card');
}

// =========================================================================
// Slide-Over Olfactory Dossier Drawer
// =========================================================================

function filterByNote(noteName, { scroll = true } = {}) {
  const cleaned = String(noteName || '').trim();
  if (!cleaned) return;
  state.activeNote = cleaned;
  if (state.shelfOnly && state.savedIds.size === 0) {
    state.shelfOnly = false;
    syncShelfToggleButton();
  }
  if (dossierDrawerEl.dataset.open === 'true') {
    closeDossier();
  }
  renderNoteGallery();
  renderArchive();
  if (scroll) {
    document.getElementById('concordance')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function resetAllFilters() {
  state.category = 'all';
  state.house = 'all';
  state.maisonQuery = '';
  state.showAllHouseGroups = false;
  state.shelfOnly = false;
  state.expandedHouses.clear();
  state.gridLimit = 24;
  state.season = 'all';
  state.minCloseness = '0';
  state.sortBy = 'featured';
  state.searchQuery = '';
  state.activeNote = '';
  headerSearchInput.value = '';
  archiveSearchInput.value = '';
  maisonSearchInputEl.value = '';
  headerSearchPopover.dataset.open = 'false';
  seasonFilterEl.value = 'all';
  closenessFilterEl.value = '0';
  sortSelectEl.value = 'featured';
  categoryBarEl.querySelectorAll('[data-category]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.category === 'all'));
  });
  syncHouseUrlParam('all');
  syncShelfToggleButton();
  updateCategoryGlider();
  renderMaisonShowcase();
  renderNoteGallery();
  renderArchive();
}

function renderNoteChipsRow(notes) {
  return `
    <div class="note-diff-chips" style="margin-top: var(--space-2);">
      ${notes
        .map(
          (note) => `
        <button type="button" class="mini-note-pill mini-note-pill--interactive" data-quick-note="${escapeHtml(note)}" title="Filter catalog by ${escapeHtml(note)}">
          <img src="${escapeHtml(getNoteImageUrl(note))}" alt="" class="mini-note-thumb" width="18" height="18">
          <span>${escapeHtml(note)}</span>
        </button>
      `
        )
        .join('')}
    </div>
  `;
}

function openDossier(id) {
  const item = byId.get(id);
  if (!item) return;

  lastFocusedBeforeModal = document.activeElement;
  const badge = originLabel(item.category);
  const og = item.ogId ? byId.get(item.ogId) : null;
  const relatedDupes = dupesByOg.get(item.id) || [];

  const accordHtml = item.accords
    .map(
      (acc) => `
      <div class="accord-row">
        <span class="accord-name">${escapeHtml(acc.name)}</span>
        <div class="meter-track">
          <div class="meter-fill meter-fill--close" data-target-scale="${(acc.weight / 100).toFixed(3)}" style="transform: scaleX(${isReducedMotion() ? (acc.weight / 100).toFixed(3) : '0'});"></div>
        </div>
        <span class="accord-val">${acc.weight}%</span>
      </div>
    `
    )
    .join('');

  let relationSectionHtml = '';
  if (item.ogId && og) {
    const tier = getClosenessTier(item.closeness);
    relationSectionHtml = `
      <div class="drawer-section">
        <h3 class="drawer-section-title">Benchmark comparison</h3>
        <div class="comp-savings-banner mono-figure">
          ${item.closeness}% overall closeness to ${escapeHtml(og.house)} ${escapeHtml(og.name)} (${tier.label})
        </div>
        <p style="font-size: var(--text-sm); color: var(--ink-secondary);">${escapeHtml(normalizeDupeCopy(item.verdict || ''))}</p>
        <div class="card-actions-row">
          <button type="button" class="btn btn-primary" data-drawer-compare-og="${escapeHtml(og.id)}" data-drawer-compare-dupe="${escapeHtml(item.id)}">
            Load in Comparator
          </button>
          <button type="button" class="btn btn-secondary" data-open-dossier="${escapeHtml(og.id)}">
            View OG Dossier
          </button>
        </div>
      </div>
    `;
  } else if (item.category === 'niche' || item.category === 'designer') {
    const matchedDupes = dupeMatcher?.getDupesForOg(item.id, { limit: 6 }) || [];
    if (matchedDupes.length > 0) {
      const verifiedCount = matchedDupes.filter((m) => m.isVerified).length;
      const dupeButtons = matchedDupes
        .map(
          ({ item: d, score, isVerified }) => `
          <div class="drawer-dupe-item">
            <button type="button" style="display: flex; align-items: center; gap: var(--space-3); flex: 1; text-align: left;" data-open-dossier="${escapeHtml(d.id)}">
              <img src="${escapeHtml(d.image)}" alt="" class="search-popover-thumb" width="36" height="40">
              <div>
                <div style="font-weight: 600; color: var(--ink-primary);">${escapeHtml(d.house)} ${escapeHtml(d.name)}</div>
                <div style="font-size: var(--text-xs); color: var(--ink-muted);">\$${d.priceUsd} (${d.volumeMl}ml) · ${isVerified ? 'Verified Dupe' : 'DNA Match'}</div>
              </div>
            </button>
            <div style="display: flex; align-items: center; gap: var(--space-2); flex-shrink: 0;">
              <span class="match-percent match-percent--${getClosenessTier(score).key}">${score}%</span>
              <button type="button" class="btn btn-secondary" data-drawer-compare-og="${escapeHtml(item.id)}" data-drawer-compare-dupe="${escapeHtml(d.id)}">Compare</button>
            </div>
          </div>
        `
        )
        .join('');

      const heading =
        verifiedCount > 0
          ? `Verified &amp; DNA dupes (${matchedDupes.length})`
          : `Closest olfactory DNA dupes (${matchedDupes.length})`;
      relationSectionHtml = `
        <div class="drawer-section">
          <h3 class="drawer-section-title">${heading}</h3>
          <div class="drawer-dupe-list">${dupeButtons}</div>
        </div>
      `;
    }
  }

  const isSaved = state.savedIds.has(item.id);

  dossierBodyEl.innerHTML = `
    <div class="drawer-bottle-hero">
      <div class="drawer-bottle-frame">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(`${item.house} ${item.name} original bottle`)}" class="bottle-photo" width="96" height="110">
      </div>
      <div style="min-width: 0; flex: 1 1 auto;">
        <span class="origin-badge ${badge.cls}">${badge.text}</span>
        <p class="card-house" style="margin-top: var(--space-2);">${escapeHtml(item.house)} (${item.year})</p>
        <h2 class="comp-title" id="dossier-title">${escapeHtml(item.name)}</h2>
        <div class="drawer-quick-actions">
          <button
            type="button"
            class="btn btn-secondary drawer-save-btn"
            data-toggle-save="${escapeHtml(item.id)}"
            aria-pressed="${String(isSaved)}"
            aria-label="${isSaved ? 'Remove from saved shelf' : 'Save to shelf'}"
          >
            ${isSaved ? ICONS.bookmarkFilled : ICONS.bookmark}<span>${isSaved ? 'Saved' : 'Save to Shelf'}</span>
          </button>
          <button type="button" class="btn btn-ghost" data-copy-bottle-link="${escapeHtml(item.id)}">
            ${ICONS.share}<span>Copy link</span>
          </button>
        </div>
      </div>
    </div>

    <p style="font-size: var(--text-base); color: var(--ink-secondary);">${escapeHtml(item.summary)}</p>

    <dl class="comp-metrics-list">
      <div class="comp-metric-row">
        <dt class="comp-metric-key">Family &amp; leaning</dt>
        <dd class="comp-metric-val">${escapeHtml(item.family)} (${escapeHtml(item.gender)})</dd>
      </div>
      <div class="comp-metric-row">
        <dt class="comp-metric-key">Concentration</dt>
        <dd class="comp-metric-val">${escapeHtml(item.concentration)}</dd>
      </div>
      <div class="comp-metric-row">
        <dt class="comp-metric-key">Price &amp; volume</dt>
        <dd class="comp-metric-val mono-figure">\$${item.priceUsd} / ${item.volumeMl}ml</dd>
      </div>
      <div class="comp-metric-row">
        <dt class="comp-metric-key">Longevity &amp; sillage</dt>
        <dd class="comp-metric-val mono-figure">${item.longevityHours} hrs (${escapeHtml(item.sillage)})</dd>
      </div>
      <div class="comp-metric-row">
        <dt class="comp-metric-key">Best seasons</dt>
        <dd class="comp-metric-val">${escapeHtml(item.seasons.join(', '))}</dd>
      </div>
    </dl>

    <div class="drawer-section">
      <h3 class="drawer-section-title">Notes &amp; botanical ingredients</h3>
      <div class="pyramid-tiers">
        <div class="pyramid-tier-btn is-active" data-tier-panel="top">
          <button type="button" class="pyramid-tier-trigger" data-tier-btn="top" aria-expanded="true">Top Notes (0 to 15 min)</button>
          ${renderNoteChipsRow(item.notes.top)}
        </div>
        <div class="pyramid-tier-btn" data-tier-panel="heart">
          <button type="button" class="pyramid-tier-trigger" data-tier-btn="heart" aria-expanded="false">Heart Notes (15 min to 3 hrs)</button>
          ${renderNoteChipsRow(item.notes.heart)}
        </div>
        <div class="pyramid-tier-btn" data-tier-panel="base">
          <button type="button" class="pyramid-tier-trigger" data-tier-btn="base" aria-expanded="false">Base Drydown (3+ hrs)</button>
          ${renderNoteChipsRow(item.notes.base)}
        </div>
      </div>
    </div>

    <div class="drawer-section">
      <h3 class="drawer-section-title">Dominant accords</h3>
      <div class="accord-bars">${accordHtml}</div>
    </div>

    ${relationSectionHtml}
  `;

  dossierBodyEl.querySelectorAll('[data-drawer-compare-og]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeDossier();
      comparatorApi?.comparePair(btn.dataset.drawerCompareOg, btn.dataset.drawerCompareDupe);
    });
  });

  document.body.style.overflow = 'hidden';
  dossierDrawerEl.dataset.open = 'true';
  dossierDrawerEl.setAttribute('aria-hidden', 'false');
  triggerStaggerEntrance(dossierBodyEl, '.drawer-section');
  window.requestAnimationFrame(() => {
    if (dossierDrawerEl.dataset.open === 'true') {
      dossierCloseBtn.focus();
    }
  });
}

function closeDossier() {
  dossierDrawerEl.dataset.open = 'false';
  dossierDrawerEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (lastFocusedBeforeModal instanceof HTMLElement) {
    lastFocusedBeforeModal.focus();
  }
}

// =========================================================================
// Boot & Async Full-Catalog Hydration
// =========================================================================

async function boot() {
  document.documentElement.classList.add('js-motion-ready');

  if (brandCrestSlot) brandCrestSlot.innerHTML = DECO_ORNAMENTS.crestMark;
  if (headerSearchIcon) headerSearchIcon.innerHTML = ICONS.search;
  if (archiveSearchIcon) archiveSearchIcon.innerHTML = ICONS.search;
  if (dossierCloseBtn) dossierCloseBtn.innerHTML = ICONS.close;
  if (surpriseIconSlot) surpriseIconSlot.innerHTML = ICONS.shuffle;
  if (shareIconSlot) shareIconSlot.innerHTML = ICONS.share;
  if (backToTopBtn) backToTopBtn.innerHTML = ICONS.arrowUp;
  syncShelfToggleButton();
  document.querySelectorAll('[data-deco-divider]').forEach((el) => {
    el.innerHTML = DECO_ORNAMENTS.sunburstDivider;
  });

  rebuildIndexes(BUNDLED_FRAGRANCES);

  const canvasApi = initSillageCanvas(
    document.getElementById('hero-sillage-canvas'),
    document.getElementById('hero-stage')
  );

  let savedTheme = 'ivory';
  try {
    savedTheme = localStorage.getItem('sillage-theme-v2') || 'ivory';
  } catch {
    savedTheme = 'ivory';
  }
  applyTheme(savedTheme, canvasApi);

  themeToggleBtn.addEventListener('click', () => {
    const next = state.theme === 'ivory' ? 'noir' : 'ivory';
    applyTheme(next, canvasApi);
  });

  function hydrateAllViews() {
    syncCategoryCounts();
    updateCategoryGlider();
    renderMaisonShowcase();
    renderNoteGallery();
    renderArchive();
    comparatorApi?.destroy?.();
    comparatorApi = createComparator({
      fragrances: FRAGRANCES,
      ogPickerEl: document.getElementById('og-picker'),
      dupePickerEl: document.getElementById('dupe-picker'),
      orbitalStageEl: document.getElementById('orbital-clone-stage'),
      stageEl: document.getElementById('comparator-stage'),
      onOpenDossier: (id) => openDossier(id),
      onSelectNote: (note) => filterByNote(note)
    });
  }

  function applyUrlParams() {
    let params;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const houseParam = params.get('house');
    const ogParam = params.get('og');
    const dupeParam = params.get('dupe');
    const bottleParam = params.get('bottle');

    if (houseParam && FRAGRANCES.some((f) => f.house === houseParam)) {
      state.house = houseParam;
      state.expandedHouses.clear();
      renderMaisonShowcase();
      renderArchive();
      window.requestAnimationFrame(() => {
        activeMaisonBannerSlot?.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }

    if (ogParam && byId.has(ogParam)) {
      const hasDupe = dupeParam && byId.has(dupeParam);
      comparatorApi?.comparePair(ogParam, hasDupe ? dupeParam : null, { scroll: false });
    }

    if (bottleParam && byId.has(bottleParam)) {
      openDossier(bottleParam);
    }
  }

  // Hero Auto-Cycling Spotlight (pauses on hover/focus/hidden/reduced-motion)
  let heroHovered = false;
  let heroFocused = false;
  let heroPaused = false;
  const syncHeroPause = () => {
    heroPaused = heroHovered || heroFocused;
    if (heroVisualStageEl) {
      heroVisualStageEl.dataset.paused = String(heroPaused);
    }
  };
  if (heroVisualStageEl) {
    heroVisualStageEl.addEventListener('mouseenter', () => {
      heroHovered = true;
      syncHeroPause();
    });
    heroVisualStageEl.addEventListener('mouseleave', () => {
      heroHovered = false;
      syncHeroPause();
    });
    heroVisualStageEl.addEventListener('focusin', () => {
      heroFocused = true;
      syncHeroPause();
    });
    heroVisualStageEl.addEventListener('focusout', () => {
      heroFocused = heroVisualStageEl.contains(document.activeElement);
      syncHeroPause();
    });
  }
  renderHeroSpotlight(0);
  window.setInterval(() => {
    if (isReducedMotion() || document.hidden || heroPaused) return;
    renderHeroSpotlight(state.activeSpotlight + 1);
  }, HERO_CYCLE_MS);

  heroCompareBtn.addEventListener('click', () => {
    const pair = SPOTLIGHT_PAIRS[state.activeSpotlight];
    if (pair) comparatorApi?.comparePair(pair.ogId, pair.dupeId);
  });

  if (heroDualBottlesEl) {
    const openHeroPlinthDossier = (el) => {
      const pair = SPOTLIGHT_PAIRS[state.activeSpotlight] || SPOTLIGHT_PAIRS[0];
      if (!pair) return;
      const targetId = el.dataset.heroDossier === 'dupe' ? pair.dupeId : pair.ogId;
      openDossier(targetId);
    };
    heroDualBottlesEl.addEventListener('click', (e) => {
      const plinth = e.target.closest('[data-hero-dossier]');
      if (plinth) openHeroPlinthDossier(plinth);
    });
    heroDualBottlesEl.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const plinth = e.target.closest('[data-hero-dossier]');
      if (plinth) {
        e.preventDefault();
        openHeroPlinthDossier(plinth);
      }
    });
  }

  comparatorSurpriseBtn?.addEventListener('click', () => {
    comparatorApi?.pickRandomVerifiedPair();
    showToast('Loaded verified pairing');
  });

  comparatorShareBtn?.addEventListener('click', () => {
    const pair = comparatorApi?.getCurrentPair();
    if (!pair?.ogId) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?og=${encodeURIComponent(pair.ogId)}&dupe=${encodeURIComponent(pair.dupeId || '')}#comparator`;
    copyShareUrl(shareUrl, 'Copied comparison link');
  });

  // Header Always-Visible Search Bar (Debounced for INP)
  const onHeaderSearch = debounce(() => {
    syncSearchInputs(headerSearchInput.value, headerSearchInput, { instant: true });
    renderHeaderSearchPopover(headerSearchInput.value);
  }, 150);
  headerSearchInput.addEventListener('input', onHeaderSearch);

  headerSearchInput.addEventListener('focus', () => {
    if (headerSearchInput.value.trim()) renderHeaderSearchPopover(headerSearchInput.value);
  });

  headerSearchInput.addEventListener('keydown', (e) => {
    if (headerSearchPopover.dataset.open !== 'true') return;
    const items = [...headerSearchPopover.querySelectorAll('.search-popover-item')];
    if (items.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      updatePopoverHighlight(popoverHighlightIdx + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updatePopoverHighlight(popoverHighlightIdx <= 0 ? items.length - 1 : popoverHighlightIdx - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      const targetBtn = popoverHighlightIdx >= 0 ? items[popoverHighlightIdx] : items[0];
      if (targetBtn?.dataset.popoverId) {
        headerSearchPopover.dataset.open = 'false';
        openDossier(targetBtn.dataset.popoverId);
      }
    }
  });

  headerSearchPopover.addEventListener('click', (e) => {
    const itemBtn = e.target.closest('[data-popover-id]');
    if (!itemBtn) return;
    headerSearchPopover.dataset.open = 'false';
    openDossier(itemBtn.dataset.popoverId);
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-search-wrap')) {
      headerSearchPopover.dataset.open = 'false';
    }
  });

  // Realm Segmented Bar
  categoryBarEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    state.house = 'all';
    state.maisonQuery = '';
    if (maisonSearchInputEl) maisonSearchInputEl.value = '';
    state.showAllHouseGroups = false;
    state.expandedHouses.clear();
    state.gridLimit = 24;
    syncHouseUrlParam('all');
    categoryBarEl.querySelectorAll('[data-category]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    updateCategoryGlider();
    renderMaisonShowcase();
    renderArchive();
  });

  window.addEventListener('resize', updateCategoryGlider, { passive: true });
  if (categoryBarEl && 'ResizeObserver' in window) {
    new ResizeObserver(updateCategoryGlider).observe(categoryBarEl);
  }

  // Maison Showcase Events (auto-scroll straight to the selected house's perfumes)
  maisonShowcaseGridEl.addEventListener('click', (e) => {
    const card = e.target.closest('[data-house]');
    if (!card) return;
    const pickedHouse = card.dataset.house;
    state.house = pickedHouse;
    state.shelfOnly = false;
    syncShelfToggleButton();
    state.expandedHouses.clear();
    state.gridLimit = 24;
    if (pickedHouse !== 'all') {
      state.showAllMaisons = false;
    }
    syncHouseUrlParam(pickedHouse);
    renderMaisonShowcase();
    renderArchive();
    if (pickedHouse !== 'all') {
      window.requestAnimationFrame(() => {
        activeMaisonBannerSlot?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  });

  const onMaisonSearch = debounce(() => {
    state.maisonQuery = maisonSearchInputEl.value;
    renderMaisonShowcase();
  }, 150);
  maisonSearchInputEl.addEventListener('input', onMaisonSearch);

  toggleAllMaisonsBtn.addEventListener('click', () => {
    state.showAllMaisons = !state.showAllMaisons;
    renderMaisonShowcase();
  });

  activeMaisonBannerSlot.addEventListener('click', (e) => {
    const quickNoteBtn = e.target.closest('[data-quick-note]');
    if (quickNoteBtn) {
      filterByNote(quickNoteBtn.dataset.quickNote);
      return;
    }
    if (e.target.closest('#jump-to-maisons-btn')) {
      document.querySelector('.maison-showcase-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (e.target.closest('#clear-selected-house-btn')) {
      state.house = 'all';
      state.expandedHouses.clear();
      syncHouseUrlParam('all');
      renderMaisonShowcase();
      renderArchive();
    }
  });

  includeClonesCheckbox.addEventListener('change', () => {
    state.includeLinkedClones = includeClonesCheckbox.checked;
    renderArchive();
  });

  shelfFilterBtn?.addEventListener('click', () => {
    state.shelfOnly = !state.shelfOnly;
    syncShelfToggleButton();
    renderArchive({ instant: true });
  });

  viewByHouseBtn.addEventListener('click', () => {
    state.viewMode = 'by-house';
    viewByHouseBtn.setAttribute('aria-pressed', 'true');
    viewGridBtn.setAttribute('aria-pressed', 'false');
    renderArchive();
  });

  viewGridBtn.addEventListener('click', () => {
    state.viewMode = 'grid';
    viewByHouseBtn.setAttribute('aria-pressed', 'false');
    viewGridBtn.setAttribute('aria-pressed', 'true');
    renderArchive();
  });

  // Workbench Search & Filters (Debounced Search + Frequency-of-Use Instant Updates)
  const onArchiveSearch = debounce(() => {
    syncSearchInputs(archiveSearchInput.value, archiveSearchInput, { instant: true });
  }, 150);
  archiveSearchInput.addEventListener('input', onArchiveSearch);

  seasonFilterEl.addEventListener('change', () => {
    state.season = seasonFilterEl.value;
    renderArchive({ instant: true });
  });

  closenessFilterEl.addEventListener('change', () => {
    state.minCloseness = closenessFilterEl.value;
    renderArchive({ instant: true });
  });

  sortSelectEl.addEventListener('change', () => {
    state.sortBy = sortSelectEl.value;
    renderArchive({ instant: true });
  });

  activeNoteChipSlot.addEventListener('click', (e) => {
    if (e.target.closest('#clear-note-filter-btn')) {
      state.activeNote = '';
      renderNoteGallery();
      renderArchive();
      return;
    }
    if (e.target.closest('#clear-shelf-filter-btn')) {
      state.shelfOnly = false;
      syncShelfToggleButton();
      renderArchive({ instant: true });
      return;
    }
    if (e.target.closest('#inline-clear-filters-btn')) {
      resetAllFilters();
    }
  });

  concordanceStageEl.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('[data-toggle-save]');
    if (saveBtn) {
      e.stopPropagation();
      toggleSaveBottle(saveBtn.dataset.toggleSave);
      return;
    }
    const quickNoteBtn = e.target.closest('[data-quick-note]');
    if (quickNoteBtn) {
      filterByNote(quickNoteBtn.dataset.quickNote, { scroll: false });
      return;
    }
    const dossierBtn = e.target.closest('[data-open-dossier]');
    if (dossierBtn) {
      openDossier(dossierBtn.dataset.openDossier);
      return;
    }
    const compareBtn = e.target.closest('[data-compare-og]');
    if (compareBtn) {
      comparatorApi?.comparePair(compareBtn.dataset.compareOg, compareBtn.dataset.compareDupe || null);
      return;
    }
    const expandHouseBtn = e.target.closest('[data-expand-house]');
    if (expandHouseBtn) {
      state.expandedHouses.add(expandHouseBtn.dataset.expandHouse);
      renderArchive();
      return;
    }
    if (e.target.closest('#load-more-grid-btn')) {
      state.gridLimit += 24;
      renderArchive({ instant: true });
      return;
    }
    if (e.target.closest('#show-all-house-groups-btn')) {
      state.showAllHouseGroups = true;
      renderArchive({ instant: true });
      return;
    }
    if (e.target.closest('#reset-all-filters-btn')) {
      resetAllFilters();
    }
  });

  // Note Gallery
  noteGalleryGridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-note-filter]');
    if (!btn) return;
    const picked = btn.dataset.noteFilter;
    state.activeNote = state.activeNote === picked ? '' : picked;
    renderNoteGallery();
    renderArchive();
    if (state.activeNote) {
      document.getElementById('concordance')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Dossier Drawer Interactions, Focus Trap & Escape Close
  dossierCloseBtn.addEventListener('click', closeDossier);
  dossierDrawerEl.addEventListener('click', (e) => {
    if (e.target.hasAttribute('data-close-modal')) {
      closeDossier();
      return;
    }
    const saveBtn = e.target.closest('[data-toggle-save]');
    if (saveBtn) {
      toggleSaveBottle(saveBtn.dataset.toggleSave);
      return;
    }
    const copyBtn = e.target.closest('[data-copy-bottle-link]');
    if (copyBtn) {
      const bottleId = copyBtn.dataset.copyBottleLink;
      const shareUrl = `${window.location.origin}${window.location.pathname}?bottle=${encodeURIComponent(bottleId)}`;
      copyShareUrl(shareUrl, 'Copied bottle link');
      return;
    }
    const quickNoteBtn = e.target.closest('[data-quick-note]');
    if (quickNoteBtn) {
      filterByNote(quickNoteBtn.dataset.quickNote);
      return;
    }
    const tierTrigger = e.target.closest('[data-tier-btn]');
    if (tierTrigger) {
      const targetKey = tierTrigger.dataset.tierBtn;
      dossierBodyEl.querySelectorAll('[data-tier-btn]').forEach((b) => {
        const active = b.dataset.tierBtn === targetKey;
        b.setAttribute('aria-expanded', String(active));
        b.closest('[data-tier-panel]')?.classList.toggle('is-active', active);
      });
      return;
    }
    const nextDossier = e.target.closest('[data-open-dossier]');
    if (nextDossier) openDossier(nextDossier.dataset.openDossier);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      headerSearchPopover.dataset.open = 'false';
      if (dossierDrawerEl.dataset.open === 'true') closeDossier();
      return;
    }
    if (e.key === 'Tab' && dossierDrawerEl.dataset.open === 'true') {
      const focusable = [
        ...dossierDrawerEl.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')
      ].filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dossierDrawerEl.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !dossierDrawerEl.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Progressive Reveal
  const revealNodes = document.querySelectorAll('.reveal-item');
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08 }
    );
    revealNodes.forEach((node) => revealObs.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }

  initScrollChoreography();
  initDecoDividers();
  initPointerTilt();
  initMagneticButtons();
  initHeroScrollParallax();

  // Paint immediately with bundled 233 bottles, then upgrade smoothly to full 6,237 catalog
  hydrateAllViews();
  const fullCatalog = await loadCatalog();
  if (fullCatalog.length > FRAGRANCES.length) {
    rebuildIndexes(fullCatalog);
    hydrateAllViews();
  }
  applyUrlParams();
}

boot();
