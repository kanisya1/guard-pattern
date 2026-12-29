const SAVE_KEY = 'shadowProtocolSave_v1';

const DEFAULT_SAVE = {
  coins: 0,
  completedLevels: [],
  unlockedLevel: 1,
  claimedRewards: [],
  daily: { claimed: 0, lastDate: '' },
  shop: {
    owned: ['outfit:default', 'hairstyle:none', 'accessory:none'],
    equipped: { outfit: 'default', hairstyle: 'none', accessory: 'none' },
  },
  settings: {
    showCones: true,
    sfx: true,
    difficulty: '1',
  },
};

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        daily: { ...DEFAULT_SAVE.daily, ...(parsed.daily || {}) },
        shop: {
          owned: Array.isArray(parsed.shop?.owned) ? parsed.shop.owned : [...DEFAULT_SAVE.shop.owned],
          equipped: { ...DEFAULT_SAVE.shop.equipped, ...(parsed.shop?.equipped || {}) },
        },
        settings: { ...DEFAULT_SAVE.settings, ...(parsed.settings || {}) },
      };
    }

    // Migrate legacy keys from earlier phases if present
    const migrated = {
      coins: Number(localStorage.getItem('shadowProtocolCoins') || 0),
      completedLevels: safeParse(localStorage.getItem('shadowProtocolCompleted'), []),
      unlockedLevel: Math.max(1, Number(localStorage.getItem('shadowProtocolUnlockedLevel') || 1)),
      claimedRewards: safeParse(localStorage.getItem('shadowProtocolClaimedRewards'), []),
      daily: safeParse(localStorage.getItem('shadowProtocolDaily'), { ...DEFAULT_SAVE.daily }),
      shop: safeParse(localStorage.getItem('shadowProtocolShop'), {
        owned: [...DEFAULT_SAVE.shop.owned],
        equipped: { ...DEFAULT_SAVE.shop.equipped },
      }),
      settings: { ...DEFAULT_SAVE.settings },
    };
    saveGame(migrated);
    return migrated;
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveGame(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetSave() {
  const fresh = structuredClone(DEFAULT_SAVE);
  saveGame(fresh);
  return fresh;
}
