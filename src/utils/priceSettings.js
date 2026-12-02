import { FLAVORS, TOPPINGS, SIZE_OPTIONS } from '../data/flavors';

export const PRICE_SETTINGS_KEY = 'scoopmatch_price_settings_v1';

export function getDefaultPriceConfig() {
  const defaultBase = SIZE_OPTIONS[0]?.price ?? 9000;
  const flavorPrices = {};
  FLAVORS.forEach(f => {
    flavorPrices[f.id] = typeof f.basePrice === 'number' ? f.basePrice : defaultBase;
  });

  const toppingPrices = {};
  TOPPINGS.forEach(t => {
    toppingPrices[t.id] = typeof t.price === 'number' ? t.price : 0;
  });

  return { flavorPrices, toppingPrices };
}

export function normalizePriceConfig(raw) {
  const defaults = getDefaultPriceConfig();
  if (!raw || typeof raw !== 'object') return defaults;

  const flavorPrices = { ...defaults.flavorPrices };
  if (raw.flavorPrices && typeof raw.flavorPrices === 'object') {
    Object.keys(flavorPrices).forEach(id => {
      const val = Number(raw.flavorPrices[id]);
      if (Number.isFinite(val) && val >= 0) {
        flavorPrices[id] = Math.round(val);
      }
    });
  }

  const toppingPrices = { ...defaults.toppingPrices };
  if (raw.toppingPrices && typeof raw.toppingPrices === 'object') {
    Object.keys(toppingPrices).forEach(id => {
      const val = Number(raw.toppingPrices[id]);
      if (Number.isFinite(val) && val >= 0) {
        toppingPrices[id] = Math.round(val);
      }
    });
  }

  return { flavorPrices, toppingPrices };
}

export function getPriceConfig() {
  try {
    const saved = localStorage.getItem(PRICE_SETTINGS_KEY);
    if (!saved) return getDefaultPriceConfig();
    return normalizePriceConfig(JSON.parse(saved));
  } catch {
    return getDefaultPriceConfig();
  }
}

export function savePriceConfig(config) {
  try {
    const normalized = normalizePriceConfig(config);
    localStorage.setItem(PRICE_SETTINGS_KEY, JSON.stringify(normalized));
    return normalized;
  } catch (e) {
    console.error('Failed to save price config', e);
    return normalizePriceConfig(config);
  }
}

export function resolveFlavorPrice(priceConfig, flavorId) {
  const custom = priceConfig?.flavorPrices?.[flavorId];
  if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
    return custom;
  }
  const flavor = FLAVORS.find(f => f.id === flavorId);
  if (flavor && typeof flavor.basePrice === 'number') {
    return flavor.basePrice;
  }
  return SIZE_OPTIONS[0]?.price ?? 9000;
}

export function resolveToppingPrice(priceConfig, toppingId) {
  const custom = priceConfig?.toppingPrices?.[toppingId];
  if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
    return custom;
  }
  const topping = TOPPINGS.find(t => t.id === toppingId);
  return topping && typeof topping.price === 'number' ? topping.price : 0;
}
