import { FLAVORS } from '../data/flavors';

export const FLAVOR_STOCKS_KEY = 'scoopmatch_flavor_stocks_v1';

/**
 * Default per-flavor stock config:
 * { [flavorId]: { limit: number | null, resetAt: number } }
 * limit === null means unlimited (only controlled by manual Tersedia/Habis toggle)
 */
export function getDefaultFlavorStocks() {
  const map = {};
  FLAVORS.forEach(f => {
    map[f.id] = { limit: null, resetAt: 0 };
  });
  return map;
}

export function normalizeFlavorStocks(raw) {
  const defaults = getDefaultFlavorStocks();
  if (!raw || typeof raw !== 'object') return defaults;

  const next = { ...defaults };
  FLAVORS.forEach(f => {
    const item = raw[f.id];
    if (item && typeof item === 'object') {
      const hasNumericLimit =
        item.limit !== null &&
        item.limit !== '' &&
        item.limit !== undefined &&
        Number.isFinite(Number(item.limit)) &&
        Number(item.limit) >= 0;

      next[f.id] = {
        limit: hasNumericLimit ? Math.round(Number(item.limit)) : null,
        resetAt: Number(item.resetAt) || 0,
      };
    }
  });
  return next;
}

export function getFlavorStocks() {
  try {
    const saved = localStorage.getItem(FLAVOR_STOCKS_KEY);
    if (!saved) return getDefaultFlavorStocks();
    return normalizeFlavorStocks(JSON.parse(saved));
  } catch {
    return getDefaultFlavorStocks();
  }
}

export function saveFlavorStocks(stocks) {
  try {
    const normalized = normalizeFlavorStocks(stocks);
    localStorage.setItem(FLAVOR_STOCKS_KEY, JSON.stringify(normalized));
    return normalized;
  } catch (e) {
    console.error('Failed to save flavor stocks', e);
    return normalizeFlavorStocks(stocks);
  }
}

/**
 * Computes real-time stock usage & remaining portions for a single flavor
 * based on orders placed after that flavor's last restock timestamp (`resetAt`).
 */
export function getFlavorStockStatus(flavorId, flavorStocks, orderQueue = []) {
  const entry = flavorStocks?.[flavorId];
  if (!entry || entry.limit === null || entry.limit === undefined) {
    return {
      isLimited: false,
      limit: null,
      used: 0,
      remaining: null,
      isDepleted: false,
    };
  }

  const resetAt = Number(entry.resetAt) || 0;
  let used = 0;
  for (const ord of orderQueue || []) {
    if ((ord.timestamp || 0) > resetAt) {
      if (ord.flavor?.id === flavorId) used += 1;
      if (ord.secondFlavor?.id === flavorId) used += 1;
    }
  }

  const remaining = Math.max(0, entry.limit - used);
  return {
    isLimited: true,
    limit: entry.limit,
    used,
    remaining,
    isDepleted: remaining <= 0,
  };
}
