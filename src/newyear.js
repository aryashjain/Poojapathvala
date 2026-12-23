// New Year 2027 Prediction: a general, entertainment-style reading from a date of birth and a zodiac sign.
// Deterministic: the same birth date and sign always give the same reading, so a shared link stays stable.

export const READING_YEAR = 2027;

// Sign start dates as [month, day]. Capricorn wraps the year end, handled in signFromDate.
export const SIGNS = [
  { key: 'aquarius', name: 'Aquarius', glyph: '♒', element: 'air', start: [1, 20] },
  { key: 'pisces', name: 'Pisces', glyph: '♓', element: 'water', start: [2, 19] },
  { key: 'aries', name: 'Aries', glyph: '♈', element: 'fire', start: [3, 21] },
  { key: 'taurus', name: 'Taurus', glyph: '♉', element: 'earth', start: [4, 20] },
  { key: 'gemini', name: 'Gemini', glyph: '♊', element: 'air', start: [5, 21] },
  { key: 'cancer', name: 'Cancer', glyph: '♋', element: 'water', start: [6, 21] },
  { key: 'leo', name: 'Leo', glyph: '♌', element: 'fire', start: [7, 23] },
  { key: 'virgo', name: 'Virgo', glyph: '♍', element: 'earth', start: [8, 23] },
  { key: 'libra', name: 'Libra', glyph: '♎', element: 'air', start: [9, 23] },
  { key: 'scorpio', name: 'Scorpio', glyph: '♏', element: 'water', start: [10, 23] },
  { key: 'sagittarius', name: 'Sagittarius', glyph: '♐', element: 'fire', start: [11, 22] },
  { key: 'capricorn', name: 'Capricorn', glyph: '♑', element: 'earth', start: [12, 22] },
];

export const SIGN_BY_KEY = Object.fromEntries(SIGNS.map((s) => [s.key, s]));

const ELEMENT_COLOUR = {
  fire: 'Ruby red',
  earth: 'Emerald green',
  air: 'Sky blue',
  water: 'Pearl silver',
};

// One line of year theme per sign.
const SIGN_OPENERS = {
  aries: 'Courage leads the way in 2027. Start what you have been putting off, and finish what you start.',
  taurus: 'Patience and the comforts you build with care are the story of 2027.',
  gemini: 'Many conversations come your way in 2027. Choose the ones that move you forward.',
  cancer: 'In 2027 you are invited to nurture yourself as generously as you nurture others.',
  leo: 'The year favours your warmth. You shine most when you do not need applause.',
  virgo: 'Order, health and small improvements that add up are the gifts of 2027.',
  libra: 'A chance to find balance between what you give and what you keep arrives in 2027.',
  scorpio: 'Transformation is near. A release you have been postponing may finally happen in 2027.',
  sagittarius: 'New horizons open in 2027, for learning, for travel, and for the mind.',
  capricorn: 'Discipline pays off in 2027. The long game you have been playing is building something lasting.',
  aquarius: 'Originality and community define 2027. Your unusual ideas will find their people.',
  pisces: 'Intuition and healing mark 2027. Trust the gentle signs more than the loud ones.',
};

// Love, career and life lines by element. The sign opener adds the flavour; these stay general.
const ELEMENT_LINES = {
  fire: {
    love: [
      'Warmth comes easily in 2027. Say the honest thing early, before it builds up.',
      'A spark can appear where you least expect it. Keep your heart open but unhurried.',
      'Passion runs strong this year, and it is kinder when it is paired with patience.',
    ],
    career: [
      'Initiative gets noticed. Pick the one project worth your full energy and let the rest go.',
      'A bold idea may find an audience. Test it in small steps before going all in.',
      'Leadership chances could arrive. Your confidence works best when backed by preparation.',
    ],
    life: [
      'Your energy runs high. Protect your rest so the momentum lasts beyond the first few months.',
      'Adventure calls, and a short trip or a new hobby may refresh your outlook.',
      'Channel restlessness into one physical or creative habit you can keep all year.',
    ],
  },
  earth: {
    love: [
      'Loyalty and comfort deepen your closest bonds. Small, steady gestures will mean a lot.',
      'A relationship may move from talk to real plans. Trust what feels solid and sustainable.',
      'Affection shows up in routines this year: a shared meal, a quiet walk, a promise kept.',
    ],
    career: [
      'Steady work pays off. Consistent effort is more likely to be rewarded than shortcuts.',
      'Money planning deserves attention. A clear budget could create real choice later in the year.',
      'A skill you have been building quietly may suddenly become valuable to others.',
    ],
    life: [
      'Home and health are good anchors. A small change to your routine can change how the year feels.',
      'Gardens, good food or your living space may bring unexpected calm and satisfaction.',
      'Finishing old tasks brings more relief than starting new ones. Close a few loops first.',
    ],
  },
  air: {
    love: [
      'Conversation is your love language this year. A thoughtful message can open a door.',
      'Friendship may blend into romance. Notice who makes you laugh and feels understood.',
      'Balance matters. Give your partner room to think, and ask for the same in return.',
    ],
    career: [
      'Ideas and networking drive progress. Share your thinking widely and listen closely.',
      'Learning something new, a course or a certificate, could open an unexpected path.',
      'Writing, teaching or pitching suits you well. Clarity is your strongest tool.',
    ],
    life: [
      'Curiosity keeps you moving. Try a new class, circle or community this year.',
      'Your mind stays busy. A weekly pause for journaling or a walk keeps it clear.',
      'A change of scenery, even a short one, may bring a fresh perspective.',
    ],
  },
  water: {
    love: [
      'Deep feelings surface. Let yourself be seen gently, and choose people who hold your tenderness well.',
      'Emotional honesty brings closeness. Do not wait for perfect words before you speak.',
      'Compassion strengthens your bonds this year, especially after a difficult stretch.',
    ],
    career: [
      'Intuition guides good choices. Notice when a path feels right, not only when it looks right on paper.',
      'Creative or caring work may gain recognition. Keep a record of what you have done.',
      'Collaboration suits you. A supportive team can carry a project further than solo effort.',
    ],
    life: [
      'Rest is not a luxury this year. It is how you turn sensitivity into strength.',
      'Journaling may reveal patterns that help you plan with more clarity.',
      'Let go of something that has been draining you. Space makes room for what is good.',
    ],
  },
};

