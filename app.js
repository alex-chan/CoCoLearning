/* =========================================================
   CoCo 一年级数学英语大冒险 - 12-Level Adventure Engine
   Full Grade 1 Vol 1 & Vol 2 Curriculum + Simple English
   ========================================================= */

(() => {
  const {
    numToEn, cap, COUNT_THEMES, POSITION_ITEMS, SHAPES_3D,
    SHAPES_2D, COLORS, SHOP_ITEMS, SORT_CATEGORIES, LEVELS, STICKERS
  } = CoCoCurriculum;

  const QUESTIONS_PER_LEVEL = 10;

  // ---------- Persistent State (Version-Proof via CoCoStorage) ----------
  const savedProgress = CoCoStorage.loadSync();

  const state = {
    view: 'map', // 'map' | 'level'
    mapFilter: 'all', // 'all' | '1' | '2'
    stars: savedProgress.stars,
    streak: 0,
    unlockedLevel: savedProgress.unlockedLevel,
    levelStars: savedProgress.levelStars,
    freeUnlock: savedProgress.freeUnlock,
    totalAnswered: savedProgress.totalAnswered || 0,
    mathCorrect: savedProgress.mathCorrect || 0,
    mathAttempts: savedProgress.mathAttempts || 0,
    enCorrect: savedProgress.enCorrect || 0,
    enAttempts: savedProgress.enAttempts || 0,
    masteredWords: savedProgress.masteredWords || {},
    lessonStats: savedProgress.lessonStats || {},
    mistakes: savedProgress.mistakes || [],
    inProgressLessons: savedProgress.inProgressLessons || {},
    solvedSet: new Set(savedProgress.solvedKeys || []),
    sessionSeenKeys: new Set(),

    // Active level session
    activeLevelId: 1,
    qIndex: 0,
    qResults: [], // 'ok' | 'retry'
    firstTryFailed: false,
    currentCategory: 'math', // 'math' | 'english'
    currentWord: null,
    currentPromptSummary: '',
    currentQuestionKey: null,
    locked: false,
    lastSpeechEN: 'Welcome to the Grade 1 Adventure Map! Tap a level to start!'
  };

  // ---------- DOM Elements ----------
  const stageEl = document.getElementById('stage');
  const starCountEl = document.getElementById('star-count');
  const streakCountEl = document.getElementById('streak-count');
  const btnBackMap = document.getElementById('btn-back-map');
  const mascotEl = document.getElementById('coco-mascot');
  const mascotZhEl = document.getElementById('mascot-zh');
  const mascotEnEl = document.getElementById('mascot-en');
  const wordChipsEl = document.getElementById('word-chips');
  const soundBtn = document.getElementById('btn-sound');
  const stickerModal = document.getElementById('sticker-modal');
  const stickerGrid = document.getElementById('sticker-grid');
  const levelModal = document.getElementById('level-modal');

  // ---------- Helpers ----------
  const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);

  function saveProgress() {
    CoCoStorage.save({
      stars: state.stars,
      unlockedLevel: state.unlockedLevel,
      levelStars: state.levelStars,
      freeUnlock: state.freeUnlock,
      totalAnswered: state.totalAnswered,
      mathCorrect: state.mathCorrect,
      mathAttempts: state.mathAttempts,
      enCorrect: state.enCorrect,
      enAttempts: state.enAttempts,
      masteredWords: state.masteredWords,
      lessonStats: state.lessonStats,
      mistakes: state.mistakes,
      inProgressLessons: state.inProgressLessons,
      solvedKeys: Array.from(state.solvedSet)
    });
  }

  // Strictly prevent duplicate questions within a lesson AND prefer unsolved questions across sessions
  function pickFresh(genFn, keyFn, maxTries = 32) {
    let fallbackNotInSession = null;
    let fallbackKey = null;
    let candidate = null;
    for (let i = 0; i < maxTries; i++) {
      candidate = genFn();
      const k = keyFn(candidate);
      if (!state.sessionSeenKeys.has(k) && !state.solvedSet.has(k)) {
        state.sessionSeenKeys.add(k);
        state.currentQuestionKey = k;
        return candidate;
      }
      if (!fallbackNotInSession && !state.sessionSeenKeys.has(k)) {
        fallbackNotInSession = candidate;
        fallbackKey = k;
      }
    }
    const chosen = fallbackNotInSession || candidate;
    const chosenKey = fallbackKey || keyFn(chosen);
    state.sessionSeenKeys.add(chosenKey);
    state.currentQuestionKey = chosenKey;
    return chosen;
  }

  function updateHUD() {
    starCountEl.textContent = state.stars;
    streakCountEl.textContent = state.streak;
    btnBackMap.classList.toggle('hidden', state.view === 'map');
    saveProgress();
  }

  function setMascotSpeech(zh, en, speakNow = false) {
    mascotZhEl.textContent = zh;
    mascotEnEl.textContent = en;
    state.lastSpeechEN = en;
    if (speakNow) return CoCoAudio.speakEN(en);
    return Promise.resolve();
  }

  function animateMascot(type) {
    mascotEl.classList.remove('cheer', 'encourage');
    void mascotEl.offsetWidth;
    mascotEl.classList.add(type);
  }

  function renderWordChips(words) {
    const list = words || [
      { label: 'Level 关卡', say: 'level' },
      { label: 'Math 数学', say: 'math' },
      { label: 'English 英语', say: 'English' },
      { label: 'Start 开始', say: 'start' },
      { label: 'Great job! 真棒', say: 'Great job!' }
    ];
    wordChipsEl.innerHTML = '';
    list.forEach((chip) => {
      const btn = document.createElement('button');
      btn.className = 'word-chip';
      btn.innerHTML = `${CoCoIcons.get('speakerBlue', 15)} <span>${chip.label}</span>`;
      btn.addEventListener('click', () => {
        CoCoAudio.playPop(3);
        CoCoAudio.speakEN(chip.say);
      });
      wordChipsEl.appendChild(btn);
    });
  }

  // ---------- Confetti Engine ----------
  const confettiCanvas = document.getElementById('confetti-canvas');
  const cCtx = confettiCanvas.getContext('2d');
  let confettiParticles = [];
  let confettiAnimId = null;

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function launchConfetti(count = 60) {
    const palette = ['#FF6B6B', '#FFD166', '#06D6A0', '#4CC9F0', '#9B72FF', '#FF9F43'];
    for (let i = 0; i < count; i++) {
      confettiParticles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * 0.25 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 11,
        vy: -Math.random() * 10 - 3,
        size: randInt(7, 13),
        color: pickRandom(palette),
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 90 + randInt(0, 35)
      });
    }
    if (!confettiAnimId) animateConfetti();
  }

  function animateConfetti() {
    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiParticles = confettiParticles.filter((p) => p.life > 0);
    confettiParticles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.rot += p.vRot;
      p.life -= 1;
      cCtx.save();
      cCtx.translate(p.x, p.y);
      cCtx.rotate(p.rot);
      cCtx.globalAlpha = Math.min(1, p.life / 25);
      cCtx.fillStyle = p.color;
      cCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      cCtx.restore();
    });
    if (confettiParticles.length > 0) {
      confettiAnimId = requestAnimationFrame(animateConfetti);
    } else {
      confettiAnimId = null;
    }
  }

  // ---------- Shared Visual Helpers ----------
  function buildTenFramesHTML(countA, countB = 0, isSubtract = false, removedCount = 0) {
    const total = isSubtract ? countA : countA + countB;
    const frameCount = total > 10 ? 2 : 1;
    let html = '<div class="ten-frames-wrap">';
    for (let f = 0; f < frameCount; f++) {
      html += '<div class="ten-frame">';
      for (let i = 0; i < 10; i++) {
        const idx = f * 10 + i;
        let dotHtml = '';
        if (isSubtract) {
          if (idx < countA - removedCount) dotHtml = '<span class="tf-dot dot-a"></span>';
          else if (idx < countA) dotHtml = '<span class="tf-dot dot-removed"></span>';
        } else {
          if (idx < countA) dotHtml = '<span class="tf-dot dot-a"></span>';
          else if (idx < countA + countB) dotHtml = '<span class="tf-dot dot-b"></span>';
        }
        html += `<div class="tf-cell">${dotHtml}</div>`;
      }
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function buildLevelTopbar(level) {
    const isEnSlot = (i) => (i === 2 || i === 3 || i === 6 || i === 7 || i === 9);
    const dots = Array.from({ length: QUESTIONS_PER_LEVEL }, (_, i) => {
      let cls = isEnSlot(i) ? 'en-dot' : '';
      let content = isEnSlot(i) ? 'En' : (i + 1);
      if (i < state.qResults.length) {
        cls += state.qResults[i] === 'ok' ? ' done-ok' : ' done-retry';
        content = '✓';
      } else if (i === state.qIndex) {
        cls += ' active';
      }
      return `<div class="q-dot ${cls.trim()}" title="${isEnSlot(i) ? '英语发音与互动练习' : '数学闯关题'}">${content}</div>`;
    }).join('');

    const lessonIco = CoCoIcons.forLesson(level.id, 28);
    return `
      <div class="level-topbar">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="ico-wrap" style="width:28px;height:28px;">${lessonIco.html}</span>
          <strong>第 ${level.id} 课 · ${level.titleZh}</strong>
          <span style="color:#4a6b82; font-size:0.86rem; font-weight:700;">${level.titleEn}</span>
        </div>
        <div class="level-progress-dots" aria-label="闯关进度">
          ${dots}
        </div>
      </div>
    `;
  }

  function makeNumericChoices(ans, min = 0, max = 100, step = 1) {
    const set = new Set([ans]);
    let guard = 0;
    while (set.size < 4 && guard < 40) {
      guard++;
      const offset = randInt(-3, 3) * step;
      const cand = Math.max(min, Math.min(max, ans + offset));
      if (cand !== ans) set.add(cand);
    }
    while (set.size < 4) set.add(randInt(min, max));
    return shuffle([...set]);
  }

  const FULL_PRAISES = [
    'Woohoo! You got it right! Great job!',
    'Yay! That is super smart! Keep going!',
    'Fantastic! You are a real math star!',
    'Bravo! You did an amazing job!'
  ];

  const FULL_TRY_AGAINS = [
    "Nice try, buddy! Let's give it one more try!",
    'Almost there! Take a deep breath and try again!'
  ];

  // ---------- Answer Progression & Analytics Handler ----------
  function recordMistake(summaryText) {
    const level = LEVELS.find((l) => l.id === state.activeLevelId);
    const key = `${state.activeLevelId}|${state.currentCategory}|${summaryText}`;
    const existing = state.mistakes.find((m) => m.key === key);
    if (existing) {
      existing.count += 1;
      existing.ts = Date.now();
    } else {
      state.mistakes.unshift({
        key,
        lessonId: state.activeLevelId,
        lessonTitle: level ? level.titleZh : `第${state.activeLevelId}课`,
        category: state.currentCategory,
        summary: summaryText,
        count: 1,
        ts: Date.now()
      });
      state.mistakes = state.mistakes.slice(0, 30);
    }
  }

  function onQuestionCorrect(displayEN, spokenFullSentence) {
    state.locked = true;
    state.stars += 1;
    state.streak += 1;
    state.totalAnswered += 1;
    const isFirstTry = !state.firstTryFailed;
    state.qResults.push(isFirstTry ? 'ok' : 'retry');

    if (state.currentCategory === 'english') {
      state.enAttempts += 1;
      if (isFirstTry) state.enCorrect += 1;
      if (state.currentWord) {
        const w = state.currentWord.toLowerCase();
        state.masteredWords[w] = (state.masteredWords[w] || 0) + 1;
      }
    } else {
      state.mathAttempts += 1;
      if (isFirstTry) state.mathCorrect += 1;
    }

    // Record solved question key & mid-lesson checkpoint so solved questions are skipped after reload/upgrade
    if (state.currentQuestionKey) {
      state.solvedSet.add(state.currentQuestionKey);
    }
    const nextIdx = state.qIndex + 1;
    if (nextIdx < QUESTIONS_PER_LEVEL) {
      state.inProgressLessons[state.activeLevelId] = {
        qIndex: nextIdx,
        qResults: [...state.qResults]
      };
    } else {
      delete state.inProgressLessons[state.activeLevelId];
    }

    updateHUD();

    CoCoAudio.playSuccess();
    launchConfetti(55);
    animateMascot('cheer');

    // Play a single, complete, expressive full-sentence MP3 (zero robotic word-stitching!)
    const voiceLine = spokenFullSentence || pickRandom(FULL_PRAISES);
    mascotZhEl.textContent = '太棒啦！答对加一颗星！';
    mascotEnEl.textContent = displayEN || voiceLine;
    state.lastSpeechEN = voiceLine;
    const speechDone = CoCoAudio.speakEN(voiceLine);
    const minWait = new Promise((r) => setTimeout(r, 1200));
    const maxCap = new Promise((r) => setTimeout(r, 4000));

    Promise.race([
      Promise.all([speechDone, minWait]),
      maxCap
    ]).then(() => {
      setTimeout(() => {
        if (state.view !== 'level') return;
        state.qIndex += 1;
        if (state.qIndex >= QUESTIONS_PER_LEVEL) {
          finishLevel();
        } else {
          renderCurrentQuestion();
        }
      }, 220);
    });
  }

  function onQuestionWrong(zhHint, enHint, spokenFullSentence) {
    if (!state.firstTryFailed) {
      const summary = state.currentPromptSummary || (state.currentWord ? `英语词：${state.currentWord}` : mascotZhEl.textContent.slice(0, 26));
      recordMistake(summary);
    }
    state.firstTryFailed = true;
    state.streak = 0;
    updateHUD();
    CoCoAudio.playTryAgain();
    animateMascot('encourage');
    const voiceLine = spokenFullSentence || pickRandom(FULL_TRY_AGAINS);
    mascotZhEl.textContent = zhHint;
    mascotEnEl.textContent = enHint || voiceLine;
    state.lastSpeechEN = voiceLine;
    CoCoAudio.speakEN(voiceLine);
  }

  function finishLevel() {
    const level = LEVELS.find((l) => l.id === state.activeLevelId);
    const perfectCount = state.qResults.filter((r) => r === 'ok').length;
    const accuracy = Math.round((perfectCount / QUESTIONS_PER_LEVEL) * 100);
    const earnedStars = perfectCount >= 9 ? 3 : perfectCount >= 7 ? 2 : perfectCount >= 5 ? 1 : 0;

    // Save per-lesson analytics
    const prevStat = state.lessonStats[level.id] || { attempts: 0, bestAccuracy: 0, lastPlayedAt: 0 };
    state.lessonStats[level.id] = {
      attempts: prevStat.attempts + 1,
      bestAccuracy: Math.max(prevStat.bestAccuracy, accuracy),
      lastPlayedAt: Date.now()
    };

    if (earnedStars > 0) {
      const prevBest = state.levelStars[level.id] || 0;
      state.levelStars[level.id] = Math.max(prevBest, earnedStars);
      if (level.id >= state.unlockedLevel && level.id < LEVELS.length) {
        state.unlockedLevel = level.id + 1;
      }
    }
    delete state.inProgressLessons[level.id];
    updateHUD();

    CoCoAudio.playFanfare();
    launchConfetti(earnedStars > 0 ? 120 : 40);

    document.getElementById('lc-trophy').innerHTML = CoCoIcons.get(earnedStars > 0 ? 'trophy' : 'bulb', 74);
    document.getElementById('lc-title').textContent = earnedStars === 0
      ? `第 ${level.id} 课还差一点点，再练一次巩固吧！`
      : level.id === LEVELS.length
        ? '恭喜一年级全 40 课大通关！'
        : `第 ${level.id} 课闯关成功！`;
    document.getElementById('lc-en').textContent = earnedStars > 0
      ? `Level ${level.id} Complete! Accuracy: ${accuracy}%`
      : `Accuracy: ${accuracy}%. Let's practice one more time!`;
    document.getElementById('lc-stars').innerHTML = CoCoIcons.stars(earnedStars, 3, 40);
    document.getElementById('lc-score').textContent =
      `本课 10 题完成（数学 5 题 + 英语发音与实战 5 题）· 一次答对 ${perfectCount}/10 题（正确率 ${accuracy}%）`;

    const nextBtn = document.getElementById('btn-lc-next');
    nextBtn.classList.toggle('hidden', earnedStars === 0 || level.id >= LEVELS.length);

    levelModal.classList.remove('hidden');
    CoCoAudio.speakEN(earnedStars > 0
      ? 'Hooray! Level complete! I am so proud of you!'
      : "Nice try, buddy! Let's give it one more try!");
  }

  // =========================================================
  // ADVENTURE MAP VIEW (Term 1 & Term 2 · 12 Levels)
  // =========================================================
  function renderMap() {
    state.view = 'map';
    updateHUD();
    renderWordChips(null);

    const clearedCount = Object.keys(state.levelStars).length;
    const totalEarnedLevelStars = Object.values(state.levelStars).reduce((a, b) => a + b, 0);

    const buildCards = (term) => LEVELS.filter((l) => l.term === term).map((lv) => {
      const bestStars = state.levelStars[lv.id] || 0;
      const isUnlocked = state.freeUnlock || lv.id <= state.unlockedLevel;
      const isCleared = bestStars > 0;
      const isCurrent = !isCleared && lv.id === state.unlockedLevel;

      const cardClass = isCleared ? 'cleared' : isUnlocked ? (isCurrent ? 'current' : '') : 'locked';
      const starsStr = isUnlocked
        ? CoCoIcons.stars(bestStars, 3, 18)
        : `<span style="display:inline-flex;align-items:center;gap:4px;font-size:0.8rem;color:#64748b;font-weight:800;">${CoCoIcons.get('lock', 15)} 未解锁</span>`;
      const prog = state.inProgressLessons[lv.id];
      const pill = isCleared
        ? '<span class="level-status-pill done">已通关</span>'
        : isUnlocked
          ? (prog && prog.qIndex > 0
            ? `<span class="level-status-pill play">继续 ${prog.qIndex}/${QUESTIONS_PER_LEVEL} ▶</span>`
            : '<span class="level-status-pill play">去挑战 ▶</span>')
          : '<span class="level-status-pill lock">先过前课</span>';
      const ico = CoCoIcons.forLesson(lv.id);

      return `
        <button class="level-card ${cardClass}" data-level="${lv.id}" ${!isUnlocked ? 'disabled' : ''}>
          <div class="level-num-badge" style="background:${ico.bg}">
            <span class="level-idx-tag">第${lv.id}课</span>
            ${ico.html}
          </div>
          <div class="level-info">
            <div class="level-title">${lv.titleZh}</div>
            <div class="level-en">${lv.titleEn}</div>
            <div class="level-stars-row">
              ${starsStr}
              ${pill}
            </div>
          </div>
        </button>
      `;
    }).join('');

    const showTerm1 = state.mapFilter === 'all' || state.mapFilter === '1';
    const showTerm2 = state.mapFilter === 'all' || state.mapFilter === '2';

    const nextTargetId = Math.min(LEVELS.length, state.unlockedLevel);
    const nextLv = LEVELS.find((l) => l.id === nextTargetId) || LEVELS[0];
    const nextProg = state.inProgressLessons[nextTargetId];
    const resumeText = nextProg && nextProg.qIndex > 0
      ? `第 ${nextLv.id} 课 · ${nextLv.titleZh}（已跳过前 ${nextProg.qIndex} 题，从第 ${nextProg.qIndex + 1} 题继续）`
      : clearedCount > 0
        ? `第 ${nextLv.id} 课 · ${nextLv.titleZh}（已自动跳过前面 ${clearedCount} 课已做内容）`
        : `第 ${nextLv.id} 课 · ${nextLv.titleZh}（开始你的第一课大冒险！）`;

    stageEl.innerHTML = `
      <div class="resume-banner">
        <div class="resume-info">
          <div class="resume-title">🚀 接着学：${resumeText}</div>
          <div class="resume-sub">做对过的题目会自动记住并默认跳过，新旧版本无缝衔接</div>
        </div>
        <button class="toy-btn mint" id="btn-quick-resume">▶ 马上继续</button>
      </div>

      <div class="map-toolbar">
        <div class="map-progress-summary">
          <span class="progress-badge">${CoCoIcons.get('map', 18)} 闯关进度：${clearedCount} / ${LEVELS.length} 课</span>
          <span class="progress-badge">${CoCoIcons.get('star', 18)} 课程星数：${totalEarnedLevelStars} / ${LEVELS.length * 3}</span>
          <span class="progress-badge" style="background:#e6fff3;border-color:#06d6a0;color:#0b6e52;">${CoCoIcons.get('shieldSave', 18)} 学习进度永久保存</span>
        </div>
        <button class="unlock-toggle ${state.freeUnlock ? 'active' : ''}" id="btn-free-unlock">
          ${state.freeUnlock
            ? `${CoCoIcons.get('unlock', 17)} 自由选课：已开启`
            : `${CoCoIcons.get('lock', 17)} 顺序闯关中（点击解锁全40课）`}
        </button>
      </div>

      <div class="term-tabs" role="tablist">
        <button class="term-tab-btn ${state.mapFilter === 'all' ? 'active' : ''}" data-filter="all">${CoCoIcons.get('map', 18)} 全部 40 课</button>
        <button class="term-tab-btn ${state.mapFilter === '1' ? 'active' : ''}" data-filter="1">${CoCoIcons.get('book1', 18)} 一年级上册（第1–20课）</button>
        <button class="term-tab-btn ${state.mapFilter === '2' ? 'active' : ''}" data-filter="2">${CoCoIcons.get('book2', 18)} 一年级下册（第21–40课）</button>
      </div>

      ${showTerm1 ? `
        <section class="term-section">
          <div class="term-header term-1">
            <span>${CoCoIcons.get('book1', 22)} 一年级上册 · Term 1（20 课）</span>
            <span class="term-sub">数数、分与合、位置、10以内加减与连加连减、立体图形、11–20、整点钟表、凑十法</span>
          </div>
          <div class="level-grid">${buildCards(1)}</div>
        </section>
      ` : ''}

      ${showTerm2 ? `
        <section class="term-section">
          <div class="term-header term-2">
            <span>${CoCoIcons.get('book2', 22)} 一年级下册 · Term 2（20 课）</span>
            <span class="term-sub">平面图形与拼图、20以内退位减、应用题、分类、100以内数与加减、人民币找零、小括号、找规律</span>
          </div>
          <div class="level-grid">${buildCards(2)}</div>
        </section>
      ` : ''}
    `;

    setMascotSpeech(
      `欢迎来到一年级上下册 40 课闯关地图！目前已通关 ${clearedCount}/${LEVELS.length} 课，点击亮起的课程开始挑战吧！`,
      "Welcome to CoCo's Math and English Island! Tap a bright level to start your adventure!",
      false
    );

    stageEl.querySelectorAll('.term-tab-btn').forEach((tab) => {
      tab.addEventListener('click', () => {
        CoCoAudio.playPop(2);
        state.mapFilter = tab.dataset.filter;
        renderMap();
      });
    });

    document.getElementById('btn-quick-resume').addEventListener('click', () => {
      CoCoAudio.playPop(5);
      startLevel(nextTargetId, false);
    });

    document.getElementById('btn-free-unlock').addEventListener('click', () => {
      CoCoAudio.playPop(4);
      state.freeUnlock = !state.freeUnlock;
      saveProgress();
      renderMap();
    });

    stageEl.querySelectorAll('.level-card:not(.locked)').forEach((card) => {
      card.addEventListener('click', () => {
        const id = Number(card.dataset.level);
        CoCoAudio.playPop(5);
        startLevel(id);
      });
    });
  }

  function startLevel(levelId, forceRestart = false) {
    state.view = 'level';
    state.activeLevelId = levelId;
    state.sessionSeenKeys = new Set();
    const saved = !forceRestart ? state.inProgressLessons[levelId] : null;
    if (saved && saved.qIndex > 0 && saved.qIndex < QUESTIONS_PER_LEVEL) {
      state.qIndex = saved.qIndex;
      state.qResults = [...(saved.qResults || [])];
    } else {
      state.qIndex = 0;
      state.qResults = [];
      if (forceRestart) delete state.inProgressLessons[levelId];
    }
    updateHUD();

    const level = LEVELS.find((l) => l.id === levelId);
    renderWordChips(level.words);
    renderCurrentQuestion();
  }

  // =========================================================
  // LEVEL ROUTER -> 40 Curriculum Lessons (上册20课 + 下册20课)
  // =========================================================
  function renderCurrentQuestion() {
    state.locked = false;
    state.firstTryFailed = false;
    state.currentCategory = 'math';
    state.currentWord = null;
    state.currentPromptSummary = '';
    const level = LEVELS.find((l) => l.id === state.activeLevelId);
    const qi = state.qIndex;

    // 5 Active English Pronunciation & Practice Questions in EVERY lesson!
    if (qi === 2) return renderEnListenQ(level);         // 🎧 听音选图
    if (qi === 3) return renderEnPronouncePickQ(level);  // 🔊 听音辨词（3选1发音）
    if (qi === 6) return renderEnSpeakAloudQ(level);     // 🎙️ 英语大声跟读
    if (qi === 7) return renderEnWordMatchQ(level);      // 🔤 认词听音配对
    if (qi === 9) return renderEnSpellQ(level);          // ✨ 听音拼单词

    // Map remaining 5 math slots (qi: 0, 1, 4, 5, 8 -> mq: 0, 1, 2, 3, 4)
    const mqMap = { 0: 0, 1: 1, 4: 2, 5: 3, 8: 4 };
    const mq = mqMap[qi] ?? 0;

    switch (level.id) {
      // ---- 一年级上册 · 20 课 (Lessons 1–20) ----
      case 1:  return mq < 3 ? renderCountQ(level, 1, 5) : renderOrdinalQ(level);
      case 2:  return renderCountQ(level, 6, 10);
      case 3:  return renderCompareQ(level, 1, 10);
      case 4:  return mq < 3 ? renderPositionQ(level) : renderFrontBehindQ(level);
      case 5:  return renderBondQ(level, 3, 5);
      case 6:  return renderCalcQ(level, { mode: 'add5' });
      case 7:  return renderCalcQ(level, { mode: 'sub5zero' });
      case 8:  return render3DShapeQ(level);
      case 9:  return renderBondQ(level, 6, 10);
      case 10: return renderCalcQ(level, { mode: 'add10' });
      case 11: return renderCalcQ(level, { mode: 'sub10' });
      case 12: return renderChainCalcQ(level, false, mq < 3 ? 'add' : 'sub');
      case 13: return renderChainCalcQ(level, true);
      case 14: return renderBundlesQ(level, 11, 20);
      case 15: return renderCompareQ(level, 11, 20);
      case 16: return renderCalcQ(level, { mode: 'tenPlus' });
      case 17: return renderClockQ(level);
      case 18: return renderCalcQ(level, { mode: 'makeTen9' });
      case 19: return renderCalcQ(level, { mode: 'makeTen876' });
      case 20: // Term 1 Grand Review
        if (mq === 0) return renderPositionQ(level);
        if (mq === 1) return render3DShapeQ(level);
        if (mq === 2) return renderClockQ(level);
        if (mq === 3) return renderChainCalcQ(level, false, 'add');
        return renderCalcQ(level, { mode: 'makeTen876' });

      // ---- 一年级下册 · 20 课 (Lessons 21–40) ----
      case 21: return render2DShapeQ(level, true);
      case 22: return render2DShapeQ(level, false);
      case 23: return renderShapePuzzleQ(level);
      case 24: return renderCalcQ(level, { mode: 'sub9' });
      case 25: return renderCalcQ(level, { mode: 'sub876' });
      case 26: return renderCalcQ(level, { mode: 'sub5432' });
      case 27: return renderStoryQ(level);
      case 28: return renderSortQ(level, true);
      case 29: return renderSortQ(level, false);
      case 30: return renderBundlesQ(level, 10, 100, true);
      case 31: return renderBundlesQ(level, 21, 99, false);
      case 32: return mq < 3 ? renderCompareQ(level, 21, 99) : renderHundredChartQ(level);
      case 33: return renderCalcQ(level, { mode: 'tensAddSub' });
      case 34: return mq < 3 ? renderMoneyQ(level, 'wallet') : renderYuanJiaoQ(level);
      case 35: return renderMoneyQ(level, 'shop');
      case 36: return renderChangeQ(level);
      case 37: return renderParensQ(level);
      case 38: return renderCalcQ(level, { mode: 'twoDigitAddSub' });
      case 39: return renderPatternQ(level);
      case 40: // Grade 1 Grand Finale
        if (mq === 0) return renderShapePuzzleQ(level);
        if (mq === 1) return renderParensQ(level);
        if (mq === 2) return renderChangeQ(level);
        if (mq === 3) return renderPatternQ(level);
        return renderCalcQ(level, { mode: 'twoDigitAddSub' });
    }
  }

  // ---------- Renderer 1: Counting (Level 1) ----------
  function renderCountQ(level, min, max) {
    const { target, theme } = pickFresh(
      () => ({ target: randInt(min, max), theme: pickRandom(COUNT_THEMES) }),
      (c) => `count:${level.id}:${c.target}:${c.theme.art}`
    );
    const counted = new Set();
    const noun = target === 1 ? theme.singular : theme.plural;

    const itemsHTML = Array.from({ length: target }, (_, i) => `
      <div class="count-item" data-idx="${i}" style="animation-delay:${(i * 0.04).toFixed(2)}s" role="button" tabindex="0">
        ${CoCoIcons.art(theme.art, 44)}
      </div>
    `).join('');

    const choicesHTML = makeNumericChoices(target, min, max).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="count-arena">${itemsHTML}</div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `点一点下面的${theme.zh}，一起用英语数一数一共有几个！`,
      `How many ${theme.plural} do you see? Tap each one to count with me!`,
      true
    );

    stageEl.querySelectorAll('.count-item').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = el.dataset.idx;
        if (!counted.has(idx)) {
          counted.add(idx);
          el.classList.add('counted');
          const b = document.createElement('span');
          b.className = 'count-badge';
          b.textContent = counted.size;
          el.appendChild(b);
          CoCoAudio.playPop(counted.size);
          CoCoAudio.speakEN(numToEn(counted.size));
        }
      });
    });

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === target) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! ${cap(numToEn(val))} ${noun}!`);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`再点一点上面的${theme.zh}数一数吧！`, `Not ${numToEn(val)}. Count again!`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 2: Positions Up/Down/Left/Right (Level 2) ----------
  function renderPositionQ(level) {
    const gridItems = shuffle(POSITION_ITEMS).slice(0, 9);
    const centerItem = gridItems[4]; // index 4 is center of 3x3
    const dirs = [
      { idx: 1, zh: '上面', en: 'above', prep: 'above the', voice: 'Look at the yellow box in the middle! Tap the friend above it!' },
      { idx: 7, zh: '下面', en: 'below', prep: 'below the', voice: 'Look at the yellow box in the middle! Tap the friend below it!' },
      { idx: 3, zh: '左边', en: 'left', prep: 'to the left of the', voice: 'Look at the yellow box in the middle! Tap the friend to the left of it!' },
      { idx: 5, zh: '右边', en: 'right', prep: 'to the right of the', voice: 'Look at the yellow box in the middle! Tap the friend to the right of it!' }
    ];
    const dir = pickRandom(dirs);
    const targetItem = gridItems[dir.idx];

    const cellsHTML = gridItems.map((item, i) => `
      <div class="pos-cell ${i === 4 ? 'anchor' : ''}" data-idx="${i}" role="button" tabindex="0">
        ${CoCoIcons.art(item.art, 46)}
        <span class="pos-cell-label">${item.zh}</span>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">请点击在「${centerItem.zh}」<strong>${dir.zh}</strong>的伙伴！</div>
        <div class="prompt-en">${CoCoIcons.get('speakerBlue', 16)} Tap the friend <u>${dir.prep} ${centerItem.en}</u>!</div>
      </div>
      <div class="pos-grid">${cellsHTML}</div>
    `;

    setMascotSpeech(
      `看中间黄色格子里的${centerItem.zh}，找出在它${dir.zh}的是谁？`,
      dir.voice,
      true
    );

    stageEl.querySelectorAll('.pos-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        if (state.locked) return;
        const idx = Number(cell.dataset.idx);
        if (idx === dir.idx) {
          cell.classList.add('correct');
          onQuestionCorrect(`Yes! The ${targetItem.en} is ${dir.prep} ${centerItem.en}!`);
        } else {
          cell.classList.add('wrong');
          onQuestionWrong(
            `再看清楚哦！要找「${centerItem.zh}」的${dir.zh}！`,
            `Try again! Look ${dir.prep} ${centerItem.en}!`
          );
          setTimeout(() => cell.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 3: Visual Addition & Subtraction (Levels 3, 6, 8, 12) ----------
  function renderCalcQ(level, opts) {
    const theme = pickRandom(COUNT_THEMES);

    const { a, b, op, ans, showVisuals } = pickFresh(() => {
      let a, b, op, ans;
      let showVisuals = true;
      if (opts.mode === 'add5') {
        op = '+';
        ans = randInt(2, 5);
        a = randInt(1, ans - 1);
        b = ans - a;
      } else if (opts.mode === 'sub5zero') {
        op = '-';
        a = randInt(1, 5);
        b = Math.random() < 0.35 ? a : randInt(0, a);
        ans = a - b;
      } else if (opts.mode === 'add10') {
        op = '+';
        ans = randInt(5, 10);
        a = randInt(1, ans - 1);
        b = ans - a;
      } else if (opts.mode === 'sub10') {
        op = '-';
        a = randInt(5, 10);
        b = randInt(1, a - 1);
        ans = a - b;
      } else if (opts.mode === 'tenPlus') {
        op = Math.random() < 0.5 ? '+' : '-';
        const o = randInt(1, 9);
        if (op === '+') { a = 10; b = o; ans = 10 + o; }
        else { a = 10 + o; b = Math.random() < 0.5 ? o : 10; ans = a - b; }
      } else if (opts.mode === 'makeTen9') {
        op = '+';
        a = 9;
        b = randInt(2, 9);
        ans = a + b;
      } else if (opts.mode === 'makeTen876') {
        op = '+';
        a = pickRandom([8, 7, 6, 5, 4, 3, 2]);
        b = randInt(Math.max(2, 11 - a), 9);
        ans = a + b;
      } else if (opts.mode === 'sub9') {
        op = '-';
        b = 9;
        a = randInt(11, 18);
        ans = a - b;
      } else if (opts.mode === 'sub876') {
        op = '-';
        b = pickRandom([8, 7, 6]);
        a = randInt(11, 10 + b - 1);
        ans = a - b;
      } else if (opts.mode === 'sub5432') {
        op = '-';
        b = pickRandom([5, 4, 3, 2]);
        a = randInt(11, 10 + b - 1);
        ans = a - b;
      } else if (opts.mode === 'tensAddSub') {
        showVisuals = false;
        op = Math.random() < 0.55 ? '+' : '-';
        if (op === '+') {
          a = randInt(1, 5) * 10;
          b = randInt(1, 4) * 10;
          ans = a + b;
        } else {
          a = randInt(4, 9) * 10;
          b = randInt(1, a / 10 - 1) * 10;
          ans = a - b;
        }
      } else {
        showVisuals = false;
        op = Math.random() < 0.55 ? '+' : '-';
        if (Math.random() < 0.45) {
          const d = pickRandom([10, 20, 30]);
          if (op === '+') { a = randInt(12, 65); b = d; ans = a + b; }
          else { a = randInt(d + 11, 95); b = d; ans = a - b; }
        } else {
          if (op === '+') {
            a = randInt(21, 74);
            b = randInt(1, Math.max(1, 9 - (a % 10)));
            ans = a + b;
          } else {
            a = randInt(25, 89);
            b = randInt(1, Math.max(1, a % 10));
            ans = a - b;
          }
        }
      }
      return { a, b, op, ans, showVisuals };
    }, (c) => `calc:${opts.mode}:${c.a}${c.op}${c.b}`);

    const isSub = op === '-';
    const opWord = isSub ? 'minus' : 'plus';
    state.currentPromptSummary = `${a} ${op} ${b} = ?`;
    const step = opts.mode === 'tensAddSub' ? 10 : 1;
    const choicesHTML = makeNumericChoices(ans, 0, 100, step).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    let visualSection = '';
    if (showVisuals) {
      let groupsHTML = '';
      if (!isSub) {
        const gA = Array.from({ length: a }, () => `<span class="calc-emoji">${CoCoIcons.art(theme.art, 34)}</span>`).join('');
        const gB = Array.from({ length: b }, () => `<span class="calc-emoji">${CoCoIcons.art(theme.art, 34)}</span>`).join('');
        groupsHTML = `
          <div class="calc-groups">
            <div class="calc-group group-a" id="group-a">${gA}</div>
            <div class="calc-op-badge">+</div>
            <div class="calc-group group-b" id="group-b">${gB}</div>
          </div>
        `;
      } else {
        const items = Array.from({ length: a }, (_, i) => {
          const isRemoved = i >= a - b;
          return `<span class="calc-emoji ${isRemoved ? 'removable' : ''}">${CoCoIcons.art(theme.art, 34)}</span>`;
        }).join('');
        groupsHTML = `<div class="calc-groups"><div class="calc-group group-a" style="max-width:560px">${items}</div></div>`;
      }

      const tip = (opts.mode === 'makeTen9' || opts.mode === 'makeTen876')
        ? `💡 凑十法小提示：先给 ${a} 凑 ${10 - a} 个变成 10，再加上剩下的 ${b - (10 - a)} 个！`
        : (opts.mode === 'sub9' || opts.mode === 'sub876' || opts.mode === 'sub5432')
          ? `💡 破十法小提示：把 ${a} 分成 10 和 ${a - 10}，先算 10 - ${b} = ${10 - b}，再加 ${a - 10}！`
          : '';

      visualSection = `
        <div class="calc-visual-stage">
          ${tip ? `<div class="gator-hint">${tip}</div>` : ''}
          ${groupsHTML}
          ${buildTenFramesHTML(a, isSub ? 0 : b, isSub, isSub ? b : 0)}
          <button class="toy-btn sunny" id="btn-play-magic">🎬 播放魔法动画</button>
        </div>
      `;
    }

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="equation-banner">
        <span class="eq-box">${a}</span>
        <span class="eq-box op">${op}</span>
        <span class="eq-box">${b}</span>
        <span>=</span>
        <span class="eq-box answer-slot" id="eq-answer-slot">?</span>
      </div>
      <div class="eq-english" id="eq-english-btn">
        🔈 "${cap(numToEn(a))} <strong>${opWord}</strong> ${numToEn(b)} equals ... ?"
      </div>
      ${visualSection}
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    const calcPromptEN = opts.mode === 'makeTen'
      ? 'Try making ten first! You can solve this addition!'
      : isSub
        ? "Let's take some away! How many are left?"
        : "Let's add them together! How many do we have in all?";

    setMascotSpeech(
      `算一算 ${a} ${op} ${b} 等于几？`,
      calcPromptEN,
      true
    );

    document.getElementById('eq-english-btn').addEventListener('click', () => {
      CoCoAudio.speakEN(calcPromptEN);
    });

    const magicBtn = document.getElementById('btn-play-magic');
    if (magicBtn) {
      magicBtn.addEventListener('click', () => {
        CoCoAudio.playPop(4);
        if (!isSub) {
          const gA = document.getElementById('group-a');
          const gB = document.getElementById('group-b');
          gA.classList.remove('merging-left');
          gB.classList.remove('merging-right');
          void gA.offsetWidth;
          gA.classList.add('merging-left');
          gB.classList.add('merging-right');
          CoCoAudio.speakEN('Put the two groups together and count them all!');
        } else {
          stageEl.querySelectorAll('.calc-emoji.removable').forEach((el, idx) => {
            el.classList.remove('fly-away');
            setTimeout(() => {
              el.classList.add('fly-away');
              CoCoAudio.playPop(idx);
            }, idx * 110);
          });
          CoCoAudio.speakEN('Watch them fly away! How many are left now?');
        }
      });
    }

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === ans) {
          btn.classList.add('correct');
          const slot = document.getElementById('eq-answer-slot');
          slot.textContent = ans;
          slot.classList.add('solved');
          onQuestionCorrect(`${cap(numToEn(a))} ${opWord} ${numToEn(b)} equals ${numToEn(ans)}!`);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('差一点点，看看十格阵或再算一遍哦！', 'Try again! You can do it!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 4: 3D Solid Shapes (Level 4) ----------
  function build3DSVG(id, color) {
    if (id === 'cube') {
      return `
        <svg viewBox="0 0 100 100" class="shape-svg">
          <polygon points="50,12 86,30 50,48 14,30" fill="#FF9E9E" stroke="#fff" stroke-width="2.5"/>
          <polygon points="14,30 50,48 50,88 14,70" fill="${color}" stroke="#fff" stroke-width="2.5"/>
          <polygon points="86,30 50,48 50,88 86,70" fill="#D94B4B" stroke="#fff" stroke-width="2.5"/>
        </svg>`;
    }
    if (id === 'cuboid') {
      return `
        <svg viewBox="0 0 100 100" class="shape-svg">
          <polygon points="24,24 90,24 76,42 10,42" fill="#9CE5FC" stroke="#fff" stroke-width="2.5"/>
          <rect x="10" y="42" width="66" height="36" fill="${color}" stroke="#fff" stroke-width="2.5"/>
          <polygon points="76,42 90,24 90,60 76,78" fill="#2A9EC4" stroke="#fff" stroke-width="2.5"/>
        </svg>`;
    }
    if (id === 'cylinder') {
      return `
        <svg viewBox="0 0 100 100" class="shape-svg">
          <path d="M22,26 L22,74 A28,12 0 0,0 78,74 L78,26 Z" fill="${color}" stroke="#fff" stroke-width="2.5"/>
          <ellipse cx="50" cy="26" rx="28" ry="12" fill="#7BF0CE" stroke="#fff" stroke-width="2.5"/>
        </svg>`;
    }
    // sphere
    return `
      <svg viewBox="0 0 100 100" class="shape-svg">
        <defs>
          <radialGradient id="spGrad" cx="35%" cy="30%" r="65%">
            <stop offset="0%" stop-color="#FFF5B8"/>
            <stop offset="65%" stop-color="${color}"/>
            <stop offset="100%" stop-color="#E09F1F"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="38" fill="url(#spGrad)" stroke="#fff" stroke-width="3"/>
      </svg>`;
  }

  function render3DShapeQ(level) {
    const cards = shuffle(SHAPES_3D);
    const target = pickFresh(() => pickRandom(cards), (t) => `3d:${t.id}`);

    const cardsHTML = cards.map((s) => `
      <div class="shape-card" data-id="${s.id}" role="button" tabindex="0">
        ${build3DSVG(s.id, s.color)}
        <div class="shape-label-zh">${s.zh}</div>
        <div class="shape-label-en">${s.en}</div>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">请找出：<strong>${target.zh}</strong>（${target.exampleZh}）！</div>
        <div class="prompt-en">🔈 Find the <u>${target.en}</u> (${target.exampleEn})!</div>
      </div>
      <div class="shapes-grid">${cardsHTML}</div>
    `;

    const prompts3D = {
      cube: 'Can you find the cube? It looks like a little dice!',
      cuboid: 'Can you find the cuboid? It looks like a gift box!',
      cylinder: 'Can you find the cylinder? It looks like a cup!',
      sphere: 'Can you find the sphere? It looks like a bouncy ball!'
    };
    const praises3D = {
      cube: 'Yes! That is a cube! You found it!',
      cuboid: 'Yes! That is a cuboid! You found it!',
      cylinder: 'Yes! That is a cylinder! You found it!',
      sphere: 'Yes! That is a sphere! You found it!'
    };

    setMascotSpeech(
      `请找出哪个立体图形是「${target.zh}」？它${target.exampleZh}！`,
      prompts3D[target.id],
      true
    );

    stageEl.querySelectorAll('.shape-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (state.locked) return;
        if (card.dataset.id === target.id) {
          card.classList.add('dance');
          onQuestionCorrect(praises3D[target.id], praises3D[target.id]);
        } else {
          card.classList.add('wrong');
          onQuestionWrong(`再仔细看看，我们要找${target.zh}（${target.exampleZh}）！`, prompts3D[target.id]);
          setTimeout(() => card.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 5: Compare Seesaw (Levels 1 & 5) ----------
  function renderCompareQ(level, min, max) {
    const { left, right } = pickFresh(() => {
      const l = randInt(min, max);
      const r = Math.random() < 0.25 ? l : randInt(min, max);
      return { left: l, right: r };
    }, (c) => `cmp:${min}-${max}:${c.left}:${c.right}`);
    const op = left > right ? '>' : left < right ? '<' : '=';
    const theme = pickRandom(COUNT_THEMES);
    const tiltClass = left > right ? 'tilt-left' : left < right ? 'tilt-right' : 'tilt-even';

    const leftIcons = Array.from({ length: Math.min(left, 10) }, () => CoCoIcons.art(theme.art, 17)).join('') + (left > 10 ? ` <span style="font-size:0.8rem;font-weight:900;">+${left - 10}</span>` : '');
    const rightIcons = Array.from({ length: Math.min(right, 10) }, () => CoCoIcons.art(theme.art, 17)).join('') + (right > 10 ? ` <span style="font-size:0.8rem;font-weight:900;">+${right - 10}</span>` : '');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="seesaw-arena">
        <div class="gator-hint">🐊 记忆口诀：鳄鱼大嘴巴，总是朝向更大的数字！</div>
        <div class="seesaw-wrapper">
          <div class="seesaw-beam ${tiltClass}">
            <div class="seesaw-side left">
              <div class="seesaw-num">${left}</div>
              <div class="seesaw-en">${cap(numToEn(left))}</div>
              <div class="seesaw-icons">${leftIcons}</div>
            </div>
            <div class="seesaw-side right">
              <div class="seesaw-num">${right}</div>
              <div class="seesaw-en">${cap(numToEn(right))}</div>
              <div class="seesaw-icons">${rightIcons}</div>
            </div>
          </div>
          <div class="seesaw-fulcrum"></div>
        </div>
      </div>
      <div class="choices-row" id="q-choices">
        <button class="choice-btn" data-op=">"><span class="choice-main">&gt;</span><span class="choice-sub">大于 · Greater than</span></button>
        <button class="choice-btn" data-op="="><span class="choice-main">=</span><span class="choice-sub">等于 · Equal to</span></button>
        <button class="choice-btn" data-op="<"><span class="choice-main">&lt;</span><span class="choice-sub">小于 · Less than</span></button>
      </div>
    `;

    setMascotSpeech(
      `比一比 ${left} 和 ${right}，选出正确的符号！`,
      'Look at the seesaw! Which number is bigger?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (btn.dataset.op === op) {
          btn.classList.add('correct');
          const phrase = op === '>' ? 'is greater than' : op === '<' ? 'is less than' : 'is equal to';
          const voiceLine = op === '>'
            ? 'Yes! Greater than! The big mouth eats the bigger number!'
            : op === '<'
              ? 'Yes! Less than! You got it right!'
              : 'Yes! They are equal! The seesaw is balanced!';
          onQuestionCorrect(`${cap(numToEn(left))} ${phrase} ${numToEn(right)}!`, voiceLine);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('看看跷跷板沉下去的那一边，数字更大哦！', 'Look at the heavier side of the seesaw and try again!', 'Look at the heavier side of the seesaw and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 6: Telling Time Clock (Level 6) ----------
  function buildClockSVG(hour) {
    const hourAngle = (hour % 12) * 30;
    const nums = Array.from({ length: 12 }, (_, i) => {
      const n = i + 1;
      const rad = ((n * 30 - 90) * Math.PI) / 180;
      const x = 100 + Math.cos(rad) * 70;
      const y = 100 + Math.sin(rad) * 70 + 6;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" fill="#2C2A4A">${n}</text>`;
    }).join('');

    return `
      <svg viewBox="0 0 200 200" class="clock-svg" aria-label="${hour}点钟表">
        <circle cx="100" cy="100" r="92" fill="#FFD166" stroke="#E0A82E" stroke-width="6"/>
        <circle cx="100" cy="100" r="82" fill="#FFFFFF"/>
        ${nums}
        <!-- Minute hand pointing to 12 -->
        <line x1="100" y1="100" x2="100" y2="34" stroke="#4CC9F0" stroke-width="6" stroke-linecap="round"/>
        <!-- Hour hand -->
        <line x1="100" y1="100" x2="100" y2="52" stroke="#FF6B6B" stroke-width="8" stroke-linecap="round" transform="rotate(${hourAngle} 100 100)"/>
        <circle cx="100" cy="100" r="8" fill="#2C2A4A"/>
      </svg>
    `;
  }

  function renderClockQ(level) {
    const hour = randInt(1, 12);
    const choices = makeNumericChoices(hour, 1, 12);

    const choicesHTML = choices.map((h) => `
      <button class="choice-btn" data-val="${h}">
        <span class="choice-main">${h}:00</span>
        <span class="choice-sub">${cap(numToEn(h))} o'clock</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="clock-stage">
        ${buildClockSVG(hour)}
        <div class="clock-hint-pill">💡 蓝色长针指着 12，红色短针指着几就是几点整！</div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      '看一看小闹钟，现在是几点整呀？',
      'Look at the clock! What time is it?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === hour) {
          btn.classList.add('correct');
          const line = `Yes! It is ${numToEn(hour)} o'clock!`;
          onQuestionCorrect(line, line);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('看看红色的短指针指着数字几哦！', 'Look at the short red hand and try again!', 'Look at the short red hand and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 7: 2D Plane Shapes & Colors (Level 7) ----------
  function build2DSVG(shapeId, hex) {
    const face = `
      <circle cx="40" cy="48" r="3.8" fill="#2C2A4A" />
      <circle cx="60" cy="48" r="3.8" fill="#2C2A4A" />
      <path d="M 43 58 Q 50 64 57 58" fill="none" stroke="#2C2A4A" stroke-width="3" stroke-linecap="round" />
    `;
    let body = '';
    if (shapeId === 'circle') body = `<circle cx="50" cy="50" r="40" fill="${hex}" stroke="#fff" stroke-width="4" />`;
    else if (shapeId === 'square') body = `<rect x="14" y="14" width="72" height="72" rx="10" fill="${hex}" stroke="#fff" stroke-width="4" />`;
    else if (shapeId === 'rectangle') body = `<rect x="6" y="22" width="88" height="56" rx="10" fill="${hex}" stroke="#fff" stroke-width="4" />`;
    else if (shapeId === 'triangle') body = `<polygon points="50,10 90,86 10,86" stroke-linejoin="round" fill="${hex}" stroke="#fff" stroke-width="4" />`;
    else if (shapeId === 'parallelogram') body = `<polygon points="24,22 92,22 76,78 8,78" stroke-linejoin="round" fill="${hex}" stroke="#fff" stroke-width="4" />`;
    else body = `<polygon points="50,8 62,36 92,38 69,58 76,88 50,72 24,88 31,58 8,38 38,36" stroke-linejoin="round" fill="${hex}" stroke="#fff" stroke-width="3.5" />`;
    return `<svg viewBox="0 0 100 100" class="shape-svg">${body}${face}</svg>`;
  }

  function render2DShapeQ(level, basicOnly = false) {
    const pool = basicOnly ? SHAPES_2D.slice(0, 4) : SHAPES_2D;
    const shapes = shuffle(pool);
    const colors = shuffle(COLORS);
    const cards = shapes.map((sh, i) => ({ shape: sh, color: colors[i % colors.length] }));
    const target = pickFresh(() => pickRandom(cards), (t) => `2d:${basicOnly ? 'b' : 'a'}:${t.shape.id}`);

    const cardsHTML = cards.map((item, idx) => `
      <div class="shape-card" data-idx="${idx}" role="button" tabindex="0">
        ${build2DSVG(item.shape.id, item.color.hex)}
        <div class="shape-label-zh">${item.shape.zh}</div>
        <div class="shape-label-en">${item.shape.en}</div>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">请找出：${target.color.zh}的<strong>${target.shape.zh}</strong>！</div>
        <div class="prompt-en">🔈 Find the <u>${target.color.en} ${target.shape.en}</u>!</div>
      </div>
      <div class="shapes-grid">${cardsHTML}</div>
    `;

    setMascotSpeech(
      `请找出「${target.color.zh}的${target.shape.zh}」！`,
      `Can you find the ${target.shape.en.toLowerCase()}?`,
      true
    );

    stageEl.querySelectorAll('.shape-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (state.locked) return;
        const item = cards[Number(card.dataset.idx)];
        if (item.shape.id === target.shape.id) {
          card.classList.add('dance');
          const praise = `Yes! That is a ${target.shape.en.toLowerCase()}! Awesome!`;
          onQuestionCorrect(`Yes! That is a ${target.color.en} ${target.shape.en}!`, praise);
        } else {
          card.classList.add('wrong');
          onQuestionWrong(
            `这是${item.shape.zh}，我们要找${target.color.zh}的${target.shape.zh}哦！`,
            `Can you find the ${target.shape.en.toLowerCase()}?`
          );
          setTimeout(() => card.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 8: Sorting & Grouping (Level 9) ----------
  function renderSortQ(level, simpleTwo = false) {
    const pool = simpleTwo ? SORT_CATEGORIES.slice(0, 2) : SORT_CATEGORIES;
    const cats = shuffle(pool);
    const targetCat = cats[0];
    const otherCat = cats[1];
    const targetCount = randInt(3, 6);
    const otherCount = randInt(3, 5);

    const mixed = shuffle([
      ...Array.from({ length: targetCount }, () => ({ art: pickRandom(targetCat.items), isTarget: true })),
      ...Array.from({ length: otherCount }, () => ({ art: pickRandom(otherCat.items), isTarget: false }))
    ]);

    const itemsHTML = mixed.map((it, i) => `
      <div class="sort-item" data-idx="${i}" style="animation-delay:${(i * 0.03).toFixed(2)}s" role="button" tabindex="0">
        ${CoCoIcons.art(it.art, 44)}
      </div>
    `).join('');

    const choicesHTML = makeNumericChoices(targetCount, 1, 10).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">分类数一数：下面一共有几个<strong>「${targetCat.nameZh}」</strong>？（可以点一点做标记）</div>
        <div class="prompt-en">🔈 How many <u>${targetCat.nameEn}</u> are there?</div>
      </div>
      <div class="sort-arena">${itemsHTML}</div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `请帮 CoCo 分类整理，数一数一共有几个「${targetCat.nameZh}」！`,
      `Let's sort and count! How many ${targetCat.nameEn} do you see?`,
      true
    );

    stageEl.querySelectorAll('.sort-item').forEach((el) => {
      el.addEventListener('click', () => {
        el.classList.toggle('marked');
        CoCoAudio.playPop(3);
      });
    });

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === targetCount) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! There are ${numToEn(targetCount)} ${targetCat.nameEn}!`);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`再仔细只数「${targetCat.nameZh}」哦，点一下可以做绿色标记！`, `Count only the ${targetCat.nameEn}!`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 9: Tens & Ones Bundles (Levels 5 & 10) ----------
  function renderBundlesQ(level, min, max, tensOnly = false) {
    const num = pickFresh(
      () => (tensOnly ? randInt(1, 10) * 10 : randInt(min, max)),
      (n) => `bundles:${tensOnly ? 't' : 'n'}:${n}`
    );
    const tens = Math.floor(num / 10);
    const ones = num % 10;

    const tensHTML = Array.from({ length: tens }, (_, i) =>
      `<div class="ten-bundle" style="animation-delay:${(i * 0.05).toFixed(2)}s"></div>`
    ).join('');
    const onesHTML = ones > 0
      ? Array.from({ length: ones }, (_, i) =>
          `<div class="one-stick" style="animation-delay:${(i * 0.05).toFixed(2)}s"></div>`
        ).join('')
      : '<span style="color:#94a3b8; font-weight:800;">0 根</span>';

    const choicesHTML = makeNumericChoices(num, min, max, tensOnly ? 10 : 1).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh"><strong>${tens} 个十</strong> 和 <strong>${ones} 个一</strong> 合起来是多少？</div>
        <div class="prompt-en">🔈 ${tens} tens and ${ones} ones make what number?</div>
      </div>
      <div class="bundles-arena">
        <div class="bundles-group">
          <div class="tens-row">${tensHTML}</div>
          <div class="bundles-label">十位：${tens} 捆（每捆 10 根）</div>
        </div>
        <div class="bundles-group">
          <div class="ones-row">${onesHTML}</div>
          <div class="bundles-label">个位：${ones} 根</div>
        </div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `数一数，${tens} 捆十根小棒加上 ${ones} 根单根小棒，一共是多少？`,
      'Count the ten bundles and the single sticks! What number do they make?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === num) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! The number is ${numToEn(num)}!`, 'Awesome! You know your tens and ones!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`提示：十位写 ${tens}，个位写 ${ones} 哦！`, 'Look closely at the bundles of ten and try again!', 'Look closely at the bundles of ten and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 10: RMB Money & Mini Shop (Level 11) ----------
  function renderMoneyQ(level, subType) {
    let ans = 0;
    let arenaHTML = '';
    let zhPrompt = '';
    let enPrompt = '';

    if (subType === 'wallet') {
      const bills = [];
      const n10 = randInt(0, 2);
      const n5 = randInt(1, 2);
      const n1 = randInt(1, 3);
      for (let i = 0; i < n10; i++) bills.push({ val: 10, html: '<div class="rmb-bill v10">¥10 十元</div>' });
      for (let i = 0; i < n5; i++) bills.push({ val: 5, html: '<div class="rmb-bill v5">¥5 五元</div>' });
      for (let i = 0; i < n1; i++) bills.push({ val: 1, html: '<div class="rmb-coin">1元</div>' });
      ans = n10 * 10 + n5 * 5 + n1;

      zhPrompt = '数一数钱包里一共有多少元人民币？';
      enPrompt = "Let's count the bills and coins! How much money is in the wallet?";
      arenaHTML = `
        <div class="shop-arena">
          <div class="rmb-wallet">${bills.map((b) => b.html).join('')}</div>
        </div>
      `;
    } else {
      const pair = shuffle(SHOP_ITEMS).slice(0, 2);
      ans = pair[0].price + pair[1].price;
      zhPrompt = `买一个「${pair[0].zh}」和一个「${pair[1].zh}」，一共需要多少元？`;
      enPrompt = "Welcome to CoCo's mini shop! How much do these two items cost together?";
      arenaHTML = `
        <div class="shop-arena">
          <div class="shop-items-row">
            <div class="shop-tag-card">
              <div class="shop-tag-emoji">${CoCoIcons.art(pair[0].art, 52)}</div>
              <div class="shop-tag-name">${pair[0].zh} (${pair[0].en})</div>
              <div class="shop-price-pill">${pair[0].price} 元</div>
            </div>
            <div class="calc-op-badge">+</div>
            <div class="shop-tag-card">
              <div class="shop-tag-emoji">${CoCoIcons.art(pair[1].art, 52)}</div>
              <div class="shop-tag-name">${pair[1].zh} (${pair[1].en})</div>
              <div class="shop-price-pill">${pair[1].price} 元</div>
            </div>
          </div>
        </div>
      `;
    }

    const choicesHTML = makeNumericChoices(ans, 1, 50).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n} 元</span>
        <span class="choice-sub">${cap(numToEn(n))} yuan</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🪙 ${zhPrompt}</div>
        <div class="prompt-en">🔈 ${enPrompt}</div>
      </div>
      ${arenaHTML}
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(zhPrompt, enPrompt, true);

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === ans) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! That is ${numToEn(ans)} yuan!`);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('把每张钱币的面额加起来再算一次哦！', 'Add them up and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 11: Pattern Sequence (Level 12) ----------
  function renderPatternQ(level) {
    const isNumPattern = Math.random() < 0.45;
    let seq = [];
    let ansDisplay = '';
    let ansSpoken = '';
    let options = [];

    if (isNumPattern) {
      const step = pickRandom([2, 5, 10]);
      const start = step === 10 ? randInt(1, 4) * 10 : randInt(2, 10);
      seq = [start, start + step, start + step * 2, start + step * 3];
      const ans = start + step * 4;
      ansDisplay = String(ans);
      ansSpoken = numToEn(ans);
      options = makeNumericChoices(ans, 1, 100, step === 10 ? 10 : 1).map((n) => ({
        main: String(n),
        sub: cap(numToEn(n)),
        isCorrect: n === ans
      }));
    } else {
      const pool = shuffle([
        { art: 'apple', en: 'apple', zh: '苹果' },
        { art: 'banana', en: 'banana', zh: '香蕉' },
        { art: 'star_obj', en: 'star', zh: '星星' },
        { art: 'balloon', en: 'balloon', zh: '气球' },
        { art: 'cat', en: 'cat', zh: '小猫' },
        { art: 'dog', en: 'dog', zh: '小狗' }
      ]);
      const [A, B, C] = pool;
      const useABC = Math.random() < 0.45;
      if (useABC) {
        seq = [A, B, C, A, B].map((x) => CoCoIcons.art(x.art, 40));
        ansDisplay = CoCoIcons.art(C.art, 40);
        ansSpoken = C.en;
        options = shuffle([A, B, C, pool[3]]).map((it) => ({
          main: CoCoIcons.art(it.art, 38),
          sub: `${it.zh} · ${cap(it.en)}`,
          isCorrect: it.art === C.art
        }));
      } else {
        seq = [A, B, A, B, A].map((x) => CoCoIcons.art(x.art, 40));
        ansDisplay = CoCoIcons.art(B.art, 40);
        ansSpoken = B.en;
        options = shuffle([A, B, C, pool[3]]).map((it) => ({
          main: CoCoIcons.art(it.art, 38),
          sub: `${it.zh} · ${cap(it.en)}`,
          isCorrect: it.art === B.art
        }));
      }
    }

    const trackHTML = seq.map((s, i) =>
      `<div class="pattern-slot" style="animation-delay:${(i * 0.05).toFixed(2)}s">${s}</div>`
    ).join('') + `<div class="pattern-slot mystery" id="pattern-mystery">?</div>`;

    const choicesHTML = options.map((opt, idx) => `
      <button class="choice-btn" data-idx="${idx}">
        <span class="choice-main">${opt.main}</span>
        <span class="choice-sub">${opt.sub}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🔍 找规律：问号「?」处下一个应该是什么？</div>
        <div class="prompt-en">🔈 Find the pattern! What comes next?</div>
      </div>
      <div class="pattern-track">${trackHTML}</div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      '仔细观察排列的规律，想一想下一个应该填什么？',
      'Look closely at the pattern! What comes next?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const opt = options[Number(btn.dataset.idx)];
        if (opt.isCorrect) {
          btn.classList.add('correct');
          const slot = document.getElementById('pattern-mystery');
          slot.innerHTML = ansDisplay;
          slot.classList.add('solved');
          onQuestionCorrect(`Yes! Next is ${ansSpoken}!`, 'Awesome! You cracked the pattern!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('再从头读一遍排列顺序找找规律哦！', 'Read the pattern from the beginning and try again!', 'Read the pattern from the beginning and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 12: Number Bonds 数的分与合 (Lessons 5 & 9) ----------
  function renderBondQ(level, minWhole, maxWhole) {
    const { whole, partA } = pickFresh(() => {
      const w = randInt(minWhole, maxWhole);
      return { whole: w, partA: randInt(1, w - 1) };
    }, (c) => `bond:${c.whole}:${c.partA}`);
    const ans = whole - partA;
    const choicesHTML = makeNumericChoices(ans, 0, maxWhole).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="bond-stage">
        <div class="gator-hint">🍒 ${whole} 可以分成 ${partA} 和几？（${partA} 和几合起来是 ${whole}？）</div>
        <div class="bond-svg-wrap">
          <svg viewBox="0 0 260 170" width="260" height="170" aria-hidden="true">
            <line x1="130" y1="45" x2="56" y2="128" stroke="#E0A82E" stroke-width="6" stroke-linecap="round"/>
            <line x1="130" y1="45" x2="204" y2="128" stroke="#4CC9F0" stroke-width="6" stroke-linecap="round"/>
          </svg>
          <div class="bond-node whole">${whole}</div>
          <div class="bond-node part-a">${partA}</div>
          <div class="bond-node part-b" id="bond-ans">?</div>
        </div>
        ${buildTenFramesHTML(partA, 0, false, 0)}
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `看樱桃分解图：${whole} 分成 ${partA} 和几呀？`,
      "Let's split the number! Which number completes the number bond?",
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === ans) {
          btn.classList.add('correct');
          const slot = document.getElementById('bond-ans');
          slot.textContent = ans;
          slot.classList.add('solved');
          onQuestionCorrect(`${partA} and ${ans} make ${whole}!`, 'Awesome! You completed the number bond!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`想想 ${partA} 再加上几等于 ${whole} 哦！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 13: Chain Add/Sub 连加连减 & 加减混合 (Lessons 12 & 13) ----------
  function renderChainCalcQ(level, mixed = false, forceOp = null) {
    let a, b, c, op1, op2, ans;
    if (!mixed) {
      const doAdd = forceOp === 'add' ? true : forceOp === 'sub' ? false : Math.random() < 0.6;
      if (doAdd) {
        op1 = '+'; op2 = '+';
        a = randInt(1, 4);
        b = randInt(1, 3);
        c = randInt(1, Math.max(1, 10 - a - b));
        ans = a + b + c;
      } else {
        op1 = '-'; op2 = '-';
        a = randInt(6, 10);
        b = randInt(1, 3);
        c = randInt(1, a - b - 1);
        ans = a - b - c;
      }
    } else {
      if (Math.random() < 0.5) {
        op1 = '+'; op2 = '-';
        a = randInt(2, 6);
        b = randInt(1, 10 - a);
        c = randInt(1, a + b - 1);
        ans = a + b - c;
      } else {
        op1 = '-'; op2 = '+';
        a = randInt(5, 9);
        b = randInt(1, a - 1);
        c = randInt(1, 10 - (a - b));
        ans = a - b + c;
      }
    }

    const step1 = op1 === '+' ? a + b : a - b;
    const choicesHTML = makeNumericChoices(ans, 0, 10).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="equation-banner">
        <span class="eq-box">${a}</span>
        <span class="eq-box op">${op1}</span>
        <span class="eq-box">${b}</span>
        <span class="eq-box op">${op2}</span>
        <span class="eq-box">${c}</span>
        <span>=</span>
        <span class="eq-box answer-slot" id="eq-answer-slot">?</span>
      </div>
      <div class="calc-visual-stage">
        <div class="gator-hint">🚂 从左往右一步一步算：先算 ${a} ${op1} ${b} = ${step1}，再算 ${step1} ${op2} ${c}！</div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `从左到右算一算：${a} ${op1} ${b} ${op2} ${c} 等于几？`,
      "Let's solve this step by step from left to right!",
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const val = Number(btn.dataset.val);
        if (val === ans) {
          btn.classList.add('correct');
          const slot = document.getElementById('eq-answer-slot');
          slot.textContent = ans;
          slot.classList.add('solved');
          onQuestionCorrect(`${a} ${op1} ${b} ${op2} ${c} = ${ans}!`);
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`先算前面两个数 ${a} ${op1} ${b} = ${step1}，再算 ${step1} ${op2} ${c} 哦！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 14: Half-Past Clock 认识半点 (Lesson 37) ----------
  function renderHalfClockQ(level) {
    const hour = randInt(1, 12);
    const hourAngle = (hour % 12) * 30 + 15; // halfway to next hour!
    const nums = Array.from({ length: 12 }, (_, i) => {
      const n = i + 1;
      const rad = ((n * 30 - 90) * Math.PI) / 180;
      const x = 100 + Math.cos(rad) * 70;
      const y = 100 + Math.sin(rad) * 70 + 6;
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" fill="#2C2A4A">${n}</text>`;
    }).join('');

    const clockSVG = `
      <svg viewBox="0 0 200 200" class="clock-svg" aria-label="${hour}点半钟表">
        <circle cx="100" cy="100" r="92" fill="#9B72FF" stroke="#7449E0" stroke-width="6"/>
        <circle cx="100" cy="100" r="82" fill="#FFFFFF"/>
        ${nums}
        <!-- Minute hand pointing to 6 (30 mins) -->
        <line x1="100" y1="100" x2="100" y2="164" stroke="#4CC9F0" stroke-width="6" stroke-linecap="round"/>
        <!-- Hour hand halfway past hour -->
        <line x1="100" y1="100" x2="100" y2="52" stroke="#FF6B6B" stroke-width="8" stroke-linecap="round" transform="rotate(${hourAngle} 100 100)"/>
        <circle cx="100" cy="100" r="8" fill="#2C2A4A"/>
      </svg>
    `;

    const choicesHTML = makeNumericChoices(hour, 1, 12).map((h) => `
      <button class="choice-btn" data-val="${h}">
        <span class="choice-main">${h}:30</span>
        <span class="choice-sub">Half past ${numToEn(h)}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="clock-stage">
        ${clockSVG}
        <div class="clock-hint-pill">💡 蓝色长针指着 6 就是「半点（30分）」，看红短针刚走过数字几！</div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      '看小闹钟：蓝色长针指着 6，现在是几点半呀？',
      'Look at the clock! The long blue hand points to six, that means half past!',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === hour) {
          btn.classList.add('correct');
          onQuestionCorrect(`Half past ${numToEn(hour)} (${hour}:30)!`, 'Yes! Half past! You are great at telling time!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('看看红色短指针刚刚走过数字几哦！', 'Look at the short red hand and try again!', 'Look at the short red hand and try again!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 15: Composite Shape Picture 创意拼图数图形 (Lesson 23) ----------
  function renderShapePuzzleQ(level) {
    const puzzles = [
      {
        nameZh: '小火箭',
        svg: `
          <svg viewBox="0 0 240 210" class="puzzle-svg">
            <!-- Nose cone (Triangle 1) -->
            <polygon points="120,16 156,64 84,64" fill="#FF6B6B" stroke="#fff" stroke-width="3"/>
            <!-- Body (Rectangle 1) -->
            <rect x="84" y="64" width="72" height="92" fill="#4CC9F0" stroke="#fff" stroke-width="3"/>
            <!-- Windows (Circles 2) -->
            <circle cx="120" cy="94" r="14" fill="#FFD166" stroke="#fff" stroke-width="3"/>
            <circle cx="120" cy="130" r="14" fill="#FFD166" stroke="#fff" stroke-width="3"/>
            <!-- Left & Right Fins (Triangles 2 & 3) -->
            <polygon points="84,116 50,156 84,156" fill="#06D6A0" stroke="#fff" stroke-width="3"/>
            <polygon points="156,116 190,156 156,156" fill="#06D6A0" stroke="#fff" stroke-width="3"/>
            <!-- Flame (Triangle 4) -->
            <polygon points="104,156 136,156 120,194" fill="#FF9F43" stroke="#fff" stroke-width="3"/>
          </svg>
        `,
        counts: [
          { zh: '三角形', en: 'triangles', n: 4 },
          { zh: '圆形', en: 'circles', n: 2 }
        ]
      },
      {
        nameZh: '小房子与太阳',
        svg: `
          <svg viewBox="0 0 240 210" class="puzzle-svg">
            <!-- Sun (Circle 1) -->
            <circle cx="195" cy="36" r="20" fill="#FFD166" stroke="#fff" stroke-width="3"/>
            <!-- Roof (Triangle 1) -->
            <polygon points="105,36 175,92 35,92" fill="#FF6B6B" stroke="#fff" stroke-width="3"/>
            <!-- Wall (Rectangle 1) -->
            <rect x="48" y="92" width="114" height="88" fill="#FFF3B0" stroke="#fff" stroke-width="3"/>
            <!-- Windows (Squares 2) -->
            <rect x="62" y="108" width="28" height="28" fill="#4CC9F0" stroke="#fff" stroke-width="3"/>
            <rect x="120" y="108" width="28" height="28" fill="#4CC9F0" stroke="#fff" stroke-width="3"/>
            <!-- Door (Rectangle 2) -->
            <rect x="92" y="142" width="26" height="38" fill="#9B72FF" stroke="#fff" stroke-width="3"/>
            <!-- Tree top (Triangle 2) -->
            <polygon points="204,104 228,150 180,150" fill="#06D6A0" stroke="#fff" stroke-width="3"/>
            <!-- Tree trunk (Rectangle 3) -->
            <rect x="198" y="150" width="12" height="30" fill="#D97736" stroke="#fff" stroke-width="2"/>
          </svg>
        `,
        counts: [
          { zh: '三角形', en: 'triangles', n: 2 },
          { zh: '正方形', en: 'squares', n: 2 },
          { zh: '长方形', en: 'rectangles', n: 3 }
        ]
      }
    ];

    const puzzle = pickRandom(puzzles);
    const ask = pickRandom(puzzle.counts);

    const choicesHTML = makeNumericChoices(ask.n, 1, 6).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n} 个</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🖼️ 数一数这幅「${puzzle.nameZh}」拼图里一共有几个<strong>${ask.zh}</strong>？</div>
        <div class="prompt-en">🔈 How many <u>${ask.en}</u> can you find in this picture?</div>
      </div>
      <div class="puzzle-arena">${puzzle.svg}</div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `仔细观察「${puzzle.nameZh}」拼图，数一数一共有几个${ask.zh}？`,
      'Look closely at this fun picture! How many shapes can you find?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === ask.n) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! ${ask.n} ${ask.en}!`, 'Great eyes! You counted every single shape!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`再仔细数一遍图里的${ask.zh}哦！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 16: Illustrated Story Problems 应用题小故事 (Lesson 27) ----------
  function renderStoryQ(level) {
    const isAdd = Math.random() < 0.5;
    const theme = pickRandom(COUNT_THEMES);
    let a, b, ans, zhStory, enStory, visualIcons;

    if (isAdd) {
      a = randInt(5, 9);
      b = randInt(3, 8);
      ans = a + b;
      zhStory = `CoCo 原来有 ${a} 个${theme.zh}，好朋友又送给它 ${b} 个，现在一共有几个${theme.zh}？`;
      enStory = `CoCo had ${a} ${theme.plural} and got ${b} more. How many now?`;
      visualIcons = `${Array.from({ length: a }, () => CoCoIcons.art(theme.art, 28)).join('')} <strong style="margin:0 8px;color:#7449e0;">+</strong> ${Array.from({ length: b }, () => CoCoIcons.art(theme.art, 28)).join('')}`;
    } else {
      a = randInt(11, 16);
      b = randInt(4, 8);
      ans = a - b;
      zhStory = `草地上原来有 ${a} 个${theme.zh}，拿走了 ${b} 个，还剩下几个${theme.zh}？`;
      enStory = `There were ${a} ${theme.plural}. ${b} went away. How many are left?`;
      visualIcons = `${Array.from({ length: a }, () => CoCoIcons.art(theme.art, 26)).join('')} <strong style="margin:0 8px;color:#d94b4b;">- ${b}个</strong>`;
    }

    const choicesHTML = makeNumericChoices(ans, 1, 20).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n} 个</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="story-card">
        <div class="story-text-zh">📖 ${zhStory}</div>
        <div class="story-text-en">${enStory}</div>
        <div class="story-icons">${visualIcons}</div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      zhStory,
      "Let's read this little math story together! What is the answer?",
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === ans) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! ${a} ${isAdd ? '+' : '-'} ${b} = ${ans}!`, 'Wonderful! You solved the math story!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`提示：列算式 ${a} ${isAdd ? '+' : '-'} ${b} 算一算哦！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 17: Mini Shop Change Making 购物找零 (Lesson 36) ----------
  function renderChangeQ(level) {
    const item = pickRandom(SHOP_ITEMS.filter((it) => it.price <= 12));
    const paid = item.price <= 9 ? 10 : 20;
    const ans = paid - item.price;

    const choicesHTML = makeNumericChoices(ans, 1, 20).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n} 元</span>
        <span class="choice-sub">${cap(numToEn(n))} yuan</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🧾 买一个 ${item.price} 元的「${item.zh}」，付给收银员 ${paid} 元，应该找回多少元？</div>
        <div class="prompt-en">🔈 Paid ${paid} yuan for a ${item.price}-yuan ${item.en}. How much change?</div>
      </div>
      <div class="shop-arena">
        <div class="shop-items-row">
          <div class="rmb-bill v10">付 ¥${paid}</div>
          <div class="calc-op-badge">-</div>
          <div class="shop-tag-card">
            <div class="shop-tag-emoji">${CoCoIcons.art(item.art, 52)}</div>
            <div class="shop-tag-name">${item.zh} (${item.en})</div>
            <div class="shop-price-pill">${item.price} 元</div>
          </div>
        </div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `小小收银员，${paid} 元减去 ${item.price} 元，应该找回几元呢？`,
      'You are the cashier! How much change should we give back?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === ans) {
          btn.classList.add('correct');
          onQuestionCorrect(`Change: ${ans} yuan!`, 'Awesome cashier! You gave the exact right change!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`算一算 ${paid} - ${item.price} 等于几元哦！`, 'Add the prices together and give it another try!');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 18: Ordinal Numbers 第几 1st–5th (Lesson 1) ----------
  function renderOrdinalQ(level) {
    const line = shuffle(POSITION_ITEMS).slice(0, 5);
    const ordinals = [
      { idx: 0, zh: '第 1 个', en: '1st (first)' },
      { idx: 1, zh: '第 2 个', en: '2nd (second)' },
      { idx: 2, zh: '第 3 个', en: '3rd (third)' },
      { idx: 3, zh: '第 4 个', en: '4th (fourth)' },
      { idx: 4, zh: '第 5 个', en: '5th (fifth)' }
    ];
    const target = pickRandom(ordinals);

    const cardsHTML = line.map((it, i) => `
      <div class="queue-card" data-idx="${i}" role="button" tabindex="0">
        ${CoCoIcons.art(it.art, 48)}
        <span class="pos-cell-label">${it.zh}</span>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">👉 从左边开始数，请点出排在<strong>「${target.zh}」</strong>的伙伴！</div>
        <div class="prompt-en">🔈 Count from the left! Tap the <u>${target.en}</u> friend!</div>
      </div>
      <div class="queue-track">${cardsHTML}</div>
    `;

    setMascotSpeech(
      `从左边第 1 个开始数，找出排在${target.zh}的是谁？`,
      'Look at the cute line of animals! Count from the left and find the right one!',
      true
    );

    stageEl.querySelectorAll('.queue-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(card.dataset.idx) === target.idx) {
          card.classList.add('correct');
          onQuestionCorrect(`Yes! ${target.en} is ${line[target.idx].en}!`);
        } else {
          card.classList.add('wrong');
          onQuestionWrong(`再从最左边「1、2、3...」数一遍，找${target.zh}哦！`);
          setTimeout(() => card.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 19: Front & Behind 前后排队 (Lesson 4) ----------
  function renderFrontBehindQ(level) {
    const line = shuffle(POSITION_ITEMS).slice(0, 5);
    const anchorIdx = 2; // middle of 5-animal queue heading left
    const askFront = Math.random() < 0.5;
    const targetIdx = askFront ? anchorIdx - 1 : anchorIdx + 1;
    const anchor = line[anchorIdx];

    const cardsHTML = line.map((it, i) => `
      <div class="queue-card ${i === anchorIdx ? 'anchor' : ''}" data-idx="${i}" role="button" tabindex="0">
        ${CoCoIcons.art(it.art, 48)}
        <span class="pos-cell-label">${i === 0 ? '排头' : it.zh}</span>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🚩 大家向左排队走，谁在「${anchor.emoji} ${anchor.zh}」的<strong>${askFront ? '前面' : '后面'}</strong>？</div>
        <div class="prompt-en">🔈 Tap the friend <u>${askFront ? 'in front of' : 'behind'}</u> the ${anchor.en}!</div>
      </div>
      <div class="queue-track">${cardsHTML}</div>
    `;

    setMascotSpeech(
      `看小动物排队，点出在${anchor.zh}${askFront ? '前面' : '后面'}的伙伴！`,
      askFront
        ? 'Look at the animal train! Tap the friend standing in front!'
        : 'Look at the animal train! Tap the friend standing behind!',
      true
    );

    stageEl.querySelectorAll('.queue-card').forEach((card) => {
      card.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(card.dataset.idx) === targetIdx) {
          card.classList.add('correct');
          onQuestionCorrect(`Yes! ${line[targetIdx].en} is ${askFront ? 'in front of' : 'behind'} ${anchor.en}!`);
        } else {
          card.classList.add('wrong');
          onQuestionWrong(`排头在最左边哦！要找「${anchor.zh}」的${askFront ? '前面' : '后面'}！`);
          setTimeout(() => card.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 20: Hundred Chart Cross 百数表找邻居 (Lesson 32) ----------
  function renderHundredChartQ(level) {
    const row = randInt(2, 8); // 20s to 80s
    const col = randInt(2, 8); // ones digit 2..8
    const center = row * 10 + col;
    const slots = [
      { key: 'up',    val: center - 10, hintZh: '上面一格比中间少 10' },
      { key: 'down',  val: center + 10, hintZh: '下面一格比中间多 10' },
      { key: 'left',  val: center - 1,  hintZh: '左边一格比中间少 1' },
      { key: 'right', val: center + 1,  hintZh: '右边一格比中间多 1' }
    ];
    const hidden = pickRandom(slots);
    const ans = hidden.val;

    const cellText = (k, v) => (hidden.key === k ? '?' : v);
    const cellCls = (k) => (hidden.key === k ? 'missing' : '');

    const choicesHTML = makeNumericChoices(ans, 1, 100, hidden.key === 'up' || hidden.key === 'down' ? 10 : 1).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🔢 百数表规律：上减 10、下加 10、左减 1、右加 1，问号处是几？</div>
        <div class="prompt-en">🔈 Hundred Chart! Which number is missing?</div>
      </div>
      <div class="hundred-cross">
        <div class="hc-cell empty"></div>
        <div class="hc-cell ${cellCls('up')}" id="${hidden.key === 'up' ? 'hc-ans' : ''}">${cellText('up', center - 10)}</div>
        <div class="hc-cell empty"></div>

        <div class="hc-cell ${cellCls('left')}" id="${hidden.key === 'left' ? 'hc-ans' : ''}">${cellText('left', center - 1)}</div>
        <div class="hc-cell center">${center}</div>
        <div class="hc-cell ${cellCls('right')}" id="${hidden.key === 'right' ? 'hc-ans' : ''}">${cellText('right', center + 1)}</div>

        <div class="hc-cell empty"></div>
        <div class="hc-cell ${cellCls('down')}" id="${hidden.key === 'down' ? 'hc-ans' : ''}">${cellText('down', center + 10)}</div>
        <div class="hc-cell empty"></div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `看百数表十字格，中间是 ${center}，问号处应该填几？`,
      'Look at the hundred chart! Up is minus ten, down is plus ten. Which number is missing?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === ans) {
          btn.classList.add('correct');
          const el = document.getElementById('hc-ans');
          if (el) { el.textContent = ans; el.classList.add('solved'); }
          onQuestionCorrect(`Yes! ${ans}!`, 'Awesome! You are a hundred chart master!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`小提示：${hidden.hintZh}哦！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 21: Yuan & Jiao Conversion 元角换算 1元=10角 (Lesson 34) ----------
  function renderYuanJiaoQ(level) {
    const bank = [
      { qZh: '1 元 = （ ? ）角', ans: 10, unit: '角', coins: ['1元'] },
      { qZh: '2 元 = （ ? ）角', ans: 20, unit: '角', coins: ['1元', '1元'] },
      { qZh: '1 元 5 角 = （ ? ）角', ans: 15, unit: '角', coins: ['1元', '5角'] },
      { qZh: '1 元 2 角 = （ ? ）角', ans: 12, unit: '角', coins: ['1元', '1角', '1角'] },
      { qZh: '30 角 = （ ? ）元', ans: 3, unit: '元', coins: ['10角', '10角', '10角'] },
      { qZh: '20 角 = （ ? ）元', ans: 2, unit: '元', coins: ['10角', '10角'] }
    ];
    const item = pickFresh(() => pickRandom(bank), (it) => `yj:${it.qZh}`);

    const choicesHTML = makeNumericChoices(item.ans, 1, 30, item.ans >= 10 && item.ans % 10 === 0 ? 5 : 1).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n} ${item.unit}</span>
        <span class="choice-sub">${cap(numToEn(n))} ${item.unit === '元' ? 'yuan' : 'jiao'}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="shapes-prompt">
        <div class="prompt-zh">🪙 元角换算口诀：<strong>1 元 = 10 角</strong>！填一填：${item.qZh}</div>
        <div class="prompt-en">🔈 Remember: 1 yuan = 10 jiao!</div>
      </div>
      <div class="shop-arena">
        <div class="rmb-wallet">
          ${item.coins.map((c) => `<div class="rmb-coin">${c}</div>`).join('')}
        </div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `记住 1 元 = 10 角，算一算 ${item.qZh}！`,
      'Remember, one yuan equals ten jiao! Can you convert this money?',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === item.ans) {
          btn.classList.add('correct');
          onQuestionCorrect(`${item.ans} ${item.unit === '元' ? 'yuan' : 'jiao'}!`, 'Great job! You know yuan and jiao!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('记住 1 元等于 10 角，再换算一遍哦！');
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---------- Renderer 22: Parentheses 认识小括号 ( ) (Lesson 37) ----------
  function renderParensQ(level) {
    const { a, b, c, inner, ans } = pickFresh(() => {
      const b0 = randInt(2, 5);
      const c0 = randInt(2, 5);
      const in0 = b0 + c0;
      const a0 = randInt(in0 + 1, in0 + 8);
      return { a: a0, b: b0, c: c0, inner: in0, ans: a0 - in0 };
    }, (x) => `parens:${x.a}-(${x.b}+${x.c})`);

    const choicesHTML = makeNumericChoices(ans, 0, 20).map((n) => `
      <button class="choice-btn" data-val="${n}">
        <span class="choice-main">${n}</span>
        <span class="choice-sub">${cap(numToEn(n))}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="equation-banner">
        <span class="eq-box">${a}</span>
        <span class="eq-box op">-</span>
        <span class="parens-group">
          <span style="color:#d94b4b;">(</span>
          <span class="eq-box">${b}</span>
          <span class="eq-box op">+</span>
          <span class="eq-box">${c}</span>
          <span style="color:#d94b4b;">)</span>
        </span>
        <span>=</span>
        <span class="eq-box answer-slot" id="eq-answer-slot">?</span>
      </div>
      <div class="calc-visual-stage">
        <div class="gator-hint">💡 小括号魔法口诀：先算粉色小括号里的 ${b} + ${c} = ${inner}，再算 ${a} - ${inner}！</div>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `先算小括号里面的 ${b} + ${c}，再用 ${a} 去减哦！`,
      'Look at the parentheses! Always calculate inside the parentheses first!',
      true
    );

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (Number(btn.dataset.val) === ans) {
          btn.classList.add('correct');
          const slot = document.getElementById('eq-answer-slot');
          slot.textContent = ans;
          slot.classList.add('solved');
          onQuestionCorrect(`${a} - (${b} + ${c}) = ${ans}!`, 'Super smart! You solved the parentheses problem!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`先把小括号算出来：${b} + ${c} = ${inner}，然后算 ${a} - ${inner}！`);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // =========================================================
  // ACTIVE ENGLISH PRACTICE MODES (Q6 Listen, Q7 Word Match, Q8 Spelling)
  // =========================================================
  const EN_VISUAL_BANK = [
    // Numbers
    { word: 'one', zh: '一', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">1</span>', spellable: true },
    { word: 'two', zh: '二', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">2</span>', spellable: true },
    { word: 'three', zh: '三', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">3</span>', spellable: true },
    { word: 'four', zh: '四', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">4</span>', spellable: true },
    { word: 'five', zh: '五', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">5</span>', spellable: true },
    { word: 'six', zh: '六', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">6</span>', spellable: true },
    { word: 'seven', zh: '七', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">7</span>', spellable: true },
    { word: 'eight', zh: '八', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">8</span>', spellable: true },
    { word: 'nine', zh: '九', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">9</span>', spellable: true },
    { word: 'ten', zh: '十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#7449e0;">10</span>', spellable: true },
    { word: 'twelve', zh: '十二', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">12</span>', spellable: false },
    { word: 'fifteen', zh: '十五', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">15</span>', spellable: false },
    { word: 'twenty', zh: '二十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">20</span>', spellable: false },
    { word: 'fifty', zh: '五十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">50</span>', spellable: true },
    // Math Symbols
    { word: 'plus', zh: '加号 (+)', visual: '<span style="font-size:2.2rem;font-weight:900;color:#05a87d;">+</span>', spellable: true },
    { word: 'minus', zh: '减号 (-)', visual: '<span style="font-size:2.2rem;font-weight:900;color:#d94b4b;">-</span>', spellable: true },
    { word: 'equals', zh: '等于 (=)', visual: '<span style="font-size:2.2rem;font-weight:900;color:#2a9ec4;">=</span>', spellable: false },
    // Shapes & Colors & Objects (using Kawaii SVGs!)
    { word: 'star', zh: '星星', art: 'star_obj', spellable: true },
    { word: 'red', zh: '红色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#FF595E;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: true },
    { word: 'blue', zh: '蓝色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#3A86FF;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: true },
    { word: 'green', zh: '绿色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#2EC4B6;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: true },
    { word: 'yellow', zh: '黄色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#FFCA3A;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: false },
    { word: 'circle', zh: '圆形', visual: '<svg width="42" height="42" viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#FF595E" stroke="#fff" stroke-width="3"/></svg>', spellable: false },
    { word: 'square', zh: '正方形', visual: '<svg width="42" height="42" viewBox="0 0 60 60"><rect x="9" y="9" width="42" height="42" rx="6" fill="#3A86FF" stroke="#fff" stroke-width="3"/></svg>', spellable: false },
    { word: 'triangle', zh: '三角形', visual: '<svg width="42" height="42" viewBox="0 0 60 60"><polygon points="30,6 54,52 6,52" fill="#2EC4B6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>', spellable: false },
    { word: 'cube', zh: '正方体', visual: '<svg width="42" height="42" viewBox="0 0 64 64"><polygon points="32,8 54,20 32,32 10,20" fill="#A5D8FF" stroke="#1971C2" stroke-width="2.4"/><polygon points="10,20 32,32 32,56 10,44" fill="#4CC9F0" stroke="#1971C2" stroke-width="2.4"/><polygon points="54,20 32,32 32,56 54,44" fill="#339AF0" stroke="#1971C2" stroke-width="2.4"/></svg>', spellable: true },
    { word: 'clock', zh: '钟表', visual: '<svg width="42" height="42" viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#FFD166" stroke="#D97706" stroke-width="3"/><circle cx="32" cy="32" r="18" fill="#fff"/><line x1="32" y1="32" x2="32" y2="18" stroke="#4CC9F0" stroke-width="3.5" stroke-linecap="round"/><line x1="32" y1="32" x2="43" y2="32" stroke="#FF595E" stroke-width="3.8" stroke-linecap="round"/></svg>', spellable: true },
    { word: 'coin', zh: '硬币', visual: '<div class="rmb-coin" style="width:42px;height:42px;font-size:0.82rem;">1元</div>', spellable: true },
    { word: 'left', zh: '左边 ⬅', visual: '<span style="font-size:2rem;font-weight:900;color:#2a9ec4;">⬅</span>', spellable: true },
    { word: 'right', zh: '右边 ➡', visual: '<span style="font-size:2rem;font-weight:900;color:#05a87d;">➡</span>', spellable: true },
    { word: 'above', zh: '上面 ⬆', visual: '<span style="font-size:2rem;font-weight:900;color:#ff9f43;">⬆</span>', spellable: true },
    { word: 'below', zh: '下面 ⬇', visual: '<span style="font-size:2rem;font-weight:900;color:#9b72ff;">⬇</span>', spellable: true },
    // Extra Kawaii Illustrated Objects & Tens (all have pre-generated child-voice MP3s!)
    { word: 'balloon', zh: '气球', art: 'balloon', spellable: false },
    { word: 'teddy bear', zh: '玩具熊', art: 'teddy', spellable: false },
    { word: 'ice cream', zh: '冰淇淋', art: 'icecream', spellable: false },
    { word: 'thirty', zh: '三十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">30</span>', spellable: false },
    { word: 'forty', zh: '四十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">40</span>', spellable: true },
    { word: 'sixty', zh: '六十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">60</span>', spellable: true },
    { word: 'seventy', zh: '七十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">70</span>', spellable: false },
    { word: 'eighty', zh: '八十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">80</span>', spellable: false },
    { word: 'ninety', zh: '九十', visual: '<span style="font-size:2.1rem;font-weight:900;color:#3a86ff;">90</span>', spellable: false },
    { word: 'one hundred', zh: '一百', visual: '<span style="font-size:1.95rem;font-weight:900;color:#ff6b6b;">100</span>', spellable: false },
    { word: 'purple', zh: '紫色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#9B5DE5;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: false },
    { word: 'orange', zh: '橙色', visual: '<span style="display:inline-block;width:36px;height:36px;border-radius:50%;background:#FF924C;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.15);"></span>', spellable: false },
    { word: 'rectangle', zh: '长方形', visual: '<svg width="46" height="36" viewBox="0 0 70 50"><rect x="4" y="6" width="62" height="38" rx="6" fill="#FF9F43" stroke="#fff" stroke-width="3"/></svg>', spellable: false },
    { word: 'sphere', zh: '球体', visual: '<svg width="42" height="42" viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#FFD166" stroke="#D97706" stroke-width="3"/></svg>', spellable: false },
    { word: 'cylinder', zh: '圆柱', visual: '<svg width="42" height="42" viewBox="0 0 64 64"><path d="M16 18v28a16 7 0 0 0 32 0V18z" fill="#06D6A0" stroke="#047857" stroke-width="2.5"/><ellipse cx="32" cy="18" rx="16" ry="7" fill="#7BF0CE" stroke="#047857" stroke-width="2.5"/></svg>', spellable: false }
  ];

  function renderEnItemVisual(it, size = 44) {
    return it.art ? CoCoIcons.art(it.art, size) : it.visual;
  }

  function pickEnPoolForLesson(level, spellOnly = false, tag = 'en') {
    const base = spellOnly ? EN_VISUAL_BANK.filter((x) => x.spellable) : EN_VISUAL_BANK;
    const lessonSays = new Set((level.words || []).map((w) => String(w.say || '').toLowerCase()));
    const preferred = base.filter((x) => lessonSays.has(x.word));

    // Strictly avoid repeating ANY English word inside the same 10-question lesson!
    const notInSession = (arr) => arr.filter((x) => !state.sessionSeenKeys.has(`en_word:${x.word}`));
    const freshUnsolved = (arr) => notInSession(arr).filter((x) => !state.solvedSet.has(`${tag}:${x.word}`));

    const pool =
      freshUnsolved(preferred).length ? freshUnsolved(preferred) :
      freshUnsolved(base).length ? freshUnsolved(base) :
      notInSession(preferred).length ? notInSession(preferred) :
      notInSession(base).length ? notInSession(base) : base;

    const target = pickRandom(pool);
    state.sessionSeenKeys.add(`en_word:${target.word}`);
    state.currentQuestionKey = `${tag}:${target.word}`;
    const distractors = shuffle(base.filter((x) => x.word !== target.word)).slice(0, 3);
    return { target, choices: shuffle([target, ...distractors]) };
  }

  // ---- NEW: Pronunciation Discrimination (听音辨词：点听3个发音，选出与图片匹配的正确英语发音！) ----
  function renderEnPronouncePickQ(level) {
    state.currentCategory = 'english';
    const { target, choices } = pickEnPoolForLesson(level, false, 'en_pron');
    const threeOptions = shuffle([target, ...choices.filter((c) => c.word !== target.word).slice(0, 2)]);
    state.currentWord = target.word;
    state.currentPromptSummary = `英语辨音：${cap(target.word)} (${target.zh})`;

    const labels = ['A', 'B', 'C'];
    const cardsHTML = threeOptions.map((opt, idx) => `
      <div class="pronounce-card" data-word="${opt.word}" data-idx="${idx}">
        <button class="pronounce-listen-btn" data-say="${opt.word}" title="点击听发音 ${labels[idx]}">
          ${CoCoIcons.get('soundOn', 28)}
        </button>
        <div class="pronounce-label">发音 ${labels[idx]}</div>
        <button class="toy-btn mint" style="padding:7px 14px;font-size:0.88rem;" data-pick="${opt.word}">选这个 ✓</button>
      </div>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="en-practice-stage">
        <span class="en-phase-tag">🔊 英语发音辨一辨 · Which Sound Matches?</span>
        <div class="spell-visual-clue">
          <div>${renderEnItemVisual(target, 54)}</div>
          <div class="spell-clue-zh">${target.zh}</div>
        </div>
        <p style="font-weight:800;color:#4a5568;font-size:0.94rem;">分别点击下面 3 个蓝色小喇叭听发音，选出正确的那一个！</p>
        <div class="pronounce-grid">${cardsHTML}</div>
      </div>
    `;

    setMascotSpeech(
      `先点下面 3 个小喇叭听一听，哪一个英语发音是「${target.zh}」呢？`,
      'Tap each speaker to listen! Which English pronunciation matches the picture?',
      true
    );

    stageEl.querySelectorAll('.pronounce-listen-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.pronounce-card');
        stageEl.querySelectorAll('.pronounce-card').forEach((c) => c.classList.remove('playing'));
        card.classList.add('playing');
        CoCoAudio.speakEN(btn.dataset.say).then(() => card.classList.remove('playing'));
      });
    });

    stageEl.querySelectorAll('[data-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        const card = btn.closest('.pronounce-card');
        if (btn.dataset.pick === target.word) {
          card.classList.add('correct');
          onQuestionCorrect(`Yes! ${cap(target.word)} = ${target.zh}!`, 'Awesome English! You are getting so good!');
        } else {
          card.classList.add('wrong');
          onQuestionWrong('再点一遍另外几个小喇叭听一听，仔细辨别发音哦！', 'Tap a speaker to hear it!', 'Tap a speaker to hear it!');
          setTimeout(() => card.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---- NEW: Follow-Along Speak Aloud (英语大声跟读挑战 + 麦克风识别 / 自由打卡) ----
  function renderEnSpeakAloudQ(level) {
    state.currentCategory = 'english';
    const { target } = pickEnPoolForLesson(level, false, 'en_speak');
    state.currentWord = target.word;
    state.currentPromptSummary = `英语跟读：${cap(target.word)} (${target.zh})`;

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="en-practice-stage">
        <span class="en-phase-tag">🎙️ 英语大声跟读 · Listen &amp; Say It Out Loud!</span>
        <div class="spell-visual-clue">
          <div>${renderEnItemVisual(target, 54)}</div>
          <div class="speak-word-big">${cap(target.word)}</div>
          <div class="spell-clue-zh">${target.zh}</div>
        </div>
        <div class="spell-actions">
          <button class="toy-btn sky" id="btn-speak-demo">${CoCoIcons.get('soundOn', 20)} 听 CoCo 范读</button>
          ${SpeechRec ? '<button class="mic-btn" id="btn-mic-start">🎙️ 点击麦克风跟读</button>' : ''}
          <button class="toy-btn mint" id="btn-speak-done">🌟 我大声读出来啦！</button>
        </div>
        <div class="mic-status" id="mic-status">先听一遍 CoCo 的标准童声发音，再大声跟着读出来吧！</div>
      </div>
    `;

    setMascotSpeech(
      `跟着 CoCo 大声读出英语单词「${cap(target.word)}」（${target.zh}）！`,
      'Listen to me, then say the English word out loud!',
      true
    );
    // Play target word right after intro finishes
    setTimeout(() => {
      if (state.view === 'level' && state.currentWord === target.word && !state.locked) {
        CoCoAudio.speakEN(target.word);
      }
    }, 2400);

    document.getElementById('btn-speak-demo').addEventListener('click', () => {
      CoCoAudio.playPop(3);
      CoCoAudio.speakEN(target.word);
    });

    document.getElementById('btn-speak-done').addEventListener('click', () => {
      if (state.locked) return;
      onQuestionCorrect(`Great speaking! "${cap(target.word)}"!`, 'Your pronunciation sounds awesome!');
    });

    const micBtn = document.getElementById('btn-mic-start');
    const statusEl = document.getElementById('mic-status');
    if (micBtn && SpeechRec) {
      micBtn.addEventListener('click', () => {
        if (state.locked) return;
        try {
          CoCoAudio.stopSpeech();
          const rec = new SpeechRec();
          rec.lang = 'en-US';
          rec.interimResults = false;
          rec.maxAlternatives = 3;
          micBtn.classList.add('listening');
          micBtn.textContent = '🎙️ 正在听你读... 请大声说！';
          statusEl.textContent = `请对着麦克风大声说：${cap(target.word)}`;

          rec.onresult = (e) => {
            micBtn.classList.remove('listening');
            micBtn.textContent = '🎙️ 点击麦克风跟读';
            const heard = Array.from(e.results[0] || []).map((r) => r.transcript.toLowerCase().trim());
            const expected = target.word.toLowerCase();
            const matched = heard.some((h) => h.includes(expected) || expected.includes(h));
            if (matched) {
              statusEl.textContent = `🎉 听清啦！你读出了 "${heard[0]}"，发音超棒！`;
              onQuestionCorrect(`Awesome! You said "${cap(target.word)}"!`, 'Your pronunciation sounds awesome!');
            } else {
              statusEl.textContent = `刚刚听到 "${heard[0] || '...'}"，再听一遍范读大声试一次（或点绿色按钮完成）！`;
              CoCoAudio.speakEN(target.word);
            }
          };
          rec.onerror = () => {
            micBtn.classList.remove('listening');
            micBtn.textContent = '🎙️ 点击麦克风跟读';
            statusEl.textContent = '如果没开麦克风权限，大声读完直接点绿色「🌟 我大声读出来啦！」也可以哦！';
          };
          rec.onend = () => {
            micBtn.classList.remove('listening');
            micBtn.textContent = '🎙️ 点击麦克风跟读';
          };
          rec.start();
        } catch {
          statusEl.textContent = '大声读完直接点绿色「🌟 我大声读出来啦！」即可过关！';
        }
      });
    }
  }

  // ---- Q6: Listen & Match (Pure English Audio -> Pick Visual Card) ----
  function renderEnListenQ(level) {
    state.currentCategory = 'english';
    const { target, choices } = pickEnPoolForLesson(level, false, 'en_listen');
    state.currentWord = target.word;
    state.currentPromptSummary = `英语听音：${cap(target.word)} (${target.zh})`;

    const choicesHTML = choices.map((c) => `
      <button class="choice-btn" data-word="${c.word}">
        <span class="choice-main">${renderEnItemVisual(c, 44)}</span>
        <span class="choice-sub">${c.zh}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="en-practice-stage">
        <span class="en-phase-tag">🎧 英语听力实战 · Listen &amp; Match</span>
        <button class="big-listen-btn" id="btn-big-listen">
          ${CoCoIcons.get('soundOn', 26)} <span>点我听英语单词</span>
        </button>
        <p style="font-weight:800;color:#4a5568;font-size:0.95rem;">仔细听 CoCo 读的英语，选出对应的卡片！</p>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      '英语听力挑战！仔细听我读的单词，选出正确的卡片（点蓝色大按钮可以反复听）！',
      target.word,
      true
    );

    document.getElementById('btn-big-listen').addEventListener('click', () => {
      CoCoAudio.playPop(3);
      CoCoAudio.speakEN(target.word);
    });

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (btn.dataset.word === target.word) {
          btn.classList.add('correct');
          onQuestionCorrect(`Yes! ${cap(target.word)} = ${target.zh}!`, 'Awesome English! You are getting so good!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong('再点一下蓝色大喇叭，仔细听发音哦！', target.word, target.word);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---- Q7: Word Recognition (See English Word -> Pick Visual Card) ----
  function renderEnWordMatchQ(level) {
    state.currentCategory = 'english';
    const { target, choices } = pickEnPoolForLesson(level, false, 'en_listen');
    state.currentWord = target.word;
    state.currentPromptSummary = `英语认词：${cap(target.word)} (${target.zh})`;

    const choicesHTML = choices.map((c) => `
      <button class="choice-btn" data-word="${c.word}">
        <span class="choice-main">${renderEnItemVisual(c, 44)}</span>
        <span class="choice-sub">${c.zh}</span>
      </button>
    `).join('');

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="en-practice-stage">
        <span class="en-phase-tag">🔤 英语认词大考验 · Read &amp; Match</span>
        <div style="font-size:2.4rem;font-weight:900;color:#5f3dc4;letter-spacing:1px;cursor:pointer;" id="en-word-display" title="点我听发音">
          ${cap(target.word)}
        </div>
        <button class="toy-btn sky" id="btn-hear-word">${CoCoIcons.get('soundOn', 18)} 听一听发音</button>
      </div>
      <div class="choices-row" id="q-choices">${choicesHTML}</div>
    `;

    setMascotSpeech(
      `看上面的英语单词「${cap(target.word)}」，点出它代表的意思！`,
      target.word,
      true
    );

    const replay = () => { CoCoAudio.playPop(2); CoCoAudio.speakEN(target.word); };
    document.getElementById('btn-hear-word').addEventListener('click', replay);
    document.getElementById('en-word-display').addEventListener('click', replay);

    stageEl.querySelectorAll('#q-choices .choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.locked) return;
        if (btn.dataset.word === target.word) {
          btn.classList.add('correct');
          onQuestionCorrect(`${cap(target.word)} = ${target.zh}!`, 'Awesome English! You are getting so good!');
        } else {
          btn.classList.add('wrong');
          onQuestionWrong(`再点「听一听发音」猜猜 ${cap(target.word)} 是什么意思哦！`, target.word, target.word);
          setTimeout(() => btn.classList.remove('wrong'), 500);
        }
      });
    });
  }

  // ---- Q8: Interactive Letter Tile Spelling (趣味字母拼单词) ----
  function renderEnSpellQ(level) {
    state.currentCategory = 'english';
    const { target } = pickEnPoolForLesson(level, true, 'en_spell');
    state.currentWord = target.word;
    state.currentPromptSummary = `英语拼词：${target.word} (${target.zh})`;

    const letters = target.word.split('');
    const scrambled = shuffle(letters.map((ch, idx) => ({ ch, id: idx })));
    let picked = [];

    stageEl.innerHTML = `
      ${buildLevelTopbar(level)}
      <div class="en-practice-stage">
        <span class="en-phase-tag">✨ 英语拼词小魔法 · Spell the Word</span>
        <div class="spell-visual-clue">
          <div>${renderEnItemVisual(target, 52)}</div>
          <div class="spell-clue-zh">${target.zh}</div>
        </div>
        <div class="spell-slots" id="spell-slots">
          ${letters.map((_, i) => `<div class="spell-slot" data-pos="${i}"></div>`).join('')}
        </div>
        <div class="spell-bank" id="spell-bank">
          ${scrambled.map((t) => `<button class="letter-tile" data-id="${t.id}" data-ch="${t.ch}">${t.ch}</button>`).join('')}
        </div>
        <div class="spell-actions">
          <button class="toy-btn sky" id="btn-spell-hear">${CoCoIcons.get('soundOn', 18)} 听发音</button>
          <button class="toy-btn sunny" id="btn-spell-hint">${CoCoIcons.get('bulb', 18)} 提示一个字母</button>
          <button class="toy-btn outline" id="btn-spell-reset">🔄 重拼</button>
        </div>
      </div>
    `;

    setMascotSpeech(
      `用下面的字母拼出「${target.zh}」的英文单词吧！点「提示一个字母」可以帮忙哦！`,
      "Let's spell this English word! Tap the letters in the right order!",
      true
    );

    const slots = [...stageEl.querySelectorAll('.spell-slot')];
    const tiles = [...stageEl.querySelectorAll('.letter-tile')];

    function syncSlots() {
      slots.forEach((s, i) => {
        if (picked[i]) {
          s.textContent = picked[i].ch;
          s.classList.add('filled');
        } else {
          s.textContent = '';
          s.classList.remove('filled');
        }
      });
    }

    function resetSpell() {
      picked = [];
      tiles.forEach((t) => { t.disabled = false; });
      syncSlots();
    }

    function checkComplete() {
      if (picked.length < letters.length) return;
      const attempt = picked.map((p) => p.ch).join('');
      if (attempt === target.word) {
        slots.forEach((s) => s.classList.add('solved'));
        onQuestionCorrect(`Spelled "${cap(target.word)}" (${target.zh})!`, 'Super spelling! You spelled the word right!');
      } else {
        onQuestionWrong(`顺序不太对哦，点「听发音」或「提示一个字母」再拼一次！`, target.word, target.word);
        setTimeout(resetSpell, 700);
      }
    }

    tiles.forEach((tile) => {
      tile.addEventListener('click', () => {
        if (state.locked || tile.disabled || picked.length >= letters.length) return;
        CoCoAudio.playPop(picked.length + 2);
        tile.disabled = true;
        picked.push({ id: tile.dataset.id, ch: tile.dataset.ch });
        syncSlots();
        checkComplete();
      });
    });

    document.getElementById('btn-spell-hear').addEventListener('click', () => {
      CoCoAudio.playPop(2);
      CoCoAudio.speakEN(target.word);
    });

    document.getElementById('btn-spell-reset').addEventListener('click', () => {
      CoCoAudio.playPop(1);
      resetSpell();
    });

    document.getElementById('btn-spell-hint').addEventListener('click', () => {
      if (state.locked || picked.length >= letters.length) return;
      const nextChar = letters[picked.length];
      const matchTile = tiles.find((t) => !t.disabled && t.dataset.ch === nextChar);
      if (matchTile) {
        matchTile.click();
      } else {
        resetSpell();
        const firstTile = tiles.find((t) => !t.disabled && t.dataset.ch === letters[0]);
        if (firstTile) firstTile.click();
      }
    });
  }

  // =========================================================
  // PARENT LEARNING REPORT & MISTAKES NOTEBOOK MODAL
  // =========================================================
  const reportModal = document.getElementById('report-modal');
  const reportBody = document.getElementById('report-body');

  function renderReportModal() {
    const mathAcc = state.mathAttempts > 0 ? Math.round((state.mathCorrect / state.mathAttempts) * 100) : 0;
    const enAcc = state.enAttempts > 0 ? Math.round((state.enCorrect / state.enAttempts) * 100) : 0;
    const wordEntries = Object.entries(state.masteredWords || {}).sort((a, b) => b[1] - a[1]);
    const statEntries = Object.entries(state.lessonStats || {}).sort((a, b) => Number(a[0]) - Number(b[0]));

    const mistakesHTML = state.mistakes.length === 0
      ? '<p style="color:#0b6e52;font-weight:800;font-size:0.9rem;">太棒了！目前还没有错题记录，继续保持！</p>'
      : `<div class="mistake-list">${state.mistakes.map((m) => `
          <div class="mistake-row">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <span class="mistake-badge ${m.category === 'english' ? 'en' : ''}">${m.category === 'english' ? '英语' : '数学'}</span>
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">第${m.lessonId}课 · ${m.summary} (错${m.count}次)</span>
            </div>
            <button class="toy-btn sky" style="padding:4px 10px;font-size:0.78rem;" data-retry-lesson="${m.lessonId}">重练</button>
          </div>
        `).join('')}</div>`;

    const wordsHTML = wordEntries.length === 0
      ? '<p style="color:#64748b;font-weight:700;font-size:0.88rem;">完成任意一课的第 6–8 题英语实战后，这里会自动点亮已掌握的英语词！</p>'
      : `<div class="mastered-words-wrap">${wordEntries.map(([w, cnt]) =>
          `<button class="mastered-word-pill" data-say="${w}">${cap(w)} ×${cnt}</button>`
        ).join('')}</div>`;

    const lessonStatsHTML = statEntries.length === 0
      ? '<p style="color:#64748b;font-weight:700;font-size:0.88rem;">完成一课（10题）后，这里会显示每课最高正确率与巩固建议。</p>'
      : statEntries.map(([id, st]) => {
          const lv = LEVELS.find((l) => l.id === Number(id));
          const good = st.bestAccuracy >= 85;
          return `
            <div class="lesson-stat-row">
              <span>第${id}课 · ${lv ? lv.titleZh : ''}（练过 ${st.attempts} 次）</span>
              <span class="acc-pill ${good ? 'good' : 'warn'}">${good ? '精通' : '需巩固'} ${st.bestAccuracy}%</span>
            </div>
          `;
        }).join('');

    reportBody.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-val">${state.totalAnswered}</div>
          <div class="kpi-label">累计答对题数</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val mint">${state.mathAttempts > 0 ? `${mathAcc}%` : '--'}</div>
          <div class="kpi-label">数学一次正确率</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val sky">${state.enAttempts > 0 ? `${enAcc}%` : '--'}</div>
          <div class="kpi-label">英语实战正确率</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val coral">${wordEntries.length} 词</div>
          <div class="kpi-label">已掌握英语词汇</div>
        </div>
      </div>

      <div class="report-section">
        <h3>
          <span>🎯 错题本与薄弱点（共 ${state.mistakes.length} 条）</span>
          ${state.mistakes.length > 0 ? '<button class="toy-btn outline" id="btn-clear-mistakes" style="padding:4px 10px;font-size:0.76rem;">清空已掌握错题</button>' : ''}
        </h3>
        ${mistakesHTML}
      </div>

      <div class="report-section">
        <h3><span>🔤 已掌握英语词汇墙（点击可跟读）</span></h3>
        ${wordsHTML}
      </div>

      <div class="report-section">
        <h3><span>📈 各课掌握度明细</span></h3>
        ${lessonStatsHTML}
      </div>
    `;

    reportBody.querySelectorAll('[data-retry-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lid = Number(btn.dataset.retryLesson);
        reportModal.classList.add('hidden');
        startLevel(lid);
      });
    });

    reportBody.querySelectorAll('[data-say]').forEach((btn) => {
      btn.addEventListener('click', () => {
        CoCoAudio.playPop(3);
        CoCoAudio.speakEN(btn.dataset.say);
      });
    });

    const clearBtn = document.getElementById('btn-clear-mistakes');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.mistakes = [];
        saveProgress();
        renderReportModal();
      });
    }
  }

  // ---------- Sticker Modal ----------
  function renderStickerAlbum() {
    stickerGrid.innerHTML = '';
    STICKERS.forEach((s) => {
      const unlocked = state.stars >= s.req;
      const div = document.createElement('div');
      div.className = `sticker-slot ${unlocked ? '' : 'locked'}`;
      div.innerHTML = `
        <div class="sticker-emoji">${s.emoji}</div>
        <div class="sticker-name">${s.zh}</div>
        <div class="sticker-req">${unlocked ? s.en : `需要 ${s.req} ⭐`}</div>
      `;
      if (unlocked) {
        div.addEventListener('click', () => {
          CoCoAudio.playSuccess();
          CoCoAudio.speakEN('Amazing! You unlocked a shiny new sticker!');
          launchConfetti(35);
        });
      }
      stickerGrid.appendChild(div);
    });
  }

  // ---------- Global Events ----------
  document.getElementById('btn-home').addEventListener('click', renderMap);
  btnBackMap.addEventListener('click', () => {
    CoCoAudio.playPop(1);
    renderMap();
  });

  document.getElementById('btn-repeat-speech').addEventListener('click', () => {
    CoCoAudio.playPop(3);
    CoCoAudio.speakEN(state.lastSpeechEN);
  });

  mascotEl.addEventListener('click', () => {
    animateMascot('cheer');
    CoCoAudio.playPop(5);
    CoCoAudio.speakEN(state.lastSpeechEN);
  });

  soundBtn.addEventListener('click', () => {
    const nowMuted = CoCoAudio.setMuted(!CoCoAudio.isMuted());
    soundBtn.innerHTML = CoCoIcons.get(nowMuted ? 'soundOff' : 'soundOn', 24);
    soundBtn.classList.toggle('muted', nowMuted);
    if (!nowMuted) CoCoAudio.playPop(4);
  });

  document.getElementById('btn-stickers').addEventListener('click', () => {
    CoCoAudio.playPop(3);
    renderStickerAlbum();
    stickerModal.classList.remove('hidden');
  });

  document.getElementById('btn-close-modal').addEventListener('click', () => {
    stickerModal.classList.add('hidden');
  });
  stickerModal.addEventListener('click', (e) => {
    if (e.target === stickerModal) stickerModal.classList.add('hidden');
  });

  document.getElementById('btn-report').addEventListener('click', () => {
    CoCoAudio.playPop(3);
    renderReportModal();
    reportModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-report').addEventListener('click', () => {
    reportModal.classList.add('hidden');
  });
  reportModal.addEventListener('click', (e) => {
    if (e.target === reportModal) reportModal.classList.add('hidden');
  });

  // Level Complete Modal Buttons
  document.getElementById('btn-lc-map').addEventListener('click', () => {
    levelModal.classList.add('hidden');
    renderMap();
  });
  document.getElementById('btn-lc-replay').addEventListener('click', () => {
    levelModal.classList.add('hidden');
    startLevel(state.activeLevelId, true);
  });
  document.getElementById('btn-lc-next').addEventListener('click', () => {
    levelModal.classList.add('hidden');
    startLevel(Math.min(LEVELS.length, state.activeLevelId + 1));
  });

  // ---------- Init HUD SVG Icons & IndexedDB Hydration ----------
  document.getElementById('ico-star').innerHTML = CoCoIcons.get('star', 22);
  document.getElementById('ico-streak').innerHTML = CoCoIcons.get('flame', 22);
  document.getElementById('ico-back-map').innerHTML = CoCoIcons.get('map', 20);
  document.getElementById('ico-report').innerHTML = CoCoIcons.get('chart', 20);
  soundBtn.innerHTML = CoCoIcons.get('soundOn', 24);

  const onlineKidsEl = document.getElementById('online-kids');
  if (onlineKidsEl) {
    onlineKidsEl.textContent = String(randInt(1, 20));
  }

  updateHUD();
  renderMap();

  CoCoStorage.hydrateFromIDB({
    stars: state.stars,
    unlockedLevel: state.unlockedLevel,
    levelStars: state.levelStars,
    freeUnlock: state.freeUnlock,
    totalAnswered: state.totalAnswered,
    mathCorrect: state.mathCorrect,
    mathAttempts: state.mathAttempts,
    enCorrect: state.enCorrect,
    enAttempts: state.enAttempts,
    masteredWords: state.masteredWords,
    lessonStats: state.lessonStats,
    mistakes: state.mistakes,
    inProgressLessons: state.inProgressLessons,
    solvedKeys: Array.from(state.solvedSet)
  }).then((hydrated) => {
    state.stars = hydrated.stars;
    state.unlockedLevel = hydrated.unlockedLevel;
    state.levelStars = hydrated.levelStars;
    state.totalAnswered = hydrated.totalAnswered;
    state.mathCorrect = hydrated.mathCorrect;
    state.mathAttempts = hydrated.mathAttempts;
    state.enCorrect = hydrated.enCorrect;
    state.enAttempts = hydrated.enAttempts;
    state.masteredWords = hydrated.masteredWords;
    state.lessonStats = hydrated.lessonStats;
    state.mistakes = hydrated.mistakes;
    state.inProgressLessons = hydrated.inProgressLessons || {};
    state.solvedSet = new Set(hydrated.solvedKeys || []);
    updateHUD();
    if (state.view === 'map') renderMap();
  });
})();
