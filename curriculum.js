/* =========================================================
   Grade 1 Full Curriculum Data — 40 Lessons (上册20课 + 下册20课)
   Aligned with Chinese Grade 1 20-Week Semester Progress + English
   ========================================================= */

const CoCoCurriculum = (() => {
  const ONES = [
    'zero', 'one', 'two', 'three', 'four', 'five',
    'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
    'sixteen', 'seventeen', 'eighteen', 'nineteen'
  ];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

  function numToEn(n) {
    if (n < 0) return String(n);
    if (n < 20) return ONES[n];
    if (n === 100) return 'one hundred';
    const t = Math.floor(n / 10);
    const o = n % 10;
    return o === 0 ? TENS[t] : `${TENS[t]}-${ONES[o]}`;
  }

  function cap(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
  }

  const COUNT_THEMES = [
    { art: 'apple',      emoji: '🍎', zh: '苹果', singular: 'apple', plural: 'apples' },
    { art: 'star_obj',   emoji: '⭐', zh: '星星', singular: 'star', plural: 'stars' },
    { art: 'duck',       emoji: '🦆', zh: '小鸭子', singular: 'duck', plural: 'ducks' },
    { art: 'cupcake',    emoji: '🧁', zh: '纸杯蛋糕', singular: 'cupcake', plural: 'cupcakes' },
    { art: 'butterfly',  emoji: '🦋', zh: '蝴蝶', singular: 'butterfly', plural: 'butterflies' },
    { art: 'rocket',     emoji: '🚀', zh: '小火箭', singular: 'rocket', plural: 'rockets' },
    { art: 'strawberry', emoji: '🍓', zh: '草莓', singular: 'strawberry', plural: 'strawberries' },
    { art: 'balloon',    emoji: '🎈', zh: '气球', singular: 'balloon', plural: 'balloons' }
  ];

  const POSITION_ITEMS = [
    { art: 'cat',      emoji: '🐱', zh: '小猫', en: 'cat' },
    { art: 'dog',      emoji: '🐶', zh: '小狗', en: 'dog' },
    { art: 'rabbit',   emoji: '🐰', zh: '小兔', en: 'rabbit' },
    { art: 'panda',    emoji: '🐼', zh: '熊猫', en: 'panda' },
    { art: 'fox',      emoji: '🦊', zh: '小狐狸', en: 'fox' },
    { art: 'frog',     emoji: '🐸', zh: '青蛙', en: 'frog' },
    { art: 'apple',    emoji: '🍎', zh: '苹果', en: 'apple' },
    { art: 'star_obj', emoji: '⭐', zh: '星星', en: 'star' },
    { art: 'car',      emoji: '🚗', zh: '小汽车', en: 'car' }
  ];

  const SHAPES_3D = [
    { id: 'cube', zh: '正方体', en: 'Cube', exampleZh: '像骰子和魔方', exampleEn: 'like a dice', color: '#FF6B6B' },
    { id: 'cuboid', zh: '长方体', en: 'Cuboid', exampleZh: '像牙膏盒和积木', exampleEn: 'like a box', color: '#4CC9F0' },
    { id: 'cylinder', zh: '圆柱', en: 'Cylinder', exampleZh: '像水杯和易拉罐', exampleEn: 'like a cup', color: '#06D6A0' },
    { id: 'sphere', zh: '球', en: 'Sphere', exampleZh: '像足球和皮球', exampleEn: 'like a ball', color: '#FFD166' }
  ];

  const SHAPES_2D = [
    { id: 'circle', zh: '圆形', en: 'Circle' },
    { id: 'square', zh: '正方形', en: 'Square' },
    { id: 'triangle', zh: '三角形', en: 'Triangle' },
    { id: 'rectangle', zh: '长方形', en: 'Rectangle' },
    { id: 'parallelogram', zh: '平行四边形', en: 'Parallelogram' },
    { id: 'star', zh: '星形', en: 'Star' }
  ];

  const COLORS = [
    { id: 'red', zh: '红色', en: 'Red', hex: '#FF595E' },
    { id: 'blue', zh: '蓝色', en: 'Blue', hex: '#3A86FF' },
    { id: 'yellow', zh: '黄色', en: 'Yellow', hex: '#FFCA3A' },
    { id: 'green', zh: '绿色', en: 'Green', hex: '#2EC4B6' },
    { id: 'purple', zh: '紫色', en: 'Purple', hex: '#9B5DE5' },
    { id: 'orange', zh: '橙色', en: 'Orange', hex: '#FF924C' }
  ];

  const SHOP_ITEMS = [
    { art: 'teddy',     emoji: '🧸', zh: '小熊玩具', en: 'teddy bear', price: 8 },
    { art: 'icecream',  emoji: '🍦', zh: '冰淇淋', en: 'ice cream', price: 3 },
    { art: 'pencil',    emoji: '✏️', zh: '铅笔', en: 'pencil', price: 2 },
    { art: 'book_item', emoji: '📘', zh: '绘本', en: 'book', price: 10 },
    { art: 'soccer',    emoji: '⚽', zh: '小足球', en: 'ball', price: 12 },
    { art: 'lollipop',  emoji: '🍭', zh: '棒棒糖', en: 'lollipop', price: 1 },
    { art: 'juice',     emoji: '🧃', zh: '果汁', en: 'juice', price: 4 },
    { art: 'crayons',   emoji: '🎨', zh: '水彩笔', en: 'crayons', price: 6 }
  ];

  const SORT_CATEGORIES = [
    { nameZh: '水果', nameEn: 'fruits', items: ['apple', 'banana', 'grape', 'strawberry'] },
    { nameZh: '小动物', nameEn: 'animals', items: ['cat', 'dog', 'rabbit', 'panda', 'frog', 'fox'] },
    { nameZh: '交通工具', nameEn: 'vehicles', items: ['car', 'bus', 'rocket', 'airplane'] }
  ];

  // Helper word sets to keep definitions clean
  const W_COUNT = [
    { label: 'How many? 有几个', say: 'How many?' },
    { label: 'count 数一数', say: 'count' },
    { label: 'five 五', say: 'five' },
    { label: 'ten 十', say: 'ten' }
  ];
  const W_CALC = [
    { label: 'plus 加 (+)', say: 'plus' },
    { label: 'minus 减 (-)', say: 'minus' },
    { label: 'equals 等于 (=)', say: 'equals' },
    { label: 'ten frame 十格阵', say: 'ten frame' }
  ];
  const W_COMPARE = [
    { label: 'greater than 大于', say: 'greater than' },
    { label: 'less than 小于', say: 'less than' },
    { label: 'equal to 等于', say: 'equal to' },
    { label: 'bigger 更大', say: 'bigger' }
  ];
  const W_2D = [
    { label: 'circle 圆形', say: 'circle' },
    { label: 'square 正方形', say: 'square' },
    { label: 'triangle 三角形', say: 'triangle' },
    { label: 'rectangle 长方形', say: 'rectangle' }
  ];
  const W_MONEY = [
    { label: 'How much? 多少钱', say: 'How much is it?' },
    { label: 'yuan 元', say: 'yuan' },
    { label: 'coin 硬币', say: 'coin' },
    { label: 'buy 买', say: 'buy' }
  ];

  // =========================================================
  // 40 LESSONS (Term 1: 1–20 | Term 2: 21–40)
  // =========================================================
  const LEVELS = [
    // ---------- 一年级上册 · 20 课 (第 1–20 课) ----------
    { id: 1,  term: 1, emoji: '🍎', titleZh: '数一数 1–5 与第几', titleEn: 'Count 1–5 & Ordinals', words: [
      { label: 'How many? 有几个', say: 'How many?' }, { label: 'first 第一', say: 'first' },
      { label: 'second 第二', say: 'second' }, { label: 'third 第三', say: 'third' }
    ]},
    { id: 2,  term: 1, emoji: '🍓', titleZh: '数一数 6–10', titleEn: 'Count 6 to 10', words: W_COUNT },
    { id: 3,  term: 1, emoji: '⚖️', titleZh: '10以内比多少', titleEn: 'Compare 1–10 (> < =)', words: W_COMPARE },
    { id: 4,  term: 1, emoji: '🧭', titleZh: '位置：上下前后左右', titleEn: 'Up, Down, Front, Behind, L/R', words: [
      { label: 'above 上面', say: 'above' }, { label: 'below 下面', say: 'below' },
      { label: 'in front of 前面', say: 'in front of' }, { label: 'behind 后面', say: 'behind' },
      { label: 'left 左边', say: 'left' }, { label: 'right 右边', say: 'right' }
    ]},
    { id: 5,  term: 1, emoji: '🍒', titleZh: '5以内数的分与合', titleEn: 'Number Bonds to 5', words: W_CALC },
    { id: 6,  term: 1, emoji: '🌱', titleZh: '5以内加法启蒙', titleEn: 'Addition within 5', words: W_CALC },
    { id: 7,  term: 1, emoji: '🍂', titleZh: '5以内减法与0的认识', titleEn: 'Sub within 5 & Zero', words: [
      { label: 'zero 零', say: 'zero' }, { label: 'minus 减', say: 'minus' },
      { label: 'take away 拿走', say: 'take away' }, { label: 'equals 等于', say: 'equals' }
    ]},
    { id: 8,  term: 1, emoji: '🎲', titleZh: '认识立体图形', titleEn: '3D Solid Shapes', words: [
      { label: 'cube 正方体', say: 'cube' }, { label: 'cuboid 长方体', say: 'cuboid' },
      { label: 'cylinder 圆柱', say: 'cylinder' }, { label: 'sphere 球体', say: 'sphere' }
    ]},
    { id: 9,  term: 1, emoji: '🤝', titleZh: '6–10 分与合·凑十朋友', titleEn: 'Number Bonds to 10', words: [
      { label: 'make ten 凑十', say: 'make ten' }, { label: 'ten 十', say: 'ten' },
      { label: 'plus 加', say: 'plus' }, { label: 'equals 等于', say: 'equals' }
    ]},
    { id: 10, term: 1, emoji: '➕', titleZh: '10以内魔法加法', titleEn: 'Addition within 10', words: W_CALC },
    { id: 11, term: 1, emoji: '➖', titleZh: '10以内魔法减法', titleEn: 'Subtraction within 10', words: W_CALC },
    { id: 12, term: 1, emoji: '🚂', titleZh: '10以内连加与连减', titleEn: 'Chain Add & Sub', words: W_CALC },
    { id: 13, term: 1, emoji: '🎢', titleZh: '10以内加减混合', titleEn: 'Mixed Add & Sub', words: W_CALC },
    { id: 14, term: 1, emoji: '🪵', titleZh: '11–20 数的认识', titleEn: 'Numbers 11–20', words: [
      { label: 'eleven 十一', say: 'eleven' }, { label: 'fifteen 十五', say: 'fifteen' },
      { label: 'twenty 二十', say: 'twenty' }, { label: 'tens 十位', say: 'tens' }
    ]},
    { id: 15, term: 1, emoji: '🐊', titleZh: '11–20 跷跷板比大小', titleEn: 'Compare 11–20', words: W_COMPARE },
    { id: 16, term: 1, emoji: '🧩', titleZh: '10加几与相应减法', titleEn: '10 + n & Related Sub', words: W_CALC },
    { id: 17, term: 1, emoji: '⏰', titleZh: '认识整点钟表', titleEn: "Telling Time (O'clock)", words: [
      { label: 'What time is it? 几点了', say: 'What time is it?' },
      { label: "o'clock 整点", say: "o'clock" }, { label: 'clock 钟表', say: 'clock' }
    ]},
    { id: 18, term: 1, emoji: '🪄', titleZh: '9加几·凑十法启蒙', titleEn: '9 + n Make-Ten', words: [
      { label: 'make ten 凑十', say: 'make ten' }, { label: 'nine 九', say: 'nine' },
      { label: 'plus 加', say: 'plus' }, { label: 'equals 等于', say: 'equals' }
    ]},
    { id: 19, term: 1, emoji: '✨', titleZh: '8、7、6、5、4、3、2加几', titleEn: 'Make-Ten Addition', words: W_CALC },
    { id: 20, term: 1, emoji: '🏅', titleZh: '上册期末综合大闯关', titleEn: 'Term 1 Grand Review', words: [
      { label: 'Great job! 真棒', say: 'Great job!' }, { label: 'champion 冠军', say: 'champion' },
      { label: 'math 数学', say: 'math' }, { label: 'English 英语', say: 'English' }
    ]},

    // ---------- 一年级下册 · 20 课 (第 21–40 课) ----------
    { id: 21, term: 2, emoji: '🟡', titleZh: '认识基本平面图形', titleEn: 'Basic 2D Shapes', words: W_2D },
    { id: 22, term: 2, emoji: '🔷', titleZh: '图形与颜色大寻宝', titleEn: 'All 2D Shapes & Colors', words: [
      { label: 'parallelogram 平行四边形', say: 'parallelogram' },
      { label: 'red 红色', say: 'red' }, { label: 'blue 蓝色', say: 'blue' }, { label: 'yellow 黄色', say: 'yellow' }
    ]},
    { id: 23, term: 2, emoji: '🖼️', titleZh: '创意拼图数图形', titleEn: 'Count Shapes in Picture', words: W_2D },
    { id: 24, term: 2, emoji: '🎈', titleZh: '十几减 9 退位减法', titleEn: 'Subtract 9 within 20', words: W_CALC },
    { id: 25, term: 2, emoji: '🪁', titleZh: '十几减 8、7、6 退位减', titleEn: 'Subtract 8, 7, 6', words: W_CALC },
    { id: 26, term: 2, emoji: '🚀', titleZh: '十几减 5、4、3、2', titleEn: 'Subtract 5, 4, 3, 2', words: W_CALC },
    { id: 27, term: 2, emoji: '📖', titleZh: '20以内数学小故事', titleEn: 'Math Story Problems', words: W_CALC },
    { id: 28, term: 2, emoji: '🧺', titleZh: '分类整理·水果动物', titleEn: 'Sort Fruits & Animals', words: [
      { label: 'sort 分类', say: 'sort' }, { label: 'fruits 水果', say: 'fruits' },
      { label: 'animals 动物', say: 'animals' }, { label: 'How many? 有几个', say: 'How many?' }
    ]},
    { id: 29, term: 2, emoji: '📊', titleZh: '分类统计小达人', titleEn: 'Sort & Count All', words: [
      { label: 'vehicles 交通工具', say: 'vehicles' }, { label: 'Sort and count! 分类计数', say: 'Sort and count!' }
    ]},
    { id: 30, term: 2, emoji: '💯', titleZh: '认识整十数 10–100', titleEn: 'Tens: 10 to 100', words: [
      { label: 'thirty 三十', say: 'thirty' }, { label: 'fifty 五十', say: 'fifty' },
      { label: 'eighty 八十', say: 'eighty' }, { label: 'one hundred 一百', say: 'one hundred' }
    ]},
    { id: 31, term: 2, emoji: '🥢', titleZh: '100以内两位数', titleEn: '2-Digit Tens & Ones', words: [
      { label: 'tens 十位', say: 'tens' }, { label: 'ones 个位', say: 'ones' },
      { label: 'forty 四十', say: 'forty' }, { label: 'seventy 七十', say: 'seventy' }
    ]},
    { id: 32, term: 2, emoji: '⚖️', titleZh: '百数表与100以内比大小', titleEn: 'Hundred Chart & Compare', words: W_COMPARE },
    { id: 33, term: 2, emoji: '🔢', titleZh: '整十数加减整十数', titleEn: 'Add & Sub Tens', words: W_CALC },
    { id: 34, term: 2, emoji: '👛', titleZh: '认识人民币与元角换算', titleEn: 'RMB & 1 Yuan = 10 Jiao', words: [
      { label: 'yuan 元', say: 'yuan' }, { label: 'jiao 角', say: 'jiao' },
      { label: 'coin 硬币', say: 'coin' }, { label: 'How much? 多少钱', say: 'How much is it?' }
    ]},
    { id: 35, term: 2, emoji: '🏪', titleZh: 'CoCo 小商店·算总价', titleEn: 'Mini Shop Total', words: W_MONEY },
    { id: 36, term: 2, emoji: '🧾', titleZh: '小小收银员·购物找零', titleEn: 'Shop Change Making', words: W_MONEY },
    { id: 37, term: 2, emoji: '🧩', titleZh: '认识小括号 ( )', titleEn: 'Parentheses First ( )', words: [
      { label: 'parentheses 小括号', say: 'parentheses' }, { label: 'plus 加', say: 'plus' },
      { label: 'minus 减', say: 'minus' }, { label: 'equals 等于', say: 'equals' }
    ]},
    { id: 38, term: 2, emoji: '⚡', titleZh: '两位数加减一位数/整十', titleEn: '2-Digit Add & Sub', words: W_CALC },
    { id: 39, term: 2, emoji: '🔮', titleZh: '趣味找规律大侦探', titleEn: 'Pattern Detective', words: [
      { label: 'pattern 规律', say: 'pattern' }, { label: 'What comes next? 下一个', say: 'What comes next?' }
    ]},
    { id: 40, term: 2, emoji: '👑', titleZh: '一年级毕业总决赛', titleEn: 'Grade 1 Grand Finale', words: [
      { label: 'champion 冠军', say: 'champion' }, { label: 'Awesome! 太棒了', say: 'Awesome! You are a math star!' }
    ]}
  ];

  const STICKERS = [
    { id: 's1', emoji: '🌟', zh: '启程之星', en: 'Rising Star', req: 5 },
    { id: 's2', emoji: '🧭', zh: '方向小侦探', en: 'Direction Detective', req: 15 },
    { id: 's3', emoji: '🎲', zh: '图形建筑师', en: 'Shape Builder', req: 30 },
    { id: 's4', emoji: '⏰', zh: '时间小管家', en: 'Time Master', req: 45 },
    { id: 's5', emoji: '🎈', zh: '计算小闪电', en: 'Fast Calculator', req: 65 },
    { id: 's6', emoji: '🥢', zh: '百数小达人', en: 'Hundred Explorer', req: 85 },
    { id: 's7', emoji: '🪙', zh: '商店小掌柜', en: 'Mini Shopkeeper', req: 100 },
    { id: 's8', emoji: '👑', zh: '一年级全科王', en: 'Grade 1 Champion', req: 120 }
  ];

  return {
    numToEn,
    cap,
    COUNT_THEMES,
    POSITION_ITEMS,
    SHAPES_3D,
    SHAPES_2D,
    COLORS,
    SHOP_ITEMS,
    SORT_CATEGORIES,
    LEVELS,
    STICKERS
  };
})();
