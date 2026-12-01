/* =========================================================
   CoCo Natural Neural TTS & Playful Sound Engine (v3 Gapless)
   - Uses Web Audio API AudioBuffer scheduling for ZERO gap/jitter
   - Parallel fetch + in-memory AudioBuffer cache (instant replay)
   - 100% pure-static (works identically on localhost & Cloudflare Pages)
   ========================================================= */

const CoCoAudio = (() => {
  let ctx = null;
  let muted = false;
  let playToken = 0;
  let activeSources = [];
  let activeResolve = null;
  let activeTimer = null;
  const bufferCache = new Map(); // url -> Promise<AudioBuffer>

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock AudioContext on first user interaction
  ['pointerdown', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => ensureContext(), { passive: true, once: false });
  });

  function playTone(freq, duration = 0.14, type = 'sine', gainPeak = 0.18, delay = 0) {
    if (muted) return;
    const audioCtx = ensureContext();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playPop(pitchStep = 0) {
    const base = 420 + (pitchStep % 12) * 35;
    playTone(base, 0.11, 'sine', 0.18, 0);
    playTone(base * 1.25, 0.08, 'triangle', 0.1, 0.03);
  }

  function playSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => playTone(n, 0.18, 'triangle', 0.2, i * 0.08));
  }

  function playTryAgain() {
    playTone(320, 0.16, 'sine', 0.14, 0);
    playTone(250, 0.22, 'sine', 0.14, 0.12);
  }

  function playFanfare() {
    const melody = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 659.25, d: 0.12, t: 0.11 },
      { f: 783.99, d: 0.12, t: 0.22 },
      { f: 1046.5, d: 0.28, t: 0.34 },
      { f: 783.99, d: 0.12, t: 0.56 },
      { f: 1046.5, d: 0.36, t: 0.68 }
    ];
    melody.forEach((m) => playTone(m.f, m.d, 'triangle', 0.22, m.t));
  }

  function stopSpeech() {
    playToken += 1;
    if (activeTimer) {
      clearTimeout(activeTimer);
      activeTimer = null;
    }
    activeSources.forEach((src) => {
      try { src.stop(); } catch {}
      try { src.disconnect(); } catch {}
    });
    activeSources = [];
    if (activeResolve) {
      const r = activeResolve;
      activeResolve = null;
      r();
    }
    if ('speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }

  function normalizeText(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[?!.,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function getManifest() {
    return window.COCO_TTS_MANIFEST || {};
  }

  // Greedy longest-phrase matcher -> returns array of static MP3 URLs
  function matchPhraseSequence(text) {
    const manifest = getManifest();
    const cleaned = normalizeText(text).replace(/-/g, ' ');
    if (!cleaned) return null;
    if (manifest[cleaned]) return [manifest[cleaned]];

    const words = cleaned.split(' ').filter(Boolean);
    const urls = [];
    let i = 0;
    while (i < words.length) {
      let matched = false;
      for (let len = Math.min(10, words.length - i); len >= 1; len--) {
        const slice = words.slice(i, i + len).join(' ');
        if (manifest[slice]) {
          urls.push(manifest[slice]);
          i += len;
          matched = true;
          break;
        }
      }
      if (!matched) return null;
    }
    return urls.length ? urls : null;
  }

  function loadBuffer(url) {
    if (bufferCache.has(url)) return bufferCache.get(url);
    const audioCtx = ensureContext();
    if (!audioCtx) return Promise.reject(new Error('No AudioContext'));

    const promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => audioCtx.decodeAudioData(arr))
      .catch((err) => {
        bufferCache.delete(url);
        throw err;
      });

    bufferCache.set(url, promise);
    return promise;
  }

  async function playBuffersGapless(urls, myToken) {
    const audioCtx = ensureContext();
    if (!audioCtx) throw new Error('No AudioContext');
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume().catch(() => {});
    }

    // Fetch & decode all clips in parallel (instant on cache hits!)
    const buffers = await Promise.all(urls.map((u) => loadBuffer(u)));
    if (muted || myToken !== playToken) return;

    const GAP_SEC = 0.045; // Crisp, natural inter-phrase flow
    let cursor = audioCtx.currentTime + 0.015;
    const sources = [];

    buffers.forEach((buf) => {
      const src = audioCtx.createBufferSource();
      src.buffer = buf;

      // Tiny 6ms envelope prevents any click between clips
      const gain = audioCtx.createGain();
      const dur = buf.duration;
      gain.gain.setValueAtTime(0.001, cursor);
      gain.gain.linearRampToValueAtTime(1.0, cursor + Math.min(0.006, dur * 0.2));
      gain.gain.setValueAtTime(1.0, Math.max(cursor, cursor + dur - 0.008));
      gain.gain.linearRampToValueAtTime(0.001, cursor + dur);

      src.connect(gain);
      gain.connect(audioCtx.destination);
      src.start(cursor);
      sources.push(src);

      cursor += dur + GAP_SEC;
    });

    activeSources = sources;
    const totalMs = Math.max(80, Math.round((cursor - audioCtx.currentTime) * 1000));

    return new Promise((resolve) => {
      activeResolve = resolve;
      activeTimer = setTimeout(() => {
        activeTimer = null;
        activeSources = [];
        activeResolve = null;
        resolve();
      }, totalMs);
    });
  }

  function fallbackBrowserSpeak(text) {
    return new Promise((resolve) => {
      if (muted || !('speechSynthesis' in window) || !text) return resolve();
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'en-US';
        utter.rate = 0.9;
        utter.pitch = 1.05;
        const voices = window.speechSynthesis.getVoices() || [];
        const preferred =
          voices.find((v) => /samantha|ava|zoe|aria|jenny|ana/i.test(v.name) && /^en/i.test(v.lang)) ||
          voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en-us')) ||
          voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
        if (preferred) utter.voice = preferred;
        utter.onend = resolve;
        utter.onerror = resolve;
        window.speechSynthesis.speak(utter);
      } catch {
        resolve();
      }
    });
  }

  async function speakEN(text) {
    if (muted || !text) return;
    stopSpeech();
    const myToken = playToken;

    const seq = matchPhraseSequence(text);
    if (seq && seq.length > 0) {
      try {
        await playBuffersGapless(seq, myToken);
        return;
      } catch {
        // Fall through only if fetch/decode fails (e.g. file:// CORS)
      }
    }

    if (myToken === playToken) {
      await fallbackBrowserSpeak(text);
    }
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (muted) stopSpeech();
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    playPop,
    playSuccess,
    playTryAgain,
    playFanfare,
    speakEN,
    stopSpeech,
    setMuted,
    isMuted
  };
})();
