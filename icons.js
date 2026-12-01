/* =========================================================
   CoCo Storybook Illustrated SVG Icon Pack
   Crisp, colorful, kawaii-glossy vector icons for Grade 1 UI
   ========================================================= */

const CoCoIcons = (() => {
  const SVGS = {
    // ---- HUD & UI Icons ----
    star: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <defs>
          <linearGradient id="gStar" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFF07C"/>
            <stop offset="55%" stop-color="#FFD166"/>
            <stop offset="100%" stop-color="#F59E0B"/>
          </linearGradient>
        </defs>
        <path d="M24 4.5l5.6 11.4 12.6 1.8-9.1 8.9 2.2 12.5L24 33.2 12.7 39.1l2.2-12.5-9.1-8.9 12.6-1.8z"
              fill="url(#gStar)" stroke="#D97706" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M24 9.5l3.6 7.4 7.8 1.1-5.6 5.5" fill="none" stroke="#FFFBEB" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
      </svg>`,

    starEmpty: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M24 5.5l5.4 11 12.1 1.7-8.8 8.6 2.1 12L24 33.1 13.2 38.8l2.1-12-8.8-8.6 12.1-1.7z"
              fill="#E2E8F0" stroke="#CBD5E1" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>`,

    flame: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <defs>
          <linearGradient id="gFlame" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#FFE066"/>
            <stop offset="45%" stop-color="#FF8C42"/>
            <stop offset="100%" stop-color="#EF476F"/>
          </linearGradient>
        </defs>
        <path d="M25 5c2 8 11 11 11 22a12 12 0 0 1-24 0c0-6 4-11 7-14 0 4 2 6 4 6-1-5 0-10 2-14z"
              fill="url(#gFlame)" stroke="#D93B5C" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M24 22c3 3 5 6 5 10a5 5 0 0 1-10 0c0-3 2-7 5-10z" fill="#FFF3B0"/>
      </svg>`,

    soundOn: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M10 19h8l10-9v28l-10-9h-8a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z" fill="#FFFFFF"/>
        <path d="M33 17a9 9 0 0 1 0 14M38 12a16 16 0 0 1 0 24" fill="none" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>
      </svg>`,

    soundOff: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M10 19h8l10-9v28l-10-9h-8a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z" fill="#FFFFFF" opacity="0.85"/>
        <path d="M33 18l10 12M43 18L33 30" stroke="#FFFFFF" stroke-width="3.6" stroke-linecap="round"/>
      </svg>`,

    map: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <polygon points="6,12 18,8 18,38 6,42" fill="#72EFDD" stroke="#0F766E" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="18,8 30,13 30,42 18,38" fill="#A0F0ED" stroke="#0F766E" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="30,13 42,9 42,39 30,42" fill="#4CC9F0" stroke="#0F766E" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="24" cy="21" r="5" fill="#FF6B6B" stroke="#FFFFFF" stroke-width="2"/>
      </svg>`,

    shieldSave: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M24 5l16 6v12c0 10.5-6.8 17.5-16 20-9.2-2.5-16-9.5-16-20V11l16-6z"
              fill="#06D6A0" stroke="#047857" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M16 24l5.5 5.5L33 18" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,

    lock: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M16 21v-6a8 8 0 0 1 16 0v6" fill="none" stroke="#64748B" stroke-width="4" stroke-linecap="round"/>
        <rect x="11" y="21" width="26" height="20" rx="6" fill="#CBD5E1" stroke="#64748B" stroke-width="2.4"/>
        <circle cx="24" cy="30" r="3" fill="#475569"/>
      </svg>`,

    unlock: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <path d="M16 21v-6a8 8 0 0 1 15-3.8" fill="none" stroke="#059669" stroke-width="4" stroke-linecap="round"/>
        <rect x="11" y="21" width="26" height="20" rx="6" fill="#34D399" stroke="#059669" stroke-width="2.4"/>
        <circle cx="24" cy="30" r="3" fill="#FFFFFF"/>
      </svg>`,

    book1: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <rect x="9" y="7" width="30" height="34" rx="6" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.5"/>
        <path d="M15 7v34" stroke="#1D6FA5" stroke-width="2.5"/>
        <rect x="20" y="14" width="13" height="6" rx="2.5" fill="#FFFFFF"/>
        <circle cx="26.5" cy="29" r="4" fill="#FFD166"/>
      </svg>`,

    book2: `
      <svg viewBox="0 0 48 48" class="ui-svg">
        <rect x="9" y="7" width="30" height="34" rx="6" fill="#06D6A0" stroke="#047857" stroke-width="2.5"/>
        <path d="M15 7v34" stroke="#047857" stroke-width="2.5"/>
        <rect x="20" y="14" width="13" height="6" rx="2.5" fill="#FFFFFF"/>
        <polygon points="26.5,24 31,32 22,32" fill="#FFD166"/>
      </svg>`,

    // ---- 17 Illustrated Lesson Category Icons ----
    apple: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <path d="M32 16c0-5 3-9 8-10" fill="none" stroke="#8D5524" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="40" cy="13" rx="7" ry="4" transform="rotate(-22 40 13)" fill="#2EC4B6" stroke="#0F766E" stroke-width="2"/>
        <path d="M32 18c-8-4-19 2-19 15 0 12 8 23 16 23 2.5 0 3-1.5 3-1.5s.5 1.5 3 1.5c8 0 16-11 16-23 0-13-11-19-19-15z"
              fill="#FF595E" stroke="#C92A2A" stroke-width="2.5"/>
        <ellipse cx="22" cy="29" rx="3.5" ry="7" transform="rotate(-18 22 29)" fill="#FFFFFF" opacity="0.45"/>
      </svg>`,

    seesaw: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <polygon points="32,34 44,54 20,54" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="8" y="29" width="48" height="8" rx="4" transform="rotate(-10 32 33)" fill="#FFD166" stroke="#D97706" stroke-width="2.5"/>
        <circle cx="16" cy="24" r="7" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.2"/>
        <circle cx="48" cy="18" r="6" fill="#06D6A0" stroke="#047857" stroke-width="2.2"/>
      </svg>`,

    compass: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <circle cx="32" cy="32" r="24" fill="#FFFBEB" stroke="#F59E0B" stroke-width="4"/>
        <polygon points="32,12 38,32 26,32" fill="#FF595E"/>
        <polygon points="32,52 38,32 26,32" fill="#4CC9F0"/>
        <circle cx="32" cy="32" r="4.5" fill="#2C2A4A"/>
      </svg>`,

    bond: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <line x1="32" y1="20" x2="17" y2="44" stroke="#E0A82E" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="32" y1="20" x2="47" y2="44" stroke="#4CC9F0" stroke-width="4.5" stroke-linecap="round"/>
        <circle cx="32" cy="17" r="10" fill="#FFD166" stroke="#D97706" stroke-width="2.5"/>
        <circle cx="17" cy="46" r="9.5" fill="#FF758F" stroke="#C9184A" stroke-width="2.5"/>
        <circle cx="47" cy="46" r="9.5" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.5"/>
      </svg>`,

    plus: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="24" y="10" width="16" height="44" rx="7" fill="#06D6A0" stroke="#047857" stroke-width="2.6"/>
        <rect x="10" y="24" width="44" height="16" rx="7" fill="#06D6A0" stroke="#047857" stroke-width="2.6"/>
        <rect x="26" y="13" width="12" height="38" rx="5" fill="#2EE6B6"/>
        <rect x="13" y="26" width="38" height="12" rx="5" fill="#2EE6B6"/>
      </svg>`,

    minus: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="10" y="24" width="44" height="16" rx="8" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.6"/>
        <rect x="14" y="27" width="36" height="5" rx="2.5" fill="#FFA8A8" opacity="0.65"/>
      </svg>`,

    chain: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="6" y="22" width="18" height="20" rx="6" fill="#FF9F43" stroke="#C97218" stroke-width="2.4"/>
        <rect x="23" y="18" width="18" height="24" rx="6" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.4"/>
        <rect x="40" y="22" width="18" height="20" rx="6" fill="#06D6A0" stroke="#047857" stroke-width="2.4"/>
        <circle cx="15" cy="46" r="4" fill="#2C2A4A"/>
        <circle cx="32" cy="46" r="4" fill="#2C2A4A"/>
        <circle cx="49" cy="46" r="4" fill="#2C2A4A"/>
      </svg>`,

    cube3d: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <polygon points="32,8 54,20 32,32 10,20" fill="#A5D8FF" stroke="#1971C2" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="10,20 32,32 32,56 10,44" fill="#4CC9F0" stroke="#1971C2" stroke-width="2.4" stroke-linejoin="round"/>
        <polygon points="54,20 32,32 32,56 54,44" fill="#339AF0" stroke="#1971C2" stroke-width="2.4" stroke-linejoin="round"/>
      </svg>`,

    clock: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <circle cx="32" cy="34" r="22" fill="#FFD166" stroke="#D97706" stroke-width="3"/>
        <circle cx="32" cy="34" r="17" fill="#FFFFFF"/>
        <line x1="32" y1="34" x2="32" y2="21" stroke="#4CC9F0" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="32" y1="34" x2="42" y2="34" stroke="#FF595E" stroke-width="4" stroke-linecap="round"/>
        <circle cx="32" cy="34" r="3" fill="#2C2A4A"/>
        <circle cx="16" cy="14" r="5" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2"/>
        <circle cx="48" cy="14" r="5" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2"/>
      </svg>`,

    shapes2d: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="10" y="28" width="24" height="24" rx="5" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.4"/>
        <circle cx="42" cy="24" r="13" fill="#FFD166" stroke="#D97706" stroke-width="2.4"/>
        <polygon points="34,26 54,54 16,54" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.4" stroke-linejoin="round" opacity="0.92"/>
      </svg>`,

    puzzle: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <polygon points="32,8 52,26 12,26" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.4" stroke-linejoin="round"/>
        <rect x="16" y="26" width="32" height="28" rx="4" fill="#FFF3B0" stroke="#D97706" stroke-width="2.4"/>
        <rect x="26" y="37" width="12" height="17" rx="3" fill="#9B72FF" stroke="#6D28D9" stroke-width="2"/>
        <circle cx="32" cy="20" r="3.5" fill="#FFE66D"/>
      </svg>`,

    story: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <path d="M8 16c9-3 17-1 24 4 7-5 15-7 24-4v32c-9-3-17-1-24 4-7-5-15-7-24-4V16z"
              fill="#FFFDF5" stroke="#7B61FF" stroke-width="2.8" stroke-linejoin="round"/>
        <line x1="32" y1="20" x2="32" y2="52" stroke="#7B61FF" stroke-width="2.6"/>
        <path d="M15 26h10M15 34h10M39 26h10M39 34h10" stroke="#A78BFA" stroke-width="3" stroke-linecap="round"/>
      </svg>`,

    sort: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="10" y="34" width="12" height="20" rx="4" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.2"/>
        <rect x="26" y="20" width="12" height="34" rx="4" fill="#FFD166" stroke="#D97706" stroke-width="2.2"/>
        <rect x="42" y="12" width="12" height="42" rx="4" fill="#06D6A0" stroke="#047857" stroke-width="2.2"/>
      </svg>`,

    bundles: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="16" y="10" width="32" height="44" rx="8" fill="#FF9F43" stroke="#C97218" stroke-width="2.6"/>
        <line x1="24" y1="10" x2="24" y2="54" stroke="#FFD166" stroke-width="3"/>
        <line x1="32" y1="10" x2="32" y2="54" stroke="#FFD166" stroke-width="3"/>
        <line x1="40" y1="10" x2="40" y2="54" stroke="#FFD166" stroke-width="3"/>
        <rect x="14" y="25" width="36" height="14" rx="7" fill="#FF595E" stroke="#FFFFFF" stroke-width="2"/>
        <text x="32" y="36" text-anchor="middle" font-size="11" font-weight="900" fill="#FFFFFF">10</text>
      </svg>`,

    money: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="8" y="16" width="42" height="26" rx="6" fill="#2EC4B6" stroke="#0F766E" stroke-width="2.5"/>
        <circle cx="29" cy="29" r="7" fill="#CCFBF1"/>
        <circle cx="44" cy="40" r="13" fill="#FFD166" stroke="#D97706" stroke-width="2.6"/>
        <text x="44" y="45" text-anchor="middle" font-size="14" font-weight="900" fill="#92400E">¥</text>
      </svg>`,

    parens: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <rect x="8" y="12" width="48" height="40" rx="14" fill="#FFF0F6" stroke="#FF758F" stroke-width="3"/>
        <text x="32" y="41" text-anchor="middle" font-size="26" font-weight="900" fill="#E03165">( + )</text>
      </svg>`,

    pattern: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <circle cx="16" cy="22" r="9" fill="#FF6B6B" stroke="#C92A2A" stroke-width="2.2"/>
        <rect x="27" y="13" width="18" height="18" rx="4" fill="#FFD166" stroke="#D97706" stroke-width="2.2"/>
        <polygon points="36,36 46,54 26,54" fill="#4CC9F0" stroke="#1D6FA5" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="16" cy="45" r="9" fill="#06D6A0" stroke="#047857" stroke-width="2.2"/>
      </svg>`,

    trophy: `
      <svg viewBox="0 0 64 64" class="lesson-svg">
        <path d="M18 14h28v14c0 9-6 15-14 15s-14-6-14-15V14z" fill="#FFD166" stroke="#D97706" stroke-width="2.6"/>
        <path d="M18 18h-7c0 9 4 13 9 13M46 18h7c0 9-4 13-9 13" fill="none" stroke="#D97706" stroke-width="3.2" stroke-linecap="round"/>
        <rect x="27" y="43" width="10" height="8" fill="#F59E0B"/>
        <rect x="19" y="50" width="26" height="6" rx="3" fill="#D97706"/>
        <path d="M32 20l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#FFFBEB"/>
      </svg>`
  };

  // Map each of the 40 lessons to a cohesive icon + pastel tile theme
  const LESSON_ICON_MAP = {
    1:  { icon: 'apple',    bg: '#FFE8E8' },
    2:  { icon: 'apple',    bg: '#FFE4F0' },
    3:  { icon: 'seesaw',   bg: '#E8F7FF' },
    4:  { icon: 'compass',  bg: '#FFF6D6' },
    5:  { icon: 'bond',     bg: '#FFEAF2' },
    6:  { icon: 'plus',     bg: '#E3FCF4' },
    7:  { icon: 'minus',    bg: '#FFE8E8' },
    8:  { icon: 'cube3d',   bg: '#E6F4FF' },
    9:  { icon: 'bond',     bg: '#FFF3D6' },
    10: { icon: 'plus',     bg: '#E3FCF4' },
    11: { icon: 'minus',    bg: '#FFE8E8' },
    12: { icon: 'chain',    bg: '#EEF4FF' },
    13: { icon: 'chain',    bg: '#F3EDFF' },
    14: { icon: 'bundles',  bg: '#FFF2DC' },
    15: { icon: 'seesaw',   bg: '#E8F7FF' },
    16: { icon: 'plus',     bg: '#E3FCF4' },
    17: { icon: 'clock',    bg: '#FFF6D6' },
    18: { icon: 'plus',     bg: '#E6FFF6' },
    19: { icon: 'plus',     bg: '#EDF2FF' },
    20: { icon: 'trophy',   bg: '#FFF3C4' },

    21: { icon: 'shapes2d', bg: '#EBF5FF' },
    22: { icon: 'shapes2d', bg: '#F3EDFF' },
    23: { icon: 'puzzle',   bg: '#FFF4E0' },
    24: { icon: 'minus',    bg: '#FFE8E8' },
    25: { icon: 'minus',    bg: '#FFEAF2' },
    26: { icon: 'minus',    bg: '#FFF0E5' },
    27: { icon: 'story',    bg: '#F2EEFF' },
    28: { icon: 'sort',     bg: '#E8FFF5' },
    29: { icon: 'sort',     bg: '#EBF7FF' },
    30: { icon: 'bundles',  bg: '#FFF2DC' },
    31: { icon: 'bundles',  bg: '#FFF5E0' },
    32: { icon: 'seesaw',   bg: '#E8F7FF' },
    33: { icon: 'plus',     bg: '#E3FCF4' },
    34: { icon: 'money',    bg: '#E6FFF8' },
    35: { icon: 'money',    bg: '#FFF5DB' },
    36: { icon: 'money',    bg: '#FFEFF2' },
    37: { icon: 'parens',   bg: '#FFF0F6' },
    38: { icon: 'chain',    bg: '#EEF4FF' },
    39: { icon: 'pattern',  bg: '#F3EDFF' },
    40: { icon: 'trophy',   bg: '#FFF0B8' }
  };

  function get(name, size = 20) {
    const svg = SVGS[name] || SVGS.star;
    return `<span class="ico-wrap" style="width:${size}px;height:${size}px">${svg}</span>`;
  }

  function forLesson(levelId) {
    const entry = LESSON_ICON_MAP[levelId] || { icon: 'star', bg: '#F0F7FF' };
    return {
      html: SVGS[entry.icon] || SVGS.star,
      bg: entry.bg
    };
  }

  function stars(earned, total = 3, size = 18) {
    let out = '<span class="stars-svg-row">';
    for (let i = 0; i < total; i++) {
      out += get(i < earned ? 'star' : 'starEmpty', size);
    }
    out += '</span>';
    return out;
  }

  return { get, forLesson, stars };
})();
