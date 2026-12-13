const PO_SETTINGS_KEY = 'scoopmatch_po_settings_v3';
const LEGACY_KEYS = ['scoopmatch_po_settings_v1', 'scoopmatch_po_settings_v2'];

export const DEFAULT_PO_SETTINGS = {
  isPoActive: true,
  isBoothActive: true,
  eventName: 'Open Pre-Order',
  eventDate: 'Penerimaan Hari Rabu / Kamis',
  location: 'GABINTANG5 - Gabin Ice Cream',
  pickupDeadline: 'Rabu / Kamis',
  sessions: [
    {
      id: 'hari-rabu',
      name: 'Hari Rabu',
      timeRange: 'Penerimaan Hari Rabu',
      quota: 50,
      icon: '📅',
    },
    {
      id: 'hari-kamis',
      name: 'Hari Kamis',
      timeRange: 'Penerimaan Hari Kamis',
      quota: 50,
      icon: '🗓️',
    },
  ],
};

export function normalizePoSettings(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_PO_SETTINGS;
  const sessions =
    Array.isArray(raw.sessions) && raw.sessions.length > 0
      ? raw.sessions.map((s, idx) => {
          const fallback = DEFAULT_PO_SETTINGS.sessions[idx] || DEFAULT_PO_SETTINGS.sessions[0];
          const cleanName = String(s?.name || fallback.name).trim();
          const slugId =
            s?.id ||
            cleanName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') ||
            fallback.id;
          return {
            id: slugId,
            name: cleanName,
            timeRange: String(s?.timeRange ?? fallback.timeRange).trim(),
            quota: Math.max(1, Number(s?.quota) || fallback.quota || 50),
            icon: s?.icon || fallback.icon || '📅',
          };
        })
      : DEFAULT_PO_SETTINGS.sessions;

  return {
    ...DEFAULT_PO_SETTINGS,
    ...raw,
    sessions,
  };
}

export function getPoSettings() {
  try {
    LEGACY_KEYS.forEach(k => {
      if (localStorage.getItem(k)) {
        localStorage.removeItem(k);
      }
    });
    const raw = localStorage.getItem(PO_SETTINGS_KEY);
    if (!raw) return DEFAULT_PO_SETTINGS;
    return normalizePoSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_PO_SETTINGS;
  }
}

export function savePoSettings(settings) {
  try {
    const normalized = normalizePoSettings(settings);
    localStorage.setItem(PO_SETTINGS_KEY, JSON.stringify(normalized));
    return true;
  } catch (e) {
    console.error('Failed to save PO settings', e);
    return false;
  }
}

export function doesOrderMatchPoSession(order, session) {
  if (!order || order.orderType !== 'po' || !session) return false;
  if (order.poSessionId && order.poSessionId === session.id) return true;

  const ordName = String(order.poSessionName || '').trim().toLowerCase();
  const sessName = String(session.name || '').trim().toLowerCase();
  if (!ordName || !sessName) return false;
  if (ordName === sessName) return true;

  const dayKeyword = sessName.replace(/^hari\s+/i, '').trim();
  return Boolean(dayKeyword && ordName.includes(dayKeyword));
}

/**
 * Calculates remaining quota for a given session based on existing orders
 */
export function calculateSlotRemainingQuota(sessionId, allOrders = [], poSettings = DEFAULT_PO_SETTINGS) {
  const session = (poSettings?.sessions || []).find(s => s.id === sessionId);
  if (!session) return 0;

  const usedQuota = (allOrders || []).filter(order => doesOrderMatchPoSession(order, session)).length;

  return Math.max(0, session.quota - usedQuota);
}