const LIFE_PATH_MEANING = {
  1: 'A year to start things on your own terms.',
  2: 'Partnership and patience carry more weight than speed.',
  3: 'Expression, friendship and joy find you more easily.',
  4: 'Steady, practical building pays off, one step at a time.',
  5: 'Change and movement arrive. Say yes to the good ones.',
  6: 'Home, care and the people you love sit near the centre.',
  7: 'Quiet reflection and learning bring the clearest answers.',
  8: 'Recognition and material progress are within reach.',
  9: 'A closing chapter makes room for something lighter.',
  11: 'Intuition runs high. Trust the quiet signals.',
  22: 'Big plans can take real shape if you pace them well.',
};

const DISCLAIMER = 'For fun and reflection only. This is a general reading, not a prediction of specific events, and not advice for money, health or legal decisions.';

// FNV-1a: a small, stable hash so the same input always picks the same line.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function pick(pool, seed) {
  return pool[hash(seed) % pool.length];
}

// Returns the sign key for a month and day. Dates before 20 January fall in Capricorn.
export function signFromDate(month, day) {
  const key = month * 100 + day;
  let result = SIGN_BY_KEY.capricorn;
  for (const sign of [...SIGNS].sort((a, b) => a.start[0] * 100 + a.start[1] - (b.start[0] * 100 + b.start[1]))) {
    if (sign.start[0] * 100 + sign.start[1] <= key) result = sign;
  }
  return result;
}

// Accepts YYYY-MM-DD. Returns { ok, iso, year, month, day } or { ok: false }.
export function parseDob(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? '').trim());
  if (!match) return { ok: false };
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1920 || year > READING_YEAR - 1) return { ok: false };
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return { ok: false };
  return { ok: true, iso: match[1] + '-' + match[2] + '-' + match[3], year, month, day };
}

// Digits of YYYYMMDD added up to one digit. 11 and 22 are kept as master numbers.
export function lifePathNumber(iso) {
  let n = [...iso.replace(/\D/g, '')].reduce((sum, d) => sum + Number(d), 0);
  while (n > 9 && n !== 11 && n !== 22) {
    n = [...String(n)].reduce((sum, d) => sum + Number(d), 0);
  }
  return n;
}

// Builds the reading. Returns null when the date is not valid.
// signKey is optional: when missing or unknown, the sign is worked out from the date.
export function buildReading({ dob, signKey = '' }) {
  const parsed = parseDob(dob);
  if (!parsed.ok) return null;
  const sign = SIGN_BY_KEY[signKey] || signFromDate(parsed.month, parsed.day);
  const seed = parsed.iso + '|' + sign.key;
  const lines = ELEMENT_LINES[sign.element];
  const lifePath = lifePathNumber(parsed.iso);
  return {
    iso: parsed.iso,
    sign,
    signWasWorkedOut: !SIGN_BY_KEY[signKey],
    age: READING_YEAR - parsed.year,
    love: pick(lines.love, seed + '|love'),
    career: pick(lines.career, seed + '|career'),
    life: pick(lines.life, seed + '|life'),
    opener: SIGN_OPENERS[sign.key],
    lifePath,
    lifePathMeaning: LIFE_PATH_MEANING[lifePath],
    luckyNumber: (hash(seed + '|lucky') % 9) + 1,
    luckyColour: ELEMENT_COLOUR[sign.element],
    disclaimer: DISCLAIMER,
  };
}
