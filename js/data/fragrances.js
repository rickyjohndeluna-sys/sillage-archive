/**
 * Combined SILLAGE Catalog Loader
 * Loads the full 6,253-bottle multi-brand catalog from ./data/catalog.json
 * with instant fallback to the bundled 233 curated/official releases.
 */

import { NICHE_DESIGNER_ME } from './niche-designer-me.js';
import { MYKONOS_FRAGRANCES } from './mykonos.js';
import { VELIXIR_FRAGRANCES } from './velixir.js';

export const BUNDLED_FRAGRANCES = [
  ...NICHE_DESIGNER_ME,
  ...MYKONOS_FRAGRANCES,
  ...VELIXIR_FRAGRANCES
].map((item) =>
  item.house === 'Yves Saint Laurent (Le Vestiaire)' ? { ...item, house: 'Yves Saint Laurent' } : item
);

export async function loadCatalog() {
  try {
    const res = await fetch('./data/catalog.json');
    if (!res.ok) return BUNDLED_FRAGRANCES;
    const data = await res.json();
    return Array.isArray(data) && data.length > 0 ? data : BUNDLED_FRAGRANCES;
  } catch {
    return BUNDLED_FRAGRANCES;
  }
}

export function getClosenessTier(closeness) {
  if (closeness >= 90) return { key: 'exact', label: 'Near-Exact Match' };
  if (closeness >= 83) return { key: 'close', label: 'Strong DNA Match' };
  return { key: 'twist', label: 'Inspired Twist' };
}
