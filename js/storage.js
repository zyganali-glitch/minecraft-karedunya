/* =====================================================================
 * MİNECRAFT — Çevrimdışı Kayıt Sistemi (storage.js)
 * Dünyalar, blok değişiklikleri (deltas), sandık/fıçı içerikleri,
 * Steve boyama tasarımı ve ayarlar localStorage içinde saklanır.
 * ===================================================================== */
(function (root) {
  'use strict';

  const MC = (root.MC = root.MC || {});

  const WORLDS_KEY = 'minecraft_tr_worlds_v1';
  const SKIN_KEY = 'minecraft_tr_steve_skin_v1';
  const SETTINGS_KEY = 'minecraft_tr_settings_v1';

  function getStore(custom) {
    if (custom) return custom;
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
      return null;
    }
  }

  function loadJson(key, fallback, custom) {
    const store = getStore(custom);
    if (!store) return fallback;
    try {
      const raw = store.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val, custom) {
    const store = getStore(custom);
    if (!store) return false;
    try {
      store.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function listWorlds(custom) {
    const arr = loadJson(WORLDS_KEY, [], custom);
    return Array.isArray(arr) ? arr : [];
  }

  function saveWorld(worldRecord, custom) {
    const worlds = listWorlds(custom);
    const idx = worlds.findIndex((w) => w.id === worldRecord.id);
    const copy = Object.assign({}, worldRecord, { updatedAt: Date.now() });
    if (idx >= 0) worlds[idx] = copy;
    else worlds.unshift(copy);
    // Maks 10 kayıt tutalım (kota dostu)
    return saveJson(WORLDS_KEY, worlds.slice(0, 10), custom);
  }

  function deleteWorld(worldId, custom) {
    const worlds = listWorlds(custom).filter((w) => w.id !== worldId);
    return saveJson(WORLDS_KEY, worlds, custom);
  }

  function loadSkin(custom) {
    const raw = loadJson(SKIN_KEY, null, custom);
    if (MC.validateSkin) return MC.validateSkin(raw);
    return raw;
  }

  function saveSkin(skin, custom) {
    return saveJson(SKIN_KEY, skin, custom);
  }

  function loadSettings(custom) {
    const raw = loadJson(SETTINGS_KEY, {}, custom);
    return {
      muted: !!raw.muted,
      sensitivity: typeof raw.sensitivity === 'number' ? raw.sensitivity : 1.0,
    };
  }

  function saveSettings(settings, custom) {
    return saveJson(SETTINGS_KEY, settings, custom);
  }

  MC.storage = {
    listWorlds,
    saveWorld,
    deleteWorld,
    loadSkin,
    saveSkin,
    loadSettings,
    saveSettings,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MC.storage;
  }
})(typeof window !== 'undefined' ? window : globalThis);
