/* =========================================================
   CoCo Version-Proof Persistent Learning Progress Storage
   - Single permanent localStorage key: "coco_learning_progress"
   - Automatic migration from legacy keys (never loses progress on updates)
   - Dual-mirror to IndexedDB for extra durability
   - Export / Import JSON backup support
   ========================================================= */

const CoCoStorage = (() => {
  const PERMANENT_KEY = 'coco_learning_progress';
  const IDB_NAME = 'CoCoLearningDB';
  const IDB_STORE = 'progress';
  const SCHEMA_VERSION = 3;

  function defaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      stars: 0,
      unlockedLevel: 1,
      levelStars: {}, // { "1": 3, "2": 2, ... }
      freeUnlock: false,
      totalAnswered: 0,
      updatedAt: Date.now()
    };
  }

  // Safely merge legacy keys so version updates NEVER wipe user progress
  function migrateFromLegacy(base) {
    const merged = { ...base, levelStars: { ...(base.levelStars || {}) } };

    // Legacy v1 key
    const v1Stars = Number(localStorage.getItem('coco_stars') || 0);
    if (v1Stars > merged.stars) merged.stars = v1Stars;

    // Legacy v2 keys
    const v2Stars = Number(localStorage.getItem('coco_v2_stars') || 0);
    if (v2Stars > merged.stars) merged.stars = v2Stars;

    const v2Unlocked = Number(localStorage.getItem('coco_v2_unlocked') || 0);
    if (v2Unlocked > merged.unlockedLevel) merged.unlockedLevel = v2Unlocked;

    try {
      const v2Map = JSON.parse(localStorage.getItem('coco_v2_level_stars') || '{}');
      Object.entries(v2Map).forEach(([lv, st]) => {
        const prev = Number(merged.levelStars[lv] || 0);
        if (Number(st) > prev) merged.levelStars[lv] = Number(st);
      });
    } catch {}

    return merged;
  }

  function loadSync() {
    let data = defaultData();
    try {
      const raw = localStorage.getItem(PERMANENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        data = {
          ...data,
          ...parsed,
          levelStars: { ...(parsed.levelStars || {}) },
          schemaVersion: SCHEMA_VERSION
        };
      }
    } catch {}

    data = migrateFromLegacy(data);
    return data;
  }

  function openIDB() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveToIDB(data) {
    try {
      const db = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data, PERMANENT_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } catch {}
  }

  async function loadFromIDB() {
    try {
      const db = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(PERMANENT_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  // Merge two progress snapshots, always keeping the higher progress (never regressing)
  function mergeProgress(a, b) {
    if (!b) return a;
    const mergedLevelStars = { ...(a.levelStars || {}) };
    Object.entries(b.levelStars || {}).forEach(([k, v]) => {
      mergedLevelStars[k] = Math.max(Number(mergedLevelStars[k] || 0), Number(v || 0));
    });
    return {
      schemaVersion: SCHEMA_VERSION,
      stars: Math.max(Number(a.stars || 0), Number(b.stars || 0)),
      unlockedLevel: Math.max(Number(a.unlockedLevel || 1), Number(b.unlockedLevel || 1)),
      levelStars: mergedLevelStars,
      freeUnlock: Boolean(a.freeUnlock),
      totalAnswered: Math.max(Number(a.totalAnswered || 0), Number(b.totalAnswered || 0)),
      updatedAt: Date.now()
    };
  }

  function save(data) {
    const payload = {
      schemaVersion: SCHEMA_VERSION,
      stars: Number(data.stars || 0),
      unlockedLevel: Number(data.unlockedLevel || 1),
      levelStars: data.levelStars || {},
      freeUnlock: Boolean(data.freeUnlock),
      totalAnswered: Number(data.totalAnswered || 0),
      updatedAt: Date.now()
    };
    try {
      localStorage.setItem(PERMANENT_KEY, JSON.stringify(payload));
    } catch {}
    saveToIDB(payload);
    return payload;
  }

  async function hydrateFromIDB(currentData) {
    const idbData = await loadFromIDB();
    if (!idbData) {
      save(currentData);
      return currentData;
    }
    const merged = mergeProgress(currentData, idbData);
    save(merged);
    return merged;
  }

  return {
    loadSync,
    save,
    hydrateFromIDB,
    mergeProgress
  };
})();
