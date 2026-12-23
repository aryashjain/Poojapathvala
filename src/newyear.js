// New Year 2027 Prediction: a general, positive, entertainment-style reading from a date of birth and a zodiac sign.
// Deterministic: the same birth date and sign always give the same reading, so a shared link stays stable.

export const READING_YEAR = 2027;

// Sign start dates as [month, day]. Capricorn wraps the year end, handled in signFromDate.
export const SIGNS = [
  { key: 'aquarius', name: 'Aquarius', element: 'air', start: [1, 20] },
  { key: 'pisces', name: 'Pisces', element: 'water', start: [2, 19] },
  { key: 'aries', name: 'Aries', element: 'fire', start: [3, 21] },
  { key: 'taurus', name: 'Taurus', element: 'earth', start: [4, 20] },
  { key: 'gemini', name: 'Gemini', element: 'air', start: [5, 21] },
  { key: 'cancer', name: 'Cancer', element: 'water', start: [6, 21] },
  { key: 'leo', name: 'Leo', element: 'fire', start: [7, 23] },
  { key: 'virgo', name: 'Virgo', element: 'earth', start: [8, 23] },
  { key: 'libra', name: 'Libra', element: 'air', start: [9, 23] },
  { key: 'scorpio', name: 'Scorpio', element: 'water', start: [10, 23] },
  { key: 'sagittarius', name: 'Sagittarius', element: 'fire', start: [11, 22] },
  { key: 'capricorn', name: 'Capricorn', element: 'earth', start: [12, 22] },
];

export const SIGN_BY_KEY = Object.fromEntries(SIGNS.map((s) => [s.key, s]));

const ELEMENT_COLOUR = {
  fire: 'Ruby red',
  earth: 'Emerald green',
  air: 'Sky blue',
  water: 'Pearl silver',
};

// The year theme for each sign: two sentences that set the tone.
const SIGN_OPENERS = {
  aries: 'Courage leads the way in 2027. This is a year to start the things you have been waiting to begin, and to finish them with the same spirit.',
  taurus: 'Patience and the comforts you build with care define your 2027. Steady effort turns into the security you have been hoping for.',
  gemini: 'Your 2027 is full of meaningful conversations and fresh connections. Your curiosity opens doors, and you have the charm to walk through them.',
  cancer: 'In 2027 you are invited to nurture yourself as generously as you nurture others. Taking care of your heart makes everything else flow more easily.',
  leo: 'The year favours your warmth and your natural leadership. You shine brightest when you lead from the heart, without needing anyone\'s applause.',
  virgo: 'Order, health and small improvements that add up are the gifts of 2027. Each thoughtful step you take brings a visible sense of progress.',
  libra: 'A beautiful chance to find balance between what you give and what you keep arrives in 2027. Harmony grows when you honour your own needs too.',
  scorpio: 'Transformation is in the air. A release you have been gently postponing can finally happen, and what follows is lighter and more truly yours.',
  sagittarius: 'New horizons open in 2027, for learning, for travel and for the mind. Your optimism is contagious, and it carries you toward experiences you will treasure.',
  capricorn: 'Discipline pays off beautifully in 2027. The long game you have been playing is building something lasting, and you will see its roots take hold.',
  aquarius: 'Originality and community define 2027. Your unusual ideas will find their people, and together you can make a difference that matters.',
  pisces: 'Intuition and healing mark your 2027. Trust the gentle signs more than the loud ones, and let your imagination guide you toward what you love.',
};

