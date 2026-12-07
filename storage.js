/* =========================================================
   CoCo Version-Proof Persistent Learning Progress & Analytics
   - Permanent localStorage key: "coco_learning_progress"
   - Dual-mirror to IndexedDB (never loses progress on updates)
   - Tracks Math & English accuracy, mastered words, lesson stats & mistakes
   ========================================================= */

const CoCoStorage = (() => {
  const PERMANENT_KEY = 'coco_learning_progress';
  const IDB_NAME = 'CoCoLearningDB';
  const IDB_STORE = 'progress';
  const SCHEMA_VERSION = 5;

  function defaultData() {
    return {
      schemaVersion: SCHEMA_VERSION,
      stars: 0,
      unlockedLevel: 1,
      levelStars: {},      // { "1": 3, ... }
      freeUnlock: false,
      totalAnswered: 0,
      mathCorrect: 0,
      mathAttempts: 0,
      enCorrect: 0,
      enAttempts: 0,
      masteredWords: {},   // { "apple": 3, "plus": 2, ... }
      lessonStats: {},     // { "1": { attempts: 1, bestAccuracy: 90, lastPlayedAt: ... } }
      mistakes: [],        // [{ key, lessonId, category, zh, en, answer, count, ts }]
      inProgressLessons: {}, // { "1": { qIndex: 3, qResults: ["ok","ok","retry"] } }
      solvedKeys: [],      // ["count:3:apple", "calc:4+5", "en_spell:star", ...]
      updatedAt: Date.now()
    };
  }

  function migrateFromLegacy(base) {
    const merged = {
      ...defaultData(),
      ...base,
      levelStars: { ...(base.levelStars || {}) },
      masteredWords: { ...(base.masteredWords || {}) },
      lessonStats: { ...(base.lessonStats || {}) },
      mistakes: Array.isArray(base.mistakes) ? base.mistakes : [],
      inProgressLessons: { ...(base.inProgressLessons || {}) },
      solvedKeys: Array.isArray(base.solvedKeys) ? base.solvedKeys : []
    };

    const v1Stars = Number(localStorage.getItem('coco_stars') || 0);
    if (v1Stars > merged.stars) merged.stars = v1Stars;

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
          masteredWords: { ...(parsed.masteredWords || {}) },
          lessonStats: { ...(parsed.lessonStats || {}) },
          mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
          inProgressLessons: { ...(parsed.inProgressLessons || {}) },
          solvedKeys: Array.isArray(parsed.solvedKeys) ? parsed.solvedKeys : [],
          schemaVersion: SCHEMA_VERSION
        };
      }
    } catch {}
    return migrateFromLegacy(data);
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

  function mergeProgress(a, b) {
    if (!b) return a;
    const mergedLevelStars = { ...(a.levelStars || {}) };
    Object.entries(b.levelStars || {}).forEach(([k, v]) => {
      mergedLevelStars[k] = Math.max(Number(mergedLevelStars[k] || 0), Number(v || 0));
    });

    const mergedWords = { ...(a.masteredWords || {}) };
    Object.entries(b.masteredWords || {}).forEach(([k, v]) => {
      mergedWords[k] = Math.max(Number(mergedWords[k] || 0), Number(v || 0));
    });

    const mergedLessonStats = { ...(a.lessonStats || {}) };
    Object.entries(b.lessonStats || {}).forEach(([k, v]) => {
      const cur = mergedLessonStats[k];
      if (!cur) mergedLessonStats[k] = v;
      else {
        mergedLessonStats[k] = {
          attempts: Math.max(cur.attempts || 0, v.attempts || 0),
          bestAccuracy: Math.max(cur.bestAccuracy || 0, v.bestAccuracy || 0),
          lastPlayedAt: Math.max(cur.lastPlayedAt || 0, v.lastPlayedAt || 0)
        };
      }
    });

    const mistakes = (a.mistakes && a.mistakes.length >= (b.mistakes || []).length)
      ? a.mistakes
      : (b.mistakes || []);

    const mergedSolved = Array.from(new Set([...(a.solvedKeys || []), ...(b.solvedKeys || [])])).slice(-600);
    const mergedInProgress = { ...(b.inProgressLessons || {}), ...(a.inProgressLessons || {}) };

    return {
      schemaVersion: SCHEMA_VERSION,
      stars: Math.max(Number(a.stars || 0), Number(b.stars || 0)),
      unlockedLevel: Math.max(Number(a.unlockedLevel || 1), Number(b.unlockedLevel || 1)),
      levelStars: mergedLevelStars,
      freeUnlock: Boolean(a.freeUnlock),
      totalAnswered: Math.max(Number(a.totalAnswered || 0), Number(b.totalAnswered || 0)),
      mathCorrect: Math.max(Number(a.mathCorrect || 0), Number(b.mathCorrect || 0)),
      mathAttempts: Math.max(Number(a.mathAttempts || 0), Number(b.mathAttempts || 0)),
      enCorrect: Math.max(Number(a.enCorrect || 0), Number(b.enCorrect || 0)),
      enAttempts: Math.max(Number(a.enAttempts || 0), Number(b.enAttempts || 0)),
      masteredWords: mergedWords,
      lessonStats: mergedLessonStats,
      mistakes,
      inProgressLessons: mergedInProgress,
      solvedKeys: mergedSolved,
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
      mathCorrect: Number(data.mathCorrect || 0),
      mathAttempts: Number(data.mathAttempts || 0),
      enCorrect: Number(data.enCorrect || 0),
      enAttempts: Number(data.enAttempts || 0),
      masteredWords: data.masteredWords || {},
      lessonStats: data.lessonStats || {},
      mistakes: (data.mistakes || []).slice(0, 30),
      inProgressLessons: data.inProgressLessons || {},
      solvedKeys: Array.from(new Set(data.solvedKeys || [])).slice(-600),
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
