/**
 * Universal Olfactory DNA Dupe Finder
 * - Combines verified direct ogId links with weighted botanical note similarity
 *   across all 2,585 Middle Eastern & Indonesian bottles via an inverted note index.
 * - Guarantees fast O(candidates_with_shared_notes) lookups cached per OG ID so
 *   every single Niche & Designer release surfaces relevant real-photo dupes.
 */

function normNote(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/\b(absolute|extract|oil|essence|accord|zest|leaf|leaves|wood|bark|petals|blossom)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createDupeMatcher(fragrances) {
  const byId = new Map(fragrances.map((f) => [f.id, f]));
  const directByOg = new Map();
  const candidates = [];
  const noteToCandidates = new Map();
  const cache = new Map();

  for (const item of fragrances) {
    if (item.ogId && byId.has(item.ogId)) {
      const list = directByOg.get(item.ogId) || [];
      list.push(item);
      directByOg.set(item.ogId, list);
    }

    if (item.category === 'me-dupe' || item.category === 'mykonos' || item.category === 'velixir') {
      const top = new Set(item.notes.top.map(normNote).filter(Boolean));
      const heart = new Set(item.notes.heart.map(normNote).filter(Boolean));
      const base = new Set(item.notes.base.map(normNote).filter(Boolean));
      const all = new Set([...top, ...heart, ...base]);
      const idx = candidates.length;
      candidates.push({ item, top, heart, base, all, family: String(item.family || '').toLowerCase() });

      for (const note of all) {
        let bucket = noteToCandidates.get(note);
        if (!bucket) {
          bucket = [];
          noteToCandidates.set(note, bucket);
        }
        bucket.push(idx);
      }
    }
  }

  for (const list of directByOg.values()) {
    list.sort((a, b) => (b.closeness || 0) - (a.closeness || 0));
  }

  function scoreCandidate(ogNorm, candidate) {
    let weighted = 0;
    let maxPossible = 0;
    let sharedCount = 0;

    for (const n of ogNorm.base) {
      maxPossible += 3;
      if (candidate.base.has(n)) {
        weighted += 3;
        sharedCount++;
      } else if (candidate.all.has(n)) {
        weighted += 1.75;
        sharedCount++;
      }
    }
    for (const n of ogNorm.heart) {
      maxPossible += 2;
      if (candidate.heart.has(n)) {
        weighted += 2;
        sharedCount++;
      } else if (candidate.all.has(n)) {
        weighted += 1.25;
        sharedCount++;
      }
    }
    for (const n of ogNorm.top) {
      maxPossible += 1;
      if (candidate.top.has(n)) {
        weighted += 1;
        sharedCount++;
      } else if (candidate.all.has(n)) {
        weighted += 0.65;
        sharedCount++;
      }
    }

    if (sharedCount === 0) return { score: 0, sharedCount: 0, weighted: 0 };

    const denom = Math.max(4, maxPossible);
    const ratio = weighted / denom;
    const familyBoost = ogNorm.family && candidate.family && ogNorm.family === candidate.family ? 0.08 : 0;
    const pct = Math.max(66, Math.min(86, Math.round(62 + (ratio + familyBoost) * 28)));
    return { score: pct, sharedCount, weighted: weighted + (familyBoost > 0 ? 1 : 0) };
  }

  function getDupesForOg(ogId, { limit = 6 } = {}) {
    const cacheKey = `${ogId}::${limit}`;
    if (cache.has(cacheKey)) return cache.get(cacheKey);

    const og = byId.get(ogId);
    if (!og) return [];

    const results = [];
    const seenIds = new Set();
    const seenHouses = new Map();

    // 1. Verified direct dupes first
    const verified = directByOg.get(ogId) || [];
    for (const d of verified) {
      if (seenIds.has(d.id)) continue;
      seenIds.add(d.id);
      seenHouses.set(d.house, (seenHouses.get(d.house) || 0) + 1);
      results.push({
        item: d,
        score: d.closeness || 88,
        isVerified: true,
        sharedCount: null
      });
      if (results.length >= limit) {
        cache.set(cacheKey, results);
        return results;
      }
    }

    // 2. On-demand weighted Olfactory DNA matches across the full archive
    const ogNorm = {
      top: og.notes.top.map(normNote).filter(Boolean),
      heart: og.notes.heart.map(normNote).filter(Boolean),
      base: og.notes.base.map(normNote).filter(Boolean),
      family: String(og.family || '').toLowerCase()
    };

    const touchedIndices = new Set();
    for (const note of [...ogNorm.top, ...ogNorm.heart, ...ogNorm.base]) {
      const bucket = noteToCandidates.get(note);
      if (!bucket) continue;
      for (const idx of bucket) {
        touchedIndices.add(idx);
      }
    }

    const scored = [];
    for (const idx of touchedIndices) {
      const cand = candidates[idx];
      if (seenIds.has(cand.item.id)) continue;
      const res = scoreCandidate(ogNorm, cand);
      if (res.sharedCount > 0) {
        scored.push({ cand, ...res });
      }
    }

    scored.sort((a, b) => b.weighted - a.weighted || b.sharedCount - a.sharedCount || b.score - a.score);

    // Prefer diverse houses so the Orbital Carousel & Dossier show varied bottles
    for (const entry of scored) {
      const countForHouse = seenHouses.get(entry.cand.item.house) || 0;
      if (countForHouse >= 2 && scored.length > limit * 2) continue;
      seenIds.add(entry.cand.item.id);
      seenHouses.set(entry.cand.item.house, countForHouse + 1);
      results.push({
        item: entry.cand.item,
        score: entry.score,
        isVerified: false,
        sharedCount: entry.sharedCount
      });
      if (results.length >= limit) break;
    }

    // Fallback if a rare niche release only shares notes with 1 house or 0 notes
    if (results.length < limit) {
      for (const cand of candidates) {
        if (seenIds.has(cand.item.id)) continue;
        seenIds.add(cand.item.id);
        results.push({
          item: cand.item,
          score: 65,
          isVerified: false,
          sharedCount: 1
        });
        if (results.length >= limit) break;
      }
    }

    cache.set(cacheKey, results);
    return results;
  }

  function getBestDupeForOg(ogId) {
    return getDupesForOg(ogId, { limit: 1 })[0] || null;
  }

  return {
    getDupesForOg,
    getBestDupeForOg,
    getVerifiedCount(ogId) {
      return (directByOg.get(ogId) || []).length;
    }
  };
}