// Each area has a theme (what the year feels like), a detail (where it shows up) and advice (a small, positive step).
// Readings pick one of each per person, so the same element still reads differently across people.
const ELEMENT_LINES = {
  fire: {
    love: {
      theme: [
        'Your heart feels lively and open in 2027, and warmth comes easily when you let it show.',
        '2027 brings a bright, confident energy to your relationships, and people are drawn to your honesty and enthusiasm.',
        'Romance has a playful spark this year, and it grows beautifully when you give it room to breathe.',
      ],
      detail: [
        'Speaking your feelings early keeps things light and clear, and it invites the people you love to be open with you too.',
        'New connections may come through shared adventures, classes or friends who already know how to make you laugh.',
        'Working toward a goal together, such as a trip or a project, can deepen a bond more than any grand gesture.',
      ],
      advice: [
        'Try telling someone close one specific thing you appreciate about them each week.',
        'Plan one spontaneous outing together this season, even something simple, and let it be fun.',
        'Bring to your relationships the same enthusiasm you bring to your own plans, and watch how it is returned.',
      ],
    },
    career: {
      theme: [
        'Your drive is a real strength in 2027, and colleagues are likely to notice when you take the initiative.',
        'This is a year to step forward. Your ideas carry weight when you present them with conviction and care.',
        'Momentum builds in your work life, especially in areas where you can lead, inspire and take charge.',
      ],
      detail: [
        'A project you care about could gain visible support, opening the door to bigger responsibilities and rewarding challenges.',
        'Your confidence grows as you back bold moves with preparation, and that combination earns genuine respect.',
        'Your energy is contagious in a team, and people will look to you for direction and encouragement.',
      ],
      advice: [
        'Choose one priority for the first few months and give it your best focus.',
        'Share a bold idea with a trusted mentor, then refine it together before you present it.',
        'Keep a short list of your wins; it will help you speak with clarity when opportunities arrive.',
      ],
    },
    life: {
      theme: [
        '2027 invites you to live with courage and curiosity. Your natural vitality is a gift to you and to everyone around you.',
        'Energy and enthusiasm fill your days, and they make it easy to start new routines that actually stick.',
        'The year rewards bold, healthy choices. Your body and mind respond well to movement and a sense of purpose.',
      ],
      detail: [
        'A new hobby, sport or creative pursuit could become a source of real pride and joy.',
        'A trip, even a short one close to home, can refresh your perspective and spark new ideas.',
        'Your resilience shines most when you pace yourself, so rest becomes part of your progress rather than a pause from it.',
      ],
      advice: [
        'Schedule one activity each month that fully excites you.',
        'Build a daily habit of ten minutes of movement or quiet time, and let it grow from there.',
        'Protect your sleep, because well-rested energy makes your bright ideas last all year.',
      ],
    },
  },
  earth: {
    love: {
      theme: [
        'Your relationships feel grounded and secure in 2027, and that stability is a gift to everyone involved.',
        'Affection grows steadily this year. Your loyalty and reliability bring people closer to you in lasting ways.',
        'Love settles into comfortable, meaningful routines, and those routines become something you will treasure.',
      ],
      detail: [
        'Small everyday gestures, like a shared meal or a kept promise, speak volumes and build deep trust.',
        'A relationship may move forward into real plans for the future, and the foundation you have built will carry it well.',
        'Quiet time together can feel deeply restorative, and it strengthens your sense of partnership.',
      ],
      advice: [
        'Set aside a regular date, weekly or monthly, for a relaxed time together.',
        'Tell someone close how much you value their steadiness, and notice how happy it makes them.',
        'Create a small shared ritual, such as a weekend walk or a favourite recipe you cook together.',
      ],
    },
    career: {
      theme: [
        'Your steady approach is a real advantage in 2027. Consistent effort is recognised and rewarded.',
        'Progress comes through patience and careful work, and that work now builds into something lasting.',
        'Your practical talents shine this year, and others come to you for reliable answers.',
      ],
      detail: [
        'A financial plan you set up earlier could start to show good results, giving you more room to make choices you feel good about.',
        'A skill you have been practising quietly may suddenly become valuable to a team or a client.',
        'Long-term projects gain momentum, and the careful planning you have done shows up in visible ways.',
      ],
      advice: [
        'Review your budget and savings goals early in the year; a clear plan brings real confidence.',
        'Write down your processes and results. It will make your value easy for others to see.',
        'Invest time in one skill that will still matter five years from now, and enjoy learning it.',
      ],
    },
    life: {
      theme: [
        'Home, health and everyday comforts are your strong suits in 2027. A calm, well-kept life supports your happiness.',
        '2027 brings a sense of settling into a good rhythm, one that feels nourishing and sustainable.',
        'Your body and your surroundings respond well to care this year, and small improvements bring big comfort.',
      ],
      detail: [
        'Gardening, cooking or refreshing your living space can bring unexpected joy and a real sense of accomplishment.',
        'Finishing things you started earlier brings a satisfying lightness, and it makes room for new good things.',
        'Time in nature restores your energy in a very real way, and it can become your favourite way to reset.',
      ],
      advice: [
        'Choose one corner of your home to refresh, then enjoy it often.',
        'Keep a simple, healthy routine and schedule your regular check-ups so they become part of your year.',
        'Once a week, pick one unfinished task and complete it, and celebrate the small win.',
      ],
    },
  },
  air: {
    love: {
      theme: [
        'Conversation and laughter lead the way in 2027, and your warmth comes through in your words.',
        'Your relationships grow through understanding. Being heard and being curious bring people closer to you.',
        'Love feels light and joyful this year, especially when you make space for fun and fresh ideas.',
      ],
      detail: [
        'A thoughtful message or a long, honest talk can open a door you had not noticed before.',
        'Friendships may blend gently into something deeper, and you will feel clearly which connections feel right.',
        'Learning together, through a class, a book club or a new place to explore, creates a lovely sense of closeness.',
      ],
      advice: [
        'Ask someone a question you have never asked them, then listen to the answer fully.',
        'Plan a simple evening built around a conversation you both enjoy.',
        'Give your partner room to think things through, then share your own view openly and kindly.',
      ],
    },
    career: {
      theme: [
        'Your ideas are your greatest asset in 2027. Clear, creative thinking draws attention and opportunity.',
        'Communication and connection open doors this year, and your network can work strongly in your favour.',
        'This is a year to share what you know. Teaching, writing or presenting can bring you real recognition.',
      ],
      detail: [
        'A course or certificate you pursue now could open a path you had not imagined.',
        'Collaboration brings fresh energy to your work, and new partners may appear through people you already know.',
        'Your adaptability lets you handle change with grace, which makes you a valued member of any team.',
      ],
      advice: [
        'Attend one event or community meetup in the first half of the year.',
        'Write a short note each week about what you learned; it will sharpen how you explain your ideas.',
        'Pick one skill to learn in a structured course, and enjoy the process of getting better at it.',
      ],
    },
    life: {
      theme: [
        'Curiosity keeps your life bright in 2027. You are drawn to new people, places and possibilities.',
        'The year rewards a flexible, open mind. Fresh perspectives help you feel light and inspired.',
        'Your mind is lively and full of ideas, and that energy makes new beginnings feel natural.',
      ],
      detail: [
        'A new community, class or circle of friends could bring a true sense of belonging and fresh inspiration.',
        'A weekly walk or a few quiet minutes with a journal can help your thoughts settle and clear.',
        'A short trip or a change of scenery may give you a surprising new view of something important to you.',
      ],
      advice: [
        'Try one new experience each month, even a small one.',
        'Keep a notebook for ideas and small wins; it will become something you love to look back on.',
        'Set aside one evening a week with no screens, so your mind can rest and wander freely.',
      ],
    },
  },
  water: {
    love: {
      theme: [
        'Your heart is open and tender in 2027, and that sensitivity draws meaningful connections to you.',
        'Deep, caring bonds sit at the centre of your year. Your compassion makes your relationships richer.',
        'Love feels emotionally rich this year, and your intuition helps you understand exactly what others need.',
      ],
      detail: [
        'Being honest about your feelings brings real closeness, and it lets the people you love feel safe with you.',
        'You may find yourself surrounded by people who hold your tenderness with care, which is a beautiful gift.',
        'A gentle, patient approach helps a relationship grow steadily, and it deepens with every kind moment.',
      ],
      advice: [
        'Share one feeling you have been holding back, in a calm and simple way.',
        'Notice the people who make you feel most like yourself, and spend more time with them.',
        'Create a quiet moment together each week, with no agenda and no phones.',
      ],
    },
    career: {
      theme: [
        'Intuition is a strong guide in 2027. Your sense of what feels right will lead you to good decisions.',
        'Creative and caring work finds recognition this year, and your empathy helps you stand out.',
        'This is a year when your inner wisdom and your skills come together to create something meaningful.',
      ],
      detail: [
        'Your ability to read a room helps you build trust with colleagues and clients.',
        'A supportive team can carry a project further than solo effort, and you are good at bringing people together.',
        'Recognition for your work arrives in quiet but meaningful ways, through thanks and new responsibilities.',
      ],
      advice: [
        'Keep a simple record of your achievements; it will help you speak about them with confidence.',
        'Choose a team or mentor who values your perspective, and invest in that relationship.',
        'Trust your instincts about a new opportunity, then check the details carefully before you say yes.',
      ],
    },
    life: {
      theme: [
        '2027 invites you to nurture yourself. Rest and reflection become sources of strength and renewal.',
        'Your gentle nature brings calm to your days, and that calm helps you flourish.',
        'The year brings healing and clarity. Your inner world feels richer and more balanced.',
      ],
      detail: [
        'Journaling or creative expression may reveal patterns that help you plan with more confidence.',
        'Time near water, or any quiet place you love, can restore your spirit and clear your mind.',
        'Letting go of something that has been weighing on you makes space for lighter, happier days.',
      ],
      advice: [
        'Set aside ten minutes each evening to reflect on one good thing that happened that day.',
        'Plan one restful weekend in the first half of the year, just for you.',
        'Notice what drains your energy and make one small change to protect it.',
      ],
    },
  },
};

const LIFE_PATH_MEANING = {
  1: 'Your number points to independence and new beginnings. This is a year to lead your own story, and each step you take on your own terms builds real confidence.',
  2: 'Your number favours partnership, patience and gentle cooperation. Good things grow when you work with others, and your kindness is noticed and returned.',
  3: 'Your number brings creativity, friendship and joy. Expressing yourself opens doors, and people enjoy your warmth and your stories.',
  4: 'Your number rewards steady, practical building. Each careful step you take becomes a solid foundation for what comes next.',
  5: 'Your number carries change and movement. New experiences arrive in a positive way, and your flexibility helps you enjoy every turn.',
  6: 'Your number places home, care and family at the heart of the year. Nurturing the people you love brings you deep fulfilment.',
  7: 'Your number invites reflection, learning and inner wisdom. Quiet time brings clear answers and a richer understanding of yourself.',
  8: 'Your number points toward recognition and material progress. Your hard work is well within reach of the rewards you have been aiming for.',
  9: 'Your number marks a meaningful closing chapter. It makes room for something lighter, kinder and more fulfilling to begin.',
  11: 'Your master number brings heightened intuition and inspiration. Trust the quiet signals you feel, because they are guiding you well.',
  22: 'Your master number holds the power to build something big. With steady pacing and clear vision, you can turn ambitious plans into lasting reality.',
};

const DISCLAIMER = 'For fun and reflection only. This is a general, positive reading and not a prediction of specific events, and it is not advice for money, health or legal decisions.';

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

function areaReading(lines, seed) {
  return {
    theme: pick(lines.theme, seed + '|theme'),
    detail: pick(lines.detail, seed + '|detail'),
    advice: pick(lines.advice, seed + '|advice'),
  };
}

// Returns the sign for a month and day. Dates before 20 January fall in Capricorn.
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
    element: sign.element,
    age: READING_YEAR - parsed.year,
    opener: SIGN_OPENERS[sign.key],
    love: areaReading(lines.love, seed + '|love'),
    career: areaReading(lines.career, seed + '|career'),
    life: areaReading(lines.life, seed + '|life'),
    lifePath,
    lifePathMeaning: LIFE_PATH_MEANING[lifePath],
    luckyNumber: (hash(seed + '|lucky') % 9) + 1,
    luckyColour: ELEMENT_COLOUR[sign.element],
    disclaimer: DISCLAIMER,
  };
}
